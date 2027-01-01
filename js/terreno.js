// ALFFA · forma do terreno, colisão e mapa. Define a jogabilidade: não mudar posições aqui.
const MUNDO = { setores: [], frutas: [], baus: [], fogos: [], agua: null };
const CAVERNA = { em: null }; // dentro de uma caverna (cavernas.js), chão, água, paredes e colisores vêm dela, não do mundo
const dentroPredio = (x, z) => (x > 3.5 && x < 17.5 && z > -40 && z < -29) || (x > -13 && x < -2 && z > -40 && z < -29) || x < -1700 && !CAVERNA.em && CIDADE.dentro(x, z);
/* ---------- forma do terreno ---------- */
// A região central (|x| e |z| até CENTRO) vem da fórmula antiga e NÃO muda. Em volta dela ficam as quatro regiões de js/regioes/,
// costuradas aqui: relevo de cada uma, locais, trilhas, águas em vários níveis e a encosta que fecha o mundo. Guia: GUIA-REGIOES.md
const CENTRO = 165, COSTURA = 200; // entre os dois, a fórmula antiga vira a nova aos poucos
const PR = [[-200,-32],[-180,-30],[-125,-25],[-90,-32],[-60,-42],[-40,-45],[-22,-43],[0,-34],[25,-29],[75,-28],[95,-33],[115,-42],[140,-45],[165,-38],[185,-31],[200,-30]];
const rioX = z => { for (let i = 1; i < PR.length; i++) if (z < PR[i][0]) return lerp(PR[i-1][1], PR[i][1], suave(PR[i-1][0], PR[i][0], z)); return -30; }; // eixo do rio na região central
const trilhasVelhas = (x, z) => Math.min(Math.abs(x - 1 - Math.sin(z * .06)), Math.abs(z + 24 - 1.6 * Math.sin(x * .07)), Math.abs(z - 79 - 1.4 * Math.sin(x * .08)));
const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const ruido = (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = suave(0, 1, x - a), v = suave(0, 1, y - b); return lerp(lerp(hash(a, b), hash(a+1, b), u), lerp(hash(a, b+1), hash(a+1, b+1), u), v); };
const ondas = (x, z) => 1 + ruido(x / 34 + 50, z / 34 + 50) * 3.4 + ruido(x / 11 + 9, z / 11 + 9) * .7; // ondulação comum a todo o mundo: 1 a 5 m
const LOCAIS0 = DADOS.locais.slice(); // os seis locais da região central (as regiões acrescentam os delas depois)
function alturaCentro(x, z) {
  let h = ondas(x, z);
  for (const l of LOCAIS0) { const d = Math.hypot(x - l.x, z - l.z), R = l.r + (l.id === 'vila' ? 6 : 2); if (d < R + 14) h = lerp(1.4, h, suave(R, R + 14, d)); }
  h = lerp(1.35, h, suave(1.5, 9, trilhasVelhas(x, z)) * .8 + .2);
  const dr = Math.abs(x - rioX(z)); return lerp(-3.1 + suave(0, 6, dr) * 1.2, h, suave(4.5, 11.5, dr));
}

/* ---------- contorno do mundo ---------- */
// pontos do pé da serra, no sentido horário a partir do noroeste; a curva passa por eles. Ao nordeste a serra entra fundo e abraça o Covil do Alfa
const CONTORNO = [[-150,-300],[-122,-346],[-66,-368],[-10,-346],[40,-364],[94,-342],[124,-300],[102,-256],[126,-214],[158,-194],[184,-178],[188,-150],[204,-112],[240,-120],[286,-156],[334,-138],[364,-84],[346,-30],[368,20],[344,70],[364,122],[330,170],[288,160],[252,172],[214,190],[202,222],[186,262],[160,310],[116,326],[90,360],[30,370],[-24,342],[-72,362],[-132,352],[-172,308],[-202,286],[-206,256],[-250,236],[-290,252],[-336,210],[-350,152],[-304,104],[-352,58],[-372,-14],[-330,-62],[-354,-124],[-316,-176],[-262,-178],[-222,-190],[-188,-206],[-176,-240],[-190,-268]];
// O Nordeste abriu a serra em dois lugares: ao sul do desmoronamento do Posto da Serra e atrás da lagoa alta do Leste. Entre os dois sobrou uma ilha de serra, que
// continua fechando o Covil do Alfa por trás. Fora desses trechos vale a curva de CONTORNO, ponto por ponto.
const CONTORNO_NE = [[124,-300],[131,-286],[148,-287],[165,-302],[168,-332],[155,-362],[170,-396],[206,-418],[240,-446],[282,-452],[314,-432],[348,-444],[390,-451],[424,-427],[438,-388],[456,-348],[448,-304],[422,-275],[428,-238],[410,-204],[384,-178],[374,-142],[374,-110],[364,-84]], ILHA_NE = [[286,-156],[307,-170],[302,-195],[266,-210],[230,-223],[194,-224],[160,-238],[130,-245],[114,-232],[126,-214]];
// Os Campos do Abismo abriram a serra do oeste em três lugares: ao norte (atrás da lagoa alta), no meio (o campo do riacho) e ao sul (além do pouso). Entre eles sobraram
// duas ilhas de serra, com a face de cá igual à de antes: a da cachoeira e a da Caverna dos Ecos.
const CONTORNO_OE = [[-290,252],[-318,276],[-362,292],[-410,286],[-462,302],[-520,306],[-566,280],[-574,210],[-566,130],[-578,50],[-570,-30],[-576,-110],[-566,-190],[-576,-270],[-568,-340],[-560,-392],[-512,-424],[-450,-412],[-392,-428],[-330,-412],[-272,-420],[-226,-402],[-206,-364],[-222,-326],[-240,-276],[-236,-226],[-262,-178]];
const ILHAS_OE = [[[-316,-176],[-336,-192],[-370,-184],[-394,-148],[-396,-104],[-376,-66],[-350,-50],[-330,-62]], [[-352,58],[-380,64],[-396,100],[-398,150],[-384,194],[-360,216],[-336,210]]];
function aneisDoMundo() { const V = curvaPor(CONTORNO, 9, true), i = (x, z) => V.findIndex(p => p[0] === x && p[1] === z), A = i(124, -300), B = i(126, -214), C = i(286, -156), D = i(364, -84), E = i(-290, 252), F = i(-262, -178), ilha = (a, b, I) => [...V.slice(a, b), ...curvaPor(I, 9).slice(0, -1)];
  return [[...V.slice(D, E), ...curvaPor(CONTORNO_OE, 9).slice(0, -1), ...V.slice(F), ...V.slice(0, A), ...curvaPor(CONTORNO_NE, 9).slice(0, -1)], ilha(B, C, ILHA_NE), ilha(i(-330, -62), i(-316, -176), ILHAS_OE[0]), ilha(i(-336, 210), i(-352, 58), ILHAS_OE[1])]; }
/* ---------- o cânion ---------- */
// Corre de norte a sul: para cada z há um eixo (x) e uma meia largura. As paredes descem em degraus de rocha até um leito de pedras. Quem cai morre (jogo.js); quem está do lado
// de cá não passa para o de lá, nem pela ponte: um desabamento fecha a saída (regioes/poente.js). dentro(x, z): metros para dentro da beira, negativo fora
const CANION = { P: [[-470,-540,24],[-486,-470,25],[-500,-400,27],[-484,-330,29],[-506,-255,27],[-522,-175,30],[-503,-95,27],[-508,-40,24],[-511,-10,23.5],[-514,22,24],[-522,85,28],[-502,155,31],[-512,225,27],[-498,295,27],[-508,360,25],[-500,640,25]], FUNDO: -41,
  tab() { const t = this.T = { x: new Float32Array(1201), m: new Float32Array(1201) }, C = curvaPor(this.P, 4); let k = 1; for (let i = 0; i <= 1200; i++) { const z = i - 540; while (k < C.length - 1 && C[k][1] < z) k++; const f = lim((z - C[k - 1][1]) / (C[k][1] - C[k - 1][1]), 0, 1); t.x[i] = lerp(C[k - 1][0], C[k][0], f); t.m[i] = lerp(C[k - 1][2], C[k][2], f); } return t; },
  le(k, z) { const t = (this.T || this.tab())[k], v = lim(z + 540, 0, 1199.99), i = v | 0; return lerp(t[i], t[i + 1], v - i); }, eixo(z) { return this.le('x', z); }, meia(z) { return this.le('m', z); },
  lado(z, s) { return this.meia(z) + (ruido(z / 8.5 + s * 31, s * 7 + 4) - .5) * 6.5 * suave(7, 20, Math.abs(z - PONTE.z)) + (ruido(z / 2.7 + s * 13, 2) - .5) * 1.2; }, // meia largura de um lado, com reentrâncias; lisa junto à ponte
  FIM: 330, // dali para o sul o cânion acaba dentro da serra
  dentro(x, z) { if (x > -440 || CAVERNA.em) return -99; if (x < VASTAS.X) return VASTAS.dentro(x, z); if (z > this.FIM) return -99; const d = x - this.eixo(z); return Math.abs(d) > 42 ? 42 - Math.abs(d) - 8 : this.lado(z, d < 0 ? -1 : 1) - Math.abs(d) - 60 * suave(this.FIM - 22, this.FIM, z); },
  // o mesmo, contando também a parede nua do Degrau das Terras Vastas: onde não nasce nada
  nu(x, z) { return x < VASTAS.X ? Math.max(this.dentro(x, z), CAVERNA.em ? -99 : VASTAS.face(x, z)) : this.dentro(x, z); },
  corta(h, x, z) { if (x < VASTAS.X) return VASTAS.corta(h, x, z); const s = this.dentro(x, z); return s <= 0 ? h : this.perfil(h, x, z, s, this.FUNDO); },
  perfil(h, x, z, s, FUNDO) { const q = s + (ruido(x / 12 + 4, z / 12) - .5) * 5 * suave(.5, 4, s), f = suave(0, 1.9, q) * .37 + suave(2.8, 4.8, q) * .35 + suave(5.8, 7.8, q) * .23 + suave(8, 15, q) * .05;
    return lerp(h, FUNDO + 3.2 * ruido(x / 7, z / 7) + 1.4 * ruido(x / 2.6, z / 2.6), f) + (ruido(x / 3.1, z / 3.1 + 7) - .5) * 1.5 * suave(1.5, 4, s); },
  // caiu: o corpo está bem abaixo da beira
  caiu(p) { if (p.x < VASTAS.X) return !CAVERNA.em && VASTAS.caiu(p); return p.x < -440 && !CAVERNA.em && this.dentro(p.x, p.z) > 1 && p.y < altura(this.eixo(p.z) + this.meia(p.z) + 8, p.z) - 6.5; },
  fundoEm(p) { return p.x < VASTAS.X ? VASTAS.qual(p.x, p.z).FUNDO : this.FUNDO; },
  // em cima de uma das pontes de rocha
  naPonte(x, z) { for (const P of PONTES) { const s = x - P.x; if (Math.abs(s) < 32 && Math.abs(z - P.z - 1.5 * Math.sin(s / 11 + .6)) < 3.3) return true; } return false; }, base() { return this.FUNDO - .6; }, perto: z => Math.abs(z - PONTE.z),
  // bichos e cavalos não chegam à beira
  afasta(p, m = 3) { if (p.x > -430) return false; if (p.x < VASTAS.X) { const c = VASTAS.beiraD(p.z) - p.x; if (c > -13 && c < 4 && VASTAS.naRampa(p.z) < .5) { p.x += c > -4.5 ? c - 4 : 13 + c; return true; } } /* nem o penhasco */ if (this.dentro(p.x, p.z) <= -m) return false; const C = p.x < VASTAS.X ? VASTAS.qual(p.x, p.z) : this, s = p.x < C.eixo(p.z) ? -1 : 1; p.x = C.eixo(p.z) + s * (C.lado(p.z, s) + m); return true; } };
const PONTE = { x: -511, z: -10 }, PONTES = [PONTE, { x: -1096, z: -62 }]; // pontes naturais de rocha: a do Abismo e a dos Gaviões
/* ---------- Planalto do Sul ---------- */
// O pé da serra que fechava o Sul, de (202, 222) a (-206, 256), virou o pé de uma escarpa: o chão até ali é o mesmo, ponto por ponto (grade BORV, medida até o contorno
// antigo), e em cima dela começa o Planalto, que vai até CONTORNO_PL. Sobe-se por duas gargantas (RAMPAS), a única parte em que o pé da escarpa mudou.
const CONTORNO_PL = [[202,222],[222,240],[260,244],[284,282],[272,326],[302,364],[292,412],[252,438],[256,484],[216,514],[172,504],[138,540],[98,578],[42,566],[0,588],[-56,582],[-94,550],[-146,556],[-196,524],[-202,476],[-248,450],[-276,400],[-260,350],[-276,304],[-248,264],[-206,256]];
const RAMPAS = [ // [x, z, altura] pelo eixo da subida
  [[134,280,-1.6],[146,294,0],[155,307,2.4],[165,322,6.6],[176,337,11.2],[186,353,16],[193,371,21],[190,389,25.4],[180,404,28]],
  [[-150,272,-1.9],[-164,281,-.6],[-177,291,1.8],[-189,305,6],[-198,321,10.8],[-204,339,15.8],[-205,358,20.6],[-196,375,24.8],[-184,388,27.6]]];
function rampaEm(x, z) { if (z < 262 || z > 415 || Math.abs(x) < 125 || Math.abs(x) > 230) return null; const E = MUNDO.rampas ||= RAMPAS.map(r => curvaPor(r, 4)); let m = 40, h = 0; for (const r of E) for (let i = 1; i < r.length; i++) { const [d, t] = distSeg(x, z, r[i - 1], r[i]); if (d < m) { m = d; h = lerp(r[i - 1][2], r[i][2], t); } } return m < 40 ? [m, h] : null; }
// quanto o ponto está dentro da garganta: 1 no leito, 0 no alto das paredes, que se abrem conforme sobem
const naGarganta = (q, x, z) => q ? suave(15 + (ruido(x / 7, z / 7 + 40) - .5) * 5, 6.5, q[0]) : 0;
// quanto o ponto já é Planalto: 0 no chão antigo, 1 do alto da escarpa em diante
function noPlanalto(x, z) { if (z < 215 || z > LADO - MEIOZ) return 0; const D = -leGrade(BORV, NB, 7, x, z); if (D <= 2) return 0; return suave(2, 10.5 + ruido(x / 17 + 8, z / 17) * 7, D) * suave(3, 12, leGrade(BORN, NB, 7, x, z) + D); }
// 0 a 1: quanto o ponto é parede de pedra da escarpa ou das gargantas (p: noPlanalto, g: naGarganta)
const paredePlanalto = (p, g) => p <= 0 ? 0 : Math.max(4 * p * (1 - p) * (1 - g), suave(.02, .35, g) * suave(.98, .6, g) * p);
function aneisDoPlanalto(V) { const F = V[0], i = (x, z) => F.findIndex(p => p[0] === x && p[1] === z), a = i(202, 222), b = i(-206, 256); return [[...F.slice(0, a), ...curvaPor(CONTORNO_PL, 9).slice(0, -1), ...F.slice(b)], ...V.slice(1)]; }
// A Mata do Duelo (sudoeste) é um contorno à parte, somado aos outros: onde ele entra nos Campos do Abismo (ao norte) e no Planalto (a leste) a serra se abre em passagem
const CONTORNO_SO = [[-404,262],[-360,262],[-352,300],[-322,332],[-306,366],[-300,398],[-262,404],[-228,408],[-224,440],[-262,446],[-298,456],[-300,492],[-272,520],[-250,552],[-226,588],[-206,618],[-200,650],[-222,680],[-258,682],[-300,680],[-350,672],[-414,684],[-476,674],[-534,684],[-592,668],[-636,636],[-671,592],[-684,530],[-671,474],[-684,416],[-664,366],[-616,344],[-566,352],[-516,340],[-466,350],[-428,334],[-408,304]];
// O Sudeste é outro contorno à parte, na mesma grade BORS: entra-se pelas Terras do Lago (ao norte) e descendo do Planalto (a oeste)
const CONTORNO_SE = [[316,134],[336,112],[370,112],[410,128],[456,118],[510,134],[556,168],[584,224],[576,288],[590,350],[582,414],[592,480],[580,544],[590,608],[560,668],[504,712],[440,704],[380,722],[316,704],[272,652],[258,588],[288,534],[318,490],[326,452],[300,438],[264,420],[258,392],[284,374],[316,392],[340,370],[326,324],[312,282],[318,236],[338,200],[330,172],[310,158]];
const naSudeste = (x, z) => x < 220 || z < 90 ? 0 : suave(-12, 10, leGrade(BORS, NB, 7, x, z)); // 0 a 1: quanto o chão já é o do Sudeste
// O Brejo dos Afogados fecha o sul: entra-se pela Mata do Duelo (a oeste), pela descida do Planalto (ao norte) e pelo Lago Sem Fim (a leste); da Várzea, só por baixo da terra (cavernas.js)
const CONTORNO_BR = [[-234,610],[-204,596],[-160,606],[-110,596],[-64,622],[-50,592],[-48,562],[-10,562],[-8,594],[12,618],[60,606],[108,610],[146,574],[182,540],[220,548],[240,588],[262,606],[298,614],[300,654],[266,680],[282,722],[326,752],[344,800],[318,844],[264,862],[208,852],[150,872],[88,862],[28,878],[-34,864],[-98,878],[-160,862],[-222,870],[-276,846],[-298,800],[-280,756],[-246,728],[-222,700],[-200,676],[-238,650]];
// A Mata Queimada fica além da serra do leste: entra-se pelas Terras do Lago, pelos Campos do Levante e pelo Lago Sem Fim. Estes dois usam a grade BORT, para não se misturarem com os vizinhos
const CONTORNO_QU = [[428,-322],[470,-336],[512,-374],[546,-416],[602,-428],[654,-400],[688,-344],[678,-284],[694,-222],[684,-160],[698,-98],[686,-38],[696,22],[672,76],[630,98],[588,96],[546,108],[534,148],[488,150],[480,108],[436,98],[400,72],[392,26],[384,-8],[338,-16],[336,-58],[390,-70],[408,-110],[416,-150],[442,-196],[462,-236],[456,-272],[424,-284]];
const naBrejo = (x, z) => z < 540 || x < -330 || x > 370 ? 0 : suave(-12, 10, leGrade(BORT, NB, 7, x, z)), naQueimada = (x, z) => x < 310 || z > 180 ? 0 : suave(-12, 10, leGrade(BORT, NB, 7, x, z)); // 0 a 1
const naAba = (x, z) => Math.max(x < 0 ? naSudoeste(x, z) : naSudeste(x, z), naBrejo(x, z)); // qualquer um deles
const naSudoeste = (x, z) => x > -80 || z < 240 ? 0 : suave(-12, 10, leGrade(BORS, NB, 7, x, z)); // 0 a 1: quanto o chão já é o da Mata do Duelo
function curvaPor(P, passo, fecha) { const o = [], n = P.length, k = i => fecha ? P[(i + n) % n] : P[lim(i, 0, n - 1)]; // Catmull-Rom; interpola também os números além de x e z
  for (let i = 0; i < (fecha ? n : n - 1); i++) { const [a, b, c, d] = [k(i - 1), k(i), k(i + 1), k(i + 2)], m = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / passo)); for (let q = 0; q < m; q++) { const t = q / m; o.push(b.map((_, e) => e < 2 ? .5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t) : lerp(b[e], c[e], t))); } }
  if (!fecha) o.push(P[n - 1].slice()); return o; }
const distSeg = (x, z, a, b) => { const ux = b[0] - a[0], uz = b[1] - a[1], q = ux * ux + uz * uz, t = q ? lim(((x - a[0]) * ux + (z - a[1]) * uz) / q, 0, 1) : 0; return [Math.hypot(x - a[0] - ux * t, z - a[1] - uz * t), t]; };
// distância com sinal até um contorno fechado: positiva por dentro
function distPoligono(x, z, P) { let m = 1e9, dentro = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[j], b = P[i], ux = b[0] - a[0], uz = b[1] - a[1], q = ux * ux + uz * uz, t = q ? lim(((x - a[0]) * ux + (z - a[1]) * uz) / q, 0, 1) : 0, X = x - a[0] - ux * t, Z = z - a[1] - uz * t, d = X * X + Z * Z; if (d < m) m = d; if ((a[1] > z) !== (b[1] > z) && x < ux * (z - a[1]) / uz + a[0]) dentro = !dentro; } return Math.sqrt(m) * (dentro ? 1 : -1); }
// a mesma conta para o contorno do mundo inteiro (anel de fora e ilha de serra), em blocos de 8 trechos: só mede os que podem estar mais perto que o melhor já achado
function distContorno(x, z, V = MUNDO) { const L = V.blocos ||= V.contorno.flatMap(P => { const o = []; for (let i = 0; i < P.length; i += 8) { const s = []; for (let k = i; k < Math.min(P.length, i + 8); k++) s.push(...P[(k + P.length - 1) % P.length].slice(0, 2), ...P[k].slice(0, 2)); const X = s.filter((_, q) => !(q & 1)), Z = s.filter((_, q) => q & 1); o.push({ s: new Float64Array(s), x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z) }); } return o; });
  let m = 1e9, dentro = false; const mede = b => { const s = b.s; for (let i = 0; i < s.length; i += 4) { const ux = s[i + 2] - s[i], uz = s[i + 3] - s[i + 1], q = ux * ux + uz * uz; let t = q ? ((x - s[i]) * ux + (z - s[i + 1]) * uz) / q : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; const X = x - s[i] - ux * t, Z = z - s[i + 1] - uz * t, d = X * X + Z * Z; if (d < m) { m = d; V.u = b; } } }; if (V.u) mede(V.u);
  for (let k = 0; k < L.length; k++) { const b = L[k], dx = x < b.x0 ? b.x0 - x : x > b.x1 ? x - b.x1 : 0, dz = z < b.z0 ? b.z0 - z : z > b.z1 ? z - b.z1 : 0; if (dx * dx + dz * dz < m) mede(b); if (dz === 0 && x <= b.x1) { const s = b.s; for (let i = 0; i < s.length; i += 4) if ((s[i + 1] > z) !== (s[i + 3] > z) && x < (s[i + 2] - s[i]) * (z - s[i + 1]) / (s[i + 3] - s[i + 1]) + s[i]) dentro = !dentro; } } return Math.sqrt(m) * (dentro ? 1 : -1); }
const NB = LADOX / 7, NBZ = LADO / 7, NVB = (NB + 1) * (NBZ + 1), BOR = new Float32Array(NVB), BORV = new Float32Array(NVB), BORN = new Float32Array(NVB), BORS = new Float32Array(NVB), BORT = new Float32Array(NVB), BORU = new Float32Array(NVB) /* até o contorno das Terras Vastas */; // BORS: até o contorno da Mata do Duelo. grade de 7 m. BORV: até o contorno de antes do Planalto; BORN: até a serra de fora; BOR: a que vale para quem anda
const leGrade = (G, n, p, x, z) => { const u = lim((x + MEIO) / p, 0, n - .001), v = lim((z + MEIOZ) / p, 0, LADO / p - .001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * (n + 1) + i; return (G[k] * (1 - a) + G[k + 1] * a) * (1 - b) + (G[k + n + 1] * (1 - a) + G[k + n + 2] * a) * b; };
const borda = (x, z) => CAVERNA.em ? 50 : leGrade(BOR, NB, 7, x, z); // metros até o pé da serra que fecha o mundo: positivo dentro, negativo na encosta
const LIMITE = -6; // até onde o corpo chega na encosta (dali em diante ela já é um paredão)
const muroSerra = (b, x, z) => b > 12 ? 0 : suave(12, -4, b) * (2.2 + ruido(x / 9 + 3, z / 9) * 2) + suave(.5, -14, b) * (17 + ruido(x / 26, z / 26 + 7) * 15) + suave(-10, -40, b) * 13 + (b < -3 ? (ruido(x / 5, z / 5) - .5) * 3.4 * suave(-3, -12, b) : 0);

/* ---------- grades do mundo, preenchidas por montaMundo() ---------- */
const PASSO = 1.75, NS = LADOX / PASSO, NSZ = LADO / PASSO /* a grade é mais comprida de oeste a leste */, NV = (NS + 1) * (NSZ + 1);
const ALT = new Float32Array(NV);              // altura do chão em cada ponto da malha
const NIVP = new Float32Array(NV).fill(-99);   // nível da água mais próxima (até uns 12 m da margem); -99 longe de água
const NIV = new Float32Array(NS * NSZ).fill(-Infinity); // nível da água em cada quadrado que tem água
const TRI = new Float32Array(NV).fill(20), TRS = new Float32Array(NV).fill(9), TRN = new Int8Array(NV * 2); // trilhas novas: distância, distância com sinal e lado
const AGUAS = { corpos: [], cascatas: [], corrente: new Float32Array(NVB).fill(90) }; // corrente: distância até um rio
function altura(x, z) { if (CAVERNA.em) return CAVERNA.chao(x, z); // igual aos triângulos da malha
  const u = lim((x + MEIO) / PASSO, 0, NS - .001), v = lim((z + MEIOZ) / PASSO, 0, NSZ - .001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * (NS + 1) + i;
  const A = ALT[k], B = ALT[k+1], C = ALT[k+NS+1], D = ALT[k+NS+2]; return a + b < 1 ? A + (B - A) * a + (C - A) * b : D + (C - D) * (1 - a) + (B - D) * (1 - b);
}
// altura da superfície da água neste ponto, ou -Infinity. Perto da margem o quadrado pode incluir um pouco de chão seco: há água onde altura(x, z) < nivelAgua(x, z)
const nivelAgua = (x, z) => CAVERNA.em ? CAVERNA.agua(x, z) : NIV[lim((z + MEIOZ) / PASSO | 0, 0, NSZ - 1) * NS + lim((x + MEIO) / PASSO | 0, 0, NS - 1)];
const naAgua = (x, z) => altura(x, z) < nivelAgua(x, z) - .05;
// altura do chão medida a partir da água mais próxima (margem = 0); longe de água, um número grande. Na região central é a própria altura
const nivelPerto = (x, z) => CAVERNA.em ? CAVERNA.agua(x, z) : NIVP[lim(Math.round((z + MEIOZ) / PASSO), 0, NSZ) * (NS + 1) + lim(Math.round((x + MEIO) / PASSO), 0, NS)];
const sobreAgua = (x, z) => altura(x, z) - nivelPerto(x, z);
const trilhas = (x, z) => CAVERNA.em ? 20 : Math.max(Math.abs(x), Math.abs(z)) <= CENTRO ? trilhasVelhas(x, z) : leGrade(TRI, NS, PASSO, x, z); // metros até a trilha mais próxima (no máximo 20)
const distRio = (x, z) => CAVERNA.em ? 90 : Math.max(Math.abs(x), Math.abs(z)) < 150 ? Math.abs(x - rioX(z)) : leGrade(AGUAS.corrente, NB, 7, x, z);

async function montaMundo(respira = () => 0) {
  const R = REGIOES.lista, N1 = NS + 1, X = i => i * PASSO - MEIO, Z = j => j * PASSO - MEIOZ; { const V = aneisDoMundo(); MUNDO.antigo = { contorno: V }; MUNDO.contorno = aneisDoPlanalto(V); MUNDO.sudoeste = { contorno: [curvaPor(CONTORNO_SO, 9, true)] }; MUNDO.sudeste = { contorno: [curvaPor(CONTORNO_SE, 9, true)] }; MUNDO.brejo = { contorno: [curvaPor(CONTORNO_BR, 9, true)] }; MUNDO.queimada = { contorno: [curvaPor(CONTORNO_QU, 9, true)] }; MUNDO.vastas = { contorno: [curvaPor(CONTORNO_VA, 9, true)] }; }
  for (let j = 0; j <= NBZ; j++) for (let i = 0; i <= NB; i++) { const x = i * 7 - MEIO, z = j * 7 - MEIOZ; const k = j * (NB + 1) + i, r = (ruido(x / 24 + 5, z / 24 + 70) - .5) * 13; { const u = BORU[k] = x < -520 ? distContorno(x, z, MUNDO.vastas) + r : -99; if (x < -745) { BORV[k] = BORN[k] = -60; BORS[k] = BORT[k] = -99; BOR[k] = Math.max(-60, u); continue; } } const v = BORV[k] = distContorno(x, z, MUNDO.antigo) + r, n = BORN[k] = z < 180 ? v : distContorno(x, z) + r;
    // na escarpa a borda fica rasa (-5,5): não é parede, quem segura o corpo é a inclinação. Dali em diante conta a partir da beira do Planalto
    if (v >= 0 || z < 180) BOR[k] = v; else BOR[k] = Math.min(n, Math.max(-5.5, v, -v - 24)); const q = rampaEm(x, z); if (q) BOR[k] = Math.max(BOR[k], Math.min(n, 17 - q[0])); const s = BORS[k] = x > 200 && z > 60 ? distContorno(x, z, MUNDO.sudeste) + r : x > -60 || z < 200 ? -99 : distContorno(x, z, MUNDO.sudoeste) + r; if (s > BOR[k]) BOR[k] = s; const t = BORT[k] = z > 440 ? distContorno(x, z, MUNDO.brejo) + r : x > 240 && z < 260 ? distContorno(x, z, MUNDO.queimada) + r : -99; if (t > BOR[k]) BOR[k] = t; if (BORU[k] > BOR[k]) BOR[k] = BORU[k]; }
  await respira();
  // vértices de um retângulo, para visitar só o que cada trilha, lago ou rio alcança
  const caixa = (x0, x1, z0, z1, f) => { const a = lim(Math.floor((x0 + MEIO) / PASSO), 0, NS), b = lim(Math.ceil((x1 + MEIO) / PASSO), 0, NS), c = lim(Math.floor((z0 + MEIOZ) / PASSO), 0, NSZ), d = lim(Math.ceil((z1 + MEIOZ) / PASSO), 0, NSZ); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) { const x = X(i), z = Z(j); if (Math.abs(x) > CENTRO || Math.abs(z) > CENTRO) f(j * N1 + i, x, z); } };
  const H = ALT, B = new Float32Array(NV); // a altura vai sendo montada no próprio lugar
  for (let j = 0; j <= NSZ; j++) for (let i = 0; i <= NS; i++) { const x = X(i), z = Z(j), k = j * N1 + i, e = Math.max(Math.abs(x), Math.abs(z)); if (e <= CENTRO) { H[k] = alturaCentro(x, z); NIVP[k] = 0; continue; }
    const sul = z > 200, bv = B[k] = sul ? leGrade(BORV, NB, 7, x, z) : borda(x, z); if (bv < -48 && (!sul || leGrade(BORN, NB, 7, x, z) < -48 && leGrade(BORS, NB, 7, x, z) < -48 && leGrade(BORT, NB, 7, x, z) < -48 && leGrade(BORU, NB, 7, x, z) < -48)) { H[k] = 0; continue; } const w = REGIOES.pesos(x, z), h0 = ondas(x, z); let h = 0; for (let r = 0; r < 12; r++) if (w[r] > 0) h += w[r] * (R[r]?.relevo ? R[r].relevo(x, z, h0) : h0); if (sul) { const q = rampaEm(x, z), g = naGarganta(q, x, z); if (g > 0) h = lerp(h, q[1], g); } H[k] = h; }
  await respira();
  const le = (x, z) => leGrade(H, NS, PASSO, x, z);
  // chão plano dos locais novos
  for (const r of R) for (const l of r.locais || []) { if (l.livre) continue; /* o relevo da região já fez o chão deste */ if (l.y === undefined) { let s = 0; for (let a = 0; a < 12; a++) s += le(l.x + Math.cos(a) * l.r * .6, l.z + Math.sin(a) * l.r * .6); l.y = s / 12; } const q = l.r + 2; caixa(l.x - q - 14, l.x + q + 14, l.z - q - 14, l.z + q + 14, (k, x, z) => { const d = Math.hypot(x - l.x, z - l.z); if (d < q + 14) H[k] = lerp(l.y, H[k], suave(q, q + 14, d)); }); }
  // trilhas: seguem o relevo já alisado. Na emenda com a região central começam na altura antiga (1,35)
  { const TY = new Float32Array(NV); for (const r of R) for (const t of r.trilhas || []) { const P = curvaPor(t.pontos, 4), bruto = P.map(([x, z]) => Math.max(Math.abs(x), Math.abs(z)) < CENTRO + 9 ? 1.35 : le(x, z)), y = bruto.map((_, i) => { let s = 0, n = 0; for (let q = -4; q <= 4; q++) if (bruto[i + q] !== undefined) { s += bruto[i + q]; n++; } return Math.max(Math.abs(P[i][0]), Math.abs(P[i][1])) < CENTRO + 9 ? 1.35 : s / n; });
      for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, M = 19; caixa(Math.min(a[0], b[0]) - M, Math.max(a[0], b[0]) + M, Math.min(a[1], b[1]) - M, Math.max(a[1], b[1]) + M, (k, x, z) => { const [d, q] = distSeg(x, z, a, b); if (d < TRI[k]) { TRI[k] = d; const s = (x - a[0]) * nx + (z - a[1]) * nz; TRS[k] = lim(s, -9, 9); TRN[k * 2] = nx * 127; TRN[k * 2 + 1] = nz * 127; TY[k] = lerp(y[i - 1], y[i], q); } }); } }
    for (let k = 0; k < NV; k++) if (TRI[k] < 9) H[k] = lerp(TY[k], H[k], suave(1.5, 9, TRI[k]) * .8 + .2);
    for (let j = 0; j <= NSZ; j++) for (let i = 0; i <= NS; i++) { const x = X(i), z = Z(j), e = Math.max(Math.abs(x), Math.abs(z)); if (e < CENTRO + 9) { const k = j * N1 + i; TRI[k] = Math.min(20, TRI[k], trilhasVelhas(x, z)); } } }
  await respira();
  // águas: para cada ponto, o corpo d'água cuja margem está mais perto (D < 0 = dentro)
  const D = new Float32Array(NV).fill(99), L = new Float32Array(NV), F = new Float32Array(NV), marca = (k, d, n, f) => { if (d < 0 && D[k] < 0 && Math.abs(L[k] - n) < .3) { F[k] = Math.max(F[k], f); D[k] = Math.min(D[k], d); } else if (d < D[k] - 1e-6) { D[k] = d; L[k] = n; F[k] = f; } };
  AGUAS.corpos = [{ tipo: 'rio', id: 'central', pontos: Array.from({ length: 21 }, (_, i) => { const z = -200 + i * 20; return { x: rioX(z), z, n: 0, l: 8.4, f: 3.1 }; }) }, ...R.flatMap(r => (r.aguas || []).map(a => Object.assign(a, { regiao: r.id })))]; AGUAS.cascatas = [];
  for (const a of AGUAS.corpos) { if (a.tipo === 'rio') { // eixo: [x, z, nível, meia largura, fundo]. Num ponto com "cai" o nível muda de uma vez: é uma cascata
      const eixo = a.eixo = []; let tr = []; const fecha = () => { if (tr.length > 1) eixo.push(...curvaPor(tr, 5)); else eixo.push(...tr); tr = []; };
      for (const p of a.pontos) { tr.push([p.x, p.z, p.n, p.l, p.f]); if (p.cai !== undefined) { fecha(); tr = [[p.x, p.z, p.cai, p.l, p.f]]; } } fecha();
      a.pontos.forEach((p, i) => { if (p.cai === undefined) return; const q = a.pontos[i - 1] || p, s = a.pontos[i + 1] || p, dx = s.x - q.x, dz = s.z - q.z, m = Math.hypot(dx, dz) || 1; AGUAS.cascatas.push({ rio: a.id, regiao: a.regiao, x: p.x, z: p.z, dx: dx / m, dz: dz / m, larg: p.l * 2, alto: p.n, baixo: p.cai }); });
      for (let i = 1; i < eixo.length; i++) { const p = eixo[i - 1], q = eixo[i], M = Math.max(p[3], q[3]) + 16; if (p[0] === q[0] && p[1] === q[1]) continue; const x0 = Math.min(p[0], q[0]), x1 = Math.max(p[0], q[0]), z0 = Math.min(p[1], q[1]), z1 = Math.max(p[1], q[1]);
        caixa(x0 - M, x1 + M, z0 - M, z1 + M, (k, x, z) => { const [d, t] = distSeg(x, z, p, q), w = lerp(p[3], q[3], t), s = w - d, f = lerp(p[4], q[4], t); if (s > -16) marca(k, -s, lerp(p[2], q[2], t), f * suave(-.3, Math.min(w, f * 1.7 + 1.2), s)); });
        for (let j = lim(Math.floor((z0 - 60 + MEIOZ) / 7), 0, NBZ); j <= Math.min(NBZ, (z1 + 60 + MEIOZ) / 7); j++) for (let b = lim(Math.floor((x0 - 60 + MEIO) / 7), 0, NB); b <= Math.min(NB, (x1 + 60 + MEIO) / 7); b++) { const k = j * (NB + 1) + b, d = distSeg(b * 7 - MEIO, j * 7 - MEIOZ, p, q)[0]; if (d < AGUAS.corrente[k]) AGUAS.corrente[k] = d; } } }
    else { const P = a.margem = a.contorno ? curvaPor(a.contorno, 6, true) : Array.from({ length: 56 }, (_, i) => { const g = i / 56 * 6.28318, s = a.sem || 1, ir = a.irregular ?? .22, r = 1 + ir * (Math.sin(g * 2 + s * 1.7) * .45 + Math.sin(g * 3 + s * 2.9) * .4 + Math.sin(g * 5 + s * 4.1) * .22), c = Math.cos(g) * a.rx * r, q = Math.sin(g) * a.rz * r, G = a.giro || 0; return [a.x + c * Math.cos(G) - q * Math.sin(G), a.z + c * Math.sin(G) + q * Math.cos(G)]; });
      const xs = P.map(p => p[0]), zs = P.map(p => p[1]); a.x ??= (Math.min(...xs) + Math.max(...xs)) / 2; a.z ??= (Math.min(...zs) + Math.max(...zs)) / 2; caixa(Math.min(...xs) - 16, Math.max(...xs) + 16, Math.min(...zs) - 16, Math.max(...zs) + 16, (k, x, z) => { const s = distPoligono(x, z, P); if (s > -16) marca(k, -s, a.n, a.f * suave(-.3, a.f * (a.rampa || 2.6) + 1.5, s)); }); } }
  for (let k = 0; k < NV; k++) if (D[k] < 16) { if (D[k] < 0) H[k] = L[k] - F[k]; else H[k] = lerp(L[k] + .42, H[k], suave(.4, 10, D[k])); }
  for (const c of AGUAS.cascatas) { const q = Math.max(3.4, c.larg * .5) + 1.4, cx = c.x + c.dx * (q + .6), cz = c.z + c.dz * (q + .6), R1 = q + 2.6; caixa(cx - R1, cx + R1, cz - R1, cz + R1, (k, x, z) => { const s = (x - c.x) * c.dx + (z - c.z) * c.dz, d = Math.hypot(x - cx, z - cz); if (s > .4 && d < R1) { H[k] = Math.min(H[k], c.baixo - 2.7 * suave(R1, q * .45, d)); if (D[k] > 0) { D[k] = 0; } L[k] = c.baixo; } }); } // poço ao pé da queda
  for (const a of AGUAS.corpos) for (const s of a.ilhas || []) caixa(s.x - s.r - 7, s.x + s.r + 7, s.z - s.r - 7, s.z + s.r + 7, (k, x, z) => { const d = Math.hypot(x - s.x, z - s.z) + (ruido(x / 5 + 7, z / 5) - .5) * s.r * .5; H[k] = Math.max(H[k], a.n - a.f + (a.f + (s.h ?? 1.6)) * suave(s.r + a.f * 1.4, s.r * .45, d)); });
  await respira();
  // emenda com a região central e encosta do fim do mundo
  for (let j = 0; j <= NSZ; j++) for (let i = 0; i <= NS; i++) { const x = X(i), z = Z(j), k = j * N1 + i, e = Math.max(Math.abs(x), Math.abs(z)); if (e <= CENTRO) continue; const b = B[k]; if (D[k] < 12) NIVP[k] = D[k] > 1.5 ? Math.min(L[k], H[k] - .42 - D[k] * .06) : L[k]; /* chão seco mais baixo que o rio, do outro lado do barranco: não é leito */ if (e < COSTURA) H[k] = lerp(alturaCentro(x, z), H[k], suave(CENTRO, COSTURA, e)); if (z > 200) { const p = noPlanalto(x, z), g = 1 - naGarganta(rampaEm(x, z), x, z), n = p > 0 ? leGrade(BORN, NB, 7, x, z) : 99, bruto = paredePlanalto(p, 1 - g) * suave(3.5, 8, TRI[k]) * (1 - naAba(x, z)); if (bruto > 0) H[k] += ((ruido(x / 6.5 + 9, z / 6.5) - .5) * 6.5 + (ruido(x / 2.6, z / 2.6 + 5) - .5) * 2.6 + 1.5 * Math.sin(H[k] * 1.05 + ruido(x / 15, z / 15 + 3) * 8)) * bruto; /* ressaltos e fendas nas paredes */ const so = Math.max(leGrade(BORS, NB, 7, x, z), leGrade(BORT, NB, 7, x, z), leGrade(BORU, NB, 7, x, z)), M = (b < 12 ? muroSerra(b, x, z) * (1 - p) * g : 0) + (n < 12 ? muroSerra(n, x, z) * p * g : 0); H[k] += so > -60 && M > 0 ? Math.min(M, muroSerra(so, x, z)) : M; } else if (b < 12) H[k] += muroSerra(b, x, z) + vastasMontes(b, x, z); }
  VASTAS.monta(); for (let j = 0; j <= NSZ; j++) for (let i = 0; X(i) < -440; i++) H[j * N1 + i] = CANION.corta(H[j * N1 + i], X(i), Z(j));
  // quadrados com água. Onde um degrau de cascata corta o quadrado, vale o nível de baixo
  for (let j = 0; j < NSZ; j++) for (let i = 0; i < NS; i++) { const k = j * N1 + i, x = X(i), z = Z(j), c = [k, k + 1, k + N1, k + N1 + 1]; let m = 1e9, n = 1e9, d = 99, alto = -1e9; if (Math.abs(x + .9) < CENTRO && Math.abs(z + .9) < CENTRO) { if (Math.abs(x - rioX(z)) > 26) continue; n = 0; d = 0; m = Math.min(H[k], H[k + 1], H[k + N1], H[k + N1 + 1]); }
    else for (const q of c) { if (H[q] < m) m = H[q]; if (D[q] < 1.5) { if (L[q] < n) n = L[q]; if (L[q] > alto) alto = L[q]; } if (D[q] < d) d = D[q]; } if (d < .6 && n < 1e8 && m < n + .06) NIV[j * NS + i] = alto - n > .05 && alto - n < .8 ? (n + alto) / 2 : n; }
  for (const r of R) r.antes = 0; MUNDO.pronto = true;
}

/* ---------- colisão ---------- */
const COLISORES = new Map(), COL = COLISORES, chave = (x, z) => (Math.floor(x / 8) + 100) * 1000 + Math.floor(z / 8) + 100;
function colisor(c) { const COL = CAVERNA.em ? CAVERNA.col : COLISORES, [a, b, d, e] = c.r ? [c.x - c.r, c.x + c.r, c.z - c.r, c.z + c.r] : [c.x0, c.x1, c.z0, c.z1];
  for (let x = Math.floor(a / 8); x <= Math.floor(b / 8); x++) for (let z = Math.floor(d / 8); z <= Math.floor(e / 8); z++) { const k = (x + 100) * 1000 + z + 100; COL.has(k) || COL.set(k, []); COL.get(k).push(c); } return c; }
const caixaCol = (x, y, z, w, h, d) => colisor({ x0: x - w/2, x1: x + w/2, z0: z - d/2, z1: z + d/2, y0: y - h/2, y1: y + h/2 });
function perto(x, z) { const o = [], COL = CAVERNA.em ? CAVERNA.col : COLISORES; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const l = COL.get(chave(x + i * 8, z + j * 8)); if (l) for (const c of l) o.includes(c) || o.push(c); } return o; }
function empurra(p, r, alto = 1.7) { // tira o corpo de dentro dos obstáculos
  for (const c of perto(p.x, p.z)) { if (p.y > c.y1 - .35 || p.y + alto < c.y0) continue;
    if (c.r) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz) || .001, m = c.r + r; if (d < m) { p.x += dx / d * (m - d); p.z += dz / d * (m - d); } }
    else { const nx = lim(p.x, c.x0, c.x1), nz = lim(p.z, c.z0, c.z1), dx = p.x - nx, dz = p.z - nz, d = Math.hypot(dx, dz);
      if (d === 0) { const s = [p.x - c.x0, c.x1 - p.x, p.z - c.z0, c.z1 - p.z], k = s.indexOf(Math.min(...s)); if (k === 0) p.x = c.x0 - r; else if (k === 1) p.x = c.x1 + r; else if (k === 2) p.z = c.z0 - r; else p.z = c.z1 + r; }
      else if (d < r) { p.x += dx / d * (r - d); p.z += dz / d * (r - d); } } }
  noMundo(p);
}
// fim do mundo: o corpo é levado de volta para dentro, no sentido em que a encosta desce
function noMundo(p) { if (CAVERNA.em) return CAVERNA.segura(p); if (Math.abs(p.x) < CENTRO && Math.abs(p.z) < CENTRO) return; for (let i = 0; i < 4; i++) { const b = borda(p.x, p.z); if (b >= LIMITE) return; const gx = borda(p.x + 2, p.z) - borda(p.x - 2, p.z), gz = borda(p.x, p.z + 2) - borda(p.x, p.z - 2), l = Math.hypot(gx, gz) || 1; p.x += gx / l * (LIMITE - b + .01); p.z += gz / l * (LIMITE - b + .01); } }
// paredões (a serra em volta, a parede das cascatas): ninguém sobe andando. Só existe fora da região central. x0, z0: de onde o corpo veio
const INGREME = 1.55; // subida por metro andado
function paredao(p, x0, z0, dt = 0) { if (CAVERNA.em || Math.abs(p.x) < CENTRO && Math.abs(p.z) < CENTRO) return; const y = altura(p.x, p.z); if (p.y > y + .3 || p.x < -470 && CANION.naPonte(p.x, p.z)) return; const gx = (altura(p.x + .5, p.z) - altura(p.x - .5, p.z)), gz = (altura(p.x, p.z + .5) - altura(p.x, p.z - .5)), g = Math.hypot(gx, gz); if (g < INGREME) return;
  const nx = gx / g, nz = gz / g, s = (p.x - x0) * nx + (p.z - z0) * nz + dt * 3; if (s > 0) { p.x -= nx * s; p.z -= nz * s; } } // tira a parte do passo que subiria e deixa escorregar

function solo(x, z, y) { let h = altura(x, z); for (const c of perto(x, z)) if (!c.r && c.y1 <= y + .5 && c.y1 > h && x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1) h = c.y1; return h; }
function bloqueado(x, y, z) { if (CAVERNA.em && CAVERNA.rocha(x, y, z)) return true; if (y < altura(x, z) + .15) return true; for (const c of perto(x, z)) if (y > c.y0 && y < c.y1 && (c.r ? Math.hypot(x - c.x, z - c.z) < c.r : x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1)) return true; return false; }

