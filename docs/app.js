/* =========================================================================
   Baremo PAD USAL — lógica de aplicación
   ========================================================================= */

/* -------------------- BAREMO (vigente, tras modificación 18/12/2025) -------------------- */
const BAREMO = [
  { id: "I", title: "Formación académica e investigadora", max: 13, subs: [
    { id: "1.1", title: "Expediente académico", max: 6.5,
      note: "Topes para PAD por ítem: grado 4 (escala 1–4); máster 1; tesis 0,2; títulos adicionales 0,7; idiomas C1+ y otras titulaciones 0,6",
      caps: {
        grado: { label: "Expediente de grado", max: 4 },
        master: { label: "Expediente de máster", max: 1 },
        tesis: { label: "Calificación de la tesis", max: 0.2 },
        adicionales: { label: "Grados, másteres o doctorados adicionales", max: 0.7 },
        otras: { label: "Otras titulaciones oficiales", max: 0.6 },
      },
      presets: [
        { label: "Grado / Licenciatura (nota máxima, escala 1-4)", pts: 4, cap: "grado" },
        { label: "Un máster oficial + tesina (máximo)", pts: 1, cap: "master" },
        { label: "Tesis Sobresaliente Cum Laude o Mención Internacional", pts: 0.2, cap: "tesis" },
        { label: "Grado adicional", pts: 0.2, cap: "adicionales" },
        { label: "Máster oficial adicional", pts: 0.1, cap: "adicionales" },
        { label: "Doctorado adicional", pts: 0.2, cap: "adicionales" },
        { label: "Título propio >200 h", pts: 0.05, cap: "adicionales" },
        { label: "Certificación de idioma C1 o superior", pts: 0.15, cap: "otras" },
      ] },
    { id: "1.2", title: "Contratos de investigación", max: 6.5,
      note: "Predoc = art. 21 Ley de Ciencia · Postdoc = art. 22 y 23 · «Otros» = contratos o becas de proyectos. Topes para PAD por ítem: predoctorales 3; postdoctorales 3; otros 0,5",
      caps: {
        predoc: { label: "Contratos predoctorales", max: 3 },
        postdoc: { label: "Contratos postdoctorales", max: 3 },
        // Sumar varios de este tipo no puede pasar del máximo de un Juan de la Cierva.
        postdocOtros: { label: "Otros contratos postdoctorales", max: 2, dentroDe: "postdoc" },
        otros: { label: "Otros contratos de investigación", max: 0.5 },
      },
      presets: [
      { label: "Contrato predoctoral nacional (FPI/FPU)", pts: 0.75, unitLabel: "años de contrato", step: 0.5, cap: "predoc" },
      { label: "Contrato predoctoral regional", pts: 0.675, unitLabel: "años de contrato", step: 0.5, cap: "predoc" },
      { label: "Contrato predoctoral local/propio", pts: 0.6, unitLabel: "años de contrato", step: 0.5, cap: "predoc" },
      { label: "Contrato Ramón y Cajal / Beatriz Galindo / Atrae", pts: 3, per: 2, unitLabel: "años de contrato", step: 0.5, cap: "postdoc" },
      { label: "Contrato Juan de la Cierva / Marie Curie", pts: 2, per: 2, unitLabel: "años de contrato", step: 0.5, cap: "postdoc" },
      { label: "Otro contrato postdoctoral (art. 22-23)", pts: 1, per: 2, unitLabel: "años de contrato", step: 0.5, cap: "postdocOtros" },
      { label: "Otro contrato de investigación (beca/contrato de proyecto)", pts: 0.1, unitLabel: "años a tiempo completo", step: 0.5, cap: "otros" },
    ] },
  ] },
  { id: "II", title: "Docencia", max: 11, subs: [
    { id: "2.1", title: "Experiencia docente en titulaciones oficiales", max: 6,
      note: "1 pt/año con ≥180 h impartidas · las dedicaciones inferiores se prorratean", presets: [
      { label: "Docencia en centro público", pts: 1, per: 180, unitLabel: "horas impartidas" },
      { label: "Docencia en centro privado/adscrito", pts: 0.5, per: 180, unitLabel: "horas impartidas" },
    ] },
    { id: "2.2", title: "Formación a lo largo de la vida / REA", max: 1.5,
      note: "Topes para PAD por ítem: cursos docentes impartidos 0,8; recursos educativos abiertos 0,3; títulos no oficiales 0,4",
      caps: {
        impartidos: { label: "Cursos docentes impartidos", max: 0.8 },
        rea: { label: "Recursos educativos abiertos", max: 0.3 },
        propios: { label: "Docencia en títulos no oficiales", max: 0.4 },
      },
      presets: [
      { label: "Curso docente impartido", pts: 0.1, per: 10, unitLabel: "horas impartidas", cap: "impartidos" },
      { label: "Recurso educativo abierto (REA)", pts: 0.1, unitLabel: "REA creados", cap: "rea" },
      { label: "Títulos propios / MOOC", pts: 0.1, per: 100, unitLabel: "horas", cap: "propios" },
    ] },
    { id: "2.3", title: "Calidad de la actividad docente", max: 1, presets: [
      { label: "Evaluación Docentia «Excelente»", pts: 1 },
      { label: "Evaluación Docentia «Muy Favorable»", pts: 0.5 },
      { label: "Evaluación Docentia «Favorable» o quinquenio", pts: 0.1 },
      { label: "Encuestas docentes media >4/5 (5 años)", pts: 0.4 },
      { label: "Encuestas docentes media >3,5/5 (5 años)", pts: 0.2 },
    ] },
    { id: "2.4", title: "Proyectos e innovación docente", max: 1.5,
      note: "Topes para PAD por ítem: proyectos de innovación 0,7; formación recibida 0,3 (0,1 cada 50 h); publicaciones docentes 0,3; congresos docentes 0,2",
      caps: {
        proyectos: { label: "Proyectos de innovación docente", max: 0.7 },
        formacion: { label: "Formación docente recibida", max: 0.3 },
        publicaciones: { label: "Publicaciones docentes", max: 0.3 },
        congresos: { label: "Congresos docentes", max: 0.2 },
      },
      presets: [
      { label: "Participación en proyecto de innovación docente", pts: 0.1, unitLabel: "proyectos", cap: "proyectos" },
      { label: "Formación docente recibida", pts: 0.1, per: 50, unitLabel: "horas de formación", cap: "formacion" },
      { label: "Publicación docente (autor único / coord.)", pts: 0.2, cap: "publicaciones" },
      { label: "Publicación docente (coautor / capítulo)", pts: 0.1, cap: "publicaciones" },
      { label: "Conferencia invitada en congreso docente", pts: 0.2, cap: "congresos" },
      { label: "Comunicación en congreso docente", pts: 0.1, cap: "congresos" },
    ] },
    { id: "2.5", title: "Tutorización docente", max: 1,
      note: "TFG/TFM: 0,1 pts por cada 10 dirigidos, prorrateado · máx. 10 por año", presets: [
      { label: "TFG o TFM dirigidos", pts: 0.1, per: 10, unitLabel: "TFG/TFM dirigidos" },
      { label: "Tutorización de investigador predoctoral", pts: 0.2, unitLabel: "investigadores" },
      { label: "Tutorización de alumno con beca de colaboración", pts: 0.05, unitLabel: "alumnos" },
      { label: "Coordinación de prácticas externas", pts: 0.1, unitLabel: "cursos" },
      { label: "Tutor académico de prácticas", pts: 0.02, unitLabel: "cursos" },
    ] },
  ] },
  { id: "III", title: "Investigación", max: 11, subs: [
    { id: "3.1", title: "Proyectos competitivos (participación)", max: 1.5,
      note: "Puntos por cada 3 años de participación · se prorratea si la duración es menor", presets: [
      { label: "Proyecto europeo / internacional", pts: 0.5, per: 3, unitLabel: "años de participación", step: 0.5 },
      { label: "Proyecto nacional", pts: 0.3, per: 3, unitLabel: "años de participación", step: 0.5 },
      { label: "Proyecto regional", pts: 0.2, per: 3, unitLabel: "años de participación", step: 0.5 },
      { label: "Proyecto local / otro", pts: 0.05, per: 3, unitLabel: "años de participación", step: 0.5 },
    ] },
    { id: "3.2", title: "Publicaciones científicas", max: 6,
      note: "Suma máxima C+D = 2 pts. La clasificación A/B/C/D la determina la comisión de cada plaza.",
      // C+D es un límite de suma, no un ítem: no entra en la regla de saturación.
      caps: { cd: { label: "Categorías C y D", max: 2, match: /Categoría [CD]\b/, saturacion: false } },
      presets: [
        { label: "Publicación Categoría A", pts: 0.6 },
        { label: "Publicación Categoría B", pts: 0.3 },
        { label: "Publicación Categoría C", pts: 0.15, cap: "cd" },
        { label: "Publicación Categoría D", pts: 0.075, cap: "cd" },
      ] },
    { id: "3.3", title: "Congresos, divulgación y transferencia", max: 1.25, presets: [
      { label: "Conferencia invitada en congreso internacional", pts: 0.2 },
      { label: "Comunicación oral internacional", pts: 0.1 },
      { label: "Póster internacional", pts: 0.05 },
      { label: "Conferencia invitada en congreso nacional", pts: 0.1 },
      { label: "Comunicación oral nacional", pts: 0.05 },
      { label: "Póster nacional", pts: 0.02 },
      { label: "Actividad de divulgación", pts: 0.1 },
      { label: "Contrato art. 60 LOSU (1 año, >6 meses)", pts: 0.05 },
    ] },
    { id: "3.4", title: "Sexenios de investigación / transferencia", max: 0.25,
      presets: [ { label: "Sexenio reconocido", pts: 0.25 } ] },
    { id: "3.5", title: "Estancias en universidades y centros", max: 2,
      note: "PAD: hasta 0,2 pts por mes, ponderado si la duración es inferior", presets: [
      { label: "Estancia de investigación", pts: 0.2, unitLabel: "meses de estancia", step: 0.5 },
    ] },
  ] },
  { id: "IV", title: "Liderazgo", max: 1, subs: [
    { id: "4.1", title: "Dirección de equipos / proyectos", max: 0.2, presets: [
      { label: "IP proyecto europeo", pts: 0.3, per: 3, unitLabel: "años como IP", step: 0.5 },
      { label: "IP proyecto nacional", pts: 0.2, per: 3, unitLabel: "años como IP", step: 0.5 },
      { label: "IP proyecto regional", pts: 0.1, per: 3, unitLabel: "años como IP", step: 0.5 },
      { label: "Dirección proyecto innovación docente", pts: 0.1, unitLabel: "proyectos" },
    ] },
    { id: "4.2", title: "Dirección de tesis doctorales", max: 0.1,
      note: "0,2 pts por tesis, a repartir si hay codirección; el máximo en PAD es 0,1",
      presets: [ { label: "Tesis doctoral dirigida (finalizada)", pts: 0.2, unitLabel: "tesis dirigidas" } ] },
    { id: "4.3", title: "Cargos de dirección y gestión", max: 0.1, presets: [
      { label: "Vicerrector / Decano / Director Dpto.", pts: 0.2, unitLabel: "años en el cargo", step: 0.5 },
      { label: "Secretario / Vicedecano / Coord. Grado o Máster", pts: 0.1, unitLabel: "años en el cargo", step: 0.5 },
      { label: "Coord. prácticas o Erasmus", pts: 0.05, unitLabel: "años en el cargo", step: 0.5 },
      { label: "Órgano colegiado relevante", pts: 0.05, unitLabel: "años", step: 0.5 },
    ] },
    { id: "4.4", title: "Responsabilidad en órganos científicos", max: 0.1, presets: [
      { label: "Año en consejo editorial / sociedad científica", pts: 0.1 },
      { label: "Dirección de foro / comité / mesa de congreso", pts: 0.05 },
      { label: "Revisión de artículo o proyecto", pts: 0.01 },
    ] },
    { id: "4.5", title: "Premios y reconocimientos", max: 0.5, presets: [
      { label: "Premio Fin de Grado", pts: 0.2 },
      { label: "Premio Fin de Máster", pts: 0.1 },
      { label: "Premio extraordinario de Doctorado", pts: 0.2 },
      { label: "Premio internacional a la excelencia", pts: 0.5 },
      { label: "Premio nacional a la excelencia", pts: 0.1 },
    ] },
  ] },
  { id: "V", title: "Actividad profesional", max: 2, subs: [
    { id: "5.1", title: "Experiencia profesional fuera de la academia", max: 2,
      note: "Máx. 1 pt/año · tope acumulado equivalente a 2 años", presets: [
      { label: "Año de experiencia profesional (máximo)", pts: 1 },
      { label: "Medio año de experiencia profesional", pts: 0.5 },
    ] },
  ] },
  { id: "VI", title: "Méritos preferentes", max: 8,
    note: "Hasta 2 pts base + 6 pts si tienes acreditación ANECA/ACCUA (D.T. 3ª LOSU, hasta 12/04/2027)",
    subs: [
    { id: "6.1", title: "Relación previa como PDI en universidad pública", max: 2,
      note: "No cuentan los contratos ni becas de investigación · se prorratea si dura menos de un año", presets: [
      { label: "PDI a tiempo completo", pts: 1, unitLabel: "años de contrato", step: 0.5 },
      { label: "PDI a tiempo parcial (asociado/sustituto/visitante)", pts: 0.5, unitLabel: "años de contrato", step: 0.5 },
    ] },
    { id: "6.3", title: "Acreditación ANECA/ACCUA a PAD o superior", max: 6,
      note: "Solo marcar si dispones de acreditación vigente",
      presets: [ { label: "Acreditación PAD vigente", pts: 6 } ] },
  ] },
];

/* Context notes per rama (for 3.2) */
const RAMA_CONTEXT = {
  artes:      { "3.2": "En <strong>Artes y Humanidades</strong>, las comisiones USAL suelen usar SPI (Scholarly Publishers Indicators) para editoriales, MIAR, CIRC, ERIH+ y sellos FECYT como criterios orientativos." },
  ciencias:   { "3.2": "En <strong>Ciencias</strong>, las comisiones suelen aplicar JCR (Q1–Q4) y Scopus (SJR). Los artículos en Q1 suelen considerarse Categoría A." },
  salud:      { "3.2": "En <strong>Ciencias de la Salud</strong>, se aplica JCR y Scopus (SJR). Los artículos en Q1 con factor de impacto alto suelen corresponder a Categoría A." },
  sociales:   { "3.2": "En <strong>Ciencias Sociales y Jurídicas</strong>, se combinan JCR, Scopus, SPI, DICE/Latindex y ERIH+ según subárea." },
  ingenieria: { "3.2": "En <strong>Ingeniería y Arquitectura</strong>, se usa JCR, Scopus y actas de congresos indexados (CORE, GII-GRIN-SCIE). Las actas A/A* se equiparan habitualmente a Categoría A." },
};

/* -------------------- Storage --------------------
   Supports either the ambient window.storage API or plain localStorage.
   Falls back gracefully so the app keeps working as a static site.
--------------------------------------------------- */
const KEY = "baremo-pad-usal-v2";
const THEME_KEY = "baremo-pad-theme";
let storageOK = true;
let PLAZAS = null;

const storageAdapter = (() => {
  if (typeof window.storage !== "undefined") {
    return {
      get: async (k) => window.storage.get(k),
      set: async (k, v) => window.storage.set(k, v),
      backend: "host",
    };
  }
  if (typeof localStorage !== "undefined") {
    return {
      get: async (k) => { try { const s = localStorage.getItem(k); return s ? JSON.parse(s) : null; } catch { return null; } },
      set: async (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
      backend: "local",
    };
  }
  return null;
})();

async function loadState() {
  if (!storageAdapter) {
    storageOK = false;
    toast("Almacenamiento no disponible — los datos no persistirán.", { error: true, ttl: 5500 });
    return null;
  }
  try { return (await storageAdapter.get(KEY)) || null; }
  catch (e) { console.error(e); toast("Error al cargar los datos guardados.", { error: true }); return null; }
}

let saveTimer = null;
async function saveState() {
  if (!storageOK || !storageAdapter) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try { await storageAdapter.set(KEY, state); flashSave(); }
    catch (e) { console.error(e); toast("No se pudo guardar.", { error: true }); }
  }, 400);
}

function flashSave() {
  const el = document.getElementById("saveInd");
  if (!el) return;
  el.dataset.show = "true";
  clearTimeout(flashSave._t);
  flashSave._t = setTimeout(() => { el.dataset.show = "false"; }, 1400);
}

/* -------------------- State -------------------- */
let state = {
  ramaId: null,
  deptId: null,
  areaId: null,
  items: {},
  collapsed: {},
  openForm: null,
};

/* -------------------- Helpers -------------------- */
const uid = () => Math.random().toString(36).slice(2, 10);
const fmt = n => (Math.round(n * 1000) / 1000).toFixed(2).replace(".", ",");
const fmtMax = n => String(Math.round(n * 100) / 100).replace(".", ",");
// Cantidades: enteras sin decimales ("14"), fraccionarias con coma ("1,5")
const fmtQty = n => String(Math.round(n * 100) / 100).replace(".", ",");
function relTime(ts) {
  const d = Date.now() - ts;
  const s = Math.floor(d / 1000);
  if (s < 60) return "hace unos segundos";
  const m = Math.floor(s / 60); if (m < 60) return `hace ${m} min`;
  const h = Math.floor(m / 60); if (h < 24) return `hace ${h} h`;
  const dy = Math.floor(h / 24); if (dy === 1) return "hace 1 día";
  if (dy < 30) return `hace ${dy} días`;
  const mo = Math.floor(dy / 30); if (mo === 1) return "hace 1 mes";
  return `hace ${mo} meses`;
}
function fmtFecha(f) {
  if (!f) return "";
  const [y, m] = f.split("-");
  const meses = ["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
  return `${meses[+m - 1]} ${y}`;
}

function getRama(ramaId) {
  return PLAZAS && PLAZAS.ramas.find(r => r.id === ramaId);
}
function getDepartamentos(ramaId) {
  const r = getRama(ramaId);
  if (!r) return [];
  // New three-level schema has `departamentos`. Fallback: wrap flat `areas`
  // in a synthetic single department so the old static plazas.json keeps working.
  if (r.departamentos) return r.departamentos;
  if (r.areas) return [{ id: "_todas", nombre: "Áreas", areas: r.areas }];
  return [];
}
function getDepartamento(ramaId, deptId) {
  return getDepartamentos(ramaId).find(d => d.id === deptId) || null;
}
function getArea(ramaId, deptId, areaId) {
  // Back-compat: the old API was getArea(rama, area). If only 2 args, search
  // every department for the area.
  if (arguments.length === 2) { areaId = deptId; deptId = null; }
  if (!PLAZAS || !ramaId || !areaId) return null;
  const depts = getDepartamentos(ramaId);
  if (deptId) {
    const d = depts.find(d => d.id === deptId);
    return d ? (d.areas.find(a => a.id === areaId) || null) : null;
  }
  for (const d of depts) {
    const hit = d.areas.find(a => a.id === areaId);
    if (hit) return hit;
  }
  return null;
}
function findDepartmentForArea(ramaId, areaId) {
  for (const d of getDepartamentos(ramaId)) {
    if (d.areas.some(a => a.id === areaId)) return d;
  }
  return null;
}

/* -------------------- Calculation -------------------- */
/* Si cambia la puntuación oficial de una plantilla, los méritos ya guardados se
   recalculan. Los que tienen puntos escritos a mano no llevan `unit` y no se tocan. */
function actualizarPuntos(items) {
  for (const sub of BAREMO.flatMap(s => s.subs)) {
    for (const it of (items && items[sub.id]) || []) {
      const p = it.unit != null && sub.presets.find(p => p.label === it.label);
      if (!p || +it.unit === p.pts) continue;
      it.unit = p.pts;
      it.pts = Math.round(((it.qty != null ? +it.qty : 1) / (it.per || 1)) * p.pts * 1000) / 1000;
    }
  }
}
function subTotalRaw(subId) {
  const arr = state.items[subId] || [];
  return arr.reduce((a, b) => a + (+b.pts || 0), 0);
}
/* Tope de cada ítem dentro del subapartado. Los méritos guardados antes de que
   existiera `cap` se reconocen por el título de su plantilla. */
function itemCap(sub, it) {
  if (!sub.caps) return null;
  if (it.cap && sub.caps[it.cap]) return it.cap;
  const p = sub.presets.find(p => p.label === it.label);
  if (p && p.cap) return p.cap;
  return Object.keys(sub.caps).find(c => sub.caps[c].match && sub.caps[c].match.test(it.label)) || null;
}
function subTotal(sub) {
  const raw = subTotalRaw(sub.id);
  let counted = raw;
  const capped = [];
  if (sub.caps) {
    const sums = {};
    counted = 0;
    for (const it of state.items[sub.id] || []) {
      const c = itemCap(sub, it);
      if (c) sums[c] = (sums[c] || 0) + (+it.pts || 0);
      else counted += +it.pts || 0;
    }
    const aplicar = (c, sum) => {
      const { label, max, saturacion } = sub.caps[c];
      if (sum > max + 0.0001) capped.push({ label, max, excess: sum - max, saturacion });
      return Math.min(sum, max);
    };
    // Primero los topes que van dentro de otro; después, el resto.
    for (const c of Object.keys(sums)) {
      const grupo = sub.caps[c].dentroDe;
      if (!grupo) continue;
      sums[grupo] = (sums[grupo] || 0) + aplicar(c, sums[c]);
      delete sums[c];
    }
    for (const [c, sum] of Object.entries(sums)) counted += aplicar(c, sum);
  }
  const effective = Math.min(counted, sub.max);
  return { raw, effective, max: sub.max, warn: counted > sub.max + 0.0001, excess: counted - sub.max, capped };
}
function grandTotal() {
  let total = 0;
  const bySection = {};
  for (const sec of BAREMO) {
    let secTotal = 0;
    for (const sub of sec.subs) { secTotal += subTotal(sub).effective; }
    bySection[sec.id] = secTotal;
    total += secTotal;
  }
  return { total, bySection };
}
function hasAccreditation() { return (state.items["6.3"] || []).length > 0; }

/* -------------------- Rendering -------------------- */
const icon = {
  chevron: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>',
  plus: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
  trash: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>',
  warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
  check: '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
  info: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
};

function renderAll() { renderSections(); renderSummary(); updatePromptCard(); renderHeaderPlaza(); }

function renderSections() {
  const host = document.getElementById("sections");
  host.innerHTML = "";
  BAREMO.forEach((sec, i) => {
    const el = document.createElement("article");
    el.className = "section";
    el.dataset.id = sec.id;
    el.style.animationDelay = `${i * 70}ms`;
    const collapsed = !!state.collapsed[sec.id];
    el.dataset.collapsed = collapsed ? "true" : "false";

    const gt = grandTotal();
    const secTotal = gt.bySection[sec.id] || 0;
    const pct = Math.min(100, (secTotal / sec.max) * 100);

    el.innerHTML = `
      <button class="section-head" aria-expanded="${!collapsed}" aria-controls="sec-${sec.id}-body">
        <div class="section-numeral">${sec.id}</div>
        <div class="section-title-wrap">
          <div class="eyebrow">Apartado</div>
          <h3>${sec.title}</h3>
          <div class="section-progress-wrap">
            <div class="section-progress"><span style="width:${pct}%"></span></div>
            <div class="section-progress-num"><strong>${fmt(secTotal)}</strong> <span style="color:var(--fg-3)">/ ${fmtMax(sec.max)} pts</span></div>
          </div>
        </div>
        <div class="section-chevron">${icon.chevron}</div>
      </button>
      <div class="section-body" id="sec-${sec.id}-body">
        <div class="section-inner">${sec.subs.map(s => renderSub(s)).join("")}</div>
      </div>
    `;

    el.querySelector(".section-head").addEventListener("click", () => {
      state.collapsed[sec.id] = !state.collapsed[sec.id];
      el.dataset.collapsed = state.collapsed[sec.id] ? "true" : "false";
      el.querySelector(".section-head").setAttribute("aria-expanded", !state.collapsed[sec.id]);
      const body = el.querySelector(".section-body");
      if (state.collapsed[sec.id]) {
        body.style.maxHeight = body.scrollHeight + "px";
        requestAnimationFrame(() => { body.style.maxHeight = "0px"; });
      } else {
        body.style.maxHeight = body.scrollHeight + "px";
        setTimeout(() => { body.style.maxHeight = "none"; }, 320);
      }
      saveState();
    });
    const body = el.querySelector(".section-body");
    body.style.maxHeight = collapsed ? "0px" : "none";
    host.appendChild(el);
  });
  wireSubs();
}

function renderSub(sub) {
  const items = state.items[sub.id] || [];
  const { effective, warn, excess, capped } = subTotal(sub);
  const pct = Math.min(100, (effective / sub.max) * 100);

  // context note only for 3.2 and if rama selected
  let ctxNote = "";
  if (sub.id === "3.2" && state.ramaId && RAMA_CONTEXT[state.ramaId] && RAMA_CONTEXT[state.ramaId]["3.2"]) {
    ctxNote = `<div class="context-note">${icon.info}<div>${RAMA_CONTEXT[state.ramaId]["3.2"]}</div></div>`;
  }

  // Criterio 0.5 (ponderación por saturación): depende de los demás candidatos,
  // así que se avisa, pero no entra en el cálculo.
  const satNote = warn || capped.some(c => c.saturacion !== false)
    ? `<div class="context-note">${icon.info}<div><strong>Superar el máximo también cuenta.</strong> Si alguien pasa del tope, quien más puntos tenga se queda con el máximo y los demás bajan en proporción (criterio 0.5 del baremo). Aquí no se calcula porque depende del resto de candidatos.</div></div>`
    : "";

  const openForm = state.openForm === sub.id;

  return `
    <div class="sub" data-sub="${sub.id}">
      <div class="sub-head">
        <div class="sub-head-left">
          <div class="sub-code">${sub.id}</div>
          <div class="sub-title">${sub.title}</div>
          ${sub.note ? `<p class="sub-note">${sub.note}</p>` : ""}
        </div>
        <div class="sub-scoretag"><strong>${fmt(effective)}</strong> <span class="max">/ ${fmtMax(sub.max)}</span></div>
      </div>
      <div class="sub-progress"><span style="width:${pct}%"></span></div>
      ${warn ? `<span class="sub-warn">${icon.warn} Excede el máximo en ${fmt(excess)} pts</span>` : ""}
      ${capped.map(c => `<span class="sub-warn">${icon.warn} ${escapeHtml(c.label)}: tope ${fmt(c.max)} pts (exceso ${fmt(c.excess)})</span>`).join("")}
      ${satNote}
      ${ctxNote}
      ${items.length === 0
        ? `<p class="empty-state">Sin méritos añadidos aún.</p>`
        : `<ul class="items">${items.map(it => `
            <li class="item" data-id="${it.id}">
              <div class="item-label">
                <div class="lbl">${escapeHtml(it.label)}${itemQtyBadge(it)}</div>
                <div class="meta">${relTime(it.ts)}${itemQtyDetail(it)}${it.notes ? " · " + escapeHtml(it.notes) : ""}</div>
              </div>
              <div class="item-pts">${fmt(+it.pts)}</div>
              <button class="item-del" data-del="${it.id}" aria-label="Eliminar mérito">${icon.trash}</button>
            </li>`).join("")}</ul>`}
      <div class="add-row">
        ${!openForm ? `<button class="btn btn-secondary btn-sm add-btn" data-sub="${sub.id}">${icon.plus} Añadir mérito</button>` : ""}
      </div>
      ${openForm ? renderAddForm(sub) : ""}
    </div>
  `;
}

/* Distintivo "×N" junto al título del mérito, con la unidad real cuando la hay. */
function itemQtyBadge(it) {
  const q = it.qty != null ? +it.qty : 1;
  if (q === 1 && !it.unitLabel) return "";
  const u = it.unitLabel ? " " + escapeHtml(it.unitLabel) : "";
  return `<span class="item-qty">${fmtQty(q)}${u}</span>`;
}
/* Desglose auditable: "14 ÷ 10 × 0,10" para poder rehacer la cuenta a mano. */
function itemQtyDetail(it) {
  if (it.unit == null) return "";
  const q = it.qty != null ? +it.qty : 1;
  const per = it.per != null ? +it.per : 1;
  if (q === 1 && per === 1) return "";
  return per === 1
    ? ` · ${fmtQty(q)} × ${fmt(it.unit)}`
    : ` · ${fmtQty(q)} ÷ ${per} × ${fmt(it.unit)}`;
}

function renderAddForm(sub) {
  return `
    <form class="add-form" data-sub="${sub.id}" autocomplete="off">
      <span class="af-label">Plantilla (opcional)</span>
      <div class="presets">
        ${sub.presets.map((p, i) => `
          <button type="button" class="preset-chip" data-i="${i}" aria-pressed="false">
            ${escapeHtml(p.label)} <strong>${fmt(p.pts)}</strong>
          </button>`).join("")}
      </div>
      <div class="af-qty" hidden>
        <span class="af-qty-lbl">Cantidad</span>
        <div class="qty-stepper">
          <button type="button" class="qty-btn" data-d="-1" aria-label="Restar uno">−</button>
          <input class="qty-input" type="number" min="1" step="1" value="1" inputmode="numeric" aria-label="Cantidad">
          <button type="button" class="qty-btn" data-d="1" aria-label="Sumar uno">+</button>
        </div>
        <span class="af-qty-calc" aria-live="polite"></span>
      </div>
      <div class="af-fields">
        <input class="input af-lbl" name="lbl" placeholder="Descripción del mérito…" required autofocus>
        <input class="input input-num af-pts" name="pts" placeholder="0,00" inputmode="decimal" required>
      </div>
      <div class="af-fields" style="grid-template-columns:1fr;">
        <input class="input af-notes" name="notes" placeholder="Notas (opcional, p.ej. DOI, fecha, referencia)">
      </div>
      <div class="af-actions">
        <button type="button" class="btn btn-ghost btn-sm af-cancel">Cancelar</button>
        <button type="submit" class="btn btn-primary btn-sm">Añadir</button>
      </div>
    </form>
  `;
}

function wireSubs() {
  document.querySelectorAll(".add-btn").forEach(b => {
    b.addEventListener("click", () => { state.openForm = b.dataset.sub; renderSections(); });
  });
  document.querySelectorAll("[data-del]").forEach(b => {
    b.addEventListener("click", () => {
      const subId = b.closest(".sub").dataset.sub;
      deleteItem(subId, b.dataset.del);
    });
  });
  document.querySelectorAll(".add-form").forEach(f => {
    const subId = f.dataset.sub;
    const sub = BAREMO.flatMap(s => s.subs).find(s => s.id === subId);
    const lbl = f.querySelector(".af-lbl");
    const pts = f.querySelector(".af-pts");
    const notes = f.querySelector(".af-notes");
    const qtyRow = f.querySelector(".af-qty");
    const qtyLbl = f.querySelector(".af-qty-lbl");
    const qtyInput = f.querySelector(".qty-input");
    const qtyCalc = f.querySelector(".af-qty-calc");
    const chips = [...f.querySelectorAll(".preset-chip")];

    // Plantilla activa: mientras lo esté, los puntos los calcula la app
    // (cantidad × puntuación oficial) y el usuario no toca el número del baremo.
    let active = null;

    function readQty() {
      const n = parseFloat((qtyInput.value || "").replace(",", "."));
      return isFinite(n) && n > 0 ? n : 1;
    }
    function syncQty() {
      if (!active) return;
      const n = readQty();
      // El baremo prorratea las cantidades incompletas (Consejo de Gobierno 18/12/2025:
      // "reduciéndose proporcionalmente… en caso de que no se alcance el número 10").
      const per = active.per || 1;
      const total = Math.round((n / per) * active.pts * 1000) / 1000;
      pts.value = fmt(total);
      qtyCalc.textContent = per === 1
        ? `${fmtQty(n)} × ${fmt(active.pts)} = ${fmt(total)}`
        : `${fmtQty(n)} ÷ ${per} × ${fmt(active.pts)} = ${fmt(total)}`;
    }
    function clearPreset() {
      active = null;
      chips.forEach(c => c.setAttribute("aria-pressed", "false"));
      qtyRow.hidden = true;
      qtyCalc.textContent = "";
    }

    chips.forEach(c => {
      c.addEventListener("click", () => {
        active = sub.presets[+c.dataset.i];
        chips.forEach(x => x.setAttribute("aria-pressed", String(x === c)));
        lbl.value = active.label;
        qtyRow.hidden = false;
        qtyLbl.textContent = active.unitLabel || "Cantidad";
        qtyInput.step = active.step || 1;
        qtyInput.min = active.step || 1;
        qtyInput.value = active.per || 1;
        syncQty();
        qtyInput.focus(); qtyInput.select();
      });
    });
    qtyInput.addEventListener("input", syncQty);
    f.querySelectorAll(".qty-btn").forEach(b => {
      b.addEventListener("click", () => {
        const stepBy = (active && active.step) || 1;
        const next = readQty() + (+b.dataset.d) * stepBy;
        qtyInput.value = fmtQty(Math.max(stepBy, Math.round(next * 100) / 100)).replace(",", ".");
        syncQty(); qtyInput.focus();
      });
    });
    // Escribir los puntos a mano desvincula la plantilla (entrada libre).
    pts.addEventListener("input", () => {
      if (active && document.activeElement === pts) clearPreset();
    });

    f.querySelector(".af-cancel").addEventListener("click", () => { state.openForm = null; renderSections(); });
    f.addEventListener("submit", e => {
      e.preventDefault();
      const lv = lbl.value.trim();
      const pv = parseFloat((pts.value || "").replace(",", "."));
      if (!lv || isNaN(pv)) return;
      addItem(subId, {
        label: lv, pts: pv, notes: notes.value.trim(),
        qty: active ? readQty() : 1,
        unit: active ? active.pts : null,
        per: active ? (active.per || 1) : 1,
        unitLabel: active ? (active.unitLabel || "") : "",
        cap: active ? active.cap : null,
      });
    });
    f.addEventListener("keydown", e => { if (e.key === "Escape") { state.openForm = null; renderSections(); } });
    setTimeout(() => lbl.focus(), 30);
  });
}

/* -------------------- Mutations -------------------- */
let lastDeleted = null;
function addItem(subId, data) {
  const it = { id: uid(), label: data.label, pts: +data.pts, notes: data.notes || "", ts: Date.now() };
  // Trazabilidad: guardamos cuántas unidades y a qué puntuación oficial cada una,
  // para poder auditar de dónde sale el total. Sólo si aporta algo.
  if (data.qty != null && +data.qty !== 1) it.qty = +data.qty;
  if (data.unit != null) it.unit = +data.unit;
  if (data.per != null && +data.per !== 1) it.per = +data.per;
  if (data.unitLabel) it.unitLabel = data.unitLabel;
  if (data.cap) it.cap = data.cap;
  (state.items[subId] ||= []).push(it);
  state.openForm = null;
  saveState(); renderAll();
}
function deleteItem(subId, id) {
  const arr = state.items[subId] || [];
  const idx = arr.findIndex(i => i.id === id);
  if (idx === -1) return;
  lastDeleted = { subId, item: arr[idx], idx };
  arr.splice(idx, 1);
  saveState(); renderAll();
  toast("Mérito eliminado", { undo: true, ttl: 5000 });
}
function undoDelete() {
  if (!lastDeleted) return;
  const { subId, item, idx } = lastDeleted;
  (state.items[subId] ||= []).splice(Math.min(idx, state.items[subId].length), 0, item);
  lastDeleted = null;
  saveState(); renderAll();
}

/* -------------------- Summary -------------------- */
function renderSummary() {
  const { total, bySection } = grandTotal();
  const acc = hasAccreditation();
  const max = acc ? 46 : 40;
  tweenNumber(document.getElementById("totalNum"), total);
  document.getElementById("totalMax").textContent = `/ ${max}`;

  const chip = document.getElementById("statusChip");
  let cls = "status-no", label = "No apto";
  if (total >= 30) { cls = "status-exc"; label = "Excelente"; }
  else if (total >= 20) { cls = "status-comp"; label = "Competitivo"; }
  else if (total >= 10) { cls = "status-apto"; label = "Apto"; }
  chip.className = "status-chip " + cls;
  chip.innerHTML = `<span class="dot"></span>${label}`;

  const milestones = [
    { pts: 10, name: "Apto",               desc: "Umbral mínimo orientativo" },
    { pts: 20, name: "Umbral competitivo", desc: "Candidatura sólida" },
    { pts: 30, name: "Excelente",          desc: "Candidatura muy sólida" },
    { pts: max, name: acc ? "Máximo (con ANECA)" : "Máximo", desc: acc ? "46 pts con D.T. 3ª LOSU" : "40 pts sin acreditación" },
  ];
  document.getElementById("mileList").innerHTML = milestones.map(m => {
    const reached = total >= m.pts - 0.001;
    return `<li class="mile" data-reached="${reached}">
        <span class="mile-check">${icon.check}</span>
        <span class="mile-label">${m.name}<span class="sub-lbl">${m.desc}</span></span>
        <span class="mile-pts">${fmt(m.pts)}</span></li>`;
  }).join("");

  document.getElementById("sparksRow").innerHTML = BAREMO.map(sec => {
    const t = bySection[sec.id] || 0;
    const h = Math.min(100, (t / sec.max) * 100);
    return `<div class="spark" title="${sec.id} — ${fmt(t)} / ${fmtMax(sec.max)}">
        <div class="spark-bar"><span data-empty="${h <= 0}" style="height:${h}%"></span></div>
        <div class="spark-lbl">${sec.id}</div></div>`;
  }).join("");
}

function tweenNumber(el, target) {
  const start = parseFloat(el.dataset.val || "0");
  const duration = 420;
  const t0 = performance.now();
  cancelAnimationFrame(el._raf);
  const step = (t) => {
    const k = Math.min(1, (t - t0) / duration);
    const eased = 1 - Math.pow(1 - k, 3);
    const v = start + (target - start) * eased;
    el.textContent = fmt(v);
    if (k < 1) el._raf = requestAnimationFrame(step);
    else { el.dataset.val = target; el.textContent = fmt(target); }
  };
  el._raf = requestAnimationFrame(step);
}

/* -------------------- Header plaza chip ---------- */
function renderHeaderPlaza() {
  const area = getArea(state.ramaId, state.deptId, state.areaId);
  const rama = getRama(state.ramaId);
  const dept = getDepartamento(state.ramaId, state.deptId);
  if (!area) return;
  document.getElementById("headerSub").innerHTML = `<strong>${escapeHtml(area.nombre)}</strong> · ${escapeHtml(rama.nombre)}`;
  document.getElementById("pcArea").textContent = area.nombre;
  const pcRef = document.getElementById("pcRef");
  const pcState = document.getElementById("pcState");
  if (area.plaza) {
    pcRef.textContent = `${area.plaza.ref} · ${fmtFecha(area.plaza.fecha)}`;
    pcState.textContent = area.plaza.estado;
    pcState.dataset.s = area.plaza.estado;
  } else {
    pcRef.textContent = "Sin convocatoria reciente";
    pcState.textContent = "s/r";
    pcState.dataset.s = "sin-plaza";
  }

  // Prominent context block at the top of the summary panel
  const sctxArea = document.getElementById("sctxArea");
  const sctxRama = document.getElementById("sctxRama");
  if (sctxArea && sctxRama) {
    sctxArea.textContent = area.nombre;
    const parts = [escapeHtml(rama.nombre)];
    if (dept) parts.push(escapeHtml(dept.nombre));
    if (area.plaza) {
      parts.push(`<span class="sctx-plaza-ref">${escapeHtml(area.plaza.ref)}</span> · ${escapeHtml(area.plaza.estado)} · ${escapeHtml(fmtFecha(area.plaza.fecha))}`);
    } else {
      parts.push("sin convocatoria reciente");
    }
    sctxRama.innerHTML = parts.join(" · ");
  }
}

/* -------------------- Toast ---------- */
let toastTimer = null;
function toast(msg, opts = {}) {
  const t = document.getElementById("toast");
  const m = document.getElementById("toastMsg");
  const a = document.getElementById("toastAction");
  m.textContent = msg;
  t.classList.toggle("err", !!opts.error);
  if (opts.undo) { a.hidden = false; a.onclick = () => { undoDelete(); hideToast(); }; }
  else { a.hidden = true; }
  t.dataset.show = "true";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, opts.ttl || 3000);
}
function hideToast() { document.getElementById("toast").dataset.show = "false"; }

function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }

/* -------------------- Welcome screen ---------- */
let selectedRama = null, selectedDept = null, selectedArea = null;

function _totalAreasInRama(r) {
  if (r.departamentos) return r.departamentos.reduce((a, d) => a + d.areas.length, 0);
  return (r.areas || []).length;
}

function renderRamas() {
  const grid = document.getElementById("ramaGrid");
  grid.innerHTML = PLAZAS.ramas.map(r => {
    const n = _totalAreasInRama(r);
    const depts = r.departamentos ? r.departamentos.length : null;
    const sub = depts != null ? `${depts} departamentos · ${n} áreas` : `${n} áreas`;
    return `
    <button class="rama-card" data-id="${r.id}" aria-pressed="${selectedRama === r.id}">
      <div class="rc-eyebrow">Rama</div>
      <div class="rc-name">${r.nombre}</div>
      <div class="rc-count">${sub}</div>
    </button>`;
  }).join("");
  grid.querySelectorAll(".rama-card").forEach(b => {
    b.addEventListener("click", () => {
      selectedRama = b.dataset.id;
      selectedDept = null;
      selectedArea = null;
      renderRamas();
      document.getElementById("stepDept").style.display = "";
      document.getElementById("stepArea").style.display = "none";
      document.getElementById("deptSearch").value = "";
      renderDepartamentos("");
      document.getElementById("plazaPreview").innerHTML = "";
      document.getElementById("btnStart").disabled = true;
      updateStartHint();
      document.getElementById("stepDept").scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
}

function renderDepartamentos(filter) {
  const depts = getDepartamentos(selectedRama);
  const q = filter.trim().toLowerCase();
  const list = depts.filter(d => !q || d.nombre.toLowerCase().includes(q));
  const hint = document.getElementById("deptHint");
  if (hint) hint.textContent = `${depts.length} departamentos en esta rama`;
  const host = document.getElementById("deptList");
  if (list.length === 0) {
    host.innerHTML = `<div class="none">Sin resultados para «${escapeHtml(filter)}»</div>`;
    return;
  }
  host.innerHTML = list.map(d => `
    <li>
      <button data-id="${d.id}" aria-pressed="${selectedDept === d.id}">
        <span class="area-name">${escapeHtml(d.nombre)}</span>
        <span class="area-meta"><span>${d.areas.length} áreas</span></span>
      </button>
    </li>`).join("");
  host.querySelectorAll("button").forEach(b => {
    b.addEventListener("click", () => {
      selectedDept = b.dataset.id;
      selectedArea = null;
      renderDepartamentos(filter);
      document.getElementById("stepArea").style.display = "";
      document.getElementById("areaSearch").value = "";
      renderAreas("");
      document.getElementById("plazaPreview").innerHTML = "";
      document.getElementById("btnStart").disabled = true;
      updateStartHint();
      document.getElementById("stepArea").scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
}

function renderAreas(filter) {
  const dept = getDepartamento(selectedRama, selectedDept);
  if (!dept) return;
  const q = filter.trim().toLowerCase();
  const list = dept.areas.filter(a => !q || a.nombre.toLowerCase().includes(q));
  const hint = document.getElementById("areaHint");
  if (hint) hint.textContent = `${dept.areas.length} áreas · ${dept.nombre}`;
  const host = document.getElementById("areaList");
  if (list.length === 0) {
    host.innerHTML = `<div class="none">Sin resultados para «${escapeHtml(filter)}»</div>`;
    return;
  }
  host.innerHTML = list.map(a => {
    const p = a.plaza;
    return `
      <li>
        <button data-id="${a.id}" aria-pressed="${selectedArea === a.id}">
          <span class="area-name">${escapeHtml(a.nombre)}</span>
          <span class="area-meta">
            ${p ? `<span>${p.ref} · ${fmtFecha(p.fecha)}</span><span class="mstate" data-s="${p.estado}">${p.estado}</span>`
                : `<span class="mstate" data-s="sin">sin convocatoria reciente</span>`}
          </span>
        </button>
      </li>`;
  }).join("");
  host.querySelectorAll("button").forEach(b => {
    b.addEventListener("click", () => {
      selectedArea = b.dataset.id;
      renderAreas(filter);
      renderPlazaPreview();
      document.getElementById("btnStart").disabled = false;
      updateStartHint();
    });
  });
}

function renderPlazaPreview() {
  const a = getArea(selectedRama, selectedDept, selectedArea);
  const host = document.getElementById("plazaPreview");
  if (!a) { host.innerHTML = ""; return; }
  if (a.plaza) {
    host.innerHTML = `
      <div class="plaza-preview">
        <div style="flex:1;min-width:0;">
          <div class="eyebrow">Plaza de referencia (${a.plaza.estado})</div>
          <div style="display:flex;gap:14px;align-items:baseline;flex-wrap:wrap;margin-top:4px;">
            <span class="ref">${a.plaza.ref}</span>
            <span class="detail">Convocatoria ${fmtFecha(a.plaza.fecha)}</span>
          </div>
        </div>
      </div>`;
  } else {
    host.innerHTML = `
      <div class="plaza-preview" style="background:var(--bg-2);border-color:var(--border-1);border-left-color:var(--fg-3);">
        <div>
          <div class="eyebrow" style="color:var(--fg-3);">Sin convocatoria reciente registrada</div>
          <div class="detail" style="margin-top:4px;">Puedes continuar sin problema; el baremo es el mismo para todas las áreas.</div>
        </div>
      </div>`;
  }
}

function updateStartHint() {
  const hint = document.getElementById("btnStartHint");
  if (!hint) return;
  if (!selectedRama) hint.textContent = "← Elige primero una rama de conocimiento";
  else if (!selectedDept) hint.textContent = "← Ahora elige el departamento";
  else if (!selectedArea) hint.textContent = "← Finalmente elige el área";
  else hint.textContent = "";
}

function showWelcome(initial) {
  document.getElementById("welcome").hidden = false;
  document.getElementById("app").hidden = true;
  selectedRama = initial ? null : state.ramaId;
  selectedDept = initial ? null : state.deptId;
  selectedArea = initial ? null : state.areaId;
  renderRamas();
  const stepDept = document.getElementById("stepDept");
  const stepArea = document.getElementById("stepArea");
  if (selectedRama) {
    stepDept.style.display = "";
    renderDepartamentos("");
    if (selectedDept) {
      stepArea.style.display = "";
      renderAreas("");
      if (selectedArea) { renderPlazaPreview(); document.getElementById("btnStart").disabled = false; }
      else document.getElementById("btnStart").disabled = true;
    } else {
      stepArea.style.display = "none";
      document.getElementById("btnStart").disabled = true;
    }
  } else {
    stepDept.style.display = "none";
    stepArea.style.display = "none";
    document.getElementById("btnStart").disabled = true;
  }
  updateStartHint();
}

function hideWelcomeAndStart() {
  state.ramaId = selectedRama;
  state.deptId = selectedDept;
  state.areaId = selectedArea;
  document.getElementById("welcome").hidden = true;
  document.getElementById("app").hidden = false;
  saveState();
  renderAll();
}

/* -------------------- Theme ---------- */
function applyTheme(t) {
  document.documentElement.dataset.theme = t === "dark" ? "dark" : "light";
  try { localStorage.setItem(THEME_KEY, t); } catch {}
}
function toggleTheme() {
  const cur = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  applyTheme(cur === "dark" ? "light" : "dark");
}
function initTheme() {
  let saved = null;
  try { saved = localStorage.getItem(THEME_KEY); } catch {}
  if (saved === "dark" || saved === "light") { applyTheme(saved); return; }
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(prefersDark ? "dark" : "light");
}

/* -------------------- Share via URL hash ---------- */
function encodeStateForShare() {
  const data = { v: 2, r: state.ramaId, d: state.deptId, a: state.areaId, i: state.items };
  const json = JSON.stringify(data);
  // Compact: base64 of UTF-8 bytes
  const bytes = new TextEncoder().encode(json);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
}
function decodeStateFromShare(s) {
  try {
    const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const json = new TextDecoder().decode(bytes);
    const d = JSON.parse(json);
    if (!d || (d.v !== 1 && d.v !== 2)) return null;
    return { ramaId: d.r, deptId: d.d || null, areaId: d.a, items: d.i || {} };
  } catch { return null; }
}
async function shareLink() {
  const enc = encodeStateForShare();
  const url = `${location.origin}${location.pathname}#s=${enc}`;
  try {
    await navigator.clipboard.writeText(url);
    toast("Enlace copiado al portapapeles");
  } catch {
    // Fallback: show the URL so the user can copy manually
    prompt("Copia este enlace:", url);
  }
}

/* -------------------- Live plazas ---------- */
async function fetchLivePlazas(force = false) {
  // Igual que el catálogo: primero el backend si lo hay, si no el fichero
  // horneado que se publica con el sitio.
  const sources = ["api/plazas/live" + (force ? "?force=1" : ""), "data/live.json"];
  for (const url of sources) {
    try {
      const r = await fetch(url, { cache: "no-store" });
      if (!r.ok) continue;
      const data = await r.json();
      // Marcamos el origen: sin backend no se puede prometer un refresco real.
      return { ...data, _envivo: url.startsWith("api/") };
    } catch {}
  }
  return null;
}

function _ageDescription(cachedAtSec) {
  if (!cachedAtSec) return "";
  const diffMs = Date.now() - cachedAtSec * 1000;
  const h = Math.floor(diffMs / 3600000);
  if (h < 1) return "recién actualizado";
  if (h < 24) return `hace ${h} h`;
  const d = Math.floor(h / 24);
  if (d === 1) return "hace 1 día";
  return `hace ${d} días`;
}

let _liveData = null;
let _liveQuery = "";

function renderLiveList() {
  if (!_liveData) return;
  const openOnly = _liveData.positions.filter(p => p.estado === "en curso");
  const q = _liveQuery.trim().toLowerCase();
  const matches = q
    ? openOnly.filter(p =>
        p.ref.toLowerCase().includes(q) ||
        (p.resumen || "").toLowerCase().includes(q) ||
        (p.desc || "").toLowerCase().includes(q))
    : openOnly;

  const host = document.getElementById("liveList");
  host.innerHTML = matches.slice(0, 18).map(p => {
    const label = p.matched?.areaNombre || p.titulo || p.resumen || "Convocatoria BOCYL";
    const when = p.fecha ? fmtFecha(p.fecha) : "";
    const linkStart = p.bocyl ? `<a href="${escapeHtml(p.bocyl)}" target="_blank" rel="noopener">` : "";
    const linkEnd = p.bocyl ? `</a>` : "";
    return `<li title="${escapeHtml(label)}">
      ${linkStart}<span class="ref">${escapeHtml(p.ref)}</span>${linkEnd}
      <span class="match">${escapeHtml(label)}</span>
      <span class="when">${when}</span>
    </li>`;
  }).join("");

  const count = document.getElementById("liveFilterCount");
  if (count) count.textContent = q ? `${matches.length} / ${openOnly.length}` : "";
  if (matches.length === 0) host.innerHTML = `<li style="grid-column:1/-1;color:var(--fg-3);font-style:italic;padding:12px;">Sin coincidencias para «${escapeHtml(q)}»</li>`;
}

function renderLivePanel(data) {
  const panel = document.getElementById("livePanel");
  if (!panel) return;
  if (!data || !data.positions || data.positions.length === 0) { panel.hidden = true; return; }
  panel.hidden = false;
  _liveData = data;
  const age = _ageDescription(data.cachedAt);
  const stale = data.cachedAt && (Date.now() - data.cachedAt * 1000) > 7 * 24 * 3600 * 1000;
  const meta = document.getElementById("liveMeta");
  meta.innerHTML = `${data.total} convocatorias · fuente <a href="${data.fuente}" target="_blank" rel="noopener">usal.es</a> · <span class="${stale ? "live-stale" : ""}">${age || data.actualizado}</span>`;
  renderLiveList();
}

async function refreshLivePlazas(force = false) {
  const panel = document.getElementById("livePanel");
  if (panel) { panel.hidden = false; document.getElementById("liveMeta").textContent = "Consultando USAL…"; }
  const data = await fetchLivePlazas(force);
  renderLivePanel(data);
  if (force && data) {
    toast(data._envivo
      ? "Convocatorias actualizadas desde usal.es"
      : "Listado publicado; se actualiza automáticamente cada semana");
  }
}

/* -------------------- Export ---------- */
function _downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

function exportJSON() {
  const data = JSON.stringify(state, null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const today = new Date().toISOString().slice(0, 10);
  _downloadBlob(blob, `baremo-pad-${today}.json`);
  toast("Archivo JSON descargado");
}

function _csvEscape(v) {
  const s = String(v ?? "");
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function exportCSV() {
  const rows = [["Apartado", "Subapartado", "Código", "Mérito", "Cantidad", "Puntos/unidad", "Puntos", "Notas", "Añadido"]];
  for (const sec of BAREMO) {
    for (const sub of sec.subs) {
      const items = state.items[sub.id] || [];
      for (const it of items) {
        rows.push([
          `${sec.id}. ${sec.title}`,
          sub.title,
          sub.id,
          it.label,
          it.qty || 1,
          it.unit != null ? fmt(it.unit) : "",
          fmt(+it.pts),
          it.notes || "",
          it.ts ? new Date(it.ts).toISOString().slice(0, 10) : "",
        ]);
      }
    }
  }
  // Summary rows at the top, then a blank line, then merits
  const { total, bySection } = grandTotal();
  const area = getArea(state.ramaId, state.areaId);
  const summary = [
    ["Baremo PAD · Universidad de Salamanca"],
    ["Área", area ? area.nombre : ""],
    ["Rama", state.ramaId || ""],
    ["Puntuación total", fmt(total), `/ ${hasAccreditation() ? 46 : 40}`],
    [],
    ["Desglose por apartado"],
    ...BAREMO.map(s => [`${s.id}. ${s.title}`, fmt(bySection[s.id] || 0), `/ ${fmtMax(s.max)}`]),
    [],
    ["Méritos registrados"],
  ];
  const all = [...summary, ...rows];
  // Prepend UTF-8 BOM so Excel opens with correct encoding, and use ';' as
  // separator which Spanish Excel treats as the default delimiter.
  const csv = "\uFEFF" + all.map(r => r.map(_csvEscape).join(";")).join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const today = new Date().toISOString().slice(0, 10);
  _downloadBlob(blob, `baremo-pad-${today}.csv`);
  toast("Archivo CSV descargado");
}

function exportPDF() {
  // Browser's "Save as PDF" via print dialog. Our @media print styles hide UI.
  toast("Abre el diálogo de impresión — elige «Guardar como PDF»", { ttl: 4500 });
  setTimeout(() => window.print(), 300);
}

/* -------------------- Wiring global UI ---------- */
function wireGlobal() {
  document.getElementById("btnStart").addEventListener("click", hideWelcomeAndStart);
  document.getElementById("deptSearch").addEventListener("input", e => renderDepartamentos(e.target.value));
  document.getElementById("areaSearch").addEventListener("input", e => renderAreas(e.target.value));
  const btnLive = document.getElementById("btnLiveRefresh");
  if (btnLive) btnLive.addEventListener("click", () => refreshLivePlazas(true));
  const liveFilter = document.getElementById("liveFilter");
  if (liveFilter) liveFilter.addEventListener("input", e => { _liveQuery = e.target.value; renderLiveList(); });

  const goBack = () => showWelcome(false);
  document.getElementById("plazaChip").addEventListener("click", goBack);
  document.getElementById("btnBack").addEventListener("click", goBack);
  document.getElementById("btnTheme").addEventListener("click", toggleTheme);
  document.getElementById("btnShare").addEventListener("click", shareLink);

  document.getElementById("btnExpandAll").addEventListener("click", () => {
    BAREMO.forEach(s => state.collapsed[s.id] = false); saveState(); renderSections();
  });
  document.getElementById("btnCollapseAll").addEventListener("click", () => {
    BAREMO.forEach(s => state.collapsed[s.id] = true); saveState(); renderSections();
  });

  // Export dropdown
  const btnExport = document.getElementById("btnExport");
  const exportDropdown = document.getElementById("exportDropdown");
  const closeExportMenu = () => {
    exportDropdown.hidden = true;
    btnExport.setAttribute("aria-expanded", "false");
  };
  btnExport.addEventListener("click", e => {
    e.stopPropagation();
    const isOpen = !exportDropdown.hidden;
    exportDropdown.hidden = isOpen;
    btnExport.setAttribute("aria-expanded", String(!isOpen));
  });
  document.addEventListener("click", e => {
    if (!exportDropdown.hidden && !document.getElementById("exportMenu").contains(e.target)) {
      closeExportMenu();
    }
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !exportDropdown.hidden) closeExportMenu();
  });
  exportDropdown.querySelectorAll(".export-item").forEach(btn => {
    btn.addEventListener("click", () => {
      const fmt = btn.dataset.fmt;
      closeExportMenu();
      if (fmt === "json") exportJSON();
      else if (fmt === "csv") exportCSV();
      else if (fmt === "pdf") exportPDF();
    });
  });
  document.getElementById("btnImport").addEventListener("click", () => document.getElementById("fileImport").click());
  document.getElementById("fileImport").addEventListener("change", async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (!data || typeof data !== "object") throw new Error();
      state = Object.assign({ ramaId: null, areaId: null, items: {}, collapsed: {}, openForm: null }, data);
      state.openForm = null;
      actualizarPuntos(state.items);
      saveState(); renderAll();
      toast("Datos importados correctamente");
    } catch { toast("No se pudo importar el archivo.", { error: true }); }
    e.target.value = "";
  });

  const modal = document.getElementById("infoModal");
  document.getElementById("btnInfo").addEventListener("click", () => {
    modal.dataset.show = "true"; modal.setAttribute("aria-hidden", "false");
  });
  const closeModal = () => { modal.dataset.show = "false"; modal.setAttribute("aria-hidden", "true"); };
  document.getElementById("btnInfoClose").addEventListener("click", closeModal);
  modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && modal.dataset.show === "true") closeModal(); });

  const sum = document.getElementById("summary");
  document.getElementById("btnSummaryExpand").addEventListener("click", () => {
    sum.dataset.expanded = sum.dataset.expanded === "true" ? "false" : "true";
  });

  // Keyboard shortcuts (ignore when typing in inputs)
  document.addEventListener("keydown", e => {
    const t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === "d") { toggleTheme(); e.preventDefault(); }
    else if (k === "s") { shareLink(); e.preventDefault(); }
    else if (k === "p") { window.print(); e.preventDefault(); }
    else if (k === "b") { showWelcome(false); e.preventDefault(); }
    else if (k === "e") { BAREMO.forEach(s => state.collapsed[s.id] = false); saveState(); renderSections(); e.preventDefault(); }
    else if (k === "c") { BAREMO.forEach(s => state.collapsed[s.id] = true); saveState(); renderSections(); e.preventDefault(); }
    else if (k === "?" || (k === "/" && e.shiftKey)) {
      const m = document.getElementById("infoModal");
      m.dataset.show = "true"; m.setAttribute("aria-hidden", "false");
      e.preventDefault();
    }
  });
}

function updatePromptCard() {
  const any = Object.values(state.items).some(arr => arr && arr.length > 0);
  const pc = document.getElementById("promptCard");
  if (pc) pc.style.display = any ? "none" : "";
}

/* -------------------- Boot ---------- */
async function boot() {
  initTheme();

  // Tres orígenes, en orden de frescura:
  //   1. api/plazas/catalog  — servidor de desarrollo, rehace el scraping en vivo
  //   2. data/catalog.json   — horneado semanalmente por GitHub Actions (esto es
  //                            lo que sirve GitHub Pages, donde no hay backend)
  //   3. plazas.json         — último recurso, listado mínimo empaquetado
  PLAZAS = null;
  for (const url of ["api/plazas/catalog", "data/catalog.json"]) {
    try {
      const r = await fetch(url, { cache: "no-store" });
      if (!r.ok) continue;
      const data = await r.json();
      if (data && data.ramas && data.ramas.length > 0) { PLAZAS = data; break; }
    } catch {}
  }
  if (!PLAZAS) {
    try {
      const r = await fetch("plazas.json");
      PLAZAS = await r.json();
    } catch (e) {
      console.error(e);
      toast("No se pudo cargar el listado de áreas.", { error: true, ttl: 6000 });
      PLAZAS = { ramas: [] };
    }
  }

  wireGlobal();

  // Accept ?#s=<base64> shared state on first load (overrides local state)
  let sharedLoaded = false;
  if (location.hash.startsWith("#s=")) {
    const shared = decodeStateFromShare(location.hash.slice(3));
    if (shared) {
      state = Object.assign({ ramaId: null, areaId: null, items: {}, collapsed: {}, openForm: null }, shared);
      actualizarPuntos(state.items);
      state.collapsed = { I: false, II: true, III: true, IV: true, V: true, VI: true };
      sharedLoaded = true;
      toast("Baremo cargado desde enlace compartido");
      // Clean the URL so subsequent refreshes use saved state
      history.replaceState(null, "", location.pathname);
      saveState();
    }
  }

  if (!sharedLoaded) {
    const saved = await loadState();
    if (saved && typeof saved === "object") {
      state = Object.assign(state, saved);
      state.openForm = null;
      actualizarPuntos(state.items);
    } else {
      state.collapsed = { I: false, II: true, III: true, IV: true, V: true, VI: true };
    }
  }

  // Kick off live plazas fetch in parallel (non-blocking)
  refreshLivePlazas();

  // Back-compat: if saved state predates the three-level schema, recover the
  // department by searching the catalog. Invalid refs simply reset.
  if (state.ramaId && state.areaId && !state.deptId) {
    const d = findDepartmentForArea(state.ramaId, state.areaId);
    if (d) state.deptId = d.id;
  }

  if (state.ramaId && state.deptId && state.areaId &&
      getArea(state.ramaId, state.deptId, state.areaId)) {
    document.getElementById("welcome").hidden = true;
    document.getElementById("app").hidden = false;
    renderAll();
  } else {
    showWelcome(true);
  }

  setInterval(() => {
    if (!state.openForm) {
      const any = Object.values(state.items).some(a => a && a.length > 0);
      if (any && !document.getElementById("app").hidden) renderSections();
    }
  }, 60000);
}

boot();
