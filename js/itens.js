// ALFFA · armas, comida e flecha. Empunhadura na origem, ponta para -z.
function peca(pai, x, y, z, faz) { const g = new T.Group(); g.position.set(x, y, z); const m = new Malha(); faz(m); g.add(m.monta()); pai.add(g); return g; }
const OURO = '#cfa650', COURO = '#5b3423', COURO2 = '#7d4a33', CAPA = '#1f6a68', CAPA2 = '#17504f';
const LATAO = '#c79a4c', ACO = '#dfe3e6', FERRO = '#6f6d6b';

// cabo enrolado em tira de couro: tubo com o relevo das voltas
function caboCouro(o, z0, z1, r, voltas, cor = '#8f7c62') { const n = voltas * 4, p = []; for (let i = 0; i <= n; i++) p.push([0, 0, lerp(z0, z1, i / n)]); o.tubo('couro', p, f => r * (1 + .1 * Math.sin(f * 3.1416)), 14, { cor, v: 0, topo: 1, bossa: (f, a) => { const t = (f * voltas + a / 6.2832) % 1; return 1 + .13 * Math.pow(Math.max(0, Math.sin(t * 3.1416)), .6) - .06; } }); costura(o, z0, z1, r * 1.09, voltas); }
// pontos de linha encerada que acompanham a emenda da tira de couro
function costura(o, z0, z1, r, voltas, y0 = 0) { const n = voltas * 3; for (let i = 1; i < n; i++) { const a = -i / n * voltas * 6.2832 + .35, z = lerp(z0, z1, i / n), c = [Math.sin(a), Math.cos(a)], d = .0032; o.tubo('couro', [[c[0] * r, y0 + c[1] * r, z - d], [c[0] * r * 1.03, y0 + c[1] * r * 1.03, z], [c[0] * r, y0 + c[1] * r, z + d]], .0010, 3, { cor: '#f1dfb8', v: .05 }); } }

const FORMAS = {
  // espada longa: lâmina com sulco e gume chanfrado, guarda de latão, cabo de couro e pomo facetado
  espada(o) {
    const b = o.buf('aco'), zi = -.135, zf = -1.23, n = 22, c = [.47, .49, .52], g = [.80, .82, .85], s = [.26, .27, .29]; let ant;
    // perfil: gume, chanfro, borda do sulco, fundo do sulco (x e meia espessura), nas duas faces
    for (let i = 0; i <= n; i++) { const t = i / n, z = lerp(zi, zf, t), pt = t > .86 ? Math.pow((1 - t) / .14, .72) : 1, w = lerp(.036, .027, t) * pt, e = lerp(.0078, .0052, t) * Math.max(.25, pt), su = 1 - suave(.52, .64, t), L = [];
      for (const f of [1, -1]) { const X = [-1, -.62, -.24, -.12, .12, .24, .62, 1], Y = [.0004, e * .8, e, e - .0042 * su, e - .0042 * su, e, e * .8, .0004], nx = [-.62, -.5, 0, .5 * su, -.5 * su, 0, .5, .62], ny = [.78, .86, 1, .87, .87, 1, .86, .78], cs = [g, g, c, s, s, c, g, g];
        L.push(X.map((x, k) => { const m = v3(nx[k], ny[k] * f, t > .86 ? -.25 : 0).normalize(); return o.vert(b, x * w, Y[k] * f, z, m.x, m.y, m.z, x * w * 4.5 + .3 + f * .21, z * 3.2, cs[k].map((q, j) => su ? q : lerp(q, c[j], k === 3 || k === 4 ? 1 : 0))); })); }
      if (ant) for (let k = 0; k < 7; k++) { o.quad(b, ant[0][k], ant[0][k+1], L[0][k+1], L[0][k]); o.quad(b, ant[1][k+1], ant[1][k], L[1][k], L[1][k+1]); } ant = L; }
    // guarda com pontas alargadas
    const G = []; for (let i = 0; i <= 12; i++) { const t = i / 6 - 1; G.push([t * .145, 0, -.125 - Math.pow(Math.abs(t), 2.5) * .022]); } o.barra('metal', G, .03, .026, { cor: LATAO, v: 0, ch: .008, perfil: f => { const t = Math.abs(f * 2 - 1); return [lerp(1.25, .72, Math.min(1, t * 1.6)) + (t > .82 ? .5 : 0), lerp(1.1, .8, t) + (t > .82 ? .5 : 0)]; } });
    o.bloco('metal', mz(0, 0, -.128), .062, .034, .038, { ch: .01, cor: LATAO, v: 0 }); for (const y of [-1, 1]) o.bloco('metal', mz(0, y * .017, -.128, 0, 0, .785), .018, .006, .018, { ch: .003, cor: '#7d2420', v: 0 });
    caboCouro(o, -.11, .115, .0155, 13); for (const z of [-.108, .114]) o.tubo('metal', [[0, 0, z - .006], [0, 0, z + .006]], .0195, 14, { cor: LATAO, v: 0, topo: 1 });
    o.tubo('metal', [[0, 0, .118], [0, 0, .126], [0, 0, .142], [0, 0, .162], [0, 0, .178], [0, 0, .186], [0, 0, .192]], f => [.012, .021, .032, .034, .025, .013, .011][Math.round(f * 6)], 16, { cor: LATAO, v: 0, topo: 1 });
  },
  // machado barbudo de forja, cabo de freixo com tira de couro
  machado(o) { o.modelo('machado', new T.Matrix4().makeTranslation(0, 0, -.075).multiply(new T.Matrix4().makeRotationZ(Math.PI)).multiply(new T.Matrix4().makeRotationX(-Math.PI / 2)).multiply(new T.Matrix4().makeScale(1.18, 1.26, 1.42)), '#d9c7ae');
    const p = []; for (let i = 0; i <= 44; i++) { const t = i / 44; p.push([0, .009, lerp(-.06, .085, t)]); } o.tubo('couro', p, .0205, 12, { cor: '#8f7c62', v: 0, topo: 1, bossa: (f, a) => { const t = (f * 9 + a / 6.2832) % 1; return (Math.abs(Math.cos(a)) * .28 + .86) * (1 + .1 * Math.sin(t * 3.1416)); } }); costura(o, -.06, .085, .0215, 9, .009); },
  // maça: cabo de freixo com anéis de ferro, cabeça de seis abas forjadas, cheia de ferrugem e mossas
  maca(o) { const H = '#75695e', H2 = '#5c5049', p = []; for (let i = 0; i <= 9; i++) p.push([.003 * Math.sin(i * 1.3), .003 * Math.cos(i * 1.9), .17 - i * .0745]); o.tubo('madeira', p, f => lerp(.0170, .0150, f) * (1 + .05 * Math.sin(f * 21)), 11, { cor: '#a98a66', v: 0, topo: 1, esc: 2 });
    const c = []; for (let i = 0; i <= 44; i++) c.push([0, 0, lerp(.125, -.07, i / 44)]); o.tubo('couro', c, .0205, 12, { cor: '#7d6a52', v: 0, topo: 1, bossa: (f, a) => 1 + .11 * Math.pow(Math.max(0, Math.sin(((f * 11 + a / 6.2832) % 1) * 3.1416)), .6) - .05 }); costura(o, .125, -.07, .0215, 11);
    const T1 = (L, cor, n = 16) => { const P = []; for (const [z, r] of L) P.push([0, 0, z]); o.tubo('metal', P, f => L[Math.round(f * (L.length - 1))][1], n, { cor, v: .08, topo: 1 }); };
    T1([[.185, .010], [.180, .023], [.168, .026], [.155, .021], [.148, .018]], H); T1([[-.082, .0195], [-.076, .0235], [-.070, .0195]], H2); T1([[-.395, .0170], [-.400, .0215], [-.425, .0225], [-.432, .0180]], H2);
    T1([[-.455, .0185], [-.462, .0250], [-.475, .0265], [-.500, .0285], [-.545, .0320], [-.590, .0310], [-.625, .0255], [-.642, .0190], [-.650, .0150], [-.668, .0125], [-.690, .0050], [-.700, .0010]], H);
    for (let k = 0; k < 6; k++) { const a = k * 1.0472 + .26, x = Math.cos(a), y = Math.sin(a), P = []; for (let i = 0; i <= 8; i++) { const t = i / 8, z = lerp(-.468, -.640, t), r = .030 + .0215 * Math.pow(Math.sin(Math.min(1, t * 1.02 + .04) * 3.0), .8) * (1 - .10 * (k % 3 === 1 ? Math.exp(-(((t - .55) / .12) ** 2)) : 0)); P.push([x * r, y * r, z]); }
      o.barra('metal', P, .0105, .040, { up: [x, y, 0], cor: k % 2 ? H : '#6d6157', v: .10, ch: .0034, perfil: f => [lerp(1.15, .85, Math.abs(f * 2 - 1)), Math.max(.18, Math.pow(Math.sin(lim(f, .03, .97) * 3.1416), .55))] }); } },
  // tocha: cabo tosco, cesto de ferro e estopa em brasa
  tocha(o) { const p = []; for (let i = 0; i <= 8; i++) p.push([.004 * Math.sin(i * 1.7), .004 * Math.cos(i * 2.3), .15 - i * .0675]); o.tubo('casca', p, f => lerp(.021, .027, f), 9, { cor: '#94826a', v: 0, esc: 3, topo: 'anel', bossa: (f, a) => 1 + .07 * Math.sin(a * 3 + f * 9) });
    const q = []; for (let i = 0; i <= 20; i++) q.push([0, 0, -.36 - i * .0095]); o.tubo('pano', q, f => .043 * (.62 + .5 * Math.sin(f * 2.75 + .22)), 12, { cor: '#2f251d', v: 0, topo: 1, esc: 7, bossa: (f, a) => { const t = (f * 6 + a / 6.2832) % 1; return 1 + .16 * Math.sin(t * 3.1416) + .05 * Math.sin(a * 5); } });
    for (const z of [-.365, -.45]) { const c = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * 6.2832, r = z < -.4 ? .053 : .037; c.push([Math.cos(a) * r, Math.sin(a) * r, z]); } o.barra('metal', c, .004, .014, { up: [0, 0, 1], cor: '#5a5450', v: 0, semTampa: true }); }
    for (let i = 0; i < 4; i++) { const a = i * 1.571 + .4; o.barra('metal', [[Math.cos(a) * .026, Math.sin(a) * .026, -.32], [Math.cos(a) * .04, Math.sin(a) * .04, -.37], [Math.cos(a) * .056, Math.sin(a) * .056, -.45], [Math.cos(a) * .053, Math.sin(a) * .053, -.54], [Math.cos(a) * .043, Math.sin(a) * .043, -.57]], .01, .005, { cor: '#5a5450', v: 0 }); } },
  // arco recurvo: lâminas de madeira polida que afinam, punho de couro, pontas de chifre e flecha encaixada
  arco(o) {
    const cur = a => { const t = Math.abs(a) / 1.2, y = Math.sin(a) * .62, z = (1 - Math.cos(a)) * .5; return [0, y, z - (t > .8 ? Math.pow((t - .8) / .2, 2) * .035 : 0)]; }, p = []; for (let i = 0; i <= 36; i++) p.push(cur((i / 18 - 1) * 1.2));
    o.barra('madeira', p, .034, .021, { up: [0, 0, -1], cor: '#b5764a', v: 0, ch: .006, esc: 1.6, perfil: f => { const t = Math.abs(f * 2 - 1); return [t < .14 ? .82 : lerp(1.18, .42, Math.pow((t - .14) / .86, 1.2)), t < .14 ? 1.5 : lerp(1.05, .5, (t - .14) / .86)]; } });
    const cb = []; for (let i = 0; i <= 44; i++) cb.push([0, lerp(-.062, .062, i / 44), .0]); o.tubo('couro', cb, .0195, 14, { cor: '#75634d', v: 0, topo: 1, bossa: (f, a) => { const t = (f * 10 + a / 6.2832) % 1; return (1 + .12 * Math.abs(Math.cos(a))) * (1 + .1 * Math.sin(t * 3.1416)); } });
    for (const s of [-1, 1]) { for (const h of [.07, .3, .46]) { const a = Math.asin(h * s / .62), c = cur(a), e = 1 - Math.abs(h) * .75, q = []; for (let i = 0; i <= 22; i++) { const k = i / 22 * 6.2832 * 3.0, r = Math.sin(a); q.push([Math.cos(k) * .0215 * e, c[1] + (i / 22 - .5) * .016 + Math.sin(k) * .013 * r * e * s, c[2] + Math.sin(k) * .0145 * e]); } o.tubo('pano', q, .0021, 4, { cor: h < .1 ? '#c7a463' : '#e2d6b8', v: 0 }); }
      const a = 1.2 * s, c = cur(a), d = cur(1.12 * s); o.tubo('metal', [d, [0, (c[1] + d[1]) / 2, (c[2] + d[2]) / 2], c, [0, c[1] + s * .022, c[2] - .012]], f => lerp(.0115, .005, f), 8, { cor: '#8a7d66', v: 0, topo: 1 }); }
    const A = cur(1.17), B = cur(-1.17), zc = .335; o.tubo('pano', [A, [0, .3, lerp(A[2], zc, .75)], [0, 0, zc], [0, -.3, lerp(B[2], zc, .75)], B], .0026, 5, { cor: '#e9dfc6', v: 0 }); o.tubo('pano', [[0, .05, zc], [0, 0, zc], [0, -.05, zc]], .0042, 6, { cor: '#6b2420', v: 0 });
    flechaForma(o, .022, 0, .01, .75);
  },
  // Arco Imperador: um palmo maior, lâminas azuis com bordas de ouro velho, punho escuro, pontas claras e duas penas no alto
  'arco-imperador'(o) { const E = 1.22, R = .62 * E, cur = a => { const t = Math.abs(a) / 1.2, y = Math.sin(a) * R, z = (1 - Math.cos(a)) * .5 * E; return [0, y, z - (t > .76 ? Math.pow((t - .76) / .24, 2) * .062 : 0)]; }, p = []; for (let i = 0; i <= 40; i++) p.push(cur((i / 20 - 1) * 1.2));
    const perfil = f => { const t = Math.abs(f * 2 - 1); return [t < .14 ? .82 : lerp(1.30, .46, Math.pow((t - .14) / .86, 1.15)), t < .14 ? 1.5 : lerp(1.1, .5, (t - .14) / .86)]; }; o.barra('pano', p, .038, .024, { up: [0, 0, -1], cor: '#414d64', v: 0, ch: .007, esc: 1.6, perfil });
    for (const s of [-1, 1]) { const q = []; for (let i = 0; i <= 30; i++) { const a = lerp(.14, 1.16, i / 30) * s, c = cur(a); q.push([0, c[1], c[2] - .0135 * (1 - i / 48)]); } o.barra('metal', q, .010, .005, { up: [0, 0, -1], cor: '#c9933a', v: 0, perfil: f => [lerp(1.2, .55, f), 1] }); // filete de ouro nas costas
      for (let k = 0; k < 5; k++) { const a = (.30 + k * .165) * s, c = cur(a), d = cur(a + .11 * s), e = 1 - k * .13, W = .036 * e; for (const l of [-1, 1]) o.grade('pano', 3, 7, (u, v) => { const w = Math.pow(Math.sin(lim(v * .9 + .1, 0, 1) * 3.14159), .7) * W, x = l * (.013 + (l > 0 ? u : 1 - u) * w * .75), t = v * 1.5; return [x, lerp(c[1], d[1], t), lerp(c[2], d[2], t) + .004 - Math.abs(x) * .3 + .006 * v, u * .25, v * .6]; }, { rgb: o.tom(k % 2 ? '#56698a' : '#465a7c', .06) }); } // penas azuis gravadas ao longo das lâminas
      for (const h of [.09, .46]) { const a = Math.asin(h * s / .62), c = cur(a), e = 1 - Math.abs(h) * .7, q = []; for (let i = 0; i <= 24; i++) { const k = i / 24 * 6.2832 * 3.0; q.push([Math.cos(k) * .0245 * e, c[1] + (i / 24 - .5) * .020, c[2] + Math.sin(k) * .0165 * e]); } o.tubo('metal', q, .0026, 5, { cor: '#d8a446', v: 0 }); }
      const a = 1.2 * s, c = cur(a), d = cur(1.10 * s); o.tubo('pano', [d, [0, (c[1] + d[1]) / 2, (c[2] + d[2]) / 2], c, [0, c[1] + s * .034, c[2] - .022]], f => lerp(.0135, .0045, f), 8, { cor: '#d9c294', v: 0, topo: 1 }); }
    const cb = []; for (let i = 0; i <= 48; i++) cb.push([0, lerp(-.072, .072, i / 48), 0]); o.tubo('couro', cb, .0205, 14, { cor: '#4a382b', v: 0, topo: 1, bossa: (f, a) => { const t = (f * 11 + a / 6.2832) % 1; return (1 + .12 * Math.abs(Math.cos(a))) * (1 + .1 * Math.sin(t * 3.14159)); } });
    // as duas penas: uma clara, comprida, e uma dourada, presas à lâmina de cima com fio
    { const b = cur(1.02); for (const [g, L, W, cor, x] of [[.50, .36, .036, '#dcc595', .012], [.98, .29, .031, '#dd9f38', -.012]]) for (const lado of [0, 1]) o.grade('pano', 6, 16, (u, v) => { const larg = Math.pow(Math.sin(lim(Math.pow(v, .8) * .95 + .045, 0, 1) * 3.14159), .85) * W * (1 + .05 * Math.sin(v * 46)), l = (lado ? 1 - 2 * u : 2 * u - 1) * larg, f = v * L, cu = .18 * v * v * L; return [x + (lado ? -.0012 : .0012) + Math.abs(l) * .22, b[1] + Math.cos(g) * f + Math.sin(g) * l - cu * .4, b[2] - .012 - Math.sin(g) * f + Math.cos(g) * l + cu, u * .3, v]; }, { rgb: o.tom(cor, .04) }); for (const [g, L, x] of [[.50, .35, .012], [.98, .28, -.012]]) o.tubo('pano', [[x, b[1], b[2] - .010], [x, b[1] + Math.cos(g) * L * .5, b[2] - .012 - Math.sin(g) * L * .5 + .045 * L], [x, b[1] + Math.cos(g) * L - .072 * L, b[2] - .012 - Math.sin(g) * L + .18 * L]], f => .0032 * (1 - .7 * f), 5, { cor: '#f0e4c6', v: 0 }); const q = []; for (let i = 0; i <= 20; i++) { const k = i / 20 * 6.2832 * 3; q.push([Math.cos(k) * .019, b[1] + (i / 20 - .5) * .026, b[2] - .004 + Math.sin(k) * .016]); } o.tubo('pano', q, .0024, 4, { cor: '#6b2420', v: 0 }); }
    const A = cur(1.17), B = cur(-1.17), zc = .385; o.tubo('pano', [A, [0, .36, lerp(A[2], zc, .75)], [0, 0, zc], [0, -.36, lerp(B[2], zc, .75)], B], .0026, 5, { cor: '#e9dfc6', v: 0 }); o.tubo('pano', [[0, .05, zc], [0, 0, zc], [0, -.05, zc]], .0042, 6, { cor: '#6b2420', v: 0 });
    flechaForma(o, .045, 0, .03, .75); flechaForma(o, 0, 0, .03, .75); },
  fruta(o) { o.modelo('maca', mz(0, -.040, -.045, .6, 0, 0, .83)); }, // 8 cm
  // pernil assado com osso
  carne(o) { const uv = (u, v) => [.75 + u * .25, v * .25], b = o.buf('aderecos'), anel = (z, R, cy, u0, u1, v, n, ru) => { const l = []; for (let i = 0; i <= n; i++) { const a = i / n * 6.28318, r = R * (1 + ru * (ruido(Math.cos(a) * 1.3 + 9, Math.sin(a) * 1.3 + z * 17 + 9) - .5) * 1.4 + ru * .45 * Math.sin(a * 2 + z * 14)); l.push([Math.sin(a) * r, cy + Math.cos(a) * r * .94, z, ...uv(lerp(u0, u1, Math.abs(i / n * 2 - 1)), v)]); } return l; };
    const casca = (P, u0, u1, n, ru, rep) => { const G = P.map(([z, R, cy], j) => anel(z, R, cy, u0, u1, (j / (P.length - 1) * rep) % 1, n, ru)), id = [], at = (j, i) => v3(...G[lim(j, 0, G.length - 1)][(i + n) % n]); G.forEach((l, j) => id.push(l.map((p, i) => { const k = at(j, i + 1).sub(at(j, i - 1)).cross(at(j + 1, i).sub(at(j - 1, i))).normalize(); if (k.lengthSq() < .5) k.set(0, 0, j ? 1 : -1); return o.vert(b, p[0], p[1], p[2], k.x, k.y, k.z, p[3], p[4], [1, 1, 1]); }))); for (let j = 1; j < G.length; j++) for (let i = 0; i < n; i++) o.quad(b, id[j-1][i], id[j-1][i+1], id[j][i+1], id[j][i]); };
    const C = []; for (let i = 0; i <= 26; i++) { const t = i / 26, z = lerp(-.25, .055, t), r = .108 * Math.pow(Math.sin(Math.min(1, t * .93 + .0) * 3.1416), .55) * (1 - .42 * suave(.35, 1, t)); C.push([z, t === 0 ? .002 : Math.max(r, .022), .03 - .012 * t]); } casca(C, .02, .7, 36, .085, .96);
    const O = [[.03, .017], [.08, .0165], [.12, .0165], [.145, .0185], [.158, .027], [.172, .031], [.186, .028], [.196, .017], [.2, .002]].map(([z, r]) => [z, r, .018]); casca(O, .79, .97, 14, .14, .9); }
};
// flecha: haste, ponta de aço de quatro faces, três penas e encaixe. C: comprimento, centrada em z
function flechaForma(o, y, x, zc, C) {
  const z0 = zc + C / 2, z1 = zc - C / 2; o.tubo('madeira', [[x, y, z0], [x, y, zc], [x, y, z1]], .0052, 7, { cor: '#c79a68', v: 0, topo: 1, esc: 2 }); o.tubo('metal', [[x, y, z0 - .006], [x, y, z0 + .008]], .0066, 7, { cor: '#3a2c22', v: 0, topo: 1 });
  const b = o.buf('aco'), P = [[.0095, z1 - .012], [.0175, z1 - .03], [.0006, z1 - .1]], c = [.72, .74, .77]; o.tubo('metal', [[x, y, z1 + .02], [x, y, z1 - .02]], [.0068, .0078], 7, { cor: FERRO, v: 0 });
  for (let f = 0; f < 4; f++) { const a = f * 1.5708, a2 = a + 1.5708, n = v3(Math.cos(a + .785), Math.sin(a + .785), -.18).normalize(), v = P.map(([r, z]) => [a, a2].map((k, q) => { const e = f % 2 === q ? r : r * .42; return o.vert(b, x + Math.cos(k) * e, y + Math.sin(k) * e, z, n.x, n.y, n.z, r * 9, z * 4, c); })); for (let i = 1; i < 3; i++) o.quad(b, v[i-1][0], v[i-1][1], v[i][1], v[i][0]); }
  for (let i = 0; i < 3; i++) { const a = i * 2.0944 + 1.571, X = Math.cos(a), Y = Math.sin(a); o.grade('pano', 10, 2, (u, v) => { const h = v * .024 * Math.pow(Math.sin(Math.min(1, u * 1.08) * 3.1416 * .93 + .1), .5), z = z0 - .022 - (1 - u) * .125 + v * .012, on = .0012 * Math.sin(u * 40); return [x + X * (.005 + h) - Y * on, y + Y * (.005 + h) + X * on, z, u * .8, v * .2]; }, { rgb: i ? [.78, .74, .66] : [.42, .05, .04] }); }
  for (const z of [z0 - .018, z0 - .15]) o.tubo('pano', [[x, y, z], [x, y, z - .012]], .0062, 7, { cor: '#7a2a20', v: 0 });
}

// Os itens ficam a um palmo da câmera em primeira pessoa: mesma textura das construções, com relevo mais forte e metal mais polido.
const ITEM_MAT = {};
function matItem(m) { if (m === CM.aco || m === CM.metal || m === CM.couro || m === CM.aderecos) { const q = m.clone(), aco = m === CM.aco, metal = m === CM.metal; q.normalScale.setScalar(aco ? .7 : metal ? .9 : m === CM.couro ? 1.3 : 1.4); if (aco) { q.roughness = .7; q.envMapIntensity = 1.15; } if (metal) { q.roughness = .8; q.envMapIntensity = 1.8; } return q; } return m; }

// A forma é construída uma vez por item e a geometria é reaproveitada em todas as cópias.
function modeloItem(id) { // empunhadura na origem, ponta para -z
  const g = copiaForma(id, o => FORMAS[id]?.(o));
  if (id === 'tocha') { const c = criaChama(.42, { linguas: 5, fagulhas: 5, halo: 1, sem: 3 }); c.position.set(0, .0, -.47); c.castShadow = false; g.add(c); }
  if (id === 'cajado') g.add(cristalDaGruta());
  return g;
}
function modeloFlecha() { return copiaForma('flecha', o => flechaForma(o, 0, 0, 0, .8)); }
function copiaForma(id, faz) { const F = copiaForma.c ||= {}; if (!F[id]) { const o = new Obra(77); faz(o); F[id] = o.monta(); } const g = new T.Group(); for (const m of F[id].children) { const q = new T.Mesh(m.geometry, ITEM_MAT[m.material.uuid] ||= matItem(m.material)); q.castShadow = q.receiveShadow = true; g.add(q); } return g; }

/* ============================== PELE, PELO E TECIDO DOS HERÓIS ==============================
   Acabamento de perto, somado aos materiais que herois.js cria. Chamado por criaHeroi logo depois de montar `mats`:
   luz que passa pela pele (borda da sombra avermelhada), lábios e testa úmidos, penugem que acende contra o sol,
   fios de cabelo com bordas suaves e trama de lã fina na capa. Nada de malha, osso ou nome muda. */
const HEROI_ORM = { m: RECURSOS.tex('tex/personagens/humano_m_orm.jpg', { repete: false }), f: RECURSOS.tex('tex/personagens/humano_f_orm.jpg', { repete: false }) };
function refinaHeroi(mats, especie, sexo) {
  const junta = (m, nome, faz) => { const antes = m.onBeforeCompile, ch = m.customProgramCacheKey?.call(m) || ''; m.onBeforeCompile = (s, r) => { antes?.call(m, s, r); faz(s); }; m.customProgramCacheKey = () => 'heroi' + nome + especie + ch.length; m.needsUpdate = true; };
  const luz = (s, troca, soma) => { s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', '#define LUZ_ATRAS\n' + T.ShaderChunk.lights_physical_pars_fragment
    .replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', (troca || 'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );') + soma)); };
  const nl = 'float hNL = dot( geometryNormal, directLight.direction ), hB = 1.0 - saturate( dot( geometryNormal, geometryViewDir ) );';
  if (especie === 'humano') {
    const p = mats.pele; p.roughnessMap = HEROI_ORM[sexo]; p.roughness = 1; p.normalScale.setScalar(.75); p.envMapIntensity = .9;
    junta(p, 'pele', s => luz(s, `${nl} { vec3 e = saturate( ( hNL + vec3( .34, .13, .07 ) ) / vec3( 1.34, 1.13, 1.07 ) ); reflectedLight.directDiffuse += directLight.color * e * e * vec3( 1.02, 1., 1. ) * BRDF_Lambert( material.diffuseColor ); }`, ` reflectedLight.directDiffuse += directLight.color * BRDF_Lambert( material.diffuseColor ) * vec3( 1., .75, .6 ) * pow( hB, 4. ) * saturate( hNL * .6 + .4 ) * .5;`));
    // cabelo em duas passadas: miolo opaco (escreve profundidade e sombra) e franja translúcida por cima (bordas macias em qualquer modo)
    const c = mats.pelo; c.alphaTest = 0; c.roughness = .62; c.color.set('#b3aca7'); c.envMapIntensity = .5; c.side = T.DoubleSide;
    const f = mats.fios = c.clone(); f.transparent = true; f.depthWrite = false; f.alphaTest = 0;
    // o fio corre no sentido de v na textura: brilho comprido atravessado à mecha, um claro e um da cor do fio (Kajiya-Kay)
    const fio = suave => s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n#ifndef USE_TANGENT\nattribute vec4 tangent;\n#endif\nvarying vec3 vFio;').replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\nvFio = normalMatrix * ( skinMatrix * vec4( tangent.xyz, 0. ) ).xyz;');
      luz(s, '', ` { ${nl} float tras = pow( saturate( .5 - .5 * dot( directLight.direction, geometryViewDir ) ), 2.5 ), bri = dot( material.diffuseColor, vec3( .33 ) ); vec3 hH = normalize( directLight.direction + geometryViewDir );
        float d1 = dot( normalize( gFio + geometryNormal * ( .10 + bri * 1.6 ) ), hH ), d2 = dot( normalize( gFio - geometryNormal * ( .16 - bri * 1.2 ) ), hH ), s1 = pow( sqrt( max( 0., 1. - d1 * d1 ) ), 90. ), s2 = pow( sqrt( max( 0., 1. - d2 * d2 ) ), 26. ), lado = saturate( hNL * .75 + .25 );
        reflectedLight.directDiffuse += directLight.color * lado * ( vec3( 1., .9, .78 ) * s1 * .022 + material.diffuseColor * vec3( 1.3, 1.1, .85 ) * s2 * .30 );
        reflectedLight.directDiffuse += directLight.color * BRDF_Lambert( material.diffuseColor * vec3( 1.5, 1.15, .72 ) + vec3( .022, .015, .008 ) ) * pow( hB, 1.8 ) * saturate( hNL * .5 + .6 ) * ( .2 + 4.5 * tras ); }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvec3 gFio; varying vec3 vFio;').replace('#include <alphatest_fragment>', `float aFio = saturate( ( diffuseColor.a - .06 ) * 1.55 ); ${suave ? 'if ( aFio > .72 || aFio < .03 ) discard;' : 'if ( aFio < .72 ) discard;'}`)
        .replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')).replace('#include <lights_fragment_begin>', 'gFio = normalize( vFio + normal * .001 );\n#include <lights_fragment_begin>')
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n{ float bo = 1.0 - saturate( dot( normalize( vViewPosition ), normal ) ); reflectedLight.indirectDiffuse = ( reflectedLight.indirectDiffuse + RECIPROCAL_PI * irradiance * vec3( .012, .009, .007 ) ) * ( 1.35 + 1.3 * bo ); }') // na sombra e à noite as mechas ainda se separam
        .replace('#include <opaque_fragment>', `#include <opaque_fragment>\ngl_FragColor.a = ${suave ? 'aFio / .72' : '1.'};`); };
    junta(c, 'cabelo', fio(false)); junta(f, 'fios', fio(true));
  } else { mats.pele.normalScale.setScalar(especie === 'bulldon' ? 1.25 : 1.2);
    junta(mats.pele, 'borda', s => { s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\n{ float bo = 1.0 - saturate( dot( normalize( vViewPosition ), normal ) ); reflectedLight.indirectDiffuse *= 0.95 + 0.7 * bo * bo; }'); }); // volume também sem sol
    junta(mats.pele, 'bicho', s => luz(s, '', especie === 'bulldon' ? ` { ${nl} reflectedLight.directDiffuse += directLight.color * BRDF_Lambert( mix( material.diffuseColor, vec3( .8, .62, .42 ), .22 ) ) * pow( hB, 2.6 ) * saturate( hNL * .5 + .5 ) * ( .5 + 3. * pow( saturate( .5 - .5 * dot( directLight.direction, geometryViewDir ) ), 2. ) ); }` : ` { ${nl} reflectedLight.directDiffuse += directLight.color * BRDF_Lambert( material.diffuseColor * vec3( 1.1, 1.15, .6 ) ) * pow( hB, 3. ) * saturate( hNL * .5 + .5 ) * .5; }`)); }
  { const c = mats.capa, tr = COB.pano.normalMap; c.roughness = 1; c.normalScale.setScalar(1.15); // lã: trama fina de perto e penugem na borda
    c.alphaTest = .5; c.normalScale.setScalar(1); c.metalness = 1; // barra desfiada; o bordado (amarelo) é fio de metal
    junta(c, 'capa', s => { s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nfloat bord = smoothstep( .035, .12, diffuseColor.r - diffuseColor.b * 1.25 ); metalnessFactor = bord * .55; roughnessFactor = mix( roughnessFactor, .46, bord );'); s.uniforms.tTrama = { value: tr }; luz(s, '', ` { ${nl} reflectedLight.directDiffuse += directLight.color * BRDF_Lambert( material.diffuseColor + .03 ) * pow( hB, 3. ) * saturate( hNL * .5 + .5 ) * 1.3; }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tTrama;').replace('#include <normal_fragment_maps>', T.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale; { float pt = smoothstep( 4., .6, length( vViewPosition ) ); vec3 tr = texture2D( tTrama, vNormalMapUv * 9. ).xyz * 2. - 1.; mapN.xy += tr.xy * 2.2 * pt; }'))
        // penugem da lã também na sombra e à noite: a borda clareia de leve e a capa ganha volume mesmo sem sol
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n{ float bo = 1.0 - saturate( dot( normalize( vViewPosition ), normal ) ); reflectedLight.indirectDiffuse *= ( 0.90 + 0.95 * bo * bo ) * vec3( 1.05, 1.0, 0.90 ); }'); }); }
  mats.olhos.roughness = .04; mats.olhos.envMapIntensity = 1.3; mats.roupa.normalScale.setScalar(1.35);
}
