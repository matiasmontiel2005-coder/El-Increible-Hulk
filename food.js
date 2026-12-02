/* Comida: cálculo de la meta diaria, ajuste con datos reales y tabla de alimentos.
   Funciones puras (sin tocar la pantalla) para poder probarlas solas. Se exponen en window.Food. */
(function (root) {
  'use strict';

  // Valores cada 100 g (kcal, proteína, carbohidratos, grasas), redondeados de USDA FoodData Central.
  // u = porción típica en gramos para sugerir.
  const FOODS = [
    ['Pechuga de pollo a la plancha', 165, 31, 0, 3.6, 150], ['Pollo al horno con piel', 239, 27, 0, 14, 200],
    ['Carne vacuna magra (nalga, cuadril)', 187, 29, 0, 7.5, 180], ['Asado (tira)', 330, 24, 0, 26, 250],
    ['Carne picada común', 254, 26, 0, 17, 150], ['Milanesa de carne al horno', 230, 22, 12, 10, 150],
    ['Merluza al horno', 90, 19, 0, 1.3, 180], ['Atún al natural (lata)', 116, 26, 0, 1, 120],
    ['Huevo entero', 143, 12.6, 0.7, 9.5, 50], ['Clara de huevo', 52, 11, 0.7, 0.2, 33],
    ['Arroz blanco cocido', 130, 2.7, 28, 0.3, 200], ['Fideos cocidos', 158, 5.8, 31, 0.9, 220],
    ['Papa hervida', 87, 1.9, 20, 0.1, 200], ['Batata al horno', 90, 2, 21, 0.2, 200],
    ['Pan francés', 274, 9, 55, 2, 60], ['Pan integral', 252, 12, 43, 3.5, 60],
    ['Avena', 389, 17, 66, 7, 40], ['Lentejas cocidas', 116, 9, 20, 0.4, 200],
    ['Garbanzos cocidos', 164, 9, 27, 2.6, 150], ['Ensalada de lechuga y tomate', 17, 0.9, 3.3, 0.2, 150],
    ['Verduras al vapor (mix)', 45, 2.5, 8, 0.4, 200], ['Palta', 160, 2, 8.5, 14.7, 70],
    ['Banana', 89, 1.1, 23, 0.3, 120], ['Manzana', 52, 0.3, 14, 0.2, 180],
    ['Naranja', 47, 0.9, 12, 0.1, 180], ['Leche descremada', 35, 3.4, 5, 0.1, 250],
    ['Leche entera', 61, 3.2, 4.8, 3.3, 250], ['Yogur natural descremado', 56, 5.7, 7.7, 0.2, 200],
    ['Queso cremoso', 300, 20, 2, 24, 30], ['Queso rallado', 431, 38, 4, 29, 10],
    ['Dulce de leche', 315, 6.8, 55, 7.4, 20], ['Aceite (oliva, girasol)', 884, 0, 0, 100, 10],
    ['Manteca', 717, 0.9, 0.1, 81, 10], ['Maní', 567, 26, 16, 49, 30],
    ['Almendras', 579, 21, 22, 50, 30], ['Pizza muzzarella (porción)', 266, 11, 33, 10, 120],
    ['Empanada de carne al horno', 280, 11, 28, 14, 90], ['Hamburguesa con pan', 254, 13, 25, 11, 220],
    ['Proteína en polvo (whey)', 390, 78, 8, 6, 30], ['Gaseosa común', 42, 0, 10.6, 0, 350]
  ].map(([name, kcal, p, c, f, u]) => ({ name, kcal, p, c, f, u }));

  const ACT = { baja: 1.375, media: 1.55, alta: 1.725 };
  const ACT_TXT = { baja: 'Trabajo sentado, pocos pasos. Ya cuenta 2 o 3 entrenos por semana.', media: 'De pie buena parte del día o 4 a 5 entrenos por semana.', alta: 'Trabajo físico o entrenás casi todos los días, fuerte.' };
  const GOAL = { bajar: -0.005, mantener: 0, ganar: 0.0025 }; // fracción del peso por semana
  const GOAL_TXT = { bajar: 'Bajar grasa', mantener: 'Mantener', ganar: 'Ganar músculo' };
  const KCAL_KG = 7700;

  const num = (v, a, b) => { const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) && n >= a && n <= b ? n : null; };

  // Perfil válido o null.
  function sanNutri(n) {
    if (!n || typeof n !== 'object') return null;
    const o = {
      sex: n.sex === 'f' ? 'f' : n.sex === 'm' ? 'm' : null,
      age: num(n.age, 14, 99), cm: num(n.cm, 120, 230),
      act: Object.hasOwn(ACT, n.act) ? n.act : null, goal: Object.hasOwn(GOAL, n.goal) ? n.goal : null
    };
    if (!o.sex || o.age == null || o.cm == null || !o.act || !o.goal) return null;
    o.age = Math.round(o.age); o.cm = Math.round(o.cm);
    return o;
  }

  // Mifflin-St Jeor (Frankenfield et al., 2005), factor de actividad y ritmo semanal.
  function target(n, kg) {
    const p = sanNutri(n); kg = num(kg, 30, 300); if (!p || kg == null) return null;
    const bmr = 10 * kg + 6.25 * p.cm - 5 * p.age + (p.sex === 'm' ? 5 : -161);
    const tdee = bmr * ACT[p.act];
    return fromTdee(p, kg, tdee, bmr);
  }
  function fromTdee(p, kg, tdee, bmr) {
    const rate = GOAL[p.goal] * kg; // kg por semana
    const floor = p.sex === 'm' ? 1500 : 1200;
    const kcal = Math.max(floor, Math.round((tdee + rate * KCAL_KG / 7) / 10) * 10);
    const prot = Math.round(1.8 * kg);                 // Morton et al., 2018: 1,6 g/kg (hasta ~2,2)
    const fat = Math.round(kcal * 0.25 / 9);
    const carb = Math.max(0, Math.round((kcal - prot * 4 - fat * 9) / 4));
    return { bmr: Math.round(bmr), tdee: Math.round(tdee), kcal, p: prot, c: carb, f: fat, rate: Math.round(rate * 100) / 100, floor };
  }

  const dnum = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };

  // Ajuste con datos reales: compara lo comido con cómo se movió el peso (idea de MacroFactor).
  // food: [{date,kcal}], weights: [{date,value}], tdeeF: gasto según fórmula, hoy: 'YYYY-MM-DD'.
  function adapt(food, weights, tdeeF, hoy) {
    const t = dnum(hoy), from = t - 28;
    const byDay = new Map();
    for (const e of food || []) { const d = dnum(e.date); if (d > from && d < t) byDay.set(e.date, (byDay.get(e.date) || 0) + (+e.kcal || 0)); }
    const days = [...byDay.values()].filter(k => k >= 500); // días casi vacíos = carga incompleta
    const ws = (weights || []).map(w => ({ x: dnum(w.date), y: +w.value })).filter(w => w.x > from && w.x <= t && Number.isFinite(w.y));
    const span = ws.length ? Math.max(...ws.map(w => w.x)) - Math.min(...ws.map(w => w.x)) : 0;
    if (days.length < 14 || ws.length < 3 || span < 10) return { tdee: tdeeF, adjusted: false, days: days.length, weighs: ws.length };
    const mx = ws.reduce((a, w) => a + w.x, 0) / ws.length, my = ws.reduce((a, w) => a + w.y, 0) / ws.length;
    const slope = ws.reduce((a, w) => a + (w.x - mx) * (w.y - my), 0) / ws.reduce((a, w) => a + (w.x - mx) ** 2, 0); // kg por día
    const avg = days.reduce((a, k) => a + k, 0) / days.length;
    const obs = Math.min(tdeeF * 1.25, Math.max(tdeeF * 0.75, avg - slope * KCAL_KG));
    const w = Math.min(0.8, days.length / 21 * 0.8);
    return { tdee: Math.round(tdeeF * (1 - w) + obs * w), adjusted: true, obs: Math.round(obs), days: days.length, weighs: ws.length, slopeWeek: Math.round(slope * 7 * 100) / 100 };
  }

  // Registro de comidas saneado.
  const ID_RE = /^[A-Za-z0-9_-]{1,40}$/, DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  function sanFood(arr) {
    if (!Array.isArray(arr)) return [];
    return arr.slice(0, 20000).map(e => {
      if (!e || typeof e !== 'object' || !ID_RE.test(e.id || '') || !DATE_RE.test(e.date || '')) return null;
      const name = typeof e.name === 'string' ? e.name.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 60) : '';
      const kcal = num(e.kcal, 0, 5000); if (!name || kcal == null) return null;
      return { id: e.id, date: e.date, t: num(e.t, 0, 4e12) ?? 0, name, kcal: Math.round(kcal),
        p: Math.round((num(e.p, 0, 500) ?? 0) * 10) / 10, c: Math.round((num(e.c, 0, 1000) ?? 0) * 10) / 10, f: Math.round((num(e.f, 0, 500) ?? 0) * 10) / 10,
        g: num(e.g, 0, 5000) == null ? null : Math.round(num(e.g, 0, 5000)), src: ['foto', 'tabla', 'mano'].includes(e.src) ? e.src : 'mano' };
    }).filter(Boolean);
  }

  // Escala un alimento estimado a otros gramos (las kcal y macros cambian en proporción).
  function scale(it, g) {
    const base = it.g0 || it.g || 0; g = num(g, 0, 5000) ?? 0;
    if (!base) return { ...it, g };
    const k = g / base;
    return { ...it, g, kcal: Math.round(it.kcal0 * k), p: Math.round(it.p0 * k * 10) / 10, c: Math.round(it.c0 * k * 10) / 10, f: Math.round(it.f0 * k * 10) / 10 };
  }

  // Achica la foto a 1024 px como máximo y la devuelve en JPEG base64 (sin el prefijo data:).
  function shrink(file, max = 1024, q = 0.82) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        res(c.toDataURL('image/jpeg', q).split(',')[1]);
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('imagen')); };
      img.src = url;
    });
  }

  root.Food = { FOODS, ACT, ACT_TXT, GOAL, GOAL_TXT, sanNutri, target, fromTdee, adapt, sanFood, scale, shrink };
})(typeof window !== 'undefined' ? window : globalThis);
