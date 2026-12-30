// ALFFA · BREJO DOS AFOGADOS, o extremo sul: terra baixa e encharcada ao pé do Planalto, com névoa rasteira, lagoas turvas e uma floresta inteira de árvores mortas de pé. Houve ali uma
// vila de turfeiros; a água subiu devagar, primeiro sobre o cemitério, depois sobre a capela, e eles foram erguendo passarelas até não haver mais para onde. Entra-se pela Mata do Duelo
// (oeste), descendo do Planalto (norte), pelo Lago Sem Fim (leste) e, por baixo da terra, da Várzea (Passagem dos Afogados, em cavernas.js). Contorno: CONTORNO_BR, em terreno.js.

/* ============================== 1. FORMA ============================== */
const BR_N = 1.6, BR_LAGOA = { x: 32, z: 756 }, BR_CAPELA = { x: 42, z: 752 }, BR_CEM = { x: -146, z: 762 }, BR_TURFA = { x: 224, z: 766 };
// a descida do Planalto: [x, z, altura] pelo eixo
const BR_DESCE = [[-22, 540, 35.4], [-28, 556, 34.8], [-29, 574, 31.6], [-31, 594, 26.4], [-37, 613, 20.4], [-49, 632, 13.8], [-66, 649, 8], [-86, 664, 4], [-98, 682, 3]];
function brDescida(x, z) { let m = 60, h = 0; for (let i = 1; i < BR_DESCE.length; i++) { const [d, t] = distSeg(x, z, BR_DESCE[i - 1], BR_DESCE[i]); if (d < m) { m = d; h = lerp(BR_DESCE[i - 1][2], BR_DESCE[i][2], t); } } return [m, h]; }
function brejoRelevo(x, z, h) { // quase plano: baixios, montículos de turfa e, nas beiras, as subidas para as regiões vizinhas
  let y = 2.75 + (h - 3) * .28 + 1.3 * (ruido(x / 27 + 6, z / 27 + 40) - .5) + .9 * suave(.62, .85, ruido(x / 9 + 4, z / 9 + 71));
  y += 6.5 * suave(-172, -236, x) * suave(700, 660, z) + 6.5 * suave(222, 284, x) * suave(712, 676, z) + 3.5 * suave(18, 4, borda(x, z)) * (z > 690 ? 1 : 0);
  if (z < 700 && x > -150 && x < 60) { const [d, a] = brDescida(x, z); y = lerp(a, y, suave(8, 40, d + (ruido(x / 11, z / 11 + 3) - .5) * 7)); }
  return y; }

/* ---------- traçado ---------- */
const BR_TRILHAS = [
  [[6, 542], [-6, 550], [-20, 558], [-28, 572], [-31, 594], [-37, 613], [-49, 632], [-66, 649], [-86, 664], [-97, 682], [-92, 700]],                                              // desce do Planalto
  [[-342, 582], [-318, 598], [-292, 611], [-260, 627], [-232, 634], [-206, 641], [-180, 653], [-150, 669], [-122, 685], [-92, 700], [-62, 710], [-34, 705], [-6, 695], [24, 687], [56, 681], [90, 679], [124, 685], [156, 691], [186, 684], [214, 670], [236, 659], [258, 649], [280, 640], [300, 630], [322, 620], [344, 612], [366, 606]], // da Mata do Duelo ao Lago Sem Fim
  [[-122, 685], [-140, 703], [-152, 724], [-154, 744], [-166, 768], [-160, 792], [-136, 812], [-102, 826], [-64, 832], [-28, 826], [8, 828], [48, 834], [90, 830], [126, 816], [158, 800], [186, 788], [208, 778]], // volta do sul: cemitério e turfeira
  [[208, 778], [212, 752], [206, 726], [194, 704], [186, 684]],
  [[88, 624], [89, 640], [90, 660], [90, 679]],                                                                                                                                       // da boca da passagem
  [[134, 280], [127, 295], [118, 306], [107, 311], [98, 320], [90, 330], [86, 338]] ];                                                                                                 // na Várzea, até a outra boca
const BR_LOCAIS = [[BR_CEM.x, BR_CEM.z, 25], [BR_TURFA.x, BR_TURFA.z, 20], [90, 619, 12], [24, 565, 14]];
// lagoas: as de sempre, uma por uma, e as poças sorteadas entre as trilhas
const BR_AGUAS = (() => { const L = [
    { tipo: 'lago', id: 'lagoa-afogados', x: BR_LAGOA.x, z: BR_LAGOA.z, rx: 72, rz: 41, giro: .08, n: BR_N, f: 1.75, sem: 4, irregular: .26, rampa: 6, ilhas: [{ x: BR_CAPELA.x, z: BR_CAPELA.z - 3, r: 13, h: .75 }, { x: 74, z: 770, r: 7, h: .7 }, { x: -4, z: 766, r: 8, h: .8 }, { x: 8, z: 738, r: 5, h: .5 }] },
    { tipo: 'lago', id: 'aguas-do-cemiterio', x: BR_CEM.x + 18, z: BR_CEM.z + 6, rx: 23, rz: 21, giro: .5, n: BR_N, f: .62, sem: 9, irregular: .3, rampa: 5, ilhas: [{ x: BR_CEM.x + 21, z: BR_CEM.z - 4, r: 5, h: .5 }] },
    { tipo: 'lago', id: 'vau-podre', x: -62, z: 710, rx: 24, rz: 14, giro: -.1, n: BR_N, f: .52, sem: 3, irregular: .25, rampa: 5 },
    { tipo: 'lago', id: 'vau-do-meio', x: 140, z: 689, rx: 25, rz: 13, giro: .15, n: BR_N, f: .55, sem: 6, irregular: .25, rampa: 5 },
    { tipo: 'lago', id: 'vau-do-sul', x: -46, z: 829, rx: 22, rz: 12, giro: 0, n: BR_N, f: .52, sem: 8, irregular: .28, rampa: 5 },
    { tipo: 'lago', id: 'cova-de-turfa', x: 240, z: 772, rx: 11, rz: 8, giro: .2, n: BR_N, f: 1.3, sem: 5, irregular: .12, rampa: 1.4 }];
  const fixos = L.map(l => [l.x, l.z, Math.max(l.rx, l.rz)]); for (let k = 0, n = 0; n < 24 && k < 3000; k++) { const x = -280 + hash(k, 911) * 600, z = 640 + hash(k, 918) * 215, r = 6 + hash(k, 925) ** 1.6 * 13, folga = r * 1.35; if (distPoligono(x, z, CONTORNO_BR) < folga + 13 || x > 270 && z < 740 || brDescida(x, z)[0] < folga + 26 || BR_LOCAIS.some(l => Math.hypot(x - l[0], z - l[1]) < l[2] + folga) || BR_TRILHAS.some(P => P.some((p, i) => i && distSeg(x, z, P[i - 1], p)[0] < folga + 5)) || fixos.some(f => Math.hypot(x - f[0], z - f[1]) < f[2] + folga + 4)) continue;
    n++; fixos.push([x, z, r]); L.push({ tipo: 'lago', id: 'poca-' + n, x: Math.round(x), z: Math.round(z), rx: r, rz: r * (.6 + hash(k, 932) * .35), giro: hash(k, 939) * 3, n: BR_N, f: r > 13 ? 1.5 : .4 + r * .055, sem: k % 11, irregular: .32, rampa: 4 }); } return L; })();
const brLivre = (x, z, f) => distPoligono(x, z, CONTORNO_BR) > 18 && brDescida(x, z)[0] > 14 && BR_LOCAIS.every(l => Math.hypot(x - l[0], z - l[1]) > l[2] + f) && BR_AGUAS.every(a => Math.hypot(x - a.x, z - a.z) > Math.max(a.rx, a.rz) * 1.25 + f) && BR_TRILHAS.every(P => P.every((p, i) => !i || distSeg(x, z, P[i - 1], p)[0] > f));
const brPontos = (n, sem, f, longe) => { const l = []; for (let k = 0; l.length < n && k < 4000; k++) { const x = -290 + hash(k, sem) * 620, z = 620 + hash(k, sem + 7) * 240; if (brLivre(x, z, f) && l.every(p => Math.hypot(p[0] - x, p[1] - z) > longe)) l.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10]); } return l; };
const BR_TRONCOS = brPontos(16, 2203, 5, 38), BR_FRUTAS = brPontos(20, 2311, 4, 40).filter(([x, z]) => BR_TRONCOS.every(c => Math.hypot(c[0] - x, c[1] - z) > 9));

/* ============================== 2. PEÇAS ============================== */
// passarela podre sobre a água: tábuas faltando, trechos caídos. falha(s): onde já não há piso; vergada(s): quanto o trecho afundou
const brPassarela = (K, o, x0, z0, x1, z1, sem, larg = 1.5, y = BR_N + .55) => { const L = Math.hypot(x1 - x0, z1 - z0), buraco = s => ruido(s / 2.6 + sem * 13, sem * 3.7) > .74 && s > 2 && s < L - 2; lesteTrapiche(K, o, x0, z0, x1, z1, larg, y, s => !buraco(s), s => .34 * suave(.45, .85, ruido(s / 7 + sem * 5, sem))); };
// lápide: laje em pé com o topo mais estreito, quase sempre torta; caída, fica deitada na lama
function brLapide(K, o, x, z, h, ry, inc, caida) { const y = altura(x, z), c = CORES_PEDRA[o.r() * 8 | 0], k = { ch: .05, jit: .035, cor: c, mus: P => lim(.95 - (P.y - y) / 1.1, .3, .95) }; if (caida) { bp(o, x, y + .1, z, .74, .16, h + .2, { ry, rx: o.ale(-.1, .1), mus: .8, cor: c }); return; } const M = mz(x, y - .25, z, ry, inc, o.ale(-.13, .13)), em = (a, b) => M.clone().multiply(new T.Matrix4().makeTranslation(a, b, 0)); o.bloco('pedra', em(0, (h + .25) / 2), .74, h + .25, .17, k); o.bloco('pedra', em(0, h + .33), .5, .2, .165, k); K.redondo(x, z, .34, h); if (o.r() < .5) bp(o, x, altura(x, z) + .02, z + Math.cos(ry) * .3, 1, .16, .5, { ry, mus: .9 }); }
// turfa cortada em tijolos e empilhada para secar
const brTurfa = (o, x, z, n, a) => { for (let l = 0; l < 4; l++) for (let i = 0; i < n - l; i++) { const s = (i - (n - l) / 2 + .5) * .62, X = x + Math.cos(a) * s, Z = z - Math.sin(a) * s; if (l > 1 && o.r() < .3) continue; for (const q of [-.2, .2]) o.bloco('casca', mz(X + Math.sin(a) * q, altura(x, z) + .1 + l * .2, Z + Math.cos(a) * q, a + o.ale(-.12, .12), 0, 0), .54, .19, .34, { ch: .04, jit: .05, cor: ['#3a2d22', '#2f251d', '#443628'][o.r() * 3 | 0], v: .2 }); } };

/* ============================== 3. CONSTRUÇÕES ============================== */
const BR_OBRAS = [
  /* ---------- Cemitério Afundado: um lado em terra, o outro já debaixo da água ---------- */
  { x: BR_CEM.x, z: BR_CEM.z - 4, faz: K => K.local(BR_CEM.x, BR_CEM.z, o => { const { x, z } = BR_CEM;
      for (let f = 0; f < 5; f++) for (let i = 0; i < 6; i++) { const X = x - 9 + i * 4.3 + o.ale(-.5, .5), Z = z - 12 + f * 5 + o.ale(-.5, .5), t = o.r(), h = o.ale(.75, 1.25); if (t < .14 || Math.abs(X - x + 3) < 1.8 && Math.abs(Z - z + 2) < 2.6 || trilhas(X, Z) < 2.6) continue; if (t < .34) sulCruz(o, X, Z, o.ale(-.3, .3)); else brLapide(K, o, X, Z, h, o.ale(-.25, .25), o.ale(-.26, .22), t > .86); }
      // muro baixo em volta, comido pela lama, e o portão de ferro que sobrou
      K.muro(o, x - 13, z - 15, x - 13, z + 12, [[0, 1.2], [6, 1], [9, .35], [14, .9], [20, 1.1], [27, .4]], .55); K.muro(o, x - 13, z - 15, x - 3.2, z - 16, [[0, 1.2], [4, .8], [9.8, 1.5]], .55); K.muro(o, x + .8, z - 16, x + 19, z - 15, [[0, 1.5], [5, .9], [9, .3], [13, 1], [18.2, .5]], .55); K.muro(o, x + 20, z - 13, x + 22, z + 13, [[0, .7], [8, 1.1], [14, .3], [20, .9], [26, .5]], .55);
      for (const [a, h] of [[-3.2, 2.5], [.8, 2.2]]) { const X = x + a, Z = z - 16, y = altura(X, Z); for (let i = 0; i * .5 < h; i++) bp(o, X, y + .22 + i * .5, Z, .8, .5, .8, { ry: o.ale(-.05, .05), mus: .75 - i * .12 }); bp(o, X, y + Math.ceil(h * 2) * .5 + .07, Z, 1.02, .2, 1.02, { mus: .5 }); K.redondo(X, Z, .5, h); }
      { const X = x + .5, Z = z - 15.4, y = altura(X, Z), P = (a, b) => [X + a * .5, y + b, Z + a * .92]; for (let i = 0; i < 6; i++) o.barra('metal', [P(i * .34, .05), P(i * .34, 1.7 + .16 * Math.sin(i))], .035, .035, { cor: '#4d4038' }); for (const b of [.35, 1.35]) o.barra('metal', [P(-.05, b), P(1.8, b + .06)], .05, .035, { cor: '#4d4038' }); } }) },
  { x: BR_CEM.x + 5, z: BR_CEM.z + 16, faz: K => K.local(BR_CEM.x + 5, BR_CEM.z + 16, o => { // jazigo de pedra, afundado de um lado, e um caixão que a água trouxe de volta
      const x = BR_CEM.x + 4, z = BR_CEM.z + 15.5, y = altura(x, z) - .5, M0 = mz(x, y, z, .12, .05, -.09), b = (a, h, c, w, alt, d, k = {}) => o.bloco('pedra', M0.clone().multiply(new T.Matrix4().makeTranslation(a, h, c)), w, alt, d, { ch: .06, jit: .05, cor: CORES_PEDRA[o.r() * 8 | 0], mus: P => lim(1 - (P.y - y) / 2.6, .25, .95), ...k });
      for (let l = 0; l < 5; l++) { const h = .28 + l * .54; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b(s * 1.5, h, -1.65 + i * 1.1 + (l % 2 ? .1 : -.1), .5, .53, 1.08); for (let i = 0; i < 3; i++) b(-1 + i * 1, h, -1.9, .98, .53, .48); if (l < 4) for (const s of [-1, 1]) b(s * 1.05, h, 1.9, .6, .53, .48); } b(0, 2.52, 1.92, 2.7, .42, .56); for (const [w, h] of [[3.8, 2.98], [3, 3.32], [1.9, 3.62]]) b(0, h, 0, w, .34, w + .7); b(0, 4.05, 1.9, .2, .7, .2); b(0, 4.12, 1.9, .5, .18, .2);
      for (const [a, c] of [[-1.5, -1.6], [-1.5, 0], [-1.5, 1.6], [1.5, -1.6], [1.5, 0], [1.5, 1.6], [0, -1.8]]) K.redondo(x + a, z + c, .55, 3); heraParede(o, x - 1.8, y + 1.7, z, -1, 0, 2.4, 2, 12);
      const X = x + 9, Z = z - 6, Y = Math.max(altura(X, Z), BR_N) + .02, C = mz(X, Y, Z, .7, .1, .16), p = (a, h, c) => v3(a, h, c).applyMatrix4(C).toArray(); for (const [c, w] of [[-.3, .3], [0, .3], [.3, .3]]) o.barra('madeira', [p(-1, -.12, c), p(1, -.12, c * .75)], w - .02, .04, { cor: '#5d4b3b', mus: .5 }); for (const s of [-1, 1]) o.barra('madeira', [p(-1, .08, s * .44), p(1, .08, s * .32)], .04, .4, { cor: '#66523f', mus: .4 }); o.barra('madeira', [p(-.8, .32, .35), p(1.1, .1, .85)], .6, .04, { cor: '#725d48', mus: .5 }); }) },
  /* ---------- Capela Submersa, na ilha da lagoa ---------- */
  { x: BR_CAPELA.x, z: BR_CAPELA.z, faz: K => K.local(BR_CAPELA.x, BR_CAPELA.z, o => { const { x, z } = BR_CAPELA, w = 7, d = 12, a = w / 2, b = d / 2, y = altura(x, z - b);
      K.muro(o, x - a, z - b, x - a, z + b, [[0, 3.6], [2, 3.9], [3.2, 3.2], [5, 3.7], [7, 2.2], [9, 2.6], [12, .8]], .7); K.muro(o, x + a, z - b, x + a, z + b, [[0, 3.7], [2.6, 3.4], [4, 1.6], [5.4, 1.1], [7.4, 2.6], [10, 1.3], [12, .9]], .7); K.muro(o, x - a, z + b, x + a, z + b, [[0, .9], [2, 1.7], [3.5, 2.3], [5, 1.2], [7, .7]], .7);
      K.muro(o, x - a, z - b, x - .95, z - b, [[0, 3.7], [1.4, 4.6], [2.55, 5.4]], .8); K.muro(o, x + .95, z - b, x + a, z - b, [[0, 5.4], [1.2, 4.6], [2.55, 3.7]], .8);
      // fachada: lintel, campanário de dois pilares e o sino caído na lama
      bp(o, x, y + 2.75, z - b, 2.7, .5, .82, { mus: .4 }); for (let l = 0; l < 5; l++) bp(o, x + (l % 2 ? .12 : -.12), y + 3.26 + l * .52, z - b, 2.2, .52, .8, { mus: .35 }); K.viga(x, y + 4.2, z - b, 2, 3, .8); for (const s of [-1, 1]) for (let l = 0; l < (s > 0 ? 2 : 4); l++) bp(o, x + s * .82, y + 5.86 + l * .5, z - b, .6, .5, .74, { mus: .3 }); bp(o, x - .5, y + 7.86, z - b, 1.2, .3, .8, { rz: .2, mus: .4 });
      { const X = x + 2.6, Z = z - b - 3.2, Y = altura(X, Z); o.grade('metal', 18, 7, (u, t) => { const e = -u * 6.283, r = .2 + .16 * suave(0, .3, t) + .2 * t ** 3; return [X + Math.cos(e) * r + (1 - t) * .35, Y + .82 - t * .95 + Math.cos(e) * r * .3, Z + Math.sin(e) * r, u * 2, t]; }, { cor: '#6a6f58' }); K.redondo(X, Z, .5, .9); }
      for (let i = 0; i < 6; i++) { const Z = z - 2.6 + (i >> 1) * 2.3, s = i % 2 ? 1 : -1, X = x + s * 1.65, Y = Math.max(altura(X, Z), BR_N - .15), t = o.ale(-.12, .12); if (i === 3) continue; for (const q of [-.8, .8]) o.barra('madeira', [[X + q, altura(X + q, Z) - .1, Z], [X + q, Y + .42 + q * t, Z]], .08, .3, { cor: '#5f4e3e', mus: .6 }); o.barra('madeira', [[X - 1, Y + .44 - t, Z], [X + 1, Y + .44 + t, Z]], .34, .055, { cor: '#6d5a48', v: .2, mus: .55 }); } // bancos
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) if ((i + s) % 3) tora(o, [x + s * a, altura(x + s * a, z - 4 + i * 3) + 3.2, z - 4 + i * 3], [x + s * .7, altura(x, z - 4 + i * 3) + (i === 1 ? .6 : 5), z - 3.4 + i * 3], .12, .1, { mus: .35 }); telhasCaidas(o, x, z - 1, 6, 9, 46); entulho(o, x + a + 1.2, z - 1.4, 16, 1.8, .6); entulho(o, x - 1, z + b + 1.2, 12, 1.6, .55);
      heraParede(o, x - a - .38, y + 2.4, z - 3, -1, 0, 3.6, 2.8, 22); heraParede(o, x - 2, y + 2.6, z - b - .45, 0, -1, 2.2, 3.4, 16); }) },
  /* ---------- passarelas ---------- */
  { x: 26, z: 716, faz: K => K.local(26, 716, o => { brPassarela(K, o, 18, 703, 34, 737.4, 1); }) },
  { x: 52, z: 788, faz: K => K.local(52, 788, o => { brPassarela(K, o, 45, 767, 60, 806, 2); }) },
  { x: 90, z: 762, faz: K => K.local(90, 762, o => { brPassarela(K, o, 58, 754, 109, 763, 3, 1.4); }) },
  { x: -62, z: 710, faz: K => K.local(-62, 710, o => { brPassarela(K, o, -90, 703, -36, 708, 4, 1.7); }) },
  { x: 140, z: 688, faz: K => K.local(140, 688, o => { brPassarela(K, o, 112, 685.5, 168, 690.5, 5, 1.7); }) },
  { x: -46, z: 829, faz: K => K.local(-46, 829, o => { brPassarela(K, o, -71, 833.5, -21, 827.5, 6, 1.6); }) },
  { x: -134, z: 766, faz: K => K.local(-134, 766, o => { brPassarela(K, o, -139, 764, -109, 772, 7, 1.3, BR_N + .42); }) },
  /* ---------- Turfeira Velha: choupana em estacas, covas de turfa e pilhas que nunca secaram ---------- */
  { x: BR_TURFA.x, z: BR_TURFA.z, faz: K => K.local(BR_TURFA.x, BR_TURFA.z, o => { const { x, z } = BR_TURFA, Y = altura(x - 3, z - 6) + .75, { W, p } = seCabana(K, o, x - 3, z - 6, -.25, 5, 5.4, Y, 2.2, .3, { telhado: [-3, 1.1], h: 2, janelas: [2] }); seDegraus(K, o, W, 0, 2.7, Y);
      o.modelo('caixote', mz(...p(-1.7, -1.9, .02), .4, 0, 0, 1.1)); o.modelo('lanterna', mz(...p(1.6, -1.9, .02), 1, 0, 1.5, 1.1)); o.modelo('barril', mz(...p(1.8, 1.4, .02), 1, 0, 0, 1));
      for (const [X, Z, n, a] of [[x + 7, z - 8, 6, .3], [x + 9.5, z - 3.6, 5, .5], [x - 10, z + 1, 6, 1.3]]) { brTurfa(o, X, Z, n, a); K.linha(X - Math.cos(a) * n * .3, Z + Math.sin(a) * n * .3, X + Math.cos(a) * n * .3, Z - Math.sin(a) * n * .3, .9, .8); }
      lesteBarco(o, mz(x + 13.6, BR_N - .12, z + 4, 1.1, .05, .02), 4, .8, .5, seFalta(77), '#5f5346'); K.linha(x + 12.8, z + 5.4, x + 14.4, z + 2.6, 1.1, .1); // chata de carregar turfa
      for (const [X, Z, t] of [[x + 5.6, z + 2.4, .3], [x + 6.1, z + 2.5, -.2]]) { const y = altura(X, Z); tora(o, [X, y, Z], [X + t, y + 1.5, Z + .1], .03, .028, { lados: 6 }); o.barra('madeira', [[X, y + .02, Z], [X, y + .34, Z]], .2, .03, { cor: '#55483b' }); } K.cinzas(o, x + 1, z + 3.4); }) },
  // marco na entrada de cada lado: estacas com trapos, para quem andava na névoa
  ...[[-196, 641], [-150, 673], [-118, 690], [-6, 699], [58, 685], [186, 688], [236, 655], [-150, 735], [-104, 822], [90, 826], [196, 779]].map(([X, Z], i) => ({ x: X, z: Z, faz: K => K.local(X, Z, o => { const g = hash(i, 8) * 6.28, x = X + Math.cos(g) * 2.4, z = Z + Math.sin(g) * 2.4, y = altura(x, z), t = o.ale(-.3, .3); K.redondo(x, z, .14, 2); tora(o, [x, y - .5, z], [x + t, y + 2.5, z + .1], .085, .06, { mus: .5 }); tora(o, [x + t * .8 - .5, y + 2, z], [x + t * .8 + .55, y + 2.12, z + .05], .045, .04, { mus: .3 }); o.modelo('lanterna', mz(x + t * .8 + .48, y + 1.62, z + .05, 1, 0, .1, 1)); o.grade('pano', 5, 6, (a, b) => [x + t * .8 - .45 + a * .5, y + 1.98 - b * (.75 + .2 * Math.sin(a * 9)), z + .05 + .1 * Math.sin(a * 5 + b * 4) * b, a, b], { cor: '#7d7663' }); }) })),
  ...BR_TRONCOS.map(([x, z], i) => ({ x, z, faz: K => soTronco(K, x, z, i + 100) }))];

/* ============================== 4. REGISTRO ============================== */
REGIOES.define('brejo', { nome: 'Brejo dos Afogados', relevo: brejoRelevo, aguas: BR_AGUAS, trilhas: BR_TRILHAS.map(pontos => ({ pontos })),
  locais: [
    { id: 'cemiterio-afundado', nome: 'Cemitério Afundado', x: BR_CEM.x, z: BR_CEM.z, r: 15, livre: true, bau: [BR_CEM.x - 3, BR_CEM.z - 3], nomeBau: 'baú do coveiro', saque: { fruta: 1, ouro: 52 } },
    { id: 'capela-submersa', nome: 'Capela Submersa', x: BR_CAPELA.x, z: BR_CAPELA.z, r: 10, livre: true, bau: [BR_CAPELA.x + .2, BR_CAPELA.z - 4.4], nomeBau: 'baú das esmolas', saque: { fruta: 2, ouro: 70 } },
    { id: 'turfeira-velha', nome: 'Turfeira Velha', x: BR_TURFA.x, z: BR_TURFA.z, r: 12, y: 3, bau: [BR_TURFA.x + 3.4, BR_TURFA.z - 5], nomeBau: 'baú dos turfeiros', saque: { carne: 3, fruta: 2, ouro: 34 } } ],
  mata: (x, z) => borda(x, z) < -5 ? 0 : 1, frutas: [...BR_FRUTAS, [-176, 700], [212, 800], [-110, 700]],
  clareiras: [{ x: BR_CEM.x + 4, z: BR_CEM.z, r: 18 }, { x: BR_CEM.x + 5, z: BR_CEM.z + 16, r: 6 }, { x: BR_CAPELA.x, z: BR_CAPELA.z, r: 9 }, { x: BR_TURFA.x, z: BR_TURFA.z, r: 13 }, ...BR_TRONCOS.map(([x, z]) => ({ x, z, r: 2.6 }))],
  terras: [{ x: BR_CEM.x - 3, z: BR_CEM.z - 12, r: 6 }, { x: BR_TURFA.x, z: BR_TURFA.z, r: 9 }],
  pedras: [[-26, 600, 1.3], [-42, 616, 1.1], [-22, 612, .9], [-60, 628, 1.4], [-34, 640, .8], [-20, 584, 1], [-40, 578, 1.2], [-82, 652, 1], [96, 632, .9], [78, 634, 1.2], [80, 640, .4]],
  rebanhos: [['cervo', 170, 740, 4], ['cervo', -210, 800, 4], ['lobo', -30, 852, 4], ['lobo', 280, 800, 3]], bandos: [['corvo', BR_CEM.x + 2, BR_CEM.z, 6], ['corvo', BR_CAPELA.x, BR_CAPELA.z, 4]],
  construcoes: BR_OBRAS });
