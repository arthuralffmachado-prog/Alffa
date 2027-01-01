// ALFFA · construções, pontes, cercas, fogueiras e baús.
// Este arquivo tem 4 partes: (1) texturas e materiais, (2) "Obra", o construtor de peças realistas,
// (3) peças prontas (muros, telhados, portas, fogo...) e (4) os locais do jogo, na função construcoes().
// Os colisores (caixaCol/colisor) são os que definem a jogabilidade; o desenho apenas os acompanha.

/* ============================== 1. TEXTURAS E MATERIAIS ============================== */
const COB = (() => {
  const P = 'tex/construcoes/', cor = n => RECURSOS.tex(P + n + '_c.webp', { srgb: true }), lin = n => RECURSOS.tex(P + n + '.webp');
  const conj = n => ({ map: cor(n), normalMap: lin(n + '_n'), arm: lin(n + '_a') });
  return { pedra: conj('pedra'), muro: conj('muro'), madeira: conj('madeira'), casca: conj('casca'), metal: conj('metal'), couro: conj('couro'), bau: conj('bau'), aderecos: conj('aderecos'),
    pano: { map: cor('pano'), normalMap: lin('pano_n') }, musgo: cor('musgo'), folhas: RECURSOS.tex(P + 'folhas.webp', { srgb: true, repete: false }),
    mAderecos: RECURSOS.malha('mod/construcoes/aderecos.json'), mBau: RECURSOS.malha('mod/construcoes/bau.json') };
})();
const OBRA_TEMPO = { value: 0 }; // relógio dos efeitos (fogo, vento), atualizado ao desenhar

// Desgaste: aMus.x (0 a 1) diz quanto cada vértice está tomado de musgo e aMus.y a altura dele sobre o chão. Com isso o material ganha
// terra acumulada e umidade no pé, sujeira escorrida nas faces em pé, manchas largas que quebram a repetição e um relevo fino para ver de perto.
// aMus.x acima de 1,5 é vidro ou chama: brilha sozinho (velas e lampiões, sem gastar um material a mais).
function comMusgo(m, tipo) { // tipo: 'pedra' ou 'madeira'
  const lenho = tipo === 'madeira' || tipo === 'casca';
  m.onBeforeCompile = s => { s.uniforms.tMusgo = { value: COB.musgo };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aMus; varying vec2 vMus; varying vec3 vPMus, vNMus;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMus = aMus; vPMus = (modelMatrix * vec4(position, 1.)).xyz; vNMus = mat3(modelMatrix) * normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tMusgo; varying vec2 vMus; varying vec3 vPMus, vNMus; float gMus, gUmi, gLuz;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float pe = max(vMus.y, 0.), empe = 1. - smoothstep(.35, .8, abs(vNMus.y)); vec2 pm = vec2(vPMus.x + vPMus.z, vPMus.y + vPMus.z * .31);
        float m1 = sqrt(texture2D(tMusgo, pm * .043).g), m2 = sqrt(texture2D(tMusgo, pm.yx * .17 + .3).g), mac = m1 * 1.5 + m2 * .9;           // mancha grande
        vec3 mus = texture2D(tMusgo, pm * .55).rgb; float fino = sqrt(mus.g); gLuz = step(1.5, vMus.x);
        ${lenho ? `float cz = dot(diffuseColor.rgb, vec3(.3, .59, .11)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(cz) * vec3(1.40, 1.42, 1.38), clamp(.78 + (m2 - .4) * 1.5 + .2 * vNMus.y, .4, 1.));                      // madeira que o tempo deixou prateada` : `diffuseColor.rgb *= mix(vec3(1.05, 1., .93), vec3(.95, 1., 1.05), clamp((m2 - .28) * 3.2, 0., 1.));`}
        float junta = dot(diffuseColor.rgb, vec3(.6)) - .10; diffuseColor.rgb *= clamp(.46 + mac * .80, .55, 1.32);
        // água da chuva: riscos escuros que descem, mais finos quanto mais alto
        float risco = texture2D(tMusgo, vec2(pm.x * .72 + m2 * .05, vPMus.y * .035)).g${IMG.movel ? ' * 1.45' : ' + texture2D(tMusgo, vec2(pm.x * 2.3 + .4, vPMus.y * .07)).g * .5'};
        diffuseColor.rgb *= mix(vec3(1.), vec3(.50, .50, .48), empe * smoothstep(.15, .29, risco) * ${lenho ? '.6' : '.85'});
        gUmi = smoothstep(1.25, .1, pe - (m2 - .35) * 2.2) * empe; diffuseColor.rgb *= mix(vec3(1.), vec3(.62, .60, .56), gUmi);            // pé úmido
        float terra = smoothstep(.42, .02, pe - (fino - .3) * .9) * empe; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.105, .080, .052) * (.6 + fino * 1.3), terra * .82);   // respingo de terra
        gMus = smoothstep(.40, .80, min(vMus.x, 1.) + (fino - .28) * 1.5 + (mac - .66) * 1.5 - .04 - junta * .9) * step(.01, vMus.x) * (1. - terra * .6);
        diffuseColor.rgb = mix(diffuseColor.rgb, mus * (.35 + .65 * vColor.rgb) * mix(vec3(.95, .78, 1.3), vec3(1.55, 1.02, 1.5), smoothstep(.3, .6, m2)) * clamp(.8 + junta * 3., .55, 1.4), gMus * .92);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(roughnessFactor, roughnessFactor * .78, gUmi), 1., gMus);')
      // relevo (só no computador, Normal e Alto): a própria textura, repetida mais fina, dá o grão que se vê de perto; o musgo arredonda
      .replace('#include <normal_fragment_maps>', T.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', `mapN.xy *= normalScale; \n#if ${IMG.movel ? 0 : 1} && !defined(TONE_MAPPING)\n{ vec2 fz = texture2D(normalMap, vNormalMapUv * ${lenho ? 'vec2(2.6, 1.3)' : '3.7'} + .37).xy * 2. - 1.; mapN.xy += fz * ${lenho ? '.75' : '.8'} * smoothstep(16., 2., length(vViewPosition)); mapN.xy = mix(mapN.xy, mapN.xy * .35 + (texture2D(tMusgo, pm * 1.7).gr - vec2(.12, .06)) * 1.8, gMus * .8); }\n#endif\n`))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (gLuz > .5) { diffuseColor.rgb = vec3(0.); totalEmissiveRadiance = vColor.rgb * 2.2; }'); };
  m.customProgramCacheKey = () => 'musgo' + lenho; return m;
}
const CM = (() => {
  const padrao = (t, o = {}) => { const n = o.n ?? 1; delete o.n; return new T.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, normalScale: new T.Vector2(n, n), ...(t.arm ? { roughnessMap: t.arm, metalnessMap: t.arm, aoMap: t.arm, metalness: 1, roughness: 1 } : { roughness: .95, metalness: 0 }), vertexColors: true, ...o }); };
  const vento = m => { m.onBeforeCompile = s => { s.uniforms.uT = OBRA_TEMPO; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; attribute vec2 aMus;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += vec3(sin(uT * 1.3 + position.x * .9 + position.y), sin(uT * 1.7 + position.z) * .5, cos(uT * 1.1 + position.z * .8)) * aMus.x;');
    // a normal das folhas segue o volume da copa: não inverte no verso do cartão
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);').replace('#include <lights_physical_pars_fragment>', NAT_LUZ); }; m.customProgramCacheKey = () => 'vento'; return m; };
  return {
    pedra: comMusgo(padrao(COB.pedra, { n: 1.55 }), 'pedra'), muro: comMusgo(padrao(COB.muro, { n: 1.5 }), 'pedra'), madeira: comMusgo(padrao(COB.madeira, { n: 1.7 }), 'madeira'), casca: comMusgo(padrao(COB.casca, { n: 1.7 }), 'casca'),
    metal: padrao(COB.metal, { envMapIntensity: 1.5 }), aco: padrao(COB.metal, { roughness: .5, map: null, envMapIntensity: 1.7 }), couro: padrao(COB.couro), pano: padrao(COB.pano, { side: T.DoubleSide, n: 2.6 }),
    aderecos: padrao(COB.aderecos), bau: padrao(COB.bau, { envMapIntensity: 1.2 }),
    folhas: vento(new T.MeshStandardMaterial({ map: COB.folhas, alphaTest: .5, side: T.DoubleSide, vertexColors: true, roughness: .85, metalness: 0, envMapIntensity: .8 }))
  };
})();
const COM_MUSGO = { pedra: 1, muro: 1, madeira: 1, casca: 1, folhas: 1 };
// repetições da textura por metro
const ESCALA = { pedra: .5, muro: .4, madeira: .62, casca: .36, metal: 1.3, aco: 1.3, couro: 2.5, pano: 2.2 };

/* ============================== 2. OBRA: construtor de peças ============================== */
const mz = (x, y, z, ry = 0, rx = 0, rz = 0, s = 1) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), typeof s === 'number' ? new T.Vector3(s, s, s) : new T.Vector3(...s));
const v3 = (x, y, z) => new T.Vector3(x, y, z);
// topologia do bloco chanfrado: 24 vértices (3 por canto, um por face), 6 faces + 12 quinas + 8 cantos
const BLOCO = (() => {
  const F = [[2, 1, 0, 1, 1, 1], [2, -1, 0, -1, 1, 1], [0, 1, 2, -1, 1, 1], [0, -1, 2, 1, 1, 1], [1, 1, 0, 1, 2, -1], [1, -1, 0, 1, 2, 1]]; // eixo n, sinal, eixo u, sinal, eixo v, sinal
  const vs = [], id = {}; for (let c = 0; c < 8; c++) for (let e = 0; e < 3; e++) { id[c * 3 + e] = vs.length; vs.push([[c & 1 ? 1 : -1, c & 2 ? 1 : -1, c & 4 ? 1 : -1], e]); }
  const canto = s => (s[0] > 0 ? 1 : 0) | (s[1] > 0 ? 2 : 0) | (s[2] > 0 ? 4 : 0), tri = [];
  const pos = i => { const [s, e] = vs[i]; return v3(...s.map((q, k) => k === e ? q : q * .9)); };
  const poe = (l, fora) => { const n = pos(l[1]).sub(pos(l[0])).cross(pos(l[2]).sub(pos(l[0]))); if (n.dot(fora) < 0) l.reverse(); tri.push(l[0], l[1], l[2]); if (l.length > 3) tri.push(l[0], l[2], l[3]); };
  for (const [n, sn, u, su, v, sv] of F) { const l = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const s = [0, 0, 0]; s[n] = sn; s[u] = a * su; s[v] = b * sv; return id[canto(s) * 3 + n]; }), f = [0, 0, 0]; f[n] = sn; poe(l, v3(...f)); }
  for (let e = 0; e < 3; e++) { const p = (e + 1) % 3, q = (e + 2) % 3; for (const a of [-1, 1]) for (const b of [-1, 1]) { const s0 = [0, 0, 0], s1 = [0, 0, 0]; s0[e] = -1; s1[e] = 1; s0[p] = s1[p] = a; s0[q] = s1[q] = b; const f = [0, 0, 0]; f[p] = a; f[q] = b; poe([id[canto(s0) * 3 + p], id[canto(s1) * 3 + p], id[canto(s1) * 3 + q], id[canto(s0) * 3 + q]], v3(...f)); } }
  for (let c = 0; c < 8; c++) poe([c * 3, c * 3 + 1, c * 3 + 2], v3(...vs[c * 3][0])); return { vs, tri };
})();

class Obra {
  constructor(sem = 1) { this.m = {}; this.r = semente(sem); this.c = new T.Color(); }
  buf(mat) { return this.m[mat] ||= { p: [], n: [], u: [], c: [], g: [], i: [], t: 0 }; }
  ale(a, b) { return a + (b - a) * this.r(); }
  // cor base com pequena variação de claridade e temperatura por peça
  tom(cor, v = .12) { const k = 1 + (this.r() - .5) * 2 * v, q = 1 + (this.r() - .5) * v * .5; this.c.set(cor); return [this.c.r * k * q, this.c.g * k, this.c.b * k / q]; }
  vert(b, x, y, z, nx, ny, nz, u, v, c, g = 0) { b.p.push(x, y, z); b.n.push(nx, ny, nz); b.u.push(u, v); b.c.push(c[0], c[1], c[2]); b.g.push(g); return b.t++; }
  quad(b, i, j, k, l) { b.i.push(i, j, k, i, k, l); }

  // bloco chanfrado. o: ch chanfro, jit irregularidade dos cantos, mus musgo, topo escala do topo, grao eixo do veio ('x','y','z')
  bloco(mat, M, w, h, d, o = {}) {
    const b = this.buf(mat), e = o.esc || ESCALA[mat] || 1, D = [w / 2, h / 2, d / 2], ch = Math.min(o.ch ?? .025, w * .3, h * .3, d * .3), jit = o.jit || 0, c = o.rgb || this.tom(o.cor || '#fff', o.v), ou = this.r() * 7, ov = this.r() * 7, ini = b.t, P = v3(), N = v3(), nm = new T.Matrix3().getNormalMatrix(M), J = [];
    for (let k = 0; k < 8; k++) J.push([(this.r() - .5) * jit, (this.r() - .5) * jit, (this.r() - .5) * jit]);
    BLOCO.vs.forEach(([s, ex], i) => { const j = J[i / 3 | 0], q = s.map((g, k) => g * (D[k] - (k === ex ? 0 : ch)) + j[k]); if (o.topo && s[1] > 0) { q[0] *= o.topo; q[2] *= o.topo; }
      const [x, y, z] = q; let a, v; if (ex === 2) { a = s[2] * x + (s[2] < 0 ? w + d : 0); v = y; } else if (ex === 0) { a = s[0] > 0 ? w / 2 + d / 2 - z : -w / 2 - d / 2 + z; v = y; } else { a = x; v = s[1] * (h / 2 + d / 2) - s[1] * z * s[1]; }
      if (o.grao === 'x' && ex !== 0 || o.grao === 'z' && ex === 0) { const t = a; a = v; v = t; }
      N.set(0, 0, 0).setComponent(ex, s[ex]).applyMatrix3(nm).normalize(); P.set(x, y, z).applyMatrix4(M);
      this.vert(b, P.x, P.y, P.z, N.x, N.y, N.z, a * e + ou, v * e + ov, c, typeof o.mus === 'function' ? o.mus(P, N) : o.mus || 0); });
    for (const t of BLOCO.tri) b.i.push(t + ini); return this;
  }

  // peça de madeira/metal com seção retangular chanfrada ao longo de uma linha de pontos; o veio acompanha o comprimento
  barra(mat, pts, w, h, o = {}) {
    pts = pts.map(p => p.isVector3 ? p : v3(...p)); const b = this.buf(mat), e = o.esc || ESCALA[mat] || 1, ch = Math.min(o.ch ?? Math.min(w, h) * .14, Math.min(w, h) * .45), c = o.rgb || this.tom(o.cor || '#fff', o.v), tort = o.tort || 0;
    if (o.segs && pts.length === 2) { const [A, B] = pts; pts = []; for (let k = 0; k <= o.segs; k++) { const p = A.clone().lerp(B, k / o.segs); if (k && k < o.segs) p.add(v3((this.r() - .5) * tort, (this.r() - .5) * tort, (this.r() - .5) * tort)); pts.push(p); } }
    const n = pts.length, up0 = o.up ? v3(...o.up) : v3(0, 1, 0), S = v3(), U = v3(), Tg = v3(), N = v3(), P = v3(), ou = this.r() * 5; let L = this.r() * 5, i0;
    const W = w / 2, H = h / 2, prof = [[-W + ch, H, 0, 1], [W - ch, H, 0, 1], [W, H - ch, 1, 0], [W, -H + ch, 1, 0], [W - ch, -H, 0, -1], [-W + ch, -H, 0, -1], [-W, -H + ch, -1, 0], [-W, H - ch, -1, 0], [-W + ch, H, 0, 1]];
    for (let k = 0; k < n; k++) {
      Tg.copy(pts[Math.min(n - 1, k + 1)]).sub(pts[Math.max(0, k - 1)]).normalize(); if (Math.abs(Tg.dot(up0)) > .97 && !o.up) up0.set(Tg.x > .9 ? 0 : 1, 0, Tg.x > .9 ? 1 : 0); S.crossVectors(Tg, up0).normalize(); U.crossVectors(S, Tg); if (k) L += pts[k].distanceTo(pts[k - 1]);
      const f = k / (n - 1), sw = (o.perfil ? o.perfil(f)[0] : lerp(1, o.afina ?? 1, f)) * (tort ? 1 + (this.r() - .5) * .12 : 1), sh = (o.perfil ? o.perfil(f)[1] : lerp(1, o.afina ?? 1, f)) * (tort ? 1 + (this.r() - .5) * .12 : 1); let per = 0;
      const base = b.t; prof.forEach(([a, q, na, nq], i) => { if (i) per += Math.hypot(a - prof[i-1][0], q - prof[i-1][1]); P.copy(pts[k]).addScaledVector(S, a * sw).addScaledVector(U, q * sh); N.copy(S).multiplyScalar(na).addScaledVector(U, nq); this.vert(b, P.x, P.y, P.z, N.x, N.y, N.z, per * e + ou, L * e, c, typeof o.mus === 'function' ? o.mus(P, N) : o.mus || 0); });
      if (k) for (let i = 0; i < 8; i++) this.quad(b, i0 + i, i0 + i + 1, base + i + 1, base + i); i0 = base;
      if ((k === 0 || k === n - 1) && !o.semTampa) { const t = b.t, s = k ? 1 : -1; for (let i = 0; i < 8; i++) { P.copy(pts[k]).addScaledVector(S, prof[i][0] * sw).addScaledVector(U, prof[i][1] * sh); this.vert(b, P.x, P.y, P.z, Tg.x * s, Tg.y * s, Tg.z * s, prof[i][0] * e + ou, prof[i][1] * e * .3 + L, c, 0); } for (let i = 1; i < 7; i++) k ? b.i.push(t, t + i, t + i + 1) : b.i.push(t, t + i + 1, t + i); }
    } return this;
  }

  // tubo suave por uma linha de pontos: troncos, galhos, cordas, argolas. o.bossa(f, ang) multiplica o raio
  tubo(mat, pts, raio, lados = 8, o = {}) {
    pts = pts.map(p => p.isVector3 ? p : v3(...p)); const b = this.buf(mat), e = o.esc || ESCALA[mat] || 1, c = o.rgb || this.tom(o.cor || '#fff', o.v), n = pts.length, R = f => typeof raio === 'function' ? raio(f) : Array.isArray(raio) ? lerp(raio[0], raio[1], f) : raio;
    const Tg = v3(), S = v3(), U = v3(), N = v3(), P = v3(), rep = Math.max(1, Math.round(6.283 * R(0) * e)), ou = this.r() * 5; let L = this.r() * 5, i0; Tg.copy(pts[1]).sub(pts[0]).normalize(); U.set(0, 1, 0); if (Math.abs(Tg.y) > .9) U.set(0, 0, 1);
    for (let k = 0; k < n; k++) { Tg.copy(pts[Math.min(n - 1, k + 1)]).sub(pts[Math.max(0, k - 1)]).normalize(); S.crossVectors(Tg, U).normalize(); U.crossVectors(S, Tg).normalize(); if (k) L += pts[k].distanceTo(pts[k - 1]); const f = k / (n - 1), base = b.t;
      for (let i = 0; i <= lados; i++) { const a = i / lados * 6.28318, ra = R(f) * (o.bossa ? o.bossa(f, a % 6.28318) : 1); N.copy(U).multiplyScalar(Math.cos(a)).addScaledVector(S, Math.sin(a)); P.copy(pts[k]).addScaledVector(N, ra);
        if (o.bossa) { const d = .15, g = (o.bossa(f, a + d) - o.bossa(f, a - d)) / (2 * d); N.addScaledVector(U, Math.sin(a) * g).addScaledVector(S, -Math.cos(a) * g).normalize(); }
        this.vert(b, P.x, P.y, P.z, N.x, N.y, N.z, i / lados * rep + ou, L * e, c, typeof o.mus === 'function' ? o.mus(P, N) : o.mus || 0); }
      if (k) for (let i = 0; i < lados; i++) this.quad(b, i0 + i, i0 + i + 1, base + i + 1, base + i); i0 = base;
      if (o.topo && (k === 0 || k === n - 1)) { // corte da tora, com os anéis de crescimento (célula do atlas)
        const q = this.buf(o.topo === 'anel' ? 'aderecos' : mat), s = k ? 1 : -1, ct = o.topo === 'anel' ? (o.corTopo ? this.tom(o.corTopo) : [.8, .8, .8]) : c, uv = (x, y) => o.topo === 'anel' ? [.625 + x * .108, .125 + y * .108] : [x * R(f) * e, y * R(f) * e], t = this.vert(q, pts[k].x, pts[k].y, pts[k].z, Tg.x * s, Tg.y * s, Tg.z * s, ...uv(0, 0), ct);
        for (let i = 0; i <= lados; i++) { const a = i / lados * 6.28318, ra = R(f) * (o.bossa ? o.bossa(f, a % 6.28318) : 1); P.copy(pts[k]).addScaledVector(U, Math.cos(a) * ra).addScaledVector(S, Math.sin(a) * ra); this.vert(q, P.x, P.y, P.z, Tg.x * s, Tg.y * s, Tg.z * s, ...uv(Math.cos(a), Math.sin(a)), ct); if (i) k ? q.i.push(t, t + i, t + i + 1) : q.i.push(t, t + i + 1, t + i); } }
    } return this;
  }

  // peça modelada (atlas de adereços ou baú)
  modelo(nome, M, cor = '#fff', mat = 'aderecos') { const g = pecaPronta(nome), b = this.buf(mat), nm = new T.Matrix3().getNormalMatrix(M), P = v3(), N = v3(), c = this.tom(cor, .06), ini = b.t, A = g.attributes, flip = M.determinant() < 0;
    for (let i = 0; i < A.position.count; i++) { P.fromBufferAttribute(A.position, i).applyMatrix4(M); N.fromBufferAttribute(A.normal, i).applyMatrix3(nm).normalize(); this.vert(b, P.x, P.y, P.z, N.x, N.y, N.z, A.uv.getX(i), A.uv.getY(i), c); }
    const I = g.index.array; for (let i = 0; i < I.length; i += 3) flip ? b.i.push(I[i] + ini, I[i+2] + ini, I[i+1] + ini) : b.i.push(I[i] + ini, I[i+1] + ini, I[i+2] + ini); return this; }

  // cartão de folhas (célula 0 e 1: ramos de carvalho; 2 e 3: hera). O pé do cartão fica na origem de M
  cartao(cel, M, w, h, normal, rgb, vento = .02) { const b = this.buf('folhas'), P = v3(), u0 = (cel % 2) * .5 + .003, v1 = cel < 2 ? .997 : .497, d = .494, ini = b.t; [[-.5, 0, 0, 0], [.5, 0, 1, 0], [.5, 1, 1, 1], [-.5, 1, 0, 1]].forEach(([x, y, u, v]) => { P.set(x * w, y * h, 0).applyMatrix4(M); const n = typeof normal === 'function' ? normal(P) : normal; this.vert(b, P.x, P.y, P.z, n.x, n.y, n.z, u0 + u * d, v1 - d + v * d, rgb, cel < 2 ? (v ? vento : vento * .4) : (v ? 0 : vento)); }); this.quad(b, ini, ini + 1, ini + 2, ini + 3); return this; }

  // superfície em grade: f(i/nu, j/nv) => [x,y,z,u,v]; normais calculadas pela própria forma
  grade(mat, nu, nv, f, o = {}) { const b = this.buf(mat), c = o.rgb || this.tom(o.cor || '#fff', 0), ini = b.t, G = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) G.push(f(i / nu, j / nv));
    const at = (i, j) => v3(...G[lim(j, 0, nv) * (nu + 1) + lim(i, 0, nu)]); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = G[j * (nu + 1) + i], n = at(i + 1, j).sub(at(i - 1, j)).cross(at(i, j + 1).sub(at(i, j - 1))).normalize(); this.vert(b, p[0], p[1], p[2], n.x, n.y, n.z, p[3], p[4], c, p[5] || 0); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = ini + j * (nu + 1) + i; this.quad(b, a, a + 1, a + nu + 2, a + nu + 1); } return this; }

  // Oclusão de contato: marca os volumes numa grade grossa e mede quanto do céu cada vértice enxerga.
  oclusao(f, c) { for (const _ of this.oclusaoPassos(f, c)); return this; }
  *oclusaoPassos(forca = .7, cel = .34) { let conta = 0;
    const L = Object.entries(this.m).filter(([k]) => k !== 'folhas'), mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (const [, b] of L) for (let i = 0; i < b.p.length; i++) { const k = i % 3; if (b.p[i] < mn[k]) mn[k] = b.p[i]; if (b.p[i] > mx[k]) mx[k] = b.p[i]; }
    const nx = Math.ceil((mx[0] - mn[0]) / cel) + 3, ny = Math.ceil((mx[1] - mn[1]) / cel) + 3, nz = Math.ceil((mx[2] - mn[2]) / cel) + 3; if (nx * ny * nz > 2e7) return this; const V = new Uint8Array(nx * ny * nz), id = (x, y, z) => { const i = (x - mn[0]) / cel + 1 | 0, j = (y - mn[1]) / cel + 1 | 0, k = (z - mn[2]) / cel + 1 | 0; return i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz ? -1 : i + nx * (j + ny * k); };
    for (const [, b] of L) for (let q = 0; q < b.i.length; q += 3) { if (++conta % 6000 === 0) yield; const [A, B, C] = [0, 1, 2].map(k => b.i[q + k] * 3), P = b.p, d = Math.max(Math.hypot(P[B]-P[A], P[B+1]-P[A+1], P[B+2]-P[A+2]), Math.hypot(P[C]-P[A], P[C+1]-P[A+1], P[C+2]-P[A+2]), Math.hypot(P[C]-P[B], P[C+1]-P[B+1], P[C+2]-P[B+2])), n = Math.min(60, Math.ceil(d / cel / .8));
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const s = n ? i / n : 0, t = n ? j / n : 0, w = 1 - s - t, k = id(P[A]*w + P[B]*s + P[C]*t, P[A+1]*w + P[B+1]*s + P[C+1]*t, P[A+2]*w + P[B+2]*s + P[C+2]*t); if (k >= 0) V[k] = 1; } }
    const dir = []; for (let i = 0; i < 16; i++) { const y = 1 - (i + .5) / 8, a = i * 2.39996, s = Math.sqrt(1 - y * y); dir.push([Math.cos(a) * s, y, Math.sin(a) * s]); } const PASSOS = [.42, .85, 1.35, 2.1], memo = new Map();
    yield; for (const [, b] of L) for (let i = 0; i < b.t; i++) { if (++conta % 700 === 0) yield; const x = b.p[i*3], y = b.p[i*3+1], z = b.p[i*3+2], a = b.n[i*3], c = b.n[i*3+1], e = b.n[i*3+2], ch = `${x * 5 | 0},${y * 5 | 0},${z * 5 | 0},${a * 2.5 | 0},${c * 2.5 | 0},${e * 2.5 | 0}`; let o = memo.get(ch);
      if (o === undefined) { let s = 0, w = 0; const X = x + a * cel * 1.05, Y = y + c * cel * 1.05, Z = z + e * cel * 1.05, h = altura(x, z), baixo = y - h < 2.6; for (const [dx, dy, dz] of dir) { const k = dx * a + dy * c + dz * e; if (k <= .05) continue; w += k; for (const t of PASSOS) { const yy = Y + dy * t, v = id(X + dx * t, yy, Z + dz * t); if (v >= 0 && V[v] || baixo && yy < h - .02) { s += k * (1 - t / 3); break; } } } o = 1 - forca * Math.min(1, s / w * 1.25); memo.set(ch, o); }
      b.c[i*3] *= o; b.c[i*3+1] *= o * (.985 + .015 * o); b.c[i*3+2] *= o * (.95 + .05 * o); } return this; }

  // uma malha por material, com a origem no centro do local
  monta(cx = 0, cz = 0, sombra = true) { const g = new T.Group(); for (const k in this.m) { const b = this.m[k]; if (!b.t) continue; const q = new T.BufferGeometry(); if (cx || cz) for (let i = 0; i < b.p.length; i += 3) { b.p[i] -= cx; b.p[i + 2] -= cz; }
      q.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2)); q.setAttribute('color', new T.Float32BufferAttribute(b.c, 3)); if (COM_MUSGO[k]) { const g2 = new Float32Array(b.t * 2); for (let i = 0; i < b.t; i++) { g2[i * 2] = b.g[i]; g2[i * 2 + 1] = b.p[i * 3 + 1] - altura(b.p[i * 3] + cx, b.p[i * 3 + 2] + cz); } q.setAttribute('aMus', new T.BufferAttribute(g2, 2)); } q.setIndex(b.i);
      const m = new T.Mesh(q, CM[k]); m.castShadow = sombra; m.receiveShadow = true; if (k === 'folhas') m.onBeforeRender = relogio; g.add(m); } this.m = {}; g.position.set(cx, 0, cz); return g; }
}
const relogio = () => { OBRA_TEMPO.value = performance.now() / 1000 % 3600; };
// geometrias modeladas, já na escala e orientação certas
function pecaPronta(nome) { if (!pecaPronta.c) { pecaPronta.c = {}; for (const q of [COB.mAderecos, COB.mBau]) { const s = q.gltf.scene; s.updateMatrixWorld(true); s.traverse(o => { if (!o.isMesh) return; let n = o.name, p = o; while (p && !/^[a-z]+\d*$/.test(n)) { p = p.parent; n = p?.name || ''; } const g = o.geometry.clone(), P = g.attributes.position, N = g.attributes.normal, a = new Float32Array(P.count * 3), b = new Float32Array(P.count * 3), v = v3(), nm = new T.Matrix3().getNormalMatrix(o.matrixWorld);
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).toArray(a, i * 3); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize().toArray(b, i * 3); } g.setAttribute('position', new T.BufferAttribute(a, 3)); g.setAttribute('normal', new T.BufferAttribute(b, 3)); pecaPronta.c[n] = g; }); } } return pecaPronta.c[nome]; }

/* ============================== 3. PEÇAS ============================== */
/* ---------- fogo: um só desenho por fogueira, com labaredas, brasas, fagulhas e halo ---------- */
const MAT_FOGO = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { uT: OBRA_TEMPO },
  vertexShader: `attribute vec2 aCanto; attribute vec3 aDado; varying vec2 vC; varying vec3 vD; varying float vNev; uniform float uT;
    void main() { vC = uv; vD = aDado; vec3 p = position; float sobe = 0.;
      if (aDado.x > 1.5 && aDado.x < 2.5) { float t = fract(uT * (.35 + aDado.y * .3) + aDado.y * 7.); p.y += t * aDado.z * 3.2; p.x += sin(t * 9. + aDado.y * 30.) * .16 * aDado.z * t * 2.; p.z += cos(t * 7. + aDado.y * 50.) * .16 * aDado.z * t * 2.; vD.z = 1. - t; }
      vec4 w = modelMatrix * vec4(p, 1.); if (aDado.x < .5 || aDado.x > 1.5) { vec3 f = cameraPosition - w.xyz; vec3 r = normalize(vec3(f.z, 0., -f.x)); vec3 u = aDado.x > 1.5 ? normalize(cross(normalize(f), r)) : vec3(0., 1., 0.); float es = length(modelMatrix[1].xyz); w.xyz += r * aCanto.x * length(modelMatrix[0].xyz) + u * aCanto.y * es; }
      vec4 v = viewMatrix * w; vNev = clamp(1. + v.z / 120., 0., 1.) * (aDado.x > 2.5 ? smoothstep(.5, 2.6, -v.z) : 1.); /* o halo some colado na câmera */ gl_Position = projectionMatrix * v; }`,
  fragmentShader: `varying vec2 vC; varying vec3 vD; varying float vNev; uniform float uT;
    float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
    float fbm(vec2 p) { return n(p) * .55 + n(p * 2.1 + 3.) * .29 + n(p * 4.3 + 9.) * .16; }
    void main() { vec3 c = vec3(0.);
      if (vD.x < .5) { float s = vD.y * 17., y = vC.y; vec2 q = vec2((vC.x - .5) * 2., y); float t = uT * 1.5;
        q.x += (fbm(vec2(q.x * 1.3 + s, y * 1.9 - t)) - .5) * (.25 + y * 1.5); float larg = .74 * pow(1. - y, .95) * smoothstep(-.12, .2, y) + .015;
        float bor = 1. - abs(q.x) / larg, rasgo = fbm(vec2(q.x * 3.2 + s, y * 3.1 - t * 1.7)); float f = smoothstep(0., .75, bor) * smoothstep(0., .5, rasgo + .62 - y * .95);
        f *= smoothstep(.98, .5, y); c = mix(vec3(.75, .09, .01), vec3(1., .36, .05), smoothstep(.1, .5, f)); c = mix(c, vec3(1., .74, .28), smoothstep(.45, .95, f * (1.25 - y * .75))); c *= f * f * .85 + f * .25; }
      else if (vD.x < 1.5) { vec2 q = vC * 2. - 1.; float r = length(q), b = fbm(q * 5. + vD.y * 9.), p = fbm(q * 3. - uT * .22); float f = smoothstep(1., .35, r + (b - .5) * .7); c = mix(vec3(.5, .04, 0.), vec3(1., .42, .07), smoothstep(.35, .75, b * p * 2.6)) * f * smoothstep(.28, .62, b + p * .35) * 2.; }
      else if (vD.x < 2.5) { float r = length(vC * 2. - 1.); c = vec3(1., .45, .1) * smoothstep(1., .1, r) * vD.z * 2.6; }
      else { float r = length(vC * 2. - 1.); c = vec3(1., .33, .07) * pow(max(0., 1. - r), 2.2) * (.17 + .02 * sin(uT * 13. + vD.y * 9.)); }
      gl_FragColor = vec4(c * vNev, 1.); 
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
// tam: altura das labaredas; o: { brasas: raio, fagulhas: n, linguas: n, halo }
function criaChama(tam, o = {}) {
  const p = [], uv = [], ca = [], da = [], ix = [], r = semente(o.sem || 5), q = (x, y, z, w, h, tipo, b, c, chao, y0 = 0) => { const i = p.length / 3; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { p.push(x + (chao ? (u - .5) * w : 0), y, z + (chao ? (.5 - v) * w : 0)); ca.push((u - .5) * w, y0 + v * h); uv.push(u, v); da.push(tipo, b, c); } ix.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  if (o.brasas) q(0, .1, 0, o.brasas * 2, 0, 1, r(), 1, true);
  const n = o.linguas || 4; for (let i = 0; i < n; i++) { const a = i / n * 6.28 + r(), d = i ? tam * .16 : 0, h = tam * (i ? .38 + r() * .38 : 1); q(Math.cos(a) * d, 0, Math.sin(a) * d, i ? h * .8 : h * .62, h, 0, r(), 1); }
  for (let i = 0; i < (o.fagulhas || 0); i++) q((r() - .5) * tam * .4, tam * .3, (r() - .5) * tam * .4, .006 + .014 * tam, .006 + .014 * tam, 2, r(), tam, false, 0);
  if (o.halo !== 0) q(0, tam * .45, 0, tam * 3.4, tam * 3.4, 3, r(), 1, false, -tam * 1.7);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('aCanto', new T.Float32BufferAttribute(ca, 2)); g.setAttribute('aDado', new T.Float32BufferAttribute(da, 3)); g.setIndex(ix); g.boundingSphere = new T.Sphere(v3(0, tam * .6, 0), tam * 2.6);
  const m = new T.Mesh(g, MAT_FOGO); m.onBeforeRender = relogio; m.renderOrder = 3; return m;
}

/* ---------- estandarte: tecido pintado com a letra A bordada ---------- */
function matEstandarte() { if (matEstandarte.m) return matEstandarte.m; const w = 512, h = 1600, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), r = semente(31);
  g.fillStyle = '#6e1518'; g.fillRect(0, 0, w, h); let q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(20,4,4,.35)'); q.addColorStop(.25, 'rgba(160,40,36,.18)'); q.addColorStop(.75, 'rgba(60,10,10,.1)'); q.addColorStop(1, 'rgba(24,10,6,.6)'); g.fillStyle = q; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, R = 20 + r() * 90, k = g.createRadialGradient(x, y, 0, x, y, R); k.addColorStop(0, r() < .55 ? 'rgba(30,8,6,.12)' : 'rgba(200,110,90,.06)'); k.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = k; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
  const ouro = g.createLinearGradient(0, 0, w, h); ['#a9793050', '#d6a955', '#94672a', '#cfa04e', '#8d6228'].forEach((k, i) => ouro.addColorStop(i / 4, k.slice(0, 7))); g.strokeStyle = g.fillStyle = ouro;
  g.lineWidth = 20; g.strokeRect(34, -40, w - 68, h - 40); g.lineWidth = 5; g.strokeRect(60, -40, w - 120, h - 66); // barra dourada
  g.save(); g.translate(w / 2, h * .42); g.shadowColor = 'rgba(20,0,0,.75)'; g.shadowBlur = 12; g.shadowOffsetY = 6; const pol = (...p) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
  pol([-22, -235], [18, -235], [152, 210], [88, 210]); pol([-14, -205], [6, -165], [-108, 210], [-138, 210]); pol([-74, 62], [84, 62], [92, 92], [-84, 92]); pol([-172, 206], [-74, 206], [-68, 228], [-180, 228]); pol([58, 206], [182, 206], [192, 228], [50, 228]); pol([-46, -240], [30, -240], [18, -222], [-34, -222]); // letra A com serifas
  for (const s of [-1, 1]) { g.save(); g.translate(0, s * 440); g.rotate(Math.PI / 4); g.fillRect(-20, -20, 40, 40); g.restore(); g.fillRect(-150, s * 440 - 3, 105, 6); g.fillRect(45, s * 440 - 3, 105, 6); } g.restore();
  g.globalAlpha = .1; for (let y = 0; y < h; y += 3) { g.fillStyle = y % 6 ? '#000' : '#fff'; g.fillRect(0, y, w, 1); } g.globalAlpha = 1; // trama
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 46; i++) { const x = r() * w, L = 10 + r() * r() * 70; g.beginPath(); g.moveTo(x - 5 - r() * 9, h); g.lineTo(x, h - L); g.lineTo(x + 5 + r() * 9, h); g.fill(); } // barra desfiada
  // rasgos e buracos: décadas de vento
  for (const [x, y, L, a] of [[.16, 1, .30, .10], [.62, 1, .42, -.05], [.88, 1, .24, .06], [.38, 1, .16, 0]]) { g.beginPath(); g.moveTo((x - .05) * w, h); let k = 0; for (; k <= 7; k++) g.lineTo((x + a * k / 7 - .045 * (1 - k / 7) + (r() - .5) * .02) * w, h * (1 - L * k / 7)); for (; k >= 0; k--) g.lineTo((x + a * k / 7 + .06 * (1 - k / 8) + (r() - .5) * .02) * w, h * (1 - L * k / 8)); g.fill(); }
  g.fillRect(w * .66, h * .90, w * .4, h * .1); for (let i = 0; i < 9; i++) { const x = r() * w, y = h * (.12 + r() * .8), R = 5 + r() * 16; g.beginPath(); for (let k = 0; k < 9; k++) { const q = k / 9 * 6.283, e = R * (.55 + r() * .8); g.lineTo(x + Math.cos(q) * e, y + Math.sin(q) * e * 1.7); } g.fill(); }
  // desbotado pelo sol e pela chuva, com bolor escorrido
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(112,104,92,.46)'; g.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * h, L = 90 + r() * 420, e = 4 + r() * 26, k = g.createLinearGradient(0, y, 0, y + L), a = r() < .6 ? '22,20,14' : '150,140,120'; k.addColorStop(0, `rgba(${a},.26)`); k.addColorStop(1, `rgba(${a},0)`); g.fillStyle = k; g.fillRect(x, y, e, L); } g.globalCompositeOperation = 'source-over';
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const nm = COB.pano.normalMap.clone(); nm.repeat.set(5, 15); nm.needsUpdate = true;
  const m = matEstandarte.m = new T.MeshStandardMaterial({ map: t, normalMap: nm, normalScale: new T.Vector2(.9, .9), roughness: .88, side: T.DoubleSide, alphaTest: .5 });
  m.onBeforeCompile = s => { s.uniforms.uT = OBRA_TEMPO; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat lv = (1. - uv.y) * (1. - uv.y); transformed.z += (sin(uT * 1.6 + uv.y * 7. + uv.x * 2.) * .5 + .5) * .09 * lv; transformed.x += sin(uT * .9 + uv.y * 3.) * .03 * lv;'); }; return m; }
function estandarte(cena, x, y, z, larg, alt) { // y é o topo
  const o = new Obra(8); o.grade('pano', 16, 44, (a, b) => { const v = 1 - b, s = Math.sin(a * 13 + b * 2.2) * (.03 + .035 * v) + Math.sin(a * 5.2 - b * 5) * .035 * v + Math.sin(b * 9) * .02; return [(a - .5) * larg * (1 - .05 * v * v), -v * alt, s + .05 + .05 * v, a, b]; });
  const g = o.monta().children[0]; g.material = matEstandarte(); g.position.set(x, y, z); g.onBeforeRender = relogio; cena.add(g); return g; }

/* ---------- alvenaria: parede de blocos de verdade, cada um com relevo, chanfro, cor e textura próprios ---------- */
const CORES_PEDRA = ['#c9cccb', '#b4b9ba', '#a2a8aa', '#bdb8ab', '#d3d4cf', '#949b9e', '#b3aa9b', '#bcc1c1'];
const fiadas = (o, alt, a = .38, b = .52) => { const l = [0]; while (l.at(-1) < alt - a * .7) l.push(l.at(-1) + o.ale(a, b)); const k = alt / l.at(-1); return l.map(v => v * k); };
// q: x,y,z canto inferior esquerdo; ux,uz direção; larg; F alturas das fiadas; ini(fiada) recuos [esq,dir]; vaos [{x0,x1,y0,y1,arco}]; mus(altura)
function paredeBlocos(o, q) {
  const N = v3(-q.uz, 0, q.ux), b = o.buf('pedra'), esc = ESCALA.pedra, rel = q.relevo ?? .05, P = (a, y, p) => [q.x + q.ux * a + N.x * p, q.y + y, q.z + q.uz * a + N.z * p];
  const livre = (x0, x1, y0, y1) => { let L = [[x0, x1]]; for (const v of q.vaos || []) { if (y1 <= v.y0 + .02 || y0 >= v.y1 - .02) continue; let a = v.x0, c = v.x1; if (v.arco && y0 > v.arco) { const m = (v.x0 + v.x1) / 2, R = (v.x1 - v.x0) / 2, f = Math.sqrt(Math.max(0, 1 - ((y0 - v.arco) / (v.y1 - v.arco)) ** 2)); a = m - R * f; c = m + R * f; } L = L.flatMap(([s, e]) => c <= s || a >= e ? [[s, e]] : [[s, a], [c, e]].filter(k => k[1] - k[0] > .06)); } return L; };
  for (let f = 0; f < q.F.length - 1; f++) { const y0 = q.F[f], y1 = q.F[f + 1], [ra, rb] = q.ini ? q.ini(f) : [0, 0];
    for (const [a, c] of livre(ra, q.larg - rb, y0, y1)) {
      // argamassa ao fundo
      const nn = Math.max(1, Math.round((c - a) / 1.2)); for (let i = 0; i < nn; i++) { const s = lerp(a, c, i / nn), t = lerp(a, c, (i + 1) / nn), cc = [.44, .405, .34].map(q => q * o.ale(.85, 1.12)), ids = [[s, y0], [t, y0], [t, y1], [s, y1]].map(([k, y]) => { const p = P(k, y, -.026); return o.vert(b, ...p, N.x, 0, N.z, k * esc * 2, y * esc * 2, cc, (q.mus ? q.mus(y, k) : 0) + .12); }); o.quad(b, ...ids); }
      let x = a; while (x < c - .01) { let L = o.ale(q.bmin || .5, q.bmax || 1.12); if (c - x - L < .34) L = c - x; const e = o.ale(.008, .017), ch = o.ale(.018, .04), sai = o.r() < .12 ? rel * 1.5 : o.ale(-.012, rel), inc = o.ale(-.012, .012), rgb = o.tom((q.cores || CORES_PEDRA)[o.r() * 8 | 0], .13), ou = o.r() * 9, ov = o.r() * 9, fl = o.r() < .5 ? -1 : 1;
        const X0 = x + e, X1 = x + L - e, Y0 = y0 + e, Y1 = y1 - e, j = () => o.ale(-.012, .012), C = [[X0 + j(), Y0 + j()], [X1 + j(), Y0 + j()], [X1 + j(), Y1 + j()], [X0 + j(), Y1 + j()]], S = [[-1, -1], [1, -1], [1, 1], [-1, 1]], mu = y => q.mus ? q.mus(y, x) : 0;
        // face com 9 pontos: levemente abaulada, como pedra lavrada à mão
        const G = []; for (let v = 0; v < 3; v++) for (let u = 0; u < 3; u++) { const s = u / 2, t = v / 2, X = lerp(lerp(C[0][0], C[1][0], s), lerp(C[3][0], C[2][0], s), t), Y = lerp(lerp(C[0][1], C[1][1], s), lerp(C[3][1], C[2][1], s), t), k = S, dx = (s - .5) * 2, dy = (t - .5) * 2, X2 = X - dx * ch, Y2 = Y - dy * ch, bo = (u === 1 && v === 1 ? .014 : 0) + o.ale(-.006, .006), p = P(X2, Y2, sai + bo + inc * dy), t1 = dx * .16, ny = dy * .16; const nn = v3(N.x + q.ux * t1, ny, N.z + q.uz * t1).normalize(); G.push(o.vert(b, ...p, nn.x, nn.y, nn.z, X * esc * fl + ou, Y * esc + ov, rgb, mu(Y))); }
        for (let v = 0; v < 2; v++) for (let u = 0; u < 2; u++) o.quad(b, G[v*3+u], G[v*3+u+1], G[v*3+u+4], G[v*3+u+3]);
        // bordas até a junta
        const AN = [[0, 2], [2, 8], [8, 6], [6, 0]], LD = [[0, -1], [1, 0], [0, 1], [-1, 0]]; for (let k = 0; k < 4; k++) { const c0 = C[k], c1 = C[(k + 1) % 4], [lx, ly] = LD[k], n = v3(N.x * .45 + q.ux * lx, ly, N.z * .45 + q.uz * lx).normalize(), ids = [c0, c1].map(cc => { const p = P(cc[0], cc[1], -.034); return o.vert(b, ...p, n.x, n.y, n.z, (cc[0] + lx * .055) * esc * fl + ou, (cc[1] + ly * .055) * esc + ov, [rgb[0] * .74, rgb[1] * .71, rgb[2] * .65], mu(cc[1]) + .1); }); o.quad(b, ids[0], ids[1], G[AN[k][1]], G[AN[k][0]]); }
        x += L; } } }
}
// moldura escura de um vão recuado: laterais, topo e fundo
function vaoFundo(o, x, y, f, larg, alt, prof, cor = [.012, .012, .014], aceso = 0) { const b = o.buf('pedra'), w = larg / 2, q = (l, n, c, g = 0) => o.quad(b, ...l.map(p => o.vert(b, ...p, ...n, p[0] * .5 + p[2] * .5, p[1] * .5, g ? c.map(k => k * lerp(1.0, .10, Math.pow((p[1] - y) / alt, .7))) : c, g))), e = [.34, .33, .3], z = f - prof;
  q([[x - w, y, z], [x + w, y, z], [x + w, y + alt, z], [x - w, y + alt, z]], [0, 0, 1], cor, aceso ? 2 : 0); q([[x - w, y, f], [x - w, y, z], [x - w, y + alt, z], [x - w, y + alt, f]], [1, 0, 0], e); q([[x + w, y, z], [x + w, y, f], [x + w, y + alt, f], [x + w, y + alt, z]], [-1, 0, 0], e); q([[x - w, y + alt, z], [x + w, y + alt, z], [x + w, y + alt, f], [x - w, y + alt, f]], [0, -1, 0], e); q([[x - w, y, f], [x + w, y, f], [x + w, y, z], [x - w, y, z]], [0, 1, 0], e); }
const bp = (o, x, y, z, w, h, d, k = {}) => o.bloco('pedra', mz(x, y, z, k.ry ?? o.ale(-.03, .03), k.rx || 0, k.rz ?? o.ale(-.012, .012)), w, h, d, { ch: .035, jit: .045, cor: CORES_PEDRA[o.r() * 8 | 0], v: .14, ...k });
const musgoBase = (y0, alto = 1.6, f = 1) => P => f * lim(1 - (P.y - y0) / alto, 0, 1) * .85;
// cabeça de prego: pirâmide baixa de 6 lados, voltada para +z (ou para cima)
function rebite(o, x, y, z, r = .025, cima = false, cor = '#5b5550') { const b = o.buf('metal'), c = o.tom(cor, .1), t = o.vert(b, x, y + (cima ? r * .7 : 0), z + (cima ? 0 : r * .7), 0, cima ? 1 : 0, cima ? 0 : 1, 0, 0, c); for (let i = 0; i <= 6; i++) { const a = i / 6 * 6.2832, k = Math.cos(a), s = Math.sin(a); cima ? o.vert(b, x + k * r, y, z - s * r, k * .8, .6, -s * .8, k * .02, s * .02, c) : o.vert(b, x + k * r, y + s * r, z, k * .8, s * .8, .6, k * .02, s * .02, c); if (i) b.i.push(t, t + i, t + i + 1); } }

/* ---------- torre quadrada com ameias. d: porta, seteiras, estandarte ---------- */
function torreRealista(o, x, z, w, h, d = {}) {
  const y = altura(x, z), F = fiadas(o, h + .3), y0 = y - .3, H = w / 2, f = z + H, k = CORES_PEDRA, seteiras = d.seteiras || [], porta = d.porta;
  const mus = (alt, a) => lim(.95 - alt / (2.1 + 1.4 * ruido(a * .6 + x, 3)), 0, 1) * .9 + (alt > h - .9 ? .26 : 0) + suave(.62, .85, ruido(a * .8 + z, alt * .3)) * .22;
  const cx = (l, i) => (i + l) % 2 ? 1.02 : .64, cz = (l, i) => (i + l) % 2 ? .64 : 1.02, lados = [[x - H, f, 1, 0], [x + H, f, 0, -1], [x + H, z - H, -1, 0], [x - H, z - H, 0, 1]];
  lados.forEach(([px, pz, ux, uz], l) => { const vaos = []; if (!l) { if (porta) vaos.push({ x0: H - .95, x1: H + .95, y0: 0, y1: 3.8, arco: 2.9 }); } for (const s of seteiras) if (s.lado === undefined ? l === 0 : s.lado === l) vaos.push({ x0: H + s.x - .19, x1: H + s.x + .19, y0: s.y - .55, y1: s.y + 1.15 });
    paredeBlocos(o, { x: px, y: y0, z: pz, ux, uz, larg: w, F, ini: i => l % 2 ? [cz(l === 1 ? 1 : 1, i) - .07, cz(0, i) - .07] : [cx(0, i) - .07, cx(1, i) - .07], vaos, mus, relevo: d.relevo }); });
  // cunhais: pedras grandes amarradas nos cantos
  for (let i = 0; i < F.length - 1; i++) for (const [sx, sz, l] of [[-1, 1, 0], [1, 1, 1], [1, -1, 0], [-1, -1, 1]]) { const p = (i + l) % 2, a = p ? 1.02 : .64, b = p ? .64 : 1.02, alt = F[i + 1] - F[i]; bp(o, x + sx * (H - a / 2 + .055), y0 + F[i] + alt / 2, z + sz * (H - b / 2 + .055), a, alt - .022, b, { ry: o.ale(-.012, .012), rz: 0, cor: k[o.r() * 5 | 0], mus: P => mus(P.y - y0, P.x + P.z) }); }
  // embasamento saliente
  for (const [px, pz, ux, uz] of lados) { let a = -.1; while (a < w + .1) { let L = o.ale(.8, 1.5); if (w + .1 - a - L < .5) L = w + .1 - a; const m = a + L / 2, meio = Math.abs(m - H); if (!(porta && uz === 0 && ux === 1 && meio - L / 2 < .98)) bp(o, px + ux * m - uz * .02, y + .05, pz + uz * m + ux * .02, uz ? .46 : L - .02, .62, uz ? L - .02 : .46, { ry: 0, rz: 0, jit: .06, ch: .06, mus: .8 }); a += L; } }
  // cornija sobre mísulas e parapeito
  for (const [px, pz, ux, uz] of lados) { const nx = -uz, nz = ux; for (let i = 0, n = Math.round(w / .8); i <= n; i++) { const a = .3 + (w - .6) * i / n; bp(o, px + ux * a + nx * .08, y + h - .62, pz + uz * a + nz * .08, uz ? .34 : .26, .34, uz ? .26 : .34, { ry: 0, topo: 1.12, ch: .05 }); }
    let a = -.18; while (a < w + .18) { let L = o.ale(.9, 1.5); if (w + .18 - a - L < .5) L = w + .18 - a; bp(o, px + ux * (a + L / 2) - nx * .1, y + h - .32, pz + uz * (a + L / 2) - nz * .1, uz ? .62 : L - .015, .26, uz ? L - .015 : .62, { ry: 0, rz: 0, mus: .32 }); a += L; } }
  o.bloco('pedra', mz(x, y + h - .28, z), w - .8, .2, w - .8, { cor: '#8f8b82', mus: .4 });
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) for (const v of [0, 1]) { const q = (i - 1.5) * w / 3.5, px = v ? x + s * (H - .24) : x + q, pz = v ? z + q : z + s * (H - .24); if (v && (i === 0 || i === 3)) continue; const hh = .5 + hash(i, s + 5) * .28, L = w / 6.2, a = v ? .56 : L, b = v ? L : .56, B = y + h - .18; bp(o, px, B + .2, pz, a, .4, b, { mus: .2 }); bp(o, px, B + .4 + hh / 2, pz, a * .97, hh, b * .97, { mus: .15 }); if (hash(i + v * 7, s + x | 0) > .16) bp(o, px, B + .45 + hh, pz, a + .1, .13, b + .1, { mus: .45, ch: .04 }); }
  // seteiras com fundo escuro, ombreiras, verga e peitoril
  for (const s of seteiras) { if (s.lado) continue; const X = x + s.x, Y = y0 + s.y - .55; vaoFundo(o, X, Y, f, .38, 1.7, .55, ...(s.vela ? [[.62, .24, .06], 1] : [])); if (s.vela) for (const h of [.55, 1.15]) o.barra('metal', [[X - .19, Y + h, f - .5], [X + .19, Y + h, f - .5]], .03, .03, { cor: '#2b2826', semTampa: true }); for (const q of [-1, 1]) for (let i = 0; i < 3; i++) bp(o, X + q * (.19 + (i % 2 ? .2 : .14)), Y + .28 + i * .57, f - .12, i % 2 ? .4 : .28, .55, .36, { ry: 0, cor: k[o.r() * 5 | 0], ch: .025, jit: .025 }); bp(o, X, Y + 1.86, f - .1, 1.1, .32, .4, { ry: 0 }); bp(o, X, Y - .09, f - .04, .98, .17, .4, { ry: 0, rx: .12, mus: .5 }); }
  if (porta) portaArco(o, x, y, f);
  // manchas de entulho na base
  for (let i = 0; i < 16; i++) { const l = lados[i % 4], a = o.ale(-.3, w + .3); if (porta && i % 4 === 0 && Math.abs(a - H) < 1.6) continue; const px = l[0] + l[2] * a - l[3] * o.ale(.2, .6), pz = l[1] + l[3] * a + l[2] * o.ale(.2, .6); o.modelo('pedrinha' + (i % 7), mz(px, altura(px, pz) + .03, pz, i * 1.7, 0, 0, o.ale(.1, .3)), '#cfc8b4'); }
}

// porta de tábuas em arco: 1,9 m de vão, aduelas de pedra, cintas e pregos de ferro
function portaArco(o, x, y, f) {
  const R = .95, Ya = 2.6, Ry = .9, z = f - .4, topo = a => Ya + Ry * Math.sqrt(Math.max(0, 1 - (a / R) ** 2));
  vaoFundo(o, x, y - .3, f, 2 * R, 4.0, .6);
  const b = o.buf('pedra'); // intradorso do arco
  let ant; for (let i = 0; i <= 14; i++) { const a = Math.PI * i / 14, c = Math.cos(a), s = Math.sin(a), l = [f + .02, z - .1].map(zz => o.vert(b, x + c * R, y + Ya + s * Ry, zz, -c, -s, 0, a * .6, zz * .5, [.36, .34, .31])); if (ant) o.quad(b, ant[1], l[1], l[0], ant[0]); ant = l; }
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) bp(o, x + s * (R + (i % 2 ? .2 : .3)), y + .27 + i * .53, f - .14, i % 2 ? .4 : .6, .51, .5, { ry: 0, rz: 0, ch: .04, jit: .025, cor: CORES_PEDRA[i % 5], mus: .75 - i * .22 });
  for (let i = 0; i < 11; i++) { const a = Math.PI * (i + .5) / 11, k = i === 5, L = k ? .62 : .5; bp(o, x + Math.cos(a) * (R + L / 2 - .01), y + Ya + Math.sin(a) * (Ry + L / 2 - .01), f - .13 + (k ? .06 : 0), L, .385, .52, { ry: 0, rz: a, ch: .032, jit: .02, cor: CORES_PEDRA[(i * 3) % 6] }); }
  bp(o, x, y + .03, f + .1, 2.5, .2, .8, { ry: 0, rz: 0, ch: .05, cor: '#b9b3a6', mus: .3 }); // soleira gasta
  for (let i = 0; i < 7; i++) { const a = (i - 3) * .272, e = Math.min(topo(Math.abs(a) - .13 < 0 ? 0 : Math.abs(a) - .1), topo(Math.min(R, Math.abs(a) + .13)) + .16); o.barra('madeira', [[x + a, y + .1, z], [x + a, y + e, z]], .262, .09, { up: [0, 0, 1], cor: ['#b08a68', '#9c7857', '#bd9672'][i % 3], v: .16, ch: .014, segs: 3, tort: .006, mus: P => lim(.5 - (P.y - y) * .9, 0, .5) }); }
  for (const h of [.55, 1.65, 2.72]) { const w = h > 2.6 ? .86 : .9; o.barra('metal', [[x - w, y + h, z + .062], [x + w * .82, y + h, z + .062]], .022, .11, { up: [0, 1, 0], cor: '#635649', ch: .006 }); o.bloco('metal', mz(x + w * .84, y + h, z + .062, 0, 0, .785), .13, .13, .024, { cor: '#635649', ch: .008 }); o.tubo('metal', [[x - w + .02, y + h - .1, z + .1], [x - w + .02, y + h + .1, z + .1]], .035, 8, { cor: '#3a3735', topo: 1 }); for (let i = 0; i < 6; i++) rebite(o, x - .72 + i * .27, y + h, z + .08, .02); }
  for (let i = 0; i < 7; i++) for (const h of [.25, 1.1, 2.2]) rebite(o, x + (i - 3) * .272, y + h, z + .05, .013);
  o.bloco('metal', mz(x + .62, y + 1.28, z + .06), .16, .34, .02, { cor: '#635649', ch: .008 }); const an = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * 6.283; an.push([x + .62 + Math.sin(a) * .085, y + 1.24 + Math.cos(a) * .085, z + .1]); } o.tubo('metal', an, .013, 6, { cor: '#6a625a' }); rebite(o, x + .62, y + 1.325, z + .09, .028);
}

/* ---------- muro de pedra irregular (textura fotográfica) com topo solto e pontas amarradas ---------- */
// pts: [distância, altura] ao longo do muro; vai de (x0,z0) a (x1,z1)
function muroPedra(o, x0, z0, x1, z1, esp, pts, k = {}) {
  const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, nx = -uz, nz = ux, n = Math.max(2, Math.round(L / .42)), alt = d => { let i = 1; while (i < pts.length - 1 && d > pts[i][0]) i++; const [a, b] = [pts[i-1], pts[i]]; return lerp(a[1], b[1], lim((d - a[0]) / (b[0] - a[0] || 1), 0, 1)); }, e = ESCALA.muro, of = o.r() * 5, base = k.base ?? -.5, cor = k.cor || '#d2ccc0', c0 = o.tom(cor, .04), rug = k.rug ?? .05;
  const col = []; for (let i = 0; i <= n; i++) { const d = L * i / n, x = x0 + ux * d, z = z0 + uz * d, y = k.y ?? altura(x, z); col.push({ d, x, z, y, h: alt(d) + (k.ruina ? o.ale(-.12, .06) : 0) }); }
  const mus = (h, H, d) => lim(.85 - h / (1.2 + ruido(d, 7) * 1.1), 0, 1) * (k.musgo ?? .9) + (k.ruina && h > H - .3 ? .4 : 0) + suave(.6, .9, ruido(d * .7 + of, h * .8)) * .2;
  for (const s of [1, -1]) o.grade('muro', n, 8, (a, b) => { const i = Math.round(a * n), c = col[s > 0 ? i : n - i], hh = lerp(base, c.h, b), r = (ruido(c.d * 1.9 + s * 9 + of, hh * 1.9) - .5) * 2 * rug * (b === 0 ? 0 : 1), p = s * (esp / 2 + r + (k.talude || 0) * (1 - b)); return [c.x + nx * p, c.y + hh, c.z + nz * p, s * c.d * e + of, hh * e + of, mus(hh, c.h, c.d) * (k.dentro === s ? .12 : 1)]; }, { rgb: c0 });
  for (const [i, s] of [[0, -1], [n, 1]]) { const c = col[i]; o.grade('muro', 1, 6, (a, b) => { const p = (a - .5) * esp * s * -1, h = lerp(base, c.h, b); return [c.x + nx * p, c.y + h, c.z + nz * p, a * esp * e + of, h * e + of, mus(h, c.h, c.d)]; }, { rgb: c0 }); }
  o.grade('muro', n, 1, (a, b) => { const c = col[Math.round(a * n)], p = (.5 - b) * esp; return [c.x + nx * p, c.y + c.h, c.z + nz * p, c.d * e, p * e + of, .55]; }, { rgb: c0 });
  // pedras do topo: soltas nas ruínas, capeamento nos muros inteiros
  let d = 0; while (d < L - .1) { const w = k.ruina ? o.ale(.26, .62) : Math.min(o.ale(.55, .95), L - d), m = d + w / 2, i = lim(Math.round(m / L * n), 0, n), c = col[i], x = x0 + ux * m, z = z0 + uz * m, ry = Math.atan2(-uz, ux); if (!k.semTopo) { if (k.ruina) { for (const s of esp > .6 ? [-1, 1] : [0]) if (o.r() < .86) { const h = o.ale(.16, .34); bp(o, x + nx * s * esp * .24, c.y + c.h + h * .28, z + nz * s * esp * .24, w * .96, h, esp > .6 ? esp * .52 : esp * .98, { ry: ry + o.ale(-.16, .16), rz: o.ale(-.09, .09), jit: .11, ch: .05, mus: .55 }); } } else bp(o, x, c.y + c.h + .07, z, w - .015, .16, esp + .16, { ry, rz: 0, ch: .04, mus: .42 }); } d += w; }
  // pedras de amarração nas pontas
  for (const [i, s] of [[0, 1], [n, -1]]) if (!(k.semPonta && k.semPonta.includes(s))) { const c = col[i], ry = Math.atan2(-uz, ux); let h = -.2, j = 0; while (h < c.h - .22) { const a = o.ale(.28, .42), w = j++ % 2 ? .38 : .66; bp(o, c.x + ux * s * (w / 2 - .05), c.y + h + a / 2, c.z + uz * s * (w / 2 - .05), w, a - .015, esp + .1, { ry: ry + o.ale(-.02, .02), jit: .05, mus: lim(.8 - h * .6, .05, .8) }); h += a; } }
}
function entulho(o, x, z, n, raio, esc = .5) { for (let i = 0; i < n; i++) { const a = o.r() * 6.28, d = Math.sqrt(o.r()) * raio, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, s = o.ale(.25, 1) * esc * (o.r() < .2 ? 1.3 : .8); if (o.r() < .3) bp(o, X, altura(X, Z) + s * .16, Z, s * 1.1, s * .6, s * .7, { ry: o.r() * 6, rx: o.ale(-.4, .4), rz: o.ale(-.4, .4), jit: .1 * s, mus: .5 }); else o.modelo(i % 3 ? 'pedrinha' + (i % 7) : 'rocha' + (i % 7), mz(X, altura(X, Z) + s * .05, Z, o.r() * 6, o.ale(-.3, .3), 0, s * .6), '#d8d0bd'); } }

/* ---------- telhado de tabuinhas de madeira em camadas. cumeeira ao longo de z ---------- */
const CORES_TELHA = ['#a08c78', '#8f7c6a', '#ad9a86', '#7d6c5d', '#b4a593', '#96806a'];
function telhadoTabuas(o, x, y, z, w, d, h, k = {}) {
  const L = Math.hypot(w / 2, h) + .32, a = Math.atan2(h, w / 2), sx = Math.cos(a), sy = Math.sin(a), b = o.buf('madeira'), e = ESCALA.madeira, exp = .25, nf = Math.ceil(L / exp), esp = .16;
  for (const s of [-1, 1]) { // s: água esquerda/direita. t: distância a partir da cumeeira
    const P = (t, zz, alt) => [x + s * (t * sx + alt * sy), y + h - t * sy + alt * sx + .1, zz], N = [s * sy, sx, 0], E = [s * sx, -sy, 0];
    for (let f = nf - 1; f >= 0; f--) { let zz = z - d / 2 - o.ale(0, .1); const t1 = Math.min(L, (f + 1) * exp), t0 = Math.max(0, t1 - exp * 1.75);
      while (zz < z + d / 2) { const lw = o.ale(.13, .27), z1 = Math.min(zz + lw - .008, z + d / 2 + .03); if (z1 - zz > .05 && o.r() > .006 + .75 * suave(.64, .78, ruido(zz * .85 + s * 17 + x, t1 * .8 + 3))) { const tq = t1 + o.ale(-.035, .035), al = .045 + o.ale(0, .018), inc = o.ale(-.01, .01), rgb = o.tom(CORES_TELHA[o.r() * 6 | 0], .2), ou = o.r() * 9, ov = o.r() * 9, mu = lim((ruido(zz * .55 + s * 9, t1 * .5) - .36) * 1.7, 0, .85) + (t1 > L - 1 ? .24 : 0);
            const q = [[t0, zz, .012], [tq, zz, al + inc], [tq, z1, al - inc], [t0, z1, .012]], v = q.map(([t, zq, al], i) => o.vert(b, ...P(t, zq, al), ...N, zq * e + ou, t * e + ov, rgb, mu)); s > 0 ? o.quad(b, v[3], v[2], v[1], v[0]) : o.quad(b, ...v);
            const g = [.62, .59, .54].map((m, i) => rgb[i] * m), c = [[tq, zz, al + inc], [tq, zz, al - .032], [tq, z1, al - .032], [tq, z1, al - inc]].map(([t, zq, al]) => o.vert(b, ...P(t, zq, al), ...E, zq * e + ou, (t + al) * e + ov, g, mu)); s > 0 ? o.quad(b, c[3], c[2], c[1], c[0]) : o.quad(b, ...c); }
          zz += lw; } }
    // forro de tábuas e caibros aparentes
    const nt = Math.round(L / .34); for (let i = 0; i < nt; i++) { const t = (i + .5) * L / nt, p = P(t, z, -.02); o.barra('madeira', [[p[0], p[1], z - d / 2], [p[0], p[1], z + d / 2]], L / nt + .012, .035, { up: N, cor: '#77604c', v: .16, ch: .006 }); }
    const nc = Math.round(d / 1.25); for (let i = 0; i <= nc; i++) { const zc = z - d / 2 + .12 + (d - .24) * i / nc, A = P(.05, zc, -esp / 2 - .04), B = P(L + .12, zc, -esp / 2 - .04); o.barra('madeira', [A, B], .12, esp, { up: N, cor: '#6f5946', v: .12, segs: 2, tort: .012 }); }
    for (const q of [-1, 1]) { const zc = z + q * (d / 2 + .03); o.barra('madeira', [P(-.04, zc, -.03), P(L + .1, zc, -.03)], .06, .26, { up: N, cor: '#665241', v: .1 }); } } // tábuas de oitão
  for (const s of [-1, 1]) o.barra('madeira', [[x + s * .09, y + h + .16, z - d / 2 - .06], [x + s * .09, y + h + .16, z + d / 2 + .06]], .26, .035, { up: [s * sy, sx, 0], cor: '#6a5a4b', segs: 5, tort: .015, mus: .4 });
  // oitões: tábuas verticais com mata-junta
  for (const q of k.oitoes || [-1, 1]) { const zz = z + q * (d / 2 - (k.recuo ?? .4)), n = Math.round((w - .5) / .3); for (let i = 0; i < n; i++) { const X = -w / 2 + .25 + (i + .5) * (w - .5) / n, alt = h * (1 - Math.abs(X) / (w / 2)) - .16; if (alt > .12) { o.barra('madeira', [[x + X, y - .02, zz], [x + X, y + alt, zz]], (w - .5) / n - .01, .05, { up: [0, 0, 1], cor: ['#8a7159', '#7a634e', '#96806a'][o.r() * 3 | 0], v: .16, ch: .008 }); if (alt > .5 && i < n - 1) o.barra('madeira', [[x + X + (w - .5) / n / 2, y, zz + q * .035], [x + X + (w - .5) / n / 2, y + alt - .2, zz + q * .035]], .055, .03, { up: [0, 0, 1], cor: '#6c5745' }); } } }
}

function telhasCaidas(o, x, z, w, d, n) { const b = o.buf('madeira'), e = ESCALA.madeira; for (let i = 0; i < n; i++) { const X = x + o.ale(-.5, .5) * w, Z = z + o.ale(-.5, .5) * d, y = altura(X, Z), M = mz(X, y + .035, Z, o.r() * 6.28, o.ale(-.12, .12), o.ale(-.16, .16)), lw = o.ale(.07, .13), lc = o.ale(.16, .27), c = o.tom(CORES_TELHA[o.r() * 6 | 0], .2), u = o.r() * 9, mu = o.r() * .7, p = [[-lw, .02, -lc], [-lw, .02, lc], [lw, .02, lc], [lw, .02, -lc]].map(q => v3(...q).applyMatrix4(M)), N = v3(0, 1, 0).transformDirection(M);
    o.quad(b, ...p.map((q, k) => o.vert(b, q.x, q.y, q.z, N.x, N.y, N.z, u + (k > 1 ? lw : -lw) * e, u + (k % 3 ? lc : -lc) * e, c, mu))); } }
// tábua solta encostada na parede ou largada no chão
const tabuaSolta = (o, A, B, l = .2) => o.barra('madeira', [A, B], l, .035, { cor: CORES_TELHA[o.r() * 6 | 0], v: .2, segs: 2, tort: .015, mus: .45 });

/* ---------- madeira rústica ---------- */
const MADEIRAS = ['#8f7760', '#7f6851', '#9b846c', '#735e4a'];
function tora(o, A, B, r0, r1 = r0, k = {}) { const a = v3(...A), c = v3(...B), n = k.segs || 4, p = [], f1 = o.r() * 9; for (let i = 0; i <= n; i++) { const q = a.clone().lerp(c, i / n); if (i && i < n) q.add(v3(o.ale(-1, 1), o.ale(-1, 1), o.ale(-1, 1)).multiplyScalar((k.tort ?? .12) * r0)); p.push(q); } o.tubo(k.mat || 'madeira', p, [r0, r1], k.lados || 9, { cor: k.cor || MADEIRAS[o.r() * 4 | 0], v: .12, topo: 'anel', corTopo: '#b9a98f', bossa: (f, an) => 1 + .05 * Math.sin(an * 2 + f1 + f * 2) + .035 * Math.sin(an * 5 + f1), mus: k.mus, ...k.o }); }
function cercaRustica(o, x, z, n, dx, dz) { // mesmos colisores do projeto; mourões rachados e varas tortas
  for (let i = 0; i <= n; i++) { const X = x + dx * i, Z = z + dz * i, y = altura(X, Z); caixaCol(X, y + .6, Z, .3, 1.3, .3); const inc = [o.ale(-.05, .05), o.ale(-.05, .05)], r = o.ale(.095, .125); tora(o, [X, y - .3, Z], [X + inc[0], y + o.ale(1.18, 1.36), Z + inc[1]], r * 1.08, r * .9, { lados: 8, segs: 4, tort: .16, mus: P => lim(.9 - (P.y - y) * 1.5, 0, .9) });
    if (i < n) { const X2 = X + dx, Z2 = Z + dz, y2 = altura(X2, Z2), L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L; for (const h of [.42, .72, 1.02]) { const la = (i % 2 ? .07 : -.07), e = .22, A = [X - ux * e - uz * la, y + h + o.ale(-.05, .05), Z - uz * e + ux * la], B = [X2 + ux * e - uz * la, y2 + h + o.ale(-.05, .05), Z2 + uz * e + ux * la]; if (hash(X * 3 | 0, Z * 5 + h * 100 | 0) < .16) B[1] = y2 + .07; /* vara solta, caída de um lado */ o.r() < .5 ? tora(o, A, B, o.ale(.045, .06), o.ale(.035, .05), { lados: 7, segs: 5, tort: .55, mus: .12 }) : o.barra('madeira', [A, B], .06, o.ale(.1, .14), { cor: MADEIRAS[o.r() * 4 | 0], v: .14, segs: 5, tort: .035, mus: .12, afina: .85 }); }
      caixaCol((X + X2) / 2, (y + y2) / 2 + .6, (Z + Z2) / 2, Math.abs(dx) || .2, 1.2, Math.abs(dz) || .2); } } }
function corda(o, A, B, barriga, r = .025) { const p = [], n = 12; for (let i = 0; i <= n; i++) { const t = i / n; p.push([lerp(A[0], B[0], t), lerp(A[1], B[1], t) - barriga * 4 * t * (1 - t), lerp(A[2], B[2], t)]); } o.tubo('pano', p, r, 6, { cor: '#b79a6c', esc: 5 }); }
function laçada(o, x, y, z, r, voltas = 4, e = .022) { const p = []; for (let i = 0; i <= voltas * 8; i++) { const a = i / 8 * 6.283; p.push([x + Math.cos(a) * r, y + i / 8 * e * 1.8, z + Math.sin(a) * r]); } o.tubo('pano', p, e, 4, { cor: '#b79a6c', esc: 5 }); }
function roda(o, M, R) { const t = p => v3(...p).applyMatrix4(M), aro = []; for (let i = 0; i <= 22; i++) { const a = i / 22 * 6.2832; aro.push(t([Math.cos(a) * R, Math.sin(a) * R, 0])); } const up = v3(0, 0, 1).transformDirection(M).toArray();
  o.barra('madeira', aro.map(p => p.clone()), .085, .075, { up, cor: '#7c654f', semTampa: true, ch: .012 }); const f = []; for (let i = 0; i <= 22; i++) { const a = i / 22 * 6.2832; f.push(t([Math.cos(a) * (R + .046), Math.sin(a) * (R + .046), 0])); } o.barra('metal', f, .014, .08, { up, cor: '#55504b', semTampa: true });
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832; o.barra('madeira', [t([Math.cos(a) * .06, Math.sin(a) * .06, 0]), t([Math.cos(a) * (R - .03), Math.sin(a) * (R - .03), 0])], .05, .04, { up, cor: '#866d55', afina: .8 }); }
  o.tubo('madeira', [t([0, 0, -.13]), t([0, 0, -.06]), t([0, 0, .06]), t([0, 0, .13])], f => .07 + .045 * Math.sin(f * 3.14), 10, { cor: '#75604b', topo: 1 }); for (const s of [-.11, .11]) { const c = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * 6.2832; c.push(t([Math.cos(a) * .082, Math.sin(a) * .082, s])); } o.barra('metal', c, .012, .03, { up, cor: '#4b4743', semTampa: true }); } }

// hera: caules que sobem pela parede e ramos menores em volta deles, com vãos, pontas soltas e folhas de idades diferentes
function heraParede(o, x, y, z, nx, nz, larg, alt, n) { const ry = Math.atan2(nx, nz), ux = Math.cos(ry), uz = -Math.sin(ry), nc = Math.max(2, Math.round(larg * 1.5)), cau = [], idade = o.ale(0, 1);
  for (let c = 0; c < nc; c++) { const a0 = ((c + .5) / nc - .5) * larg + o.ale(-.15, .15), f = o.r() * 9, L = alt * (c % 2 ? o.ale(.62, .88) : 1), topo = c % 2 ? o.ale(0, .3) * alt : 0; cau.push(t => { const h = topo + t * L; return [a0 * (1 - t * .35) + Math.sin(t * 5 + f) * .16 + Math.sin(t * 13 + f) * .05, Math.min(h, alt)]; });
    const p = []; for (let k = 0; k <= 7; k++) { const [a, h] = cau[c](k / 7); p.push([x + ux * a + nx * .05, y - h, z + uz * a + nz * .05]); } o.tubo('casca', p, f => lerp(.010, .026, f), 4, { cor: '#8d8272' }); }
  const q = Math.round(n * 1.7); for (let i = 0; i < q; i++) { const c = cau[i % nc], t = Math.pow((i + o.r()) / q, .9), [a0, h] = c(t), solto = o.r() < .22, a = a0 + o.ale(-1, 1) * (solto ? .46 : .24), s = o.ale(.48, .92) * (1.12 - t * .3) * (solto ? .75 : 1), p = o.ale(.05, .2), N = v3(nx + ux * o.ale(-.45, .45), o.ale(.1, .6), nz + uz * o.ale(-.45, .45)).normalize();
    const velha = o.r() < .07 ? 1 : lim(idade * .3 + o.ale(-.3, .3), 0, .5), k = o.ale(.34, .92) * (p < .1 ? .5 : 1), rgb = [lerp(.42, 1.05, velha) * k, lerp(.86, .78, velha) * k, lerp(.58, .40, velha) * k];
    const M = mz(x + ux * a + nx * p, y - h - s * .55 + o.ale(-.1, .1), z + uz * a + nz * p, ry + o.ale(-.5, .5), o.ale(-.28, .12), o.ale(-.75, .75)); o.cartao(2 + (o.r() * 2 | 0), M, s * (o.r() < .5 ? -1 : 1), s, N, rgb, .012); } }

// vela ou chama de lampião: gota que brilha sozinha
function vela() {} // apagadas: a região está abandonada. Para acender: use o material de brilho (mus: 2) num tubo curto

// volumes simples para a sombra: torre com porta recuada e telhado de duas águas
const volTorre = (x, z, w, h) => { const y = altura(x, z), H = w / 2 - .1, f = z + H, l = [[x, y + h / 2 - .2, z - .3, 2 * H, h, 2 * H - .6]]; for (const s of [-1, 1]) l.push([x + s * (H + .97) / 2, y + h / 2 - .2, f - .3, H - .97, h, .6]); l.push([x, (y + 3.3 + y + h - .2) / 2, f - .3, 2, h - 3.5, .6]);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const q = (i - 1.5) * w / 3.5, a = w / 6.4; l.push([x + q, y + h + .25, z + s * (w / 2 - .24), a, 1, .5]); if (i % 3) l.push([x + s * (w / 2 - .24), y + h + .25, z + q, .5, 1, a]); } return l; };
const volTelhado = (x, y, z, w, d, h) => { const a = Math.atan2(h, w / 2), L = Math.hypot(w / 2, h) + .3; return [-1, 1].map(s => [x + s * Math.cos(a) * L / 2, y + h - Math.sin(a) * L / 2, z, L, .1, d, -s * a]); };

// lugar onde uma das luzes de fogo pode acender (ver quadroLuz em luz.js)
const pontoDeLuz = (x, y, z, cor, forca, alcance, treme) => { const l = new T.Object3D(); l.position.set(x, y, z); l.userData = { cor, forca, alcance, treme }; return l; };

/* ---------- fogueira ---------- */
function fogueiraRealista(cena, o, x, z) {
  const y = altura(x, z); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.28 + o.ale(-.1, .1), R = o.ale(.66, .76); o.modelo('rocha' + (i % 7), mz(x + Math.cos(a) * R, y - .01, z + Math.sin(a) * R, o.r() * 6, 0, 0, [o.ale(.19, .25), o.ale(.22, .32), o.ale(.19, .25)]), '#a59c8c'); }
  const b = o.buf('pedra'), c = o.vert(b, x, y + .07, z, 0, 1, 0, 0, 0, [.03, .028, .026]); for (let i = 0; i <= 18; i++) { const a = i / 18 * 6.283; o.vert(b, x + Math.cos(a) * .66, y + .025, z + Math.sin(a) * .66, 0, 1, 0, Math.cos(a), Math.sin(a), [.1, .095, .09]); if (i) b.i.push(c, c + i + 1, c + i); } // cinzas
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + .3, r = o.ale(.045, .07); tora(o, [x + Math.cos(a) * .5, y + .06, z + Math.sin(a) * .5], [x - Math.cos(a) * .06, y + o.ale(.42, .52), z - Math.sin(a) * .06], r, r * .8, { mat: 'casca', cor: '#2b2521', lados: 7, segs: 3, tort: .5, o: { corTopo: '#2a2420' } }); }
  for (let i = 0; i < 3; i++) { const a = i * 2.1; tora(o, [x + Math.cos(a) * .42, y + .1, z + Math.sin(a) * .42], [x - Math.cos(a + .5) * .4, y + .12, z - Math.sin(a + .5) * .4], .06, .05, { mat: 'casca', cor: '#221c19', lados: 7, o: { corTopo: '#1d1815' } }); }
  const ch = criaChama(1.05, { brasas: .52, fagulhas: 12, linguas: 6, sem: x | 0 }); ch.position.set(x, y + .1, z); cena.add(ch); MUNDO.fogos.push([ch, pontoDeLuz(x, y + 1.2, z, '#ff8f3c', 16, 14)]);
}

/* ---------- carvalho antigo ---------- */
function carvalho(o, x, z) {
  const y = altura(x, z), pontas = [], G = (A, dir, comp, r0, r1, nv) => { const p = [A.clone()], d = dir.clone().normalize(), n = nv ? 5 : 7; for (let i = 1; i <= n; i++) { d.add(v3(o.ale(-.24, .24), o.ale(-.12, .2) - (nv ? .02 : 0), o.ale(-.24, .24))).normalize(); p.push(p.at(-1).clone().addScaledVector(d, comp / n)); }
      o.tubo('casca', p, f => lerp(r0, r1, Math.pow(f, .8)), nv > 1 ? 5 : nv ? 7 : 10, { cor: '#c9bfae', bossa: (f, a) => 1 + .06 * Math.sin(a * 3 + f * 5) + .04 * Math.sin(a * 5 - f * 9), mus: (P, N) => lim(N.y * .8, 0, 1) * (nv ? .5 : .75) });
      if (nv < 2) for (let i = nv ? 2 : 3; i <= n; i++) { const q = o.r() * 6.28, lado = v3(Math.cos(q), o.ale(.0, .55), Math.sin(q)).addScaledVector(d, .55); G(p[i], lado, comp * o.ale(.42, .58), lerp(r0, r1, i / n) * .62, .035, nv + 1); } if (nv) for (let i = 2; i <= n; i++) pontas.push([p[i], d.clone()]); };
  const cel = [], fl = v3(.5, .3, 2.1), tron = [[0, -.5, 0], [.02, .15, 0], [.06, .7, .02], [.12, 1.5, .06], [.1, 2.5, .1], [0, 3.5, .05], [-.05, 4.3, 0], [-.03, 4.8, -.02], [-.02, 5.2, -.04], [0, 5.6, 0]].map(([a, b, c]) => v3(x + a, y + b, z + c));
  o.tubo('casca', tron, f => (1.02 + .62 * Math.pow(1 - f, 5) - .2 * f) * (f > .8 ? 1 - Math.pow((f - .8) / .2, 2) * .72 : 1), 22, { cor: '#c4b9a6', bossa: (f, a) => { const k = Math.pow(1 - f, 3); return 1 + (.17 * k + .035) * Math.cos(a * 5 + 1 + f) + (.07 * k + .03) * Math.sin(a * 8 + 2) + .03 * Math.sin(a * 13 + f * 7); }, mus: (P, N) => lim(.95 - (P.y - y) * .32, 0, .8) * (.55 + .45 * lim(-N.x + -N.z * .8, -1, 1)) });
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + o.ale(-.2, .2), L = o.ale(1.7, 3), p = []; for (let k = 0; k <= 6; k++) { const t = k / 6, R = .85 + t * L, b = a + Math.sin(t * 3 + i) * .16, X = x + Math.cos(b) * R, Z = z + Math.sin(b) * R; p.push([X, altura(X, Z) + .62 * Math.pow(1 - t, 2.2) + .06 - t * .22, Z]); } o.tubo('casca', p, f => lerp(.36, .07, Math.pow(f, .7)), 9, { cor: '#b5aa97', bossa: (f, a) => 1 + .1 * Math.sin(a * 3 + i), mus: (P, N) => lim(N.y, 0, 1) * .8 }); }
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + o.ale(-.2, .2), alto = i % 2; G(v3(x, y + 3.7 + alto * .9, z), v3(Math.cos(a), .55 + alto * .5, Math.sin(a)), o.ale(4.8, 6), .56, .13, 0); } G(v3(x, y + 4.8, z), v3(.1, 1, .05), 4.8, .5, .12, 0);
  // copa: ramos presos às pontas dos galhos; a normal acompanha o volume da copa para a luz ficar macia
  const C = v3(x, y + 8.6, z), nor = P => v3((P.x - C.x) / 7, (P.y - C.y) / 4 + .25, (P.z - C.z) / 7).normalize(), esc = P => lim(.35 + Math.hypot((P.x - C.x) / 6.6, (P.y - C.y) / 3.6, (P.z - C.z) / 6.6) * .62, .4, 1.05);
  const poe = (P, d) => { const s = o.ale(1.25, 1.95), k = esc(P) * o.ale(.85, 1.12), am = o.r() < .16 ? 1.22 : 1, q = new T.Quaternion().setFromUnitVectors(v3(0, 1, 0), d.clone().add(v3(o.ale(-.7, .7), o.ale(-.3, .5), o.ale(-.7, .7))).normalize()).multiply(new T.Quaternion().setFromAxisAngle(v3(0, 1, 0), o.r() * 6.28)); o.cartao(o.r() * 2 | 0, new T.Matrix4().compose(P, q, v3(1, 1, 1)), s * (o.r() < .5 ? 1 : -1), s, nor, [k * .98 * am, k * 1.08, k * .55], .035); };
  for (const [p, d] of pontas) { poe(p, d); poe(p, d); if (o.r() < .5) poe(p, d); }
}

/* ============================== 4. LOCAIS ============================== */
// monta um conjunto. Na carga, de uma vez; quando o jogador caminha, em passos curtos repartidos pelos quadros (FILA_OBRA, tocada por ergueObras em regioes.js)
const FILA_OBRA = { l: [], aosPoucos: false, anda(ms) { const t = performance.now(); while (this.l.length) { if (this.l[0].next().done) this.l.shift(); if (performance.now() - t > ms) return; } } };
function obraLocal(...a) { const g = obraPassos(...a); if (FILA_OBRA.aosPoucos) FILA_OBRA.l.push(g); else for (const _ of g); }
// conjuntos vizinhos de uma região viram um só: a mesma pedra e a mesma madeira passam a custar uma chamada para todos eles
const OBRA_GRUPOS = [];
function juntaObra(g, x, z) { const a = g.levels[0].object; if (a.children.length && !a.children.some(m => !m.geometry.index)) for (const G of OBRA_GRUPOS) { const dx = x - G.x, dz = z - G.z, d = Math.hypot(dx, dz); if (d > 27 || G.n > 5) continue;
      for (const m of [...a.children]) { m.geometry.translate(dx, 0, dz); if (m.material === MAT_SOMBRA) { m.geometry.computeBoundingSphere(); G.a.add(m); continue; } /* as sombras ficam separadas: só entram as que estão perto */ const q = G.a.children.find(q => q.material === m.material && q.castShadow === m.castShadow); if (!q) { G.a.add(m); continue; } const n = T.BGU.mergeGeometries([q.geometry, m.geometry]); if (!n) { G.a.add(m); continue; } n.computeBoundingSphere(); q.geometry.dispose(); m.geometry.dispose(); q.geometry = n; }
      G.n++; G.g.levels[1].distance = Math.min(165, Math.max(G.g.levels[1].distance, g.levels[1].distance + d)); return true; }
  OBRA_GRUPOS.push({ x, z, a, g, n: 1 }); return false; }
function* obraPassos(cena, x, z, faz, miudos, volumes, op = {}) { const g = new T.LOD(), o = new Obra(x * 31 + z * 7 | 0); g.position.set(x, 0, z); faz(o); yield; yield* o.oclusaoPassos(); yield; if (op.regiao) for (const k of ['pedra', 'muro']) if (o.m[k]) o.m[k].g = o.m[k].g.map(v => v > 1.5 ? v : v * .74); /* musgo mais contido, igual nas quatro regiões */ const a = o.monta(x, z, !volumes); a.position.set(0, 0, 0);
    if (volumes && !volumes.length) ; /* chão: não faz sombra */ else if (volumes) { const p = volumes.map(([X, Y, Z, w, h, d, rz = 0]) => new T.BoxGeometry(w, h, d).rotateZ(rz).translate(X - x, Y, Z - z)), gs = T.BGU.mergeGeometries(p), m = new T.Mesh(gs, MAT_SOMBRA); gs.deleteAttribute('normal'); gs.deleteAttribute('uv'); m.castShadow = true; a.add(m); for (const q of a.children) if (q.material === CM.folhas) q.castShadow = true; } // a sombra vem de volumes simples
    else umaSombra(a, CM.folhas);
    { const b = new T.Box3(); for (const m of a.children) { m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox); } const alto = b.max.y - b.min.y, raio = Math.hypot(Math.max(-b.min.x, b.max.x), Math.max(-b.min.z, b.max.z)); g.addLevel(a, 0); g.addLevel(new T.Object3D(), op.longe ? op.longe(a.children.reduce((s, m) => s + (m.material === MAT_SOMBRA ? 0 : m.geometry.index.count / 3), 0)) : alto > 9 ? 165 : Math.min(165, 130 + raio)); } if (op.regiao) yield; if (!op.regiao || !juntaObra(g, x, z)) cena.add(g); // a névoa fecha a 128 m; só as torres se recortam no céu além disso
    if (miudos) { yield; const p = new Obra(x * 13 + z | 0), q = new T.LOD(); q.position.set(x, 0, z); miudos(p); yield; yield* p.oclusaoPassos(.6, .22); yield; const b = p.monta(x, z, false); b.position.set(0, 0, 0); q.addLevel(b, 0); q.addLevel(new T.Object3D(), 48); cena.add(q); } }
function construcoes(cena) {
  const colParede = (x, z, w, h, d, y = altura(x, z)) => caixaCol(x, y + h / 2, z, w, h, d), colViga = (x, y, z, w, h, d) => caixaCol(x, y, z, w, h, d);
  // cada local vira um grupo que some além da névoa; peças miúdas somem antes
  const local = (...a) => obraLocal(cena, ...a);

  /* ---------- Vila de Pedra ---------- */
  colParede(-7, -35, 8, 15, 8);
  local(-7, -35, o => { const x = -7, z = -35, w = 8, h = 15, y = altura(x, z), f = z + 4;
    torreRealista(o, x, z, w, h, { porta: true, seteiras: [-1, 1].flatMap(s => [.35, .66].map(k => ({ x: s * w * .32, y: h * k, vela: false }))) });
    heraParede(o, x - 3.3, y + 5.6, f, 0, 1, 1.7, 5.2, 26); heraParede(o, x - 3.4, y + h + .2, f + .15, 0, 1, 2.0, 4.2, 20); heraParede(o, x + 3.2, y + h + .4, f + .15, 0, 1, 1.7, 3, 14); heraParede(o, x + 4, y + 7, z + 2.6, 1, 0, 2.4, 6.6, 26); heraParede(o, x + 4, y + h + .2, z - 1, 1, 0, 3, 3.4, 16); heraParede(o, x + 3.5, y + 1.7, f, 0, 1, 1.1, 1.6, 7);
    // vara do estandarte
    const Y = y + h * .67 + 2.76; o.tubo('metal', [[x - 1.12, Y, f + .2], [x + 1.12, Y, f + .2]], .035, 8, { cor: '#4d4844', topo: 1 }); for (const s of [-1, 1]) { o.barra('metal', [[x + s * .98, Y, f - .02], [x + s * .98, Y, f + .22]], .05, .05, { cor: '#4d4844' }); o.bloco('metal', mz(x + s * 1.17, Y, f + .2, 0, 0, .785), .11, .11, .11, { ch: .03, cor: '#b98f45' }); } for (let i = 0; i < 7; i++) o.barra('pano', [[x - .75 + i * .25, Y - .1, f + .17], [x - .75 + i * .25, Y + .045, f + .2], [x - .75 + i * .25, Y - .1, f + .235]], .07, .012, { up: [1, 0, 0], cor: '#7a1c1e' });
  }, null, volTorre(-7, -35, 8, 15));
  estandarte(cena, -7, altura(-7, -35) + 15 * .67 + 2.72, -30.8, 1.7, 5.4);

  { const x = 10.5, z = -34.5, y = altura(x, z); colParede(x, z - 4, 11, 4.4, .6); for (const s of [-1, 1]) { colParede(x + s * 5.2, z, .6, 4, 8); colParede(x + s * 3.9, z + 4, 3, 4, .6); } colParede(x - 4.4, z - 2.2, 1.3, 8, 1.3);
    for (const s of [-1, 1]) colViga(x + s * 2.35, y + 1.8, z + 4.1, .32, 3.6, .32); colViga(x + 2.4, y + .5, z - 2.6, 2.6, 1, 1); caixaCol(x - 1.4, y + .5, z - 1.5, 1.1, 1, .6);
    local(x, z, o => { const reto = h => [[0, h], [99, h]], K = { y, semTopo: true, musgo: 1 };
      muroPedra(o, x - 5.5, z - 4, x + 5.5, z - 4, .6, reto(4.1), { ...K, dentro: 1 }); for (const s of [-1, 1]) { muroPedra(o, x + s * 5.2, z - 3.7, x + s * 5.2, z + 4.3, .6, reto(4), { ...K, semPonta: [1], dentro: s }); muroPedra(o, x + s * 3.9 - 1.5, z + 4, x + s * 3.9 + 1.5, z + 4, .6, reto(3.98), { ...K, dentro: -1 }); }
      telhadoTabuas(o, x, y + 4, z, 12.6, 10, 3.7, { recuo: 1 }); telhasCaidas(o, x - 6.9, z, 1.3, 9, 22); telhasCaidas(o, x + 6.9, z, 1.3, 9, 22);
      tabuaSolta(o, [x + 6.25, altura(x + 6.25, z + 1.6) - .04, z + 1.6], [x + 5.56, y + 2.3, z + 1.3]); tabuaSolta(o, [x + 6.15, altura(x + 6.15, z - .2) - .04, z - .2], [x + 5.56, y + 1.6, z - .7], .16); tabuaSolta(o, [x + 6.2, altura(x + 6.2, z + 2.6) + .03, z + 2.6], [x + 7.1, altura(x + 7.1, z + 4.3) + .03, z + 4.3]);
      // frechais, portal de carvalho e tesoura
      for (const s of [-1, 1]) o.barra('madeira', [[x + s * 5.2, y + 4.08, z - 4.9], [x + s * 5.2, y + 4.08, z + 4.9]], .3, .24, { cor: '#6b5644', segs: 4, tort: .02 }); o.barra('madeira', [[x - 5.7, y + 3.98, z + 4.12], [x + 5.7, y + 3.98, z + 4.12]], .36, .34, { cor: '#6f5a47', segs: 6, tort: .02, ch: .05 });
      for (const s of [-1, 1]) { o.barra('madeira', [[x + s * 2.35, y - .1, z + 4.1], [x + s * 2.35, y + 3.82, z + 4.1]], .32, .32, { cor: '#77614c', segs: 4, tort: .02, ch: .045, mus: P => lim(.7 - (P.y - y) * 1.2, 0, .7) }); bp(o, x + s * 2.35, y + .06, z + 4.1, .52, .24, .52, { ry: 0, mus: .6 }); o.barra('madeira', [[x + s * 2.25, y + 2.7, z + 4.1], [x + s * 1.9, y + 3.2, z + 4.1], [x + s * 1.3, y + 3.84, z + 4.1]], .16, .2, { cor: '#6d5846', ch: .03 }); for (const h of [2.75, 3.6]) rebite(o, x + s * 2.35, y + h, z + 4.27, .03); }
      for (const zz of [z - 1.4, z + 1.6]) { o.barra('madeira', [[x - 5.1, y + 4.1, zz], [x + 5.1, y + 4.1, zz]], .22, .26, { cor: '#665241', segs: 4, tort: .02 }); o.barra('madeira', [[x, y + 4.2, zz], [x, y + 7.3, zz]], .2, .2, { cor: '#665241' }); for (const s of [-1, 1]) o.barra('madeira', [[x, y + 4.8, zz], [x + s * 2.4, y + 6.05, zz]], .14, .16, { cor: '#665241' }); }
      // chaminé e boca da forja
      { const X = x - 4.4, Z = z - 2.2, F = fiadas(o, 8.4, .3, .42), a = .65, ini = i => i % 2 ? [.34, .2] : [.2, .34]; [[X - a, Z + a, 1, 0], [X + a, Z + a, 0, -1], [X + a, Z - a, -1, 0], [X - a, Z - a, 0, 1]].forEach(([px, pz, ux, uz], l) => paredeBlocos(o, { x: px, y: y - .3, z: pz, ux, uz, larg: 1.3, F, ini: () => [0, 0], bmin: .32, bmax: .66, relevo: .04, vaos: l === 1 ? [{ x0: .2, x1: 1.1, y0: 1, y1: 2 }] : [], mus: h => h > 7 ? .35 : 0, cores: ['#a39c92', '#8f867b', '#b0a596', '#857d74', '#9a8d7c', '#aaa49b', '#8b8176', '#a59a88'] }));
        for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) for (let i = 0; i < F.length - 1; i++) if (i % 2) bp(o, X + dx * .56, y - .3 + (F[i] + F[i+1]) / 2, Z + dz * .56, .27, F[i+1] - F[i] - .02, .27, { ry: 0, rz: 0, ch: .03 });
        for (const [w, h, d] of [[1.62, 8.02, .2], [1.46, 8.2, .16]]) bp(o, X, y + h, Z, w, d, w, { ry: 0, rz: 0, mus: .35 }); o.bloco('pedra', mz(X, y + 8.29, Z), .8, .02, .8, { rgb: [.01, .01, .01] });
        // interior da forja: fundo queimado, carvão e coifa
        const xf = X + a, q = (l, n, c) => { const b = o.buf('pedra'); o.quad(b, ...l.map(p => o.vert(b, ...p, ...n, p[2], p[1], c, 0))); }; q([[xf - .75, y + .7, Z + .45], [xf - .75, y + .7, Z - .45], [xf - .75, y + 1.7, Z - .45], [xf - .75, y + 1.7, Z + .45]], [1, 0, 0], [.05, .04, .035]); q([[xf, y + .7, Z - .45], [xf, y + 1.7, Z - .45], [xf - .75, y + 1.7, Z - .45], [xf - .75, y + .7, Z - .45]], [0, 0, 1], [.09, .07, .06]); q([[xf - .75, y + .7, Z + .45], [xf - .75, y + 1.7, Z + .45], [xf, y + 1.7, Z + .45], [xf, y + .7, Z + .45]], [0, 0, -1], [.09, .07, .06]); q([[xf - .75, y + 1.7, Z - .45], [xf, y + 1.7, Z - .45], [xf, y + 1.7, Z + .45], [xf - .75, y + 1.7, Z + .45]], [0, -1, 0], [.03, .03, .03]); q([[xf - .75, y + .72, Z + .45], [xf, y + .72, Z + .45], [xf, y + .72, Z - .45], [xf - .75, y + .72, Z - .45]], [0, 1, 0], [.05, .04, .04]);
        bp(o, xf + .02, y + .62, Z, .3, .2, 1.12, { ry: 0, rz: 0 }); bp(o, xf + .02, y + 1.8, Z, .22, .26, 1.24, { ry: 0, rz: 0 }); for (let i = 0; i < 26; i++) o.modelo('pedrinha' + i % 7, mz(xf - o.ale(.08, .62), y + .74, Z + o.ale(-.36, .36), o.r() * 6, 0, 0, o.ale(.05, .1)), '#2a2523'); }
      // hera na fachada
      for (const s of [-1, 1]) { heraParede(o, x + s * 4.7, y + 4.0, z + 4.34, 0, 1, 1.5, 2.6, 16); heraParede(o, x + s * 5.5, y + 3.9, z + 2.4, s, 0, 2.2, 3, 14); }
    }, o => { // ---------- oficina: piso de lajes gastas, bancada, bigorna, ferramentas
      for (let zz = z - 3.7, l = 0; zz < z + 3.6; l++) { const d = o.ale(.72, 1.0); let xx = x - 4.9 + (l % 2) * -.2; while (xx < x + 4.9) { const w = Math.min(o.ale(.75, 1.35), x + 4.95 - xx); if (w > .2) o.bloco('pedra', mz(xx + w / 2, y - .055 + o.ale(-.008, .010), zz + d / 2, o.ale(-.012, .012), o.ale(-.008, .008), o.ale(-.008, .008)), w - .03, .14, d - .03, { ch: .022, jit: .035, cor: ['#8f877a', '#7f786d', '#9a9182', '#867b6c'][o.r() * 4 | 0], v: .16, mus: .12 }); xx += w; } zz += d; }
      vela(o, x + 3.4, y + 1.12, z - 2.8, .05); vela(o, x + 2.05, y + 2.99, z + 4.36, .055); for (const [vx, vz, h] of [[x + 1.45, z - 2.95, .13], [x + 1.56, z - 2.9, .08]]) { o.tubo('pano', [[vx, y + .99, vz], [vx, y + .99 + h, vz]], .022, 7, { cor: '#e8dcbc', topo: 1 }); vela(o, vx, y + 1.0 + h, vz, .045); }
      const bx = x + 2.4, bz = z - 2.6; for (let i = 0; i < 4; i++) o.barra('madeira', [[bx - 1.32, y + .95, bz - .38 + i * .25], [bx + 1.32, y + .95, bz - .38 + i * .25]], .24, .085, { cor: ['#a58a6c', '#94795c', '#af9577', '#9c8163'][i], v: .1, segs: 3, tort: .008 });
      for (const a of [-1, 1]) for (const c of [-1, 1]) o.barra('madeira', [[bx + a * 1.12, y - .05, bz + c * .36], [bx + a * 1.12, y + .91, bz + c * .36]], .13, .13, { cor: '#7d664f' }); for (const c of [-1, 1]) o.barra('madeira', [[bx - 1.12, y + .28, bz + c * .36], [bx + 1.12, y + .28, bz + c * .36]], .05, .12, { cor: '#7d664f' }); for (let i = 0; i < 3; i++) o.barra('madeira', [[bx - 1.1, y + .36, bz - .26 + i * .26], [bx + 1.1, y + .36, bz - .26 + i * .26]], .24, .03, { cor: '#8a7159' });
      o.modelo('martelo', mz(bx - .6, y + 1.012, bz + .12, .5, 1.5708, 0, 1.15)); o.modelo('machado', mz(bx + .5, y + 1.03, bz + .02, 1.2, 0, 1.5708, 1.1)); o.modelo('lanterna', mz(bx + 1.0, y + .995, bz - .2, -.4, 0, 0, 1.05)); o.modelo('balde', mz(bx - .75, y + .375, bz, .4, 0, 0, 1.3)); o.modelo('caixote', mz(bx + .45, y + .39, bz + .02, .1, 0, 0, .95)); o.barra('aco', [[bx - .15, y + 1.0, bz - .22], [bx + .55, y + 1.0, bz - .28]], .05, .012, { cor: '#6d6a68', up: [0, 1, 0] });
      // toco e bigorna
      const X = x - 1.4, Z = z - 1.5; o.tubo('casca', [[X, y - .1, Z], [X, y + .2, Z], [X, y + .54, Z]], f => .36 - .03 * f, 16, { cor: '#a89c8a', topo: 'anel', bossa: (f, a) => 1 + .04 * Math.sin(a * 4 + 1) + .025 * Math.sin(a * 9) }); const M = '#6b6764';
      o.barra('metal', [[X, y + .54, Z], [X, y + .62, Z], [X, y + .7, Z], [X, y + .78, Z], [X, y + .83, Z]], .56, .34, { up: [0, 0, 1], cor: M, ch: .02, perfil: f => f < .1 ? [1, 1] : f < .3 ? [.86, .84] : f < .6 ? [.42, .5] : f < .8 ? [.5, .55] : [.9, .62], v: 0 }); o.barra('metal', [[X - .4, y + .925, Z], [X + .3, y + .925, Z]], .22, .2, { cor: '#8a8683', ch: .014, v: 0 });
      o.barra('metal', [[X + .28, y + .93, Z], [X + .4, y + .935, Z], [X + .52, y + .95, Z], [X + .62, y + .97, Z], [X + .67, y + .985, Z]], .2, .17, { cor: '#7d7976', ch: .06, perfil: f => [1 - f * f * .93, 1 - f * f * .9], v: 0 }); o.modelo('martelo', mz(X - .1, y + 1.04, Z + .02, 2.3, 1.5708, 0, 1.2));
      // painel de ferramentas na parede do fundo
      const pz = z - 3.6; o.barra('madeira', [[x - 2.6, y + 2.3, pz], [x + .6, y + 2.3, pz]], .05, .16, { cor: '#85705a' }); for (let i = 0; i < 6; i++) { const px = x - 2.4 + i * .56; o.barra('metal', [[px, y + 2.3, pz + .02], [px, y + 2.3, pz + .12], [px, y + 2.34, pz + .15]], .016, .016, { cor: '#45413e' }); if (i === 0 || i === 3) o.modelo('martelo', mz(px, y + 2.08, pz + .09, 1.57, Math.PI, 0, 1.5)); else if (i === 5) o.modelo('machado', mz(px, y + 2.02, pz + .1, 1.57, 0, 0, 1.15)); else { const L = .5 + i * .07; for (const s of [-1, 1]) o.barra('metal', [[px + s * .012, y + 2.32, pz + .09], [px + s * .045, y + 2.32 - L * .6, pz + .09], [px, y + 2.32 - L * .72, pz + .09], [px - s * .03, y + 2.32 - L * .85, pz + .09], [px - s * .005, y + 2.32 - L, pz + .09]], .018, .012, { up: [0, 0, 1], cor: '#4f4a47' }); } }
      // barris, lenha e ferraduras junto às paredes
      o.modelo('barril', mz(x + 4.5, y, z - 3.25, 1, 0, 0, 1.12)); o.modelo('barril', mz(x + 4.52, y, z - .4, 2, 0, 0, 1.05)); o.modelo('balde', mz(x - 4.55, y + .02, z - 3.35, 0, 0, 0, 1.5)); for (let k = 0; k < 14; k++) { const l = k < 6 ? 0 : k < 11 ? 1 : 2, i = l === 0 ? k : l === 1 ? k - 6 + .5 : k - 11 + 1; tora(o, [x - 4.85, y + .1 + l * .165, z + .4 + i * .2], [x - 4.35, y + .1 + l * .165, z + .42 + i * .2], .095, .09, { mat: 'casca', cor: '#b0a490', segs: 2, lados: 8 }); }
      o.modelo('lanterna', mz(x + 2.05, y + 2.86, z + 4.36, .3)); o.barra('metal', [[x + 2.35, y + 3.42, z + 4.24], [x + 2.2, y + 3.44, z + 4.36], [x + 2.05, y + 3.38, z + 4.36]], .02, .02, { cor: '#45413e' });
    }, [[x, y + 2, z - 4, 10.9, 4.1, .45], ...[-1, 1].flatMap(s => [[x + s * 5.2, y + 2, z, .45, 4, 8.3], [x + s * 3.9, y + 2, z + 4, 2.9, 4, .45], [x + s * 2.35, y + 1.9, z + 4.1, .3, 3.8, .3], ...[0, 1, 2, 3, 4, 5].map(i => [x + s * (i + .5), y + 4 + (3.6 - (i + .5) * .59) / 2 - .15, z - 4, 1, 3.6 - (i + .5) * .59, .05])]), [x, y + 3.95, z + 4.1, 11, .3, .3], [x - 4.4, y + 4, z - 2.2, 1.2, 8.3, 1.2], ...volTelhado(x, y + 4, z, 12.6, 10, 3.7)]);
    const br = criaChama(.36, { brasas: .42, linguas: 3, halo: 1, sem: 9 }); br.position.set(x - 4.08, y + .78, z - 2.2); cena.add(br); MUNDO.fogos.push([br, pontoDeLuz(x - 3.1, y + 1.5, z - 2.0, '#ff9142', 20, 12)], [new T.Object3D(), pontoDeLuz(x + 1.7, y + 1.75, z - 2.4, '#ffa04e', 6, 8, .07)]); } // brasas da forja

  { const x = 8.4, z = -25.6, y = altura(x, z); caixaCol(x, y + .7, z, 2.8, 1.3, 1.9);
    local(x, z, o => { const c = ['#92795f', '#7e6751', '#a0876b']; for (let i = 0; i < 6; i++) o.barra('madeira', [[x - 1.3, y + .84, z - .58 + i * .232], [x + 1.3, y + .84, z - .58 + i * .232]], .222, .05, { cor: c[i % 3], v: .14 }); for (const s of [-1, 1]) { o.barra('madeira', [[x - 2.95, y + .52, z + s * .46], [x - 1.4, y + .74, z + s * .48], [x + 1.35, y + .78, z + s * .48]], .1, .11, { cor: '#6f5a47', segs: 2 }); for (let k = 0; k < 2; k++) o.barra('madeira', [[x - 1.32, y + .98 + k * .2, z + s * .7], [x + 1.32, y + .98 + k * .2, z + s * .7]], .035, .18, { cor: c[k], v: .14, segs: 3, tort: .012 }); for (const a of [-1.2, 0, 1.2]) { o.barra('madeira', [[x + a, y + .72, z + s * .665], [x + a, y + 1.34, z + s * .69]], .07, .06, { cor: '#6b5644' }); for (const h of [.98, 1.18]) rebite(o, x + a, y + h, z + s * .725, .016); } }
      for (const s of [-1, 1]) for (let k = 0; k < 2; k++) o.barra('madeira', [[x + s * 1.3, y + .98 + k * .2, z - .68], [x + s * 1.3, y + .98 + k * .2, z + .68]], .035, .18, { cor: c[k + 1], v: .14 }); o.barra('madeira', [[x + .2, y + .58, z - .95], [x + .2, y + .58, z + .95]], .1, .1, { cor: '#5f4d3e' }); for (const s of [-1, 1]) { o.barra('madeira', [[x + .2, y + .6, z + s * .5], [x + .2, y + .8, z + s * .5]], .3, .1, { cor: '#5f4d3e' }); roda(o, mz(x + .2, y + .58, z + s * .85, 0, 0, s * .2), .53); }
      o.barra('madeira', [[x - 2.8, y + .55, z - .5], [x - 2.8, y + .55, z + .5]], .07, .07, { cor: '#6b5644' }); o.barra('madeira', [[x - 1.9, y + .66, z], [x - 1.96, y - .02, z]], .08, .08, { cor: '#6b5644' });
      // carga: barris, caixote e sacos de grão
      o.modelo('barril', mz(x + .85, y + .865, z - .28, .4, 0, 0, .8)); o.modelo('caixote', mz(x - .7, y + .87, z - .3, .12, 0, 0, 1.05)); o.modelo('balde', mz(x + .85, y + .865, z + .42, 1, 0, 0, 1.0)); for (const [a, b, c2, r] of [[-.75, .02, .32, .2], [-.05, .02, .15, 1.4], [-.35, .3, .28, .7]]) saco(o, x + a, y + .87 + b, z + c2, r);
      for (const [a, b, s] of [[1.1, .9, .3], [-1.6, -.8, .22]]) o.modelo('rocha2', mz(x + a, altura(x + a, z + b), z + b, a, 0, 0, s), '#d8d0bd'); }); }
  function saco(o, x, y, z, ry) { // saco de grão amarrado: bojudo embaixo, pregueado na boca
    const M = mz(x, y, z, ry, .06, .05), H = .62, pt = (a, t) => { const an = -a * 6.2832, pre = suave(.55, .85, t), r = t < .72 ? .235 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t / .72 * 1.55 - .55), 3.2)), .42) * (1 - .1 * t) : lerp(.062, .13, Math.pow((t - .72) / .28, .8)), rr = Math.max(r, t > .5 ? .06 : 0) * (1 + (.03 + .13 * pre) * Math.sin(an * 9 + 1) + .05 * Math.sin(an * 3 + t * 6) + .03 * Math.sin(an * 2 - t * 9)); return v3(Math.cos(an) * rr * 1.1, t * H, Math.sin(an) * rr * .85).applyMatrix4(M); };
    o.grade('pano', 20, 12, (a, b) => { const p = pt(a, b); return [p.x, p.y, p.z, a * 4, b * 2]; }, { rgb: o.tom('#625c4a', .2) }); const c = []; for (let i = 0; i <= 24; i++) { const a = i / 12 * 6.283; c.push(v3(Math.cos(a) * .078, H * .71 + i * .001, Math.sin(a) * .06).applyMatrix4(M)); } o.tubo('pano', c, .011, 5, { cor: '#5f4a2c' }); }

  { const H = [1.2, 1.9, 2.4, 1.5, 2.1, 1.1]; for (let i = 0; i < 6; i++) colParede(-20 + i * 1.7, -31.5, 1.7, H[i], .8);
    local(-15.75, -31.5, o => { muroPedra(o, -20.85, -31.5, -10.65, -31.5, .8, [[0, .8], ...H.map((h, i) => [.85 + i * 1.7, h * .92]), [10.2, 1]], { ruina: true, rug: .07 }); entulho(o, -19.5, -30.4, 14, 1.6, .55); entulho(o, -14, -30.3, 12, 1.8, .5); entulho(o, -21.6, -31.6, 9, 1, .6); heraParede(o, -16.4, altura(-16, -31) + 1.75, -31.08, 0, 1, 1.8, 1.9, 12); }); }
  const cercas = [[4.2, -21, 5, 0, 2.7], [4.2, -7.5, 3, 2.2, 0], [10.8, -7.5, 4, 0, 2.4]]; local(7, -11, o => cercas.forEach(c => cercaRustica(o, ...c)));

  /* ---------- Vigia do Norte ---------- */
  { colParede(98, -118, 6, 19, 6); const hz = [], hx = []; for (let i = 0; i < 5; i++) { const a = .8 + hash(i, 2) * 1.6, b = .7 + hash(i, 4) * 2; colParede(88.5 + i * 1.8, -103, 1.8, a, .7); colParede(107, -117 + i * 1.8, .7, b, 1.8); hz.push([.9 + i * 1.8, a * .92]); hx.push([.9 + i * 1.8, b * .92]); }
    local(98, -112, o => { const x = 98, z = -118, y = altura(x, z); torreRealista(o, x, z, 6, 19, { porta: true, seteiras: [-1, 1].flatMap(s => [.35, .66].map(k => ({ x: s * 6 * .32, y: 19 * k, vela: false }))), relevo: .07 }); muroPedra(o, 87.6, -103, 96.6, -103, .7, [[0, hz[0][1]], ...hz, [9, hz[4][1] * .8]], { ruina: true, rug: .07 }); muroPedra(o, 107, -117.9, 107, -108.9, .7, [[0, hx[0][1]], ...hx, [9, hx[4][1] * .8]], { ruina: true, rug: .07 });
      entulho(o, 91, -101.8, 14, 2.2, .55); entulho(o, 97.6, -102.6, 8, 1.2, .6); entulho(o, 105.8, -110, 14, 1.8, .55); entulho(o, 102.6, -115, 8, 1.2, .5); heraParede(o, x - 2.3, y + 6.2, z + 3, 0, 1, 1.6, 5.8, 24); heraParede(o, x - 3, y + 11, z + 1, -1, 0, 2.6, 9, 30); heraParede(o, x + 3, y + 5, z + .5, 1, 0, 3, 4.6, 20); heraParede(o, 107 - .38, altura(107, -113) + 1.5, -112, -1, 0, 2.2, 1.4, 10); fogueiraRealista(cena, o, 97, -108); tora(o, [94.6, altura(95, -107) + .2, -107.2], [95.6, altura(95.6, -105.6) + .2, -105.4], .24, .21, { mat: 'casca', cor: '#b5aa97', lados: 12, mus: .4 }); }, null, [...volTorre(98, -118, 6, 19), ...hz.map(([d, h], i) => [87.6 + d, altura(87.6 + d, -103) + h / 2 - .1, -103, 1.8, h, .5]), ...hx.map(([d, h]) => [107, altura(107, -117.9 + d) + h / 2 - .1, -117.9 + d, .5, h, 1.8])]); }

  /* ---------- Forte do Poente ---------- */
  { const V = [], T4 = [], muros = [[-108, -92, 20, 4, 1], [-120, -81, 1, 4, 18], [-96, -81, 1, 3.4, 18], [-114.6, -70, 6.8, 4, 1], [-101.4, -70, 6.8, 3, 1]]; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = -108 + sx * 12, z = -81 + sz * 11; colParede(x, z, 4, 6.5, 4); T4.push([x, z]); const y = altura(x, z); V.push([x, y + 3, z, 3.8, 6.8, 3.8]); for (const a of [-1.62, 1.62]) for (const b of [-1.62, 1.62]) V.push([x + a, y + 6.9, z + b, .6, 1.1, .6]); } for (const [x, z, w, h, d] of muros) { colParede(x, z, w, h, d); V.push([x, altura(x, z) + h * .43, z, w > d ? w : w - .15, h * .9, w > d ? d - .15 : d]); }
    local(-108, -81, o => { for (const [x, z] of T4) torreRealista(o, x, z, 4, 6.5, { relevo: .07, seteiras: [{ x: 0, y: 3.4 }] });
      for (const [x, z, w, h, d] of muros) { const eixoX = w > d, L = eixoX ? w : d, n = Math.round(L / 1.6), p = []; for (let i = 0; i <= n; i++) p.push([L * i / n, h * (h < 4 ? .72 + .28 * hash(i, L | 0) : .88 + .12 * hash(i, z | 0))]); eixoX ? muroPedra(o, x - w / 2, z, x + w / 2, z, d, p, { ruina: true, rug: .08 }) : muroPedra(o, x, z - d / 2, x, z + d / 2, d, p, { ruina: true, rug: .08 }); }
      entulho(o, -103, -71.4, 18, 2.2, .6); entulho(o, -97.6, -84, 16, 2, .6); entulho(o, -112, -90.6, 12, 2, .5); entulho(o, -118.4, -78, 12, 1.8, .5); entulho(o, -111, -68.6, 9, 1.4, .5);
      heraParede(o, -114, altura(-114, -70) + 4, -69.46, 0, 1, 3, 3.6, 26); heraParede(o, -119.48, altura(-119, -84) + 4, -84, 1, 0, 4, 3.4, 30); heraParede(o, -96.52, altura(-97, -76) + 3.2, -76, -1, 0, 3, 2.8, 20); heraParede(o, -108, altura(-108, -91) + 4, -91.46, 0, 1, 4, 3.2, 28); heraParede(o, -97.4, altura(-97, -68) + 6.6, -67.98, 0, 1, 2.2, 5.8, 30); heraParede(o, -121, altura(-121, -68) + 5.2, -67.98, 0, 1, 1.6, 5, 20);
      fogueiraRealista(cena, o, -108, -79); for (const [a, b, c, d] of [[-110.6, -78.4, -110.1, -80.2], [-106.6, -76.8, -108.4, -76.4]]) tora(o, [a, altura(a, b) + .2, b], [c, altura(c, d) + .2, d], .23, .2, { mat: 'casca', cor: '#b5aa97', lados: 12, mus: .4 }); }, null, V); }

  /* ---------- Refúgio do Sul: cabana de toras ---------- */
  { const x = -94, z = 100, y = altura(x, z); colViga(x, y + 1.7, z - 3, 8, 3.4, .4); for (const s of [-1, 1]) { colViga(x + s * 4, y + 1.7, z, .4, 3.4, 6.4); colViga(x + s * 2.7, y + 1.7, z + 3, 2.8, 3.4, .4); } colViga(x - 2.4, y + .35, z - 1.6, 2.2, .6, 1.2);
    local(x, z, o => { const n = 12, r = .152, c = ['#a28a70', '#927b62', '#b0987c', '#87715a'], T1 = (A, B, i, k = {}) => tora(o, A, B, r, r * .93, { lados: 10, segs: 5, tort: .12, cor: c[(i * 7 + A[0] * 3 | 0) & 3], mus: P => lim(.75 - (P.y - y) * .9, 0, .75), ...k });
      for (let i = 0; i < n; i++) { const h = y + .1 + i * .285, h2 = h + .142; T1([x - 4.5, h, z - 3], [x + 4.5, h, z - 3], i); for (const s of [-1, 1]) { T1([x + s * 4.5, h, z + 3], [x + s * 1.36, h, z + 3], i + s); if (i < n - 1 || true) T1([x + s * 4, h2, z - 3.5], [x + s * 4, h2, z + 3.5], i + 3 * s); } }
      for (let i = 0; i < n - 1; i++) for (const [a, b, cx, cz] of [[x - 4, x + 4, 0, z - 3], [x - 4, x - 1.4, 0, z + 3], [x + 1.4, x + 4, 0, z + 3]]) o.barra('pano', [[a, y + .245 + i * .285, cz], [b, y + .245 + i * .285, cz]], .17, .07, { cor: '#8b8064', semTampa: true }); // barro entre as toras
      for (let i = 0; i < n - 1; i++) for (const s of [-1, 1]) o.barra('pano', [[x + s * 4, y + .387 + i * .285, z - 3], [x + s * 4, y + .387 + i * .285, z + 3]], .17, .07, { cor: '#8b8064', semTampa: true });
      for (const [a, b] of [[-4, -3], [4, -3], [-4, 3], [4, 3], [0, -3]]) o.modelo('rocha' + ((a + 9) % 7 | 0), mz(x + a, altura(x + a, z + b) - .12, z + b, a, 0, 0, .5), '#cfc7b4');
      for (const s of [-1, 1]) o.barra('madeira', [[x + s * 1.26, y - .05, z + 3], [x + s * 1.26, y + 3.3, z + 3]], .2, .36, { up: [0, 0, 1], cor: '#7c6650', ch: .03, segs: 3, tort: .015 }); T1([x - 4.5, y + 3.5, z + 3.02], [x + 4.5, y + 3.5, z + 3.02], 5); for (let i = 0; i < 3; i++) o.barra('madeira', [[x - 1.2, y + .02 + 0, z + 2.8 + i * .24], [x + 1.2, y + .02, z + 2.8 + i * .24]], .23, .08, { cor: '#8b745c' });
      telhadoTabuas(o, x, y + 3.4, z, 9.6, 8, 3, { recuo: 1 }); telhasCaidas(o, x - 5.4, z, 1.1, 7, 18); telhasCaidas(o, x + 5.4, z - 1, 1.1, 5, 14); tabuaSolta(o, [x - 5.0, altura(x - 5, z + 1.2) - .04, z + 1.2], [x - 4.2, y + 1.9, z + .9]); tabuaSolta(o, [x - 3.4, altura(x - 3.4, z + 4.4) + .03, z + 4.4], [x - 1.9, altura(x - 1.9, z + 4.9) + .03, z + 4.9]); for (const zz of [z - 1, z + 1.2]) T1([x - 4.2, y + 3.55, zz], [x + 4.2, y + 3.55, zz], 2, { mus: 0 });
      heraParede(o, x + 4.18, y + 3.5, z + 1, 1, 0, 2.6, 3, 16); }, o => { // interior: assoalho, cama de palha com manta, lenha e apetrechos
      for (let i = 0; i < 20; i++) { const X = x - 3.92 + (i + .5) * .392, corte = z - 2.8 + o.ale(1.6, 4); for (const [a, b] of [[z - 2.98, corte], [corte + .012, z + 2.80]]) o.barra('madeira', [[X, y - .012, a], [X, y - .012 + o.ale(-.004, .006), b]], .38, .07, { cor: ['#9d8468', '#8b745b', '#a88f73', '#7e6952'][o.r() * 4 | 0], v: .16, ch: .010 }); }
      o.grade('pano', 14, 10, (a, b) => { const u = a - .5, v = .5 - b; return [x + .7 + u * 2.1 + .02 * Math.sin(b * 14), y + .042 + .008 * Math.sin(a * 13 + b * 9), z + .1 + v * 1.5 + .02 * Math.sin(a * 11), a * 5, b * 4]; }, { rgb: o.tom('#573029') });
      vela(o, x + 3.3, y + .55, z + 2.3, .055); for (const [vx, vz, h] of [[x + 3.25, z - 2.35, .12], [x + 3.42, z - 2.48, .07]]) { o.tubo('pano', [[vx, y + .97, vz], [vx, y + .97 + h, vz]], .024, 7, { cor: '#e8dcbc', topo: 1 }); vela(o, vx, y + .98 + h, vz, .05); }
      const bx = x - 2.4, bz = z - 1.6; for (const a of [-1, 1]) for (const b of [-1, 1]) tora(o, [bx + a * 1.04, y - .05, bz + b * .54], [bx + a * 1.04, y + (a < 0 ? .98 : .72), bz + b * .54], .06, .055, { segs: 2 }); for (const b of [-1, 1]) tora(o, [bx - 1.12, y + .32, bz + b * .54], [bx + 1.12, y + .32, bz + b * .54], .055, .05, {}); for (const h of [.6, .82]) tora(o, [bx - 1.04, y + h, bz - .54], [bx - 1.04, y + h, bz + .54], .04, .04, {});
      o.grade('pano', 18, 12, (a, b) => { const u = a * 2 - 1, v = 1 - b * 2, k = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 6)), .5) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v), 5)), .5); return [bx + u * 1.02, y + .33 + .25 * k + .012 * Math.sin(a * 17 + b * 6), bz + v * .5, a * 4, b * 2]; }, { rgb: o.tom('#b8a27a') });
      o.grade('pano', 16, 18, (a, b) => { const v = 1 - b * 2, s = Math.abs(v), q = s > .8 ? (s - .8) * 1.5 : 0; return [bx - .2 + a * 1.24, y + .605 + .02 * Math.sin(a * 9 + b * 5) + .014 * Math.sin(b * 23) - q * 1.0, bz + Math.sign(v) * Math.min(s, .84) * .66 + Math.sign(v) * .012 * Math.sin(a * 21), a * 4, b * 4]; }, { rgb: o.tom('#5d3a2c') });
      o.grade('pano', 10, 10, (a, b) => { const u = a * 2 - 1, v = 1 - b * 2, k = Math.sqrt(Math.max(0, 1 - u ** 4)) * Math.sqrt(Math.max(0, 1 - v ** 4)); return [bx - .78 + u * .22, y + .56 + .13 * k, bz + v * .38, a, b * 2]; }, { rgb: o.tom('#cbbd9d') });
      o.modelo('barril', mz(x + 3.35, y, z - 2.4, 1.2, 0, 0, 1.05)); o.modelo('caixote', mz(x + 3.3, y, z + 2.25, 1.57, 0, 0, 1.2)); o.modelo('lanterna', mz(x + 3.3, y + .42, z + 2.3, .5, 0, 0, 1)); o.modelo('balde', mz(x + 2.55, y, z - 2.5, .4, 0, 0, 1.2)); o.modelo('machado', mz(x + 1.75, y + .32, z + 3.32, 0, -.25, Math.PI, 1.25));
      for (let k = 0; k < 15; k++) { const l = k < 6 ? 0 : k < 11 ? 1 : 2, i = l === 0 ? k : l === 1 ? k - 6 + .5 : k - 11 + 1; tora(o, [x + 2.0 + i * .2, y + .1 + l * .17, z + 3.2], [x + 2.02 + i * .2, y + .1 + l * .17, z + 3.62], .098, .09, { mat: 'casca', cor: '#b0a490', segs: 2, lados: 8 }); } }, [[x, y + 1.7, z - 3, 8.8, 3.6, .2], ...[-1, 1].flatMap(s => [[x + s * 4, y + 1.7, z, .2, 3.6, 6.9], [x + s * 2.85, y + 1.7, z + 3, 3.2, 3.6, .2]]), [x, y + 3.5, z + 3, 9, .3, .2], ...volTelhado(x, y + 3.4, z, 9.6, 8, 3)]); }
  MUNDO.fogos.push([new T.Object3D(), pontoDeLuz(-94 + 2.3, altura(-94, 100) + 1.7, 100 - 1.3, '#ff9a48', 13, 10, .08)]);
  local(-97, 112, o => { fogueiraRealista(cena, o, -94, 110); cercaRustica(o, -103, 114, 5, 2.4, 0); for (const [a, b, c, d] of [[-96.2, 109.4, -95.9, 111.2], [-92.4, 111.6, -91.7, 109.9]]) tora(o, [a, altura(a, b) + .2, b], [c, altura(c, d) + .2, d], .24, .21, { mat: 'casca', cor: '#b5aa97', lados: 12, mus: .4 }); });

  /* ---------- Pátio do Carvalho ---------- */
  { const x = 106, z = 72; colisor({ x, z, r: 1.4, y0: -5, y1: 20 }); const M = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + .2, X = x + Math.cos(a) * 11, Z = z + Math.sin(a) * 11, h = 1.6 + hash(i, 6) * 2; colParede(X, Z, 1.3, h, 1.1); M.push([X, Z, h, a]); }
    local(x, z, o => { carvalho(o, x, z); M.forEach(([X, Z, h], i) => { menir(o, X, Z, h, i); entulho(o, X, Z, 5, 1.3, .34); }); for (let i = 0; i < 9; i++) { const a = o.r() * 6.28, d = o.ale(2.6, 5); const X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (Math.hypot(X - 106, Z - 66) > 1.6) o.modelo('rocha' + i % 7, mz(X, altura(X, Z) - .06, Z, a, 0, 0, o.ale(.2, .5)), '#cfc7b4'); } }); }
  function menir(o, x, z, h, i) { // pedra em pé, corroída, com musgo no topo e no lado da sombra
    const y = altura(x, z), ry = hash(i, 3) * .3 - .15, inc = (hash(i, 4) - .5) * .1, M = mz(x, y - .4, z, ry, inc, (hash(i, 8) - .5) * .1), w = .62, d = .5, H = h + .4, s = i * 13.7;
    const FA = []; for (let k = 0; k < 9; k++) FA.push([hash(k, i + 40) * 6.283, .8 + hash(k, i + 50) * .3, (hash(k, i + 60) - .5) * .5]); const topoI = [(hash(i, 21) - .5) * .7, (hash(i, 22) - .5) * .6]; // planos de quebra e topo inclinado
    o.grade('pedra', 30, 20, (a, b) => { const an = -a * 6.28318, c = Math.cos(an), q = Math.sin(an), a1 = a > .999 ? 0 : a, t = Math.min(1, b / .88), fecha = b > .88 ? 1 - (b - .88) / .12 : 1; let ra = 1.25; for (const [f, dist, inc] of FA) { const cs = Math.cos(an - f); if (cs > .12) ra = Math.min(ra, dist * (1 + inc * (t - .5) * .5) / cs); } ra *= (1 - .2 * t * t) * (.95 + .1 * ruido(a1 * 20 + s, b * 14)) * (.35 + .65 * suave(-.2, .25, fecha)) * (fecha < 1 ? Math.max(fecha, .001) : 1);
      const e = Math.abs(ruido(a1 * 7 + s, b * 6 + s) - .5) < .035 ? .94 : 1, yy = t * H * (1 + (t > .6 ? (c * ra * topoI[0] + q * ra * topoI[1]) * .3 * (t - .6) / .4 : 0)) + (fecha < 1 ? .05 * (1 - fecha) : 0), p = v3(c * ra * e * w, yy, q * ra * e * d).applyMatrix4(M); return [p.x, p.y, p.z, a * 2, b * H * .5, lim(.72 - (p.y - y) * .75, 0, .8) + (t > .97 ? .55 : 0) + (q < 0 ? .16 : 0)]; }, { rgb: o.tom(CORES_PEDRA[i % 5], .1) }); }

  /* ---------- ponte ---------- */
  { const z = -23.5, x = rioX(z), y = 1.62; caixaCol(x, y - .04, z, 27, .25, 4); /* 4 cm abaixo das tábuas: senão o degrau trava a entrada */ for (const s of [-1, 1]) caixaCol(x, y + .8, z + s * 2, 27, 1.5, .25);
    local(x, z, o => { const n = 94, w = 27 / n; for (let i = 0; i < n; i++) { const X = x - 13.5 + (i + .5) * w, L = o.ale(1.98, 2.12), gasto = ruido(i * .4, 2); o.barra('madeira', [[X + o.ale(-.01, .01), y + .075 + o.ale(-.012, .012), z - L], [X + o.ale(-.01, .01), y + .075 + o.ale(-.012, .012), z + o.ale(1.98, 2.12)]], w - o.ale(.012, .035), .1, { cor: ['#a08a72', '#8d7860', '#b09a80', '#7f6b56', '#97816a'][o.r() * 5 | 0], v: .18, segs: 2, tort: .012, ch: .014, mus: P => suave(1.35, 2, Math.abs(P.z - z)) * .5 * gasto }); for (const s of [-1.4, 1.4]) rebite(o, X, y + .124, z + s, .016, true); }
      for (const s of [-1.45, 0, 1.45]) tora(o, [x - 13.9, y - .14, z + s], [x + 13.9, y - .14, z + s], .17, .17, { segs: 9, lados: 10, tort: .2, mus: .35 });
      for (let i = 0; i <= 9; i++) { const X = x - 13.2 + i * 2.93, fundo = Math.min(altura(X, z) - .5, y - 1.2); for (const s of [-1, 1]) { const Z = z + s * 1.95; tora(o, [X + o.ale(-.04, .04), Math.max(fundo, y - 5), Z + s * .12], [X, y + 1.5 + o.ale(0, .08), Z], .17, .13, { segs: 4, lados: 9, mus: P => lim(1.15 - P.y * .9, 0, 1) }); laçada(o, X, y + .62, Z, .152, 4, .02); laçada(o, X, y + 1.2, Z, .148, 3, .02); o.barra('metal', [[X - .14, y - .03, Z + s * .155], [X + .14, y - .03, Z + s * .155]], .012, .09, { cor: '#4a4541' }); for (const a of [-.1, .1]) rebite(o, X + a, y - .03, Z + s * .17, .018); }
        tora(o, [X, y - .42, z - 2.2], [X, y - .42, z + 2.2], .13, .12, { mus: .4 }); if (i > 1 && i < 8) { tora(o, [X, y - 2.6, z - 2.02], [X, y - .55, z + 1.95], .07, .06, { lados: 7, mus: .5 }); tora(o, [X + .1, y - 2.6, z + 2.02], [X + .1, y - .55, z - 1.95], .07, .06, { lados: 7, mus: .5 }); }
        if (i < 9) for (const s of [-1, 1]) { const X2 = X + 2.93, Z = z + s * 1.95; tora(o, [X - .2, y + 1.36 + o.ale(-.03, .03), Z - s * .13], [X2 + .2, y + 1.36 + o.ale(-.03, .03), Z - s * .13], .062, .055, { lados: 8, segs: 5, tort: .4, mus: .15 }); corda(o, [X, y + .72, Z - s * .14], [X2, y + .72, Z - s * .14], .09, .026); corda(o, [X, y + .69, Z - s * .14], [X2, y + .69, Z - s * .14], .12, .02); } }
      for (const e of [-1, 1]) for (let i = 0; i < 16; i++) { const X = x + e * o.ale(11.5, 14.6), Z = z + (i % 2 ? 1 : -1) * o.ale(2.4, 3.6); o.modelo('rocha' + i % 7, mz(X, altura(X, Z) - .05, Z, o.r() * 6, 0, 0, o.ale(.25, .65)), '#cfc7b4'); } }, null, [[x, y + .02, z, 27, .16, 4], ...[-1, 1].flatMap(s => [[x, y + 1.36, z + s * 1.86, 26.6, .1, .1], [x, y + .64, z + s * 1.82, 26.4, .05, .04], ...Array.from({ length: 10 }, (_, i) => [x - 13.2 + i * 2.93, y - .6, z + s * 1.95, .24, 4.2, .24])])]); }
  

  /* ---------- baús, que abrem a tampa ---------- */
  const B = new Obra(4), esc = [1.3, 1.42, 1.5]; B.modelo('base', mz(0, 0, 0, 0, 0, 0, esc), '#fff', 'bau'); const gB = B.monta().children[0].geometry; B.modelo('tampa', mz(0, 0, 0, 0, 0, 0, esc), '#fff', 'bau'); const gT = B.monta().children[0].geometry;
  for (const l of DADOS.locais) { const [x, z] = l.bau, y = altura(x, z) + (l.bauAlto || 0) /* em cima de uma torre */, g = new T.Group(), t = new T.Group(); g.position.set(x, y - .01, z); for (const [q, p] of [[gB, g], [gT, t]]) { const m = new T.Mesh(q, CM.bau); m.castShadow = m.receiveShadow = true; p.add(m); } t.position.set(0, .421 * esc[1], -.257 * esc[2]); g.add(t); cena.add(g); caixaCol(x, y + .45, z, 1.25, .9, .8); MUNDO.baus.push({ id: l.id, l, x, z, tampa: t, g, aberto: false }); }
}
