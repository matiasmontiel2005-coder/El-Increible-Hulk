/* Guía de ejercicios: texto (músculos, cómo se hace) y una figura animada que muestra la técnica.
   La figura es un esqueleto de palitos: se arma con huesos de largo fijo (cinemática directa/inversa), así los brazos
   y piernas no se "estiran" al moverse. Cada ejercicio usa un patrón de movimiento (PAT). Se expone en window.Ejer. */
(function (root) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const TR = 46, UA = 27, FA = 25, TH = 40, SH = 38, FT = 11, NECK = 17, FLOOR = 176;
  const rad = d => d * Math.PI / 180, dir = d => [Math.sin(rad(d)), Math.cos(rad(d))];
  const add = (p, v, l) => [p[0] + v[0] * l, p[1] + v[1] * l];
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

  // Dos huesos hasta un objetivo: devuelve [codo/rodilla, mano/pie]. s = +1/-1 elige hacia qué lado se dobla.
  function ik(P, T, l1, l2, s) {
    const dx = T[0] - P[0], dy = T[1] - P[1], d = Math.hypot(dx, dy) || 1e-6;
    const dd = Math.min(l1 + l2 - 0.01, Math.max(Math.abs(l1 - l2) + 0.01, d)), ux = dx / d, uy = dy / d;
    const a = (l1 * l1 - l2 * l2 + dd * dd) / (2 * dd), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    return [[P[0] + ux * a - uy * h * s, P[1] + uy * a + ux * h * s], [P[0] + ux * dd, P[1] + uy * dd]];
  }
  const limb = (root, p, k, l1, l2, fk1, fk2, bend, rel) => { // FK por ángulos, IK por objetivo absoluto o relativo
    if (p[k]) return ik(root, p[k], l1, l2, p[bend] || 1);
    if (rel && p[rel]) return ik(root, [root[0] + p[rel][0], root[1] + p[rel][1]], l1, l2, p[bend] || 1);
    const e = add(root, dir(p[fk1] || 0), l1); return [e, add(e, dir(p[fk2] || 0), l2)];
  };
  // Articulaciones de una pose (vista de costado)
  function solveSide(p) {
    const hip = [p.hx, p.hy], sho = add(hip, dir(p.tr), TR), head = add(sho, dir(p.hd == null ? p.tr : p.hd), NECK);
    const J = { p: hip, s: sho, hd: head };
    [J.e, J.h] = limb(sho, p, 'hand', UA, FA, 'ua', 'fa', 'eb', 'hr');
    [J.k, J.a] = limb(hip, p, 'foot', TH, SH, 'th', 'sh', 'kb');
    J.t = add(J.a, dir(p.ft == null ? 90 : p.ft), FT);
    if (p.hand2 || p.hr2 || p.ua2 != null) { const q = { hand: p.hand2, hr: p.hr2, ua: p.ua2, fa: p.fa2, eb: p.eb2 || p.eb }; [J.e2, J.h2] = limb(sho, q, 'hand', UA, FA, 'ua', 'fa', 'eb', 'hr'); }
    if (p.foot2 || p.th2 != null) { const q = { foot: p.foot2, th: p.th2, sh: p.sh2, kb: p.kb2 || p.kb }; [J.k2, J.a2] = limb(hip, q, 'foot', TH, SH, 'th', 'sh', 'kb'); J.t2 = add(J.a2, dir(p.ft2 == null ? 90 : p.ft2), FT); }
    return J;
  }
  // Vista de frente (o desde arriba si la persona está acostada): brazos y piernas simétricos
  function solveFront(p) {
    const cx = 120, sy = 52 + (p.sy || 0), hy = 98, SW = 22 + (p.sw || 0), HW = 11;
    const J = { hd: [cx, sy - 17], s: [cx, sy], sl: [cx - SW, sy], sr: [cx + SW, sy], pl: [cx - HW, hy], pr: [cx + HW, hy] };
    const arm = (side) => { const S = side < 0 ? J.sl : J.sr, t = p[side < 0 ? 'hl' : 'hr'], rel = p[side < 0 ? 'rl' : 'rr'];
      const T = t || [S[0] + side * rel[0], S[1] + rel[1]]; return ik(S, T, UA, FA, -side * (p.eb || 1)); };
    [J.el, J.hl] = arm(-1); [J.er, J.hr] = arm(1);
    const leg = (side) => { const Pp = side < 0 ? J.pl : J.pr, lg = p[side < 0 ? 'lgl' : 'lgr'] || 0; const k = add(Pp, [side * Math.sin(rad(lg)), Math.cos(rad(lg))], TH); return [k, add(k, [side * Math.sin(rad(lg)), Math.cos(rad(lg))], SH)]; };
    [J.kl, J.al] = leg(-1); [J.kr, J.ar] = leg(1);
    return J;
  }
  const P = o => Object.assign({ hx: 120, hy: 98, tr: 180, ft: 90 }, o);
  const F = o => o;

  /* ---------- Patrones de movimiento ----------
     k: poses clave · seq: orden en que se recorren (vuelve al primero) · t: ms de cada tramo · hold: pausa en cada pose
     scen: escenario fijo · props: objetos que se mueven con el cuerpo · blobs: zona del músculo que trabaja (articulación, radio) */
  const bench = (x, y, w) => [['rect', x, y, w, 8, '#2f2f2f'], ['rect', x + 10, y + 8, 6, FLOOR - y - 8, '#2f2f2f'], ['rect', x + w - 16, y + 8, 6, FLOOR - y - 8, '#2f2f2f']];
  const lying = { hx: 130, hy: 130, tr: 270, hd: 270, foot: [168, 176], kb: -1 };
  const PAT = {};
  PAT.press = { view: 'side', scen: bench(55, 138, 112), props: [['plate', 'h']], blobs: [['s', 17]],
    k: [P({ ...lying, hand: [90, 80], eb: 1 }), P({ ...lying, hand: [98, 112], eb: 1 })] };
  PAT.press_decl = { view: 'side', scen: [['line', 58, 154, 156, 126, 8, '#2f2f2f'], ['rect', 150, 130, 6, 46, '#2f2f2f'], ['rect', 62, 156, 6, 20, '#2f2f2f']], props: [['plate', 'h']], blobs: [['s', 17]],
    k: [P({ hx: 130, hy: 120, tr: 292, hd: 292, foot: [168, 176], kb: -1, hand: [92, 86], eb: 1 }), P({ hx: 130, hy: 120, tr: 292, hd: 292, foot: [168, 176], kb: -1, hand: [98, 120], eb: 1 })] };
  PAT.press_incline = { view: 'side', scen: [['line', 112, 136, 70, 92, 8, '#2f2f2f'], ['rect', 100, 138, 58, 7, '#2f2f2f'], ['rect', 108, 145, 6, 31, '#2f2f2f']], props: [['db', 'h']], blobs: [['s', 17]],
    k: [P({ hx: 122, hy: 128, tr: 225, hd: 225, foot: [160, 176], kb: -1, hand: [102, 45], eb: 1 }), P({ hx: 122, hy: 128, tr: 225, hd: 225, foot: [160, 176], kb: -1, hand: [106, 92], eb: 1 })] };
  PAT.press_machine = { view: 'side', scen: [['rect', 78, 142, 44, 8, '#2f2f2f'], ['line', 84, 142, 80, 70, 9, '#2f2f2f'], ['rect', 98, 150, 6, 26, '#2f2f2f']], props: [['grip', 'h']], blobs: [['s', 17]],
    k: [P({ hx: 100, hy: 132, tr: 182, foot: [150, 176], kb: -1, hand: [154, 88], eb: 1 }), P({ hx: 100, hy: 132, tr: 182, foot: [150, 176], kb: -1, hand: [116, 98], eb: 1 })] };
  PAT.fly = { view: 'front', scen: [['rect', 104, 30, 32, 112, '#2a2a2a']], props: [['dbF', 'hl'], ['dbF', 'hr']], blobs: [['s', 20]],
    k: [F({ hl: [112, 70], hr: [128, 70], eb: 1 }), F({ hl: [48, 60], hr: [192, 60], eb: 1 })], hint: 'Vista desde arriba' };
  PAT.cross = { view: 'front', scen: [], props: [['cableF', [26, -6], 'hl'], ['cableF', [214, -6], 'hr'], ['dbF', 'hl'], ['dbF', 'hr']], blobs: [['s', 20]],
    k: [F({ hl: [50, 40], hr: [190, 40], eb: 1 }), F({ hl: [126, 104], hr: [114, 104], eb: 1 })] };
  PAT.dip = { view: 'side', scen: [['rect', 70, 100, 90, 5, '#2f2f2f'], ['rect', 72, 100, 4, 76, '#2f2f2f'], ['rect', 152, 100, 4, 76, '#2f2f2f']], props: [], blobs: [['s', 16], ['m:ua', 12]],
    k: [P({ hx: 112, hy: 94, tr: 180, hd: 180, hand: [123, 99], eb: 1, th: -10, sh: -70 }), P({ hx: 112, hy: 122, tr: 172, hd: 172, hand: [123, 99], eb: 1, th: -10, sh: -70 })] };
  PAT.bench_dip = { view: 'side', scen: bench(66, 135, 74), props: [], blobs: [['m:ua', 13]],
    k: [P({ hx: 106, hy: 129, tr: 192, hand: [86, 135], eb: 1, foot: [160, 176], kb: -1 }), P({ hx: 106, hy: 157, tr: 192, hand: [86, 135], eb: 1, foot: [160, 176], kb: -1 })] };
  PAT.pushup = { view: 'side', scen: [], props: [], blobs: [['s', 16]],
    k: [P({ hx: 123, hy: 143, tr: 114, hd: 125, hand: [165, 176], eb: 1, foot: [52, 170], kb: 1, ft: 30 }), P({ hx: 119, hy: 164, tr: 95, hd: 110, hand: [165, 176], eb: 1, foot: [52, 170], kb: 1, ft: 30 })] };
  PAT.plank = { view: 'side', scen: [], props: [], blobs: [['m:tr', 18]], hold: 700, t: [900, 900],
    k: [P({ hx: 104, hy: 153, tr: 101, hd: 112, hand: [176, 172], eb: 1, foot: [30, 168], kb: 1, ft: 30 }), P({ hx: 104, hy: 150, tr: 101, hd: 112, hand: [176, 172], eb: 1, foot: [30, 168], kb: 1, ft: 30 })] };
  PAT.pullup = { view: 'side', scen: [['rect', 80, 17, 80, 5, '#4a4a4a'], ['rect', 82, 17, 4, 159, '#2f2f2f'], ['rect', 154, 17, 4, 159, '#2f2f2f']], props: [], blobs: [['m:tr', 20]],
    k: [P({ hx: 110, hy: 120, tr: 180, hd: 180, hand: [122, 22], eb: 1, th: -5, sh: -115 }), P({ hx: 110, hy: 84, tr: 180, hd: 172, hand: [122, 22], eb: 1, th: -5, sh: -115 })] };
  PAT.pulldown = { view: 'side', scen: [['rect', 80, 141, 44, 8, '#2f2f2f'], ['rect', 148, 4, 6, 172, '#2f2f2f'], ['rect', 112, 4, 42, 5, '#2f2f2f'], ['circ', 122, 12, 6, 'none', '#777']], props: [['cable', [122, 12], 'h'], ['grip', 'h']], blobs: [['m:tr', 20]],
    k: [P({ hx: 100, hy: 136, tr: 188, hd: 188, th: 82, sh: 0, foot: [142, 176], kb: -1, hand: [120, 44], eb: 1 }), P({ hx: 100, hy: 136, tr: 196, hd: 192, th: 82, foot: [142, 176], kb: -1, hand: [106, 92], eb: 1 })] };
  const rowBase = { hx: 95, hy: 98, tr: 135, hd: 150, foot: [104, 176], kb: -1 };
  PAT.row = { view: 'side', scen: [], props: [['plate', 'h']], blobs: [['m:tr', 18]],
    k: [P({ ...rowBase, hand: [128, 114], eb: 1 }), P({ ...rowBase, hand: [112, 92], eb: 1 })] };
  PAT.row_db = { view: 'side', scen: [['rect', 40, 100, 52, 8, '#2f2f2f'], ['rect', 46, 108, 6, 68, '#2f2f2f'], ['rect', 82, 108, 6, 68, '#2f2f2f']], props: [['db', 'h']], blobs: [['m:tr', 18]],
    k: [P({ ...rowBase, hand: [128, 114], eb: 1, hand2: [74, 98] }), P({ ...rowBase, hand: [112, 92], eb: 1, hand2: [74, 98] })] };
  PAT.row_cable = { view: 'side', scen: [['rect', 85, 148, 40, 6, '#2f2f2f'], ['rect', 156, 150, 6, 26, '#2f2f2f'], ['circ', 232, 116, 5, 'none', '#777']], props: [['cable', [232, 116], 'h'], ['grip', 'h']], blobs: [['m:tr', 20]],
    k: [P({ hx: 100, hy: 140, tr: 163, hd: 165, foot: [158, 170], kb: -1, hand: [158, 112], eb: 1 }), P({ hx: 100, hy: 140, tr: 190, hd: 190, foot: [158, 170], kb: -1, hand: [106, 112], eb: 1 })] };
  PAT.deadlift = { view: 'side', scen: [], props: [['plate', 'h']], blobs: [['p', 16], ['m:tr', 14]],
    k: [P({ hx: 118, hy: 98, tr: 180, hd: 180, foot: [118, 176], kb: -1, hand: [124, 104], eb: -1 }), P({ hx: 78, hy: 128, tr: 110, hd: 140, foot: [112, 176], kb: -1, hand: [121, 166], eb: -1 })] };
  PAT.rdl = { view: 'side', scen: [], props: [['plate', 'h']], blobs: [['m:th', 15], ['p', 14]],
    k: [P({ hx: 118, hy: 98, tr: 180, hd: 180, foot: [118, 176], kb: -1, hand: [124, 104], eb: -1 }), P({ hx: 90, hy: 102, tr: 100, hd: 130, foot: [110, 176], kb: -1, hand: [136, 146], eb: -1 })] };
  PAT.ohp = { view: 'side', scen: [], props: [['plate', 'h']], blobs: [['s', 16]],
    k: [P({ foot: [120, 176], kb: -1, hand: [128, 56], eb: 1 }), P({ foot: [120, 176], kb: -1, hand: [124, 3], eb: 1, hd: 175 })] };
  PAT.ohp_db = { ...PAT.ohp, props: [['db', 'h']] };
  PAT.front_raise = { view: 'side', scen: [], props: [['db', 'h']], blobs: [['s', 15]],
    k: [P({ foot: [120, 176], kb: -1, ua: 10, fa: 6 }), P({ foot: [120, 176], kb: -1, ua: 88, fa: 90 })] };
  PAT.lateral = { view: 'front', scen: [], props: [['dbF', 'hl'], ['dbF', 'hr']], blobs: [['sl', 14], ['sr', 14]],
    k: [F({ rl: [3, 51], rr: [3, 51] }), F({ hl: [46, 54], hr: [194, 54], eb: 1 })] };
  PAT.rear = { view: 'front', scen: [], props: [['dbF', 'hl'], ['dbF', 'hr']], blobs: [['sl', 14], ['sr', 14]], hint: 'Con el torso inclinado hacia adelante',
    k: [F({ sy: 22, hl: [108, 118], hr: [132, 118], eb: 1 }), F({ sy: 22, hl: [44, 76], hr: [196, 76], eb: 1 })] };
  PAT.shrug = { view: 'front', scen: [], props: [['dbF', 'hl'], ['dbF', 'hr']], blobs: [['sl', 14], ['sr', 14]],
    k: [F({ rl: [2, 52], rr: [2, 52] }), F({ sy: -9, rl: [2, 52], rr: [2, 52] })] };
  PAT.face_pull = { view: 'side', scen: [['rect', 224, 10, 6, 166, '#2f2f2f']], props: [['cable', [226, 56], 'h'], ['grip', 'h']], blobs: [['m:tr', 16], ['s', 12]],
    k: [P({ tr: 183, foot: [118, 176], kb: -1, hand: [176, 56], eb: 1 }), P({ tr: 186, foot: [118, 176], kb: -1, hand: [132, 42], eb: 1 })] };
  const curlBase = { foot: [120, 176], kb: -1 };
  PAT.curl = { view: 'side', scen: [], props: [['db', 'h']], blobs: [['m:ua', 12]],
    k: [P({ ...curlBase, ua: 10, fa: 6 }), P({ ...curlBase, ua: 10, fa: 158 })] };
  PAT.curl_bar = { ...PAT.curl, props: [['plate', 'h']] };
  PAT.curl_cable = { ...PAT.curl, scen: [['circ', 196, 170, 5, 'none', '#777']], props: [['cable', [196, 170], 'h'], ['grip', 'h']] };
  PAT.curl_preacher = { view: 'side', scen: [['rect', 78, 140, 44, 8, '#2f2f2f'], ['line', 112, 92, 144, 120, 9, '#3a3a3a'], ['rect', 138, 120, 6, 56, '#2f2f2f'], ['rect', 96, 148, 6, 28, '#2f2f2f']], props: [['db', 'h']], blobs: [['m:ua', 12]],
    k: [P({ hx: 100, hy: 130, tr: 186, th: 86, foot: [142, 176], kb: -1, ua: 62, fa: 70 }), P({ hx: 100, hy: 130, tr: 186, th: 86, foot: [142, 176], kb: -1, ua: 62, fa: 248 })] };
  PAT.pushdown = { view: 'side', scen: [['rect', 150, -10, 6, 186, '#2f2f2f'], ['circ', 153, -4, 6, 'none', '#777']], props: [['cable', [153, -4], 'h'], ['grip', 'h']], blobs: [['m:ua', 12]],
    k: [P({ foot: [120, 176], kb: -1, ua: 8, fa: 100 }), P({ foot: [120, 176], kb: -1, ua: 8, fa: 12 })] };
  PAT.skull = { view: 'side', scen: bench(55, 138, 112), props: [['plate', 'h']], blobs: [['m:ua', 12]],
    k: [P({ ...lying, ua: 178, fa: 180 }), P({ ...lying, ua: 178, fa: 300 })] };
  PAT.kickback = { view: 'side', scen: [], props: [['db', 'h']], blobs: [['m:ua', 12]],
    k: [P({ hx: 100, hy: 98, tr: 120, hd: 150, foot: [105, 176], kb: -1, ua: 285, fa: 0 }), P({ hx: 100, hy: 98, tr: 120, hd: 150, foot: [105, 176], kb: -1, ua: 285, fa: 270 })] };
  PAT.pullover = { view: 'side', scen: bench(55, 138, 112), props: [['db', 'h']], blobs: [['m:tr', 14], ['s', 13]],
    k: [P({ ...lying, ua: 180, fa: 180 }), P({ ...lying, ua: 270, fa: 285 })] };
  PAT.squat = { view: 'side', scen: [], props: [['plate', 'h']], blobs: [['m:th', 16], ['p', 14]],
    k: [P({ hx: 110, hy: 98, tr: 180, hd: 180, foot: [110, 176], kb: -1, hr: [-3, -3], eb: 1 }), P({ hx: 86, hy: 134, tr: 140, hd: 160, foot: [110, 176], kb: -1, hr: [-3, -3], eb: 1 })] };
  PAT.squat_front = { ...PAT.squat, k: [P({ hx: 110, hy: 98, tr: 180, hd: 180, foot: [110, 176], kb: -1, hr: [9, -2], eb: -1 }), P({ hx: 86, hy: 134, tr: 150, hd: 165, foot: [110, 176], kb: -1, hr: [9, -2], eb: -1 })] };
  PAT.leg_press = { view: 'side', scen: [['line', 100, 144, 52, 94, 9, '#2f2f2f'], ['rect', 84, 144, 40, 7, '#2f2f2f'], ['line', 120, 170, 196, 66, 4, '#2f2f2f']], props: [['sled', 'a']], blobs: [['m:th', 16], ['p', 13]],
    k: [P({ hx: 92, hy: 134, tr: 226, hd: 226, foot: [160, 100], kb: -1, hand: [100, 128], eb: 1 }), P({ hx: 92, hy: 134, tr: 226, hd: 226, foot: [126, 108], kb: -1, hand: [100, 128], eb: 1 })] };
  PAT.lunge = { view: 'side', scen: [], props: [['db', 'h']], blobs: [['m:th', 16], ['p', 13]],
    k: [P({ hx: 113, hy: 103, tr: 180, foot: [140, 176], kb: -1, foot2: [86, 176], kb2: -1, ua: 8, fa: 4 }), P({ hx: 113, hy: 142, tr: 180, foot: [140, 176], kb: -1, foot2: [86, 176], kb2: -1, ua: 8, fa: 4 })] };
  PAT.bulgara = { view: 'side', scen: [['rect', 40, 142, 40, 7, '#2f2f2f'], ['rect', 48, 149, 6, 27, '#2f2f2f']], props: [['db', 'h']], blobs: [['m:th', 16], ['p', 13]],
    k: [P({ hx: 112, hy: 102, tr: 180, foot: [132, 176], kb: -1, foot2: [66, 140], kb2: -1, ua: 8, fa: 4 }), P({ hx: 108, hy: 140, tr: 176, foot: [132, 176], kb: -1, foot2: [66, 140], kb2: -1, ua: 8, fa: 4 })] };
  PAT.leg_ext = { view: 'side', scen: [['rect', 68, 138, 52, 8, '#2f2f2f'], ['line', 72, 138, 62, 70, 9, '#2f2f2f'], ['rect', 94, 146, 6, 30, '#2f2f2f']], props: [['pad', 'a']], blobs: [['m:th', 16]],
    k: [P({ hx: 90, hy: 130, tr: 184, th: 88, sh: 4, hand: [100, 128], eb: -1 }), P({ hx: 90, hy: 130, tr: 184, th: 88, sh: 84, hand: [100, 128], eb: -1 })] };
  PAT.leg_curl = { view: 'side', scen: [['rect', 46, 134, 140, 8, '#2f2f2f'], ['rect', 56, 142, 6, 34, '#2f2f2f'], ['rect', 168, 142, 6, 34, '#2f2f2f']], props: [['pad', 'a']], blobs: [['m:th', 15]],
    k: [P({ hx: 134, hy: 126, tr: 270, hd: 262, th: 90, sh: 92, hand: [60, 128], eb: 1 }), P({ hx: 134, hy: 126, tr: 270, hd: 262, th: 90, sh: 232, hand: [60, 128], eb: 1 })] };
  PAT.calf = { view: 'side', scen: [['rect', 92, 168, 46, 8, '#2f2f2f']], props: [['db', 'h']], blobs: [['m:sh', 11]],
    k: [P({ hy: 94, th: 0, sh: 0, ft: 100, ua: 8, fa: 4 }), P({ hy: 84, th: 0, sh: 0, ft: 150, ua: 8, fa: 4 })] };
  PAT.hip_thrust = { view: 'side', scen: bench(34, 140, 64), props: [['plate', 'p']], blobs: [['p', 17]],
    k: [P({ hx: 110, hy: 160, tr: 237, hd: 237, foot: [152, 176], kb: -1, hand: [108, 156], eb: 1 }), P({ hx: 113, hy: 128, tr: 278, hd: 262, foot: [152, 176], kb: -1, hand: [112, 124], eb: 1 })] };
  PAT.glute_kick = { view: 'side', scen: [], props: [], blobs: [['p', 16]],
    k: [P({ hx: 104, hy: 124, tr: 90, hd: 110, hand: [150, 176], eb: -1, th: 0, sh: 270, th2: 0, sh2: 270, ft: 180, ft2: 180 }), P({ hx: 104, hy: 124, tr: 90, hd: 110, hand: [150, 176], eb: -1, th: 258, sh: 266, th2: 0, sh2: 270, ft: 180, ft2: 180 })] };
  PAT.cable_crunch = { view: 'side', scen: [['rect', 150, -10, 6, 186, '#2f2f2f'], ['circ', 153, -4, 6, 'none', '#777']], props: [['cable', [153, -4], 'h'], ['grip', 'h']], blobs: [['m:tr', 18]],
    k: [P({ hx: 110, hy: 132, tr: 172, hd: 172, th: 0, sh: 270, ft: 180, hr: [6, -8], eb: -1 }), P({ hx: 110, hy: 132, tr: 108, hd: 100, th: 0, sh: 270, ft: 180, hr: [6, -8], eb: -1 })] };
  PAT.leg_raise = { view: 'side', scen: [], props: [], blobs: [['m:th', 15], ['p', 12]],
    k: [P({ hx: 112, hy: 168, tr: 270, hd: 270, th: 180, sh: 180, hand: [98, 172], eb: 1 }), P({ hx: 112, hy: 168, tr: 270, hd: 270, th: 104, sh: 104, hand: [98, 172], eb: 1 })] };
  PAT.ab_wheel = { view: 'side', scen: [], props: [['wheel', 'h']], blobs: [['m:tr', 18]],
    k: [P({ hx: 96, hy: 134, tr: 130, hd: 150, th: 0, sh: 270, ft: 180, hand: [128, 166], eb: -1 }), P({ hx: 112, hy: 148, tr: 92, hd: 100, th: 335, sh: 270, ft: 180, hand: [206, 170], eb: -1 })] };
  PAT.twist = { view: 'side', scen: [], props: [['ball', 'h']], blobs: [['m:tr', 16]],
    k: [P({ hx: 100, hy: 164, tr: 225, hd: 225, th: 112, sh: 98, hand: [108, 138], eb: 1 }), P({ hx: 100, hy: 164, tr: 225, hd: 225, th: 112, sh: 98, hand: [128, 132], eb: 1 })] };
  PAT.burpee = { view: 'side', scen: [], props: [], blobs: [['p', 14]], seq: [0, 1, 2, 1, 3], t: [450, 380, 380, 380, 420], hold: 150,
    k: [P({ foot: [120, 176], kb: -1, hr: [6, 51], eb: -1 }),
      P({ hx: 96, hy: 146, tr: 115, hd: 130, foot: [114, 176], kb: -1, hand: [150, 176], eb: 1 }),
      P({ hx: 123, hy: 143, tr: 114, hd: 125, hand: [165, 176], eb: 1, foot: [52, 170], kb: 1, ft: 30 }),
      P({ hy: 70, foot: [120, 152], kb: -1, hr: [6, -52], eb: 1, hd: 175 })] };
  PAT.kb_swing = { view: 'side', scen: [], props: [['kb', 'h']], blobs: [['p', 15], ['m:th', 13]], t: [500, 700], hold: 100,
    k: [P({ hx: 90, hy: 106, tr: 120, hd: 150, foot: [116, 176], kb: -1, hand: [112, 128], eb: -1 }), P({ hx: 118, hy: 98, tr: 180, hd: 180, foot: [116, 176], kb: -1, hand: [172, 56], eb: -1 })] };
  PAT.farmer = { view: 'side', scen: [], props: [['db', 'h']], blobs: [['m:fa', 10]], t: [420, 420], hold: 0,
    k: [P({ hy: 100, foot: [138, 176], kb: -1, foot2: [102, 176], kb2: -1, hr: [5, 51], eb: -1 }), P({ hy: 100, foot: [102, 176], kb: -1, foot2: [138, 176], kb2: -1, hr: [5, 51], eb: -1 })] };
  PAT.ropes = { view: 'side', scen: [['circ', 236, 90, 4, '#777', '#777']], props: [['rope', [236, 90], 'h'], ['rope', [236, 90], 'h2']], blobs: [['s', 15]], t: [330, 330], hold: 0,
    k: [P({ hx: 108, hy: 112, tr: 166, hd: 170, foot: [112, 176], kb: -1, hand: [160, 70], eb: 1, hand2: [160, 108], eb2: 1 }), P({ hx: 108, hy: 112, tr: 166, hd: 170, foot: [112, 176], kb: -1, hand: [160, 108], eb: 1, hand2: [160, 70], eb2: 1 })] };
  PAT.abduction = { view: 'front', scen: [], props: [], blobs: [['pr', 16]], hint: 'Pierna hacia afuera, contra la resistencia',
    k: [F({ rl: [14, 40], rr: [14, 40], lgr: 0 }), F({ rl: [14, 40], rr: [14, 40], lgr: 32 })] };

  /* ---------- Dibujo y animación ---------- */
  const el = (n, a, parent) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (parent) parent.appendChild(e); return e; };
  const lerp = (a, b, t) => (typeof a === 'number' ? a + (b - a) * t : Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], t)) : a);
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const DISC = /^(eb|kb)2?$/;
  function mix(a, b, t) { const o = {}; for (const k in a) o[k] = DISC.test(k) ? (t < .5 ? a[k] : (b[k] != null ? b[k] : a[k])) : (k in b) && typeof a[k] !== 'string' && a[k] != null ? lerp(a[k], b[k], t) : a[k]; for (const k in b) if (!(k in o)) o[k] = b[k]; return o; }

  const COL = { bone: '#E6E6E6', far: '#6f6f6f', acc: '#FF5C22' };
  function build(key) {
    const pat = PAT[key]; const svg = el('svg', { viewBox: pat.view === 'front' ? '0 -10 240 200' : '0 -10 240 200', class: 'ej-svg', role: 'img', 'aria-hidden': 'true' });
    el('rect', { x: 10, y: pat.view === 'front' ? 600 : FLOOR + 6, width: 220, height: 2, fill: '#2a2a2a', rx: 1 }, svg);
    for (const s of pat.scen) {
      if (s[0] === 'rect') el('rect', { x: s[1], y: s[2], width: s[3], height: s[4], fill: s[5], rx: 2 }, svg);
      else if (s[0] === 'line') el('line', { x1: s[1], y1: s[2], x2: s[3], y2: s[4], stroke: s[6], 'stroke-width': s[5], 'stroke-linecap': 'round' }, svg);
      else if (s[0] === 'circ') el('circle', { cx: s[1], cy: s[2], r: s[3], fill: s[4], stroke: s[5], 'stroke-width': 1.5 }, svg);
    }
    const g = { blobs: (pat.blobs || []).map(() => el('circle', { fill: COL.acc, opacity: .0, class: 'ej-blob' }, svg)) };
    const line = (cls, c, w) => el('line', { stroke: c, 'stroke-width': w, 'stroke-linecap': 'round', class: cls }, svg);
    g.far = ['uaF', 'faF', 'thF', 'shF', 'ftF'].map(c => line(c, COL.far, 5)); g.far.forEach(l => l.style.display = 'none');
    g.trunk = line('tr', COL.bone, 9);
    g.near = ['ua', 'fa', 'th', 'sh', 'ft'].map(c => line(c, COL.bone, 5.5));
    g.head = el('circle', { r: 9, fill: '#161616', stroke: COL.bone, 'stroke-width': 3 }, svg);
    g.props = (pat.props || []).map(p => {
      const t = p[0]; if (t === 'plate') return el('g', {}, svg);
      return el('g', {}, svg);
    });
    (pat.props || []).forEach((p, i) => {
      const gg = g.props[i], t = p[0];
      if (t === 'plate') { el('circle', { r: 9, fill: '#1c1c1c', stroke: COL.acc, 'stroke-width': 3 }, gg); el('circle', { r: 2.5, fill: COL.acc }, gg); }
      else if (t === 'db') el('circle', { r: 6, fill: COL.acc }, gg);
      else if (t === 'dbF') { el('rect', { x: -4, y: -9, width: 8, height: 18, rx: 2, fill: COL.acc }, gg); }
      else if (t === 'grip') el('circle', { r: 3.5, fill: '#fff' }, gg);
      else if (t === 'kb') { el('circle', { r: 9, cy: 4, fill: COL.acc }, gg); el('path', { d: 'M-5 -3 a5 6 0 0 1 10 0', fill: 'none', stroke: COL.acc, 'stroke-width': 2.5 }, gg); }
      else if (t === 'ball') el('circle', { r: 8, fill: 'none', stroke: COL.acc, 'stroke-width': 3 }, gg);
      else if (t === 'wheel') { el('circle', { r: 7, fill: '#1c1c1c', stroke: COL.acc, 'stroke-width': 3 }, gg); }
      else if (t === 'pad') el('rect', { x: -4, y: -6, width: 8, height: 14, rx: 3, fill: COL.acc }, gg);
      else if (t === 'sled') el('line', { x1: -6, y1: -22, x2: 6, y2: 22, stroke: COL.acc, 'stroke-width': 6, 'stroke-linecap': 'round' }, gg);
      else if (t === 'cable' || t === 'cableF' || t === 'rope') { gg.remove(); g.props[i] = el('path', { fill: 'none', stroke: '#8a8a8a', 'stroke-width': 1.6, 'stroke-dasharray': t === 'rope' ? '0' : '3 2' }, svg); }
    });
    g.hint = pat.hint;
    return { svg, g, pat };
  }
  const setLine = (l, a, b) => { if (!a || !b) { l.style.display = 'none'; return; } l.style.display = ''; l.setAttribute('x1', a[0]); l.setAttribute('y1', a[1]); l.setAttribute('x2', b[0]); l.setAttribute('y2', b[1]); };
  function paint(B, pose) {
    const { g, pat } = B, front = pat.view === 'front';
    let J;
    if (front) {
      J = solveFront(pose);
      setLine(g.trunk, J.s, [120, 98]); g.trunk.setAttribute('stroke-width', 9);
      const [ua, fa, th, sh, ft] = g.near, [uaF, faF, thF, shF, ftF] = g.far;
      // 5 líneas "cercanas" = brazo izq (2), pierna izq (2) + torso hombros; 5 lejanas = brazo der (2), pierna der (2) + hombros
      setLine(ua, J.sl, J.el); setLine(fa, J.el, J.hl); setLine(th, J.pl, J.kl); setLine(sh, J.kl, J.al); setLine(ft, J.sl, J.sr);
      setLine(uaF, J.sr, J.er); setLine(faF, J.er, J.hr); setLine(thF, J.pr, J.kr); setLine(shF, J.kr, J.ar); setLine(ftF, J.pl, J.pr);
      [uaF, faF, thF, shF, ftF].forEach(l => l.setAttribute('stroke', COL.bone));
      g.head.setAttribute('cx', J.hd[0]); g.head.setAttribute('cy', J.hd[1]);
      J.h = J.hl; J.hl = J.hl; J.hr = J.hr; J.a = J.al; J.p = J.pl; J.sl = J.sl; J.sr = J.sr; J.pr = J.pr;
    } else {
      J = solveSide(pose);
      setLine(g.trunk, J.p, J.s);
      const [ua, fa, th, sh, ft] = g.near, [uaF, faF, thF, shF, ftF] = g.far;
      setLine(ua, J.s, J.e); setLine(fa, J.e, J.h); setLine(th, J.p, J.k); setLine(sh, J.k, J.a); setLine(ft, J.a, J.t);
      setLine(uaF, J.e2 && J.s, J.e2); setLine(faF, J.e2, J.h2); setLine(thF, J.k2 && J.p, J.k2); setLine(shF, J.k2, J.a2); setLine(ftF, J.a2, J.t2);
      g.head.setAttribute('cx', J.hd[0]); g.head.setAttribute('cy', J.hd[1]);
    }
    (pat.props || []).forEach((p, i) => {
      const t = p[0], node = g.props[i];
      if (t === 'cable' || t === 'cableF' || t === 'rope') { const anchor = p[1], to = J[p[2]] || J.h; if (!to) return; const mx = (anchor[0] + to[0]) / 2, my = (anchor[1] + to[1]) / 2 + (t === 'rope' ? 8 : 0);
        node.setAttribute('d', `M${anchor[0]} ${anchor[1]} Q${mx} ${my} ${to[0]} ${to[1]}`); return; }
      const at = J[p[1]] || J.h; if (at) node.setAttribute('transform', `translate(${at[0]} ${at[1]})` + (t === 'sled' ? ' rotate(-36)' : ''));
    });
    (pat.blobs || []).forEach((b, i) => {
      let at; const n = b[0]; if (n.startsWith('m:')) { const m = { tr: [J.p, J.s], ua: [J.s, J.e], fa: [J.e, J.h], th: [J.p, J.k], sh: [J.k, J.a] }[n.slice(2)]; at = m && mid(m[0], m[1]); } else at = J[n];
      if (!at) return; const c = g.blobs[i]; c.setAttribute('cx', at[0]); c.setAttribute('cy', at[1]); c.setAttribute('r', b[1]);
    });
  }
  // Recorrido de una vuelta: pose → pose → … → pose inicial, con una pausa en cada pose
  function timeline(pat) {
    const seq = pat.seq || [0, 1], t = pat.t || [1300, 1600], hold = pat.hold == null ? 350 : pat.hold, steps = [];
    seq.forEach((a, i) => { steps.push({ a, b: seq[(i + 1) % seq.length], d: t[i % t.length], hold }); });
    return steps;
  }
  function poseAt(pat, steps, ms) {
    const total = steps.reduce((s, x) => s + x.d + x.hold, 0); let t = ms % total;
    for (const s of steps) {
      if (t < s.hold) return pat.k[s.a]; t -= s.hold;
      if (t < s.d) return mix(pat.k[s.a], pat.k[s.b], ease(t / s.d)); t -= s.d;
    }
    return pat.k[0];
  }
  // Crea la animación dentro de "box". Devuelve controles para pausar, reanudar y ver una pose fija.
  // ctrl.onPose(pose) avisa a la versión 3D (ejercicios3d.js) cada vez que cambia la pose; ctrl.onGone() cuando se cierra la guía.
  function mount(box, key, opts = {}) {
    const pat = PAT[key]; if (!pat) return null;
    const B = build(key); box.textContent = ''; box.appendChild(B.svg);
    const steps = timeline(pat); let t0 = performance.now(), paused = !!opts.paused, off = 0, raf = 0, shown = 0, fixed = null, gone = false;
    const blobs = B.g.blobs;
    const frame = ms => {
      const pose = fixed || poseAt(pat, steps, ms); paint(B, pose); ctrl.lastPose = pose;
      blobs.forEach(b => b.setAttribute('opacity', fixed ? '.3' : (.22 + .14 * Math.sin(ms / 260)).toFixed(2)));
      if (ctrl.onPose) ctrl.onPose(pose);
    };
    const tick = now => { if (!B.svg.isConnected) { endIt(); return; } if (!paused) { shown = off + now - t0; frame(shown); } raf = requestAnimationFrame(tick); };
    const endIt = () => { if (gone) return; gone = true; cancelAnimationFrame(raf); if (ctrl.onGone) ctrl.onGone(); };
    const ctrl = {
      svg: B.svg, key, lastPose: null, onPose: null, onGone: null,
      pause() { if (paused) return; paused = true; off = shown; },
      play() { if (!paused) return; paused = false; fixed = null; t0 = performance.now(); },
      get paused() { return paused; },
      show(i) { paused = true; off = shown; fixed = pat.k[i]; frame(shown); },
      stop() { endIt(); }
    };
    frame(0); raf = requestAnimationFrame(tick);
    return ctrl;
  }

  /* ---------- Texto de cada ejercicio ---------- */
  // m: músculo principal · a: secundarios · an: patrón de animación · p: pasos · c: consejos / errores comunes
  const INFO = {
    'Press de banca': { an: 'press', m: 'Pecho (pectoral mayor)', a: 'Hombro frontal y tríceps', p: ['Acostate con los ojos bajo la barra, pies firmes en el piso y escápulas juntas y hacia abajo.', 'Agarrá la barra un poco más ancho que los hombros y sacala del soporte con los brazos estirados.', 'Bajá controlado hasta rozar la parte baja del pecho, con los codos a unos 45° del torso.', 'Empujá hacia arriba y un poco hacia atrás hasta estirar los brazos, sin despegar la cola del banco.'], c: ['No rebotes la barra en el pecho.', 'Muñecas rectas, sobre los codos.'] },
    'Press inclinado con mancuernas': { an: 'press_incline', m: 'Pecho superior', a: 'Hombro frontal y tríceps', p: ['Ajustá el banco a 30–45° y sentate con la espalda apoyada y las mancuernas sobre los muslos.', 'Llevalas a la altura del pecho con las palmas hacia adelante y los codos a unos 45°.', 'Empujá hacia arriba hasta casi juntarlas, sin chocarlas.', 'Bajá lento hasta sentir el estiramiento del pecho.'], c: ['Un banco muy inclinado pasa el trabajo al hombro.', 'No arquees la espalda de más.'] },
    'Press declinado': { an: 'press_decl', m: 'Pecho inferior', a: 'Tríceps y hombro frontal', p: ['Asegurá los pies en el soporte del banco declinado y acostate con la espalda apoyada.', 'Sacá la barra con los brazos estirados y agarre un poco más ancho que los hombros.', 'Bajá controlado hasta la parte baja del pecho.', 'Empujá hasta estirar los brazos sin trabar los codos de golpe.'], c: ['Pedí ayuda para sacar y devolver la barra si levantás pesado.'] },
    'Aperturas con mancuernas': { an: 'fly', m: 'Pecho (pectoral mayor)', a: 'Hombro frontal', p: ['Acostate en el banco con una mancuerna en cada mano, brazos arriba sobre el pecho y palmas enfrentadas.', 'Con los codos apenas flexionados, abrí los brazos en arco hacia los costados.', 'Bajá hasta sentir el estiramiento en el pecho, sin pasar la línea de los hombros.', 'Volvé juntando las mancuernas como si abrazaras un árbol.'], c: ['Es un movimiento de arco, no un press: usá menos peso.', 'Mantené el mismo ángulo de codo todo el recorrido.'] },
    'Fondos en paralelas': { an: 'dip', m: 'Pecho inferior y tríceps', a: 'Hombro frontal', p: ['Apoyate en las paralelas con los brazos estirados y el cuerpo vertical.', 'Inclinate apenas hacia adelante para dar más trabajo al pecho.', 'Bajá flexionando los codos hasta que los hombros queden a la altura de los codos.', 'Empujá hasta volver a estirar los brazos.'], c: ['Si te duele el hombro, bajá menos profundo.', 'No balancees las piernas.'] },
    'Flexiones': { an: 'pushup', m: 'Pecho', a: 'Hombro frontal, tríceps y core', p: ['Apoyá las manos un poco más abiertas que los hombros y el cuerpo en línea recta de la cabeza a los talones.', 'Apretá abdomen y glúteos para que la cadera no se hunda.', 'Bajá hasta que el pecho casi toque el piso, con los codos a unos 45°.', 'Empujá el piso hasta estirar los brazos.'], c: ['Si todavía no podés, apoyá las rodillas.', 'Mirá un punto delante de tus manos, no al frente.'] },
    'Cruces en polea': { an: 'cross', m: 'Pecho (zona interna)', a: 'Hombro frontal', p: ['Parate en el centro con una polea alta a cada lado, un pie adelantado y el torso levemente inclinado.', 'Con los codos apenas flexionados, abrí los brazos hasta sentir el estiramiento.', 'Cerrá en arco hacia adelante y abajo hasta cruzar o juntar las manos.', 'Volvé lento a la posición inicial.'], c: ['No muevas el torso para ayudarte.', 'Apretá el pecho un segundo al cerrar.'] },
    'Press en máquina': { an: 'press_machine', m: 'Pecho', a: 'Hombro frontal y tríceps', p: ['Ajustá el asiento para que las manijas queden a la altura del pecho.', 'Apoyá bien la espalda, con los pies firmes en el piso.', 'Empujá hacia adelante hasta estirar los brazos sin trabar los codos.', 'Volvé controlado hasta sentir el estiramiento del pecho.'], c: ['No despegues los hombros del respaldo.'] },
    'Dominadas': { an: 'pullup', m: 'Espalda (dorsal ancho)', a: 'Bíceps, antebrazo y core', p: ['Agarrá la barra un poco más ancho que los hombros, con las palmas hacia adelante.', 'Colgate con los hombros activos (no encogidos hacia las orejas).', 'Tirá llevando el pecho hacia la barra y los codos hacia abajo y atrás.', 'Pasá el mentón por encima de la barra y bajá lento hasta estirar los brazos.'], c: ['Evitá balancearte.', 'Si no llegás, usá una banda elástica o la máquina asistida.'] },
    'Jalón al pecho': { an: 'pulldown', m: 'Espalda (dorsal ancho)', a: 'Bíceps y espalda alta', p: ['Sentate con los muslos bajo el almohadón y agarrá la barra algo más ancho que los hombros.', 'Inclinate apenas hacia atrás con el pecho alto.', 'Tirá la barra hacia la parte alta del pecho llevando los codos hacia abajo.', 'Subí controlado hasta estirar los brazos.'], c: ['No jales detrás de la nuca.', 'No te columpies con el cuerpo.'] },
    'Remo con barra': { an: 'row', m: 'Espalda media y dorsal', a: 'Bíceps, espalda baja y hombro posterior', p: ['Parate con los pies al ancho de la cadera, flexioná apenas las rodillas e inclinate hacia adelante con la espalda recta.', 'Agarrá la barra con los brazos estirados bajo los hombros.', 'Tirá la barra hacia el abdomen llevando los codos hacia atrás.', 'Bajá controlado hasta estirar los brazos.'], c: ['La espalda no se redondea nunca.', 'No uses impulso con el torso.'] },
    'Remo con mancuerna': { an: 'row_db', m: 'Espalda media y dorsal', a: 'Bíceps y hombro posterior', p: ['Apoyá una mano y una rodilla en el banco, con la espalda paralela al piso.', 'Con la otra mano agarrá la mancuerna con el brazo estirado.', 'Tirá hacia la cadera llevando el codo hacia atrás, pegado al cuerpo.', 'Bajá lento hasta estirar el brazo y repetí del otro lado.'], c: ['No rotes el torso para subir la mancuerna.'] },
    'Remo en polea baja': { an: 'row_cable', m: 'Espalda media', a: 'Dorsal, bíceps y hombro posterior', p: ['Sentate con los pies en el apoyo, rodillas apenas flexionadas y la espalda recta.', 'Agarrá el agarre con los brazos estirados.', 'Tirá hacia el abdomen juntando los omóplatos.', 'Volvé lento estirando los brazos sin redondear la espalda.'], c: ['No te tires hacia atrás para jalar.'] },
    'Peso muerto': { an: 'deadlift', m: 'Glúteos, isquios y espalda baja', a: 'Espalda alta, antebrazos y cuádriceps', p: ['Parate con la barra sobre el medio del pie y agarrala justo por fuera de las piernas.', 'Bajá la cadera, pecho alto, espalda recta y brazos estirados.', 'Empujá el piso con las piernas y llevá la barra pegada al cuerpo hasta quedar de pie.', 'Bajá empujando la cadera hacia atrás, con la barra rozando las piernas.'], c: ['Nunca redondees la espalda.', 'Terminá parado, sin echarte hacia atrás.'] },
    'Remo en T': { an: 'row', m: 'Espalda media y dorsal', a: 'Bíceps y hombro posterior', p: ['Ubicate sobre la barra con las rodillas flexionadas y el torso inclinado, espalda recta.', 'Agarrá el asa con los brazos estirados.', 'Tirá hacia el pecho bajo llevando los codos hacia atrás.', 'Bajá controlado sin perder la postura.'], c: ['Mantené la cabeza en línea con la columna.'] },
    'Pull-over': { an: 'pullover', m: 'Dorsal ancho y pecho', a: 'Tríceps y serrato', p: ['Acostate cruzado en el banco con la mancuerna sostenida sobre el pecho con ambas manos.', 'Con los codos apenas flexionados, llevá la mancuerna hacia atrás, por detrás de la cabeza.', 'Bajá hasta sentir el estiramiento en el pecho y los dorsales.', 'Volvé a la posición inicial en arco, con los brazos casi rectos.'], c: ['Usá poco peso y mantené las costillas abajo.'] },
    'Press militar': { an: 'ohp', m: 'Hombros (deltoides)', a: 'Tríceps y parte alta del pecho', p: ['Parate con los pies al ancho de los hombros y la barra apoyada en la parte alta del pecho.', 'Apretá abdomen y glúteos para no arquear la espalda.', 'Empujá la barra hacia arriba, moviendo apenas la cabeza hacia atrás para dejarla pasar.', 'Terminá con los brazos estirados sobre la cabeza y bajá controlado.'], c: ['No arquees la zona lumbar.'] },
    'Press de hombros con mancuernas': { an: 'ohp_db', m: 'Hombros (deltoides)', a: 'Tríceps', p: ['Sentate o parate con una mancuerna a cada lado de los hombros, palmas hacia adelante.', 'Empujá hacia arriba hasta casi juntarlas sobre la cabeza.', 'Bajá lento hasta que los codos queden a la altura de las orejas.'], c: ['No choques las mancuernas arriba.'] },
    'Elevaciones laterales': { an: 'lateral', m: 'Hombro (deltoides medio)', a: 'Trapecio superior', p: ['Parate con una mancuerna en cada mano a los costados, codos apenas flexionados.', 'Subí los brazos hacia los lados hasta la altura de los hombros.', 'Hacé una pausa corta arriba, con el meñique un poco más alto que el pulgar.', 'Bajá lento sin dejar caer los brazos.'], c: ['Usá poco peso: si balanceás el cuerpo, es demasiado.', 'No subas los hombros hacia las orejas.'] },
    'Elevaciones frontales': { an: 'front_raise', m: 'Hombro frontal', a: 'Pecho superior', p: ['Parate con las mancuernas frente a los muslos, brazos casi estirados.', 'Subí un brazo (o los dos) hacia adelante hasta la altura de los hombros.', 'Bajá controlado sin balancear el torso.'], c: ['No te ayudes con el impulso de la espalda.'] },
    'Pájaros': { an: 'rear', m: 'Hombro posterior', a: 'Espalda alta y romboides', p: ['Inclinate hacia adelante con la espalda recta y una mancuerna en cada mano, brazos colgando.', 'Con los codos apenas flexionados, abrí los brazos hacia los lados.', 'Subí hasta la altura de la espalda y apretá los omóplatos.', 'Bajá lento hasta juntar las mancuernas.'], c: ['Peso liviano y sin impulso.'] },
    'Face pull': { an: 'face_pull', m: 'Hombro posterior y espalda alta', a: 'Manguito rotador y trapecio', p: ['Ubicá la polea a la altura de la cara con una cuerda y agarrala con las palmas hacia vos.', 'Dá un paso atrás con los brazos estirados y el torso firme.', 'Tirá la cuerda hacia la cara, abriendo las manos y llevando los codos altos y atrás.', 'Volvé controlado.'], c: ['Es un ejercicio de control: poco peso y muchas repeticiones.'] },
    'Encogimientos': { an: 'shrug', m: 'Trapecio superior', a: 'Antebrazos', p: ['Parate con una mancuerna en cada mano a los costados, brazos estirados.', 'Subí los hombros hacia las orejas, como si quisieras tocarlas.', 'Hacé una pausa de un segundo arriba.', 'Bajá lento.'], c: ['No gires los hombros: solo arriba y abajo.'] },
    'Curl con barra': { an: 'curl_bar', m: 'Bíceps', a: 'Braquial y antebrazo', p: ['Parate con la barra en las manos, palmas hacia adelante y codos pegados al torso.', 'Subí la barra flexionando los codos sin moverlos hacia adelante.', 'Apretá el bíceps arriba un segundo.', 'Bajá lento hasta estirar los brazos.'], c: ['No te balancees con la espalda.'] },
    'Curl con mancuernas': { an: 'curl', m: 'Bíceps', a: 'Braquial y antebrazo', p: ['Parate con una mancuerna en cada mano, palmas hacia adelante.', 'Subí una mancuerna girando la muñeca hasta llevar la palma hacia el hombro.', 'Bajá controlado y alterná con el otro brazo.'], c: ['El codo queda fijo al costado del cuerpo.'] },
    'Curl martillo': { an: 'curl', m: 'Braquial y braquiorradial', a: 'Bíceps y antebrazo', p: ['Parate con las mancuernas a los costados, palmas enfrentadas (agarre neutro).', 'Subí sin girar la muñeca, manteniendo las palmas enfrentadas.', 'Bajá lento hasta estirar el brazo.'], c: ['Mantené las muñecas rectas.'] },
    'Curl predicador': { an: 'curl_preacher', m: 'Bíceps (porción corta)', a: 'Braquial', p: ['Sentate y apoyá la parte de atrás de los brazos en el almohadón inclinado.', 'Agarrá la barra o mancuerna con los brazos casi estirados.', 'Subí hasta que el antebrazo quede casi vertical.', 'Bajá lento sin dejar caer el peso al final.'], c: ['No estires del todo abajo si te molesta el codo.'] },
    'Curl en polea': { an: 'curl_cable', m: 'Bíceps', a: 'Braquial y antebrazo', p: ['Parate frente a la polea baja y agarrá la barra o el agarre con las palmas hacia arriba.', 'Con los codos pegados al torso, subí flexionando los brazos.', 'Apretá arriba y bajá controlado, sin soltar la tensión del cable.'], c: ['La polea mantiene la tensión todo el recorrido: no hagas trampa con el cuerpo.'] },
    'Press francés': { an: 'skull', m: 'Tríceps', a: 'Hombro frontal', p: ['Acostate en el banco con la barra o mancuernas sobre el pecho, brazos estirados.', 'Flexioná solo los codos para bajar el peso hacia la frente o por detrás de la cabeza.', 'Mantené los brazos casi verticales.', 'Extendé los codos hasta volver arriba.'], c: ['Los codos no se abren hacia los costados.'] },
    'Extensión en polea': { an: 'pushdown', m: 'Tríceps', a: 'Antebrazo', p: ['Parate frente a la polea alta con el agarre en las manos y los codos pegados al torso.', 'Empujá hacia abajo hasta estirar los brazos.', 'Apretá el tríceps abajo un segundo.', 'Subí lento hasta que las manos lleguen a la altura del pecho.'], c: ['Los codos no se mueven: solo trabaja el antebrazo.'] },
    'Fondos en banco': { an: 'bench_dip', m: 'Tríceps', a: 'Pecho inferior y hombro frontal', p: ['Apoyá las manos en el borde del banco, detrás de vos, con las piernas adelante.', 'Bajá flexionando los codos hacia atrás hasta unos 90°.', 'Empujá hasta estirar los brazos.'], c: ['Mantené la espalda cerca del banco.', 'Si molesta el hombro, no bajes tanto.'] },
    'Patada de tríceps': { an: 'kickback', m: 'Tríceps', a: 'Hombro posterior', p: ['Inclinate hacia adelante con la espalda recta y el codo pegado al cuerpo, a la altura del torso.', 'Con el antebrazo colgando, estirá el brazo hacia atrás.', 'Apretá el tríceps arriba y volvé lento.'], c: ['El brazo de arriba queda quieto.'] },
    'Press cerrado': { an: 'press', m: 'Tríceps', a: 'Pecho y hombro frontal', p: ['Acostate como en el press de banca pero agarrá la barra al ancho de los hombros.', 'Bajá controlado con los codos pegados al cuerpo.', 'Empujá hasta estirar los brazos.'], c: ['No cierres demasiado el agarre: puede molestar las muñecas.'] },
    'Sentadilla': { an: 'squat', m: 'Cuádriceps y glúteos', a: 'Isquios, espalda baja y core', p: ['Apoyá la barra sobre la parte alta de la espalda, pies al ancho de los hombros y puntas apenas abiertas.', 'Apretá el abdomen, pecho alto y mirada al frente.', 'Bajá empujando la cadera hacia atrás y las rodillas hacia afuera, hasta que los muslos queden paralelos al piso.', 'Subí empujando el piso con todo el pie.'], c: ['Las rodillas siguen la dirección de los pies.', 'No levantes los talones.'] },
    'Sentadilla frontal': { an: 'squat_front', m: 'Cuádriceps', a: 'Glúteos y core', p: ['Apoyá la barra sobre la parte delantera de los hombros, codos altos.', 'Bajá con el torso muy vertical y las rodillas hacia afuera.', 'Subí empujando el piso sin bajar los codos.'], c: ['Si los codos caen, la barra se te viene hacia adelante.'] },
    'Prensa': { an: 'leg_press', m: 'Cuádriceps y glúteos', a: 'Isquios', p: ['Sentate con la espalda y la cola bien apoyadas y los pies al ancho de los hombros en la plataforma.', 'Soltá el seguro y bajá flexionando las rodillas hacia el pecho.', 'Bajá hasta unos 90° sin que la cola se despegue del asiento.', 'Empujá sin estirar las rodillas del todo arriba.'], c: ['No trabes las rodillas al final.'] },
    'Zancadas': { an: 'lunge', m: 'Cuádriceps y glúteos', a: 'Isquios y core', p: ['Parate derecho con una mancuerna en cada mano.', 'Dá un paso largo adelante y bajá hasta que las dos rodillas formen unos 90°.', 'La rodilla de adelante no pasa mucho la punta del pie.', 'Empujá con el talón de adelante para volver y alterná las piernas.'], c: ['Mantené el torso erguido.'] },
    'Peso muerto rumano': { an: 'rdl', m: 'Isquiotibiales y glúteos', a: 'Espalda baja', p: ['Parate con la barra en las manos, rodillas apenas flexionadas.', 'Llevá la cadera hacia atrás mientras la barra baja rozando las piernas.', 'Bajá hasta sentir el estiramiento atrás de los muslos, con la espalda recta.', 'Subí empujando la cadera hacia adelante.'], c: ['Es un movimiento de bisagra de cadera: las rodillas casi no se doblan.'] },
    'Extensión de cuádriceps': { an: 'leg_ext', m: 'Cuádriceps', p: ['Ajustá el respaldo para que las rodillas queden alineadas con el eje de la máquina.', 'Apoyá los tobillos bajo el rodillo.', 'Estirá las piernas hasta arriba y apretá el muslo.', 'Bajá lento sin dejar caer el peso.'], c: ['No des tirones: subí y bajá controlado.'] },
    'Curl femoral': { an: 'leg_curl', m: 'Isquiotibiales', a: 'Gemelos', p: ['Acostate boca abajo con el rodillo sobre los talones y las rodillas en el borde del banco.', 'Flexioná las rodillas llevando los talones hacia la cola.', 'Apretá atrás del muslo arriba un segundo.', 'Bajá lento.'], c: ['No levantes la cadera del banco.'] },
    'Sentadilla búlgara': { an: 'bulgara', m: 'Cuádriceps y glúteos', a: 'Isquios y core', p: ['Apoyá el empeine del pie de atrás en un banco y dá un paso largo con la otra pierna.', 'Bajá flexionando la rodilla de adelante, con el torso erguido.', 'Bajá hasta que el muslo quede casi paralelo al piso.', 'Subí empujando con el talón de adelante.'], c: ['La rodilla de adelante sigue la dirección del pie.'] },
    'Elevación de gemelos': { an: 'calf', m: 'Gemelos (pantorrillas)', a: 'Sóleo', p: ['Apoyá la parte delantera del pie en un escalón, con los talones en el aire.', 'Subí en puntas de pie lo más alto que puedas.', 'Hacé una pausa de un segundo arriba.', 'Bajá lento hasta estirar bien la pantorrilla.'], c: ['El recorrido completo es lo que cuenta: no rebotes.'] },
    'Hip thrust': { an: 'hip_thrust', m: 'Glúteos', a: 'Isquios y core', p: ['Apoyá la parte alta de la espalda en el borde de un banco, con la barra sobre la cadera.', 'Pies al ancho de los hombros, rodillas dobladas.', 'Empujá con los talones hasta que el torso y los muslos formen una línea recta.', 'Apretá los glúteos arriba y bajá controlado.'], c: ['Mentón hacia el pecho: no mires al techo.', 'No arquees la espalda baja arriba.'] },
    'Patada de glúteo': { an: 'glute_kick', m: 'Glúteos', a: 'Isquios y core', p: ['Apoyate en cuatro puntos, manos bajo los hombros y rodillas bajo la cadera.', 'Estirá una pierna hacia atrás y arriba, con la rodilla casi recta.', 'Apretá el glúteo arriba un segundo.', 'Volvé sin apoyar la rodilla y repetí.'], c: ['No arquees la espalda baja: el movimiento sale de la cadera.'] },
    'Abducción en máquina': { an: 'abduction', m: 'Glúteo medio', a: 'Glúteo mayor', p: ['Sentate con la espalda apoyada y las piernas contra las almohadillas.', 'Abrí las piernas contra la resistencia hasta el punto cómodo.', 'Apretá un segundo al abrir.', 'Volvé lento sin que las pesas toquen entre repeticiones.'], c: ['Inclinar el torso un poco hacia adelante trabaja más el glúteo.'] },
    'Plancha (seg)': { an: 'plank', m: 'Abdomen y core profundo', a: 'Hombros, glúteos y espalda baja', p: ['Apoyá los antebrazos en el piso con los codos bajo los hombros.', 'Estirá las piernas apoyándote en las puntas de los pies.', 'Apretá abdomen y glúteos para formar una línea recta de la cabeza a los talones.', 'Mantené la posición respirando normal durante el tiempo marcado.'], c: ['Que no se hunda ni se levante la cadera.'] },
    'Abdominales en polea': { an: 'cable_crunch', m: 'Abdomen (recto abdominal)', a: 'Oblicuos', p: ['Arrodillate frente a la polea alta y agarrá la cuerda a los lados de la cabeza.', 'Llevá la cadera quieta y enrollá la columna llevando los codos hacia las rodillas.', 'Apretá el abdomen abajo un segundo.', 'Volvé lento hasta estirar el torso.'], c: ['El movimiento es del abdomen, no de los brazos ni de la cadera.'] },
    'Elevación de piernas': { an: 'leg_raise', m: 'Abdomen inferior', a: 'Flexores de cadera', p: ['Acostate boca arriba con las manos bajo la cadera y la espalda baja pegada al piso.', 'Subí las piernas casi estiradas hasta la vertical.', 'Bajá lento sin que los talones toquen el piso.'], c: ['Si se arquea la espalda baja, doblá un poco las rodillas.'] },
    'Rueda abdominal': { an: 'ab_wheel', m: 'Abdomen y core', a: 'Hombros y dorsales', p: ['Arrodillate y agarrá la rueda con los brazos estirados bajo los hombros.', 'Rodá hacia adelante con el abdomen apretado, sin arquear la espalda.', 'Estirate solo hasta donde mantengas la espalda recta.', 'Volvé tirando desde el abdomen.'], c: ['Empezá con poco recorrido y ampliá de a poco.'] },
    'Russian twist': { an: 'twist', m: 'Oblicuos', a: 'Abdomen', p: ['Sentate con el torso inclinado hacia atrás y las piernas levantadas (o con los talones apoyados).', 'Agarrá un disco o pelota frente al pecho.', 'Rotá el torso a un lado y tocá cerca de la cadera.', 'Volvé al centro y rotá al otro lado.'], c: ['Girá desde el torso, no solo con los brazos.'] },
    'Burpees': { an: 'burpee', m: 'Cuerpo completo', a: 'Pecho, cuádriceps y core', p: ['Parate derecho y bajá en cuclillas apoyando las manos en el piso.', 'Saltá hacia atrás hasta quedar en posición de plancha.', 'Hacé una flexión (opcional) y volvé a saltar con los pies hacia las manos.', 'Saltá hacia arriba con los brazos extendidos.'], c: ['Mantené un ritmo que puedas sostener sin perder la técnica.'] },
    'Kettlebell swing': { an: 'kb_swing', m: 'Glúteos e isquios', a: 'Espalda baja, hombros y core', p: ['Parate con los pies más anchos que los hombros y la pesa frente a vos.', 'Llevá la cadera hacia atrás y balanceá la pesa entre las piernas.', 'Empujá la cadera hacia adelante de golpe para subir la pesa hasta la altura del pecho.', 'Dejá que la pesa vuelva y absorbé el movimiento con la cadera.'], c: ['La fuerza sale de la cadera, no de los brazos.', 'Espalda recta siempre.'] },
    'Farmer walk': { an: 'farmer', m: 'Antebrazos, trapecio y core', a: 'Glúteos y piernas', p: ['Levantá una mancuerna pesada en cada mano y parate derecho.', 'Hombros hacia atrás y abajo, abdomen firme.', 'Caminá con pasos cortos y controlados durante la distancia o el tiempo marcado.'], c: ['No te inclines hacia un lado.'] },
    'Battle ropes': { an: 'ropes', m: 'Hombros y brazos', a: 'Core y piernas', p: ['Agarrá una punta de cada soga y ponete en media sentadilla.', 'Subí y bajá los brazos alternando para generar olas.', 'Mantené el abdomen firme y el ritmo constante durante el tiempo marcado.'], c: ['Cuidá la espalda: pecho alto y cadera atrás.'] }
  };
  const GROUP_NOTE = { Pecho: 'Pecho', Espalda: 'Espalda', Hombros: 'Hombros', 'Bíceps': 'Bíceps', 'Tríceps': 'Tríceps', Piernas: 'Piernas', 'Glúteos': 'Glúteos', Core: 'Core / abdomen', Funcional: 'Cuerpo completo' };

  root.Ejer = { PAT, INFO, GROUP_NOTE, info: n => INFO[n] || null, mount, build, paint, solveSide, solveFront };
})(window);
