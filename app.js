/* IMPERIUM GLADIADOR — app de entrenamiento (PWA, sin build) */
(() => {
'use strict';

const CFG = window.IMPERIUM_CONFIG || {};
// Mensajes técnicos: solo se imprimen si activás la depuración a propósito (localStorage 'imperium.debug' = '1').
const DEBUG = (() => { try { return localStorage.getItem('imperium.debug') === '1'; } catch { return false; } })();
const dbg = (...a) => { if (DEBUG) console.warn(...a); };
const LS_STATE = 'imperium.state.v1';
const LS_LOCAL = 'imperium.localmode';

/* ---------- Constantes ---------- */
const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const DAY_S = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const GROUPS = ['Pecho', 'Espalda', 'Hombros', 'Bíceps', 'Tríceps', 'Piernas', 'Glúteos', 'Core', 'Funcional'];
const CATALOG_RAW = {
  Pecho: ['Press de banca', 'Press inclinado con mancuernas', 'Press declinado', 'Aperturas con mancuernas', 'Fondos en paralelas', 'Flexiones', 'Cruces en polea', 'Press en máquina'],
  Espalda: ['Dominadas', 'Jalón al pecho', 'Remo con barra', 'Remo con mancuerna', 'Remo en polea baja', 'Peso muerto', 'Remo en T', 'Pull-over'],
  Hombros: ['Press militar', 'Press de hombros con mancuernas', 'Elevaciones laterales', 'Elevaciones frontales', 'Pájaros', 'Face pull', 'Encogimientos'],
  'Bíceps': ['Curl con barra', 'Curl con mancuernas', 'Curl martillo', 'Curl predicador', 'Curl en polea'],
  'Tríceps': ['Press francés', 'Extensión en polea', 'Fondos en banco', 'Patada de tríceps', 'Press cerrado'],
  Piernas: ['Sentadilla', 'Sentadilla frontal', 'Prensa', 'Zancadas', 'Peso muerto rumano', 'Extensión de cuádriceps', 'Curl femoral', 'Sentadilla búlgara', 'Elevación de gemelos'],
  'Glúteos': ['Hip thrust', 'Patada de glúteo', 'Abducción en máquina'],
  Core: ['Plancha (seg)', 'Abdominales en polea', 'Elevación de piernas', 'Rueda abdominal', 'Russian twist'],
  Funcional: ['Burpees', 'Kettlebell swing', 'Farmer walk', 'Battle ropes']
};
const CATALOG = [];
for (const g of GROUPS) for (const n of CATALOG_RAW[g]) CATALOG.push({ id: 'c:' + n, name: n, group: g });

// Puntos de gloria que suma cada hito (la mitad que antes: subir de nivel cuesta el doble).
const XP = { sesion: 10, serie: 0.5, km: 1.5, record: 15, campana: 50, partido: 8, gol: 2, caminata: 0.75 };
const RANKS = [
  { min: 0, name: 'Recluta', icon: '🛡' },
  { min: 150, name: 'Legionario', icon: '⚔' },
  { min: 400, name: 'Optio', icon: '🔱' },
  { min: 900, name: 'Centurión', icon: '🏛' },
  { min: 1800, name: 'Tribuno', icon: '🦅' },
  { min: 3500, name: 'Legado', icon: '⚜' },
  { min: 7000, name: 'Emperador', icon: '👑' }
];
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const MEASURES = {
  peso: { name: 'Peso corporal', unit: 'kg' }, brazo: { name: 'Brazo', unit: 'cm' }, pecho: { name: 'Pecho', unit: 'cm' },
  cintura: { name: 'Cintura', unit: 'cm' }, cadera: { name: 'Cadera', unit: 'cm' }, muslo: { name: 'Muslo', unit: 'cm' },
  hombros: { name: 'Hombros', unit: 'cm' }
};
const LATIN = ['Per aspera ad astra.', 'Fortes fortuna adiuvat.', 'Si vis pacem, para bellum.', 'Citius, altius, fortius.',
  'Veni, vidi, vici.', 'Ad victoriam.', 'Disciplina est victoria.', 'Audentes fortuna iuvat.', 'Vincit qui se vincit.'];
// Íconos de línea para la barra inferior (el nombre queda como etiqueta accesible y como ayuda al mantener presionado).
const ICON = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const TABS = [
  ['foro', 'Foro', ICON('<path d="M3 9.5 12 4l9 5.5"/><path d="M6 11.5v6M10 11.5v6M14 11.5v6M18 11.5v6"/><path d="M3.5 17.5h17M4.5 20.5h15"/>')],
  ['rutina', 'Rutina', ICON('<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/><path d="M8 14h3M13 14h3M8 17h3"/>')],
  ['entrenar', 'Entrenar', ICON('<path d="M7 12h10"/><rect x="4.2" y="8" width="2.8" height="8" rx="1"/><rect x="17" y="8" width="2.8" height="8" rx="1"/><path d="M2.4 10.5v3M21.6 10.5v3"/>')],
  ['arena', 'Arena', ICON('<path d="M14.5 17.5 3.5 6.5v-3h3l11 11"/><path d="M13 19l6-6M16 16l4 4M19 21l2-2"/><path d="M9.5 17.5 20.5 6.5v-3h-3l-11 11"/><path d="M11 19l-6-6M8 16l-4 4M5 21l-2-2"/>')],
  ['progreso', 'Progreso', ICON('<path d="M4 4v16h16"/><path d="M8 15l3.5-4 3 3L20 7.5"/><path d="M16 7.5h4v4"/>')],
  ['metas', 'Metas', ICON('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>')],
  ['correr', 'Correr', ICON('<circle cx="15" cy="4.6" r="1.8"/><path d="M13.3 8.2 11 13.2"/><path d="M12.9 8.6l3.6 1.1 1.7 2.4"/><path d="M12.6 9l-3.1.4-2 1.9"/><path d="M11 13.2l3.4 2.3-.5 4.7"/><path d="M11 13.2l-2.5 3.2-3.5 1"/>')]
];

/* ---------- Rutinas listas para usar ---------- */
// Cada día: [nombre, [[ejercicio, series, reps], ...]]. Los pesos quedan vacíos: se completan en el primer entrenamiento.
const GRP_RE = /^[A-Z0-9]{8}$/, GRP_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newGroupCode = () => Array.from(crypto.getRandomValues(new Uint32Array(8)), n => GRP_ABC[n % GRP_ABC.length]).join('');
const OBJ = { fuerza: 'Ganar fuerza', musculo: 'Ganar músculo', peso: 'Bajar de peso', activo: 'Mantenerme activo' };
const TPL_DAYS = {
  fbA: ['Cuerpo completo A', [['Sentadilla', 3, 8], ['Press de banca', 3, 8], ['Remo con barra', 3, 8], ['Press militar', 3, 10], ['Plancha (seg)', 3, 30]]],
  fbB: ['Cuerpo completo B', [['Peso muerto', 3, 5], ['Press inclinado con mancuernas', 3, 10], ['Jalón al pecho', 3, 10], ['Zancadas', 3, 10], ['Curl con mancuernas', 3, 12]]],
  ini: ['Cuerpo completo en máquinas', [['Prensa', 3, 12], ['Press en máquina', 3, 12], ['Jalón al pecho', 3, 12], ['Remo en polea baja', 3, 12], ['Elevación de piernas', 3, 12]]],
  tor: ['Torso', [['Press de banca', 4, 6], ['Remo con barra', 4, 8], ['Press de hombros con mancuernas', 3, 10], ['Jalón al pecho', 3, 10], ['Curl con barra', 3, 12], ['Extensión en polea', 3, 12]]],
  pie: ['Pierna', [['Sentadilla', 4, 6], ['Peso muerto rumano', 3, 8], ['Prensa', 3, 10], ['Curl femoral', 3, 12], ['Elevación de gemelos', 4, 15], ['Plancha (seg)', 3, 40]]],
  emp: ['Empuje', [['Press de banca', 4, 8], ['Press militar', 3, 8], ['Press inclinado con mancuernas', 3, 10], ['Elevaciones laterales', 3, 15], ['Extensión en polea', 3, 12]]],
  tir: ['Tirón', [['Dominadas', 4, 6], ['Remo con barra', 4, 8], ['Remo en polea baja', 3, 10], ['Face pull', 3, 15], ['Curl con barra', 3, 10], ['Curl martillo', 3, 12]]],
  pie2: ['Pierna', [['Sentadilla', 4, 8], ['Peso muerto rumano', 3, 10], ['Zancadas', 3, 10], ['Extensión de cuádriceps', 3, 12], ['Elevación de gemelos', 4, 15]]]
};
const TEMPLATES = [
  { id: 'ini2', name: 'Primeros pasos', days: 2, desc: 'Lunes y jueves. Máquinas guiadas, ideal para empezar.', week: { 0: 'ini', 3: 'ini' } },
  { id: 'fb3', name: 'Cuerpo completo', days: 3, desc: 'Lunes, miércoles y viernes. Todo el cuerpo en cada sesión.', week: { 0: 'fbA', 2: 'fbB', 4: 'fbA' } },
  { id: 'tp4', name: 'Torso y pierna', days: 4, desc: 'Lunes, martes, jueves y viernes. Más volumen por grupo.', week: { 0: 'tor', 1: 'pie', 3: 'tor', 4: 'pie' } },
  { id: 'ppl6', name: 'Empuje, tirón y pierna', days: 6, desc: 'De lunes a sábado. Para quien ya entrena seguido.', week: { 0: 'emp', 1: 'tir', 2: 'pie2', 3: 'emp', 4: 'tir', 5: 'pie2' } }
];
function applyTemplate(id) {
  const t = TEMPLATES.find(x => x.id === id); if (!t) return false;
  state.routine = {};
  for (const [d, k] of Object.entries(t.week)) {
    const [name, items] = TPL_DAYS[k];
    state.routine[d] = { name, items: items.map(([ex, n, r]) => ({ id: uid(), exId: 'c:' + ex, sets: Array.from({ length: n }, () => ({ r, w: null })) })) };
  }
  return true;
}
const tplCard = (t, sel) => `<button class="tpl ${sel ? 'on' : ''}" data-act="${sel === undefined ? 'tpl-apply' : 'ob-tpl'}" data-id="${t.id}"><span class="tpl-n">${t.days}<small>días</small></span><span class="grow"><b>${t.name}</b><span>${t.desc}</span></span></button>`;
const needsOnboarding = () => !(sb && user && !ui.synced) && !state.settings.onboarded && !state.sessions.length && !state.runs.length && !state.walks.length && !state.matches.length && !Object.values(state.routine).some(r => r.items?.length);
function obSheet() {
  const o = ui.ob || (ui.ob = { step: 0, name: state.profile.name || user?.user_metadata?.name || '', goal: state.profile.goal || '', tpl: '' });
  if (o.step === 3) { // Animación final mientras se arma el plan
    const t = TEMPLATES.find(x => x.id === o.tpl);
    return `<div class="ob-build"><span class="ph-k">${esc(o.name || 'Gladiador')},</span><h1>Armando tu plan</h1>
      <div class="ring" aria-hidden="true"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52"/><circle class="p" cx="60" cy="60" r="52" pathLength="100"/></svg></div>
      <ul class="ob-steps"><li>Eligiendo tus ejercicios</li><li>Repartiendo ${t ? t.days + ' días' : 'tu semana'}</li><li>Preparando tu primer entreno</li></ul></div>`;
  }
  const lab = ['Vos', 'Tu meta', 'Tu rutina'];
  const bar = `<div class="ob-bar" aria-label="Paso ${o.step + 1} de 3">${lab.map((l, i) => `<div class="${i <= o.step ? 'on' : ''}"><i></i><span>${l}</span></div>`).join('')}</div>`;
  const skip = '<button class="btn-ghost btn-sm ob-skip" data-act="ob-skip">Saltar</button>';
  if (o.step === 0) return `<img class="ob-img" src="img/guerrero.webp" alt="" width="900" height="1200"><div class="ob-top">${skip}</div>
    <div class="ob-hero"><span class="eyebrow-o">Bienvenido al Coliseo</span><h1 class="ob-big">Forjá tu<br><em>legión</em></h1><div class="ob-line"></div>
    <p class="sub">Tu rutina, tus series y tu progreso, en un solo lugar. En tres pasos la dejás lista.</p>
    <label for="ob_n">¿Cómo te llamamos?</label><input id="ob_n" maxlength="24" autocomplete="nickname" placeholder="Tu nombre de gladiador" value="${esc(o.name)}">
    <button class="btn-primary btn-block" style="margin-top:18px" data-act="ob-next">Empezar</button></div>`;
  if (o.step === 1) return `<div class="row between">${bar}${skip}</div>${ph('Paso 2', '¿Qué querés lograr?')}
    <p class="sub">Lo usamos para sugerirte una rutina. Podés cambiarla cuando quieras.</p>
    <div class="ob-goals">${Object.entries(OBJ).map(([k, n]) => `<button class="chip ${o.goal === k ? 'on' : ''}" data-act="ob-goal" data-g="${k}">${n}</button>`).join('')}</div>
    <div class="row" style="margin-top:18px"><button class="btn-ghost grow" data-act="ob-back">Atrás</button><button class="btn-primary grow" data-act="ob-next" ${o.goal ? '' : 'disabled'}>Continuar</button></div>`;
  const sug = { fuerza: 'tp4', musculo: 'ppl6', peso: 'fb3', activo: 'ini2' }[o.goal] || 'fb3';
  if (!o.tpl) o.tpl = sug;
  return `<div class="row between">${bar}${skip}</div>${ph('Paso 3', 'Elegí tu rutina')}
    <p class="sub">Te marcamos la que mejor va con tu objetivo. Después podés editar ejercicios, series y pesos.</p>
    <div class="tpls">${TEMPLATES.map(t => tplCard(t, t.id === o.tpl)).join('')}<button class="tpl ${o.tpl === 'none' ? 'on' : ''}" data-act="ob-tpl" data-id="none"><span class="tpl-n">+</span><span class="grow"><b>Armarla yo</b><span>Empezás con la semana vacía.</span></span></button></div>
    <div class="row" style="margin-top:18px"><button class="btn-ghost grow" data-act="ob-back">Atrás</button><button class="btn-primary grow" data-act="ob-done">Armar mi plan</button></div>`;
}
const obOpen = () => openModal(obSheet(), 'ob' + (ui.ob?.step === 0 ? ' ob-first' : ''));

/* ---------- Utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ymd(d); };
const dow = s => (pd(s).getDay() + 6) % 7;
const weekStart = s => addDays(s, -dow(s));
const diffDays = (a, b) => Math.round((pd(b) - pd(a)) / 864e5);
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const fmtD = s => { const d = pd(s); const o = { day: 'numeric', month: 'short' }; if (d.getFullYear() !== new Date().getFullYear()) o.year = '2-digit'; return d.toLocaleDateString('es-AR', o); };
const dv = v => v == null || v === '' ? '' : String(v).replace('.', ',');
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
const fmtN = (n, dec = 1) => n == null ? '–' : (Math.round(n * 10 ** dec) / 10 ** dec).toString().replace('.', ',');
const fmtTime = min => { if (min == null) return '–'; const s = Math.round(min * 60); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60; return h ? `${h}:${pad(m)}:${pad(ss)}` : `${m}:${pad(ss)}`; };
const fmtPace = (min, km) => (!min || !km) ? '–' : fmtTime(min / km) + '/km';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const pl = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`; // 1 ejercicio / 2 ejercicios
// Encabezado en dos líneas: una línea chica arriba y el título grande abajo.
const ph = (k, t, extra = '') => `<header class="ph"><div class="grow"><span class="ph-k">${k}</span><h1>${t}</h1></div>${extra}</header>`;
const greet = () => { const h = new Date().getHours(); return h >= 5 && h < 12 ? 'Buenos días,' : h >= 12 && h < 20 ? 'Buenas tardes,' : 'Buenas noches,'; };
// Minutos estimados de un día de la rutina: cada serie más su descanso.
const estMin = r => Math.max(5, Math.round((r?.items || []).reduce((a, it) => a + it.sets.length, 0) * ((state.settings.rest || 90) + 45) / 60 / 5) * 5);

/* ---------- Estado ---------- */
const emptyState = () => ({
  v: 1, owner: null, updated: 0,
  exercises: [], routine: {}, sessions: [], runs: [], matches: [], walks: [], body: [], goals: [], food: [], nutri: null, profile: { name: '', share: true },
  active: null, settings: { rest: 90 }
});
let state = emptyState();
const ui = { routineDay: (new Date().getDay() + 6) % 7, progTab: 'fuerza', runTab: 'correr', exId: null, bodyType: 'peso', startDay: null, min: null };

/* ---------- Saneado de datos: todo lo que viene de afuera (respaldo, nube, otra cuenta) se valida y se acota ---------- */
const SAN = {
  id: v => (typeof v === 'string' && v.length >= 1 && v.length <= 100 && !/[<>"'`&\\\u0000-\u001f]/.test(v)) ? v : null,
  str: (v, max) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f<>]/g, '').slice(0, max) : '',
  num: (v, min, max, dflt = null) => { const n = typeof v === 'number' ? v : parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : dflt; },
  // range: si el dato obligatorio está fuera de rango se descarta (en vez de inventar un valor recortado)
  range: (v, min, max) => { const n = typeof v === 'number' ? v : parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) && n >= min && n <= max ? n : null; },
  date: v => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) ? v : null,
  arr: (v, max) => Array.isArray(v) ? v.slice(0, max) : []
};
function sanSession(x) {
  const id = SAN.id(x?.id), date = SAN.date(x?.date); if (!id || !date) return null;
  const o = {
    id, date, start: SAN.num(x.start, 0, 4e12, 0), name: SAN.str(x.name, 60) || 'Entrenamiento', dur: SAN.num(x.dur, 0, 2000, 0),
    prs: SAN.arr(x.prs, 40).map(SAN.id).filter(Boolean),
    entries: SAN.arr(x.entries, 80).map(e => {
      const exId = SAN.id(e?.exId); if (!exId) return null;
      const en = {
        exId, sets: SAN.arr(e.sets, 100).map(q => {
          const st = { w: SAN.num(q?.w, 0, 1000), r: SAN.num(q?.r, 0, 1000), done: q?.done === true };
          // n = posición de la serie; tw/tr = meta que tenía la serie al empezar (solo en el entrenamiento en curso)
          for (const k of ['n', 'tw', 'tr']) { const v = SAN.num(q?.[k], 0, k === 'n' ? 200 : 1000); if (v != null) st[k] = k === 'n' ? Math.round(v) : v; }
          return st;
        })
      };
      const rid = SAN.id(e.rid); if (rid) en.rid = rid; // ejercicio de la rutina del que viene
      return en;
    }).filter(Boolean)
  };
  const day = SAN.num(x.day, 0, 6); if (day != null) o.day = Math.round(day);
  if (x.edit === true) o.edit = true; // entrenamiento ya terminado que se reabrió para corregir
  return o;
}
// Series de un ejercicio de la rutina: [{ r: repeticiones, w: peso }]. Convierte el formato viejo (mismo valor en todas).
function sanSets(it) {
  if (Array.isArray(it?.sets)) {
    const out = it.sets.slice(0, 30).map(q => ({ r: SAN.num(q?.r, 1, 1000), w: SAN.num(q?.w, 0, 1000) }));
    return out.length ? out : [{ r: 10, w: null }];
  }
  const n = Math.round(SAN.num(it?.sets, 1, 30, 3)), r = SAN.num(it?.reps, 1, 1000, 10), w = SAN.num(it?.weight, 0, 1000);
  return Array.from({ length: n }, () => ({ r, w }));
}
function sanitizeState(raw) {
  const d = emptyState(); if (!raw || typeof raw !== 'object') return d;
  d.owner = SAN.id(raw.owner); d.updated = SAN.num(raw.updated, 0, 4e12, 0);
  d.exercises = SAN.arr(raw.exercises, 300).map(e => {
    const id = SAN.id(e?.id), name = SAN.str(e?.name, 50).trim(); if (!id || !name) return null;
    return { id, name, group: GROUPS.includes(e.group) ? e.group : 'Funcional', custom: true };
  }).filter(Boolean);
  for (let i = 0; i < 7; i++) {
    const r = raw.routine?.[i]; if (!r || typeof r !== 'object') continue;
    d.routine[i] = {
      name: SAN.str(r.name, 40),
      items: SAN.arr(r.items, 80).map(it => {
        const id = SAN.id(it?.id), exId = SAN.id(it?.exId); if (!id || !exId) return null;
        return { id, exId, sets: sanSets(it) };
      }).filter(Boolean)
    };
  }
  d.sessions = SAN.arr(raw.sessions, 3000).map(sanSession).filter(Boolean);
  d.runs = SAN.arr(raw.runs, 5000).map(r => {
    const id = SAN.id(r?.id), date = SAN.date(r?.date), km = SAN.range(r?.km, 0.01, 400), min = SAN.range(r?.min, 0.1, 2000);
    if (!id || !date || km == null || min == null) return null;
    return { id, date, km, min, pace: SAN.num(r.pace, 0.1, 59), source: 'manual' };
  }).filter(Boolean);
  d.matches = SAN.arr(raw.matches, 5000).map(m => {
    const id = SAN.id(m?.id), date = SAN.date(m?.date), goals = SAN.range(m?.goals, 0, 99), min = SAN.range(m?.min, 1, 300);
    if (!id || !date || goals == null || min == null) return null;
    return { id, date, goals: Math.round(goals), min: Math.round(min) };
  }).filter(Boolean);
  d.walks = SAN.arr(raw.walks, 5000).map(w => {
    const id = SAN.id(w?.id), date = SAN.date(w?.date), km = SAN.range(w?.km, 0.01, 100), pace = SAN.range(w?.pace, 1, 59);
    if (!id || !date || km == null || pace == null) return null;
    return { id, date, km, pace };
  }).filter(Boolean);
  d.body = SAN.arr(raw.body, 5000).map(b => {
    const id = SAN.id(b?.id), date = SAN.date(b?.date), value = SAN.range(b?.value, 0, 1000);
    if (!id || !date || value == null || typeof b.type !== 'string' || !Object.hasOwn(MEASURES, b.type)) return null;
    return { id, date, type: b.type, value };
  }).filter(Boolean);
  d.goals = SAN.arr(raw.goals, 200).map(g => {
    const id = SAN.id(g?.id), start = SAN.date(g?.start), deadline = SAN.date(g?.deadline);
    const type = ['strength', 'body', 'run', 'habit'].includes(g?.type) ? g.type : null; if (!id || !type || !start || !deadline) return null;
    const o = { id, type, start, deadline, title: SAN.str(g.title, 60) };
    const done = SAN.date(g.doneAt); if (done) o.doneAt = done;
    if (type === 'strength') { o.exId = SAN.id(g.exId); o.target = SAN.range(g.target, 0.1, 10000); o.base = SAN.num(g.base, 0, 10000, 0); if (!o.exId || o.target == null) return null; }
    else if (type === 'body') { o.measure = (typeof g.measure === 'string' && Object.hasOwn(MEASURES, g.measure)) ? g.measure : null; o.target = SAN.range(g.target, 0, 10000); o.base = SAN.range(g.base, 0, 10000); if (!o.measure || o.target == null || o.base == null) return null; }
    else if (type === 'run') { o.mode = ['total', 'longest', 'time'].includes(g.mode) ? g.mode : null; o.target = SAN.range(g.target, 0.01, 100000); if (!o.mode || o.target == null) return null; if (o.mode === 'time') { o.km = SAN.range(g.km, 0.1, 1000); if (o.km == null) return null; } }
    else { o.perWeek = Math.round(SAN.num(g.perWeek, 1, 7, 0)); if (!o.perWeek) return null; o.target = o.perWeek; }
    return o;
  }).filter(Boolean);
  d.food = Food.sanFood(raw.food); d.nutri = Food.sanNutri(raw.nutri);
  d.active = raw.active ? sanSession(raw.active) : null;
  d.settings = { rest: Math.round(SAN.num(raw.settings?.rest, 10, 600, 90)), lastBackup: SAN.num(raw.settings?.lastBackup, 0, 4e12, 0) };
  if (raw.settings?.onboarded === true) d.settings.onboarded = true;
  d.profile = { name: SAN.str(raw.profile?.name, 24), share: raw.profile?.share !== false };
  if (Object.hasOwn(OBJ, raw.profile?.goal)) d.profile.goal = raw.profile.goal;
  if (GRP_RE.test(raw.profile?.grupo || '')) d.profile.grupo = raw.profile.grupo;
  return d;
}
// Datos públicos de otra persona (Arena): solo números acotados y textos cortos.
function cleanStats(s) {
  s = s && typeof s === 'object' ? s : {};
  const n = (v, max = 1e7) => SAN.num(v, 0, max, 0), a8 = v => SAN.arr(v, 8).map(x => SAN.num(x, 0, 1e5, 0));
  const lifts = Object.create(null); let c = 0;
  if (s.lifts && typeof s.lifts === 'object' && !Array.isArray(s.lifts)) for (const [k, v] of Object.entries(s.lifts)) {
    if (c++ >= 60) break; const name = SAN.str(k, 50), w = SAN.num(v, 0, 1000); if (name && w != null && name !== '__proto__') lifts[name] = w;
  }
  return { rank: SAN.str(s.rank, 20), tier: SAN.str(s.tier, 6), xp: n(s.xp), prs: n(s.prs, 1e5), streak: n(s.streak, 1e4), sessions30: n(s.sessions30, 1e3), km30: n(s.km30, 1e5),
    goalsDone: n(s.goalsDone, 1e4), matches30: n(s.matches30, 1e3), goals30: n(s.goals30, 1e4), walkKm30: n(s.walkKm30, 1e5), weeks: a8(s.weeks), wkm: a8(s.wkm), lifts,
    walks30: n(s.walks30, 1e3), tot: { sess: n(s.tot?.sess, 1e5), runs: n(s.tot?.runs, 1e5), walks: n(s.tot?.walks, 1e5), matches: n(s.tot?.matches, 1e5) },
    sess: SAN.arr(s.sess, 10).map(cleanSess).filter(Boolean), live: cleanLive(s.live),
    runs: SAN.arr(s.runs, 10).map(cleanRun).filter(Boolean), matches: SAN.arr(s.matches, 10).map(cleanMatch).filter(Boolean), walks: SAN.arr(s.walks, 10).map(cleanWalk).filter(Boolean) };
}

function loadState() {
  try { const raw = localStorage.getItem(LS_STATE); if (raw) state = sanitizeState(JSON.parse(raw)); } catch { /* estado corrupto: se ignora */ }
}
let pushTimer = null;
function save(touch = true) {
  if (touch) state.updated = Date.now();
  try { localStorage.setItem(LS_STATE, JSON.stringify(state)); } catch { toast('No se pudo guardar en este dispositivo'); }
  if (sb && user && touch) { clearTimeout(pushTimer); pushTimer = setTimeout(pushRemote, 1500); setSyncBadge('pend'); }
}

/* ---------- Datos derivados ---------- */
const allEx = () => CATALOG.concat(state.exercises);
const exById = id => allEx().find(e => e.id === id);
const exName = id => exById(id)?.name || '(ejercicio eliminado)';
// Entrenamientos que cuentan para gloria, racha y Arena: mientras se edita uno ya terminado, ese no cuenta hasta volver a terminarlo.
const gameSessions = () => state.active?.edit ? state.sessions.filter(s => s.id !== state.active.id) : state.sessions;
const sessionsSorted = () => state.sessions.slice().sort((a, b) => a.date.localeCompare(b.date) || (a.start || 0) - (b.start || 0));

function exHistory(exId) {
  const out = [];
  for (const s of sessionsSorted()) {
    for (const e of s.entries) {
      if (e.exId !== exId) continue;
      const sets = e.sets.filter(x => x.done && x.w != null && x.r != null);
      if (!sets.length) continue;
      out.push({
        date: s.date, sets,
        best: Math.max(...sets.map(x => x.w)),
        bestReps: Math.max(...sets.filter(x => x.w === Math.max(...sets.map(y => y.w))).map(x => x.r)), // repeticiones con ese peso
        e1rm: Math.max(...sets.map(x => x.w * (1 + x.r / 30))),
        vol: sets.reduce((a, x) => a + x.w * x.r, 0)
      });
    }
  }
  return out;
}
const bestWeight = exId => { const h = exHistory(exId); return h.length ? Math.max(...h.map(x => x.best)) : 0; };
const lastEntry = exId => { const h = exHistory(exId); return h.length ? h[h.length - 1] : null; };   // último entrenamiento del ejercicio
const lastSets = exId => lastEntry(exId)?.sets || null;
// Marca de la vez anterior para la serie número i (usa la posición guardada; en datos viejos, el orden)
function prevSet(le, i) {
  if (!le) return null;
  const byN = le.sets.find(q => q.n === i); if (byN) return byN;
  return le.sets.every(q => q.n == null) ? (le.sets[i] || null) : null;
}

// Gloria de cada entrenamiento de gimnasio, en orden cronológico (un récord es superar tu mejor peso anterior).
// La suma de todas las actividades da la gloria total: xpInfo usa estas mismas funciones.
function sessionGlory() {
  const max = {}, out = new Map();
  for (const s of gameSessions().slice().sort((a, b) => a.date.localeCompare(b.date) || (a.start || 0) - (b.start || 0))) {
    let pr = 0, sets = 0; const prs = [];
    for (const e of s.entries) {
      sets += e.sets.filter(x => x.done).length;
      const w = Math.max(0, ...e.sets.filter(x => x.done && x.w).map(x => x.w));
      if (!w) continue;
      if (max[e.exId] != null && w > max[e.exId]) { pr++; prs.push(e.exId); }
      max[e.exId] = Math.max(max[e.exId] || 0, w);
    }
    out.set(s.id, { sets, pr, prs, total: XP.sesion + sets * XP.serie + pr * XP.record });
  }
  return out;
}
function countPRs() { let n = 0; for (const g of sessionGlory().values()) n += g.pr; return n; }
const runGlory = r => (r.km || 0) * XP.km, walkGlory = w => (w.km || 0) * XP.caminata, matchGlory = m => XP.partido + (m.goals || 0) * XP.gol;
const fmtG = n => '+' + fmtN(n, 1);
const sessPRs = (s, sg = sessionGlory()) => sg.get(s.id)?.prs || s.prs || [];
const gTag = n => `<span class="gl">${fmtG(n)} gloria</span>`;
// Una campaña de cuerpo cumplida queda cumplida (y conserva su gloria) aunque después la medida vuelva atrás.
// Las demás (fuerza, running, constancia) no retroceden solas: solo si borrás el registro que las cumplió.
function latchGoals() { let ch = false; for (const g of state.goals) if (g.type === 'body' && !g.doneAt && goalProgress(g).pct >= 1) { g.doneAt = today(); ch = true; } if (ch) save(); }
function trainingDates() { return new Set([...gameSessions().map(s => s.date), ...state.runs.map(r => r.date), ...state.matches.map(m => m.date), ...state.walks.map(w => w.date)]); }
function sessionsInWeek(ws) { return state.sessions.filter(s => s.date >= ws && s.date <= addDays(ws, 6)); }

function xpInfo() {
  const gs = [...sessionGlory().values()], sets = gs.reduce((a, g) => a + g.sets, 0);
  const km = state.runs.reduce((a, r) => a + (r.km || 0), 0);
  const goalsDone = state.goals.filter(g => g.doneAt || goalProgress(g).pct >= 1).length;
  const prs = countPRs();
  const goals = state.matches.reduce((a, m) => a + m.goals, 0);
  const walkKm = state.walks.reduce((a, w) => a + w.km, 0);
  const xp = Math.round(walkKm * XP.caminata + gs.length * XP.sesion + sets * XP.serie + km * XP.km + prs * XP.record + goalsDone * XP.campana + state.matches.length * XP.partido + goals * XP.gol);
  let i = RANKS.length - 1; while (i > 0 && xp < RANKS[i].min) i--;
  const cur = RANKS[i], nxt = RANKS[i + 1] || null;
  return { xp, rank: cur, roman: ROMAN[i], nextRoman: ROMAN[i + 1], next: nxt, pct: nxt ? (xp - cur.min) / (nxt.min - cur.min) : 1, prs, km, sets };
}

function latestBody(type) { return state.body.filter(b => b.type === type).sort((a, b) => a.date.localeCompare(b.date)).pop() || null; }

function goalProgress(g) {
  const t = today();
  let cur = 0, base = g.base || 0, target = g.target, pct = 0, txt = '', unit = '';
  if (g.type === 'strength') {
    cur = bestWeight(g.exId); unit = 'kg';
    pct = target > base ? (cur - base) / (target - base) : (cur >= target ? 1 : 0);
    txt = `${fmtN(cur)} / ${fmtN(target)} kg`;
  } else if (g.type === 'body') {
    const m = MEASURES[g.measure]; unit = m.unit;
    cur = latestBody(g.measure)?.value ?? base;
    pct = target < base ? (base - cur) / (base - target) : (target > base ? (cur - base) / (target - base) : 1);
    txt = `${fmtN(cur)} → ${fmtN(target)} ${unit} (partías de ${fmtN(base)})`;
  } else if (g.type === 'run') {
    const runs = state.runs.filter(r => r.date >= g.start && r.date <= g.deadline);
    if (g.mode === 'total') { cur = runs.reduce((a, r) => a + r.km, 0); pct = cur / target; txt = `${fmtN(cur)} / ${fmtN(target)} km acumulados`; }
    else if (g.mode === 'longest') { cur = Math.max(0, ...runs.map(r => r.km)); pct = cur / target; txt = `Mejor salida: ${fmtN(cur)} / ${fmtN(target)} km`; }
    else {
      const c = runs.filter(r => r.km >= g.km && r.min > 0).map(r => r.min * g.km / r.km);
      cur = c.length ? Math.min(...c) : null;
      pct = cur == null ? 0 : Math.min(1, target / cur);
      txt = `${g.km} km: mejor ${cur == null ? 'sin marca' : fmtTime(cur)} · meta ${fmtTime(target)}`;
    }
  } else if (g.type === 'habit') {
    const weeks = Math.max(1, Math.ceil((diffDays(g.start, g.deadline) + 1) / 7));
    target = g.perWeek * weeks;
    const days = [...trainingDates()].filter(d => d >= g.start && d <= g.deadline);
    cur = days.length; pct = cur / target;
    const thisWeek = [...trainingDates()].filter(d => d >= weekStart(t) && d <= addDays(weekStart(t), 6)).length;
    txt = `${cur} / ${target} entrenos · esta semana ${thisWeek}/${g.perWeek}`;
  }
  pct = clamp(pct);
  if (g.doneAt && pct < 1) { pct = 1; txt += ` · cumplida el ${fmtD(g.doneAt)}`; }
  const total = Math.max(1, diffDays(g.start, g.deadline));
  const elapsed = clamp(diffDays(g.start, t) / total);
  const left = diffDays(t, g.deadline);
  let status = 'ritmo';
  if (pct >= 1) status = 'cumplida'; else if (left < 0) status = 'vencida'; else if (pct < elapsed - 0.1) status = 'atrasada';
  return { pct, txt, status, left, elapsed, cur, target };
}
const STATUS_LABEL = { cumplida: ['Cumplida', 'ok-t'], vencida: ['Vencida', 'red-t'], atrasada: ['Atrasada', 'red-t'], ritmo: ['En ritmo', 'gold-t'] };

/* ---------- UI helpers ---------- */
function toast(msg, ms = 2600) {
  const el = $('#toast'); el.textContent = msg; el.classList.remove('hidden');
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.add('hidden'), ms);
}
function openModal(html, cls = '') {
  const m = $('#modal'), again = !m.classList.contains('hidden') && !m.classList.contains('closing');
  clearTimeout(closeModal.t);
  m.innerHTML = `<div class="sheet${again ? ' again' : ''}${cls ? ' ' + cls : ''}">${html}</div>`;
  [...m.firstElementChild.children].forEach((c, i) => c.style.setProperty('--n', Math.min(i, 10)));
  m.classList.remove('hidden', 'closing'); document.body.classList.add('sheet-open');
}
function closeModal() {
  const m = $('#modal'); if (m.classList.contains('hidden')) return;
  document.body.classList.remove('sheet-open'); m.classList.add('closing');
  clearTimeout(closeModal.t);
  closeModal.t = setTimeout(() => { m.classList.add('hidden'); m.classList.remove('closing'); m.innerHTML = ''; }, 320);
}
const mv = id => $('#' + id, $('#modal'))?.value;
const val = id => document.getElementById(id)?.value;

const charts = [];
function killCharts() { charts.splice(0).forEach(c => c.destroy()); }
function drawChart(id, cfg) {
  const el = document.getElementById(id); if (!el || !window.Chart) return;
  charts.push(new Chart(el, cfg));
}
function chartBase(extra = {}) {
  const o = {
    responsive: true, maintainAspectRatio: false, animation: { duration: 500 },
    interaction: { mode: 'index', intersect: false },
    plugins: { legend: { display: false, align: 'start', labels: { boxWidth: 10, boxHeight: 10, padding: 14 } }, tooltip: { displayColors: false, titleFont: { weight: '600' } } },
    scales: {
      x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 6 } },
      y: { grid: { color: GRID }, beginAtZero: true, ticks: { maxTicksLimit: 5 } }
    }
  };
  // mezcla profunda simple de lo que pide cada gráfico
  const merge = (a, b) => { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && typeof b[k] !== 'function') { a[k] = merge(a[k] && typeof a[k] === 'object' ? a[k] : {}, b[k]); } else a[k] = b[k]; } return a; };
  return merge(o, extra);
}
// Colores por actividad (validados para daltonismo sobre el fondo oscuro). Cada actividad conserva su color en toda la app.
const ORANGE = '#FF5C22', GRID = '#262626';
const C = { gym: '#FF5C22', run: '#3FA0D4', walk: '#BE8F2A', foot: '#9A86E6', rival: '#3FA0D4' };
function lineDs(label, data, color = ORANGE) {
  return { label, data, borderColor: color, backgroundColor: color, pointBackgroundColor: color, pointBorderColor: '#181818', pointBorderWidth: 2, pointRadius: data.length > 10 ? 0 : 4, pointHoverRadius: 6, pointHitRadius: 12, tension: .3, fill: false, borderWidth: 2 };
}
const barDs = (label, data, color = ORANGE, stack) => ({ label, data, backgroundColor: color, borderRadius: 4, borderSkipped: 'start', maxBarThickness: 26, ...(stack ? { stack, borderColor: '#181818', borderWidth: { top: 2 } } : {}) });
// Semanas: etiqueta corta en el eje y "Semana del …" en el detalle
const weekTitle = items => items?.length ? 'Semana del ' + items[0].label : '';
function weeksBack(n) { const ws = weekStart(today()); return Array.from({ length: n }, (_, i) => { const a = addDays(ws, -7 * (n - 1 - i)); return { a, b: addDays(a, 6), label: fmtD(a) }; }); }

/* ---------- Supabase / sincronización ---------- */
let sb = null, user = null, syncing = false;
function setSyncBadge(s) { ui.sync = s; const el = $('#syncBadge'); if (el) el.textContent = syncText(); }
function syncText() {
  if (!sb) return 'Modo local · sin sincronización';
  if (!user) return 'Sin sesión';
  return { pend: 'Cambios pendientes…', ok: 'Sincronizado ✓', err: 'Error de sincronización', off: 'Sin conexión' }[ui.sync] || 'Conectado';
}
async function pushRemote() {
  if (!sb || !user) return;
  try {
    state.owner = user.id;
    const { error } = await sb.from('user_data').upsert({ user_id: user.id, data: state, updated_at: new Date().toISOString() });
    if (error) throw error;
    await pushProfile();
    setSyncBadge('ok');
  } catch (e) { dbg('push', e); setSyncBadge(navigator.onLine ? 'err' : 'off'); }
}
async function pullRemote() {
  const { data, error } = await sb.from('user_data').select('data').eq('user_id', user.id).maybeSingle();
  if (error) throw error;
  return data?.data || null;
}
async function initialSync() {
  if (!sb || !user || syncing) return;
  syncing = true;
  try {
    if (state.owner && state.owner !== user.id) state = emptyState(); // datos locales de otra cuenta
    const remote = await pullRemote();
    if (remote && SAN.num(remote.updated, 0, 4e12, 0) > (state.updated || 0)) {
      state = sanitizeState(remote); state.owner = user.id; save(false);
      await pushProfile(); setSyncBadge('ok');
    } else { await pushRemote(); }
    ui.synced = true; // recién ahora se sabe si la cuenta ya tenía datos
  } catch (e) { dbg('sync', e); setSyncBadge(navigator.onLine ? 'err' : 'off'); }
  syncing = false;
}

/* ---------- Carreras (se registran a mano: km, duración y ritmo) ---------- */
// Ritmo en minutos por km. Si una carrera vieja no lo tiene, se calcula.
const runPace = r => r.pace > 0 ? r.pace : (r.min > 0 && r.km > 0 ? r.min / r.km : 0);
const run3 = r => `<div class="run3"><div><b>${fmtN(r.km, 2)}</b><span>Kilómetros</span></div><div><b>${fmtTime(r.min)}</b><span>Duración</span></div><div><b>${fmtTime(runPace(r))}</b><span>Ritmo por km</span></div></div>`;
// Datos que llegan de otra cuenta: se validan antes de usarlos.
function cleanRun(r) {
  if (!r || typeof r !== 'object') return null;
  const km = Number(r.km), min = Number(r.min), pace = Number(r.pace), date = String(r.date || '');
  if (!(km > 0 && km < 400) || !(min > 0 && min < 2000) || !(pace > 0 && pace < 60) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  return { km, min, pace, date };
}

// Entrenamiento en curso de otra persona (Arena en vivo). Vence a las 2 horas sin novedades.
const LIVE_TTL = 2 * 3600e3;
function cleanLive(x) {
  if (!x || typeof x !== 'object') return null;
  const start = SAN.num(x.start, 1e12, 4e12), at = SAN.num(x.at, 1e12, 4e12); if (start == null || at == null) return null;
  return { name: SAN.str(x.name, 40).trim() || 'Entrenamiento', start, at, cur: SAN.str(x.cur, 40).trim(), done: Math.round(SAN.num(x.done, 0, 999, 0)), total: Math.round(SAN.num(x.total, 0, 999, 0)),
    ex: SAN.arr(x.ex, 15).map(e => e && typeof e === 'object' ? { n: SAN.str(e.n, 40).trim(), d: Math.round(SAN.num(e.d, 0, 99, 0)), t: Math.round(SAN.num(e.t, 0, 99, 0)), b: SAN.str(e.b, 24) } : null).filter(e => e && e.n) };
}
const liveFresh = l => !!l && Date.now() - l.at < LIVE_TTL && l.at >= l.start;
// Entrenamiento de gimnasio de otra persona: nombre, series, gloria y ejercicios (todo acotado).
function cleanSess(x) {
  if (!x || typeof x !== 'object') return null;
  const date = SAN.date(x.date), name = SAN.str(x.name, 40).trim(), glory = SAN.num(x.glory, 0, 1e4);
  if (!date || !name || glory == null) return null;
  return { date, name, glory: Math.round(glory * 10) / 10, sets: Math.round(SAN.num(x.sets, 0, 999, 0)), dur: Math.round(SAN.num(x.dur, 0, 1440, 0)), pr: Math.round(SAN.num(x.pr, 0, 99, 0)),
    ex: SAN.arr(x.ex, 12).map(e => SAN.str(e, 40).trim()).filter(Boolean) };
}
function cleanWalk(w) {
  if (!w || typeof w !== 'object') return null;
  const km = Number(w.km), pace = Number(w.pace), date = String(w.date || '');
  if (!(km > 0 && km <= 100) || !(pace >= 1 && pace < 60) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  return { km, pace, date };
}
function cleanMatch(m) {
  if (!m || typeof m !== 'object') return null;
  const goals = Number(m.goals), min = Number(m.min), date = String(m.date || '');
  if (!Number.isInteger(goals) || goals < 0 || goals > 99 || !Number.isInteger(min) || min < 1 || min > 300 || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  return { goals, min, date };
}

/* ---------- Temporizador de descanso ---------- */
let rest = null;
function startRest(sec) { rest = { end: Date.now() + sec * 1000 }; tickRest(); clearInterval(startRest.i); startRest.i = setInterval(tickRest, 250); }
function stopRest() { rest = null; clearInterval(startRest.i); $('#rest').classList.add('hidden'); }
function tickRest() {
  const el = $('#rest'); if (!rest) return;
  const left = Math.ceil((rest.end - Date.now()) / 1000);
  if (left <= 0) {
    stopRest(); try { navigator.vibrate?.([200, 100, 200]); beep(); } catch { /* sin vibración */ }
    toast('¡A la batalla! Descanso terminado'); return;
  }
  el.classList.remove('hidden');
  el.innerHTML = `<span class="t">${Math.floor(left / 60)}:${pad(left % 60)}</span><span class="grow muted small">Descanso</span>
    <button class="btn-sm" data-act="rest+">+15s</button><button class="btn-sm btn-ghost" data-act="rest-stop">Saltar</button>`;
}
function beep() {
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  const c = new C(), o = c.createOscillator(), g = c.createGain();
  o.frequency.value = 660; g.gain.value = .15; o.connect(g); g.connect(c.destination); o.start(); setTimeout(() => { o.stop(); c.close(); }, 350);
}

/* ---------- Vistas ---------- */
const V = {};

V.foro = () => {
  const x = xpInfo(), t = today(), ws = weekStart(t);
  const dIdx = dow(t), todayR = state.routine[dIdx];
  const trained = trainingDates();
  const week = DAYS.map((_, i) => {
    const d = addDays(ws, i), r = state.routine[i]?.items?.length;
    return `<div class="day ${d === t ? 'today' : ''} ${trained.has(d) ? 'done' : ''} ${r ? 'plan' : ''}" aria-label="${DAYS[i]} ${+d.slice(8)}${trained.has(d) ? ', entrenado' : r ? ', día de rutina' : ''}"><span>${DAY_S[i][0]}</span><b>${+d.slice(8)}</b><i></i></div>`;
  }).join('');
  const monthStart = t.slice(0, 8) + '01';
  const monthSessions = state.sessions.filter(s => s.date >= monthStart).length;
  const monthKm = state.runs.filter(r => r.date >= monthStart).reduce((a, r) => a + r.km, 0);
  const goals = state.goals.map(g => ({ g, p: goalProgress(g) })).filter(o => o.p.status !== 'cumplida' && o.p.status !== 'vencida').slice(0, 3);
  const quote = LATIN[Math.floor(Date.now() / 864e5) % LATIN.length];
  const active = state.active;
  const hasData = state.sessions.length + state.runs.length + state.body.length + state.goals.length > 0;
  const lb = state.settings.lastBackup || 0, bdays = lb ? Math.floor((Date.now() - lb) / 864e5) : null;
  const backupCard = hasData && (bdays === null || bdays >= 30) ? `<div class="card"><div class="row between"><div class="grow"><h3>Respaldo</h3><div class="muted small">${bdays === null ? 'Todavía no descargaste un respaldo de tus datos.' : `Hace ${pl(bdays, 'día', 'días')} que no descargás un respaldo.`}</div></div><button data-act="export">Descargar</button></div></div>` : '';
  const hasR = Object.values(state.routine).some(r => r.items?.length);
  const nx = [1, 2, 3, 4, 5, 6, 7].map(k => (dIdx + k) % 7).find(i => state.routine[i]?.items?.length);
  const hoy = active ? { k: 'En curso', t: active.name, m: `${active.entries.reduce((q, e) => q + e.sets.filter(x => x.done).length, 0)} de ${pl(active.entries.reduce((q, e) => q + e.sets.length, 0), 'serie hecha', 'series hechas')}`, b: '<a href="#/entrenar" class="btn btn-primary">Continuar</a>' }
    : todayR?.items?.length ? { k: 'Hoy · ' + DAYS[dIdx], t: todayR.name || 'Entrenamiento', m: `${pl(todayR.items.length, 'ejercicio', 'ejercicios')} · unos ${estMin(todayR)} min`, b: `<button class="btn-primary" data-act="start-day" data-day="${dIdx}">Entrenar</button>` }
    : hasR ? { rest: true, k: 'Hoy · descanso', t: 'Día de descanso', m: nx != null ? `Próximo entreno: ${esc(state.routine[nx].name || DAYS[nx])} · ${DAYS[nx].toLowerCase()}` : 'El guerrero también repone fuerzas.', b: '<a href="#/rutina" class="btn btn-ghost">Ver rutina</a>' }
    : { k: 'Empezá hoy', t: 'Armá tu rutina', m: 'Elegí una rutina lista o diseñá la tuya, día por día.', b: '<a href="#/rutina" class="btn btn-primary">Armar rutina</a>' };
  const fecha = new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
  return `
  <p class="eyebrow">${fecha}</p>
  ${ph(greet(), esc(profileName()))}
  <div class="week">${week}</div>
  <section class="hoy ${hoy.rest ? 'descanso' : ''}"><img class="hoy-img" src="img/${hoy.rest ? 'torso2' : 'torso'}.webp" alt="" width="720" height="720">
    <div class="hoy-in"><span class="pill">${hoy.k}</span><h2 class="hoy-t">${esc(hoy.t)}</h2><p>${hoy.m}</p>${hoy.b}</div></section>
  ${homeFoodCard()}
  <h2>Tu rango</h2>
  <div class="card gold hero photo"><img class="hero-img" src="img/augusto.webp" alt="" width="720" height="960" loading="lazy" decoding="async">
    <div class="lvls">
      <div class="lvl"><span class="k">Nivel actual</span><div class="laurel">${x.roman}</div><div class="rank-name">${x.rank.name}</div></div>
      <div class="lvl nxt"><span class="k">Siguiente nivel</span><div class="laurel">${x.next ? x.nextRoman : '✦'}</div><div class="rank-name">${x.next ? x.next.name : 'Máximo'}</div></div>
    </div>
    <div class="bar"><i style="width:${Math.round(x.pct * 100)}%"></i></div>
    <div class="glory"><span>${x.xp} pts</span>${x.next ? `<span class="falta">Faltan <b>${x.next.min - x.xp}</b> puntos</span><span>${x.next.min} pts</span>` : '<span class="falta">Alcanzaste el nivel máximo</span><span></span>'}</div>
    <details><summary>¿Cómo sumo gloria?</summary><p class="how">${x.next ? `Sumás gloria con cada entreno (+${fmtN(XP.sesion)}), serie (+${fmtN(XP.serie)}), kilómetro corrido (+${fmtN(XP.km)}) o caminado (+${fmtN(XP.caminata)}), partido de fútbol (+${fmtN(XP.partido)}), gol (+${fmtN(XP.gol)}), récord (+${fmtN(XP.record)}) y campaña cumplida (+${fmtN(XP.campana)}).` : 'Sos un Emperador. Mantené el ritmo.'}</p></details>
    <div class="quote">“${quote}”</div>
  </div>
  <h2>Este mes</h2>
  <div class="card statgrid g3">
    <div class="stat"><b>${monthSessions}</b><span>Sesiones del mes</span></div>
    <div class="stat"><b>${fmtN(monthKm)}</b><span>Km del mes</span></div>
    <div class="stat"><b>${x.prs}</b><span>Récords</span></div>
  </div>
  <h2>Campañas</h2>
  ${goals.length ? goals.map(({ g, p }) => goalCard(g, p, true)).join('') : `<div class="card empty"><b>Sin campañas activas</b>Una campaña es un objetivo con fecha: un peso, una distancia o una constancia.<br><a href="#/metas" class="btn btn-gold" style="text-decoration:none;display:inline-block">Crear campaña</a></div>`}
  ${backupCard}`;
};

function goalTitle(g) {
  if (g.title) return g.title;
  if (g.type === 'strength') return `${exName(g.exId)}: ${fmtN(g.target)} kg`;
  if (g.type === 'body') return `${MEASURES[g.measure].name}: ${fmtN(g.target)} ${MEASURES[g.measure].unit}`;
  if (g.type === 'run') return g.mode === 'total' ? `Correr ${fmtN(g.target)} km en total` : g.mode === 'longest' ? `Una salida de ${fmtN(g.target)} km` : `${g.km} km en ${fmtTime(g.target)}`;
  return `${pl(g.perWeek, 'entreno', 'entrenos')} por semana`;
}
const GOAL_ICON = { strength: '🏋', body: '📏', run: '👟', habit: '🔥' };
function goalCard(g, p, compact = false) {
  const [lab, cls] = STATUS_LABEL[p.status];
  return `<div class="card ${p.status === 'cumplida' ? 'gold' : ''}">
    <div class="row between"><h3>${esc(goalTitle(g))}</h3><span class="tag ${cls}">${lab}</span></div>
    <div class="muted small" style="margin:6px 0">${esc(p.txt)}</div>
    <div class="bar ${p.status === 'cumplida' ? 'done' : p.status === 'atrasada' || p.status === 'vencida' ? 'late' : ''}"><i style="width:${Math.round(p.pct * 100)}%"></i></div>
    <div class="row between small muted" style="margin-top:6px"><span>${Math.round(p.pct * 100)}% · tiempo ${Math.round(p.elapsed * 100)}%</span>
      <span>${p.left >= 0 ? `Quedan ${p.left} día${p.left === 1 ? '' : 's'} (${fmtD(g.deadline)})` : `Venció el ${fmtD(g.deadline)}`}</span></div>
    ${compact ? '' : `<div style="margin-top:8px;text-align:right"><button class="btn-sm btn-danger" data-act="goal-del" data-id="${g.id}">Eliminar</button></div>`}
  </div>`;
}

/* --- Rutina --- */
V.rutina = () => {
  const d = ui.routineDay, r = state.routine[d] || { name: '', items: [] };
  const chips = DAYS.map((n, i) => `<button class="chip ${i === d ? 'on' : ''}" data-act="rday" data-day="${i}">${DAY_S[i]}${state.routine[i]?.items?.length ? ' •' : ''}</button>`).join('');
  return `
  ${ph('Tu semana', 'Rutina', '<button class="btn-sm" data-act="tpl-open">Rutinas listas</button>')}<p class="sub">Diseñá cada día: ejercicios, series, repeticiones y peso objetivo.</p>
  <div class="chips" style="margin-bottom:12px">${chips}</div>
  <div class="card">
    <label style="margin-top:0">${DAYS[d]} — nombre del día (opcional)</label>
    <input data-in="rname" value="${esc(r.name || '')}" placeholder="Ej: Pecho y tríceps" maxlength="40">
  </div>
  ${r.items.length ? r.items.map((it, i) => `
  <div class="card">
    <div class="row between"><h3>${esc(exName(it.exId))}</h3>
      <div class="row"><button class="btn-sm icon-btn ex-info" data-act="ex-info" data-id="${esc(it.exId)}" aria-label="Cómo se hace ${esc(exName(it.exId))}">?</button><button class="btn-sm icon-btn" data-act="rup" data-id="${it.id}" ${i === 0 ? 'disabled' : ''}>↑</button>
      <button class="btn-sm icon-btn" data-act="rdown" data-id="${it.id}" ${i === r.items.length - 1 ? 'disabled' : ''}>↓</button>
      <button class="btn-sm icon-btn btn-danger" data-act="rdel" data-id="${it.id}">✕</button></div></div>
    <div class="sets-head"><span>Serie</span><span>Reps</span><span>Peso (kg)</span></div>
    ${it.sets.map((t, si) => `<div class="srow"><span class="n">${si + 1}</span>
      <input type="number" inputmode="numeric" min="1" max="1000" data-in="rt" data-id="${it.id}" data-s="${si}" data-f="r" value="${t.r ?? ''}" placeholder="reps" aria-label="Repeticiones de la serie ${si + 1}">
      <input type="text" inputmode="decimal" autocomplete="off" data-in="rt" data-id="${it.id}" data-s="${si}" data-f="w" value="${dv(t.w)}" placeholder="kg" aria-label="Peso de la serie ${si + 1}"></div>`).join('')}
    <div class="row" style="margin-top:4px"><button class="btn-sm" data-act="rset-add" data-id="${it.id}" ${it.sets.length >= 20 ? 'disabled' : ''}>+ Serie</button>
      <button class="btn-sm btn-ghost" data-act="rset-del" data-id="${it.id}" ${it.sets.length <= 1 ? 'disabled' : ''}>− Serie</button></div>
  </div>`).join('') : `<div class="card empty"><b>${DAYS[d]} está vacío</b>Agregá ejercicios o dejalo como día de descanso.</div>`}
  <button class="btn-primary btn-block" data-act="radd">+ Añadir ejercicio</button>
  ${r.items.length ? `<button class="btn-block" style="margin-top:10px" data-act="start-day" data-day="${d}">Entrenar este día ahora</button>
  <button class="btn-block btn-ghost" style="margin-top:10px" data-act="rcopy">Copiar este día a otro…</button>` : ''}`;
};

/* --- Entrenar --- */
V.entrenar = () => state.active ? liveView() : startView();
function startView() {
  const d = ui.startDay ?? dow(today());
  const opts = DAYS.map((n, i) => `<option value="${i}" ${i === d ? 'selected' : ''}>${n}${state.routine[i]?.name ? ' — ' + esc(state.routine[i].name) : ''}${state.routine[i]?.items?.length ? '' : ' (vacío)'}</option>`).join('');
  const all = sessionsSorted().reverse(), recent = all.slice(0, ui.histN || 6), sg = sessionGlory();
  return `
  ${ph('Al coliseo', 'Entrenar')}<p class="sub">Registrá cada serie en vivo, con descanso cronometrado.</p>
  <div class="card gold">
    <label for="startday" style="margin-top:0">¿Qué día de tu rutina?</label>
    <select id="startday" data-in="startday">${opts}</select>
    <button class="btn-primary btn-block" style="margin-top:12px" data-act="start-day" data-day="${d}">Comenzar batalla</button>
    <button class="btn-block btn-ghost" style="margin-top:8px" data-act="start-free">Entrenamiento libre</button>
  </div>
  <h2>Historial</h2>
  ${recent.length ? `<div class="card">${recent.map(s => {
    const sets = s.entries.reduce((a, e) => a + e.sets.length, 0);
    const vol = s.entries.reduce((a, e) => a + e.sets.reduce((b, x) => b + (x.w || 0) * (x.r || 0), 0), 0);
    return `<div class="list-item hist"><button class="hist-main" data-act="sess-view" data-id="${s.id}"><span class="hist-date"><b>${+s.date.slice(8)}</b>${MES[+s.date.slice(5, 7) - 1]}</span>
      <span class="grow"><span class="hist-t">${esc(s.name)}${sessPRs(s, sg).length ? `<span class="pr">${sessPRs(s, sg).length} PR</span>` : ''}</span>
      <span class="hist-m">${pl(sets, 'serie', 'series')} · ${fmtN(Math.round(vol))} kg${s.dur ? ' · ' + s.dur + ' min' : ''}${sg.has(s.id) ? ' · ' + gTag(sg.get(s.id).total) : ''}</span></span></button>
      <button class="btn-sm" data-act="sess-reopen" data-id="${s.id}" aria-label="Reabrir y editar ${esc(s.name)}">Editar</button></div>`;
  }).join('')}${all.length > recent.length ? `<button class="btn-block btn-ghost" style="margin-top:12px" data-act="hist-more">Ver ${Math.min(all.length - recent.length, 20)} más</button>` : ''}</div>` : `<div class="card empty"><b>Todavía no hay entrenamientos</b>Cuando termines el primero, aparece acá con sus series y su volumen.</div>`}`;
}
// Ejercicios minimizados en la sesión en curso: por defecto queda abierto solo el primero sin terminar.
function liveMin(a) {
  if (!ui.min || ui.minId !== a.id) {
    const open = a.entries.findIndex(e => !e.sets.every(s => s.done));
    ui.min = {}; ui.minId = a.id;
    a.entries.forEach((_, i) => { if (i !== Math.max(0, open)) ui.min[i] = true; });
  }
  return ui.min;
}
const fmtRest = n => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
function paintMin() {
  const m = ui.min || {}, a = state.active; if (!a) return;
  document.querySelectorAll('.ex-card[data-ei]').forEach(c => {
    const mi = !!m[+c.dataset.ei]; c.classList.toggle('min', mi);
    const t = c.querySelector('.ex-toggle'); if (t) t.setAttribute('aria-expanded', String(!mi));
    const ch = c.querySelector('.chev'); if (ch) ch.classList.toggle('open', !mi);
  });
  const ta = document.querySelector('[data-act=live-toggleall]'); if (ta) ta.textContent = a.entries.every((_, i) => m[i]) ? 'Expandir todos' : 'Minimizar todos';
}
function liveView() {
  const a = state.active, mn = liveMin(a);
  return `
  <div class="row between"><div class="grow">${ph(a.edit ? 'Editando' : 'En batalla', esc(a.name))}<p class="sub" style="margin:0">${fmtD(a.date)} · empezó ${new Date(a.start).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}</p></div></div>
  ${a.edit ? '<p class="hint" style="margin:8px 0 0">Estás editando un entrenamiento que ya habías terminado. Al terminar, reemplaza la versión anterior.</p>' : ''}
  <div style="height:12px"></div>
  ${a.entries.length > 1 ? `<div class="row" style="justify-content:flex-end;margin:-4px 0 10px"><button class="btn-sm btn-ghost" data-act="live-toggleall">${a.entries.every((_, i) => mn[i]) ? 'Expandir todos' : 'Minimizar todos'}</button></div>` : ''}
  ${a.entries.map((e, ei) => {
    const le = lastEntry(e.exId), min = !!mn[ei], dn = e.sets.filter(s => s.done).length;
    return `<div class="card ex-card ${min ? 'min' : ''} ${dn === e.sets.length ? 'all' : ''}" data-ei="${ei}">
      <div class="row between ex-head"><button class="ex-toggle" data-act="live-toggle" data-e="${ei}" aria-expanded="${!min}"><h3>${esc(exName(e.exId))}</h3><span class="prog">${dn}/${e.sets.length}</span><i class="chev ${min ? '' : 'open'}" aria-hidden="true"></i></button><button class="btn-sm icon-btn ex-info" data-act="ex-info" data-id="${esc(e.exId)}" aria-label="Cómo se hace ${esc(exName(e.exId))}">?</button><button class="btn-sm icon-btn btn-danger ex-del" data-act="live-exdel" data-e="${ei}" aria-label="Quitar ejercicio">✕</button></div>
      <div class="ex-body"><div class="ex-in">
      <p class="hint">${le ? 'Última vez: ' + fmtD(le.date) : 'Primera vez con este ejercicio'}${e.rid ? ' · la meta sube sola cuando la superás' : ''}</p>
      <div class="set-head"><span>Serie</span><span>Anterior</span><span>Kg</span><span>Reps</span><span></span></div>
      ${e.sets.map((s, si) => {
        const pv = prevSet(le, si);
        const meta = s.tw != null ? `Meta <b>${s.tr != null ? fmtN(s.tr) + ' × ' : ''}${fmtN(s.tw)} kg</b>` : '';
        const ant = pv ? `${fmtN(pv.w)} kg × ${fmtN(pv.r)}` : '—';
        const beat = s.done && s.w != null && s.r != null && s.tw != null && (s.w > s.tw || (s.w === s.tw && s.r > (s.tr ?? 0)));
        return `<div class="setwrap ${s.done ? 'done' : ''}"><div class="set ${s.done ? 'done' : ''}">
        <span class="n">${si + 1}</span>
        <span class="prev">${ant}</span>
        <input type="text" inputmode="decimal" autocomplete="off" data-in="live" data-e="${ei}" data-s="${si}" data-f="w" value="${dv(s.w)}" placeholder="kg" aria-label="Peso realizado, serie ${si + 1}">
        <input type="number" inputmode="numeric" min="0" max="1000" data-in="live" data-e="${ei}" data-s="${si}" data-f="r" value="${s.r ?? ''}" placeholder="reps" aria-label="Repeticiones realizadas, serie ${si + 1}">
        <button class="ok" data-act="live-done" data-e="${ei}" data-s="${si}" aria-label="Serie hecha">✔</button></div>
        ${meta || beat ? `<div class="sethint">${meta ? `<span class="meta">${meta}</span>` : ''}${beat ? '<span class="up">↑ Superaste la meta</span>' : ''}</div>` : ''}
        <div class="restline" aria-hidden="true"><i></i><span>${fmtRest(state.settings.rest || 90)}</span><i></i></div></div>`;
      }).join('')}
      <div class="addrow"><button class="addset" data-act="live-addset" data-e="${ei}">+ Añadir serie (${fmtRest(state.settings.rest || 90)})</button>
      <button class="btn-sm btn-ghost" data-act="live-delset" data-e="${ei}" aria-label="Quitar la última serie">− Serie</button></div>
      </div></div>
    </div>`;
  }).join('')}
  <button class="btn-block" data-act="live-addex">+ Añadir ejercicio</button>
  <button class="btn-primary btn-block" style="margin-top:12px" data-act="live-finish">${a.edit ? 'Guardar cambios' : 'Terminar entrenamiento'}</button>
  <button class="btn-block btn-danger" style="margin-top:10px" data-act="live-cancel">${a.edit ? 'Cancelar edición' : 'Descartar'}</button>`;
}

/* --- Progreso --- */
V.progreso = () => {
  const seg = [['fuerza', 'Fuerza'], ['cuerpo', 'Cuerpo'], ['constancia', 'Constancia']]
    .map(([k, n]) => `<button class="${ui.progTab === k ? 'on' : ''}" data-act="ptab" data-t="${k}">${n}</button>`).join('');
  const jd = ui.justDone && state.sessions.find(x => x.id === ui.justDone);
  return `${ph('Cómo venís,', 'Tus números')}<p class="sub">Se actualiza solo con cada registro.</p>${jd ? `${victoryCard(jd)}` : ''}<div class="seg" style="margin-bottom:14px">${seg}</div>${V['prog_' + ui.progTab]()}`;
};
// Tarjeta de victoria al terminar un entrenamiento: resumen grande y botón para compartir.
function victoryCard(s) {
  const sets = s.entries.reduce((a, e) => a + e.sets.length, 0), vol = s.entries.reduce((a, e) => a + e.sets.reduce((b, x) => b + (x.w || 0) * (x.r || 0), 0), 0), g = sessionGlory().get(s.id);
  return `<section class="victory share-cta"><img class="victory-img" src="img/joven.webp" alt="" width="720" height="960">
    <button class="btn-ghost icon-btn victory-x" data-act="share-dismiss" aria-label="Cerrar aviso">✕</button>
    <div class="victory-in"><span class="pill">Entrenamiento terminado</span><h2 class="hoy-t">Victoria</h2><p>${esc(s.name)}${g ? ` · <b class="gl">${fmtG(g.total)} de gloria</b>` : ''}</p>
    <div class="victory-n"><div><b>${sets}</b><span>series</span></div><div><b>${fmtN(Math.round(vol))}</b><span>kg movidos</span></div><div><b>${g ? g.pr : (s.prs?.length || 0)}</b><span>récords</span></div></div>
    <button class="btn-primary" data-act="share-open" data-id="${s.id}">Compartir</button></div></section>`;
}
V.prog_fuerza = () => {
  const withHist = allEx().filter(e => exHistory(e.id).length);
  if (!withHist.length) return `<div class="card empty"><b>Todavía no hay datos de fuerza</b>Completá series en un entrenamiento y acá vas a ver cómo evoluciona cada ejercicio.<br><a class="btn btn-gold" style="text-decoration:none;display:inline-block" href="#/entrenar">Ir a Entrenar</a></div>`;
  if (!ui.exId || !withHist.some(e => e.id === ui.exId)) ui.exId = withHist[0].id;
  const h = exHistory(ui.exId);
  const best = Math.max(...h.map(x => x.best));
  const bestRepsAtMax = Math.max(...h.filter(x => x.best === best).map(x => x.bestReps)); // repeticiones con el peso máximo
  const first = h[0].best;
  return `
  <select data-in="progex" aria-label="Ejercicio">${withHist.map(e => `<option value="${e.id}" ${e.id === ui.exId ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</select>
  <div class="card statgrid g2" style="margin-top:12px">
    <div class="stat"><b>${fmtN(best)}</b><span>Peso máximo (kg)</span></div>
    <div class="stat"><b>${bestRepsAtMax}</b><span>Reps con ese peso</span></div>
    <div class="stat"><b>${h.length}</b><span>Sesiones</span></div>
    <div class="stat"><b class="${best >= first ? 'ok-t' : ''}">${best - first >= 0 ? '+' : ''}${fmtN(best - first)}</b><span>Desde el inicio</span></div>
  </div>
  <div class="card"><h3>Peso máximo por sesión</h3><p class="chart-note">En kilos. Tocá el gráfico para ver con cuántas repeticiones lo hiciste.</p><div class="chart-box"><canvas id="ch1"></canvas></div></div>
  <div class="card"><h3>Repeticiones con ese peso</h3><p class="chart-note">Cuántas repeticiones hiciste con el peso máximo de cada sesión.</p><div class="chart-box sm"><canvas id="ch2"></canvas></div></div>
  <div class="card"><h3>Registro</h3>${h.slice().reverse().slice(0, 10).map(x => `<div class="list-item"><div class="grow"><b>${fmtD(x.date)}</b>
    <div class="muted small">${x.sets.map(s => `${s.r} × ${fmtN(s.w)} kg`).join(' · ')}</div></div><span class="tag gold">${x.bestReps} × ${fmtN(x.best)} kg</span></div>`).join('')}</div>`;
};
V.prog_cuerpo = () => {
  const chips = Object.entries(MEASURES).map(([k, m]) => `<button class="chip ${ui.bodyType === k ? 'on' : ''}" data-act="btype" data-t="${k}">${m.name}</button>`).join('');
  const m = MEASURES[ui.bodyType];
  const list = state.body.filter(b => b.type === ui.bodyType).sort((a, b) => a.date.localeCompare(b.date));
  return `
  <div class="chips" style="margin-bottom:12px">${chips}</div>
  <div class="card gold">
    <div class="grid2"><div><label style="margin-top:0">Fecha</label><input type="date" id="bd" value="${today()}"></div>
    <div><label style="margin-top:0">${m.name} (${m.unit})</label><input type="text" inputmode="decimal" autocomplete="off" id="bv" placeholder="${list.length ? fmtN(list[list.length - 1].value) : ''}"></div></div>
    <button class="btn-primary btn-block" style="margin-top:12px" data-act="body-add">Registrar medida</button>
  </div>
  ${list.length ? `<div class="card"><h3>${m.name} (${m.unit})</h3><div class="chart-box"><canvas id="ch1"></canvas></div></div>
  <div class="card">${list.slice().reverse().slice(0, 12).map(b => `<div class="list-item"><div class="grow"><b>${fmtN(b.value)} ${m.unit}</b><div class="muted small">${fmtD(b.date)}</div></div>
    <button class="btn-sm icon-btn btn-danger" data-act="body-del" data-id="${b.id}">✕</button></div>`).join('')}</div>`
    : `<div class="card empty"><b>Sin registros de ${m.name.toLowerCase()}</b>Cargá la primera medida arriba para empezar el gráfico.</div>`}`;
};
V.prog_constancia = () => {
  const t = today(), ws = weekStart(t);
  const streak = streakWeeks();
  const total = state.sessions.length;
  const vol = state.sessions.reduce((a, s) => a + s.entries.reduce((b, e) => b + e.sets.filter(x => x.done || true).reduce((c, x) => c + (x.w || 0) * (x.r || 0), 0), 0), 0);
  return `<div class="card statgrid g3"><div class="stat"><b>${total}</b><span>Sesiones</span></div>
  <div class="stat"><b>${streak}</b><span>Semanas seguidas</span></div>
  <div class="stat"><b>${vol >= 1000 ? fmtN(vol / 1000) + 't' : Math.round(vol)}</b><span>Volumen total${vol >= 1000 ? '' : ' kg'}</span></div></div>
  <div class="card"><h3>Actividades por semana</h3><p class="chart-note">Últimas 12 semanas, por tipo de actividad.</p><div class="chart-box"><canvas id="ch1"></canvas></div></div>
  <div class="card"><h3>Kilos levantados por semana</h3><p class="chart-note">Suma de peso × repeticiones de todas tus series.</p><div class="chart-box sm"><canvas id="ch2"></canvas></div></div>`;
};
function afterProgreso() {
  if (ui.progTab === 'fuerza' && ui.exId) {
    const h = exHistory(ui.exId).slice(-20); if (!h.length) return;
    const labels = h.map(x => fmtD(x.date));
    drawChart('ch1', { type: 'line', data: { labels, datasets: [lineDs('Peso máximo', h.map(x => x.best))] },
      options: chartBase({ scales: { y: { beginAtZero: false, grace: '10%', ticks: { callback: v => fmtN(v) + ' kg' } } },
        plugins: { tooltip: { callbacks: { label: c => `${fmtN(h[c.dataIndex].best)} kg × ${h[c.dataIndex].bestReps} reps` } } } }) });
    drawChart('ch2', { type: 'bar', data: { labels, datasets: [barDs('Repeticiones', h.map(x => x.bestReps))] },
      options: chartBase({ scales: { y: { ticks: { precision: 0 } } },
        plugins: { tooltip: { callbacks: { label: c => `${c.parsed.y} reps con ${fmtN(h[c.dataIndex].best)} kg` } } } }) });
  } else if (ui.progTab === 'cuerpo') {
    const m = MEASURES[ui.bodyType], list = state.body.filter(b => b.type === ui.bodyType).sort((a, b) => a.date.localeCompare(b.date)).slice(-30);
    if (list.length) drawChart('ch1', { type: 'line', data: { labels: list.map(b => fmtD(b.date)), datasets: [lineDs(m.name, list.map(b => b.value))] },
      options: chartBase({ scales: { y: { beginAtZero: false, grace: '10%' } }, plugins: { tooltip: { callbacks: { label: c => `${fmtN(c.parsed.y)} ${m.unit}` } } } }) });
  } else if (ui.progTab === 'constancia') {
    const W = weeksBack(12), labels = W.map(w => w.label), inW = (arr, w) => arr.filter(x => x.date >= w.a && x.date <= w.b);
    const kinds = [['Gimnasio', state.sessions, C.gym], ['Correr', state.runs, C.run], ['Caminata', state.walks, C.walk], ['Fútbol', state.matches, C.foot]].filter(k => k[1].length);
    const opt = chartBase({ plugins: { legend: { display: kinds.length > 1 }, tooltip: { displayColors: true, filter: (i, _, all) => i.parsed.y > 0 || (all.every(x => !x.parsed.y) && i.datasetIndex === 0), callbacks: { title: weekTitle, label: c => c.parsed.y ? ` ${c.dataset.label}: ${c.parsed.y}` : 'Sin actividad' } } },
      scales: { x: { stacked: true }, y: { stacked: true, ticks: { precision: 0 } } } });
    drawChart('ch1', { type: 'bar', data: { labels, datasets: kinds.map(([n, arr, c]) => barDs(n, W.map(w => inW(arr, w).length), c, 'a')) }, options: opt });
    const vol = W.map(w => Math.round(inW(state.sessions, w).reduce((a, x) => a + x.entries.reduce((b, en) => b + en.sets.reduce((q, y) => q + (y.w || 0) * (y.r || 0), 0), 0), 0)));
    drawChart('ch2', { type: 'bar', data: { labels, datasets: [barDs('Kilos', vol)] },
      options: chartBase({ scales: { y: { ticks: { callback: v => v >= 1000 ? fmtN(v / 1000) + ' t' : v } } }, plugins: { tooltip: { callbacks: { title: weekTitle, label: c => fmtN(c.parsed.y) + ' kg' } } } }) });
  }
}

/* --- Metas --- */
V.metas = () => {
  const items = state.goals.map(g => ({ g, p: goalProgress(g) }));
  const order = { atrasada: 0, ritmo: 1, vencida: 2, cumplida: 3 };
  items.sort((a, b) => order[a.p.status] - order[b.p.status] || a.g.deadline.localeCompare(b.g.deadline));
  return `${ph('Tus objetivos', 'Campañas')}<p class="sub">Objetivos con meta y fecha límite. El progreso se calcula solo con tus entrenos.</p>
  <button class="btn-primary btn-block" data-act="goal-new" style="margin-bottom:14px">+ Nueva campaña</button>
  ${items.length ? items.map(({ g, p }) => goalCard(g, p)).join('') : `<div class="card empty"><b>No hay campañas</b>Un guerrero sin objetivo es un turista. Fijá una meta con fecha límite y el progreso se calcula solo.</div>`}`;
};
function goalForm(type = 'strength') {
  const tabs = [['strength', 'Fuerza'], ['body', 'Cuerpo'], ['run', 'Running'], ['habit', 'Constancia']]
    .map(([k, n]) => `<button class="${k === type ? 'on' : ''}" data-act="goal-type" data-t="${k}">${n}</button>`).join('');
  let f = '';
  if (type === 'strength') f = `<label>Ejercicio</label><select id="g_ex">${allEx().map(e => `<option value="${e.id}">${esc(e.name)}</option>`).join('')}</select>
    <label>Peso objetivo (kg)</label><input id="g_t" type="text" inputmode="decimal" autocomplete="off">`;
  else if (type === 'body') {
    const first = Object.keys(MEASURES)[0], l = latestBody(first);
    f = `<label>Medida</label><select id="g_m" data-in="gmeasure">${Object.entries(MEASURES).map(([k, m]) => `<option value="${k}">${m.name} (${m.unit})</option>`).join('')}</select>
    <div class="grid2"><div><label>Valor actual</label><input id="g_b" type="text" inputmode="decimal" autocomplete="off" value="${l ? dv(l.value) : ''}"></div>
    <div><label>Valor objetivo</label><input id="g_t" type="text" inputmode="decimal" autocomplete="off"></div></div>`;
  } else if (type === 'run') f = `<label>Tipo de meta</label><select id="g_mode" data-in="gmode"><option value="total">Acumular kilómetros</option><option value="longest">Correr una distancia en una salida</option><option value="time">Hacer una distancia en menos de X tiempo</option></select>
    <div id="g_runf"><label>Kilómetros</label><input id="g_t" type="text" inputmode="decimal" autocomplete="off"></div>`;
  else f = `<label>Entrenos por semana (gym o running)</label><input id="g_pw" type="number" inputmode="numeric" min="1" max="7" value="4">`;
  return `<h2 style="margin-top:0">Nueva campaña</h2><div class="seg">${tabs}</div>${f}
    <label>Fecha límite</label><input id="g_d" type="date" value="${addDays(today(), 90)}" min="${addDays(today(), 1)}">
    <label>Nombre (opcional)</label><input id="g_n" maxlength="60" placeholder="Ej: Conquistar los 100 kg">
    <div class="row" style="margin-top:16px"><button class="btn-ghost grow" data-act="modal-close">Cancelar</button><button class="btn-primary grow" data-act="goal-save" data-t="${type}">Guardar</button></div>`;
}

/* --- Correr --- */
const fmtMin = m => m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ' ' + m % 60 + ' min' : ''}` : `${m} min`;
V.correr = () => {
  const T = [['correr', 'Correr'], ['caminata', 'Caminata'], ['futbol', 'Fútbol']], cur = T.find(t => t[0] === ui.runTab) || T[0];
  const seg = T.map(([k, n]) => `<button class="${cur[0] === k ? 'on' : ''}" data-act="rtab" data-t="${k}">${n}</button>`).join('');
  return `${ph('Cardio', cur[1])}<div class="seg" style="margin:0 0 14px">${seg}</div>` + (cur[0] === 'futbol' ? futbolView() : cur[0] === 'caminata' ? walkView() : runView());
};
const walk2 = w => `<div class="run3 two"><div><b>${fmtN(w.km, 2)}</b><span>Kilómetros</span></div><div><b>${fmtTime(w.pace)}</b><span>Ritmo por km</span></div></div>`;
function walkView() {
  const ws = state.walks.slice().sort((a, b) => b.date.localeCompare(a.date));
  const since = addDays(today(), -30), m = ws.filter(w => w.date >= since);
  const km = m.reduce((a, w) => a + w.km, 0), pace = km ? m.reduce((a, w) => a + w.pace * w.km, 0) / km : 0;
  return `<p class="sub">Distancia y ritmo promedio de cada caminata.</p>
  <button class="btn-primary btn-block" data-act="walk-new" style="margin-bottom:12px">+ Registrar caminata</button>
  <div class="card statgrid g3"><div class="stat"><b>${fmtN(km)}</b><span>Km (30 días)</span></div><div class="stat"><b>${m.length}</b><span>Caminatas</span></div><div class="stat"><b>${pace ? fmtTime(pace) : '–'}</b><span>Ritmo medio</span></div></div>
  ${ws.length ? `<div class="card"><h3>Kilómetros caminados por semana</h3><p class="chart-note">Últimas 12 semanas.</p><div class="chart-box sm"><canvas id="chw"></canvas></div></div>
  <div class="card">${ws.slice(0, 50).map(w => `<div class="list-item" style="align-items:flex-start"><div class="grow"><div class="muted small" style="margin-bottom:6px">${fmtD(w.date)} · ${gTag(walkGlory(w))}</div>${walk2(w)}</div>
    <button class="btn-sm icon-btn btn-danger" data-act="walk-del" data-id="${w.id}" aria-label="Eliminar caminata">✕</button></div>`).join('')}</div>` : `<div class="card empty"><b>Sin caminatas registradas</b>Tocá “Registrar caminata” para cargar la primera.</div>`}`;
}
function futbolView() {
  const ms = state.matches.slice().sort((a, b) => b.date.localeCompare(a.date) || 0);
  const goals = ms.reduce((a, m) => a + m.goals, 0), mins = ms.reduce((a, m) => a + m.min, 0);
  return `<p class="sub">Goles y minutos jugados en cada partido.</p>
  <button class="btn-primary btn-block" data-act="match-new" style="margin-bottom:12px">+ Registrar partido</button>
  <div class="card statgrid g3"><div class="stat"><b>${ms.length}</b><span>Partidos</span></div><div class="stat"><b>${goals}</b><span>Goles</span></div><div class="stat"><b>${mins}</b><span>Minutos</span></div></div>
  ${ms.length ? `<div class="card"><h3>Goles por partido</h3><p class="chart-note">Tus últimos 15 partidos.</p><div class="chart-box sm"><canvas id="chf"></canvas></div><p class="hint" style="margin-bottom:0">Promedio: ${fmtN(goals / ms.length)} por partido · ${fmtN(goals / mins * 90)} cada 90 min</p></div>
  <div class="card">${ms.slice(0, 50).map(m => `<div class="list-item"><div class="grow"><b>${m.goals} ${m.goals === 1 ? 'gol' : 'goles'}</b><div class="muted small">${fmtD(m.date)} · ${fmtMin(m.min)} jugados · ${gTag(matchGlory(m))}</div></div>
    <button class="btn-sm icon-btn btn-danger" data-act="match-del" data-id="${m.id}" aria-label="Eliminar partido">✕</button></div>`).join('')}</div>` : `<div class="card empty"><b>Sin partidos registrados</b>Tocá “Registrar partido” para cargar el primero.</div>`}`;
}
function runView() {
  const runs = state.runs.slice().sort((a, b) => b.date.localeCompare(a.date));
  const since = addDays(today(), -30), m = runs.filter(r => r.date >= since);
  const km = m.reduce((a, r) => a + r.km, 0), paceW = km ? m.reduce((a, r) => a + runPace(r) * r.km, 0) / km : 0;
  return `<p class="sub">Kilómetros, duración y ritmo de cada salida.</p>
  <button class="btn-primary btn-block" data-act="run-new" style="margin-bottom:12px">+ Registrar carrera</button>
  <div class="card statgrid g3"><div class="stat"><b>${fmtN(km)}</b><span>Km (30 días)</span></div><div class="stat"><b>${m.length}</b><span>Salidas</span></div><div class="stat"><b>${paceW ? fmtTime(paceW) : '–'}</b><span>Ritmo medio</span></div></div>
  ${runs.length ? `<div class="card"><h3>Kilómetros por semana</h3><p class="chart-note">Últimas 12 semanas.</p><div class="chart-box sm"><canvas id="ch1"></canvas></div></div>
  <div class="card"><h3>Ritmo por salida</h3><p class="chart-note">Minutos por kilómetro. Más arriba es más rápido.</p><div class="chart-box sm"><canvas id="ch2"></canvas></div></div>` : ''}
  ${runs.length ? `<div class="card">${runs.slice(0, 30).map(r => `<div class="list-item" style="align-items:flex-start"><div class="grow"><div class="muted small" style="margin-bottom:6px">${fmtD(r.date)} · ${gTag(runGlory(r))}</div>${run3(r)}</div>
    <button class="btn-sm icon-btn btn-danger" data-act="run-del" data-id="${r.id}">✕</button></div>`).join('')}</div>` : `<div class="card empty"><b>Sin carreras registradas</b>Tocá “Registrar carrera” para cargar la primera.</div>`}`;
}
function afterCorrer() {
  const W = weeksBack(12), labels = W.map(w => w.label);
  const kmWeek = (arr, color, id, what) => drawChart(id, { type: 'bar', data: { labels, datasets: [barDs('Km', W.map(w => Math.round(arr.filter(x => x.date >= w.a && x.date <= w.b).reduce((q, x) => q + x.km, 0) * 10) / 10), color)] },
    options: chartBase({ plugins: { tooltip: { callbacks: { title: weekTitle, label: c => c.parsed.y ? `${fmtN(c.parsed.y)} km ${what}` : `Sin ${what === 'caminados' ? 'caminatas' : 'salidas'}` } } } }) });
  if (ui.runTab === 'caminata') { if (state.walks.length) kmWeek(state.walks, C.walk, 'chw', 'caminados'); return; }
  if (ui.runTab === 'futbol') {
    const ms = state.matches.slice().sort((a, b) => a.date.localeCompare(b.date)).slice(-15); if (!ms.length) return;
    drawChart('chf', { type: 'bar', data: { labels: ms.map(m => fmtD(m.date)), datasets: [barDs('Goles', ms.map(m => m.goals), C.foot)] },
      options: chartBase({ scales: { y: { ticks: { precision: 0 } } }, plugins: { tooltip: { callbacks: { label: c => `${c.parsed.y} ${c.parsed.y === 1 ? 'gol' : 'goles'} en ${fmtMin(ms[c.dataIndex].min)}` } } } }) });
    return;
  }
  if (!state.runs.length) return;
  kmWeek(state.runs, C.run, 'ch1', 'corridos');
  const last = state.runs.slice().sort((a, b) => a.date.localeCompare(b.date)).filter(r => runPace(r) > 0).slice(-15);
  drawChart('ch2', { type: 'line', data: { labels: last.map(r => fmtD(r.date)), datasets: [lineDs('Ritmo', last.map(r => Math.round(runPace(r) * 100) / 100), C.run)] },
    options: chartBase({ scales: { y: { reverse: true, beginAtZero: false, grace: '8%', ticks: { callback: v => fmtTime(v) } } },
      plugins: { tooltip: { callbacks: { label: c => `${fmtTime(c.parsed.y)} min/km · ${fmtN(last[c.dataIndex].km, 2)} km` } } } }) });
}

/* --- Ajustes --- */
V.ajustes = () => `
  ${ph('Tu cuenta', 'Ajustes')}<p class="sub">Cuenta, sincronización y respaldo.</p>
  <div class="card"><h3>Cuenta</h3>
    ${sb ? (user ? `<p class="muted small">Sesión: ${esc(user.email)}</p><p class="small" id="syncBadge">${syncText()}</p>
      <div class="row wrap"><button data-act="sync-now">Sincronizar ahora</button><button class="btn-danger" data-act="logout">Cerrar sesión</button></div>`
      : `<p class="muted small">Estás usando la app sin cuenta: tus datos viven solo en este dispositivo.</p><button class="btn-primary" data-act="goto-auth">Iniciar sesión / crear cuenta</button>`)
      : `<p class="muted small" id="syncBadge">${syncText()}. Tus datos se guardan solo en este dispositivo. Descargá un respaldo de vez en cuando para no perderlos.</p>`}
  </div>
  ${sb && user ? `<div class="card"><h3>Arena</h3><p class="muted small">Tu nombre y un resumen (gloria, sesiones, km, récords, cargas máximas, tus últimos 3 entrenamientos de gimnasio, carreras, caminatas y partidos, con la gloria de cada uno, y el entrenamiento que estés haciendo en ese momento) quedan visibles para otros gladiadores. Tu peso corporal, medidas, rutina y notas nunca se comparten.</p>
    <label>Nombre de gladiador</label><input data-in="pname" maxlength="24" value="${esc(profileName())}">
    <label class="switch"><input type="checkbox" data-in="pshare" ${state.profile?.share !== false ? 'checked' : ''}> Compartir mi progreso con otros</label></div>` : ''}
  ${sb && user ? `<div class="card"><h3>Avisos</h3><p class="muted small">Recibí una notificación cuando alguien de tu grupo (o de la Arena abierta) empieza a entrenar en el gimnasio. Tocarla abre la Arena para seguirlo en vivo.</p>
    <label class="switch"><input type="checkbox" data-in="ppush" ${pushOn() ? 'checked' : ''} ${pushSupported() && !(isIOS() && !isStandalone()) && Notification.permission !== 'denied' ? '' : 'disabled'}> Avisarme cuando un rival empiece a entrenar</label>
    <p class="hint" style="margin:8px 0 0">${pushHint()}</p>
    ${pushOn() ? '<button class="btn-sm" style="margin-top:10px" data-act="push-test">Probar aviso</button>' : ''}</div>` : ''}
  <div class="card"><h3>Descanso entre series</h3><label for="restsec">Segundos</label><input id="restsec" type="number" inputmode="numeric" min="10" max="600" step="5" data-in="rest" value="${state.settings.rest}"></div>
  <div class="card"><h3>Respaldo</h3><p class="muted small">Descargá todos tus datos o restaurá un respaldo. ${state.settings.lastBackup ? 'Último respaldo: ' + new Date(state.settings.lastBackup).toLocaleDateString('es-AR') + '.' : 'Todavía no descargaste ninguno.'}</p>
    <div class="row wrap"><button data-act="export">Descargar respaldo</button><button data-act="import">Restaurar respaldo</button></div>
    <input type="file" id="impfile" accept="application/json" class="hidden"></div>
  <div class="card red"><h3 class="red-t">Zona de peligro</h3><p class="muted small">Borra todos los datos de este dispositivo${user ? ' y de tu cuenta' : ''}. No se puede deshacer.</p>
    <button class="btn-danger" data-act="wipe">Borrar todo</button></div>
  <p class="muted small center" style="margin-top:20px"><a class="gold-t" href="#/legal">Privacidad y términos</a></p>
  <p class="muted small center">Imperium Gladiador · v1</p>`;

/* --- Privacidad y términos --- */
/* --- Guía de ejercicio: músculos, cómo se hace y animación de la técnica --- */
function exGuide(id) {
  const ex = exById(id), name = ex ? ex.name : exName(id), group = ex?.group || 'Funcional', inf = window.Ejer?.info(name);
  const chips = `<span class="tag gold">${esc(window.Ejer?.GROUP_NOTE?.[group] || group)}</span>`;
  const body = inf ? `<div class="ej-anim" id="ejanim" role="group" aria-label="Animación de la técnica"></div>
    <div class="ej-ctl"><button class="btn-sm" data-act="ej-play" id="ejplay">Pausar</button><button class="btn-sm btn-ghost" data-act="ej-pose" data-i="0">Posición inicial</button><button class="btn-sm btn-ghost" data-act="ej-pose" data-i="1">Posición final</button></div>
    <div class="ej-mus"><div><span>Músculo principal</span><b>${esc(inf.m)}</b></div>${inf.a ? `<div><span>También trabajan</span><b>${esc(inf.a)}</b></div>` : ''}</div>
    <h3 class="ej-h">Cómo se hace</h3><ol class="ej-steps">${inf.p.map(t => `<li>${esc(t)}</li>`).join('')}</ol>
    ${inf.c?.length ? `<h3 class="ej-h">Para cuidar</h3><ul class="ej-tips">${inf.c.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}`
    : `<p class="sub">Este es un ejercicio tuyo, así que todavía no tiene guía. Los ejercicios de la lista incluyen una animación de la técnica y los músculos que trabajan.</p>`;
  openModal(`<div class="row between"><h2 style="margin:0">${esc(name)}</h2><button class="btn-ghost icon-btn" data-act="modal-close" aria-label="Cerrar">✕</button></div><div class="ej-tags">${chips}</div>${body}
    <button class="btn-primary btn-block" style="margin-top:16px" data-act="modal-close">Entendido</button>`, 'ej');
  if (inf) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    ui.ej = Ejer.mount($('#ejanim'), inf.an, { paused: reduce });
    if (reduce) { ui.ej?.show(0); const b = $('#ejplay'); if (b) b.textContent = 'Reproducir'; }
    // versión 3D: se carga aparte; si no se puede, queda la figura 2D
    if (ui.ej && window.Ejer3) window.Ejer3.attach($('#ejanim'), ui.ej, inf.an).catch(() => {});
  }
}
/* --- Comida: registro del día y meta diaria --- */
const kgNow = () => latestBody('peso')?.value ?? null;
function foodGoal() {
  const n = state.nutri, kg = kgNow(); if (!n || kg == null) return null;
  const base = Food.target(n, kg); if (!base) return null;
  const ad = Food.adapt(state.food, state.body.filter(b => b.type === 'peso'), base.tdee, today());
  return ad.adjusted ? { ...Food.fromTdee(n, kg, ad.tdee, base.bmr), ad } : { ...base, ad };
}
const dayFood = d => state.food.filter(e => e.date === d).sort((a, b) => a.t - b.t);
const sumF = arr => arr.reduce((a, e) => ({ kcal: a.kcal + e.kcal, p: a.p + e.p, c: a.c + e.c, f: a.f + e.f }), { kcal: 0, p: 0, c: 0, f: 0 });
const kc = n => Math.round(n).toLocaleString('es-AR');
function kcalRing(eaten, goal) {
  const pct = goal ? clamp(eaten / goal, 0, 1) : 0, over = goal && eaten > goal;
  return `<div class="kring ${over ? 'over' : ''}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><circle class="p" cx="60" cy="60" r="52" pathLength="100" style="stroke-dashoffset:${100 - pct * 100}"/></svg>
    <div class="kring-in">${goal ? `<b>${kc(Math.abs(goal - eaten))}</b><span>${over ? 'kcal de más' : 'kcal te quedan'}</span>` : `<b>${kc(eaten)}</b><span>kcal</span>`}</div></div>`;
}
const macroBar = (lab, v, goal, cls) => `<div class="mac ${cls}"><div class="row between"><span>${lab}</span><span><b>${fmtN(v, 0)}</b>${goal ? ` / ${goal} g` : ' g'}</span></div><div class="bar"><i style="width:${goal ? Math.round(clamp(v / goal) * 100) : 0}%"></i></div></div>`;
function homeFoodCard() {
  const tot = sumF(dayFood(today())), g = foodGoal();
  return `<a class="card food-home" href="#/comida"><div class="row between"><h3>Comida de hoy</h3><span class="tag gold">${g ? kc(tot.kcal) + ' / ' + kc(g.kcal) + ' kcal' : tot.kcal ? kc(tot.kcal) + ' kcal' : 'Empezar'}</span></div>
    ${g ? `<div class="bar" style="margin-top:12px"><i style="width:${Math.round(clamp(tot.kcal / g.kcal) * 100)}%"></i></div><div class="muted small" style="margin-top:8px">${tot.kcal > g.kcal ? `Te pasaste ${kc(tot.kcal - g.kcal)} kcal` : `Te quedan ${kc(g.kcal - tot.kcal)} kcal · proteína ${fmtN(tot.p, 0)} de ${g.p} g`}</div>`
      : '<div class="muted small" style="margin-top:6px">Cargá lo que comés y calculá tu meta diaria de calorías.</div>'}</a>`;
}
V.comida = () => {
  const d = ui.foodDate || today(), list = dayFood(d), tot = sumF(list), g = foodGoal();
  const lbl = d === today() ? 'Hoy' : d === addDays(today(), -1) ? 'Ayer' : fmtD(d);
  const week = [...Array(7)].map((_, k) => sumF(dayFood(addDays(today(), -k - 1))).kcal).filter(k => k >= 500);
  const avg = week.length ? week.reduce((a, b) => a + b, 0) / week.length : null;
  const setup = !g ? `<div class="card gold"><h3>Calculá tu meta diaria</h3><p class="muted small" style="margin:6px 0 12px">Con tu sexo, edad, altura, peso, actividad y objetivo calculamos cuántas calorías y cuánta proteína te conviene comer por día.</p><button class="btn-primary btn-block" data-act="nutri-open">Calcular mi meta</button></div>` : '';
  return `${ph('Lo que comés,', 'Comida', g ? '<button class="btn-sm" data-act="nutri-open">Tu meta</button>' : '')}
  <div class="daynav"><button class="icon-btn" data-act="food-day" data-n="-1" aria-label="Día anterior">‹</button><b>${lbl}</b><button class="icon-btn" data-act="food-day" data-n="1" aria-label="Día siguiente" ${d >= today() ? 'disabled' : ''}>›</button></div>
  ${setup}
  <div class="card food-sum">${kcalRing(tot.kcal, g?.kcal)}
    <div class="grow"><div class="food-tot"><b>${kc(tot.kcal)}</b> ${g ? `de ${kc(g.kcal)} kcal` : 'kcal comidas'}</div>
    ${macroBar('Proteína', tot.p, g?.p, 'm-p')}${macroBar('Carbohidratos', tot.c, g?.c, 'm-c')}${macroBar('Grasas', tot.f, g?.f, 'm-f')}</div></div>
  <div class="food-acts"><button class="${g ? 'btn-primary ' : ''}btn-block" data-act="food-search">Buscar alimento</button>
    <button class="btn-block" data-act="food-manual">Cargar a mano</button></div>
  <h2>${lbl === 'Hoy' ? 'Lo de hoy' : lbl}</h2>
  ${list.length ? `<div class="card">${list.map(e => `<div class="list-item food-it"><div class="grow"><b>${esc(e.name)}</b><div class="muted small">${e.g ? e.g + ' g · ' : ''}P ${fmtN(e.p, 0)} · C ${fmtN(e.c, 0)} · G ${fmtN(e.f, 0)}</div></div>
    <span class="food-k">${kc(e.kcal)}<small>kcal</small></span><button class="btn-sm icon-btn btn-danger" data-act="food-del" data-id="${e.id}" aria-label="Borrar ${esc(e.name)}">✕</button></div>`).join('')}</div>`
    : `<div class="card empty"><b>Nada cargado ${lbl === 'Hoy' ? 'hoy' : 'ese día'}</b>Buscá un alimento o cargalo a mano.</div>`}
  ${g ? `<h2>Tu semana</h2><div class="card statgrid g2">
    <div class="stat"><b>${avg ? kc(avg) : '–'}</b><span>Promedio diario (7 días)</span></div>
    <div class="stat"><b>${kc(g.tdee)}</b><span>Gasto diario estimado</span></div></div>
    <p class="muted small food-note">${g.ad.adjusted ? `Meta ajustada con tus datos de las últimas semanas: comiste en promedio y tu peso cambió ${fmtN(g.ad.slopeWeek, 2)} kg por semana, así que tu gasto real ronda las ${kc(g.ad.obs)} kcal.` : `La meta sale de una fórmula (Mifflin-St Jeor). Cuando tengas 14 días cargados y 3 pesajes en 10 días o más, se ajusta sola con tus datos reales (llevás ${pl(g.ad.days, 'día', 'días')} y ${pl(g.ad.weighs, 'pesaje', 'pesajes')}).`}</p>` : ''}`;
};
function nutriSheet() {
  const n = state.nutri || {}, kg = kgNow();
  const ch = (k, opts, cur) => `<div class="chips wrap">${Object.entries(opts).map(([v, t]) => `<button class="chip ${cur === v ? 'on' : ''}" data-act="nutri-pick" data-k="${k}" data-v="${v}">${t}</button>`).join('')}</div>`;
  ui.nd = ui.nd || { sex: n.sex || '', act: n.act || '', goal: n.goal || (state.profile.goal === 'peso' ? 'bajar' : state.profile.goal === 'musculo' ? 'ganar' : '') };
  return `${ph('Calculá', 'Tu meta')}<p class="sub">Calculamos tu gasto con la fórmula de Mifflin-St Jeor y le sumamos o restamos según tu objetivo.</p>
  <label>Sexo</label>${ch('sex', { m: 'Hombre', f: 'Mujer' }, ui.nd.sex)}
  <div class="grid3"><div><label for="n_age">Edad</label><input id="n_age" type="number" inputmode="numeric" min="14" max="99" value="${n.age ?? ''}"></div>
  <div><label for="n_cm">Altura (cm)</label><input id="n_cm" type="number" inputmode="numeric" min="120" max="230" value="${n.cm ?? ''}"></div>
  <div><label for="n_kg">Peso (kg)</label><input id="n_kg" type="text" inputmode="decimal" autocomplete="off" value="${kg != null ? dv(kg) : ''}"></div></div>
  <label>¿Cuánto te movés en el día?</label>${ch('act', { baja: 'Poco', media: 'Medio', alta: 'Mucho' }, ui.nd.act)}<p class="hint">${ui.nd.act ? Food.ACT_TXT[ui.nd.act] : 'Contá tu trabajo y tus entrenos.'}</p>
  <label>Objetivo</label>${ch('goal', Food.GOAL_TXT, ui.nd.goal)}<p class="hint">${{ bajar: 'Bajás 0,5 % de tu peso por semana, sin perder músculo.', mantener: 'Comés lo que gastás.', ganar: 'Subís 0,25 % de tu peso por semana: crecer sin sumar mucha grasa.' }[ui.nd.goal] || ''}</p>
  <div class="err" id="n_err" role="status"></div>
  <button class="btn-primary btn-block" data-act="nutri-save">Guardar meta</button>
  <p class="muted small" style="margin-top:12px">Es una estimación, no una indicación médica. Si tenés una condición de salud, consultá a un profesional.</p>`;
}
const foodDate = () => ui.foodDate || today();
function addFood(e) { state.food.push({ id: uid(), date: foodDate(), t: Date.now(), ...e }); save(); }
function renderFoodList() {
  const box = document.getElementById('foodlist'); if (!box) return;
  const q = (ui.foodQ || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const hits = Food.FOODS.map((f, i) => ({ f, i })).filter(({ f }) => (!ui.foodCat || f.cat === ui.foodCat) && f.name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(q)).slice(0, 60);
  document.querySelectorAll('[data-act=food-cat]').forEach(b => b.classList.toggle('on', (b.dataset.c || '') === (ui.foodCat || '')));
  box.innerHTML = hits.length ? hits.map(({ f, i }) => `<button class="list-item food-opt" data-act="food-pick" data-i="${i}"><span class="grow">${esc(f.name)}</span><span class="muted small">${f.kcal} kcal / 100 g</span></button>`).join('')
    : '<p class="muted small center">No está en la lista. Cargalo a mano.</p>';
}
function paintPick() {
  const f = Food.FOODS[ui.fpick], g = num(val('pk_g')) || 0, el = document.getElementById('pk_k');
  if (f && el) el.textContent = `${kc(f.kcal * g / 100)} kcal · P ${fmtN(f.p * g / 100, 0)} g · C ${fmtN(f.c * g / 100, 0)} g · G ${fmtN(f.f * g / 100, 0)} g`;
}

V.legal = () => {
  const who = SAN.str(CFG.LEGAL_NAME || '', 80) || 'el responsable de esta instalación de Imperium Gladiador';
  const mail = /^[^\s@<>"]{1,64}@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(CFG.CONTACT_EMAIL || '') ? CFG.CONTACT_EMAIL : '';
  const contact = mail ? `<a class="gold-t" href="mailto:${esc(mail)}">${esc(mail)}</a>` : 'el contacto que te dio quien te invitó a usar la app';
  const back = needAuth() ? '#/auth' : '#/ajustes';
  return `<article class="legal"><a class="legal-back" href="${back}">‹ Volver</a><h1>Privacidad y términos</h1><p class="sub">Última actualización: noviembre de 2026. Responsable: ${esc(who)}.</p>
  <h2>Qué datos guardamos</h2>
  <ul><li><b>Cuenta:</b> tu email y tu contraseña (la contraseña se guarda cifrada por el proveedor de autenticación; nadie puede leerla).</li>
  <li><b>Entrenamiento:</b> rutinas, series, carreras, caminatas, partidos, campañas y, si las cargás, tu peso corporal y medidas.</li>
  <li><b>Comida:</b> lo que cargás que comiste (nombre, gramos, calorías y macros) y los datos de tu meta (sexo, edad, altura, actividad y objetivo).</li>
  <li><b>Perfil de la Arena:</b> tu nombre de gladiador, tu objetivo y el código de grupo si entrás a uno.</li></ul>
  <p>No usamos cookies de seguimiento, publicidad ni herramientas de analítica. La app no pide tu ubicación ni tus contactos.</p>
  <h2>Dónde se guardan</h2>
  <p>Primero en tu dispositivo. Si usás una cuenta, también en una base de datos de Supabase, donde cada fila está protegida para que solo vos puedas leerla y modificarla. Si usás la app sin cuenta, los datos no salen de tu dispositivo.</p>
  <h2>Qué ven otras personas</h2>
  <p>Si tenés activado “Compartir mi progreso”, quienes estén en tu mismo grupo (o en la Arena abierta, si no estás en un grupo) ven un resumen: tu nombre, rango y gloria, sesiones y kilómetros de los últimos 30 días, récords, constancia, campañas cumplidas, tu carga máxima por ejercicio, tus últimos 3 entrenamientos de gimnasio (nombre, fecha, series, gloria y nombres de los ejercicios) y tus últimas 3 carreras, caminatas y partidos, con la gloria de cada uno. Mientras entrenás en el gimnasio, también ven en vivo el entrenamiento en curso: su nombre, cuánto tiempo lleva, los ejercicios, las series hechas y la mejor serie de cada uno. <b>Nunca</b> se comparten tu email, tu peso corporal, tus medidas ni tu rutina. Podés dejar de compartir en Ajustes cuando quieras.</p>
  <h2>Avisos</h2>
  <p>Si activás los avisos, guardamos en tu cuenta los datos técnicos que da tu navegador para enviarte notificaciones (no incluyen tu nombre ni tu ubicación). Cuando alguien que comparte su progreso con vos empieza a entrenar, un servicio de notificaciones del navegador (el de Google, Apple o Mozilla, según tu dispositivo) te entrega el aviso. Para eso, quien empieza manda su nombre de gladiador y el nombre de su entrenamiento. Podés desactivarlos en Ajustes cuando quieras, y se borran al eliminar tu cuenta.</p>
  <h2>Para qué los usamos</h2>
  <p>Solo para que la app funcione: mostrarte tu progreso, sincronizar tus dispositivos y armar la Arena. No vendemos ni cedemos tus datos a terceros.</p>
  <h2>Tus derechos</h2>
  <ul><li><b>Acceder y llevarte tus datos:</b> Ajustes → Respaldo → Descargar respaldo.</li>
  <li><b>Corregirlos:</b> desde la app podés editar o borrar cualquier registro.</li>
  <li><b>Borrarlos:</b> Ajustes → Zona de peligro → Borrar todo elimina tus registros del dispositivo y de tu cuenta. Para eliminar también la cuenta y tu perfil de la Arena, escribí a ${contact}.</li></ul>
  <p>En Argentina, la Agencia de Acceso a la Información Pública es el órgano de control de la Ley 25.326 de Protección de Datos Personales; podés presentar un reclamo ante ella.</p>
  <h2>Términos de uso</h2>
  <ul><li>Imperium Gladiador es una herramienta para registrar entrenamientos. <b>No es asesoramiento médico.</b> Las rutinas sugeridas son generales: consultá a un profesional antes de empezar o si tenés alguna lesión o condición de salud, y entrená bajo tu propia responsabilidad.</li>
  <li>Sos responsable de lo que publicás en tu nombre de gladiador. No uses nombres ofensivos ni que se hagan pasar por otra persona; podemos quitar perfiles que lo hagan.</li>
  <li>Cuidá tu contraseña y tu código de grupo: quien tenga el código puede entrar al grupo.</li>
  <li>Hacemos lo posible para que la app funcione y tus datos estén seguros, pero se ofrece “tal cual”. Te recomendamos descargar un respaldo cada tanto.</li>
  <li>Podemos actualizar estos términos; si el cambio es importante, te lo vamos a avisar en la app.</li></ul>
  </article>`;
};

/* --- Auth --- */
V.auth = () => {
  const up = ui.authMode === 'signup';
  return `<div class="auth"><div class="auth-hero"><img class="auth-img" src="img/guerrero.webp" alt="" width="900" height="1200">
  <div class="auth-brand"><img class="crest-img" src="icons/icon-192.png" alt="" width="40" height="40"><span>IMPERIUM</span></div>
  <h1 class="ob-big">${up ? 'Sumate a la<br><em>legión</em>' : 'Volvé al<br><em>coliseo</em>'}</h1><div class="ob-line"></div>
  <p class="auth-lead">Registrá cada serie, mirá cómo progresás y medite con un rival.</p></div>
  <div class="card auth-card"><div class="seg" role="tablist" style="margin-bottom:6px"><button type="button" role="tab" aria-selected="${!up}" class="${up ? '' : 'on'}" data-act="auth-mode" data-m="login">Entrar</button><button type="button" role="tab" aria-selected="${up}" class="${up ? 'on' : ''}" data-act="auth-mode" data-m="signup">Crear cuenta</button></div>
  <form id="authform" autocomplete="on">
    ${up ? '<label>Nombre de gladiador</label><input id="a_n" maxlength="24" autocomplete="nickname" placeholder="Cómo te verán en la Arena">' : ''}
    <label>Email</label><input id="a_e" type="email" autocomplete="email" required>
    <label>Contraseña</label><input id="a_p" type="password" autocomplete="${up ? 'new-password' : 'current-password'}" minlength="6" required>
    ${up ? '<p class="hint" style="margin:8px 0 0">Al menos 8 caracteres, con letras y números.</p>' : ''}
    <div class="err" id="a_err" role="status"></div>
    <button class="btn-primary btn-block" type="submit" data-act="${up ? 'signup' : 'login'}" style="margin-top:4px">${up ? 'Crear cuenta' : 'Entrar'}</button>
  </form></div>
  <button class="btn-ghost btn-block auth-local" data-act="local-mode">Usar sin cuenta, solo en este dispositivo</button>
  <p class="legal-note">${up ? 'Al crear tu cuenta aceptás los' : 'Al usar la app aceptás los'} <a href="#/legal">términos y la política de privacidad</a>.</p></div>`;
};


/* --- Arena: comparar progreso entre cuentas independientes --- */
function streakWeeks() {
  const ws = weekStart(today()), td = trainingDates(); let streak = 0;
  for (let w = 0; w < 200; w++) { const a = addDays(ws, -7 * w); const n = [...td].filter(d => d >= a && d <= addDays(a, 6)).length; if (n) streak++; else if (w > 0) break; }
  return streak;
}
const profileName = () => (state.profile?.name || user?.user_metadata?.name || (user?.email || 'Gladiador').split('@')[0]).slice(0, 24);
// En la Arena se muestran solo las últimas 3 de cada actividad.
const SHOWN = 3;
// Últimas carreras que se publican en la Arena (kilómetros, duración y ritmo).
function sharedRuns() {
  return state.runs.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, SHOWN)
    .map(r => ({ date: r.date, km: r.km, min: r.min, pace: Math.round(runPace(r) * 1000) / 1000 }));
}
// Últimos partidos que se publican en la Arena (goles y minutos jugados).
const sharedMatches = () => state.matches.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, SHOWN).map(m => ({ date: m.date, goals: m.goals, min: m.min }));
// Últimos entrenamientos de gimnasio que se publican: la gloria se calcula acá (depende de tus récords anteriores).
function sharedSess() {
  const sg = sessionGlory();
  return state.sessions.slice().sort((a, b) => b.date.localeCompare(a.date) || (b.start || 0) - (a.start || 0)).slice(0, SHOWN).map(s => {
    const g = sg.get(s.id); if (!g) return null;
    return { date: s.date, name: s.name, glory: Math.round(g.total * 10) / 10, sets: g.sets, dur: s.dur || 0, pr: g.pr, ex: s.entries.map(e => exName(e.exId)).slice(0, 12) };
  }).filter(Boolean);
}
// Entrenamiento en curso: se publica con cada serie para que los rivales lo sigan en vivo (no se publica al editar uno viejo).
function liveInfo() {
  const a = state.active; if (!a || a.edit) return null;
  const ex = a.entries.map(e => {
    const d = e.sets.filter(x => x.done), b = d.reduce((m, x) => !m || (x.w || 0) > (m.w || 0) || ((x.w || 0) === (m.w || 0) && (x.r || 0) > (m.r || 0)) ? x : m, null);
    return { n: exName(e.exId), d: d.length, t: e.sets.length, b: b ? (b.w ? `${fmtN(b.w)} kg × ${b.r || 0}` : `${b.r || 0} reps`) : '' };
  }).slice(0, 15);
  return { name: a.name, start: a.start, at: Date.now(), cur: (ex.find(e => e.d < e.t) || {}).n || '', done: ex.reduce((q, e) => q + e.d, 0), total: ex.reduce((q, e) => q + e.t, 0), ex };
}
const sharedWalks = () => state.walks.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, SHOWN).map(w => ({ date: w.date, km: w.km, pace: w.pace }));
function buildStats() {
  const t = today(), ws = weekStart(t), since = addDays(t, -30), x = xpInfo(), td = [...trainingDates()];
  const weeks = [], wkm = [];
  for (let w = 7; w >= 0; w--) {
    const a = addDays(ws, -7 * w), b = addDays(a, 6);
    weeks.push(td.filter(d => d >= a && d <= b).length);
    wkm.push(Math.round(state.runs.filter(r => r.date >= a && r.date <= b).reduce((q, r) => q + r.km, 0) * 10) / 10);
  }
  const lifts = {};
  for (const e of allEx()) { const b = bestWeight(e.id); if (b > 0) lifts[e.name] = b; }
  return {
    v: 6, rank: x.rank.name, tier: x.roman, xp: x.xp, prs: x.prs, streak: streakWeeks(),
    sessions30: td.filter(d => d >= since).length,
    km30: Math.round(state.runs.filter(r => r.date >= since).reduce((q, r) => q + r.km, 0) * 10) / 10,
    goalsDone: state.goals.filter(g => goalProgress(g).pct >= 1).length,
    matches30: state.matches.filter(m => m.date >= since).length, goals30: state.matches.filter(m => m.date >= since).reduce((q, m) => q + m.goals, 0),
    walkKm30: Math.round(state.walks.filter(w => w.date >= since).reduce((q, w) => q + w.km, 0) * 10) / 10,
    walks30: state.walks.filter(w => w.date >= since).length,
    tot: { sess: state.sessions.length, runs: state.runs.length, walks: state.walks.length, matches: state.matches.length },
    weeks, wkm, lifts, live: liveInfo(), sess: sharedSess(), runs: sharedRuns(), matches: sharedMatches(), walks: sharedWalks()
  };
}
async function pushProfile() {
  if (!sb || !user) return;
  try {
    const row = { user_id: user.id, name: profileName(), share: state.profile?.share !== false, stats: buildStats(), updated_at: new Date().toISOString() };
    if (!ui.noGroups) row.grupo = state.profile?.grupo || null;
    let { error } = await sb.from('profiles').upsert(row);
    // Base de datos sin la columna "grupo" (falta volver a correr schema.sql): se publica igual, sin grupos.
    if (error && /grupo/i.test(String(error?.message || error))) { ui.noGroups = true; delete row.grupo; ({ error } = await sb.from('profiles').upsert(row)); }
    if (error) throw error;
  } catch (e) { dbg('profile', e); }
}
V.arena = () => `<h1>Arena</h1><p class="sub">Medite con otros gladiadores. Solo se comparte un resumen; tus datos siguen siendo privados.</p>
  <div id="arena"><div class="card empty">Cargando la arena…</div></div>`;
function groupCard() {
  const g = state.profile?.grupo;
  if (ui.noGroups) return `<div class="card grp"><div class="grow"><h3>Grupos privados</h3><div class="muted small">Para usarlos, el administrador tiene que actualizar la base de datos (volver a correr <b>schema.sql</b>).</div></div></div>`;
  return g ? `<div class="card grp"><div class="grow"><h3>Grupo privado</h3><div class="muted small">Solo ves a quienes entraron con tu código.</div><div class="grp-code" aria-label="Código del grupo">${g.slice(0, 4)} ${g.slice(4)}</div></div>
      <div class="grp-acts"><button class="btn-sm btn-gold" data-act="grp-invite">Invitar</button><button class="btn-sm btn-ghost" data-act="grp-leave">Salir</button></div></div>`
    : `<div class="card grp"><div class="grow"><h3>Arena abierta</h3><div class="muted small">Te medís con todos los que no están en un grupo. Armá uno privado para tus amigos o tu gimnasio.</div></div>
      <div class="grp-acts"><button class="btn-sm btn-gold" data-act="grp-create">Crear grupo</button><button class="btn-sm" data-act="grp-join">Unirme</button></div></div>`;
}
const arenaMsg = (t, btn = '') => `<div class="card empty">${t}${btn}</div>`;
async function afterArena() {
  const box = $('#arena'); if (!box) return;
  if (!sb) { box.innerHTML = arenaMsg('<b>La Arena necesita una cuenta</b>Esta instalación funciona sin conexión: tus datos quedan solo en este dispositivo y no hay rivales con quienes compararte.'); return; }
  if (!user) { box.innerHTML = arenaMsg('<b>Entrá con tu cuenta</b>Iniciá sesión para medirte con otros gladiadores.', '<br><button class="btn-primary" data-act="goto-auth">Iniciar sesión</button>'); return; }
  if (state.profile?.share === false) { box.innerHTML = arenaMsg('<b>Tu progreso no se comparte</b>Para ver a otros gladiadores, activá “Compartir mi progreso” en Ajustes.', '<br><button data-act="goto-settings">Ir a Ajustes</button>'); return; }
  try {
    await pushProfile();
    const { data, error } = await sb.from('profiles').select('user_id,name,stats,updated_at').neq('user_id', user.id).eq('share', true);
    if (error) throw error;
    ui.rivals = (data || []).map(r => ({ user_id: /^[0-9a-f-]{36}$/i.test(String(r?.user_id)) ? r.user_id : null, name: SAN.str(r?.name, 24) || 'Gladiador',
      updated_at: typeof r?.updated_at === 'string' ? r.updated_at.slice(0, 40) : '', stats: cleanStats(r?.stats) })).filter(r => r.user_id);
    if (!ui.rivals.some(r => r.user_id === ui.rivalId)) ui.rivalId = ui.rivals[0]?.user_id || null;
    ui.arenaSig = (data || []).map(r => r.user_id + r.updated_at).sort().join();
    renderArena();
    if (!ui.arenaPoll) ui.arenaPoll = setInterval(pollArena, ARENA_POLL);
    arenaRealtimeOn();
  } catch (e) { dbg(e); const b = $('#arena'); if (b) b.innerHTML = arenaMsg('<b>No se pudo cargar la Arena</b>Revisá tu conexión y volvé a intentar.', '<br><button data-act="arena-refresh">Reintentar</button>'); }
}
const since = t => { const m = Math.max(0, Math.floor((Date.now() - t) / 60000)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
function liveHtml(rivals) {
  const on = rivals.filter(r => liveFresh(r.stats?.live)); if (!on.length) return '';
  return `<h2 class="live-h"><i class="live-dot" aria-hidden="true"></i>En vivo ahora</h2>${on.map(r => { const l = r.stats.live, pct = l.total ? Math.round(l.done / l.total * 100) : 0;
    return `<div class="card live"><div class="row between"><div class="grow"><b>${esc(r.name)}</b> <span class="muted small">está entrenando</span><div class="live-t">${esc(l.name)}</div></div>
      <div class="live-clock"><b data-since="${l.start}">${since(l.start)}</b><span>en curso</span></div></div>
      <div class="row between small muted" style="margin:10px 0 6px"><span>${l.cur ? `Ahora: <b class="gold-t">${esc(l.cur)}</b>` : 'Todas las series hechas'}</span><span>${l.done}/${l.total} series</span></div>
      <div class="bar"><i style="width:${pct}%"></i></div>
      ${l.ex.length ? `<div class="live-ex">${l.ex.map(e => `<div class="${e.d >= e.t && e.t ? 'ok' : e.n === l.cur ? 'cur' : ''}"><span class="grow">${esc(e.n)}</span><span class="muted">${e.b ? esc(e.b) + ' · ' : ''}${e.d}/${e.t}</span></div>`).join('')}</div>` : ''}
      <p class="muted small" style="margin:8px 0 0">Actualizado hace ${since(l.at)}</p></div>`; }).join('')}`;
}
// Mientras la Arena está abierta, se vuelve a consultar cada 15 segundos (y el reloj del entreno en vivo avanza solo).
const ARENA_POLL = 15000;
async function pollArena() {
  if (route() !== 'arena' || !sb || !user) { clearInterval(ui.arenaPoll); ui.arenaPoll = null; arenaRealtimeOff(); return; }
  if (document.hidden) return;
  // Con tiempo real activo, la lectura de respaldo se hace cada 60 s en vez de cada 15 s.
  if (ui.arenaRt && Date.now() - (ui.arenaLastRead || 0) < 60000) return;
  ui.arenaLastRead = Date.now();
  try {
    const { data, error } = await sb.from('profiles').select('user_id,name,stats,updated_at').neq('user_id', user.id).eq('share', true); if (error) throw error;
    const sig = (data || []).map(r => r.user_id + r.updated_at).sort().join();
    if (sig === ui.arenaSig) return;
    ui.arenaSig = sig;
    ui.rivals = (data || []).map(r => ({ user_id: /^[0-9a-f-]{36}$/i.test(String(r?.user_id)) ? r.user_id : null, name: SAN.str(r?.name, 24) || 'Gladiador',
      updated_at: typeof r?.updated_at === 'string' ? r.updated_at.slice(0, 40) : '', stats: cleanStats(r?.stats) })).filter(r => r.user_id);
    const y = scrollY; renderArena(); scrollTo(0, y);
  } catch (e) { dbg('poll', e); }
}
// Tiempo real: cuando cambia un perfil que la persona puede leer (p. ej. alguien marca una serie), se vuelve a leer la Arena.
// Supabase aplica las mismas reglas de acceso a estos avisos, así que nunca llega más de lo que la Arena muestra.
let arenaDebounce = null;
function arenaRealtimeOn() {
  if (ui.arenaChan || !sb || !user || typeof sb.channel !== 'function') return;
  try {
    ui.arenaChan = sb.channel('arena-live').on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
      clearTimeout(arenaDebounce); arenaDebounce = setTimeout(() => { ui.arenaSig = null; pollArena(); }, 300);
    }).subscribe(st => { ui.arenaRt = st === 'SUBSCRIBED'; });
  } catch (e) { dbg('tiempo real', e); ui.arenaChan = null; ui.arenaRt = false; }
}
function arenaRealtimeOff() {
  if (!ui.arenaChan) return;
  try { sb.removeChannel(ui.arenaChan); } catch (e) { dbg('tiempo real', e); }
  ui.arenaChan = null; ui.arenaRt = false; clearTimeout(arenaDebounce);
}
setInterval(() => document.querySelectorAll('[data-since]').forEach(el => { el.textContent = since(+el.dataset.since); }), 30000);
const rTot = (rv, k, uno, varios) => { const n = rv.stats?.tot?.[k]; return n ? ` <span class="muted small rtot">· ${pl(n, uno, varios)} en total</span>` : ''; };
const lastN = a => a.sort((x, y) => y.date.localeCompare(x.date)).slice(0, SHOWN);
function rsessHtml(rv) {
  const ss = lastN((Array.isArray(rv.stats?.sess) ? rv.stats.sess : []).map(cleanSess).filter(Boolean));
  const h = `<h2>Entrenamientos de ${esc(rv.name)}${rTot(rv, 'sess', 'entrenamiento', 'entrenamientos')}</h2>`;
  if (!ss.length) return `${h}<div class="card empty" style="padding:18px">${esc(rv.name)} todavía no registró entrenamientos de gimnasio.</div>`;
  return `${h}<div class="card">${ss.map(x => `<div class="list-item" style="display:block"><div class="row between"><b>${esc(x.name)}</b>${gTag(x.glory)}</div>
    <div class="muted small" style="margin-top:3px">${fmtD(x.date)} · ${pl(x.sets, 'serie', 'series')}${x.dur ? ' · ' + x.dur + ' min' : ''}${x.pr ? ` · ${pl(x.pr, 'récord', 'récords')}` : ''}</div>
    ${x.ex.length ? `<div class="rex">${x.ex.map(e => `<span>${esc(e)}</span>`).join('')}</div>` : ''}</div>`).join('')}</div>`;
}
function rrunsHtml(rv) {
  const runs = lastN((Array.isArray(rv.stats?.runs) ? rv.stats.runs : []).map(cleanRun).filter(Boolean));
  const h = `<h2>Carreras de ${esc(rv.name)}${rTot(rv, 'runs', 'carrera', 'carreras')}</h2>`;
  if (!runs.length) return `${h}<div class="card empty" style="padding:18px">${esc(rv.name)} todavía no registró carreras.</div>`;
  return `${h}<div class="card">${runs.map(r => `<div class="list-item" style="display:block"><div class="muted small" style="margin-bottom:6px">${fmtD(r.date)} · ${gTag(runGlory(r))}</div>${run3(r)}</div>`).join('')}</div>`;
}
function rwalksHtml(rv) {
  const ws = lastN((Array.isArray(rv.stats?.walks) ? rv.stats.walks : []).map(cleanWalk).filter(Boolean));
  const h = `<h2>Caminatas de ${esc(rv.name)}${rTot(rv, 'walks', 'caminata', 'caminatas')}</h2>`;
  if (!ws.length) return `${h}<div class="card empty" style="padding:18px">${esc(rv.name)} todavía no registró caminatas.</div>`;
  return `${h}<div class="card">${ws.map(w => `<div class="list-item" style="display:block"><div class="muted small" style="margin-bottom:6px">${fmtD(w.date)} · ${gTag(walkGlory(w))}</div>${walk2(w)}</div>`).join('')}</div>`;
}
function rmatchesHtml(rv) {
  const ms = lastN((Array.isArray(rv.stats?.matches) ? rv.stats.matches : []).map(cleanMatch).filter(Boolean));
  const h = `<h2>Partidos de ${esc(rv.name)}${rTot(rv, 'matches', 'partido', 'partidos')}</h2>`;
  if (!ms.length) return `${h}<div class="card empty" style="padding:18px">${esc(rv.name)} todavía no registró partidos.</div>`;
  return `${h}<div class="card">${ms.map(m => `<div class="list-item"><div class="grow"><b>${m.goals} ${m.goals === 1 ? 'gol' : 'goles'}</b><div class="muted small">${fmtD(m.date)} · ${fmtMin(m.min)} jugados · ${gTag(matchGlory(m))}</div></div></div>`).join('')}</div>`;
}
function duelRow(label, a, b, fmt = v => fmtN(v, 0)) {
  const tot = a + b, pa = tot ? a / tot * 100 : 50, pb = tot ? b / tot * 100 : 50;
  const lead = a > b ? 'a' : b > a ? 'b' : '';
  return `<div class="duel"><div class="duel-h"><span class="${lead === 'a' ? 'gold-t' : ''}">${fmt(a)}</span><span class="muted">${label}</span><span class="${lead === 'b' ? 'rival-t' : ''}">${fmt(b)}</span></div>
    <div class="duel-bar${tot ? '' : ' z'}"><i style="width:${pa}%"></i><i class="r" style="width:${pb}%"></i></div></div>`;
}
function renderArena() {
  const box = $('#arena'); if (!box || route() !== 'arena') return;
  killCharts();
  const me = buildStats(), rivals = ui.rivals || [], N = v => Number(v) || 0;
  const ranking = rivals.map(r => ({ name: r.name, xp: N(r.stats?.xp), tier: r.stats?.rank || '', me: false }))
    .concat([{ name: 'Tú', xp: me.xp, tier: me.rank, me: true }]).sort((a, b) => b.xp - a.xp);
  const rankCard = `<h2>Clasificación</h2><div class="card">${ranking.map((r, i) => `<div class="list-item rank-row"><span class="pos">${i + 1}</span>
    <div class="grow"><b class="${r.me ? 'gold-t' : ''}">${esc(r.name)}</b><div class="muted small">${esc(r.tier)}</div></div><span class="tag ${r.me ? 'gold' : ''}">${r.xp} xp</span></div>`).join('')}</div>`;
  if (!rivals.length) { box.innerHTML = groupCard() + arenaMsg(state.profile?.grupo ? '<b>Tu grupo todavía está vacío</b>Tocá “Invitar” y mandale el código a quien quieras sumar.' : '<b>Todavía no hay rivales</b>Invitá a alguien a crear su cuenta y activar “Compartir mi progreso”. Va a aparecer acá.', '<br><button data-act="arena-refresh">Actualizar</button>') + rankCard; return; }
  const rv = rivals.find(r => r.user_id === ui.rivalId) || rivals[0], s = rv.stats || {};
  const rows = [['Gloria', me.xp, N(s.xp)], ['Sesiones · 30 días', me.sessions30, N(s.sessions30)], ['Km · 30 días', me.km30, N(s.km30), v => fmtN(v)], ['Caminata · km 30 días', me.walkKm30, N(s.walkKm30), v => fmtN(v)], ['Caminatas · 30 días', me.walks30, N(s.walks30)], ['Partidos · 30 días', me.matches30, N(s.matches30)], ['Goles · 30 días', me.goals30, N(s.goals30)],
    ['Récords', me.prs, N(s.prs)], ['Semanas seguidas', me.streak, N(s.streak)], ['Campañas cumplidas', me.goalsDone, N(s.goalsDone)]];
  const wa = rows.filter(r => r[1] > r[2]).length, wb = rows.filter(r => r[2] > r[1]).length;
  const lifts = Object.keys(me.lifts).filter(n => s.lifts && s.lifts[n]).sort((a, b) => (me.lifts[b] + s.lifts[b]) - (me.lifts[a] + s.lifts[a])).slice(0, 10);
  const chips = rivals.length > 1 ? `<div class="chips" style="margin-bottom:14px">${rivals.map(r => `<button class="chip ${r.user_id === rv.user_id ? 'on' : ''}" data-act="arena-rival" data-id="${r.user_id}">${esc(r.name)}</button>`).join('')}</div>` : '';
  box.innerHTML = `${groupCard()}${liveHtml(rivals)}${chips}
  <div class="card gold"><div class="vs"><b class="gold-t">Tú</b><span class="x">VS</span><b class="rival-t">${esc(rv.name)}</b></div>
    <div class="score" style="margin-top:14px">${wa} — ${wb}<small>Marcador del duelo</small></div></div>
  <div class="card">${rows.map(r => duelRow(...r)).join('')}</div>
  <div class="card"><h3>Días entrenados por semana</h3><p class="chart-note">Últimas 8 semanas, contando gimnasio, correr, caminata y fútbol.</p><div class="chart-box sm"><canvas id="ch1"></canvas></div></div>
  <div class="card"><h3>Kilómetros corridos por semana</h3><p class="chart-note">Últimas 8 semanas.</p><div class="chart-box sm"><canvas id="ch2"></canvas></div></div>
  ${rsessHtml(rv)}
  ${rrunsHtml(rv)}
  ${rwalksHtml(rv)}
  ${rmatchesHtml(rv)}
  <h2>Cargas máximas</h2>
  <div class="card">${lifts.length ? `<div class="lift head"><span>Ejercicio</span><span class="v">Tú</span><span class="v">${esc(rv.name).slice(0, 8)}</span></div>` + lifts.map(n => `<div class="lift"><span>${esc(n)}</span>
    <span class="v ${me.lifts[n] > s.lifts[n] ? 'win' : ''}">${fmtN(me.lifts[n])}</span><span class="v ${s.lifts[n] > me.lifts[n] ? 'win' : ''}">${fmtN(s.lifts[n])}</span></div>`).join('')
    : '<p class="muted small center" style="margin:0">Todavía no comparten ejercicios en común.</p>'}</div>
  ${rankCard}
  <p class="muted small center">Actualizado ${rv.updated_at ? new Date(rv.updated_at).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' }) : '–'} · <a href="#" class="gold-t" data-act="arena-refresh">Actualizar</a></p>`;
  const labels = weeksBack(8).map(w => w.label), arr = v => Array.isArray(v) ? v.map(N) : [];
  const ds = (a, b) => [barDs('Tú', a, C.gym), barDs(rv.name, arr(b), C.rival)];
  const opt = (unit, prec) => chartBase({ plugins: { legend: { display: true }, tooltip: { displayColors: true, callbacks: { title: weekTitle, label: c => ` ${c.dataset.label}: ${fmtN(c.parsed.y)} ${unit === 'días' && c.parsed.y === 1 ? 'día' : unit}` } } }, scales: { y: { ticks: prec ? { precision: 0 } : {} } } });
  drawChart('ch1', { type: 'bar', data: { labels, datasets: ds(me.weeks, s.weeks) }, options: opt('días', true) });
  drawChart('ch2', { type: 'bar', data: { labels, datasets: ds(me.wkm, s.wkm) }, options: opt('km') });
}

/* ---------- Render / ruteo ---------- */
function route() { return (location.hash.replace(/^#\/?/, '') || 'foro').split('?')[0]; }
function needAuth() { return sb && !user && !localStorage.getItem(LS_LOCAL); }

function render(keepScroll = false) {
  const y = window.scrollY;
  latchGoals();
  const r = route();
  const tabIdx = k => TABS.findIndex(t => t[0] === k);
  const target = V[r] && !r.startsWith('prog_') ? r : 'foro';
  const slide = !keepScroll && !!ui.lastRoute && ui.lastRoute !== target && r !== 'auth' && !needAuth();
  const ghost = slide ? Motion.ghost($('#view')) : null; // captura la pantalla actual antes de reemplazarla
  killCharts();
  const authMode = (needAuth() || r === 'auth') && r !== 'legal';
  const bare = authMode || (r === 'legal' && needAuth()); $('.top').classList.toggle('hidden', bare); $('#tabs').classList.toggle('hidden', bare);
  const view = $('#view');
  if (authMode) { view.innerHTML = V.auth(); return; }
  const name = V[r] && !r.startsWith('prog_') ? r : 'foro';
  if (name !== 'arena') arenaRealtimeOff(); // fuera de la Arena se deja de escuchar
  view.innerHTML = V[name]();
  window.scrollTo(0, keepScroll ? y : 0);
  const dir = tabIdx(name) >= tabIdx(ui.lastRoute) ? 1 : -1;
  Motion.setNav(name, TABS); Motion.enter(view, !keepScroll, { dir, slide });
  if (ghost) Motion.leave(ghost, dir);
  if (!keepScroll && ui.lastRoute !== name) { Motion.sweep(); ui.lastRoute = name; }
  const x = xpInfo(), chip = $('#rankChip'); chip.textContent = `${x.roman} · ${x.rank.name}`; chip.setAttribute('aria-label', `Tu rango: ${x.rank.name}`); chip.classList.toggle('hidden', name === 'foro');
  if (name === 'progreso') afterProgreso();
  if (name === 'correr') afterCorrer();
  if (name === 'arena') afterArena();
  if (name === 'foro' && needsOnboarding() && $('#modal').classList.contains('hidden')) obOpen();
}

/* ---------- Acciones ---------- */
function ensureDay(d) { return state.routine[d] || (state.routine[d] = { name: '', items: [] }); }
function sessionFromDay(d) {
  const r = state.routine[d];
  const entries = (r?.items || []).map(it => {
    const le = lastEntry(it.exId);
    return {
      exId: it.exId, rid: it.id,
      sets: it.sets.map((t, i) => {
        const pv = prevSet(le, i);   // si la meta no tiene un dato, se completa con lo de la vez anterior
        return { r: t.r ?? pv?.r ?? null, w: t.w ?? pv?.w ?? null, done: false, tr: t.r ?? undefined, tw: t.w ?? undefined };
      }).map(q => { Object.keys(q).forEach(k => q[k] === undefined && delete q[k]); return q; })
    };
  });
  return { id: uid(), date: today(), start: Date.now(), name: r?.name || DAYS[d], day: d, entries };
}
// Al terminar: las metas de la rutina SUBEN donde superaste la marca (más peso, o el mismo peso con más reps). Nunca bajan solas.
function applyRoutineProgress(a) {
  const items = Object.values(state.routine).flatMap(r => r.items || []); let n = 0;
  for (const e of a.entries) {
    const item = e.rid && items.find(i => i.id === e.rid); if (!item) continue;
    e.sets.forEach((q, i) => {
      const t = item.sets[i]; if (!t || !q.done || q.w == null || q.r == null) return;
      const mejor = t.w == null || q.w > t.w || (q.w === t.w && (t.r == null || q.r > t.r));
      if (mejor && (t.w !== q.w || t.r !== q.r)) { t.w = q.w; t.r = q.r; n++; }
    });
  }
  return n;
}
function pickExercise(cb) {
  ui.pick = { cb, q: '', g: 'Todos' };
  openModal(`<h2 style="margin-top:0">Elegí un ejercicio</h2>
    <input id="pq" placeholder="Buscar…" data-in="pickq">
    <div class="chips" style="margin:10px 0">${['Todos', ...GROUPS].map(g => `<button class="chip ${g === 'Todos' ? 'on' : ''}" data-act="pickg" data-g="${g}">${g}</button>`).join('')}</div>
    <div id="plist"></div>
    <hr class="divider"><h3 style="margin:12px 0 4px">Crear ejercicio propio</h3>
    <div class="grid2"><input id="cn" placeholder="Nombre" maxlength="50"><select id="cg">${GROUPS.map(g => `<option>${g}</option>`).join('')}</select></div>
    <button class="btn-block" style="margin-top:8px" data-act="pick-create">Crear y usar</button>
    <button class="btn-ghost btn-block" style="margin-top:8px" data-act="modal-close">Cerrar</button>`);
  renderPickList();
}
function renderPickList() {
  const p = ui.pick, q = p.q.toLowerCase();
  const list = allEx().filter(e => (p.g === 'Todos' || e.group === p.g) && e.name.toLowerCase().includes(q));
  $('#plist').innerHTML = list.length ? list.map(e => `<div class="list-item" data-act="pick" data-id="${esc(e.id)}" style="cursor:pointer"><div class="grow"><b>${esc(e.name)}</b></div><button class="btn-sm icon-btn ex-info" data-act="ex-info" data-id="${esc(e.id)}" aria-label="Cómo se hace ${esc(e.name)}">?</button><span class="tag">${e.group}</span></div>`).join('')
    : `<p class="muted center">Sin resultados. Creá uno propio abajo.</p>`;
}

async function finishSession() {
  const a = state.active;
  const entries = a.entries.map(e => ({ exId: e.exId, sets: e.sets.map((s, n) => ({ s, n })).filter(o => o.s.done).map(o => ({ w: o.s.w, r: o.s.r, done: true, n: o.n })) })).filter(e => e.sets.length);
  if (!entries.length) return toast('Marcá al menos una serie como hecha (✔)');
  if (a.edit) state.sessions = state.sessions.filter(x => x.id !== a.id); // se reemplaza la versión anterior (y no cuenta contra sus propios récords)
  const prs = [];
  for (const e of entries) {
    const w = Math.max(0, ...e.sets.map(s => s.w || 0));
    const prev = bestWeight(e.exId);
    if (w > 0 && prev > 0 && w > prev) prs.push(e.exId);
  }
  state.sessions.push({ id: a.id, date: a.date, start: a.start, name: a.name, entries, prs, dur: Math.max(1, Math.round((Date.now() - a.start) / 60000)) });
  const subidas = applyRoutineProgress(a);
  state.active = null; stopRest(); save();
  location.hash = '#/progreso'; ui.progTab = 'fuerza'; if (entries[0]) ui.exId = entries[0].exId;
  render();
  const gl = sessionGlory().get(a.id), glt = gl ? ` ${fmtG(gl.total)} de gloria.` : '';
  const msg = (a.edit ? 'Entrenamiento actualizado.' : prs.length ? `¡Nuevo récord en ${prs.map(exName).join(', ')}!` : 'Entrenamiento registrado. Si lo cerraste sin querer, reabrilo desde Entrenar → Historial.') + glt;
  if (!a.edit) ui.justDone = a.id;
  toast(subidas ? `${msg} Subieron las metas de ${subidas} serie${subidas === 1 ? '' : 's'} en tu rutina.` : msg, 5200);
}

/* ---------- Tarjeta para compartir un entrenamiento (imagen 1080 × 1350, formato de Instagram) ---------- */
async function shareCard(s) {
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); if (!g) return null;
  if (!g.roundRect) g.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); }; // navegadores viejos: esquinas rectas
  try { await Promise.all(['700 64px Cinzel', '500 40px Cinzel', '650 60px Archivo', '500 30px Archivo'].map(f => document.fonts.load(f))); } catch { /* usa la de sistema */ }
  const logo = await new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = 'icons/icon-192.png'; });
  const F = (w, px, fam = 'Archivo', st = '') => `${st}${w} ${px}px ${fam === 'Cinzel' ? '"Cinzel", serif' : '"Archivo", system-ui, sans-serif'}`;
  const fit = (t, max) => { if (g.measureText(t).width <= max) return t; while (t.length > 1 && g.measureText(t + '…').width > max) t = t.slice(0, -1); return t + '…'; };
  g.fillStyle = '#111111'; g.fillRect(0, 0, W, H);
  const grd = g.createRadialGradient(W * .85, -100, 50, W * .85, -100, 900); grd.addColorStop(0, 'rgba(255,92,34,.28)'); grd.addColorStop(1, 'rgba(255,92,34,0)'); g.fillStyle = grd; g.fillRect(0, 0, W, H);
  g.fillStyle = '#FF5C22'; g.fillRect(0, 0, W, 10);
  const P = 80;
  if (logo) { g.save(); g.beginPath(); g.roundRect(P, 86, 84, 84, 20); g.clip(); g.drawImage(logo, P, 86, 84, 84); g.restore(); }
  g.fillStyle = '#F2F2F2'; g.font = F(500, 34, 'Cinzel'); g.letterSpacing = '12px'; g.fillText('IMPERIUM', P + 110, 140); g.letterSpacing = '0px';
  // Fecha y horario (inicio – fin), si se conoce la hora de inicio.
  const d = pd(s.date).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
  const hm = t => new Date(t).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });
  const when = d.charAt(0).toUpperCase() + d.slice(1) + (s.start > 1e12 && s.dur ? ` · ${hm(s.start)} a ${hm(s.start + s.dur * 60000)}` : '');
  g.fillStyle = '#A1A1A1'; g.font = F(500, 32); g.fillText(fit(when, W - 2 * P), P, 260);
  // Cuatro datos: duración, series, kilos levantados y gloria sumada.
  const sets = s.entries.reduce((a, e) => a + e.sets.length, 0), vol = s.entries.reduce((a, e) => a + e.sets.reduce((b, x) => b + (x.w || 0) * (x.r || 0), 0), 0);
  const gl = sessionGlory().get(s.id);
  const stats = [[s.dur ? fmtMin(s.dur) : '—', 'Duración'], [String(sets), 'Series'], [vol >= 1000 ? fmtN(vol / 1000) + ' t' : fmtN(Math.round(vol)) + ' kg', 'Levantado'], [gl ? fmtG(gl.total) : '—', 'Gloria', true]];
  const gap = 16, cw = (W - 2 * P - gap * 3) / 4, ty = 320, th = 150;
  stats.forEach(([v, l, hot], i) => { const x = P + i * (cw + gap);
    g.fillStyle = hot ? 'rgba(255,92,34,.14)' : '#1b1b1b'; g.beginPath(); g.roundRect(x, ty, cw, th, 24); g.fill();
    if (hot) { g.strokeStyle = 'rgba(255,92,34,.6)'; g.lineWidth = 2; g.beginPath(); g.roundRect(x + 1, ty + 1, cw - 2, th - 2, 23); g.stroke(); }
    let fs = 54; g.font = 'condensed ' + F(650, fs); while (fs > 34 && g.measureText(v).width > cw - 40) { fs -= 2; g.font = 'condensed ' + F(650, fs); }
    g.fillStyle = hot ? '#FF5C22' : '#FFFFFF'; g.fillText(fit(v, cw - 40), x + 22, ty + 82);
    g.fillStyle = '#A1A1A1'; g.font = F(500, 24); g.fillText(l, x + 22, ty + 122); });
  // Todos los ejercicios: las filas se achican para que entren; con muchos, en dos columnas.
  const footTop = H - 170, prs = sessPRs(s), list = s.entries;
  let y = 548; g.fillStyle = '#F2F2F2'; g.font = F(650, 32); g.fillText(`Mejor serie de cada ejercicio (${list.length})`, P, y);
  y += 24;
  const avail = footTop - y, cols = list.length > 8 ? 2 : 1, perCol = Math.ceil(list.length / cols);
  const rowH = Math.min(78, avail / Math.max(1, perCol)), colGap = 40, colW = (W - 2 * P - colGap * (cols - 1)) / cols;
  const nf = Math.max(18, Math.min(32, rowH * 0.42 * (cols === 2 ? 0.85 : 1))), vf = Math.max(22, Math.min(42, rowH * 0.56 * (cols === 2 ? 0.85 : 1)));
  list.forEach((e, i) => {
    const col = Math.floor(i / perCol), x0 = P + col * (colW + colGap), top = y + (i % perCol) * rowH, base = top + rowH * 0.5 + nf * 0.36;
    const b = e.sets.reduce((m, x) => (x.w || 0) > (m.w || 0) || ((x.w || 0) === (m.w || 0) && (x.r || 0) > (m.r || 0)) ? x : m, e.sets[0]);
    g.strokeStyle = '#262626'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, top); g.lineTo(x0 + colW, top); g.stroke();
    const pr = prs.includes(e.exId), right = (b.w ? `${fmtN(b.w)} kg × ` : '') + `${b.r || 0}`;
    g.font = 'condensed ' + F(650, vf); const rw = g.measureText(right).width; g.fillStyle = '#FFFFFF'; g.fillText(right, x0 + colW - rw, base + (vf - nf) * 0.3);
    g.font = F(500, nf); const pw = pr ? nf * 2.2 + 14 : 0, maxN = colW - rw - pw - 24;
    g.fillStyle = '#E6E6E6'; const nm = fit(exName(e.exId), maxN); g.fillText(nm, x0, base);
    if (pr) { const lx = x0 + g.measureText(nm).width + 12, bh = nf * 1.15; g.fillStyle = '#FF5C22'; g.beginPath(); g.roundRect(lx, base - nf * 0.9, nf * 2.2, bh, 8); g.fill(); g.fillStyle = '#111111'; g.font = F(700, nf * 0.7); g.fillText('PR', lx + nf * 0.55, base - nf * 0.12); }
  });
  // Pie: separado del resto, con rango, nombre y marca.
  g.strokeStyle = '#2a2a2a'; g.lineWidth = 2; g.beginPath(); g.moveTo(P, footTop + 14); g.lineTo(W - P, footTop + 14); g.stroke();
  const x = xpInfo(), fy = H - 80;
  g.fillStyle = '#FF5C22'; g.font = F(700, 60, 'Cinzel'); g.fillText(x.roman, P, fy + 4);
  const rx = P + g.measureText(x.roman).width + 22;
  g.fillStyle = '#F2F2F2'; g.font = F(500, 28, 'Cinzel'); g.letterSpacing = '6px'; g.fillText(x.rank.name.toUpperCase(), rx, fy - 22); g.letterSpacing = '0px';
  g.fillStyle = '#A1A1A1'; g.font = F(500, 26); g.fillText(fit(profileName(), 440), rx, fy + 14);
  g.textAlign = 'right'; g.fillStyle = '#777777'; g.font = F(500, 26); g.fillText('Imperium Gladiador', W - P, fy + 14);
  g.fillStyle = '#A1A1A1'; g.fillText(`${x.xp} de gloria total`, W - P, fy - 22); g.textAlign = 'left';
  return c;
}
async function shareSession(id) {
  const s = state.sessions.find(x => x.id === id); if (!s) return;
  let c = null; try { c = await shareCard(s); } catch (e) { dbg('share', e); }
  if (!c) return toast('Tu navegador no pudo crear la imagen. Actualizalo e intentá de nuevo.');
  ui.shareCanvas = c; ui.shareName = `imperium-${s.date}.png`;
  openModal(`<h2 style="margin-top:0">Compartir entrenamiento</h2><p class="sub">Una imagen con tu resumen y tus récords, lista para historias o chats.</p><div class="share-prev"></div>
    <div class="row" style="margin-top:14px"><button class="btn-ghost grow" data-act="share-save">Guardar imagen</button>${navigator.canShare ? '<button class="btn-primary grow" data-act="share-send">Compartir</button>' : ''}</div>
    <button class="btn-ghost btn-block" style="margin-top:8px" data-act="modal-close">Cerrar</button>`);
  const box = $('#modal .share-prev'); if (box) box.appendChild(c);
}
const shareBlob = () => new Promise(res => ui.shareCanvas ? ui.shareCanvas.toBlob(res, 'image/png') : res(null));
function downloadBlob(b, name) { const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }

const ACTIONS = {
  'grp-create': async () => {
    if (!confirm('Vas a crear un grupo privado: solo vas a ver a quienes entren con tu código, y dejás de aparecer en la Arena abierta.')) return;
    state.profile = { ...state.profile, grupo: newGroupCode() }; save(); await pushProfile(); toast('Grupo creado. Tocá “Invitar” para compartir el código.'); afterArena();
  },
  'grp-join': () => openModal(`<h2 style="margin-top:0">Unirme a un grupo</h2><p class="sub">Escribí el código de 8 caracteres que te pasaron.</p>
    <label for="grp_c">Código</label><input id="grp_c" maxlength="9" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD 2345" style="text-transform:uppercase;letter-spacing:.12em">
    <div class="err" id="grp_err"></div>
    <div class="row" style="margin-top:12px"><button class="btn-ghost grow" data-act="modal-close">Cancelar</button><button class="btn-primary grow" data-act="grp-join-ok">Unirme</button></div>`),
  'grp-join-ok': async () => {
    const c = String(mv('grp_c') || '').toUpperCase().replace(/[\s-]/g, '');
    if (!GRP_RE.test(c)) { $('#grp_err').textContent = 'El código tiene 8 letras o números.'; return; }
    state.profile = { ...state.profile, grupo: c }; save(); closeModal(); await pushProfile(); toast('Entraste al grupo'); afterArena();
  },
  'grp-leave': async () => {
    if (!confirm('¿Salir del grupo? Vas a volver a la Arena abierta. Podés volver a entrar con el código.')) return;
    const p = { ...state.profile }; delete p.grupo; state.profile = p; save(); await pushProfile(); toast('Saliste del grupo'); afterArena();
  },
  'grp-invite': async () => {
    const g = state.profile?.grupo; if (!g) return;
    const txt = `Sumate a mi grupo en Imperium Gladiador. Código: ${g}\n${location.origin + location.pathname}`;
    try { if (navigator.share) { await navigator.share({ title: 'Imperium Gladiador', text: txt }); return; } } catch (e) { if (e?.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(txt); toast('Invitación copiada. Pegala en un chat.'); } catch { toast('Código: ' + g); }
  },
  'share-open': el => shareSession(el.dataset.id),
  'share-dismiss': () => { ui.justDone = null; render(true); },
  'share-save': async () => { const b = await shareBlob(); if (b) { downloadBlob(b, ui.shareName); toast('Imagen guardada'); } },
  'share-send': async () => {
    const b = await shareBlob(); if (!b) return;
    const f = new File([b], ui.shareName, { type: 'image/png' });
    try { if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f], title: 'Mi entrenamiento' }); else { downloadBlob(b, ui.shareName); toast('Tu navegador no comparte imágenes: la guardamos'); } }
    catch (e) { if (e?.name !== 'AbortError') { downloadBlob(b, ui.shareName); } }
  },
  'modal-close': closeModal,
  'rest+': () => { if (rest) rest.end += 15000; tickRest(); },
  'rest-stop': stopRest,

  // rutina
  rday: el => { ui.routineDay = +el.dataset.day; render(true); },
  radd: () => pickExercise(id => {
    const r = ensureDay(ui.routineDay), le = lastEntry(id);
    const sets = le ? le.sets.slice(0, 10).map(q => ({ r: q.r, w: q.w })) : [{ r: 10, w: null }, { r: 10, w: null }, { r: 10, w: null }];
    r.items.push({ id: uid(), exId: id, sets }); save(); render(true);
  }),
  'rset-add': el => { const it = ensureDay(ui.routineDay).items.find(i => i.id === el.dataset.id); if (!it || it.sets.length >= 20) return; const l = it.sets[it.sets.length - 1]; it.sets.push({ r: l?.r ?? 10, w: l?.w ?? null }); save(); render(true); },
  'rset-del': el => { const it = ensureDay(ui.routineDay).items.find(i => i.id === el.dataset.id); if (!it || it.sets.length <= 1) return; it.sets.pop(); save(); render(true); },
  rdel: el => { const r = ensureDay(ui.routineDay); r.items = r.items.filter(i => i.id !== el.dataset.id); save(); render(true); },
  rup: el => moveItem(el.dataset.id, -1), rdown: el => moveItem(el.dataset.id, 1),
  rcopy: () => openModal(`<h2 style="margin-top:0">Copiar ${DAYS[ui.routineDay]} a…</h2><div class="chips" style="flex-wrap:wrap">${DAYS.map((n, i) => i === ui.routineDay ? '' : `<button class="chip" data-act="rcopy-to" data-day="${i}">${n}</button>`).join('')}</div><p class="muted small">Reemplaza el contenido del día elegido.</p>`),
  'ex-info': el => exGuide(el.dataset.id),
  'ej-play': el => { const a = ui.ej; if (!a) return; if (a.paused) { a.play(); el.textContent = 'Pausar'; } else { a.pause(); el.textContent = 'Reproducir'; } },
  'ej-pose': el => { const a = ui.ej; if (!a) return; a.show(+el.dataset.i); const b = $('#ejplay'); if (b) b.textContent = 'Reproducir'; },
  'food-day': el => { const d = addDays(foodDate(), +el.dataset.n); if (d > today()) return; ui.foodDate = d === today() ? null : d; render(true); },
  'food-cat': el => { ui.foodCat = el.dataset.c || ''; renderFoodList(); },
  'food-search': () => { ui.foodQ = ''; ui.foodCat = ''; openModal(`${ph('Tabla de alimentos', 'Buscar')}<input data-in="foodq" placeholder="Ej: arroz, medialuna, banana" autocomplete="off" aria-label="Buscar alimento"><div class="chips" style="margin-top:10px"><button class="chip on" data-act="food-cat" data-c="">Todos</button><button class="chip" data-act="food-cat" data-c="pan">Panificados</button></div><div id="foodlist" class="food-list"></div><p class="muted small">Valores aproximados cada 100 g (base del USDA y etiquetas de productos comunes).</p><button class="btn-ghost btn-block" data-act="modal-close">Cerrar</button>`); renderFoodList(); },
  'food-pick': el => { ui.fpick = +el.dataset.i; const f = Food.FOODS[ui.fpick]; openModal(`${ph('¿Cuánto comiste?', esc(f.name))}<label for="pk_g">Gramos</label><input id="pk_g" data-in="pickg" type="number" inputmode="numeric" min="1" max="3000" value="${f.u}"><p class="hint" id="pk_k"></p><button class="btn-primary btn-block" data-act="food-add-tabla">Agregar</button><button class="btn-ghost btn-block" style="margin-top:8px" data-act="food-search">Volver</button>`); paintPick(); },
  'food-add-tabla': () => { const f = Food.FOODS[ui.fpick], g = num(val('pk_g')); if (!f || !(g > 0 && g <= 3000)) return toast('Revisá los gramos'); const k = g / 100;
    addFood({ name: f.name, g: Math.round(g), kcal: Math.round(f.kcal * k), p: Math.round(f.p * k * 10) / 10, c: Math.round(f.c * k * 10) / 10, f: Math.round(f.f * k * 10) / 10, src: 'tabla' }); closeModal(); toast('Agregado'); render(true); },
  'food-manual': () => openModal(`${ph('Lo que sepas', 'Cargar a mano')}<label for="fm_n">Qué comiste</label><input id="fm_n" maxlength="60" placeholder="Ej: Tostado de jamón y queso">
    <div class="grid2"><div><label for="fm_k">Calorías (kcal)</label><input id="fm_k" type="number" inputmode="numeric" min="0" max="5000"></div><div><label for="fm_g">Gramos (opcional)</label><input id="fm_g" type="number" inputmode="numeric" min="0" max="5000"></div></div>
    <div class="grid3"><div><label for="fm_p">Proteína g</label><input id="fm_p" type="text" inputmode="decimal" autocomplete="off"></div><div><label for="fm_c">Carbos g</label><input id="fm_c" type="text" inputmode="decimal" autocomplete="off"></div><div><label for="fm_f">Grasas g</label><input id="fm_f" type="text" inputmode="decimal" autocomplete="off"></div></div>
    <button class="btn-primary btn-block" style="margin-top:16px" data-act="food-add-mano">Agregar</button><button class="btn-ghost btn-block" style="margin-top:8px" data-act="modal-close">Cancelar</button>`),
  'food-add-mano': () => { const n = SAN.str(val('fm_n'), 60).trim(), k = num(val('fm_k')); if (!n) return toast('Poné qué comiste'); if (!(k >= 0 && k <= 5000)) return toast('Revisá las calorías');
    const m = id => { const v = num(val(id)); return v >= 0 && v <= 1000 ? Math.round(v * 10) / 10 : 0; }, g = num(val('fm_g'));
    addFood({ name: n, kcal: Math.round(k), g: g > 0 && g <= 5000 ? Math.round(g) : null, p: m('fm_p'), c: m('fm_c'), f: m('fm_f'), src: 'mano' }); closeModal(); toast('Agregado'); render(true); },
  'food-del': el => { state.food = state.food.filter(e => e.id !== el.dataset.id); save(); render(true); },
  'nutri-open': () => { ui.nd = null; openModal(nutriSheet()); },
  'nutri-pick': el => { ui.nd[el.dataset.k] = el.dataset.v; const keep = { age: val('n_age'), cm: val('n_cm'), kg: val('n_kg') }; openModal(nutriSheet()); for (const [k, v] of Object.entries(keep)) { const i = document.getElementById('n_' + k); if (i) i.value = v ?? ''; } },
  'nutri-save': () => {
    const n = Food.sanNutri({ ...ui.nd, age: num(val('n_age')), cm: num(val('n_cm')) }), kg = num(val('n_kg')), err = $('#n_err', $('#modal'));
    if (!ui.nd.sex || !ui.nd.act || !ui.nd.goal) return err.textContent = 'Elegí sexo, actividad y objetivo.';
    if (!n) return err.textContent = 'Revisá edad (14 a 99) y altura (120 a 230 cm).';
    if (!(kg >= 30 && kg <= 300)) return err.textContent = 'Revisá tu peso (30 a 300 kg).';
    if (kgNow() !== kg) { state.body = state.body.filter(b => !(b.type === 'peso' && b.date === today())); state.body.push({ id: uid(), date: today(), type: 'peso', value: kg }); }
    state.nutri = n; ui.nd = null; save(); closeModal(); const g = foodGoal(); toast(`Tu meta: ${kc(g.kcal)} kcal y ${g.p} g de proteína por día`, 4200); render(true);
  },
  'ob-next': () => { const o = ui.ob; if (o.step === 0) o.name = SAN.str(val('ob_n') || '', 24).trim(); if (o.step === 1 && !o.goal) return; o.step++; obOpen(); },
  'ob-back': () => { ui.ob.step = Math.max(0, ui.ob.step - 1); obOpen(); },
  'ob-goal': el => { ui.ob.goal = el.dataset.g; ui.ob.tpl = ''; obOpen(); },
  'ob-tpl': el => { ui.ob.tpl = el.dataset.id; obOpen(); },
  'ob-skip': () => { state.settings.onboarded = true; save(); ui.ob = null; closeModal(); },
  'ob-done': () => {
    const o = ui.ob; state.settings.onboarded = true;
    state.profile = { ...state.profile, ...(o.name ? { name: o.name } : {}), ...(o.goal ? { goal: o.goal } : {}) };
    const ok = o.tpl && o.tpl !== 'none' && applyTemplate(o.tpl);
    save();
    const fin = () => { ui.ob = null; closeModal(); if (ok) { ui.routineDay = +Object.keys(state.routine)[0]; toast('Rutina lista. Revisala y ajustá los pesos.'); location.hash = '#/rutina'; } else render(true); };
    if (!ok) return fin();
    o.step = 3; obOpen(); // muestra "Armando tu plan" un instante; los datos ya quedaron guardados
    setTimeout(fin, matchMedia('(prefers-reduced-motion: reduce)').matches ? 300 : 1900);
  },
  'tpl-open': () => openModal(`<h2 style="margin-top:0">Rutinas listas para usar</h2><p class="sub">Reemplaza toda tu semana. Los pesos quedan vacíos y se completan en tu primer entrenamiento.</p><div class="tpls">${TEMPLATES.map(t => tplCard(t)).join('')}</div><button class="btn-ghost btn-block" style="margin-top:12px" data-act="modal-close">Cancelar</button>`),
  'tpl-apply': el => {
    const has = Object.values(state.routine).some(r => r.items?.length);
    if (has && !confirm('Esto reemplaza tu rutina de toda la semana. ¿Continuar?')) return;
    applyTemplate(el.dataset.id); save(); closeModal(); ui.routineDay = +Object.keys(state.routine)[0]; toast('Rutina aplicada'); render(true);
  },
  'rcopy-to': el => { const src = ensureDay(ui.routineDay); state.routine[+el.dataset.day] = { name: src.name, items: src.items.map(i => ({ ...i, id: uid(), sets: i.sets.map(t => ({ ...t })) })) }; save(); closeModal(); toast('Día copiado'); render(true); },

  // entrenar
  'start-day': el => {
    if (state.active && !confirm('Ya tenés un entrenamiento en curso. ¿Reemplazarlo?')) return;
    const d = +el.dataset.day; state.active = sessionFromDay(d); ui.min = null; save(); notifyStart();
    if (!state.active.entries.length) toast('Ese día no tiene ejercicios: agregalos sobre la marcha');
    location.hash = '#/entrenar'; render();
  },
  'start-free': () => { state.active = { id: uid(), date: today(), start: Date.now(), name: 'Entrenamiento libre', entries: [] }; ui.min = null; save(); notifyStart(); render(); },
  'live-done': el => {
    const s = state.active.entries[+el.dataset.e].sets[+el.dataset.s];
    if (!s.done && (s.w == null || s.r == null)) return toast('Completá kg y reps antes de marcar la serie');
    const { e: ei, s: si } = el.dataset;
    s.done = !s.done; save(); render(true);
    if (s.done) { startRest(state.settings.rest || 90); Motion.pop(document.querySelector(`[data-act=live-done][data-e="${ei}"][data-s="${si}"]`)); }
  },
  'live-addset': el => { const e = state.active.entries[+el.dataset.e]; const l = e.sets[e.sets.length - 1]; e.sets.push({ w: l?.w ?? null, r: l?.r ?? null, done: false }); save(); render(true); },
  'live-delset': el => { const e = state.active.entries[+el.dataset.e]; if (e.sets.length > 1) { e.sets.pop(); save(); render(true); } },
  // Se anima en el lugar (sin volver a dibujar la pantalla): la altura y el desenfoque transicionan.
  'live-toggle': el => { const m = liveMin(state.active), i = +el.dataset.e; m[i] = !m[i]; paintMin(); },
  'live-toggleall': () => { const a = state.active, m = liveMin(a), all = a.entries.every((_, i) => m[i]); a.entries.forEach((_, i) => { m[i] = !all; }); paintMin(); },
  'live-exdel': el => { if (confirm('¿Quitar este ejercicio de la sesión?')) { const i = +el.dataset.e, m = liveMin(state.active), n = {}; Object.keys(m).forEach(k => { k = +k; if (k < i) n[k] = m[k]; else if (k > i) n[k - 1] = m[k]; }); ui.min = n; state.active.entries.splice(i, 1); save(); render(true); } },
  'live-addex': () => pickExercise(id => { const l = lastSets(id); state.active.entries.push({ exId: id, sets: Array.from({ length: 3 }, (_, i) => ({ w: l?.[i]?.w ?? l?.[0]?.w ?? null, r: l?.[i]?.r ?? null, done: false })) }); ui.min && (ui.min[state.active.entries.length - 1] = false); save(); render(true); }),
  'live-finish': finishSession,
  'live-cancel': () => { if (confirm(state.active?.edit ? '¿Cancelar la edición? Se conserva el entrenamiento como estaba.' : '¿Descartar el entrenamiento en curso?')) { state.active = null; stopRest(); save(); render(); } },
  'sess-del': el => { if (confirm('¿Eliminar este entrenamiento del historial? No se puede deshacer.')) { state.sessions = state.sessions.filter(s => s.id !== el.dataset.id); save(); closeModal(); render(true); } },
  'sess-reopen': el => {
    const x = state.sessions.find(q => q.id === el.dataset.id); if (!x) return;
    if (state.active && !confirm('Ya tenés un entrenamiento en curso. ¿Reemplazarlo?')) return;
    closeModal();
    state.active = { id: x.id, date: x.date, start: Date.now() - (x.dur || 1) * 60000, name: x.name, edit: true, ...(x.day != null ? { day: x.day } : {}),
      entries: x.entries.map(e => ({ exId: e.exId, sets: e.sets.map(q => ({ w: q.w, r: q.r, done: true })) })) };
    ui.min = null; save(); location.hash = '#/entrenar'; render(); toast('Entrenamiento reabierto: editalo y volvé a terminarlo');
  },
  'sess-view': el => {
    const s = state.sessions.find(x => x.id === el.dataset.id); if (!s) return;
    const g = sessionGlory().get(s.id);
    openModal(`<h2 style="margin-top:0">${esc(s.name)}</h2><p class="sub">${fmtD(s.date)}${s.dur ? ' · ' + s.dur + ' min' : ''}</p>
      ${g ? `<div class="glory-box"><b>${fmtG(g.total)}</b><span>de gloria: ${fmtG(XP.sesion)} por entrenar · ${fmtG(g.sets * XP.serie)} por ${pl(g.sets, 'serie', 'series')}${g.pr ? ` · ${fmtG(g.pr * XP.record)} por ${pl(g.pr, 'récord', 'récords')}` : ''}</span></div>` : ''}
      ${s.entries.map(e => `<div class="list-item"><div class="grow"><b>${esc(exName(e.exId))}</b>${(g?.prs || s.prs || []).includes(e.exId) ? '<span class="pr">PR</span>' : ''}<div class="muted small">${e.sets.map(x => `${fmtN(x.w)}kg×${x.r}`).join(' · ')}</div></div></div>`).join('')}
      <button class="btn-primary btn-block" style="margin-top:12px" data-act="share-open" data-id="${s.id}">Compartir como imagen</button>
      <button class="btn-block" style="margin-top:8px" data-act="sess-reopen" data-id="${s.id}">Reabrir y editar</button>
      <div class="row" style="margin-top:8px"><button class="btn-ghost grow" data-act="modal-close">Cerrar</button><button class="btn-danger grow" data-act="sess-del" data-id="${s.id}">Eliminar</button></div>`);
  },
  'hist-more': () => { ui.histN = (ui.histN || 6) + 20; render(true); },

  // selector ejercicios
  pickg: el => { ui.pick.g = el.dataset.g; document.querySelectorAll('#modal [data-act=pickg]').forEach(b => b.classList.toggle('on', b === el)); renderPickList(); },
  pick: el => { const cb = ui.pick.cb; closeModal(); cb(el.dataset.id); },
  'pick-create': () => {
    const n = (mv('cn') || '').trim(); if (!n) return toast('Poné un nombre');
    const ex = { id: 'u:' + uid(), name: n, group: mv('cg'), custom: true }; state.exercises.push(ex); save();
    const cb = ui.pick.cb; closeModal(); cb(ex.id);
  },

  // progreso
  rtab: el => { ui.runTab = ['futbol', 'caminata'].includes(el.dataset.t) ? el.dataset.t : 'correr'; render(true); },
  'walk-new': () => openModal(`<h2 style="margin-top:0">Registrar caminata</h2>
    <label>Fecha</label><input id="w_d" type="date" value="${today()}">
    <label>Distancia (km)</label><input id="w_k" type="text" inputmode="decimal" autocomplete="off" placeholder="Ej: 3,5">
    <label>Ritmo promedio por km (min : seg)</label><div class="grid2"><input id="w_pm" type="number" inputmode="numeric" min="0" placeholder="min"><input id="w_ps" type="number" inputmode="numeric" min="0" max="59" placeholder="seg"></div>
    <div class="row" style="margin-top:16px"><button class="btn-ghost grow" data-act="modal-close">Cancelar</button><button class="btn-primary grow" data-act="walk-save">Guardar</button></div>`),
  'walk-save': () => {
    const km = num(mv('w_k')), ps = num(mv('w_ps')) || 0, pace = (num(mv('w_pm')) || 0) + ps / 60;
    if (!(km > 0) || !(pace > 0)) return toast('Completá la distancia y el ritmo promedio');
    if (km > 100 || pace < 1 || pace >= 60 || ps > 59) return toast('Revisá los valores: parecen incorrectos');
    state.walks.push({ id: uid(), date: SAN.date(mv('w_d')) || today(), km, pace: Math.round(pace * 1000) / 1000 });
    save(); closeModal(); toast(`Caminata registrada · ${fmtG(walkGlory({ km }))} de gloria`); render(true);
  },
  'walk-del': el => { if (confirm('¿Eliminar esta caminata?')) { state.walks = state.walks.filter(w => w.id !== el.dataset.id); save(); render(true); } },
  'match-new': () => openModal(`<h2 style="margin-top:0">Registrar partido</h2>
    <label>Fecha</label><input id="m_d" type="date" value="${today()}">
    <label>Goles que hiciste</label><input id="m_g" type="number" inputmode="numeric" min="0" max="99" step="1" placeholder="Ej: 2">
    <label>Minutos jugados</label><input id="m_m" type="number" inputmode="numeric" min="1" max="300" step="1" placeholder="Ej: 90">
    <div class="row" style="margin-top:16px"><button class="btn-ghost grow" data-act="modal-close">Cancelar</button><button class="btn-primary grow" data-act="match-save">Guardar</button></div>`),
  'match-save': () => {
    const g = mv('m_g'), m = mv('m_m'), goals = SAN.range(g === '' ? NaN : g, 0, 99), min = SAN.range(m === '' ? NaN : m, 1, 300);
    if (goals == null || min == null || !Number.isInteger(goals) || !Number.isInteger(min)) return toast('Completá goles (0 a 99) y minutos jugados (1 a 300)');
    state.matches.push({ id: uid(), date: SAN.date(mv('m_d')) || today(), goals, min });
    save(); closeModal(); toast(`Partido registrado · ${fmtG(matchGlory({ goals }))} de gloria`); render(true);
  },
  'match-del': el => { if (confirm('¿Eliminar este partido?')) { state.matches = state.matches.filter(m => m.id !== el.dataset.id); save(); render(true); } },
  ptab: el => { ui.progTab = el.dataset.t; render(true); },
  btype: el => { ui.bodyType = el.dataset.t; render(true); },
  'body-add': () => {
    const v = num(val('bv')), d = SAN.date(val('bd')); if (v == null || !d) return toast('Completá fecha y valor'); if (v <= 0 || v > 1000) return toast('Revisá el valor: parece incorrecto');
    state.body.push({ id: uid(), date: d, type: ui.bodyType, value: v }); save(); toast('Medida registrada'); render(true);
  },
  'body-del': el => { state.body = state.body.filter(b => b.id !== el.dataset.id); save(); render(true); },

  // metas
  'goal-new': () => openModal(goalForm('strength')),
  'goal-type': el => openModal(goalForm(el.dataset.t)),
  'goal-del': el => { if (confirm('¿Eliminar esta campaña?')) { state.goals = state.goals.filter(g => g.id !== el.dataset.id); save(); render(true); } },
  'goal-save': el => {
    const type = el.dataset.t, deadline = mv('g_d'), start = today();
    if (!deadline || deadline <= start) return toast('Elegí una fecha límite futura');
    const g = { id: uid(), type, start, deadline, title: (mv('g_n') || '').trim() };
    if (type === 'strength') { g.exId = mv('g_ex'); g.target = num(mv('g_t')); g.base = bestWeight(g.exId); }
    else if (type === 'body') { g.measure = mv('g_m'); g.target = num(mv('g_t')); g.base = num(mv('g_b')); if (g.base == null) return toast('Indicá tu valor actual'); }
    else if (type === 'run') {
      g.mode = mv('g_mode');
      if (g.mode === 'time') { g.km = num(mv('g_km')); const m = num(mv('g_min')) || 0, s = num(mv('g_sec')) || 0; g.target = m + s / 60; if (!g.km || g.target <= 0) return toast('Completá distancia y tiempo'); }
      else g.target = num(mv('g_t'));
    } else { g.perWeek = Math.round(num(mv('g_pw')) || 0); if (g.perWeek < 1 || g.perWeek > 7) return toast('Entre 1 y 7 entrenos por semana'); g.target = g.perWeek; }
    if (type !== 'habit' && !(g.target > 0 && g.target <= 100000)) return toast('Indicá una meta válida');
    state.goals.push(g); save(); closeModal(); toast('Campaña fijada. ¡A conquistar!'); render(true);
  },

  // correr
  'run-new': () => openModal(`<h2 style="margin-top:0">Registrar carrera</h2>
    <label>Fecha</label><input id="r_d" type="date" value="${today()}">
    <label>Kilómetros</label><input id="r_k" type="text" inputmode="decimal" autocomplete="off" placeholder="Ej: 5,2">
    <label>Duración (min : seg)</label><div class="grid2"><input id="r_m" type="number" inputmode="numeric" min="0" placeholder="min"><input id="r_s" type="number" inputmode="numeric" min="0" max="59" placeholder="seg"></div>
    <label>Ritmo promedio por km (min : seg)</label><div class="grid2"><input id="r_pm" type="number" inputmode="numeric" min="0" placeholder="min"><input id="r_ps" type="number" inputmode="numeric" min="0" max="59" placeholder="seg"></div>
    <div class="row" style="margin-top:16px"><button class="btn-ghost grow" data-act="modal-close">Cancelar</button><button class="btn-primary grow" data-act="run-save">Guardar</button></div>`),
  'run-save': () => {
    const km = num(mv('r_k')), min = (num(mv('r_m')) || 0) + (num(mv('r_s')) || 0) / 60, pace = (num(mv('r_pm')) || 0) + (num(mv('r_ps')) || 0) / 60;
    if (!(km > 0) || !(min > 0) || !(pace > 0)) return toast('Completá los 3 datos: kilómetros, duración y ritmo');
    if (km >= 400 || min >= 2000 || pace >= 60 || (num(mv('r_s')) || 0) > 59 || (num(mv('r_ps')) || 0) > 59) return toast('Revisá los valores: parecen incorrectos');
    state.runs.push({ id: uid(), date: SAN.date(mv('r_d')) || today(), km, min: Math.round(min * 100) / 100, pace: Math.round(pace * 1000) / 1000, source: 'manual' });
    save(); closeModal(); toast(`Carrera registrada · ${fmtG(runGlory({ km }))} de gloria`); render(true);
  },
  'run-del': el => { if (confirm('¿Eliminar esta carrera?')) { state.runs = state.runs.filter(r => r.id !== el.dataset.id); save(); render(true); } },
  'sync-now': async () => { setSyncBadge('pend'); await pushRemote(); toast(ui.sync === 'ok' ? 'Sincronizado' : 'No se pudo sincronizar'); },
  logout: async () => { await sb.auth.signOut(); user = null; localStorage.removeItem(LS_LOCAL); state = emptyState(); save(false); location.hash = '#/foro'; render(); },
  'auth-mode': el => { const e = val('a_e'), p = val('a_p'); ui.authMode = el.dataset.m; render(true); const a = $('#a_e'), b = $('#a_p'); if (a && e) a.value = e; if (b && p) b.value = p; },
  'goto-auth': () => { location.hash = '#/auth'; render(); },
  'local-mode': () => { localStorage.setItem(LS_LOCAL, '1'); location.hash = '#/foro'; render(); },
  export: () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
    a.download = `imperium-respaldo-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    state.settings.lastBackup = Date.now(); save(); toast('Respaldo descargado'); render(true);
  },
  import: () => $('#impfile').click(),
  wipe: async () => {
    if (!confirm('¿Borrar TODOS tus datos? No se puede deshacer.')) return;
    if (prompt('Escribí BORRAR para confirmar') !== 'BORRAR') return;
    if (sb && user && pushOn()) await pushDisable();
    const owner = state.owner; state = emptyState(); state.owner = owner; save();
    toast('Datos borrados'); render();
  },
  'arena-rival': el => { ui.rivalId = el.dataset.id; renderArena(); },
  'push-test': async () => { try { const { data, error } = await sb.functions.invoke('avisar', { body: { accion: 'probar' } }); if (error) throw error; toast(data?.sent ? 'Te mandamos un aviso de prueba' : 'No hay ningún dispositivo suscripto: desactivá y volvé a activar los avisos', 5000); } catch (e) { dbg('push', e); toast(pushFnError(e), 6000); } },
  'arena-refresh': (el, ev) => { ev?.preventDefault(); afterArena(); },
  'goto-settings': () => { location.hash = '#/ajustes'; },
  login: () => authSubmit(false), signup: () => authSubmit(true)
};
function moveItem(id, dir) {
  const r = ensureDay(ui.routineDay), i = r.items.findIndex(x => x.id === id), j = i + dir;
  if (i < 0 || j < 0 || j >= r.items.length) return;
  [r.items[i], r.items[j]] = [r.items[j], r.items[i]]; save(); render(true);
}
const AUTH_LOCK = 'imperium.authlock';
let authFails = 0;
function authLockLeft() { try { return Math.max(0, Math.ceil(((+localStorage.getItem(AUTH_LOCK) || 0) - Date.now()) / 1000)); } catch { return 0; } }
function authFail() { authFails++; if (authFails >= 5) { try { localStorage.setItem(AUTH_LOCK, String(Date.now() + 60000 * Math.min(10, 2 ** (authFails - 5)))); } catch { /* nada */ } } }
async function authSubmit(isSignup) {
  const e = (val('a_e') || '').trim(), p = val('a_p') || '', err = $('#a_err'); err.style.color = '';
  const left = authLockLeft(); if (left) { err.textContent = `Demasiados intentos. Esperá ${left} segundos.`; return; }
  if (e.length > 254 || !/^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(e)) { err.textContent = 'Ingresá un email válido.'; return; }
  if (!p || p.length > 128) { err.textContent = 'Ingresá tu contraseña.'; return; }
  if (isSignup && !(p.length >= 8 && /[A-Za-z]/.test(p) && /\d/.test(p))) { err.textContent = 'La contraseña debe tener al menos 8 caracteres, con letras y números.'; return; }
  err.textContent = 'Un momento…';
  try {
    const nm = SAN.str(val('a_n') || '', 24).trim();
    if (isSignup && nm) state.profile = { ...state.profile, name: nm };
    const { data, error } = isSignup ? await sb.auth.signUp({ email: e, password: p, options: { data: { name: nm } } }) : await sb.auth.signInWithPassword({ email: e, password: p });
    if (error) throw error;
    authFails = 0; try { localStorage.removeItem(AUTH_LOCK); } catch { /* nada */ }
    if (!data.session) { err.style.color = 'var(--accent)'; err.textContent = 'Cuenta creada. Revisá tu email para confirmarla y luego iniciá sesión.'; return; }
    user = data.session.user; localStorage.removeItem(LS_LOCAL);
    await initialSync(); location.hash = '#/foro'; render();
  } catch (ex) {
    authFail(); dbg('auth', ex);
    const m = String(ex?.message || ex);
    err.textContent = (ex?.status === 429 || /rate limit|too many/i.test(m)) ? 'Demasiados intentos. Esperá unos minutos e intentá de nuevo.'
      : /signups? (not allowed|disabled)|not allowed/i.test(m) ? 'El registro está cerrado. Pedile al administrador que cree tu cuenta.'
      : isSignup ? 'No se pudo crear la cuenta. Si ya tenés una, iniciá sesión.'
      : /invalid login|credentials/i.test(m) ? 'Email o contraseña incorrectos.' : 'No se pudo completar. Revisá tus datos e intentá de nuevo.';
  }
}

/* ---------- Eventos ---------- */
document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-act]'); if (el) { if (el.type === 'submit') ev.preventDefault(); ACTIONS[el.dataset.act]?.(el, ev); return; }
  if (ev.target.id === 'modal') { if (ui.ob?.step === 3) return; if (ui.ob) ACTIONS['ob-skip'](); else closeModal(); }
});
document.addEventListener('submit', ev => { if (ev.target.id === 'authform') ev.preventDefault(); });
document.addEventListener('input', ev => {
  const el = ev.target, k = el.dataset?.in; if (!k) return;
  if (k === 'live') {
    const s = state.active.entries[+el.dataset.e].sets[+el.dataset.s], f = el.dataset.f; if (f === 'w' || f === 'r') { s[f] = SAN.num(el.value, 0, 1000); save(); }
  } else if (k === 'rt') {
    const it = ensureDay(ui.routineDay).items.find(i => i.id === el.dataset.id), t = it?.sets?.[+el.dataset.s], f = el.dataset.f;
    if (t && (f === 'r' || f === 'w')) { t[f] = f === 'r' ? SAN.num(el.value, 1, 1000) : SAN.num(el.value, 0, 1000); save(); }
  } else if (k === 'rname') { ensureDay(ui.routineDay).name = el.value.slice(0, 40); save(); }
  else if (k === 'pname') { state.profile = { ...state.profile, name: el.value.slice(0, 24) }; save(); }
  else if (k === 'rest') { const v = num(el.value); if (v >= 10 && v <= 600) { state.settings.rest = Math.round(v); save(); } }
  else if (k === 'pickq') { ui.pick.q = el.value; renderPickList(); }
  else if (k === 'foodq') { ui.foodQ = el.value; renderFoodList(); }
  else if (k === 'pickg') { paintPick(); }
});
document.addEventListener('change', ev => {
  const el = ev.target, k = el.dataset?.in; if (!k && el.id !== 'impfile') return; // (el selector de archivo no usa data-in)
  if (k === 'pshare') { state.profile = { ...state.profile, share: el.checked }; save(); toast(el.checked ? 'Tu progreso es visible en la Arena' : 'Tu progreso ya no es visible'); }
  else if (k === 'ppush') { el.disabled = true; (el.checked ? pushEnable() : pushDisable()).finally(() => render(true)); }
  else if (k === 'startday') { ui.startDay = +el.value; render(true); }
  else if (k === 'progex') { ui.exId = el.value; render(true); }
  else if (k === 'gmeasure') { const l = latestBody(el.value); const b = $('#g_b', $('#modal')); if (b) b.value = l ? l.value : ''; }
  else if (k === 'gmode') {
    const m = el.value, box = $('#g_runf', $('#modal'));
    box.innerHTML = m === 'time'
      ? `<div class="grid2"><div><label>Distancia (km)</label><input id="g_km" type="text" inputmode="decimal" autocomplete="off" value="5"></div><div><label>Tiempo máx (min:seg)</label><div class="grid2"><input id="g_min" type="number" placeholder="min"><input id="g_sec" type="number" placeholder="seg" max="59"></div></div></div>`
      : `<label>Kilómetros</label><input id="g_t" type="text" inputmode="decimal" autocomplete="off">`;
  }
  if (el.id === 'impfile') {
    const f = el.files[0]; if (!f) return;
    if (f.size > 5e6) { el.value = ''; return toast('El archivo es demasiado grande para ser un respaldo'); }
    f.text().then(t => {
      const d = JSON.parse(t); if (!d || typeof d !== 'object' || !Array.isArray(d.sessions)) throw new Error('formato');
      const clean = sanitizeState(d);
      if (!confirm(`El respaldo tiene ${clean.sessions.length} entrenamientos, ${clean.runs.length} carreras, ${clean.walks.length} caminatas, ${clean.matches.length} partidos y ${clean.goals.length} campañas. Esto reemplaza tus datos actuales. ¿Continuar?`)) return;
      const owner = state.owner; state = clean; state.owner = owner; save(); toast('Respaldo restaurado'); render();
    }).catch(() => toast('Archivo de respaldo inválido')).finally(() => { el.value = ''; });
  }
});
window.addEventListener('hashchange', () => render());
$('#rankChip').addEventListener('click', () => { location.hash = '#/foro'; });
$('#gear').addEventListener('click', () => { location.hash = '#/ajustes'; });
window.addEventListener('online', () => { if (sb && user) pushRemote(); });

window.addEventListener('error', ev => { dbg('error', ev.message); });
window.addEventListener('unhandledrejection', ev => { dbg('rechazo', ev.reason); ev.preventDefault(); });

/* ---------- Avisos: notificación cuando alguien empieza a entrenar ---------- */
const PUSH_LS = 'imperium.push';
const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const pushOn = () => { try { return !!user && pushSupported() && localStorage.getItem(PUSH_LS) === user.id && Notification.permission === 'granted'; } catch { return false; } };
const b64u = s => { const r = atob((s + '='.repeat((4 - s.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, c => c.charCodeAt(0)); };
function pushHint() {
  if (!pushSupported()) return isIOS() ? 'En iPhone los avisos funcionan con la app instalada: Compartir → Agregar a pantalla de inicio (iOS 16.4 o más nuevo).' : 'Este navegador no permite avisos.';
  if (isIOS() && !isStandalone()) return 'En iPhone, primero instalá la app: Compartir → Agregar a pantalla de inicio. Después activá los avisos desde la app instalada.';
  if (Notification.permission === 'denied') return 'Bloqueaste los avisos en el navegador. Para activarlos, permitilos en la configuración del sitio.';
  return pushOn() ? 'Listo: te avisamos en este dispositivo.' : 'Se activa solo en este dispositivo.';
}
const pushFnError = e => e?.context?.status === 404 ? 'La función de avisos todavía no está instalada en Supabase (ver docs/AVISOS.md).' : 'No se pudo activar. Revisá tu conexión e intentá de nuevo.';
async function pushEnable() {
  if (!pushSupported() || (isIOS() && !isStandalone())) return toast(pushHint(), 6000);
  try {
    const perm = await Notification.requestPermission(); if (perm !== 'granted') return toast('No diste permiso para los avisos');
    const { data, error } = await sb.functions.invoke('avisar', { body: { accion: 'clave' } });
    if (error || typeof data?.key !== 'string') throw error || new Error('clave');
    const reg = await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(data.key) });
    const j = sub.toJSON();
    const { error: e2 } = await sb.from('push_subs').upsert({ user_id: user.id, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }, { onConflict: 'user_id,endpoint' });
    if (e2) throw e2;
    localStorage.setItem(PUSH_LS, user.id); toast('Avisos activados');
  } catch (e) { dbg('push', e); toast(pushFnError(e), 6000); }
}
async function pushDisable() {
  try {
    const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
    if (sub) { await sb.from('push_subs').delete().eq('user_id', user.id).eq('endpoint', sub.endpoint); await sub.unsubscribe(); }
  } catch (e) { dbg('push', e); }
  try { localStorage.removeItem(PUSH_LS); } catch { /* sin almacenamiento */ }
  toast('Avisos desactivados');
}
// Al empezar un entrenamiento se le avisa al resto (la función decide a quién y respeta el límite de un aviso cada 20 minutos).
function notifyStart() {
  if (!sb || !user || state.profile?.share === false || !state.active || state.active.edit) return;
  try { Promise.resolve(sb.functions.invoke('avisar', { body: { accion: 'empezo', nombre: SAN.str(state.active.name, 40) } })).catch(() => { }); } catch { /* sin función de avisos: no pasa nada */ }
}

/* ---------- Arranque ---------- */
async function boot() {
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').catch(() => { });
    navigator.serviceWorker.addEventListener('message', ev => { if (typeof ev.data?.go === 'string' && /^#\/[a-z]+$/.test(ev.data.go)) location.hash = ev.data.go; }); // tocar el aviso abre la Arena
    // Cuando hay una versión nueva, la app se recarga sola (salvo que estés cargando algo).
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || ui.reloading) return;
      if (!$('#modal').classList.contains('hidden') || state.active) return toast('Hay una versión nueva: cerrá y abrí la app para actualizar', 6000);
      ui.reloading = true; location.reload();
    });
  }
  loadState();
  Motion.buildNav(TABS);
  if (window.Chart) { Chart.defaults.color = '#8C8C8C'; Chart.defaults.font.family = 'Archivo, system-ui, sans-serif'; Chart.defaults.font.size = 12; Chart.defaults.borderColor = GRID; Chart.defaults.scale.border = { display: false }; Chart.defaults.plugins.legend.labels.usePointStyle = true; Chart.defaults.plugins.legend.labels.pointStyleWidth = 10; Chart.defaults.plugins.tooltip.backgroundColor = '#202020'; Chart.defaults.plugins.tooltip.borderColor = '#2a2a2a'; Chart.defaults.plugins.tooltip.borderWidth = 1; Chart.defaults.plugins.tooltip.padding = 10; Chart.defaults.plugins.tooltip.cornerRadius = 8; Chart.defaults.elements.point.radius = 2.5; }
  if (CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY && window.supabase) {
    sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
    try { const { data } = await sb.auth.getSession(); user = data.session?.user || null; } catch { user = null; }
    sb.auth.onAuthStateChange((_e, s) => { user = s?.user || null; });
  }
  render();
  if (user) { await initialSync(); render(true); }
  else if (sb) { history.replaceState({}, '', location.pathname + location.hash); }
  if (state.active) { /* sesión en curso restaurada */ }
}
boot();
})();
