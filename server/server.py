"""
Dev server for Baremo PAD USAL.

- Serves static files from this directory.
- /api/plazas/live  -> scrapes USAL /node/26003 and returns open PAD positions.
- /api/plazas/match -> merges live open positions into plazas.json by area-name match
                       (from the linked BOCYL PDF titles when available).

No external deps. Uses urllib + stdlib html.parser. Results are cached in-memory
for 30 minutes so we don't hammer the USAL site during development.
"""
from __future__ import annotations

import json
import re
import time
import html
import urllib.request
import urllib.error
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from html.parser import HTMLParser
from pathlib import Path

import os

ROOT = Path(__file__).parent
# The static site lives in ../docs so GitHub Pages can serve it straight from
# the branch. Overridable for Docker, where the site is copied next to server.py.
STATIC_DIR = Path(os.environ.get("BAREMO_STATIC_DIR", str(ROOT.parent / "docs")))
# Pre-built catalogue committed to the repo, so Pages works with no backend.
DATA_DIR = STATIC_DIR / "data"
USAL_CONCURSOS_URL = "https://www.usal.es/node/26003"
USAL_RAMAS_URL = "https://usal.es/dptos-orden-ramas"
CACHE_TTL = 7 * 24 * 3600  # 1 week — refresh weekly (override with ?force=1)
PDF_CACHE_TTL = 365 * 24 * 3600  # BOCYL PDFs are immutable once published
USER_AGENT = "Mozilla/5.0 (BaremoPAD-USAL-dev-server)"
# Cache dir is configurable so Docker can mount a persistent volume.
CACHE_DIR = Path(os.environ.get("BAREMO_CACHE_DIR", str(ROOT)))
CACHE_FILE = CACHE_DIR / ".plazas_cache.json"

_cache: dict[str, tuple[float, object]] = {}


def _load_disk_cache() -> None:
    """Populate _cache from disk on startup so restarts don't re-scrape."""
    if not CACHE_FILE.exists():
        return
    try:
        data = json.loads(CACHE_FILE.read_text(encoding="utf-8"))
        for k, entry in data.items():
            if isinstance(entry, list) and len(entry) == 2:
                _cache[k] = (float(entry[0]), entry[1])
    except Exception as e:
        print("[server] cache load failed:", e)


def _persist_disk_cache() -> None:
    try:
        CACHE_DIR.mkdir(parents=True, exist_ok=True)
        data = {k: [ts, val] for k, (ts, val) in _cache.items()}
        CACHE_FILE.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    except Exception as e:
        print("[server] cache persist failed:", e)


def _cached(key: str, ttl: int, fn, force: bool = False):
    now = time.time()
    hit = _cache.get(key)
    if not force and hit and now - hit[0] < ttl:
        return hit[1]
    val = fn()
    _cache[key] = (now, val)
    _persist_disk_cache()
    return val


def _fetch(url: str, timeout: int = 15) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": "text/html,*/*"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        charset = resp.headers.get_content_charset() or "utf-8"
        return resp.read().decode(charset, errors="replace")


_MONTH_MAP = {
    "enero":1,"febrero":2,"marzo":3,"abril":4,"mayo":5,"junio":6,
    "julio":7,"agosto":8,"septiembre":9,"octubre":10,"noviembre":11,"diciembre":12,
}
_DATE_RE = re.compile(
    r"(\d{1,2})\s*(?:de)?\s*"
    r"(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)"
    r"\s*(?:de)?\s*(20\d{2})",
    re.IGNORECASE,
)
_BOCYL_RE = re.compile(r"https?://bocyl[^\"'\s<>]+", re.IGNORECASE)
_REF_RE = re.compile(r"(20\d{2}DLDMD\d+)")  # PAD-only: DLDMD = Profesor Ayudante Doctor


def _strip_tags(s: str) -> str:
    s = re.sub(r"<[^>]+>", " ", s)
    s = html.unescape(s)
    return re.sub(r"\s+", " ", s).strip()


def _isolate_pad_section(page: str) -> str:
    """Return just the HTML fragment that covers PAD (Profesores Ayudantes
    Doctores) convocatorias. The page uses '►' bullet headers for each figure."""
    markers = [
        "Profesoras y Profesores Ayudantes Doctoras/es",
        "Profesores Ayudantes Doctores",
        "Ayudantes Doctor",
    ]
    start = -1
    for m in markers:
        idx = page.find(m)
        if idx != -1:
            start = idx
            break
    if start == -1:
        return page  # fallback: scan everything
    # The next section starts at the next '►' marker or a Contratados/Permanentes heading.
    rest = page[start + 1:]
    next_markers = [r"►", "Contratados Doctores", "Titulares de Universidad", "Catedr"]
    end_rel = len(rest)
    for nm in next_markers:
        idx = rest.find(nm)
        if idx != -1 and idx < end_rel:
            end_rel = idx
    return page[start : start + 1 + end_rel]


def scrape_open_positions() -> dict:
    """Scrape USAL concursos page. Returns list of open PAD positions.

    The page structure (April 2026):
      ► Profesoras y Profesores Ayudantes Doctoras/es
        <ul>
          <li>
            <a href="https://bocyl...pdf"><strong>RESOLUCIÓN de 11 de marzo de 2025</strong></a>
            (BOCYL núm 54, de 19 de marzo)
            <ul>
              <li><a href="/node/...">Convocatoria <strong>2025DLDMD10</strong></a>
                  (description)</li>
            </ul>
          </li>
          ...
    """
    page = _fetch(USAL_CONCURSOS_URL)
    # Unescape HTML entities (&nbsp; -> \xa0) so regex whitespace classes
    # match across entity-separated tokens that appear in the 2026 entries.
    page = html.unescape(page)
    section = _isolate_pad_section(page)

    # Split the section into one block per top-level <li> (resolution) — crude but
    # works because each resolution is a sibling <li> at the outer ul.
    # We iterate matches of the resolution header and capture up to the next one.
    res_pat = re.compile(
        r"<li[^>]*>\s*(?:<p[^>]*>\s*)?(?:<a[^>]+href=\"([^\"]+bocyl[^\"]+\.pdf)\"[^>]*>)?"
        r"(?:<strong>)?\s*RESOLUCI[ÓO]N\s+de\s+([^<]+?)(?:</strong>)?\s*(?:</a>)?"
        r"\s*\(BOCYL[^)]*\)",
        re.IGNORECASE | re.DOTALL,
    )
    positions: list[dict] = []
    hits = list(res_pat.finditer(section))
    for i, m in enumerate(hits):
        block_end = hits[i + 1].start() if i + 1 < len(hits) else len(section)
        block = section[m.start():block_end]
        bocyl = m.group(1)
        fecha_raw = html.unescape(m.group(2)).replace("\xa0", " ")
        fecha_raw = re.sub(r"\s+", " ", fecha_raw).strip()
        fecha = None
        md = _DATE_RE.search(fecha_raw)
        if md:
            d, mo, y = md.groups()
            fecha = f"{y}-{_MONTH_MAP[mo.lower()]:02d}"
        # Every <li>Convocatoria <strong>REF</strong></li> inside the block is a position.
        for cm in re.finditer(
            r"<li[^>]*>.*?Convocatoria[^<]*<strong>\s*(20\d{2}DLDMD\d+)\s*</strong>.*?</li>",
            block, re.IGNORECASE | re.DOTALL,
        ):
            li_html = cm.group(0)
            ref = cm.group(1)
            desc = _strip_tags(li_html)
            # resumen = the parenthetical that follows the ref, i.e. the real
            # purpose of the call ("transformación plazas...", "plan especial...").
            resumen = None
            mr = re.search(
                rf"{re.escape(ref)}\s*\)?\s*\(([^)]+)\)",
                desc, re.IGNORECASE,
            )
            if mr:
                resumen = re.sub(r"\s+", " ", mr.group(1)).strip()
            positions.append({
                "ref": ref,
                "fecha": fecha,
                "estado": "en curso",
                "bocyl": bocyl,
                "resolucion": fecha_raw.strip(),
                "resumen": resumen,
                "desc": desc[:280],
            })

    # Deduplicate by ref, keep newest
    by_ref: dict[str, dict] = {}
    for p in positions:
        by_ref[p["ref"]] = p

    return {
        "fuente": USAL_CONCURSOS_URL,
        "actualizado": time.strftime("%Y-%m-%d %H:%M:%S"),
        "total": len(by_ref),
        "positions": sorted(by_ref.values(), key=lambda p: p["fecha"] or "", reverse=True),
    }


def match_live_to_areas() -> dict:
    """Load plazas.json and attach matching live PAD positions to each area by
    area-name substring match against BOCYL PDF titles (when available)."""
    live = _cached("live", CACHE_TTL, scrape_open_positions)
    plazas_path = STATIC_DIR / "plazas.json"
    plazas = json.loads(plazas_path.read_text(encoding="utf-8"))

    # Best-effort enrichment: try to pull PDF metadata for each BOCYL link.
    # The PDF title often includes area name. We only fetch up to 8 PDFs per call
    # to keep things fast, and we cache each individually.
    def _pdf_head(url: str) -> str | None:
        key = "pdf:" + url
        cached = _cache.get(key)
        if cached and time.time() - cached[0] < 24 * 3600:
            return cached[1]
        try:
            req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(req, timeout=10) as resp:
                # Only read the first 16 KB; PDF /Title is usually in header metadata.
                blob = resp.read(16 * 1024)
            # Look for /Title (...) or /Subject (...) in the PDF bytes
            m = re.search(rb"/Title\s*\(([^)]+)\)", blob)
            title = m.group(1).decode("latin-1", errors="replace") if m else None
            _cache[key] = (time.time(), title)
            return title
        except Exception:
            _cache[key] = (time.time(), None)
            return None

    fetched = 0
    for p in live["positions"]:
        if fetched >= 8:
            break
        if p.get("bocyl"):
            p["titulo"] = _pdf_head(p["bocyl"])
            fetched += 1

    # Try to match each position to an area by name
    all_areas = []
    for rama in plazas["ramas"]:
        for area in rama["areas"]:
            all_areas.append((rama["id"], area))

    matched_count = 0
    for pos in live["positions"]:
        title = (pos.get("titulo") or pos.get("raw") or "").lower()
        pos["matched"] = None
        # Strict match: area name substring in title
        for rama_id, area in all_areas:
            needle = area["nombre"].lower()
            if needle and needle in title:
                pos["matched"] = {"ramaId": rama_id, "areaId": area["id"], "areaNombre": area["nombre"]}
                matched_count += 1
                # Update area's plaza to this open one (prefer live "en curso" over stored)
                if pos["estado"] == "en curso":
                    area["plaza"] = {"ref": pos["ref"], "fecha": pos["fecha"] or "", "estado": "en curso"}
                break

    return {
        **live,
        "matched": matched_count,
        "plazas": plazas,
    }


def _pdf_cache_path(url: str) -> Path:
    safe = re.sub(r"[^a-zA-Z0-9]", "_", url.split("/")[-1]) or "pdf"
    return CACHE_DIR / f"bocyl-{safe}"


def _fetch_pdf(url: str) -> bytes:
    path = _pdf_cache_path(url)
    if path.exists() and time.time() - path.stat().st_mtime < PDF_CACHE_TTL:
        return path.read_bytes()
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=30) as r:
        data = r.read()
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)
    return data


# Common typo fixes pypdf introduces because of BOCYL's font kerning.
# E.g., "T rabajo" → "Trabajo", "Psicobiollogía" → "Psicobiología" (actual typo in source).
_PDF_SPACE_FIX = re.compile(r"\b([A-ZÁÉÍÓÚÑ]) ([a-záéíóúñü])")
def _clean_pdf_text(s: str) -> str:
    s = s.replace("\xa0", " ")
    # Undo spurious spaces that pypdf injects after isolated capitals (" T rabajo" → "Trabajo").
    s = _PDF_SPACE_FIX.sub(lambda m: m.group(1) + m.group(2), s)
    return re.sub(r"\s+", " ", s).strip()


PLAZA_BLOCK_RE = re.compile(
    r"PLAZAS?:\s*Profesor\s+Ayudante\s+Doctor\.?\s*"
    r"C[óo]digos?:?\s*([^\n]+?)\s*"
    r"(?:\n|\s){1,3}[ÁA]REA:\s*([^\n]+?)\s*"
    r"(?:\n|\s){1,3}DEPARTAMENTO:\s*([^\n]+?)(?=\s*COMISI[ÓO]N|\n|$)",
    re.IGNORECASE,
)


def extract_plazas_from_bocyl(url: str, convocatoria_ref: str, fecha: str) -> list[dict]:
    """Parse a BOCYL PDF and return every PAD plaza (G###/DB####) it defines."""
    try:
        from pypdf import PdfReader
        import io
    except ImportError:
        return []
    try:
        data = _fetch_pdf(url)
        reader = PdfReader(io.BytesIO(data))
    except Exception as e:
        print(f"[server] PDF fetch/parse failed for {url}: {e}")
        return []
    full = "\n".join(p.extract_text() or "" for p in reader.pages)
    # Normalise: join lines so our regex can match across soft wraps
    compact = re.sub(r"[ \t]+", " ", full)
    plazas = []
    for m in PLAZA_BLOCK_RE.finditer(compact):
        codes_raw, area, dept = m.groups()
        area = _clean_pdf_text(area)
        dept = _clean_pdf_text(dept)
        # Codes may be "G080/DB8016", "G010D/DB1019 y G010/DB1020", or "G028A/DB2862 y G028G/DB2863".
        for g, db in re.findall(r"(G\d+[A-Z]?)\s*/\s*(DB\d+)", codes_raw):
            plazas.append({
                "g": g, "db": db,
                "area": area, "departamento": dept,
                "convocatoria": convocatoria_ref,
                "fecha": fecha or "",
            })
    return plazas


def scrape_departamento_areas() -> dict:
    """Scrape each /departamento-* page and extract its official list of
    áreas de conocimiento. Returns {dept_name: {"url": str, "areas": [str]}}.

    This is the authoritative source for "what áreas exist" — the BOCYL only
    tells us what's currently being called for; the dept page lists everything.
    """
    page = _fetch(USAL_RAMAS_URL)
    page = html.unescape(page)
    links = re.findall(
        r'href="(/departamento-[a-z0-9\-]+)"[^>]*>\s*([^<]+)</a>',
        page, re.IGNORECASE,
    )
    # Deduplicate (some deps have multiple links on the page)
    seen: set[str] = set()
    unique: list[tuple[str, str]] = []
    for href, name in links:
        if href not in seen:
            seen.add(href)
            unique.append((href, name.strip()))

    result: dict[str, dict] = {}
    area_block_re = re.compile(
        r"Áreas de conocimiento\s*</h\d+>\s*<div[^>]*>\s*<ul>(.*?)</ul>",
        re.IGNORECASE | re.DOTALL,
    )
    li_re = re.compile(r"<li[^>]*>\s*([^<]+?)\s*</li>", re.IGNORECASE)

    for href, dept_name in unique:
        url = "https://usal.es" + href
        try:
            dept_html = _fetch(url)
        except Exception as e:
            result[dept_name] = {"url": url, "areas": [], "error": str(e)}
            continue
        dept_html = html.unescape(dept_html)
        m = area_block_re.search(dept_html)
        areas = [li.group(1).strip() for li in li_re.finditer(m.group(1))] if m else []
        result[dept_name] = {"url": url, "areas": areas}
    return result


def scrape_rama_departamento_map() -> dict:
    """Return {departamento_name: rama_slug} from usal.es/dptos-orden-ramas.

    Robust version: walks the HTML tracking the "current rama" whenever we
    hit a rama heading, and every <a href="/departamento-..."> link found
    after that heading is attributed to it. Immune to short names (Cirugía!)
    and ordering quirks.
    """
    page = _fetch(USAL_RAMAS_URL)
    page = html.unescape(page)
    rama_patterns = [
        ("artes", ["Artes y Humanidades", "Arte y Humanidades"]),
        ("salud", ["Ciencias de la Salud"]),
        ("sociales", ["Ciencias Sociales y Jurídicas"]),
        ("ingenieria", ["Ingeniería y Arquitectura"]),
        ("ciencias", ["Ciencias"]),  # last — substring of the others
    ]
    rama_display = {
        "artes": "Artes y Humanidades", "ciencias": "Ciencias",
        "salud": "Ciencias de la Salud",
        "sociales": "Ciencias Sociales y Jurídicas",
        "ingenieria": "Ingeniería y Arquitectura",
    }
    alternation = "|".join(re.escape(n) for _, names in rama_patterns for n in names)
    # Each token is either a rama heading or a departamento link.
    tok_re = re.compile(
        r"(?P<rama>" + alternation + r")"
        r"|<a[^>]+href=\"/departamento-[a-z0-9\-]+\"[^>]*>\s*(?P<name>[^<]+)</a>",
        re.IGNORECASE,
    )
    out: dict[str, str] = {}
    current: str | None = None
    for m in tok_re.finditer(page):
        if m.group("rama"):
            label = m.group("rama").lower()
            for slug, names in rama_patterns:
                if any(label == n.lower() for n in names):
                    current = slug
                    break
        elif m.group("name") and current:
            name = m.group("name").strip()
            out[name] = current
    return {"map": out, "rama_display": rama_display}


def _norm_name(s: str) -> str:
    import unicodedata
    s = unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode("ascii")
    return re.sub(r"[^a-z0-9 ]+", " ", s.lower()).strip()


def _fold_name(s: str) -> str:
    """Stronger normalization that also collapses all whitespace and punctuation.
    Used to detect PDF-extraction artifacts like "Molecu lar" -> "Molecular"
    or "Historia del Arte. Bellas Artes" vs "Historia del Arte / Bellas Artes".
    """
    import unicodedata
    s = unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode("ascii")
    return re.sub(r"[^a-z0-9]+", "", s.lower())


def build_catalog_from_bocyl() -> dict:
    """Discover the full áreas catalog from BOCYL PAD PDFs + rama/dept mapping.

    Strategy:
      1. Start with the canonical department list from usal.es/dptos-orden-ramas
         (~56 departments across 5 ramas). Every one of them appears in the
         catalog, even if it has no open PAD call right now.
      2. Parse every open BOCYL PDF for PAD plazas (G###/DB####, área, departamento).
      3. Fuzzy-match each BOCYL department against the canonical list using a
         fold that strips whitespace/punctuation/accents — collapses the common
         pypdf artifacts like "Molecu lar", "Mo derna", "Históri a".
      4. Attach each discovered area to its canonical department. Departments
         that BOCYL mentions but the canonical list doesn't go into a
         "no-oficial" bucket in the same rama (fallback by substring guess).
    """
    live = _cached("live", CACHE_TTL, scrape_open_positions)
    dept_map_data = _cached("rama_map", CACHE_TTL, scrape_rama_departamento_map)
    dept_to_rama: dict[str, str] = dept_map_data["map"]
    rama_display: dict[str, str] = dept_map_data["rama_display"]
    dept_areas = _cached("dept_areas", CACHE_TTL, scrape_departamento_areas)

    # Canonical lookups keyed by fold (stripped of whitespace/punctuation/accents)
    # so PDF extraction artefacts still match ("Molecu lar" == "molecular").
    canonical_dept_by_fold: dict[str, tuple[str, str]] = {
        _fold_name(name): (name, rama) for name, rama in dept_to_rama.items()
    }

    # Secondary index by unordered set of significant words, to catch cases
    # where BOCYL writes the same name with a different word order, e.g.
    # "Biología Animal, Parasitología, Ecología, Edafología…" vs
    # "Biología Animal, Ecología, Parasitología, Edafología…".
    def _word_set(s: str) -> frozenset[str]:
        import unicodedata
        s = unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode("ascii")
        return frozenset(w for w in re.split(r"[^a-z0-9]+", s.lower()) if len(w) >= 4)

    canonical_dept_by_wordset: dict[frozenset[str], tuple[str, str]] = {
        _word_set(name): (name, rama) for name, rama in dept_to_rama.items()
    }

    def reconcile_dept(bocyl_dept: str) -> tuple[str, str, bool]:
        """Return (canonical_name, rama_slug, is_official)."""
        fold = _fold_name(bocyl_dept)
        if fold in canonical_dept_by_fold:
            name, rama = canonical_dept_by_fold[fold]
            return name, rama, True
        # Substring match either way (handles "Historia del Arte / Bellas Artes"
        # vs "Historia del Arte Bellas Artes" after fold, or shorter BOCYL forms).
        for cf, (name, rama) in canonical_dept_by_fold.items():
            if cf and (cf in fold or fold in cf):
                return name, rama, True
        # Same set of significant words, any order — catches permutations.
        bws = _word_set(bocyl_dept)
        if bws:
            hit = canonical_dept_by_wordset.get(bws)
            if hit:
                return hit[0], hit[1], True
            # Near-match: 90%+ of words in common (handles a dropped word)
            for cws, (name, rama) in canonical_dept_by_wordset.items():
                if not cws: continue
                overlap = len(bws & cws)
                if overlap >= max(3, int(0.8 * max(len(bws), len(cws)))):
                    return name, rama, True
        return bocyl_dept, "sociales", False  # fallback bucket for genuine unknowns

    # Aggregate every plaza from every live BOCYL PDF
    all_plazas: list[dict] = []
    for p in live["positions"]:
        if not p.get("bocyl"):
            continue
        all_plazas.extend(extract_plazas_from_bocyl(p["bocyl"], p["ref"], p["fecha"] or ""))

    # Group by (rama_slug, canonical_dept_name) → { area_name → newest plaza }
    areas_by_dept: dict[tuple[str, str], dict[str, dict]] = {}
    unofficial_depts: set[tuple[str, str]] = set()
    for p in all_plazas:
        canonical, rama, official = reconcile_dept(p["departamento"])
        key = (rama, canonical)
        bucket = areas_by_dept.setdefault(key, {})
        existing = bucket.get(p["area"])
        if not existing or (p["fecha"] or "") > (existing.get("fecha") or ""):
            bucket[p["area"]] = p
        if not official:
            unofficial_depts.add(key)

    def _slug(s: str, maxlen: int = 48) -> str:
        return _norm_name(s).replace(" ", "-")[:maxlen] or "x"

    ramas_out = []
    for rama_slug in ["artes", "ciencias", "salud", "sociales", "ingenieria"]:
        # All canonical departments in this rama, even those with no open plaza.
        canonical_in_rama = sorted(
            [name for name, r in dept_to_rama.items() if r == rama_slug]
        )
        depts_out = []
        for dept_name in canonical_in_rama:
            # Authoritative area list from the department's USAL page.
            official_areas = dept_areas.get(dept_name, {}).get("areas", [])
            official_by_fold = {_fold_name(a): a for a in official_areas if a}
            official_by_wordset = {}
            for a in official_areas:
                bws = frozenset(w for w in re.split(r"[^a-z0-9]+", _norm_name(a)) if len(w) >= 4)
                if bws: official_by_wordset[bws] = a
            # BOCYL-discovered plazas for this dept (by area name).
            bocyl_map = areas_by_dept.get((rama_slug, dept_name), {})
            # Reconcile each BOCYL area name to the official one when possible.
            reconciled: dict[str, dict] = {}
            for area_name, plaza in bocyl_map.items():
                fold = _fold_name(area_name)
                target = official_by_fold.get(fold)
                if not target:
                    for cf, off_name in official_by_fold.items():
                        if cf and (cf in fold or fold in cf):
                            target = off_name; break
                if not target:
                    bws = frozenset(w for w in re.split(r"[^a-z0-9]+", _norm_name(area_name)) if len(w) >= 4)
                    target = official_by_wordset.get(bws)
                reconciled[target or area_name] = plaza

            areas_out = []
            # Emit EVERY official area — with or without an open plaza.
            for area_name in official_areas:
                plaza = reconciled.get(area_name)
                areas_out.append({
                    "id": _slug(area_name),
                    "nombre": area_name,
                    "plaza": (
                        {
                            "ref": plaza["db"],
                            "fecha": plaza["fecha"],
                            "estado": "en curso",
                            "convocatoria": plaza["convocatoria"],
                        }
                        if plaza else None
                    ),
                })
            # Append any BOCYL-discovered areas that didn't match the official list
            # (possible new/obscure áreas USAL's dept page hasn't updated yet).
            for area_name, plaza in sorted(bocyl_map.items()):
                if area_name in reconciled: continue
                matched = any(reconciled.get(a) is plaza for a in official_areas)
                if matched: continue
                if any(a["nombre"] == area_name for a in areas_out): continue
                areas_out.append({
                    "id": _slug(area_name),
                    "nombre": area_name,
                    "no_oficial": True,
                    "plaza": {
                        "ref": plaza["db"],
                        "fecha": plaza["fecha"],
                        "estado": "en curso",
                        "convocatoria": plaza["convocatoria"],
                    },
                })
            # If somehow we have nothing (dept page was empty and no BOCYL hit),
            # add a placeholder so the user can still proceed.
            if not areas_out:
                areas_out.append({
                    "id": _slug(dept_name),
                    "nombre": "Sin áreas listadas",
                    "placeholder": True,
                    "plaza": None,
                })
            depts_out.append({
                "id": _slug(dept_name),
                "nombre": dept_name,
                "oficial": True,
                "url": dept_areas.get(dept_name, {}).get("url"),
                "areas": areas_out,
            })
        # Non-official departments that fell into this rama (unrecognised by
        # the canonical list but extracted from BOCYL).
        for key in sorted(unofficial_depts):
            r, dept_name = key
            if r != rama_slug:
                continue
            if any(d["nombre"] == dept_name for d in depts_out):
                continue
            areas_map = areas_by_dept.get(key, {})
            areas_out = [
                {
                    "id": _slug(area_name),
                    "nombre": area_name,
                    "plaza": {
                        "ref": plaza["db"],
                        "fecha": plaza["fecha"],
                        "estado": "en curso",
                        "convocatoria": plaza["convocatoria"],
                    },
                }
                for area_name, plaza in sorted(areas_map.items())
            ]
            depts_out.append({
                "id": _slug(dept_name),
                "nombre": dept_name,
                "oficial": False,
                "areas": areas_out,
            })
        ramas_out.append({
            "id": rama_slug,
            "nombre": rama_display[rama_slug],
            "departamentos": depts_out,
        })

    areas_total = sum(sum(len(d["areas"]) for d in r["departamentos"]) for r in ramas_out)
    depts_total = sum(len(r["departamentos"]) for r in ramas_out)
    depts_with_plazas = sum(
        sum(1 for d in r["departamentos"] if d["areas"]) for r in ramas_out
    )
    return {
        "_meta": {
            "fuente": "USAL · áreas oficiales por departamento + BOCYL (DB#### y fechas)",
            "actualizado": time.strftime("%Y-%m-%d %H:%M:%S"),
            "areas_total": areas_total,
            "departamentos_total": depts_total,
            "departamentos_con_plaza_abierta": depts_with_plazas,
            "bocyl_plazas_total": len(all_plazas),
            "pdfs_procesados": len([p for p in live["positions"] if p.get("bocyl")]),
            "departamentos_no_oficiales": sorted({n for _, n in unofficial_depts}),
        },
        "ramas": ramas_out,
    }


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        # Quieter logs
        print("[server]", fmt % args)

    def _json(self, status: HTTPStatus, data: object):
        body = json.dumps(data, ensure_ascii=False, indent=2).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path.startswith("/api/plazas/live"):
            force = "force=1" in self.path or "refresh=1" in self.path
            try:
                data = _cached("live", CACHE_TTL, scrape_open_positions, force=force)
                # Annotate the response with cache metadata so the frontend can
                # show "fetched X days ago" and offer a manual refresh.
                entry = _cache.get("live")
                if entry:
                    data = {**data, "cachedAt": entry[0], "cacheTTL": CACHE_TTL}
                return self._json(HTTPStatus.OK, data)
            except Exception as e:
                return self._json(HTTPStatus.BAD_GATEWAY, {"error": str(e)})
        if self.path.startswith("/api/plazas/match"):
            try:
                data = match_live_to_areas()
                return self._json(HTTPStatus.OK, data)
            except Exception as e:
                return self._json(HTTPStatus.BAD_GATEWAY, {"error": str(e)})
        if self.path.startswith("/api/plazas/catalog"):
            force = "force=1" in self.path
            try:
                data = _cached("catalog", CACHE_TTL, build_catalog_from_bocyl, force=force)
                entry = _cache.get("catalog")
                if entry:
                    data = {**data, "cachedAt": entry[0], "cacheTTL": CACHE_TTL}
                return self._json(HTTPStatus.OK, data)
            except Exception as e:
                import traceback; traceback.print_exc()
                return self._json(HTTPStatus.BAD_GATEWAY, {"error": str(e)})
        if self.path.startswith("/api/health"):
            return self._json(HTTPStatus.OK, {"ok": True, "time": time.time()})
        # Fall through to static file serving
        return super().do_GET()


def main(port: int = 8000):
    os.chdir(STATIC_DIR)
    _load_disk_cache()
    live = _cache.get("live")
    if live:
        age_h = (time.time() - live[0]) / 3600
        print(f"[server] cache loaded (live plazas cached {age_h:.1f}h ago)")
    addr = ("0.0.0.0", port)
    with ThreadingHTTPServer(addr, Handler) as httpd:
        print(f"[server] Baremo PAD dev server on http://localhost:{port}")
        print(f"[server] Serving: {STATIC_DIR}")
        print(f"[server] API: /api/plazas/live (?force=1)  /api/plazas/match  /api/health")
        print(f"[server] Cache TTL: {CACHE_TTL//3600}h (weekly)")
        httpd.serve_forever()


def build_static_data() -> None:
    """Write docs/data/{catalog,live}.json so the site works with no backend.

    This is what the GitHub Actions job runs weekly: the scraper's whole point
    is to produce a JSON blob, and a JSON blob is something GitHub Pages can
    serve on its own. No server in production, just a refreshed file.
    """
    _load_disk_cache()
    live = _cached("live", CACHE_TTL, scrape_open_positions, force=True)
    catalog = _cached("catalog", CACHE_TTL, build_catalog_from_bocyl, force=True)
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    stamp = time.strftime("%Y-%m-%d %H:%M:%S")
    for name, payload in (("catalog", catalog), ("live", live)):
        path = DATA_DIR / f"{name}.json"
        path.write_text(
            json.dumps({**payload, "generadoEn": stamp}, ensure_ascii=False, indent=1),
            encoding="utf-8",
        )
        print(f"[build] {path} ({path.stat().st_size // 1024} KB)")
    meta = catalog.get("_meta", {})
    print(f"[build] {meta.get('areas_total')} áreas · "
          f"{meta.get('departamentos_total')} departamentos · "
          f"{live.get('total')} convocatorias abiertas")


if __name__ == "__main__":
    import sys
    # --build-catalog: regenerate the static JSON the published site reads.
    if "--build-catalog" in sys.argv:
        build_static_data()
        sys.exit(0)
    # --scrape-only: run the scraper once, write JSON to stdout, exit.
    # Intended for cron jobs or container healthchecks — no HTTP server.
    if "--scrape-only" in sys.argv:
        data = scrape_open_positions()
        print(json.dumps(data, ensure_ascii=False, indent=2))
        sys.exit(0)
    # Port: env var first (for Docker), then positional argv, then 8000.
    p = int(os.environ.get("PORT", "8000"))
    for arg in sys.argv[1:]:
        if arg.isdigit():
            p = int(arg); break
    main(p)
