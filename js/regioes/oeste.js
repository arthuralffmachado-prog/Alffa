// ALFFA · OESTE, as Colinas do Poente: campo aberto, gado que voltou a ser selvagem, um riacho que desce da serra em três quedas e o que sobrou
// de quem vivia da criação e da estrada de comércio. Formato em GUIA-REGIOES.md.
const oesteMonte = (x, z, X, Z, r, h) => h * suave(r, r * .08, Math.hypot(x - X, z - Z));
function oesteRelevo(x, z, h) {
  const perto = suave(36, 13, Math.abs(x + 298)); // na cachoeira a encosta vira degrau de pedra; dos lados é rampa
  const alto = 11.5 * lerp(suave(-58, -118, z), suave(-75, -93, z), perto) * suave(210, 268, -x);
  let y = 1.3 + (h - 1.3) * .8 + alto + 4 * suave(212, 296, -x) * suave(92, 40, z) * suave(-104, -60, z) + (ruido(x / 47 + 4, z / 41 + 8) - .4) * 5 * suave(200, 236, -x) * suave(-100, -50, z);
  y += oesteMonte(x, z, -232, -84, 50, 8.5) + oesteMonte(x, z, -229, 14, 34, 3.6) + oesteMonte(x, z, -286, 58, 26, 2.4) + oesteMonte(x, z, -240, 216, 46, 5) + oesteMonte(x, z, -334, 190, 40, 4);
  y = lerp(y, 5.6, suave(34, 14, Math.hypot(x + 262, z - 26)));                       // bacia da lagoa do campo
  y = lerp(y, 8.6, suave(27, 15, Math.hypot(x + 294, z + 70)) * .85);                      // chão do poço da cachoeira
  y = lerp(y, 8.6, suave(20, 8, Math.hypot(x + 310, z + 48)) * .8);                      // o riacho não corre acima do vale
  return Math.max(y, 1.1);
}
/* ---------- peças próprias da região ---------- */
// ponto local (a ao longo, h altura sobre o chão do centro, l para o lado) girado e inclinado, em coordenadas do mundo
const oesteBase = (x, z, ry, rx = 0, rz = 0, sobe = 0) => { const M = mz(x, altura(x, z) + sobe, z, ry, rx, rz); return { M, p: (a, h, l) => v3(a, h, l).applyMatrix4(M) }; };
// carroça de carga abandonada; o eixo comprido é o x local. o2.tomba: caída de lado; o2.semRoda: um canto no chão; o2.carga: caixotes
function oesteCarroca(K, o, x, z, ry, o2 = {}) {
  const t = o2.tomba, q = oesteBase(x, z, ry, t ? 1.32 : o2.semRoda ? .15 : .02, t ? .04 : o2.semRoda ? .09 : -.05, t ? .78 : 0), P = q.p, cor = () => CORES_TELHA[o.r() * 6 | 0], tab = (A, B, l, e = .035) => o.barra('madeira', [P(...A), P(...B)], l, e, { cor: cor(), v: .2, segs: 2, tort: .012, mus: .35 });
  for (let i = 0; i < 6; i++) if (o.r() > .12) tab([-1.45, .74, -.56 + i * .225], [1.45 - (o.r() < .25 ? .7 : 0), .74, -.56 + i * .225], .21);                     // assoalho
  for (const s of [-1, 1]) { tab([-1.5, .62, s * .42], [2.0, .6, s * .42], .1, .12); for (const h of [.92, 1.14]) if (o.r() > .22) o.barra('madeira', [P(-1.45, h, s * .68), P(1.45, h + o.ale(-.12, .03), s * .69)], .035, .18, { cor: cor(), v: .2, segs: 2, tort: .012, mus: .3 }); for (const a of [-1.3, 0, 1.3]) o.barra('madeira', [P(a, .58, s * .72), P(a, 1.28, s * .74)], .07, .06, { cor: '#75604b', mus: .3 }); }
  const lanca = t ? .3 : -.45; for (const s of [-1, 1]) tora(o, P(1.4, .6, s * .4).toArray(), P(3.1, .6 + lanca, s * .3).toArray(), .055, .04, { lados: 7, mus: .4 });                                    // varais no chão
  tora(o, P(-.1, .5, -.95).toArray(), P(-.1, .5, .95).toArray(), .06, .06, { lados: 8 });
  for (const s of [-1, 1]) { if (o2.semRoda && s > 0) continue; roda(o, q.M.clone().multiply(mz(-.1, .5, s * .9)), .58); }
  if (o2.semRoda) { const X = x - Math.sin(ry) * -1.9, Z = z + Math.cos(ry) * 1.9; roda(o, mz(X, altura(X, Z) + .1, Z, o.r() * 3, 1.42, .1), .58); }
  for (let i = 0; i < (o2.carga || 0); i++) { const a = o.r() * 6.28, d = o.ale(1.7, 2.9), X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; o.modelo(i % 3 === 1 ? 'barril' : 'caixote', mz(X, altura(X, Z) + (i % 3 === 1 ? .28 : -.04), Z, o.r() * 6, i % 3 === 1 ? 1.5 : o.ale(-.2, .2), 0, 1.05)); }
  K.linha(x - Math.cos(ry) * 1.1, z + Math.sin(ry) * 1.1, x + Math.cos(ry) * 1.1, z - Math.sin(ry) * 1.1, 1.5, 1.3);
}
// parede redonda de pedra entre dois ângulos, com o topo comido pelo tempo. H(ang): altura
function oesteParedeRedonda(o, x, z, R, esp, a0, a1, H, y0 = -.6) { const y = altura(x, z), n = Math.ceil((a1 - a0) * R / .42), e = ESCALA.muro, cor = o.tom('#d2ccc0', .04), topo = i => { const a = lerp(a0, a1, i / n); return H(a) + (ruido(i * .8, R) - .5) * .5; };
  const mus = h => lim(.9 - h / 1.9, 0, 1) * .9 + suave(.6, .85, ruido(h * 1.3, R)) * .25;
  for (const s of [1, -1]) o.grade('muro', n, 16, (u, b) => { const f = s > 0 ? 1 - u : u, i = Math.round(f * n), a = lerp(a0, a1, f), h = lerp(y0, topo(i), b), r = R * (1 - Math.max(0, h) * .018) + s * esp / 2 + (ruido(a * R * 1.9 + s * 9, h * 1.9) - .5) * .16; return [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r, -s * a * R * e, h * e, mus(h)]; }, { rgb: cor });
  o.grade('muro', n, 1, (u, b) => { const i = Math.round(u * n), a = lerp(a0, a1, u), h = topo(i), r = R * (1 - h * .018) + (.5 - b) * esp; return [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r, a * R * e, b * esp * e, .6]; }, { rgb: cor });
  for (const [a, s] of [[a0, 1], [a1, -1]]) { const h1 = topo(a === a0 ? 0 : n); let h = y0 < 0 ? -.1 : y0, j = 0; while (h < h1 - .15) { const k = o.ale(.28, .42), w = j++ % 2 ? .4 : .62, r = R * (1 - h * .018), g = a + s * (w / 2 - .06) / R; bp(o, x + Math.cos(g) * r, y + h + k / 2, z + Math.sin(g) * r, w, k - .015, esp + .1, { ry: -g - Math.PI / 2, jit: .05, mus: lim(.8 - h * .5, .05, .8) }); h += k; } }
  for (let i = 0; i < n; i++) if (o.r() < .8) { const a = lerp(a0, a1, (i + .5) / n), r = R * (1 - topo(i) * .018), h = o.ale(.16, .36); bp(o, x + Math.cos(a) * r, y + topo(i) + h * .3, z + Math.sin(a) * r, .42, h, esp * .95, { ry: -a - Math.PI / 2 + o.ale(-.15, .15), rz: o.ale(-.09, .09), jit: .1, ch: .05, mus: .5 }); } }
// pá de moinho: longarina com travessas; comp menor que o normal = quebrada. eixo: centro, D direção da pá, S lado dela
function oestePa(o, C, D, S, comp, pano) { const p = (d, l, f = 0) => C.clone().addScaledVector(D, d).addScaledVector(S, l).add(v3(0, f, 0)), N = v3().crossVectors(D, S).toArray();
  o.barra('madeira', [p(.1, 0), p(comp, 0)], .15, .11, { cor: '#7a6552', segs: 4, tort: .03, afina: .6, mus: .15, up: N }); for (const l of [.45, .9]) if (comp > 2 || l < .6) o.barra('madeira', [p(1.1, l), p(comp - .15 - l * .3, l)], .05, .04, { cor: '#8b765f', segs: 3, tort: .04, up: N });
  for (let d = 1.1; d < comp - .1; d += .42) if (o.r() > .14) o.barra('madeira', [p(d, -.12), p(d + o.ale(-.05, .05), o.r() < .2 ? .5 : .98)], .055, .035, { cor: CORES_TELHA[o.r() * 6 | 0], v: .2, up: N });
  if (pano) o.grade('pano', 5, 8, (a, b) => { const d = 1.2 + b * (comp - 2.2) * (.75 + .25 * Math.sin(a * 9)), q = p(d, .08 + a * .8).addScaledVector(v3(...N), .05 + .06 * Math.sin(b * 8 + a * 3)); return [q.x, q.y, q.z, a * 2, b * 4]; }, { rgb: o.tom('#a99c84') }); }
function oesteMo(o, x, z, r, rx, ry) { const M = mz(x, altura(x, z) + (rx ? r * .8 : .16), z, ry, rx, 0), P = (y) => v3(0, y, 0).applyMatrix4(M); o.tubo('pedra', [P(-.15), P(-.08), P(.08), P(.15)], f => r * (f < .1 || f > .9 ? .95 : 1), 20, { cor: '#c4bdae', topo: 1, mus: (p, n) => n.y > .5 ? .5 : .25 }); o.tubo('pedra', [P(.13), P(.165)], .13, 10, { cor: '#3a3733', topo: 1 }); }
// pedra em pé: marco de estrada ou monumento
function oesteMarco(K, o, x, z, h, w = .5, inc = o.ale(-.12, .12)) { const y = altura(x, z), M = mz(x, y - .35, z, o.r() * 3, o.ale(-.07, .07), inc), H = h + .35, s = o.r() * 40, F = Array.from({ length: 8 }, () => [o.r() * 6.283, o.ale(.78, 1.1), o.ale(-.3, .3)]), t0 = o.ale(-.35, .35), t1 = o.ale(-.3, .3);
  o.grade('pedra', 18, 12, (a, b) => { const an = -a * 6.28318, c = Math.cos(an), q = Math.sin(an), t = Math.min(1, b / .86), f = b > .86 ? 1 - (b - .86) / .14 : 1; let r = 1.2; for (const [g, d, k] of F) { const m = Math.cos(an - g); if (m > .14) r = Math.min(r, d * (1 + k * (t - .5) * .5) / m); } r *= (1 - .24 * t * t) * (.93 + .14 * ruido((a > .999 ? 0 : a) * 13 + s, b * 9)) * Math.max(f, .001);
    const v = v3(c * r * w * .62, t * H + (t > .6 ? (c * t0 + q * t1) * r * w * (t - .6) * 1.6 : 0) + (1 - f) * .06, q * r * w * .42).applyMatrix4(M); return [v.x, v.y, v.z, a * 2, b * H * .5, lim(.62 - (v.y - y) * .6, .04, .75) + (t > .96 ? .4 : 0)]; }, { rgb: o.tom(CORES_PEDRA[o.r() * 5 | 0], .1) }); K.redondo(x, z, w * .5, h); }
// caixas que fazem a sombra no lugar do desenho: casa em ruína, carroça e muro
const oesteVolCasa = (x, z, w, d, h) => { const y = altura(x, z) + h * .32; return [[x, y, z - d / 2, w, h * .74, .4], [x - w / 2, y, z, .4, h * .74, d], [x + w / 2, y, z, .4, h * .74, d], [x - w * .32, y, z + d / 2, w * .34, h * .74, .4], [x + w * .32, y, z + d / 2, w * .34, h * .74, .4]]; };
const oesteVolCarro = (x, z, s = 1.9, y = .9) => [x, altura(x, z) + y, z, s, .5, s * .8];
const oesteVolMuro = (P, h, fora = []) => P.slice(1).flatMap((b, i) => { if (fora.includes(i + 1)) return []; const a = P[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .9); return Array.from({ length: n }, (_, k) => { const t = (k + .5) / n, x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t); return [x, altura(x, z) + h * .3, z, .75, h * .8, .75]; }); });
const oesteTronco = (K, o, x, z, a, L, r) => { const X = x + Math.cos(a) * L, Z = z + Math.sin(a) * L, M = [(x + X) / 2, (z + Z) / 2]; tora(o, [x, altura(x, z) + r * .7, z], [X, altura(X, Z) + r * .6, Z], r, r * .62, { mat: 'casca', cor: '#aca08c', lados: 12, segs: 7, tort: .3, mus: (P, N) => lim(N.y, 0, 1) * .8 }); for (let i = 0; i < 3; i++) { const t = o.ale(.4, .9), px = lerp(x, X, t), pz = lerp(z, Z, t), y = altura(px, pz) + r; tora(o, [px, y - .1, pz], [px + o.ale(-.6, .6), y + o.ale(.4, .9), pz + o.ale(-.6, .6)], r * .28, r * .12, { mat: 'casca', cor: '#a59b8c', lados: 6 }); } K.linha(x, z, X, Z, r * 1.7, r * 1.6); };
const oesteMuroLongo = (K, o, P, h = 1, buracos = []) => { for (let i = 1; i < P.length; i++) { if (buracos.includes(i)) { entulho(o, (P[i][0] + P[i - 1][0]) / 2, (P[i][1] + P[i - 1][1]) / 2, 9, 1.6, .5); continue; } const L = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]), n = Math.max(2, Math.round(L / 2)); K.muro(o, ...P[i - 1], ...P[i], Array.from({ length: n + 1 }, (_, k) => [L * k / n, h * (.55 + .6 * ruido(P[i][0] + k * .7, P[i][1])) * (k % n ? 1 : .85)]), .52); } };

function oesteObras() { return [
  /* ---------- Moinho do Cata-Vento: moía o grão das caravanas. Quando a estrada parou, o moleiro largou a mó nova onde ela caiu ---------- */
  { x: -226, z: -86, faz: K => { const x = -226, z = -86, R = 3.1, A = 1.9, porta = .72, vao = .3, H = a => { const d = Math.abs(((a - A + 9.42) % 6.283) - 3.1416); return 8.5 - 4.7 * suave(1.1, 2.7, d) - .7 * ruido(a * 2.4, 5); };
      for (let a = porta + vao; a < porta + 6.283 - vao; a += .2) K.redondo(x + Math.cos(a) * R, z + Math.sin(a) * R, .42, H(a));
      const y0 = altura(x, z), C = v3(x + Math.cos(A) * (R + 1.0), y0 + 7.2, z + Math.sin(A) * (R + 1.0)), S = v3(-Math.sin(A), 0, Math.cos(A)), U = v3(0, 1, 0), dir = g => U.clone().multiplyScalar(Math.cos(g)).addScaledVector(S, Math.sin(g));
      K.local(x, z, o => { oesteParedeRedonda(o, x, z, R, .75, porta + vao, porta + 6.283 - vao, H); oesteParedeRedonda(o, x, z, R, .7, porta - vao, porta + vao, a => H(a) - .1, 2.35);
        const px = x + Math.cos(porta) * R, pz = z + Math.sin(porta) * R; o.barra('madeira', [v3(px + Math.sin(porta) * 1.25, y0 + 2.28, pz - Math.cos(porta) * 1.25), v3(px - Math.sin(porta) * 1.25, y0 + 2.28, pz + Math.cos(porta) * 1.25)], .5, .22, { cor: '#75614e', mus: .3 });
        tora(o, [x - Math.cos(A) * 1.6, y0 + 6.8, z - Math.sin(A) * 1.6], [C.x + Math.cos(A) * .3, C.y, C.z + Math.sin(A) * .3], .2, .17, { lados: 12, cor: '#7f6b57' });                                   // eixo
        for (const [g, c, p] of [[.5, 4.7, 1], [.5 + 1.571, 4.4, 0], [.5 + 3.1416, 1.9, 0], [.5 + 4.712, 4.6, 0]]) oestePa(o, C, dir(g), dir(g + 1.571), c, p);
        { const g = v3(x - 6.2, altura(x - 6.2, z + 5.5) + .16, z + 5.5), D = v3(.9, 0, .43).normalize(); oestePa(o, g, D, v3(-D.z, 0, D.x), 3.2, 0); }                                                                  // a ponta que faltava, caída na encosta
        for (let i = 0; i < 4; i++) { const a = i * 1.7 + .4; tora(o, [x + Math.cos(a) * 2.7, y0 + 3.4, z + Math.sin(a) * 2.7], [x - Math.cos(a + .5) * o.ale(.2, 1.8), y0 + o.ale(.2, 2.6), z - Math.sin(a + .5) * 1.4], .12, .1, { mus: .35 }); }     // vigas do piso que cedeu
        oesteMo(o, x - .6, z - .5, .85, 0, 0); oesteMo(o, x + 5.6, z + 1.4, .85, 1.18, .8); entulho(o, x + 2.6, z - 4.4, 26, 2.6, .6); entulho(o, x - 3.6, z - 3, 16, 1.8, .55); entulho(o, x + .5, z + .8, 9, 1.4, .4);
        heraParede(o, x + Math.cos(2.9) * 3.5, y0 + 5, z + Math.sin(2.9) * 3.5, Math.cos(2.9), Math.sin(2.9), 2.4, 4.6, 26); telhasCaidas(o, x + 1, z - 5, 7, 5, 26);
        for (const [a, d] of [[1.35, 5.4], [.2, 4.6]]) o.modelo('barril', mz(x + Math.cos(a) * d, altura(x + Math.cos(a) * d, z + Math.sin(a) * d) + (d > 5 ? .3 : 0), z + Math.sin(a) * d, a, d > 5 ? 1.5 : 0, 0, 1.1)); }, null,
        [[x, y0 + 2.4, z, 5.6, 5.2, 5.6], [x + Math.cos(A) * 2, y0 + 6.2, z + Math.sin(A) * 2, 4.4, 3.4, 2], ...[.5, 2.07, 5.21].map(g => { const c = C.clone().addScaledVector(dir(g), 2.6).addScaledVector(dir(g + 1.571), .45); return [c.x, c.y, c.z, .9, 4, .12, S.x > 0 ? -g : g]; })]); } },
  { x: -215, z: -97, faz: K => K.local(-215, -97, o => { K.casa(o, -215, -97, 5.6, 4.4, 1.9, 5); oesteCarroca(K, o, -212.4, -86.5, 1.1, { semRoda: 1 }); oesteTronco(K, o, -232, -96, 2.4, 5.5, .3); }) },

  /* ---------- Currais do Poente: casas baixas, currais e muros de quem criava gado para os viajantes ---------- */
  { x: -248.6, z: 96.6, faz: K => K.local(-248.6, 96.6, o => { const x = -248.6, z = 96.6, y = altura(x, z); K.casa(o, x, z, 7.4, 5.4, 2.2, 11); // a casa que ainda guarda meio telhado
      for (const [a, b, h] of [[-3.3, -2.4, 2.3], [3.3, -2.4, 2.3], [-3.3, .2, 2.25], [3.3, .2, 2.2]]) tora(o, [x + a, y - .2, z + b], [x + a, y + h, z + b], .13, .11, { mus: .4 }); telhadoTabuas(o, x, y + 2.2, z - 1.2, 7.8, 3.2, 1.7, { recuo: .3, oitoes: [-1] });
      tora(o, [x + 1, y + .15, z + .6], [x + 3.2, y + 2.1, z + 2.2], .1, .08, { mus: .4 }); heraParede(o, x - 3.98, y + 1.9, z, -1, 0, 3, 1.8, 18); heraParede(o, x + 1.9, y + 1.6, z + 3.02, 0, 1, 2, 1.5, 12);
      o.modelo('barril', mz(x + 4.6, altura(x + 4.6, z + 1.6), z + 1.6, 1, 0, 0, 1.05)); o.modelo('balde', mz(x + 4.4, altura(x + 4.4, z + 2.6) + .1, z + 2.6, 1, 1.4, 0, 1.1)); }, null, [...oesteVolCasa(-248.6, 96.6, 7.4, 5.4, 2.2), ...volTelhado(-248.6, altura(-248.6, 96.6) + 2.2, 95.4, 7.8, 3.2, 1.7)]) },
  { x: -238, z: 104, faz: K => K.local(-240, 106, o => { const x = -241.5, z = 106.6, y = altura(x, z); K.redondo(x, z, .95, 1); // o poço, com a manivela quebrada e o balde ainda na borda
      for (let f = 0; f < 3; f++) for (let i = 0; i < 10; i++) if (f < 2 || i % 4 !== 1) { const a = (i + f * .5) / 10 * 6.283; bp(o, x + Math.cos(a) * .82, y + .08 + f * .27, z + Math.sin(a) * .82, .5, .26, .32, { ry: -a - 1.571, mus: .75 - f * .2 }); } o.tubo('pedra', [[x, y + .12, z], [x, y + .16, z]], .62, 12, { cor: '#1c1f1e', topo: 1 });
      for (const s of [-1, 1]) tora(o, [x + s * 1.0, y - .2, z], [x + s * .96, y + (s > 0 ? 1.75 : 1.5), z], .09, .08, { mus: .35 }); tora(o, [x - 1.1, y + 1.42, z], [x + 1.1, y + 1.64, z], .08, .08, { mus: .2 }); o.modelo('balde', mz(x + .2, y + .84, z + .82, .5, 0, 0, 1.1));
      const cx = -243, cz = 111.6, cy = altura(cx, cz); for (const l of [-.24, .24]) o.barra('madeira', [[cx - 1.4, cy + .42, cz + l], [cx + 1.4, cy + .4, cz + l]], .06, .34, { cor: '#7d6a57', mus: .5 }); o.barra('madeira', [[cx - 1.4, cy + .26, cz], [cx + 1.4, cy + .25, cz]], .46, .06, { cor: '#6d5b4a', mus: .7 }); for (const a of [-1.1, 1.1]) o.barra('madeira', [[cx + a, cy, cz - .36], [cx + a, cy, cz + .36]], .12, .3, { cor: '#75614e', mus: .6 }); K.linha(cx - 1.2, cz, cx + 1.2, cz, .7, .7); // cocho
      oesteCarroca(K, o, -238.4, 118.6, .5, { semRoda: 1, carga: 2 }); K.casa(o, -221, 116.4, 5.8, 5, 1.8, 4, -1); oesteTronco(K, o, -228.6, 130, .7, 4.4, .26); K.cinzas(o, -222.6, 110.6); }, null, [...oesteVolCasa(-221, 116.4, 5.8, 5, 1.8), [-241.5, altura(-241.5, 106.6) + .45, 106.6, 1.7, .9, 1.7], [-241.5, altura(-241.5, 106.6) + 1.5, 106.6, 2.2, .18, .18], [-243, altura(-243, 111.6) + .4, 111.6, 2.8, .36, .5], oesteVolCarro(-238.4, 118.6)]) },
  { x: -254, z: 125, faz: K => K.local(-254, 125, o => { const x = -254, z = 125, y = altura(x, z); // estábulo: metade ruiu e o telhado sentou inteiro no chão
      telhadoTabuas(o, x, y + .35, z + 1.4, 5.6, 4.6, 1.9, { recuo: .1, oitoes: [1] }); K.parede(x, z + 1.4, 4.6, 1.9, 4.6); for (const [a, h] of [[-2.6, 2.5], [0, 2.9], [2.6, 2.1]]) { tora(o, [x + a, y - .2, z - 3.6], [x + a + .1, y + h, z - 3.6], .13, .11, { mus: .35 }); K.redondo(x + a, z - 3.6, .16, 2); } tora(o, [x - 2.8, y + 2.45, z - 3.6], [x + .2, y + 2.8, z - 3.5], .11, .1, { mus: .2 }); tora(o, [x + 2.5, y + 2, z - 3.6], [x + 1.1, y + .9, z - .8], .1, .09, { mus: .4 });
      K.muro(o, x - 3, z - 3.8, x - 3, z - .6, [[0, 1.5], [1.6, 1.2], [3.2, .6]], .6); telhasCaidas(o, x, z - 2.4, 6, 2.6, 34); entulho(o, x + 2.8, z - 1.6, 12, 1.5, .45); o.modelo('caixote', mz(x + 1.6, y, z - 2.9, .4, 0, 0, 1.1));
      oesteMuroLongo(K, o, [[-256, 91.6], [-264, 95.4], [-267.6, 103], [-265.6, 111]], .95, [2]); oesteMuroLongo(K, o, [[-262.6, 121], [-262, 130], [-254.6, 137.4], [-244, 140.6], [-234.6, 137]], .9, [3]); /* muros de pasto que se perdem na mata e na beira do riacho */ }, null, [...volTelhado(-254, altura(-254, 125) + .35, 126.4, 5.6, 4.6, 1.9), ...[[-2.6, 2.5], [0, 2.9], [2.6, 2.1]].map(([a, h]) => [-254 + a, altura(-254, 125) + h / 2, 121.4, .24, h, .24]), [-257, altura(-257, 123) + .5, 122.8, .5, 1.1, 3.2],
      ...oesteVolMuro([[-256, 91.6], [-264, 95.4], [-267.6, 103], [-265.6, 111]], .95, [2]), ...oesteVolMuro([[-262.6, 121], [-262, 130], [-254.6, 137.4], [-244, 140.6], [-234.6, 137]], .9, [3])]) },
  // curral torto a leste da estrada, encostado na mata, com o portão caído
  { x: -216, z: 97, faz: K => K.local(-216, 97, o => { oesteMuroLongo(K, o, [[-229, 100], [-227.4, 91.5], [-219, 87.6], [-208.6, 89], [-203.6, 95.8], [-204.4, 104.6], [-213, 108.4], [-222.4, 106.4]], 1.15, [4]); K.cerca(o, -219.6, 93, 3, 2.3, 0); const y = altura(-226, 103.6); tora(o, [-228.4, y + .12, 101], [-223.4, altura(-223.4, 105.2) + .1, 105.2], .07, .05, { mus: .3 }); tora(o, [-227.2, y + .3, 102.6], [-224.2, altura(-224, 103) + .08, 103], .06, .05, { mus: .3 }); }, null, [...oesteVolMuro([[-229, 100], [-227.4, 91.5], [-219, 87.6], [-208.6, 89], [-203.6, 95.8], [-204.4, 104.6], [-213, 108.4], [-222.4, 106.4]], 1.15, [4]), [-216.2, altura(-216, 93) + .75, 93, 6.8, .7, .1]]) },
  /* ---------- Pouso dos Tropeiros: a última caravana parou aqui e não seguiu viagem ---------- */
  { x: -292, z: 182, faz: K => K.local(-292, 182, o => { const x = -292.4, z = 182, y = altura(x, z); K.casa(o, x, z, 8.4, 5, 2.3, 8, -1); for (const a of [-3.8, 0, 3.8]) tora(o, [x + a, y + 1.9, z - 2.6], [x + a * .96, y + 2.5, z + 2.7], .12, .1, { mus: .3 }); heraParede(o, x + 2.4, y + 2, z - 2.86, 0, -1, 2.6, 1.8, 16);
      for (const [a, b, h] of [[-2.6, -5, 2.1], [2.6, -5, 1.3]]) { tora(o, [x + a, y - .2, z + b], [x + a + .1, y + h, z + b], .1, .09, { mus: .35 }); K.redondo(x + a, z + b, .15, 2); } tabuaSolta(o, [x + 1.4, y + .05, z - 4.6], [x + 3.8, y + .2, z - 3.9]); telhasCaidas(o, x, z - 4.2, 7, 2.6, 24); oesteCarroca(K, o, -281.4, 173.6, 2.5, { tomba: 1, carga: 5 }); oesteCarroca(K, o, -281, 180.4, 1.9, { carga: 1 }); oesteCarroca(K, o, -299, 172.4, .35, { semRoda: 1, carga: 2 }); K.cinzas(o, -289.6, 173.4); oesteTronco(K, o, -292.6, 171.6, 1.3, 2.6, .24);
      for (let i = 0; i < 4; i++) { const X = -277.4 + i * .45, Z = 184 - i * 2.1 + (i % 2) * .5; for (let k = 0; k < 9; k++) { const t = o.ale(-.8, .8); bp(o, X + t, altura(X + t, Z) + .08, Z + o.ale(-.28, .28), o.ale(.34, .56), o.ale(.24, .36), o.ale(.3, .44), { ry: o.r() * 6, rx: o.ale(-.2, .2), rz: o.ale(-.2, .2), jit: .14, ch: .09, mus: .55 }); } oesteMarco(K, o, X + 1.05, Z, .75 + i * .08, .3); } }, null,
      [...oesteVolCasa(-292.4, 182, 8.4, 5, 2.3), oesteVolCarro(-281.4, 173.6, 1.6, .7), oesteVolCarro(-281, 180.4), oesteVolCarro(-299, 172.4), ...[-3.8, 0, 3.8].map(a => [-292.4 + a, altura(-292.4, 182) + 2.2, 182, .22, .22, 5.2]), ...[0, 1, 2, 3].map(i => [-277.4 + i * .45, altura(-277, 182) + .2, 184 - i * 2.1, 1.6, .5, .7])]) }, // quatro covas de pedra, a quarta sem ninguém para alinhar as outras

  /* ---------- o que se acha pelo caminho ---------- */
  { x: -240, z: -134, faz: K => K.local(-240, -134, o => { for (const [a, d, h] of [[.2, 6, 2.1], [1.1, 6.6, 1.5], [1.9, 5.7, 2.6], [2.9, 6.3, 1.9], [4.4, 6.4, 2.3], [5.4, 5.8, 1.1]]) oesteMarco(K, o, -240 + Math.cos(a) * d, -134 + Math.sin(a) * d, h, .85 + h * .16); { const X = -244, Z = -139.6; bp(o, X, altura(X, Z) + .22, Z, 2.5, .5, .85, { ry: .7, rz: .05, jit: .14, ch: .1, mus: .7 }); } }) }, // círculo antigo, mais velho que a estrada
  { x: -317, z: 59, faz: K => K.local(-317, 60, o => { oesteCarroca(K, o, -314.6, 60, 2.2, { semRoda: 1, carga: 1 }); oesteMarco(K, o, -323, 50, 1.2, .46); }) },                                          // atolada na saída do vau
  { x: -256, z: -50, faz: K => K.local(-256, -50, o => { oesteMarco(K, o, -258.6, -48.6, 1.5, .5, .16); oesteTronco(K, o, -274, -30, .5, 6, .32); oesteTronco(K, o, -243, -43.6, 5.7, 4.5, .26); }) },
  { x: -245, z: 80, faz: K => K.local(-245, 80, o => { oesteMarco(K, o, -240.4, 85.6, 1.4, .5); oesteTronco(K, o, -262, 71, 5.9, 5.4, .3); oesteMuroLongo(K, o, [[-226, 82.6], [-216, 81.6], [-206, 83.4]], .8); }) },
  { x: -323, z: 4, faz: K => K.ponte(-315.4, 3, -330.6, 6.2, 2.6) },
  { x: -280, z: 119, faz: K => K.ponte(-272.4, 117.2, -287.4, 121.2, 2.6) }
]; }

REGIOES.define('oeste', { nome: 'Colinas do Poente', relevo: oesteRelevo,
  aguas: [
    { tipo: 'lago', id: 'lagoa-alta', contorno: [[-326, -128], [-318, -141], [-303, -144], [-292, -137], [-290, -126], [-297, -118], [-303, -111], [-312, -113], [-323, -118]], n: 14.4, f: 2.6 },
    { tipo: 'lago', id: 'olho-do-campo', x: -263, z: 26, rx: 12.5, rz: 8, giro: .5, n: 4.1, f: 1.7, sem: 5, irregular: .34, rampa: 3.2 },
    { tipo: 'lago', id: 'lagoa-do-pouso', contorno: [[-331, 150], [-322, 143], [-311, 146], [-305, 154], [-309, 163], [-318, 165], [-324, 173], [-333, 170], [-335, 160]], n: 1.7, f: 2.5, ilhas: [{ x: -325, z: 158, r: 2.6, h: 1 }] },
    { tipo: 'rio', id: 'riacho', pontos: [
      { x: -305, z: -120, n: 14.4, l: 2.6, f: 1.4 }, { x: -299, z: -104, n: 14.4, l: 2.3, f: .9 }, { x: -297, z: -86, n: 14.4, l: 1.9, f: .8, cai: 6.9 },
      { x: -297.6, z: -76, n: 6.9, l: 5.2, f: 2 }, { x: -299, z: -66, n: 6.9, l: 3.6, f: 1.6 }, { x: -307, z: -52, n: 6.9, l: 2.8, f: 1 }, { x: -320, z: -34, n: 6.9, l: 2.6, f: 1 }, { x: -323, z: -17, n: 6.9, l: 2.6, f: .9, cai: 4.2 },
      { x: -321, z: -2, n: 4.2, l: 3.4, f: 1.6 }, { x: -323.6, z: 5, n: 4.2, l: 2.8, f: .95 }, { x: -326, z: 16, n: 4.2, l: 2.8, f: 1 }, { x: -318, z: 36, n: 4.2, l: 3, f: 1.2 }, { x: -311, z: 54, n: 4.2, l: 2.8, f: .7 }, { x: -298, z: 70, n: 4.2, l: 2.6, f: 1, cai: 1.5 },
      { x: -284, z: 84, n: 1.5, l: 3.6, f: 1.7 }, { x: -276, z: 100, n: 1.5, l: 2.8, f: 1.1 }, { x: -280, z: 119, n: 1.5, l: 2.8, f: 1.1 }, { x: -268, z: 138, n: 1.5, l: 3.2, f: 1.4 }, { x: -246, z: 152, n: 1.5, l: 2.8, f: 1.1 }, { x: -231, z: 174, n: 1.5, l: 3.2, f: 1.4 }, { x: -208, z: 196, n: 1.5, l: 3, f: 1.2 }] } // emenda com o sul
  ],
  trilhas: [
    // a do norte acompanha o alto do campo e cruza o riacho por uma ponte; volta por um vau e fecha o circuito com a do sul
    { pontos: [...SAIDAS.oesteN, [-218, -26], [-238, -36], [-256, -44], [-276, -40], [-294, -28], [-302, -11], [-311, 2], [-323, 4.5], [-334, 8], [-338, 21], [-332, 38], [-319, 52], [-306, 56], [-290, 66], [-274, 70], [-256, 78], [-238, 82], [-218, 76], ...SAIDAS.oesteS.slice().reverse()] },
    { pontos: [[-256, -44], [-250, -56], [-240, -64], [-226, -68], [-223, -78]] },                                                                                 // sobe ao moinho
    { pontos: [[-276, -40], [-284, -52], [-287, -62]] },                                                                                                            // mirante da cachoeira
    { pontos: [[-250, -56], [-260, -76], [-266, -98], [-276, -118], [-281, -134], [-272, -150], [-250, -158], [-226, -170], [-196, -186]] },                         // serra acima, até as Cabeceiras
    { pontos: [[-238, 82], [-236, 94], [-232, 108], [-228, 124], [-216, 142], [-204, 164], [-186, 190]] },                                                           // pelos currais, até a várzea
    { pontos: [[-232, 108], [-252, 114], [-268, 116], [-290, 122], [-298, 136], [-294, 152], [-292, 166]] }                                                          // ao pouso
  ],
  locais: [
    { id: 'moinho-oeste', nome: 'Moinho do Cata-Vento', x: -226, z: -86, r: 11, bau: [-219, -89], nomeBau: 'baú do cata-vento', saque: { fruta: 3, ouro: 16 } },
    { id: 'currais', nome: 'Currais do Poente', x: -240, z: 112, r: 20, bau: [-250, 95.4], nomeBau: 'baú dos criadores', saque: { carne: 3, ouro: 14 } },
    { id: 'pouso-tropeiros', nome: 'Pouso dos Tropeiros', x: -288, z: 176, r: 13, bau: [-284, 170], nomeBau: 'baú da última caravana', saque: { fruta: 2, carne: 1, ouro: 26 } }
  ],
  campos: [ // o campo grande são cinco manchas que se tocam; nos vãos entre elas ficam as ilhas de pinheiros
    { x: -258, z: -11, rx: 41, rz: 17, giro: -.12, capim: 1.3, denso: 1.3, flores: { margarida: .4, botao: .35, papoula: .25 } },
    { x: -223, z: 28, rx: 17, rz: 36, giro: .1, capim: 1.35, denso: 1.3, flores: { papoula: .2, milefolio: .45, campanula: .35 } },
    { x: -254, z: 60, rx: 34, rz: 13, giro: .1, capim: 1.3, denso: 1.3, flores: { botao: .4, margarida: .4, cardo: .2 } },
    { x: -299, z: 25, rx: 15, rz: 32, giro: -.1, capim: 1.35, denso: 1.3, flores: { campanula: .5, margarida: .35, cardo: .15 } },
    { x: -265, z: 27, rx: 20, rz: 12.5, giro: .3, capim: 1.4, denso: 1.5, flores: { campanula: .35, botao: .4, margarida: .25 } },
    { x: -246, z: -134, rx: 24, rz: 18, giro: .3, capim: 1.2, denso: .9, flores: { cardo: .4, milefolio: .4, campanula: .2 } },
    { x: -302, z: 206, rx: 25, rz: 19, giro: .2, capim: 1.4, denso: .8, flores: { margarida: .5, botao: .3, campanula: .2 } }
  ],
  mata: (x, z) => 1 - .5 * suave(70, 40, Math.hypot(x + 258, (z - 24) * 1.1)) * (Math.hypot(x + 263, z - 26) > 46 ? 1 : 0) - .5 * suave(46, 20, Math.hypot(x + 230, z + 82)),
  flores: [
    { x: -223, z: -175, r: 6, denso: .55, flores: { milefolio: .65, cardo: .35 } }, { x: -197, z: 170, r: 5, denso: .55, flores: { margarida: .65, campanula: .35 } }, 
    { x: -289, z: -60, r: 7, denso: .6, flores: { campanula: .7, milefolio: .3 } }, { x: -286, z: -128, r: 7, denso: .6, flores: { milefolio: .6, cardo: .4 } }, { x: -314, z: -106, r: 6, denso: .5, flores: { campanula: 1 } },
    { x: -227, z: -76, r: 8, denso: .55, flores: { papoula: .5, margarida: .5 } }, { x: -212, z: -30, r: 5, denso: .5, flores: { margarida: 1 } }, { x: -329, z: -4, r: 6, denso: .6, flores: { botao: .6, campanula: .4 } },
    { x: -270, z: 92, r: 7, denso: .6, flores: { milefolio: .5, campanula: .5 } }, { x: -243, z: 120, r: 6, denso: .5, flores: { cardo: .5, papoula: .5 } }, { x: -222, z: 146, r: 6, denso: .5, flores: { botao: 1 } },
    { x: -302, z: 146, r: 8, denso: .65, flores: { botao: .5, margarida: .5 } }, { x: -318, z: 178, r: 8, denso: .6, flores: { campanula: .6, margarida: .4 } }, { x: -254, z: 142, r: 6, denso: .5, flores: { campanula: 1 } }
  ],
  terras: [{ x: -222, z: -82, r: 6 }, { x: -240, z: 106, r: 9 }, { x: -218, z: 98, r: 7 }, { x: -289, z: 172, r: 8 }],
  clareiras: [{ x: -233, z: -64, r: 9 }, { x: -240, z: -46, r: 9 }, { x: -217, z: 98, r: 14 }, { x: -254, z: 125, r: 8 }, { x: -240, z: -134, r: 9 }, { x: -298, z: -74, r: 8 }, { x: -314, z: 60, r: 5 }],
  pedras: [[-232, -164, 1.0], [-233.6, -165.2, .4], [-210, 158, .9], [-208.6, 156.9, .35], [-243, 9, 1.1], [-241.4, 11, .6], [-245, 7.4, .4], [-282, 42, 1.3], [-280, 44.4, .7], [-240, 46, .9], [-274, -29, .8], [-228, -4, .7], [-266, 70, .5], [-252, 24, .7], [-250.8, 21.6, .35], [-275, 21, .5],
    [-292, -74, 1.4], [-304, -76, 1.2], [-290.5, -79, .9], [-306, -70, .8], [-303, -82, 1.5], [-291, -84, 1.3], [-294, -111, .7], [-287, -118, .5], [-328, -24, 1], [-317, -21, .9], [-302, 74, .9], [-292, 67, .8], [-307, 49, .5], [-315, 60, .6], [-303, 152, .7], [-324, 178, .9], [-272, 128, .6], [-252, 157, .7], [-224, 168, .5]],
  frutas: [[-214, -40], [-250, -70], [-283, -108], [-318, -100], [-342, 34], [-268, 84], [-227, 96], [-262, 132], [-302, 184], [-226, 150], [-278, 34], [-240, 14]],
  rebanhos: [['boi', -252, -8, 5], ['boi', -236, 54, 4], ['cervo', -300, 34, 4], ['cervo', -242, -130, 3], ['cervo', -300, 206, 3], ['lobo', -350, -30, 3], ['lobo', -256, 212, 3]],
  bandos: [['corvo', -244, 118, 5], ['corvo', -222, -92, 3], ['corvo', -280, 184, 7], ['ganso', -308, -128, 6], ['ganso', -263, 26, 4], ['ganso', -318, 156, 11]], // lido por aves.js
  construcoes: oesteObras()
});
