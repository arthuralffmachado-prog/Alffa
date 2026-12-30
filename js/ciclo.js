// ALFFA · dia e noite. A hora do jogo fica em J.s.hora (0 a 24, salva na partida); CICLO.noite vai de 0 (dia) a 1 (noite fechada).
// Durações em DADOS.ciclo. As cores de cada hora ficam na tabela FASES: para mudar o clima de uma hora, mude a linha dela.
// Tudo o que os materiais precisam saber da hora vai numa lista só, uAr, lida por imagem.js (ar e cor), natureza.js (céu e rio) e pelas estrelas.
// Quem chama: luz.js (montagem e todo quadro), leveza.js (entrada na partida), som.js (bichos) e ui.js (botões de teste).
const CICLO = { noite: 0, claro: 1, veloz: 1, luzQ: 5.4, forca: true, t: 0,
  u: new Float32Array(13 * 4), sol: new THREE.Vector3(), lua: new THREE.Vector3(), alvo: new THREE.Vector3(), amb: null };

/* ---------- lista de valores nos materiais ----------
   0 direção do brilho no ar (achatada), quanto o ar escurece contra a luz   1 brilho largo, bruma     2 brilho estreito, giro do panorama
   3 sol, força do disco     4 cor do halo do sol                            5 lua, força              6 azul do alto do céu, quanto vale a foto original
   7 nuvem clara             8 nuvem na sombra                              9 luz nas serras          10 claridade geral (1 = tarde), noite
   11 livre                 12 cor do ar */
{ const L = THREE.ShaderLib; for (const k of ['standard', 'physical', 'basic', 'lambert', 'phong', 'points', 'sprite', 'toon']) L[k].uniforms.uAr = { value: CICLO.u }; // o three guarda a mesma lista em todos, sem copiar
  THREE.ShaderChunk.common += '\n uniform vec4 uAr[13];\n'; }
// cor do céu pela hora. t: r = quanto a nuvem está iluminada, g = quanto ela cobre (nuvens volumétricas calculadas, ver natCeuPar)
const CICLO_CEU = `
  float ceuNuvem( vec4 t, vec2 uv ) { return t.g; }
  vec3 ceuCor( vec4 t, vec2 uv ) { float v = clamp( uv.y, 0.0, 1.0 ); vec3 azul = uAr[6].rgb * mix( 1.85, 0.82, sqrt( v ) );
    return mix( azul, mix( uAr[8].rgb, uAr[7].rgb, t.r * t.r * ( 1.6 - 0.6 * t.r ) ), t.g ); }`;

/* ---------- a tabela das horas ----------
   luz: cor e força do sol ou da lua | ceu, chao, hemi: luz que vem de cima e de baixo | amb: reforço da luz do céu, para o escuro não virar preto | ar: névoa | perto: onde ela começa | bruma: névoa rasteira
   larg, foco: brilho do ar contra a luz | alto: azul do zênite | nuv, som: nuvem na luz e na sombra | foto: quanto da foto original aparece
   halo, disco: em volta do sol | feixe: raios entre as árvores | est, lua: estrelas e lua. Entre uma linha e outra tudo muda aos poucos */
const FASES = (() => { const C = (h, m = 1) => new THREE.Color(h).toArray().map(v => v * m), F = (h, o) => ({ h, ...o });
  const noite = { luz: C('#9fbcf2', 1.5), ceu: C('#6f8fc8'), chao: C('#252932'), hemi: [.85], amb: [6], ar: [.0195, .0300, .0500], perto: [24], bruma: [1.2], larg: [.010, .014, .021], foco: [.018, .024, .034], alto: [.0060, .0118, .0275], nuv: [.034, .046, .074], som: [.0085, .0135, .027], foto: [0], halo: [0, 0, 0], disco: [0], feixe: [.10, .135, .20], est: [1], lua: [1] };
  const tarde = { luz: C('#ffcb92', 5.4), ceu: C('#a9c0de'), chao: C('#433c2a'), hemi: [1.35], amb: [1.40], ar: C('#8fa0a3'), perto: [26], bruma: [1], larg: [.29, .174, .0783], foco: [.42, .252, .1134], alto: [.077, .142, .240], nuv: [1.25, .98, .70], som: [.30, .33, .38], foto: [1], halo: [1, .72, .42], disco: [1], feixe: [1, .64, .32], est: [0], lua: [0] };
  const dia = { luz: C('#fff4e4', 5.7), ceu: C('#b4cdf0'), chao: C('#46432f'), hemi: [1.45], amb: [1.40], ar: [.330, .418, .485], perto: [28], bruma: [.55], larg: [.075, .070, .055], foco: [.12, .11, .085], alto: [.066, .176, .430], nuv: [1.18, 1.16, 1.12], som: [.42, .47, .55], foto: [.12], halo: [.55, .55, .50], disco: [1], feixe: [.42, .39, .33], est: [0], lua: [0] };
  return [
    F(0, noite), F(4.15, noite),
    F(4.7, { ...noite, luz: C('#9fbcf2', .35), ar: [.030, .042, .068], larg: [0, 0, 0], foco: [0, 0, 0], alto: [.010, .021, .055], nuv: [.050, .058, .088], feixe: [0, 0, 0], bruma: [1.5], est: [.8], lua: [.6] }),
    F(5.35, { luz: C('#c8b4d8', 0), ceu: C('#7f93c4'), chao: C('#2b2b34'), hemi: [.8], amb: [4], ar: [.085, .100, .150], perto: [20], bruma: [2.0], larg: [.075, .038, .044], foco: [.05, .022, .022], alto: [.024, .050, .125], nuv: [.17, .125, .165], som: [.050, .058, .098], foto: [0], halo: [.10, .045, .045], disco: [0], feixe: [0, 0, 0], est: [.25], lua: [.15] }),
    F(6.35, { luz: C('#ffae98', 2.0), ceu: C('#a3a8d6'), chao: C('#3d3639'), hemi: [1.35], amb: [1.8], ar: [.300, .278, .340], perto: [14], bruma: [2.7], larg: [.38, .165, .130], foco: [.46, .22, .14], alto: [.078, .125, .260], nuv: [1.05, .62, .56], som: [.215, .195, .285], foto: [0], halo: [.95, .50, .38], disco: [.9], feixe: [.80, .46, .38], est: [0], lua: [0] }),
    F(7.5, { luz: C('#ffd2ac', 4.2), ceu: C('#abc0e6'), chao: C('#433e33'), hemi: [1.4], amb: [1.45], ar: [.325, .358, .405], perto: [19], bruma: [1.7], larg: [.22, .145, .095], foco: [.30, .20, .12], alto: [.074, .158, .345], nuv: [1.15, .98, .86], som: [.31, .33, .42], foto: [.10], halo: [.90, .68, .46], disco: [1], feixe: [.85, .64, .46], est: [0], lua: [0] }),
    F(9, { ...dia, luz: C('#ffeacb', 5.4), ar: [.322, .400, .455], perto: [25], bruma: [.95], larg: [.13, .110, .075], foco: [.18, .15, .10], alto: [.068, .170, .400], halo: [.75, .66, .50], feixe: [.62, .53, .40] }),
    F(11.5, dia), F(13, dia), F(15.25, tarde), F(16.1, tarde),
    F(17.25, { ...tarde, luz: C('#ffa760', 4.3), ceu: C('#a9b0d2'), hemi: [1.45], amb: [1.55], ar: [.265, .262, .262], perto: [23], bruma: [1.15], larg: [.47, .200, .062], foco: [.62, .29, .085], alto: [.062, .105, .205], nuv: [1.40, .78, .42], som: [.235, .205, .255], foto: [.45], halo: [1.15, .60, .24], feixe: [1.1, .56, .22] }),
    F(17.95, { luz: C('#ff8a50', 1.9), ceu: C('#9a92bd'), chao: C('#3a2e2c'), hemi: [1.7], amb: [2.8], ar: [.190, .158, .182], perto: [21], bruma: [1.35], larg: [.42, .155, .050], foco: [.72, .25, .060], alto: [.040, .064, .150], nuv: [1.20, .46, .235], som: [.135, .105, .165], foto: [0], halo: [1.15, .42, .13], disco: [1], feixe: [.85, .34, .13], est: [0], lua: [0] }),
    F(18.5, { luz: C('#ff7d42', 0), ceu: C('#7f86bb'), chao: C('#2b2930'), hemi: [.75], amb: [3.8], ar: [.088, .086, .132], perto: [22], bruma: [1.35], larg: [.250, .072, .036], foco: [.26, .070, .025], alto: [.021, .040, .112], nuv: [.36, .150, .140], som: [.052, .050, .098], foto: [0], halo: [.35, .10, .045], disco: [0], feixe: [0, 0, 0], est: [.12], lua: [.25] }),
    F(19, { luz: C('#9fbcf2', 0), ceu: C('#7390cc'), chao: C('#22252f'), hemi: [.75], amb: [5], ar: [.040, .056, .100], perto: [23], bruma: [1.3], larg: [.050, .022, .026], foco: [.03, .010, .010], alto: [.0105, .0240, .0760], nuv: [.085, .070, .112], som: [.024, .030, .062], foto: [0], halo: [.05, .015, .012], disco: [0], feixe: [0, 0, 0], est: [.6], lua: [.7] }),
    F(19.5, { ...noite, luz: C('#9fbcf2', .5), ar: [.026, .038, .066], larg: [0, 0, 0], foco: [0, 0, 0], alto: [.0072, .0155, .046], feixe: [0, 0, 0], est: [.9], lua: [.95] }),
    F(20.2, noite), F(24, noite)]; })();
const CICLO_K = Object.keys(FASES[0]).filter(k => k !== 'h'), CICLO_V = Object.fromEntries(CICLO_K.map(k => [k, FASES[0][k].slice()])); // CICLO_V: os valores da hora atual
// luz ambiente: cinco céus prontos, feitos na carga, e em que hora cada um vale. No caminho entre duas linhas os dois se misturam
const AMBIENTES = [6.35, 11.5, 15.25, 17.95, 19, 22], AMB_HORAS = [[0, 5], [4.15, 5], [5.4, 4], [6.35, 0], [9.2, 1], [13, 1], [15.25, 2], [16.1, 2], [17.95, 3], [19, 4], [20.2, 5], [24, 5]];

/* ---------- posição do sol e da lua ---------- */
// o sol nasce no leste às 6, passa alto pelo sul e se põe no oeste às 18; às 15h15 fica onde sempre esteve no jogo
function cicloAstro(v, volta, incl) { const s = Math.sin(volta); return v.set(Math.cos(volta), s * Math.cos(incl), s * Math.sin(incl)); }
function cicloLuz(v, astro) { // a sombra nunca fica mais deitada que uns 19 graus: perto do horizonte ela se esticaria sem fim
  const e = Math.asin(astro.y) * 57.29578, r = 3 * Math.log(Math.exp(e / 3) + Math.exp(19 / 3)) / 57.29578, l = Math.hypot(astro.x, astro.z) || 1, k = Math.cos(r) / l; return v.set(astro.x * k, Math.sin(r), astro.z * k); }

/* ---------- valores de uma hora ---------- */
CICLO.pinta = function (h) { let i = 1; while (FASES[i].h < h) i++; const a = FASES[i - 1], b = FASES[i], t = (h - a.h) / (b.h - a.h), V = CICLO_V, u = this.u;
  for (const k of CICLO_K) { const p = a[k], q = b[k], o = V[k]; for (let j = 0; j < o.length; j++) { const m = Math.sqrt(p[j]) * (1 - t) + Math.sqrt(q[j]) * t; o[j] = m * m; } } // pela raiz: clarear e escurecer parecem uniformes
  this.noite = h > 12 ? suave(17.9, 19.6, h) : 1 - suave(4.5, 6.4, h);
  const S = cicloAstro(this.sol, (h - 6) / 12 * Math.PI, .6032), M = cicloAstro(this.lua, ((h < 12 ? h + 24 : h) - 18.2) / 11.6 * Math.PI, .70), deSol = h > 5.02 && h < 19.25, solar = h > 5.35 && h < 18.7;
  cicloLuz(this.alvo, solar ? S : M); this.luzQ = Math.hypot(...V.luz) / 1.7320508;
  const cl = V.ar.map((v, j) => v / [.2747, .3515, .3663][j]); this.claro = Math.min(1.15, cl[0] * .3 + cl[1] * .55 + cl[2] * .15);
  // brilho do ar: segue o sol de verdade enquanto houver clarão, depois a lua (na troca ele está em zero)
  const g = deSol ? this.sol : this.lua, gy = Math.max(g.y, 0) * .35, n = 1 / Math.hypot(g.x, gy, g.z); u.set([g.x * n, gy * n, g.z * n, .22], 0);
  u.set([...V.larg, V.bruma[0]], 4); u.set([...V.foco, .6 - Math.atan2(S.z, -S.x) / 6.2831853], 8); // a foto do céu foi feita com o sol em u = 0,600 e gira junto com ele: as nuvens passam devagar
  u.set([S.x, S.y, S.z, V.disco[0]], 12); u.set([...V.halo, 0], 16); u.set([M.x, M.y, M.z, V.lua[0]], 20);
  u.set([...V.alto, V.foto[0]], 24); u.set([...V.nuv, 0], 28); u.set([...V.som, 0], 32);
  u.set(V.luz.map((v, j) => [2.6, 1.95, 1.35][j] * (.7 * v / [5.4, 3.2141, 1.5523][j] + .3 * cl[j])).concat(0), 36);
  u.set([...cl, this.noite], 40); u.set([...V.ar, 1], 48); };

/* ---------- o ar de cada lugar: névoa rasteira e esverdeada no Brejo dos Afogados, um véu de cinza na Mata Queimada ---------- */
CICLO.lugar = function (V) { const c = CAVERNA.em ? 1e9 : 0, p = J.pos, b = c ? 0 : naBrejo(p.x, p.z) * suave(22, 9, p.y), q = c ? 0 : naQueimada(p.x, p.z), k = this.lug ||= { b, q }; if (Math.abs(k.b - b) + Math.abs(k.q - q) > .6 && this.forca) { k.b = b; k.q = q; } k.b += (b - k.b) * .015; k.q += (q - k.q) * .015; if (k.b + k.q < .004) return; const t = [lerp(1, .90, k.b) * lerp(1, 1.05, k.q), lerp(1, 1.0, k.b) * lerp(1, .985, k.q), lerp(1, .84, k.b) * lerp(1, .93, k.q)];
  this.u[7] *= 1 + 2.3 * k.b + .3 * k.q; for (let i = 0; i < 3; i++) { V.ar[i] *= t[i]; this.u[48 + i] = V.ar[i]; } V.perto[0] *= lerp(1, .52, k.b) * lerp(1, .8, k.q); this.luzQ *= 1 - .30 * k.b; this.u[35] = k.b * .92; };

/* ---------- todo quadro, chamado por quadroLuz ---------- */
CICLO.quadro = function () { const s = J.s, D = DADOS.ciclo, dt = lim(J.t - this.t, 0, .1); this.t = J.t; // J.t só anda com o jogo correndo: na pausa o relógio para
  const deDia = s.hora >= D.amanhece && s.hora < D.anoitece, horas = D.anoitece - D.amanhece; s.hora = (s.hora + dt * this.veloz * (deDia ? horas / D.dia : (24 - horas) / D.noite) / 60) % 24;
  const h = s.hora, pulo = this.forca || Math.abs(h - this.h) > .15; this.h = h; this.pinta(h); const V = CICLO_V, S = J.camSub; this.lugar(V);
  sol.color.setRGB(...V.luz.map(v => v / (this.luzQ || 1))); sol.intensity = this.luzQ; LUZ.hemi.color.setRGB(...V.ceu); LUZ.hemi.groundColor.setRGB(...V.chao); LUZ.hemi.intensity = V.hemi[0]; rend.toneMappingExposure = (1 + .5 * this.noite) * J.brilho; // de noite a vista se acostuma
  if (S) { const k = lerp(.13, 1, Math.min(1, this.claro)); cena.fog.color.set('#1c4f5a').multiplyScalar(k); cena.background?.copy(cena.fog.color); this.u.set(cena.fog.color.toArray(), 48); } else { cena.fog.color.setRGB(...V.ar); cena.fog.near = V.perto[0]; }
  // a luz muda de direção em passinhos, e só junto com um mapa de sombra novo
  if (pulo || DIR_SOL.angleTo(this.alvo) > .0011) { if (pulo || !this.arv || DIR_SOL.angleTo(this.arv) > .03) { (this.arv ||= new THREE.Vector3()).copy(this.alvo); NAT.ref.a = 9; } /* refaz a lista de árvores que lançam sombra na tela */ DIR_SOL.copy(this.alvo); LUZ.gira(); LEVEZA.par = 0; }
  this.mistura(pulo); this.estrelas(); this.som(dt, S); this.relogio(); this.forca = false; };
// entrada na partida (chamada por ordemDeDesenho, em leveza.js): partida antiga e nova começam às 9 da manhã
CICLO.entra = function () { if (!Number.isFinite(J.s.hora)) J.s.hora = DADOS.ciclo.inicio; J.s.hora = (J.s.hora % 24 + 24) % 24; this.forca = true; this.t = J.t; this.veloz = 1;
  if (!this.tingiu) { this.tingiu = true; const tinge = m => { m.uniforms.uAr = { value: this.u }; m.fragmentShader = 'uniform vec4 uAr[13];\n' + m.fragmentShader.replace('gl_FragColor = vec4( vCor.rgb', 'gl_FragColor = vec4( vCor.rgb * min( uAr[10].rgb + .02, 1. )').replace('gl_FragColor = vec4( c, a );', 'gl_FragColor = vec4( c * min( uAr[10].rgb * 1.15, 1. ), a );'); }; // poeira e névoa do covil não recebem luz: seguem a claridade
    cena.traverse(o => { const m = o.material; if (m?.uniforms && (m === PARTIC.o.material || m.uniforms.luta)) tinge(m); }); }
  this.quadro(); };

/* ---------- luz ambiente ---------- */
CICLO.prontos = function (faz) { const p = new T.PMREMGenerator(rend), dim = p._setSize; p._setSize = function () { dim.call(this, 128); }; // 128 em vez de 256: os seis juntos gastam pouca memória
  const v = this.ceus = AMBIENTES.map(h => { this.pinta(h); return p.fromScene(faz(CICLO_V, this.u), 0, .1, 900); }); p.dispose(); const t = v[0].texture;
  const r = this.amb = new T.WebGLRenderTarget(v[0].width, v[0].height, { type: t.type, format: t.format, magFilter: T.LinearFilter, minFilter: T.LinearFilter, generateMipmaps: false, depthBuffer: false }); r.texture.mapping = t.mapping; r.texture.name = 'PMREM.cubeUv'; cena.environment = r.texture;
  this.fase = imgFase('uniform sampler2D a, b; uniform float w, g; varying vec2 vUv; void main() { gl_FragColor = vec4( mix( texture2D( a, vUv ).rgb, texture2D( b, vUv ).rgb, w ) * g, 1.0 ); }', { a: { value: null }, b: { value: null }, w: { value: 0 }, g: { value: 1 } });
  this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), this.fase); this.quad.frustumCulled = false; this.camQ = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.forca = true; };
CICLO.mistura = function (ja) { const h = J.s.hora; let i = 1; while (AMB_HORAS[i][0] < h) i++; const [ha, a] = AMB_HORAS[i - 1], [hb, b] = AMB_HORAS[i]; let w = a === b ? 0 : (h - ha) / (hb - ha); w = AMBIENTES[a] > 18 && AMBIENTES[b] < 12 || a === 5 ? w * w : b >= 4 ? 1 - (1 - w) ** 2 : w; // para a noite: escurece primeiro
  const g = CICLO_V.amb[0], m = a * 10 + b + w; if (!ja && Math.abs(m - this.mAnt) < .004 && Math.abs(g / this.gAnt - 1) < .004) return; this.mAnt = m; this.gAnt = g; const U = this.fase.uniforms, antes = rend.getRenderTarget(); U.a.value = this.ceus[a].texture; U.b.value = this.ceus[b].texture; U.w.value = w; U.g.value = g; rend.setRenderTarget(this.amb); rend.render(this.quad, this.camQ); rend.setRenderTarget(antes); };

/* ---------- estrelas: pontos macios presos ao céu, um só desenho, só de noite ---------- */
CICLO.criaEstrelas = function () { const n = 1100, r = semente(77), p = [], d = [], q = new T.Vector3(), eixo = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(.55, .5, .67).normalize());
  for (let i = 0; i < n; i++) { const a = r() * 6.28318, faixa = i % 5 < 2, y = faixa ? (r() + r() + r() - 1.5) * .22 : r() * 2 - 1, s = Math.sqrt(1 - y * y); q.set(Math.cos(a) * s, y, Math.sin(a) * s); if (faixa) q.applyQuaternion(eixo); p.push(q.x * 396, q.y * 396, q.z * 396); const g = r(); d.push(faixa ? .10 + .30 * g ** 3 : .16 + 1.05 * g ** 6, r() * 6.283, r()); } // duas em cada cinco formam uma faixa rala, a Via Láctea
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('aDado', new T.Float32BufferAttribute(d, 3));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uAr: { value: this.u }, uCeu: { value: NAT.t.ceu }, uSerra: { value: NAT.t.serra }, uTempo: NAT.tempo, est: { value: 0 }, alt: { value: 600 }, pisca: { value: J.calmo ? 0 : 1 } },
    vertexShader: `attribute vec3 aDado; varying vec3 vCor; uniform sampler2D uCeu, uSerra; uniform float uTempo, est, alt, pisca; uniform vec4 uAr[13]; ${CICLO_CEU}
      void main() { vec3 d = normalize( mat3( modelMatrix ) * position ); float gr = asin( clamp( d.y, -1.0, 1.0 ) ) * 57.29578, u = atan( d.z, -d.x ) / 6.2831853;
        float f = est * aDado.x * smoothstep( 5.0, 24.0, gr ); if ( gr > 0.0 ) { vec2 q = vec2( u + uAr[2].w, min( gr / 90.0, .98 ) ); f *= 1.0 - ceuNuvem( textureLod( uCeu, q, 2.0 ), q ); } if ( gr < 14.8 ) f *= 1.0 - textureLod( uSerra, vec2( u + .53, gr / 15.0 ), 1.0 ).a;
        f *= 1.0 - .22 * pisca * sin( uTempo * ( 1.1 + aDado.z * 1.4 ) + aDado.y ) * smoothstep( 70.0, 20.0, gr ); f *= 1.0 - smoothstep( .990, .9995, dot( d, uAr[5].xyz ) );
        vCor = mix( vec3( .72, .84, 1.15 ), vec3( 1.1, .92, .74 ), aDado.z * aDado.z ) * f; gl_Position = projectionMatrix * viewMatrix * vec4( ( modelMatrix * vec4( position, 1.0 ) ).xyz, 1.0 ); gl_PointSize = max( 2.4, alt * .0042 ) * ( .85 + .5 * aDado.x ); if ( f < .01 ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); }`,
    fragmentShader: `varying vec3 vCor; void main() { float r = length( gl_PointCoord - .5 ) * 2.0, a = 1.0 - smoothstep( .0, 1.0, r ); gl_FragColor = vec4( vCor * a * a, 1.0 );
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const o = this.pts = new T.Points(g, m); o.frustumCulled = false; o.renderOrder = -1; o.visible = false; MUNDO.ceu.add(o); };
CICLO.estrelas = function () { const o = this.pts, e = CICLO_V.est[0]; o.visible = e > .02; if (!o.visible) return; o.material.uniforms.est.value = e; o.material.uniforms.alt.value = rend.domElement.height; o.quaternion.setFromAxisAngle(this.polo ||= new T.Vector3(0, .5673, -.8235), -J.s.hora / 24 * 6.28318); };

/* ---------- sons: pássaros de dia, grilos e coruja de noite ---------- */
CICLO.som = function (dt, sub) { const c = SOM.ctx; if (!c) return; if (!this.gri) { // um trecho de grilos gravado uma vez e repetido
    const sr = c.sampleRate, n = sr * 4, b = c.createBuffer(1, n, sr), d = b.getChannelData(0); for (const [f, cada, fase, v] of [[4150, .5, 0, 1], [4620, .571428, .21, .6], [3880, .8, .43, .45]]) for (let t0 = fase; t0 < 3.85; t0 += cada) for (let k = 0; k < 3; k++) { const i0 = (t0 + k * .042) * sr | 0, m = .030 * sr | 0; for (let i = 0; i < m && i0 + i < n; i++) d[i0 + i] += Math.sin(6.28318 * f * i / sr) * Math.sin(Math.PI * i / m) ** 2 * v * .5; }
    const s = c.createBufferSource(), g = this.gri = c.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g).connect(SOM.m); s.start(); }
  this.gri.gain.value = sub ? 0 : .030 * suave(.35, 1, this.noite); if (this.noite > .8 && !sub && (this.coruja = (this.coruja ?? 6) - dt) < 0) { this.coruja = 16 + Math.random() * 26; const f = 330 + Math.random() * 50, v = .022 + Math.random() * .03; for (const [q, d, m] of [[0, .20, 1], [.42, .16, 1.02], [.66, .75, 1.05]]) { SOM.tom(f * m, d, v, f * m * .93, 'sine', q); SOM.tom(f * m * 2, d * .8, v * .12, f * m * 1.86, 'sine', q); } } };
CICLO.calado = function () { return Math.random() < this.noite * 1.2; }; // de noite os pássaros param

/* ---------- mostrador da hora e botões de teste ---------- */
CICLO.relogio = function () { let e = this.el; if (!e) { e = this.el = document.createElement('span'); e.id = 'hora'; e.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><g class="s"><circle cx="12" cy="12" r="4.600"/><path d="M12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M5 5l1.700 1.700M17.300 17.300L19 19M19 5l-1.700 1.700M6.700 17.300L5 19"/></g><path class="l" d="M19.500 14.500A8.500 8.500 0 1 1 10 4a7 7 0 0 0 9.500 10.500z"/></svg><b></b>'; document.getElementById('rosa').append(e); }
  const t = Math.floor(J.s.hora) + 'h', n = J.s.hora >= 18.5 || J.s.hora < 5.5; if (this.txt !== t + n) { this.txt = t + n; e.lastChild.textContent = t; e.classList.toggle('noite', n); e.title = n ? 'Noite' : 'Dia'; } };
CICLO.botoes = () => '<h3>Hora do dia</h3><div class="itens">' + [['Amanhecer', 6.2], ['Manhã', 9], ['Meio-dia', 12], ['Tarde', 15.5], ['Pôr do sol', 17.7], ['Crepúsculo', 18.7], ['Noite', 22]].map(([n, h]) => `<button data-hora="${h}">${n}</button>`).join('') + `<button data-tempo="1">Tempo: ${CICLO.veloz === 1 ? 'normal' : CICLO.veloz + '× mais rápido'}</button></div>`;
document.addEventListener('click', e => { const d = e.target.closest?.('button')?.dataset; if (!d) return; if (d.hora) { J.s.hora = +d.hora; CICLO.forca = true; fecha(); } if (d.tempo) { const o = [1, 10, 40]; CICLO.veloz = o[(o.indexOf(CICLO.veloz) + 1) % 3]; abre('teste'); } });
