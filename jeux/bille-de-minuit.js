/* La Bille de Minuit : pièces, physique (Matter.js) et circuits du tuto, sans DOM (testé par Node).
 * Règle d'or : un même circuit donne toujours exactement le même déroulé. Pour ça : pas de temps fixe (PAS), pièces triées avant de
 * construire le monde (l'ordre de pose ne compte pas), identifiants de Matter remis à zéro, aucun hasard, et sinus/cosinus maison
 * (voir `exact`). Fiche : docs/bille-de-minuit.md. */
(function (root) {
  const Matter = (typeof module !== 'undefined' && module.exports) ? require('./lib/matter/matter.min.js') : root.Matter;
  const { Engine, Bodies, Body, Composite, Events, Common, Collision } = Matter;

  // sin, cos, atan2, hypot et pow ne donnent pas les mêmes derniers chiffres d'un navigateur (ou d'une version) à l'autre, et un milliardième
  // d'écart finit par changer un rebond (vécu : Node et Chromium). Pendant la simulation on les remplace par des versions en + - × ÷ √, exactes partout :
  // une mise à jour de Brave ne doit pas casser un circuit enregistré.
  const PI = Math.PI, MAISON = {
    sin(a) { a -= Math.round(a / (2 * PI)) * 2 * PI; if (a > PI / 2) a = PI - a; else if (a < -PI / 2) a = -PI - a; const q = a * a; let r = a, t = a; for (let i = 2; i < 22; i += 2) { t *= -q / (i * (i + 1)); r += t; } return r; },
    cos(a) { return MAISON.sin(PI / 2 - a); },
    atan2(y, x) {
      if (!x && !y) return 0; const ax = Math.abs(x), ay = Math.abs(y); let z = Math.min(ax, ay) / Math.max(ax, ay);
      z = z / (1 + Math.sqrt(1 + z * z)); z = z / (1 + Math.sqrt(1 + z * z));            // angle divisé par 4, la série converge vite
      const q = z * z; let r = 0, t = z; for (let i = 1; i < 26; i += 2) { r += t / i; t *= -q; }
      r *= 4; if (ay > ax) r = PI / 2 - r; if (x < 0) r = PI - r; return y < 0 ? -r : r;
    },
    hypot(x, y) { return Math.sqrt(x * x + y * y); },
    pow(x, n) { if (!Number.isInteger(n) || n < 0) return PUR.pow(x, n); let r = 1; while (n-- > 0) r *= x; return r; },
  }, PUR = {}; for (const k in MAISON) PUR[k] = Math[k];
  let dedans = 0;
  const exact = f => function (...a) { if (!dedans++) Object.assign(Math, MAISON); try { return f.apply(this, a); } finally { if (!--dedans) Object.assign(Math, PUR); } };

  const C = 40, L = 10, R = 10;                    // côté d'une case (écart entre deux trous), trous par ligne, rayon de la bille
  const PAS = 1000 / 240, G = 0.00095;             // pas de simulation (ms), pesanteur (px/ms²)
  const E = 8, DW = 7, DH = 40, DE = 24;           // épaisseur des planches ; domino : largeur, hauteur, écart (5 par étagère de 3 cases)
  const REBOND = 11.5;                             // vitesse de sortie du trampoline (px par 1/60 s) : toujours la même, donc prévisible
  const DECALE = 3;                                // la bille part un poil à droite du trou : pile au-dessus d'une tige, elle tombe toujours à droite
  const DUREE_MAX = 60;                            // s
  const TRAMPO = [0, 22.5, 45, -45, -22.5].map(a => a * Math.PI / 180);
  const PENTE = 24 * Math.PI / 180;                // inclinaison de la bascule en butée

  const PIECES = {
    rampe:     { nom: 'Rampe', aide: 'Tire ses deux bouts d\'un trou à l\'autre.' },
    tige:      { nom: 'Tige', aide: 'La bille rebondit dessus.' },
    dominos:   { nom: 'Dominos', aide: 'Colle deux étagères pour une rangée plus longue.' },
    relais:    { nom: 'Relais', aide: 'Une bille qui attend qu\'on la pousse.' },
    trampo:    { nom: 'Trampoline', aide: 'Renvoie toujours aussi fort.', tours: 5 },
    bascule:   { nom: 'Bascule', aide: 'Penche du côté où la bille tombe.', tours: 2 },
    moulin:    { nom: 'Moulin', aide: 'Tourne quand la bille tombe sur une pale.' },
    entonnoir: { nom: 'Entonnoir', aide: 'Ramène la bille au milieu.' },
    cloche:    { nom: 'Cloche', aide: 'Sonne quand la bille passe devant.' },
    bille:     { nom: 'Bille', aide: 'Part quand on lance.' },
    seau:      { nom: 'Seau', aide: 'L\'arrivée.' },
  };
  const LONG_MAX = 5;                              // longueur d'une rampe, en cases
  const px = n => (n + .5) * C;

  /* ---------- Circuits : validation, tri, format ---------- */
  // Tout circuit lu (sauvegarde, tuto) passe ici : on ne garde que des pièces connues, dans le tableau.
  function nettoie(c) {
    const H = Math.max(8, Math.min(40, Math.round(c && c.H) || 14)), ok = (v, m) => Number.isInteger(v) && v >= 0 && v < m;
    const pieces = (c && Array.isArray(c.pieces) ? c.pieces : []).filter(p => p && Object.prototype.hasOwnProperty.call(PIECES, p.t) && ok(p.x, L) && ok(p.y, H)
      && (p.t !== 'rampe' || (ok(p.x2, L) && ok(p.y2, H) && longueurOk(p)))).map(p => {
      const q = { t: p.t, x: p.x, y: p.y };
      if (p.t === 'rampe') { q.x2 = p.x2; q.y2 = p.y2; }
      if (PIECES[p.t].tours) q.r = ok(p.r, PIECES[p.t].tours) ? p.r : 0;
      if (p.fixe) q.fixe = 1;
      return q;
    });
    return { H, pieces };
  }
  function longueurOk(p) { const d = Math.hypot(p.x2 - p.x, p.y2 - p.y); return d >= 1 && d <= LONG_MAX + .01; }
  // Une rampe tirée de gauche à droite ou de droite à gauche est la même rampe.
  function normal(p) { return p.t === 'rampe' && (p.x2 < p.x || (p.x2 === p.x && p.y2 < p.y)) ? Object.assign({}, p, { x: p.x2, y: p.y2, x2: p.x, y2: p.y }) : p; }
  const cle = p => [p.t, p.y, p.x, p.y2 || 0, p.x2 || 0, p.r || 0].map(v => typeof v === 'number' ? String(v).padStart(2, '0') : v).join('/');
  function trie(pieces) { return pieces.map(normal).map(p => [cle(p), p]).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0).map(a => a[1]); }

  /* ---------- Formes ---------- */
  const fixe = { isStatic: true, friction: .08, frictionStatic: .1, restitution: 0 };
  function planche(x1, y1, x2, y2, e, opt) {
    const l = Math.hypot(x2 - x1, y2 - y1);
    return [Bodies.rectangle((x1 + x2) / 2, (y1 + y2) / 2, l, e, Object.assign({}, fixe, opt, { angle: Math.atan2(y2 - y1, x2 - x1) })),
      Bodies.circle(x1, y1, e / 2, Object.assign({}, fixe, opt)), Bodies.circle(x2, y2, e / 2, Object.assign({}, fixe, opt))];
  }
  const bille = (x, y) => Bodies.circle(x, y, R, { density: .012, friction: .08, frictionStatic: .1, frictionAir: .0015, restitution: .28, label: 'bille', collisionFilter: { category: 4, mask: -1 } }, 24);
  // Domino : il pivote sur le milieu de sa base (centre du corps déplacé là). Matter ne gère que ses chocs avec les billes ; les dominos
  // entre eux sont calculés dans `dominos()`. Vécu : en corps libres ils s'arc-boutent ou glissent, et la rangée s'arrête au 4e.
  function domino(x, base) {
    const b = Bodies.rectangle(x, base - DH / 2, DW, DH, { density: .0012, friction: .05, frictionStatic: .1, frictionAir: 0, restitution: .05, label: 'domino', collisionFilter: { category: 2, mask: 4 } });
    const i = b.mass * DH * DH / 3;
    Body.setCentre(b, { x, y: base }); Body.setInertia(b, i); b.inverseMass = 0; b.pivot = { x, y: base };
    return b;
  }
  // Le domino d (penché de a vers `sens`) mord-il dans son voisin n ?
  function mord(d, n, a, sens) {
    const co = Math.cos(a), si = Math.sin(a), x = d.pivot.x * sens + DH * si + DW / 2 * co - n.pivot.x * sens, h = DH * co - DW / 2 * si, b = n.angle * sens;
    return x * Math.cos(b) - h * Math.sin(b) > -DW / 2;
  }
  // Les corps d'une pièce. `mobiles` bougent librement, `pivots` tournent sur place.
  function corps(p) {
    const x = px(p.x), y = px(p.y), f = [], mobiles = [], pivots = [], dominos = [];
    if (p.t === 'rampe') f.push(...planche(x, y, px(p.x2), px(p.y2), E));
    else if (p.t === 'tige') f.push(Bodies.circle(x, y, 6, Object.assign({}, fixe, { restitution: .55 })));
    else if (p.t === 'dominos') {
      f.push(Bodies.rectangle(x, y, 3 * C, E, Object.assign({}, fixe)));
      for (let i = -2; i <= 2; i++) dominos.push(domino(x + i * DE, y - E / 2));
    } else if (p.t === 'relais') {
      f.push(Bodies.rectangle(x, y, 28, E, Object.assign({}, fixe)));
      mobiles.push(bille(x, y - E / 2 - R));
    } else if (p.t === 'trampo') {
      const a = TRAMPO[p.r || 0], dx = Math.cos(a) * 26, dy = Math.sin(a) * 26;
      f.push(...planche(x - dx, y - dy, x + dx, y + dy, E, { label: 'trampo' }));
      f.forEach(b => { b.nx = Math.sin(a); b.ny = -Math.cos(a); });
    } else if (p.t === 'bascule') {
      const b = Bodies.rectangle(x, y, 3 * C, E, { density: .002, friction: .08, frictionStatic: .1, restitution: 0, label: 'bascule' });
      Body.setAngle(b, p.r ? PENTE : -PENTE); pivots.push(b);
    } else if (p.t === 'moulin') {
      const b = Body.create({ parts: [Bodies.rectangle(x, y, 92, 7), Bodies.rectangle(x, y, 7, 92)], friction: .08, frictionStatic: .1, restitution: 0, label: 'moulin' });
      Body.setDensity(b, .002); Body.setAngle(b, Math.PI / 4); pivots.push(b);
    } else if (p.t === 'entonnoir') {
      f.push(...planche(x - 58, y - 26, x - 17, y + 12, E), ...planche(x + 58, y - 26, x + 17, y + 12, E));
    } else if (p.t === 'bille') mobiles.push(bille(x + DECALE, y));
    else if (p.t === 'seau') f.push(...planche(x - 32, y - 20, x - 25, y + 18, 5), ...planche(x + 32, y - 20, x + 25, y + 18, 5), ...planche(x - 25, y + 18, x + 25, y + 18, 5));
    f.forEach(b => { b.piece = p.t; });
    return { f, mobiles, pivots, dominos };
  }

  /* ---------- Pose : deux pièces se gênent-elles ? ---------- */
  // Les pièces fixes peuvent se toucher et se croiser (des rampes bout à bout). Une pièce qui bouge a besoin de sa place.
  function emprise(p) {
    const c = corps(p), x = px(p.x), y = px(p.y);
    if (p.t === 'moulin') return [Bodies.circle(x, y, 46)];
    if (p.t === 'bascule') return [Bodies.rectangle(x, y, 3 * C, E, { angle: PENTE }), Bodies.rectangle(x, y, 3 * C, E, { angle: -PENTE })];
    return c.f.concat(c.mobiles, c.dominos);
  }
  const bouge = { dominos: 1, relais: 1, bascule: 1, moulin: 1, bille: 1 };
  function gene(p, q) {
    if (p.t === 'cloche' || q.t === 'cloche') return p.t === q.t && p.x === q.x && p.y === q.y;
    if (cle(normal(p)) === cle(normal(q))) return true;
    if (p.t === q.t && p.t !== 'rampe' && p.x === q.x && p.y === q.y) return true;
    if (!bouge[p.t] && !bouge[q.t] && p.t !== 'seau' && q.t !== 'seau') return false;
    const A = emprise(p), B = emprise(q);
    return A.some(a => B.some(b => { const c = Collision.collides(a, b); return c && c.depth > 1.5; }));
  }
  function dansTableau(p, H) {
    const m = { dominos: 1, bascule: 1, moulin: 1, entonnoir: 1 }[p.t] || 0;
    const ok = (x, y) => x >= m && x < L - m && y >= 0 && y < H;
    return ok(p.x, p.y) && (p.t !== 'rampe' || (ok(p.x2, p.y2) && longueurOk(p)));
  }
  function posable(p, autres, H) { return dansTableau(p, H) && !autres.some(q => gene(p, q)); }

  /* ---------- Simulation ---------- */
  const monde = exact(function (circuit) {
    const c = nettoie(circuit), pieces = trie(c.pieces), haut = c.H * C, large = L * C;
    Common._nextId = 0; Common._seed = 0; Body._nextCollidingGroupId = 1; Body._nextNonCollidingGroupId = -1;
    const engine = Engine.create({ enableSleeping: false, positionIterations: 8, velocityIterations: 6 });
    engine.gravity.scale = 0;                       // pesanteur appliquée à la main : les pièces sur pivot ne tombent pas
    const m = { H: c.H, pieces: [], billes: [], dominos: [], pivots: [], cloches: [], t: 0, bougeA: 0, fini: false, gagne: false, evs: [] };
    const seaux = [], ajoute = b => Composite.add(engine.world, b);
    [[-20, haut / 2 - 400], [large + 20, haut / 2 - 400]].forEach(([x, y]) => ajoute(Bodies.rectangle(x, y, 40, haut + 1200, Object.assign({}, fixe, { restitution: .3 }))));
    pieces.forEach(p => {
      const k = corps(p); k.p = p; m.pieces.push(k);
      k.f.concat(k.mobiles, k.pivots, k.dominos).forEach(b => ajoute(b));
      k.mobiles.forEach(b => {
        m.billes.push({ b, x0: b.position.x, y0: b.position.y, relais: p.t === 'relais', partie: p.t === 'bille', etat: 0, calme: 0, dans: 0 });
      });
      k.dominos.forEach(b => m.dominos.push({ b, tombe: false }));
      k.pivots.forEach(b => { b.inverseMass = 0; b.pivot = { x: px(p.x), y: px(p.y) }; m.pivots.push(b); });
      if (p.t === 'cloche') m.cloches.push({ p, x: px(p.x), y: px(p.y), t: -1 });
      if (p.t === 'seau') seaux.push({ x: px(p.x), y: px(p.y) });
    });
    // Voisins : le domino suivant sur la même rangée, même s'il est sur l'étagère d'à côté.
    m.dominos.sort((a, b) => a.b.pivot.y - b.b.pivot.y || a.b.pivot.x - b.b.pivot.x);
    m.dominos.forEach((d, i) => { const n = m.dominos[i + 1]; if (n && n.b.pivot.y === d.b.pivot.y && n.b.pivot.x - d.b.pivot.x < DE + 1) { d.droite = n; n.gauche = d; } });
    let sauts = [];
    Events.on(engine, 'collisionStart', e => e.pairs.forEach(q => {
      const a = q.bodyA.parent, b = q.bodyB.parent, bi = a.label === 'bille' ? a : b.label === 'bille' ? b : null, au = bi === a ? b : a;
      if (!bi) return;
      const n = q.collision.normal, f = Math.abs((bi.velocity.x - au.velocity.x) * n.x + (bi.velocity.y - au.velocity.y) * n.y);
      if (au.label === 'trampo') { if (bi.velocity.x * au.nx + bi.velocity.y * au.ny < 0) sauts.push([bi, au]); }   // seulement par-dessus
      else if (f > .7) m.evs.push({ t: 'choc', sur: au.label === 'domino' ? 'domino' : au.piece || au.label, x: bi.position.x, y: bi.position.y, f: Math.min(1, f / 10) });
    }));
    // Rangées de dominos : chacun tombe sous son poids et entraîne le suivant dès qu'il le touche.
    function dominos() {
      const l = m.dominos, choc = 1.5 * G / DH * PAS * 1000 / 60;
      for (let i = 0; i < l.length; i++) {
        const d = l[i], b = d.b; Body.setPosition(b, b.pivot); Body.setVelocity(b, { x: 0, y: 0 });
        let w = Body.getAngularVelocity(b), a = b.angle;
        if (a === 0 && w === 0) continue;
        const s = a ? Math.sign(a) : Math.sign(w); a *= s; w *= s;
        if (a < .15) w -= choc * .3; else w += choc * 1.1 * Math.sin(a);      // en dessous de .15 rad il se redresse tout seul
        if (a < 0 || (a < .03 && w <= 0)) { a = 0; w = 0; }
        if (a > 1.52) { a = 1.52; w = Math.min(0, w); }
        const n = s > 0 ? d.droite : d.gauche;
        if (n && a > 0 && mord(b, n.b, a, s)) {
          const wn = Body.getAngularVelocity(n.b) * s;
          if (n.b.angle * s < 1.5) { Body.setAngularVelocity(n.b, s * Math.max(wn, w * .8, .035)); if (n.b.angle === 0) m.evs.push({ t: 'domino', x: n.b.pivot.x, y: n.b.pivot.y - DH, f: .5 }); }
          let k = 0; while (k++ < 60 && a > 0 && mord(b, n.b, a, s)) a -= .004;
          w = Math.min(w, Math.max(0, wn));
        }
        if (!d.tombe && a > .3) d.tombe = true;
        Body.setAngle(b, a * s); Body.setAngularVelocity(b, w * s);
      }
    }
    m.pas = exact(function () {
      if (m.fini) return;
      for (let i = 0; i < m.billes.length; i++) { const b = m.billes[i].b; b.force.y += b.mass * G; }
      Engine.update(engine, PAS); m.t += PAS / 1000;
      // Trampoline : on garde la vitesse le long de la toile, et on fixe celle qui en sort.
      const vus = [];
      sauts.forEach(([b, t]) => {
        if (vus.includes(b)) return; vus.push(b);
        const v = Body.getVelocity(b), tx = -t.ny, ty = t.nx, vt = (v.x * tx + v.y * ty) * .9;
        Body.setVelocity(b, { x: t.nx * REBOND + tx * vt, y: t.ny * REBOND + ty * vt });
        m.evs.push({ t: 'saut', x: b.position.x, y: b.position.y, f: 1 });
      });
      sauts = [];
      m.pivots.forEach(b => {
        Body.setPosition(b, b.pivot); Body.setVelocity(b, { x: 0, y: 0 });
        let w = Body.getAngularVelocity(b) * (b.label === 'moulin' ? .998 : .995);
        if (b.label === 'bascule') {
          w += Math.sign(b.angle) * .00006;         // la planche penche toujours d'un côté, elle ne s'arrête pas à plat
          if (Math.abs(b.angle) > PENTE) { Body.setAngle(b, Math.sign(b.angle) * PENTE); if (w * b.angle > 0) w = 0; }
        }
        Body.setAngularVelocity(b, w);
      });
      dominos();
      let attend = false, actif = false;
      m.billes.forEach(o => {
        if (o.etat) return;
        const p = o.b.position, v = o.b.speed;
        if (!o.partie && Math.hypot(p.x - o.x0, p.y - o.y0) > 6) o.partie = true;
        m.cloches.forEach(k => { if (k.t < 0 && Math.hypot(p.x - k.x, p.y - k.y) < 26) { k.t = m.t; m.evs.push({ t: 'cloche', x: k.x, y: k.y, f: 1 }); } });
        const s = seaux.find(s => Math.abs(p.x - s.x) < 27 && p.y > s.y - 14 && p.y < s.y + 18);
        o.dans = s ? o.dans + 1 : 0;
        if (o.dans > 30) { o.etat = 1; m.evs.push({ t: 'seau', x: s.x, y: s.y, f: 1 }); return; }   // arrivée
        if (p.y > haut + 40 || p.y < -900) { o.etat = 2; Composite.remove(engine.world, o.b); m.evs.push({ t: 'perdue', x: p.x, y: haut, f: 1 }); return; }
        if (!o.partie) { attend = true; return; }
        // « Calme » : la bille n'a presque pas bougé depuis 1,5 s (une bille qui tremble au fond d'un creux compte comme arrêtée).
        if (o.rx === undefined || Math.hypot(p.x - o.rx, p.y - o.ry) > 4) { o.rx = p.x; o.ry = p.y; o.calme = 0; } else o.calme += PAS / 1000;
        if (o.calme < 1.5) actif = true;
      });
      // Tant que des dominos tombent ou qu'un moulin tourne, une bille relais peut encore partir : on laisse 0,6 s de marge.
      m.dominos.forEach(d => { const a = Math.abs(d.b.angle); if (a > (d.max || 0) + .01) { d.max = a; m.bougeA = m.t; } });
      if (m.pivots.some(b => Body.getAngularSpeed(b) > .003)) m.bougeA = m.t;
      m.arrivees = m.billes.filter(o => o.etat === 1).length;
      m.gagne = m.arrivees > 0 && m.cloches.every(k => k.t >= 0);
      if ((!actif && !(attend && m.t - m.bougeA < .6)) || m.t > DUREE_MAX) { m.fini = true; m.enAttente = attend; }
    });
    return m;
  });
  // Déroule tout le circuit d'un coup. trace : positions des billes tous les 1/60 s.
  function deroule(circuit, avecTrace) {
    const m = monde(circuit), trace = m.billes.map(() => []); let i = 0;
    while (!m.fini) { m.pas(); if (avecTrace && i++ % 4 === 0) m.billes.forEach((o, j) => { if (!o.etat && o.partie) trace[j].push([o.b.position.x, o.b.position.y]); }); m.evs.length = 0; }
    return { gagne: m.gagne, t: m.t, trace, m };
  }
  // Empreinte exacte de l'état final (tests : le même circuit doit rendre la même, au bit près).
  function empreinte(m) {
    let h = 2166136261; const f = new Float64Array(1), o = new Uint8Array(f.buffer), mange = v => { f[0] = v; for (const x of o) h = Math.imul(h ^ x, 16777619) >>> 0; };
    m.billes.concat(m.dominos).forEach(k => { mange(k.b.position.x); mange(k.b.position.y); mange(k.b.angle); }); m.pivots.forEach(b => mange(b.angle)); mange(m.t);
    return h.toString(16);
  }

  // Le tuto : `fixe` est déjà en place, `manque` est à poser (c'est aussi la solution de référence, montrée par l'indice).
  const r = (x, y, x2, y2) => ({ t: 'rampe', x, y, x2, y2 }), o = (t, x, y, tour) => tour === undefined ? { t, x, y } : { t, x, y, r: tour };
  const TUTO = [
    { nom: 'La rampe', but: 'Il manque une rampe pour rattraper la bille.', H: 14,
      fixe: [o('bille', 1, 0), r(0, 2, 4, 4), r(0, 9, 4, 11), o('seau', 5, 12)],
      manque: [r(4, 8, 8, 6)] },
    { nom: 'Les tiges', but: 'La bille tombe tout droit. Dévie-la vers l\'entonnoir.', H: 14,
      fixe: [o('bille', 4, 0), o('entonnoir', 7, 8), o('seau', 7, 12)],
      manque: [o('tige', 4, 4)] },
    { nom: 'Les dominos', but: 'Complète la rangée : le dernier domino pousse la deuxième bille.', H: 14,
      fixe: [o('bille', 0, 0), r(0, 3, 1, 5), o('dominos', 3, 6), o('relais', 8, 6), r(5, 10, 9, 8), o('seau', 3, 12)],
      manque: [o('dominos', 6, 6)] },
    { nom: 'Le trampoline', but: 'Un mur barre la route. Fais sauter la bille par-dessus.', H: 14,
      fixe: [o('bille', 1, 0), r(4, 9, 4, 13), o('seau', 8, 12)],
      manque: [o('trampo', 1, 10, 1)] },
    { nom: 'Tout ensemble', but: 'Trois pièces manquent, et la cloche doit sonner.', H: 14,
      fixe: [o('bille', 8, 0), o('cloche', 5, 3), r(0, 5, 1, 6), o('relais', 8, 7), r(5, 11, 9, 9), o('seau', 3, 13)],
      manque: [r(5, 4, 9, 2), o('dominos', 3, 7), o('dominos', 6, 7)] },
  ];
  // Un circuit du tuto avec les pièces posées par la joueuse (ou la solution).
  const tuto = (n, poses) => ({ H: TUTO[n].H, pieces: TUTO[n].fixe.map(p => Object.assign({ fixe: 1 }, p)).concat(poses || TUTO[n].manque) });

  const api = { MAISON, C, L, R, E, DW, DH, PAS, PENTE, LONG_MAX, TRAMPO, PIECES, TUTO, tuto, px, nettoie, normal, cle, trie, corps, posable, dansTableau, longueurOk, monde, deroule, empreinte };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Bille = api;
})(typeof window !== 'undefined' ? window : globalThis);
