// ALFFA · alces, perus, raposas e cavalos: onde vivem; e como se comportam o alce e a raposa. Os corpos estão em animais.js; o peru inteiro, em aves.js (seção 8); o cavalo, em cavalo.js.
const FAUNA = {
  /* ONDE ELES VIVEM. Para acrescentar, some uma linha.
     alces: [x, z, grupo], grupo = 'macho', 'femea', 'casal' (macho e fêmea), 'mae' (fêmea e filhote) ou 'novos' (macho novo e fêmea).
            Bons lugares: mata com lago, lagoa ou rio raso a até uns 25 m. O ponto deve ficar em terra, a mais de 1 m acima da água.
     perus: [x, z, quantos], de 4 a 7. Bons lugares: clareira, beira de campo ou mata rala, em terra firme.
     Longe (60 m ou mais) das arenas dos chefões, do Forte do Poente e do Passo dos Pinheiros. Nada nasce com o jogador longe: o custo é só a linha. */
  alces: [
    [302, 88, 'casal'],    // Leste: margem do grande lago
    [-307, -108, 'mae'],   // Oeste: lagoa do noroeste
    [-251, 165, 'macho'],  // Oeste: mata do sudoeste
    [-6, -290, 'macho'],   // Norte: alto rio
    [-55, -178, 'macho'],  // entre a região central e o Norte: mata perto do rio
    [-27, 263, 'femea'],   // Sul: várzea
    [-24, 511, 'macho'],   // Planalto: brejo da Lagoa Alta
    [-30, 402, 'casal'],   // Planalto: margem do Poço da Beira
    [382, 480, 'casal'], [500, 236, 'macho'], // Sudeste: beira do Lago Sem Fim
    [100, 716, 'casal'], [-196, 716, 'macho'], // Brejo dos Afogados
  ],
  perus: [
    [-195, 11, 6],         // Oeste: orla do campo grande
    [197, 25, 5],          // Leste: clareiras da entrada
    [57, 242, 7],          // Sul: campos úmidos
    [-13, -227, 5],        // Norte: beira do campo
    [344, -178, 6],        // Nordeste
    [150, 440, 6],         // Planalto: mata aberta perto da estrada
    [-60, 440, 5],         // Planalto: beira de mata ao norte do Aqueduto
    [484, 604, 6],         // Sudeste: beira do campo do sul
  ],
  // raposas: [x, z, quantas], 1 ou 2. Beira de mata perto de gansos, perus ou corvos, longe da toca dos lobos
  raposas: [
    [-205, 40, 1], [-290, 150, 2], [208, 40, 2], [300, 92, 1], [60, 268, 1], [-24, -236, 2], [262, -300, 1], [340, -196, 2], [140, 448, 2], [-70, 452, 1], [44, 30, 1], [-404, 60, 1], [396, 268, 1], [470, 590, 2], [600, -200, 1], [440, 0, 2]
  ],
  // cavalos: [x, z, quantos, sorteio], de 1 a 6, em campo aberto. A cor e o porte de cada um vêm do número dele; o quarto valor, se houver, troca as cores do bando
  cavalos: [
    [-262, 46, 6], [-250, -134, 2], [240, 122, 4], [216, 10, 1], [98, 240, 5, 2], [54, -262, 3], [-112, -236, 1], [322, -302, 6, 5], [274, -392, 3], [356, -238, 1], [128, 468, 4], [-216, 426, 2], [68, 76, 1, 1], [-404, -150, 5, 3], [-424, 236, 3, 6], [422, 160, 3, 4],
    [-860, -100, 4, 1], [-1010, -90, 5, 4], [-1190, 230, 6, 2], [-1340, -90, 4, 7], [-1130, 560, 3, 5], [-1480, 130, 5, 8], [-1600, 520, 4, 3], [-880, 300, 3, 6], [-1700, -120, 5, 1], [-2000, -20, 4, 2], [-1780, 430, 6, 3], [-1940, 840, 4, 5], [-1420, 620, 5, 7], [-1000, 620, 6, 4] // Terras Vastas
  ],
  GRUPOS: { macho: [0, 1], femea: [1, 1], casal: [0, 2], mae: [1, 2], novos: [3, 2] }, // [primeiro algarismo de i, quantos]: 0 macho, 1 fêmea, 2 filhote, 3 macho novo, 4 fêmea
  rebanhos() { return this.alces.map(([x, z, g], k) => { const [s, q] = this.GRUPOS[g] || this.GRUPOS.macho; return ['alce', x, z, q, 9000 + k * 10 + s]; }).concat(this.raposas.map(([x, z, n], k) => ['raposa', x, z, n, 11000 + k * 10]), this.cavalos.map(([x, z, n, q = 0], k) => ['cavalo', x, z, n, 12000 + k * 10 + q * 100])); },
  bandos() { return this.perus.map(([x, z, n]) => ['peru', x, z, n]); },
  dadosAlce(i) { const D = DADOS.animais.alce, k = [null, 'femea', 'filhote', 'novo', 'femea'][i % 10]; return this['d' + k] ||= k ? { ...D, ...D.sexos[k], sexo: k } : { ...D, sexo: 'macho' }; },

  /* ---------- alce ---------- */
  // rumo livre: procura, de pouco em pouco, a menor volta que passe por fora de troncos, paredes e água funda, na largura do corpo e da galhada
  anda(a, dt, x, z, vel, evita = true) { const g = Math.atan2(-x, -z); if (evita && (a.tDesv = (a.tDesv || 0) - dt) < 0) { a.tDesv = vel > 3 ? .10 : .22; const L = a.d.larg ?? (a.d.sexo === 'macho' ? .72 : .45), h0 = a.d.larg ? .3 : .9, h1 = a.d.larg ? .5 : 1.5, al = Math.min(Math.hypot(x, z), vel > 3 ? 5 : 2.8), livre = h => { const s = Math.sin(h), c = Math.cos(h); let m = 0; for (let q = .9; q <= al + .01; q += .8) { const X = a.p.x - s * q, Z = a.p.z - c * q, y = altura(X, Z); if (nivelAgua(X, Z) - y > a.d.vau - .1) return m; for (const l of [0, L, -L]) if (bloqueado(X + c * l, y + h0, Z - s * l) || bloqueado(X + c * l, y + h1, Z - s * l)) return m; m = q; } return 9; };
      let n = 0, v = -1; const t = a.lado || 1; for (const k of [0, .35 * t, -.35 * t, .75 * t, -.75 * t, 1.2 * t, -1.2 * t, 1.8 * t, -1.8 * t]) { const f = livre(g + k); if (f > v + .4) { v = f; n = k; } if (f === 9) break; } a.desv = n; if (n) a.lado = Math.sign(n); }
    const h = g + (evita ? a.desv || 0 : 0), fundo = nivelAgua(a.p.x, a.p.z) - altura(a.p.x, a.p.z); if (fundo > .3) vel *= lerp(1, .55, lim((fundo - .3) / .6, 0, 1)); // a água segura as pernas
    const x0 = a.p.x, z0 = a.p.z; moveAnimal(a, dt, -Math.sin(h), -Math.cos(h), vel); a.preso_ = Math.hypot(a.p.x - x0, a.p.z - z0) < vel * dt * .25 ? (a.preso_ || 0) + dt : 0; if (a.preso_ > .7) { a.lado = -(a.lado || 1); a.preso_ = 0; a.tDesv = .8; a.desv = 2.2 * a.lado; } },
  vol(a, alc) { const d = Math.hypot(a.p.x - J.pos.x, a.p.z - J.pos.z); return J.camSub ? 0 : Math.max(0, 1 - d / alc) ** 1.6; },
  passadas(a, dt) { if (a.vel < 2.5) return; a.tPasso = (a.tPasso || 0) - dt; if (a.tPasso < 0) { a.tPasso = a.vel > 6.4 ? .26 : .30; SOM.passoAlce(this.vol(a, 34)); if (a.vel > 5 && !(nivelAgua(a.p.x, a.p.z) > altura(a.p.x, a.p.z))) PARTIC.poeira(a.p.x, a.p.y, a.p.z, .9, noChaoDe(a.p.x, a.p.y, a.p.z) === 'grama'); } },
  familia: (a, f) => { for (const b of J.animais) if (b.tipo === 'alce' && b !== a && b.est !== 'morto' && b.p.distanceTo(a.p) < 26) f(b); },
  zanga(a, espera) { if (a.d.manso || a.est === 'morto') return; a.est = 'caca'; a.fase = 'avisa'; a.t = a.tAviso = espera; a.raiva = Math.max(a.raiva || 0, 1); SOM.bufaAlce(this.vol(a, 40)); },
  ferido(a) { if (a.tipo !== 'alce') return this[a.tipo + 'Ferido'](a); a.m.dor?.(Math.random() < .5 ? -1 : 1); SOM.bramaAlce(this.vol(a, 60), a.d.manso); const perto = Math.hypot(a.p.x - J.pos.x, a.p.z - J.pos.z);
    if (a.d.manso) { a.est = 'foge'; a.t = 5; this.familia(a, b => b.est === 'pasta' && this.zanga(b, .5)); return; }
    if (a.vida < a.d.vida * .22 && a.d.sexo !== 'macho') { a.est = 'foge'; a.t = 7; } // só o macho velho luta até o fim
    else if (a.est !== 'caca') { a.raiva = 2; this.zanga(a, perto < 12 ? .55 : 1.1); } else { a.raiva = 2; if (a.fase === 'avisa') a.t = Math.min(a.t, .35); }
    this.familia(a, b => { if (b.est === 'pasta') { if (b.d.manso || Math.random() < .5) { b.est = 'foge'; b.t = 5 + Math.random() * 2; } else this.zanga(b, 1.2); } }); },
  alce(a, dt, d, dx, dz, percebe, covil) { if (a.tipo !== 'alce') return this[a.tipo](a, dt, d, dx, dz, percebe, covil); const D = a.d, P = J.pos, o = a.m.o; let pasta = false, bote = false, esp = null, f = 0; a.folgaA = (a.folgaA || 0) - dt; a.golpeV = (a.golpeV || 0) - dt;
    if (a.est === 'pasta') { a.t -= dt; if (a.t < 0) this.proximo(a);
      if (a.alvo) { const x = a.alvo[0] - a.p.x, z = a.alvo[1] - a.p.z; if (Math.hypot(x, z) < (a.molha ? .5 : 1.2) || (a.tAl = (a.tAl || 0) + dt) > 26) { a.alvo = null; a.tAl = 0; a.t = Math.max(a.t, 5 + Math.random() * 9); } else this.anda(a, dt, x, z, D.andar * (D.manso ? 1.25 : 1)); } else { a.vel = 0; pasta = d > D.aviso * 1.3; if (D.sexo === 'macho' && (a.tVoz = (a.tVoz ?? 20 + Math.random() * 40) - dt) < 0) { a.tVoz = 35 + Math.random() * 60; SOM.bramaAlce(this.vol(a, 70) * .6); } }
      const lim_ = D.aviso * (J.vel > 5 ? 1.25 : 1) * lerp(1, percebe, .8) * (CICLO.noite > .6 ? .8 : 1); if (d < lim_ && !J.morto && !NPCS.c && !covil && a.folgaA < 0 && Math.abs(P.y - a.p.y) < 4) { if (D.manso) { a.est = 'foge'; a.t = 3.5; this.familia(a, b => b.est === 'pasta' && !b.d.manso && this.zanga(b, 1.8)); } else this.zanga(a, 2.6); } }
    else if (a.est === 'foge') { a.t -= dt; const m = D.manso && this.mae(a), X = m && m.p.distanceTo(a.p) > 5 ? [m.p.x - a.p.x - dx * .4, m.p.z - a.p.z - dz * .4] : [-dx + (a.cx - a.p.x) * .15, -dz + (a.cz - a.p.z) * .15]; this.anda(a, dt, ...X, D.correr); this.passadas(a, dt); if (a.t < 0) { a.est = 'pasta'; a.t = 3; a.alvo = null; a.folgaA = 1; } }
    else if (a.est === 'volta') { const x = a.cx - a.p.x, z = a.cz - a.p.z; this.anda(a, dt, x, z, D.andar * 1.9); if (Math.hypot(x, z) < 9 || (a.tV = (a.tV || 0) + dt) > 40) { a.est = 'pasta'; a.t = 4; a.tV = 0; a.raiva = 0; if (d > 25) a.vida = D.vida; } if (d < D.aviso * .7 && a.folgaA < 0 && !J.morto && !covil) this.zanga(a, 1.6); }
    else { // zangado: avisa, investe, bate, recua
      const longe = Math.hypot(a.p.x - a.cx, a.p.z - a.cz) > D.territorio, alvo = Math.atan2(-dx, -dz), olha = k => { a.dir += lim(MOV.ang(alvo - a.dir), -dt * k, dt * k); };
      if (J.morto || covil || J.nado && d > 5 || longe || d > 40) { a.est = 'volta'; a.folgaA = 3; a.raiva = 0; }
      else if (a.fase === 'avisa') { a.t -= dt; a.vel *= .85; olha(2.6); esp = 'aviso'; f = lim(1 - a.t / a.tAviso, 0, 1) * (a.tAviso > 1.5 ? 1 : .25); if (a.tAviso > 1.5 && a.golpeV < 0 && f > .25) { a.golpeV = .75; SOM.raspaAlce(this.vol(a, 30)); }
        if (d > D.calma && (a.raiva || 0) < 2) { a.est = 'pasta'; a.t = 3; a.alvo = null; a.folgaA = .5; a.raiva = 0; } else if (a.t < 0) { a.fase = 'investe'; a.t = 5; a.dirI = null; SOM.bramaAlce(this.vol(a, 60)); } }
      else if (a.fase === 'investe') { a.t -= dt; bote = true; this.passadas(a, dt); const v = D.correr * Math.min(1, .35 + (5 - a.t) * .75); // de perto ele não corrige mais o rumo: sair de lado funciona
        if (d < 5.5) { a.dirI ??= a.dir + lim(MOV.ang(alvo - a.dir), -.5, .5); moveAnimal(a, dt, -Math.sin(a.dirI), -Math.cos(a.dirI), v); a.dirI += lim(MOV.ang(alvo - a.dirI), -dt * .9, dt * .9); } else { a.dirI = null; this.anda(a, dt, dx, dz, v); }
        const fr = (-Math.sin(a.dir) * dx - Math.cos(a.dir) * dz) / (d || 1); if (d < 3.6 && fr > .55) { a.fase = 'bate'; a.t = 0; a.bateu = false; a.golpe = D.sexo === 'femea' || D.sexo !== 'macho' && Math.random() < .5 ? 'coice' : 'chifra'; SOM.varrePata(); } else if (a.t < 0 || d < 3.4 && fr < -.1 || d > 7 && fr < 0 && a.t < 3) { a.fase = 'recua'; a.t = 1.1; a.passou = true; a.raiva = (a.raiva || 1) - .5; } }
      else if (a.fase === 'bate') { const du = a.golpe === 'coice' ? 1.05 : .82, im = a.golpe === 'coice' ? .60 : .46; a.t += dt / du; esp = a.golpe; f = Math.min(1, a.t); if (a.t < im) { a.vel *= .90; const v = a.golpe === 'coice' ? 1.6 : 4.2; if (d > 2.45) moveAnimal(a, dt, -Math.sin(a.dir), -Math.cos(a.dir), v); olha(.7); } else a.vel *= .8;
        if (!a.bateu && a.t >= im) { a.bateu = true; const fr = (-Math.sin(a.dir) * dx - Math.cos(a.dir) * dz) / (d || 1); if (d < 3.05 && fr > .74 && Math.abs(P.y - a.p.y) < 1.5) { const n = a.golpe === 'coice' ? D.coice : D.dano, q = recebeGolpe(n, a.p); if (q === 'perfeita') { a.fase = 'tonto'; a.t = DADOS.bloqueio.atordoa; } else if (q === 'acertou' || q === 'quebrou' || q === 'aparou') { SOM.baque(q === 'aparou' ? .5 : 1); J.imp = { x: dx / (d || 1), z: dz / (d || 1), d: (a.golpe === 'coice' ? .7 : 1.5) * (q === 'aparou' ? .4 : 1) }; if (q !== 'aparou' && !J.morto && !J.monta && Math.random() < D.derruba) { J.imp = null; derruba(D.queda, a.p, 1, 1.5); } } } }
        if (a.fase === 'bate' && a.t >= 1) { a.fase = 'recua'; a.t = 1.0 + Math.random() * .7; a.raiva = (a.raiva || 1) - .5; } }
      else if (a.fase === 'tonto') { a.t -= dt; a.vel = 0; if (a.t < 0) { a.fase = 'recua'; a.t = .8; } }
      else { a.t -= dt; if (a.passou) { this.anda(a, dt, -Math.sin(a.dir), -Math.cos(a.dir), D.correr * .45); } else if (d < 4) { a.vel = 0; olha(1.6); } else { a.vel *= .85; olha(2.2); }
        if (a.t < 0) { a.passou = false; if (a.raiva <= 0 && d > 5 || d > D.calma + 3) { a.est = 'volta'; a.folgaA = 4; } else { a.fase = 'avisa'; a.t = a.tAviso = .9; } } } }
    for (const b of J.animais) if (b !== a && b.est !== 'morto' && !b.ave) { const x = a.p.x - b.p.x, z = a.p.z - b.p.z, m = (D.raio + b.d.raio) * .9, q = Math.hypot(x, z); if (q < m && q > .01) { a.p.x += x / q * (m - q) * .5; a.p.z += z / q * (m - q) * .5; } }
    a.p.y = lerp(a.p.y, solo(a.p.x, a.p.z, a.p.y), Math.min(1, dt * 12)); o.position.copy(a.p); o.rotation.y = a.dir; cambaleia(a, a.est === 'caca' && a.fase === 'tonto' ? 1 - a.t / DADOS.bloqueio.atordoa : -1, dt); if (o.visible) a.m.anima(dt, a.vel, pasta, bote, a.tonto > .02 ? 'preparo' : esp, a.tonto > .02 ? a.tonto * .6 : f); },
  mae: a => J.animais.find(b => b.tipo === 'alce' && !b.d.manso && b.est !== 'morto' && b.cx === a.cx && b.cz === a.cz),
  // para onde ir: beber ou entrar na água rasa, comer noutro canto, ou ficar onde está. O par anda junto; o filhote segue a mãe
  proximo(a) { const r = Math.random; a.t = 6 + r() * 12; a.alvo = null; a.tAl = 0; a.molha = false; const m = a.i % 10 === 2 || a.i % 10 === 4 || a.i % 10 === 1 ? J.animais.find(b => b.tipo === 'alce' && b !== a && b.est !== 'morto' && b.cx === a.cx && b.cz === a.cz && !b.d.manso) : null;
    if (m && (m.p.distanceTo(a.p) > (a.d.manso ? 5 : 9) || a.d.manso && r() < .5)) { const g = r() * 6.28, q = a.d.manso ? 2.6 : 4; a.alvo = [m.p.x + Math.cos(g) * q, m.p.z + Math.sin(g) * q]; if (a.d.manso) a.t = 2 + r() * 4; return; }
    if (CICLO.noite > .6 && r() < .6 || r() < .35) return; const agua = r() < .4 && (a.rasos ||= this.rasos(a)); if (agua && agua.length) { a.alvo = agua[r() * agua.length | 0]; a.molha = true; return; }
    for (let k = 0; k < 8; k++) { const x = a.cx + (r() - .5) * 32, z = a.cz + (r() - .5) * 32, y = altura(x, z); if (nivelAgua(x, z) - y < .5 && !bloqueado(x, y + 1, z)) { a.alvo = [x, z]; return; } } },
  rasos(a) { const l = []; for (let i = 0; i < 260 && l.length < 10; i++) { const g = i * 2.39996, q = Math.sqrt(i / 260) * 30, x = a.cx + Math.cos(g) * q, z = a.cz + Math.sin(g) * q, f = nivelAgua(x, z) - altura(x, z); if (f > .28 && f < .78 && Math.abs(nivelAgua(x + 3, z) - nivelAgua(x - 3, z)) < .15) l.push([x, z]); } return l; },
  botoes: () => '<h3>Alce e peru</h3><div class="itens"><button data-fauna="macho">Chamar alce</button><button data-fauna="mae">Chamar fêmea e filhote</button><button data-fauna="peru">Chamar perus</button><button data-fauna="raposa">Chamar raposas</button><button data-fauna="cavalo">Chamar cavalos</button><button data-fauna="urso">Chamar urso-cinzento</button><button data-fauna="lince">Chamar lince</button><button data-fauna="coelho">Chamar coelhos</button><button data-fauna="castor">Chamar castores</button><button data-fauna="esquilo">Chamar esquilos</button><button data-fauna="pardal">Chamar pardais</button></div>',
  chama(g) { const x = J.pos.x - Math.sin(J.s.dir) * 18, z = J.pos.z - Math.cos(J.s.dir) * 18; if (g === 'peru') return AVES.chama('peru', 6); if (g === 'pardal') return AVES.chama('pardal', 9); if (g === 'esquilo') { this.nq = (this.nq || 0) + 1; return [0, 1].map(i => nasce(g, x, z, 18500 + this.nq * 10 + i)); } if (g === 'castor') { this.nk = (this.nk || 0) + 1; return [0, 1].map(i => nasce(g, x, z, 17500 + this.nk * 10 + i)); } if (g === 'lince' || g === 'coelho') { this.nl = (this.nl || 0) + 1; const L = []; for (let i = 0; i < (g === 'lince' ? 1 : 7); i++) L.push(nasce(g, x, z, (g === 'lince' ? 14500 : 15500) + this.nl * 20 + i)); return L; } if (g === 'urso') { this.nu = (this.nu || 0) + 1; return [nasce('urso', x, z, 13500 + this.nu * 10 + this.nu % 7 + 1)]; } if (g === 'raposa' || g === 'cavalo') { const n = (g === 'raposa' ? 11500 : 12500) + (this.nc = (this.nc || 0) + 10); return Array.from({ length: g === 'raposa' ? 2 : 4 }, (_, i) => nasce(g, x, z, n + i)); } const [s, q] = this.GRUPOS[g], n = 9500 + (this.nc = (this.nc || 0) + 10) + s, l = []; for (let i = 0; i < q; i++) l.push(nasce('alce', x, z, n + i)); return l; } };
document.addEventListener('click', e => { const t = e.target.closest?.('button')?.dataset.fauna; if (t) { fecha(); FAUNA.chama(t); } });

/* ---------- raposa-vermelha ----------
   est: 'pasta' (anda, fareja), 'foge', 'caca' (fase: espreita, bote, come). A pose toda sai de anima(): esp 'espreita' agacha, esp 'come' baixa a cabeça, bote abre a boca.
   Quem mata quem passa por FAUNA.abate: um ponto só, sem XP para o jogador. */
Object.assign(FAUNA, {
  tCaca: 45, tLobo: 60, // J.t em que a próxima caçada pode começar
  // tira vida de um bicho em nome de outro. Devolve true se matou. Bicho simulado por outro aparelho (meu === false): quem trata é abateLonge, se houver
  abate(v, n, quem) { if (v.est === 'morto') return false; if (v.meu === false) return !!this.abateLonge?.(v, n, quem); v.vida -= n; if (v.vida > 0) { if (v.tipo === 'raposa') this.assustaR(v, quem.p, 4); if (v.tipo === 'coelho' || v.tipo === 'lebre') this.assustaC(v, quem.p, 4); if (v.tipo === 'antilocapra') this.assustaA(v, quem.p, 6); if (v.tipo === 'esquilo') this.assustaE(v, quem.p, 5); return false; } v.vida = 0; v.est = 'morto'; v.t = 60; v.vel = 0; v.saque = v.d.carne; v.cacador = { x: quem.p.x, z: quem.p.z }; return true; },
  // corpo no chão, separação dos outros bichos e pose: o fim de quadro de raposa e cavalo
  fecha(a, dt, pasta, bote, esp, f, y = null) { const o = a.m.o, p = a.p; for (const b of J.animais) if (b !== a && b.est !== 'morto' && !b.ave && b !== J.monta) { const x = p.x - b.p.x, z = p.z - b.p.z, m = (a.d.raio + b.d.raio) * .9, q = Math.hypot(x, z); if (q < m && q > .01) { p.x += x / q * (m - q) * .5; p.z += z / q * (m - q) * .5; } }
    p.y = y ?? lerp(p.y, solo(p.x, p.z, p.y), Math.min(1, dt * 12)); o.position.copy(p); o.rotation.y = a.dir; if (o.rotation.x || o.rotation.z) o.rotation.x = o.rotation.z = 0; if (o.visible) a.m.anima(dt, a.vel, pasta, bote, esp, f); },
  assustaR(a, de, t = 5) { for (const b of J.animais) if (b.tipo === 'raposa' && b.est !== 'morto' && b.meu !== false && (b === a || b.cx === a.cx && b.cz === a.cz && b.p.distanceTo(a.p) < 24)) { if (b.est !== 'foge' && Math.random() < .35) this.vozRaposa(b); b.est = 'foge'; b.t = Math.max(b.est === 'foge' ? b.t || 0 : 0, t); b.de = de; b.presa = null; } },
  raposaFerido(a) { a.m.dor?.(1); this.vozRaposa(a); this.assustaR(a, J.pos, 9); },
  vozRaposa(a) { const v = this.vol(a, 60); if (v > .01) SOM.lateRaposa(v); },
  raposa(a, dt, d, dx, dz, percebe) { const D = a.d, P = J.pos, r = Math.random; let pasta = false, bote = false, esp = null, f = 0, y = null; if (a.est === 'volta') a.est = 'pasta';
    const medo = D.medo * lerp(1, percebe, .9) * (J.monta ? 1.35 : J.vel > 5 ? 1.3 : J.vel > .4 ? 1 : .72) * (CICLO.noite > .6 ? .8 : 1) * (a.fase === 'come' && a.est === 'caca' ? .8 : 1); if (d < medo && !J.morto && a.est !== 'foge') this.assustaR(a, P, 5 + r() * 2);
    if (a.est === 'foge') { a.t -= dt; const x = a.p.x - a.de.x, z = a.p.z - a.de.z, l = Math.hypot(x, z) || 1, g = Math.sin(J.t * 1.7 + a.i * 2) * .55, c = Math.cos(g), s = Math.sin(g), casa = Math.hypot(a.p.x - a.cx, a.p.z - a.cz) > 75 ? .6 : 0, ux = x / l + (a.cx - a.p.x) / 75 * casa, uz = z / l + (a.cz - a.p.z) / 75 * casa; this.anda(a, dt, ux * c - uz * s, ux * s + uz * c, D.correr * (l < 12 ? 1 : .82));
      if (a.t < 0) { if (d < D.medo * 1.5) { a.t = 1.2; a.de = P; } else { a.est = 'pasta'; a.t = 3 + r() * 4; a.alvo = null; } } }
    else if (a.est === 'caca') ({ bote, esp, f, y } = this.cacaR(a, dt));
    else { a.t -= dt; if (a.t < 0) { a.t = 4 + r() * 8; a.alvo = r() < .7 ? [a.cx + (r() - .5) * 46, a.cz + (r() - .5) * 46] : null; a.passoR = r() < .35 ? 2.7 : D.andar; const par = a.i % 10 ? J.animais.find(b => b.tipo === 'raposa' && b.i === a.i - 1 && b.est === 'pasta') : null; if (par && par.p.distanceTo(a.p) > 7) { a.alvo = [par.p.x + (r() - .5) * 4, par.p.z + (r() - .5) * 4]; a.passoR = 2.7; } }
      if (a.alvo) { const x = a.alvo[0] - a.p.x, z = a.alvo[1] - a.p.z; if (Math.hypot(x, z) < 1 || (a.tAl = (a.tAl || 0) + dt) > 22) { a.alvo = null; a.tAl = 0; } else this.anda(a, dt, x, z, a.passoR || D.andar); } else a.vel = 0;
      if (J.t > this.tCaca && d > D.medo) this.escolheR(a); }
    this.fecha(a, dt, pasta, bote, esp, f, y); },
  // a caçada da raposa e do lince: espreita, salta e come. Devolve a pose do quadro
  cacaR(a, dt) { const D = a.d, r = Math.random; let bote = false, esp = null, f = 0, y = null; const v = a.presa, B = v?.b || v; if (!v || !J.animais.includes(v) || a.fase !== 'come' && (v.est === 'morto' || v.ave && (v.modo !== 'solo' || v.sup !== 'chao') || !v.ave && (v.tr || v.est === 'foge' && v.p.distanceTo(a.p) > (a.corre_ ? 26 : 7)))) this.desisteR(a);
      else { const x = v.p.x - a.p.x, z = v.p.z - a.p.z, q = Math.hypot(x, z); a.t -= dt;
        if (a.fase === 'espreita') { esp = 'espreita'; this.anda(a, dt, x, z, q > 15 ? 2.8 : q > 8 ? 1.8 : 1.2); if (q > 17) esp = null; if (D.arranca && q < D.arranca && !a.corre_) { a.corre_ = true; this.espantaAves(B, a); a.t = 7; } if (a.corre_ && a.fase === 'espreita') { esp = null; this.anda(a, dt, x, z, D.correr * (a.t > 4.6 ? 1.32 : .75)); /* arrancada curta; depois cansa */ } if (q < 11 && !a.corre_ && r() < dt * .05) { this.espantaAves(B, a); this.desisteR(a); } else if (q < (D.bote || 3.3)) { a.fase = 'bote'; a.t = .55; a.p0 = a.p.clone(); a.alvoB = [v.p.x, v.p.z]; a.certo = r() < (D.caca[v.tipo] || 0); a.foi = false; } else if (a.t < 0) this.desisteR(a); }
        else if (a.fase === 'bote') { const u = lim(1 - a.t / .55, 0, 1), X = a.certo ? v.p.x : a.alvoB[0], Z = a.certo ? v.p.z : a.alvoB[1], w = Math.atan2(a.p0.x - X, a.p0.z - Z), k = suave(0, 1, u) * .92; bote = true; if (a.tipo === 'lince' || a.tipo === 'puma') { esp = 'bote'; f = u; } a.vel = 6; a.dir += lim(MOV.ang(w - a.dir), -dt * 9, dt * 9); a.p.x = lerp(a.p0.x, X, k); a.p.z = lerp(a.p0.z, Z, k); y = solo(a.p.x, a.p.z, a.p0.y) + Math.sin(u * Math.PI) * .62;
          if (!a.certo && u > .4 && !a.foi) { a.foi = true; this.espantaAves(B, a); } if (u >= 1) { if (a.certo && this.abate(v, 999, a)) { B.semRaposa = true; a.fase = 'come'; a.t = 11 + r() * 5; this.espantaAves(B, a); } else { this.desisteR(a); a.t = 2; } } }
        else { esp = 'come'; if (q > .62) { this.anda(a, dt, x, z, 1.2, false); esp = null; } else { a.vel = 0; a.dir += lim(MOV.ang(Math.atan2(-x, -z) - a.dir), -dt * 4, dt * 4); } if (v.t < 6) v.t = 6; if (a.t < 0) { v.saque = 0; v.t = 1; this.desisteR(a); } } }
    return { bote, esp, f, y }; },
  desisteR(a) { a.corre_ = false; a.est = 'pasta'; a.fase = null; a.presa = null; a.alvo = null; a.t = 1 + Math.random() * 3; a.vel = 0; },
  // presa: ave pousada no chão, de bando com três ou mais, longe do jogador. Cada bando perde no máximo uma até ele sair de perto
  escolheR(a) { let m = null, q = 50; const dono = a.tipo === 'raposa' ? this : a; for (const b of J.animais) { if (b.est === 'morto' || !a.d.caca[b.tipo] || b.cav || b === J.monta || (b.ave ? b.modo !== 'solo' || b.sup !== 'chao' || b.b.semRaposa || b.b.meu === false : b.meu === false || b.tr || b.est !== 'pasta') || Math.hypot(b.p.x - J.pos.x, b.p.z - J.pos.z) < 15) continue; const d = b.p.distanceTo(a.p); if (d < q && (!b.ave || b.b.aves.filter(c => c.est !== 'morto').length > (b.tipo === 'pardal' ? 1 : 2))) { q = d; m = b; } } const [t0, t1] = a.d.descanso; if (!m) { dono.tCaca = J.t + 6; return false; } dono.tCaca = J.t + lerp(t0, t1, Math.random()); a.est = 'caca'; a.fase = 'espreita'; a.presa = m; a.t = 45; return true; },
  espantaAves(B, de) { if (B.tipo === 'coelho' || B.tipo === 'lebre') return this.assustaC(B, de.p, 4); if (B.tipo === 'antilocapra') return this.assustaA(B, de.p, 6); if (B.tipo === 'cavalo') { for (const b of J.animais) if (b.tipo === 'cavalo' && !b.cav && b.est !== 'morto' && b.meu !== false && b.p.distanceTo(B.p) < 30) { b.est = 'foge'; b.t = 4 + Math.random() * 3; b.medroso = Math.max(b.medroso || 0, 10); } return; } if (B.tipo === 'esquilo') return this.assustaE(B, de.p, 5); if (B.tipo === 'peru') B.ferido = { x: de.p.x, y: de.p.y, z: de.p.z }; else AVES.assusta(B, de.p.x, de.p.z); },
  /* ---------- lobo atrás de raposa ---------- */
  // o lobo que está em paz persegue; chama-se a cada quadro, depois dos animais (cavalo.js). est 'persegue' só existe no lobo
  cacadas(dt) { const A = J.animais, r = Math.random; if ((this.tOlha = (this.tOlha || 0) - dt) < 0) { this.tOlha = .4; for (const a of J.fauna) if (a.cacador && a.modo === 'morta') a.cacador = null; for (const B of AVES.bandos) if (!B.on) B.semRaposa = false;
      for (const a of A) { if (a.tipo !== 'raposa' || a.est === 'morto' || a.meu === false) continue; for (const l of A) { if (l.tipo !== 'lobo' || l.chefe || l.est === 'morto' || l.meu === false) continue; const d = l.p.distanceTo(a.p); if (d > 24) continue; if (l.est === 'pasta' && J.t > this.tLobo && Math.hypot(l.p.x - l.cx, l.p.z - l.cz) < l.d.territorio * .7) { this.tLobo = J.t + 170 + r() * 160; l.est = 'persegue'; l.presa = a; l.t = 9; l.pique = 8.6 + r() * 1.9; this.assustaR(a, l.p, 4); } else if (d < 13 && a.est !== 'foge') this.assustaR(a, l.p, 3); } } }
    for (const l of A) { if (l.est !== 'persegue' || l.grande || l.meu === false) continue; const v = l.presa, dj = Math.hypot(l.p.x - J.pos.x, l.p.z - J.pos.z); l.t -= dt; if (!v || dj < 13 && !J.morto) { l.est = 'pasta'; l.t = 1; l.presa = null; continue; }
      const x = v.p.x - l.p.x, z = v.p.z - l.p.z, d = Math.hypot(x, z); if (v.est === 'morto') { if (d > .9) moveAnimal(l, dt, x, z, 1.4); else { l.vel = 0; if (v.t < 4) v.t = 4; } if (l.t < 0) { v.saque = 0; v.t = 1; l.est = 'volta'; l.presa = null; } continue; }
      if (l.t < 0 || Math.hypot(l.p.x - l.cx, l.p.z - l.cz) > l.d.territorio) { l.est = 'volta'; l.presa = null; continue; } v.de = l.p; if (v.est !== 'foge') this.assustaR(v, l.p, 3); moveAnimal(l, dt, x, z, l.t > 2.6 ? l.pique : 6.8); if (d < 1.35 && !(l.morde > J.t)) { l.morde = J.t + .8; SOM.rosnado(this.vol(l, 45) * .7); if (this.abate(v, 34, l)) l.t = 12; } } } });

/* ---------- vozes e passos do alce (síntese, como os outros bichos) ---------- */
Object.assign(SOM, {
  lateRaposa(v = 1) { if (!this.ctx || this.mudo) return; for (let i = 0; i < 2 + (Math.random() * 2 | 0); i++) AVES.voz({ notas: [[0, 540], [.04, 820], [.15, 470]], vol: .16 * v, res: [[950, 3, 1], [1900, 3, .6], [3100, 3, .25]], rouco: .55, fr: 45, sopro: .3, em: i * .26 }); }, // latido curto e rouco
  // macho: grunhido nasal curto e fundo; filhote: balido fino
  bramaAlce(v = 1, fino = false) { if (v < .01) return; if (fino) return this.garganta([[0, 330], [.10, 420], [.42, 300]], .16 * v, .35, .15); this.garganta([[0, 88], [.09, 132], [.34, 118], [.52, 76]], .34 * v, .6, .30); this.garganta([[0, 60], [.12, 84], [.40, 62]], .20 * v, .8, .25, .03); if (Math.random() < .5) this.garganta([[0, 92], [.08, 128], [.30, 84]], .24 * v, .6, .3, .72); },
  bufaAlce(v = 1) { if (v < .01) return; this.ruido(820, .7, .36, .20 * v, 330); this.ruido(420, .8, .30, .12 * v, 200, 'bandpass', .42); this.garganta([[0, 70], [.12, 86], [.30, 58]], .12 * v, .9, .6, .05); },
  raspaAlce(v = 1) { if (v < .01) return; this.ruido(520, .8, .28, .20 * v, 210); this.tom(74, .10, .12 * v, 48, 'sine', .20); },
  passoAlce(v = 1) { if (v < .01) return; this.tom(66, .13, .30 * v, 36); this.ruido(230, 1, .09, .26 * v, 110); this.ruido(1300, 1, .04, .05 * v, 800, 'bandpass', .02); } });
