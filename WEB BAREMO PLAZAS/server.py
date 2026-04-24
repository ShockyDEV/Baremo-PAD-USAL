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
    plazas_path = ROOT / "plazas.json"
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


def scrape_rama_departamento_map() -> dict:
    """Return {departamento_name: rama_name} from usal.es/dptos-orden-ramas.

    The page lists departments as <li> entries grouped by rama headings.
    We follow a simple state machine: walk the HTML, update the current rama
    when we see a known rama heading, and attach any department <li> to it.
    """
    page = _fetch(USAL_RAMAS_URL)
    page = html.unescape(page)
    rama_names = [
        "Artes y Humanidades", "Arte y Humanidades",
        "Ciencias de la Salud",
        "Ciencias Sociales y Jurídicas",
        "Ingeniería y Arquitectura",
        "Ciencias",  # last — is a substring of the others
    ]
    # Normalise rama aliases to canonical slugs matching our existing JSON
    rama_slug = {
        "artes y humanidades": "artes", "arte y humanidades": "artes",
        "ciencias": "ciencias",
        "ciencias de la salud": "salud",
        "ciencias sociales y jurídicas": "sociales",
        "ingeniería y arquitectura": "ingenieria",
    }
    rama_display = {
        "artes": "Artes y Humanidades", "ciencias": "Ciencias",
        "salud": "Ciencias de la Salud",
        "sociales": "Ciencias Sociales y Jurídicas",
        "ingenieria": "Ingeniería y Arquitectura",
    }
    # Walk tokens in order: either a rama heading or a <li>...</li>
    out: dict[str, str] = {}
    current: str | None = None
    tok_re = re.compile(
        r"(?P<rama>" + "|".join(re.escape(n) for n in rama_names) + r")"
        r"|<li[^>]*>(?P<li>.*?)</li>",
        re.IGNORECASE | re.DOTALL,
    )
    for m in tok_re.finditer(page):
        if m.group("rama"):
            key = m.group("rama").lower()
            current = rama_slug.get(key, current)
        elif m.group("li") and current:
            txt = _strip_tags(m.group("li"))
            # Filter out nav items — dept names usually have 3+ words or accents
            if len(txt) >= 8 and not txt.startswith(("▸", "»")) and "/" not in txt[:3]:
                out[txt] = current
    return {"map": out, "rama_display": rama_display}


def _norm_name(s: str) -> str:
    import unicodedata
    s = unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode("ascii")
    return re.sub(r"[^a-z0-9 ]+", " ", s.lower()).strip()


def build_catalog_from_bocyl() -> dict:
    """Discover the full áreas catalog from BOCYL PAD PDFs + rama/dept mapping.

    Returns a structure compatible with the frontend's expected plazas.json:
      { ramas: [ { id, nombre, areas: [ { id, nombre, plaza:{ref,fecha,estado} } ] } ] }
    """
    live = _cached("live", CACHE_TTL, scrape_open_positions)
    dept_map_data = _cached("rama_map", CACHE_TTL, scrape_rama_departamento_map)
    dept_to_rama: dict[str, str] = dept_map_data["map"]
    rama_display: dict[str, str] = dept_map_data["rama_display"]

    # Fuzzy lookup from dept name to rama slug
    dept_norm = {_norm_name(k): v for k, v in dept_to_rama.items()}

    def guess_rama(dept: str) -> str:
        key = _norm_name(dept)
        if key in dept_norm:
            return dept_norm[key]
        # Substring fallback (useful when BOCYL shortens "Historia Medieval, Moderna..." etc.)
        for k, v in dept_norm.items():
            if k in key or key in k:
                return v
        return "sociales"  # sensible default bucket for unknowns

    # Aggregate every plaza from every live BOCYL PDF
    all_plazas: list[dict] = []
    for p in live["positions"]:
        if not p.get("bocyl"):
            continue
        all_plazas.extend(extract_plazas_from_bocyl(p["bocyl"], p["ref"], p["fecha"] or ""))

    # Group: rama_slug → { dept_name → { area_name → newest plaza } }
    catalog: dict[str, dict[str, dict[str, dict]]] = {}
    for p in all_plazas:
        rama = guess_rama(p["departamento"])
        rama_bucket = catalog.setdefault(rama, {})
        dept_bucket = rama_bucket.setdefault(p["departamento"], {})
        existing = dept_bucket.get(p["area"])
        # Keep the newest convocatoria per area
        if not existing or (p["fecha"] or "") > (existing.get("fecha") or ""):
            dept_bucket[p["area"]] = p

    def _slug(s: str, maxlen: int = 48) -> str:
        return _norm_name(s).replace(" ", "-")[:maxlen] or "x"

    ramas_out = []
    for rama_slug in ["artes", "ciencias", "salud", "sociales", "ingenieria"]:
        depts = catalog.get(rama_slug, {})
        if not depts:
            continue
        depts_out = []
        for dept_name, areas_map in sorted(depts.items()):
            areas_out = []
            for area_name, plaza in sorted(areas_map.items()):
                areas_out.append({
                    "id": _slug(area_name),
                    "nombre": area_name,
                    "plaza": {
                        "ref": plaza["db"],
                        "fecha": plaza["fecha"],
                        "estado": "en curso",
                        "convocatoria": plaza["convocatoria"],
                    },
                })
            depts_out.append({
                "id": _slug(dept_name),
                "nombre": dept_name,
                "areas": areas_out,
            })
        ramas_out.append({
            "id": rama_slug,
            "nombre": rama_display[rama_slug],
            "departamentos": depts_out,
        })

    return {
        "_meta": {
            "fuente": "USAL · sincronización automática desde BOCYL (pypdf + regex)",
            "actualizado": time.strftime("%Y-%m-%d %H:%M:%S"),
            "areas_total": sum(sum(len(d["areas"]) for d in r["departamentos"]) for r in ramas_out),
            "departamentos_total": sum(len(r["departamentos"]) for r in ramas_out),
            "bocyl_plazas_total": len(all_plazas),
            "pdfs_procesados": len([p for p in live["positions"] if p.get("bocyl")]),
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
    import os
    os.chdir(ROOT)
    _load_disk_cache()
    live = _cache.get("live")
    if live:
        age_h = (time.time() - live[0]) / 3600
        print(f"[server] cache loaded (live plazas cached {age_h:.1f}h ago)")
    addr = ("0.0.0.0", port)
    with ThreadingHTTPServer(addr, Handler) as httpd:
        print(f"[server] Baremo PAD dev server on http://localhost:{port}")
        print(f"[server] Serving: {ROOT}")
        print(f"[server] API: /api/plazas/live (?force=1)  /api/plazas/match  /api/health")
        print(f"[server] Cache TTL: {CACHE_TTL//3600}h (weekly)")
        httpd.serve_forever()


if __name__ == "__main__":
    import sys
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
