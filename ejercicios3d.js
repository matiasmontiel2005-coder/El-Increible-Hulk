/* Animación 3D de la técnica (Three.js r160, en vendor/). Usa las mismas poses que la figura 2D de ejercicios.js
   y las dibuja como un cuerpo con volumen; el músculo que trabaja va en naranja.
   La librería se baja recién al abrir la guía. Si no hay WebGL o no se puede cargar, queda la figura 2D.
   Se expone en window.Ejer3.attach(box, controlador, clave). */
(function (root) {
  'use strict';
  const LIB = './vendor/three.module.min.js';
  const S = 0.0225, FY = 176;                // escala 2D → 3D y altura del piso en 2D
  const ZN = 0.13, ZF = -0.13;               // profundidad del lado cercano y del lejano (vista de costado)
  const R = { ua: .085, fa: .07, th: .13, sh: .085, ft: .065, neck: .075, tr: .25, trF: .36, hip: .22, sho: .15, head: .2, hand: .095 };
  let libP = null;
  const lib = () => libP || (libP = import(LIB));

  async function attach(box, ctrl, key) {
    const Ej = root.Ejer, pat = Ej && Ej.PAT[key];
    if (!pat || !ctrl || !ctrl.svg) return false;
    let T;
    try { T = await lib(); } catch (e) { return false; }      // sin conexión y sin caché: queda la 2D
    if (!ctrl.svg.isConnected) return false;                    // se cerró la guía mientras se cargaba
    const front = pat.view === 'front';
    let renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return false; }

    /* ---- materiales y geometrías (por instancia, para liberarlas al cerrar) ---- */
    const M = {
      bone: new T.MeshStandardMaterial({ color: 0xd8dade, roughness: .42, metalness: .02 }),
      far: new T.MeshStandardMaterial({ color: 0xa2a7af, roughness: .5 }),
      hot: new T.MeshStandardMaterial({ color: 0xff5c22, roughness: .33, emissive: 0x3a1204 }),
      eq: new T.MeshStandardMaterial({ color: 0x2a2c31, roughness: .35, metalness: .45 }),
      eqL: new T.MeshStandardMaterial({ color: 0x9aa0a8, roughness: .25, metalness: .8 })
    };
    const GCYL = new T.CylinderGeometry(1, 1, 1, 18, 1), GSPH = new T.SphereGeometry(1, 18, 12);
    const GBOX = new T.BoxGeometry(1, 1, 1), GTOR = new T.TorusGeometry(1, .12, 10, 32);
    const geos = [GCYL, GSPH, GBOX, GTOR];
    // sombra de contacto suave bajo los pies (más liviana que sombras reales)
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const g2 = cv.getContext('2d'), gr = g2.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(0,0,0,.32)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, 128, 128);
    const tex = new T.CanvasTexture(cv), shadowMat = new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
    const shadowPlane = new T.PlaneGeometry(3, 1);
    geos.push(shadowPlane); const extraMats = [shadowMat];

    /* ---- escena ---- */
    const scene = new T.Scene();
    scene.add(new T.HemisphereLight(0xffffff, 0xc9ccd2, 1.25));
    const keyL = new T.DirectionalLight(0xffffff, 1.5); keyL.position.set(-2.5, 5, 6); scene.add(keyL);
    const rim = new T.DirectionalLight(0xffffff, .55); rim.position.set(3, 2.5, -4); scene.add(rim);
    const shadow = new T.Mesh(shadowPlane, shadowMat); shadow.rotation.x = -Math.PI / 2; shadow.position.y = .002; scene.add(shadow);
    const ang = (front ? 12 : 26) * Math.PI / 180, D = 11.5;
    const cam = new T.PerspectiveCamera(26, 1.2, .1, 60);
    cam.position.set(Math.sin(ang) * D, 1.8, Math.cos(ang) * D); cam.lookAt(0, 1.8, 0);

    const UP = new T.Vector3(0, 1, 0), ZAX = new T.Vector3(0, 0, 1);
    const V = (p, z) => new T.Vector3((p[0] - 120) * S, (FY - p[1]) * S, z || 0);
    const mesh = (geo, mat) => { const m = new T.Mesh(geo, mat); scene.add(m); return m; };
    // hueso = cilindro + dos esferas en las puntas (así no se ven juntas ni huecos en las articulaciones)
    function seg(mat) {
      const g = new T.Group(), c = new T.Mesh(GCYL, mat), a = new T.Mesh(GSPH, mat), b = new T.Mesh(GSPH, mat);
      g.add(c, a, b); g.userData = { c, a, b }; scene.add(g); return g;
    }
    const dir = new T.Vector3();
    function setSeg(g, A, B, r) {
      dir.subVectors(B, A); const L = Math.max(dir.length(), 1e-4);
      if (dir.lengthSq() < 1e-8) dir.set(0, 1, 0); else dir.normalize();
      g.position.addVectors(A, B).multiplyScalar(.5);
      g.quaternion.setFromUnitVectors(UP, dir);
      const { c, a, b } = g.userData, h = L / 2;
      c.scale.set(r, L, r); a.position.set(0, -h, 0); b.position.set(0, h, 0); a.scale.setScalar(r); b.scale.setScalar(r);
      g.visible = true;
    }
    const ball = (r, mat) => { const m = new T.Mesh(GSPH, mat); m.scale.setScalar(r); scene.add(m); return m; };
    const setBall = (m, p) => { m.position.copy(p); m.visible = true; };
    // disco (plato) con el eje hacia la cámara
    const disc = (r, t, mat) => { const m = mesh(GCYL, mat); m.userData.r = r; m.userData.t = t; return m; };
    const setDisc = (m, p) => { m.position.copy(p); m.quaternion.setFromUnitVectors(UP, ZAX); m.scale.set(m.userData.r, m.userData.t, m.userData.r); m.visible = true; };

    /* ---- cuerpo ---- */
    const P = {};
    ['tr', 'neck', 'ua_n', 'fa_n', 'th_n', 'sh_n', 'ft_n', 'ua_f', 'fa_f', 'th_f', 'sh_f', 'ft_f', 'shbar', 'hbar'].forEach(k => { P[k] = seg(M.bone); });
    P.sho = ball(R.sho, M.bone); P.hip = ball(R.hip, M.bone); P.head = ball(R.head, M.bone);
    P.hand_n = ball(R.hand, M.bone); P.hand_f = ball(R.hand, front ? M.bone : M.far);
    P.shL = ball(R.sho, M.bone); P.shR = ball(R.sho, M.bone); P.hipR = ball(R.hip, M.bone);

    // músculos que trabajan (los "blobs" de la figura 2D) → partes en naranja
    const HOT = new Set();
    for (const b of pat.blobs || []) {
      const n = b[0];
      if (n[0] === 'm') { const k = n.slice(2); if (k === 'tr') HOT.add('tr'); else if (['ua', 'fa', 'th', 'sh'].includes(k)) { HOT.add(k + '_n'); HOT.add(k + '_f'); } }
      else if (n === 's') HOT.add('sho'); else if (n === 'sl') HOT.add('shL'); else if (n === 'sr') HOT.add('shR');
      else if (n === 'p') HOT.add('hip'); else if (n === 'pr') HOT.add('hipR');
    }
    for (const k in P) {
      const m = HOT.has(k) ? M.hot : (k.endsWith('_f') && !front ? M.far : M.bone);
      const o = P[k]; if (o.userData && o.userData.c) o.userData.c.material = o.userData.a.material = o.userData.b.material = m; else o.material = m;
    }
    // qué partes existen en cada vista
    const sideOnly = ['sho', 'hip', 'ft_n', 'ft_f'], frontOnly = ['shbar', 'hbar', 'shL', 'shR'];
    sideOnly.forEach(k => { P[k].visible = !front && P[k].visible; });
    frontOnly.forEach(k => { P[k].visible = front; });
    P.hip.visible = !front; P.hipR.visible = front && HOT.has('hipR');

    /* ---- escenario y equipo (de la vista 2D, con profundidad) ---- */
    for (const s of pat.scen || []) {
      if (s[0] === 'rect') {
        const m = mesh(GBOX, M.eq); const w = s[3] * S, h = s[4] * S;
        m.scale.set(w, h, front ? .1 : .22); m.position.set((s[1] + s[3] / 2 - 120) * S, (FY - (s[2] + s[4] / 2)) * S, front ? -.45 : 0);
      } else if (s[0] === 'line') {
        setSeg(seg(M.eq), V([s[1], s[2]], 0), V([s[3], s[4]], 0), Math.max(.03, s[5] * S * .5));
      } else if (s[0] === 'circ') {
        const m = disc(s[3] * S, .03, M.eqL); setDisc(m, V([s[1], s[2]], .15));
      }
    }
    const anchor = (J, k) => J[k] || J.h;
    const propFns = [];
    for (const p of pat.props || []) {
      const t = p[0];
      if (t === 'plate') {
        const bar = seg(M.eqL), d1 = disc(.22, .09, M.eq), d2 = disc(.22, .09, M.eq);
        propFns.push(J => { const q = anchor(J, p[1]); setSeg(bar, V(q, -.62), V(q, .62), .03); setDisc(d1, V(q, -.5)); setDisc(d2, V(q, .5)); });
      } else if (t === 'db') {
        const d = disc(.09, .07, M.eq); propFns.push(J => setDisc(d, V(anchor(J, p[1]), 0)));
      } else if (t === 'dbF') {
        const bar = seg(M.eqL), d1 = disc(.1, .06, M.eq), d2 = disc(.1, .06, M.eq);
        propFns.push(J => { const q = anchor(J, p[1]), c = V(q, 0), l = c.clone().add(new T.Vector3(-.12, 0, 0)), r = c.clone().add(new T.Vector3(.12, 0, 0));
          setSeg(bar, l, r, .025); setDisc(d1, l); setDisc(d2, r); });
      } else if (t === 'grip') {
        const b = ball(.06, M.eqL); propFns.push(J => setBall(b, V(anchor(J, p[1]), 0)));
      } else if (t === 'kb') {
        const b = ball(.13, M.eq), hd = seg(M.eq);
        propFns.push(J => { const c = V(anchor(J, p[1]), 0); setBall(b, c); setSeg(hd, c.clone().add(new T.Vector3(-.09, .15, 0)), c.clone().add(new T.Vector3(.09, .15, 0)), .025); });
      } else if (t === 'ball') {
        const b = ball(.19, M.eq); propFns.push(J => setBall(b, V(anchor(J, p[1]), 0)));
      } else if (t === 'wheel') {
        const m = mesh(GTOR, M.eq); m.scale.setScalar(.2); propFns.push(J => { m.position.copy(V(anchor(J, p[1]), 0)); m.visible = true; });
      } else if (t === 'pad') {
        const m = mesh(GBOX, M.eq); m.scale.set(.14, .2, .12); propFns.push(J => { m.position.copy(V(anchor(J, p[1]), 0)); m.visible = true; });
      } else if (t === 'sled') {
        const m = mesh(GBOX, M.eq); m.scale.set(.14, .5, .14); m.rotation.z = .63; propFns.push(J => { m.position.copy(V(anchor(J, p[1]), 0)); m.visible = true; });
      } else if (t === 'cable' || t === 'cableF' || t === 'rope') {
        const cable = seg(t === 'rope' ? M.eq : M.eqL), anchorPt = p[1], to = p[2];
        propFns.push(J => { const hpt = J[to] || J.h; if (hpt) setSeg(cable, V(anchorPt, 0), V(hpt, 0), t === 'rope' ? .02 : .012); });
      }
    }

    /* ---- sombra de piso, renderer y tamaño ---- */
    const w = Math.max(220, Math.round(box.clientWidth - 8));
    renderer.setPixelRatio(Math.min(root.devicePixelRatio || 1, 2));
    renderer.setSize(w, Math.round(w * 200 / 240), false);
    renderer.setClearColor(0x000000, 0);
    const canvas = renderer.domElement; canvas.className = 'ej3-canvas';

    /* ---- pose → 3D ---- */
    function update(pose) {
      const J = front ? Ej.solveFront(pose) : Ej.solveSide(pose);
      if (front) { J.h = J.hl; J.a = J.al; J.p = J.pl; }
      if (front) {
        setSeg(P.tr, V([120, 98], 0), V(J.s, 0), R.trF);
        setSeg(P.neck, V(J.s, 0), V(J.hd, 0), R.neck);
        setSeg(P.shbar, V(J.sl, 0), V(J.sr, 0), .15);
        setSeg(P.hbar, V(J.pl, 0), V(J.pr, 0), .17);
        setBall(P.sho, V(J.s, 0)); setBall(P.head, V(J.hd, 0)); setBall(P.shL, V(J.sl, 0)); setBall(P.shR, V(J.sr, 0));
        if (HOT.has('hipR')) setBall(P.hipR, V(J.pr, 0));
        setSeg(P.ua_n, V(J.sl, 0), V(J.el, 0), R.ua); setSeg(P.fa_n, V(J.el, 0), V(J.hl, 0), R.fa); setBall(P.hand_n, V(J.hl, 0));
        setSeg(P.ua_f, V(J.sr, 0), V(J.er, 0), R.ua); setSeg(P.fa_f, V(J.er, 0), V(J.hr, 0), R.fa); setBall(P.hand_f, V(J.hr, 0));
        setSeg(P.th_n, V(J.pl, 0), V(J.kl, 0), R.th); setSeg(P.sh_n, V(J.kl, 0), V(J.al, 0), R.sh);
        setSeg(P.th_f, V(J.pr, 0), V(J.kr, 0), R.th); setSeg(P.sh_f, V(J.kr, 0), V(J.ar, 0), R.sh);
      } else {
        setSeg(P.tr, V(J.p, 0), V(J.s, 0), R.tr);
        setSeg(P.neck, V(J.s, 0), V(J.hd, 0), R.neck);
        setBall(P.sho, V(J.s, 0)); setBall(P.hip, V(J.p, 0)); setBall(P.head, V(J.hd, 0));
        const arm = (sf, z, e, h) => { setSeg(P['ua' + sf], V(J.s, z), V(e, z), R.ua); setSeg(P['fa' + sf], V(e, z), V(h, z), R.fa); setBall(P['hand' + sf], V(h, z)); };
        const leg = (sf, z, k, a, t) => { setSeg(P['th' + sf], V(J.p, z), V(k, z), R.th); setSeg(P['sh' + sf], V(k, z), V(a, z), R.sh); setSeg(P['ft' + sf], V(a, z), V(t, z), R.ft); };
        arm('_n', ZN, J.e, J.h); leg('_n', ZN, J.k, J.a, J.t);
        // el lado lejano: si la pose trae otro brazo o pierna, se usa; si no, se repite el cercano detrás
        arm('_f', ZF, J.e2 || J.e, J.h2 || J.h); leg('_f', ZF, J.k2 || J.k, J.a2 || J.a, J.t2 || J.t);
      }
      for (const fn of propFns) fn(J);
    }

    /* ---- montaje y limpieza ---- */
    let dead = false;
    const wrap = document.createElement('div'); wrap.className = 'ej3-wrap'; wrap.appendChild(canvas);
    box.appendChild(wrap); box.classList.add('ej3'); ctrl.svg.style.display = 'none';
    const dispose = () => {
      if (dead) return; dead = true; ctrl.onPose = null;
      try { renderer.dispose(); renderer.forceContextLoss(); } catch (e) { /* ya perdido */ }
      geos.forEach(x => x.dispose()); Object.values(M).forEach(x => x.dispose()); extraMats.forEach(x => x.dispose()); tex.dispose();
      wrap.remove(); box.classList.remove('ej3'); ctrl.svg.style.display = '';
    };
    ctrl.onPose = pose => { if (dead) return; update(pose); renderer.render(scene, cam); };
    ctrl.onGone = dispose;
    if (ctrl.lastPose) ctrl.onPose(ctrl.lastPose);
    return true;
  }

  root.Ejer3 = { attach };
})(window);
