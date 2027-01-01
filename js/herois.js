// ALFFA · personagens jogáveis: malhas com esqueleto, passada com pés presos ao chão, capa e cabelo com física leve.
// A frente aponta para -z e os pés ficam em y = 0. Os ossos nascem alinhados aos eixos do mundo, com os braços baixos.
const HEROI = { mod: {}, tex: {}, geo: new Set(), LADO: { D: 1, E: -1 }, COLUNAS: 5, JUNTAS: 4 };
(() => { const p = 'tex/personagens/', cor = n => RECURSOS.tex(p + n, { srgb: true, repete: false, aniso: 4 }), dado = n => RECURSOS.tex(p + n, { repete: false, aniso: 4 }), X = HEROI.tex;
  for (const e of ['humano', 'iguanilo', 'bulldon']) for (const s of ['m', 'f']) { const k = e + '-' + s, a = e + '_' + s; HEROI.mod[k] = RECURSOS.malha(`mod/personagens/${k}.json`); X[k] = { cor: cor(a + '_cor.jpg'), nor: dado(a + '_nor.jpg'), orm: e === 'humano' ? null : dado(a + '_orm.jpg') }; }
  X.roupa = { cor: cor('roupa_cor.jpg'), nor: dado('roupa_nor.jpg'), orm: dado('roupa_orm.jpg') }; X.capa = { cor: cor('capa_cor.webp'), nor: dado('capa_nor.jpg') }; X.olhos = cor('olhos.jpg'); X.cabelo = cor('cabelo.webp'); })();

// As malhas guardam a posição em inteiros de 1/8192 m; aqui voltam a ser metros (uma vez por geometria).
function abreGeometria(g) { if (HEROI.geo.has(g)) return g; HEROI.geo.add(g); const a = g.attributes.position, n = a.count, f = new Float32Array(n * 3); for (let i = 0; i < n; i++) { f[i * 3] = a.getX(i) / 8192; f[i * 3 + 1] = a.getY(i) / 8192; f[i * 3 + 2] = a.getZ(i) / 8192; } g.setAttribute('position', new T.BufferAttribute(f, 3)); g.boundingBox = g.boundingSphere = null; g.computeBoundingSphere(); return g; }
// As texturas de pele têm média 0,5 (sRGB): multiplicar por esta cor dá exatamente o tom escolhido.
function tomDePele(c, cinza = 0) { const k = new T.Color('#808080'); c = new T.Color(c); const l = c.r * .3 + c.g * .59 + c.b * .11; c.lerp(new T.Color(l, l, l), cinza); return new T.Color(c.r / k.r, c.g / k.g, c.b / k.b); }

/* ---------- matemática do movimento: tudo aqui dá o mesmo resultado em qualquer taxa de quadros ---------- */
const MOV = {
  k: (taxa, dt) => 1 - Math.exp(-taxa * dt), // fração percorrida em dt por um amortecimento exponencial
  ang: a => { a = (a + Math.PI) % 6.283185307; return a < 0 ? a + Math.PI : a - Math.PI; },
  // mola amortecida, solução exata: m = {x, v}, w frequência (rad/s), z amortecimento (<1)
  mola(m, alvo, w, z, dt) { const wd = w * Math.sqrt(1 - z * z), a = m.x - alvo, b = (m.v + z * w * a) / wd, e = Math.exp(-z * w * dt), c = Math.cos(wd * dt), s = Math.sin(wd * dt); m.x = alvo + e * (a * c + b * s); m.v = e * (-z * w * (a * c + b * s) + wd * (b * c - a * s)); return m.x; },
  // segue um alvo que andou de a0 para a1 durante dt, com atraso constante de velocidade/taxa
  segue(x, a0, a1, taxa, dt) { const v = (a1 - a0) / dt, l = v / taxa; return a1 - l + (x - a0 + l) * Math.exp(-taxa * dt); },
  // curva suave por quadros-chave [t, ...valores]: passa por todos sem parar em nenhum
  curva(L, g, sai) { let i = 0; const n = L.length; while (i < n - 2 && g > L[i + 1][0]) i++; const a = L[i], b = L[i + 1], p = L[i - 1], q = L[i + 2], h = b[0] - a[0], u = lim((g - a[0]) / h, 0, 1), u2 = u * u, u3 = u2 * u;
    for (let k = 1; k < a.length; k++) { const ma = p ? (b[k] - p[k]) / (b[0] - p[0]) * h : 0, mb = q ? (q[k] - a[k]) / (q[0] - a[0]) * h : 0; sai[k - 1] = (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * ma + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * mb; } return sai; },
  // volta fechada por pontos igualmente espaçados no tempo
  laco(L, f, sai) { const n = L.length; f = (f - Math.floor(f)) * n; const i = Math.floor(f) % n, u = f - Math.floor(f), a = L[(i + n - 1) % n], b = L[i], c = L[(i + 1) % n], d = L[(i + 2) % n], q = j => .5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u); return sai.set(q(0), q(1), q(2)); },
  /* biomecânica da passada para cada velocidade (m/s). cad: ciclos por segundo; ap: fração do ciclo com o pé no chão; corr: 0 anda, 1 corre;
     toca: ângulo do pé ao tocar (calcanhar primeiro); rola: quando o calcanhar começa a subir; sai: ângulo ao empurrar com a ponta; sobe: altura do pé na passagem */
  andadura(v, re = 1) { const corr = suave(1.9, 2.8, v), pique = suave(4.4, 7, v), cad = lerp(.62 + .27 * v, 1.27 + .088 * v, corr), ap = lerp(lim(.68 - .04 * v, .56, .68), lim(.88 * cad / Math.max(v, .1), .2, .46), corr), c = lerp(.46, .40, corr), D = v * ap / cad;
    return { cad, ap, corr, pique, toca: re < 0 ? -.22 : lerp(.12 + .16 * suave(.4, 1.4, v), lerp(.10, -.04, pique), corr), rola: lerp(.56, .40, corr), sai: (re < 0 ? .4 : 1) * lerp(.35 + .35 * suave(.3, 1.5, v), lerp(1.0, 1.12, pique), corr), sobe: lerp(.030 + .020 * v, .17 + .045 * v, corr), frente: c * ap / cad, tras: (1 - c) * D }; } };

/* ---------- empunhaduras e golpes ----------
   No eixo do tronco: x para a direita, y para cima, z negativo para a frente, origem no peito (ombros em y 0,23).
   Mão: g = palma, b = para onde a arma aponta, e = para onde o fio corta. */
// itens carregados em pé, com a ponta para o alto; e o jeito de mexer o corpo com cada um
const EH_ARCO = id => id === 'arco' || id === 'arco-imperador';
const EM_PE = new Set(['tocha', 'lanca', 'cajado']), TIPO_MAO = id => { const t = DADOS.itens[id]?.tipo; return id === 'besta' ? 'besta' : t === 'magia' || t === 'estaca' ? 'corpo' : t; };
const EMPUNHA = { espada: { x: -.42, z: Math.PI / 2 }, machado: { x: -.25, z: 0 }, maca: { x: -.25, z: 0 }, tocha: { x: -.25, z: 0 }, arco: { x: -Math.PI / 2, z: 0 }, 'arco-imperador': { x: -Math.PI / 2, z: 0 }, padrao: { x: 0, z: 0 } };
// quadros-chave: t, g(3), b(3), e(3), giro do tronco, inclinação, giro do quadril, avanço, altura, pé direito à frente
const GOLPES = {
  espada: [
    [ // diagonal: do alto da direita até embaixo da esquerda
      [0, .20, -.06, -.32, -.10, .45, -.88, -.2, -.8, -.4, -.10, 0, -.05, 0, 0, 0],
      [.14, .30, .28, -.12, .20, .92, .25, -.4, -.3, -.85, -.42, .04, -.22, .03, -.02, 0],
      [.27, .28, .42, .02, .32, .66, .68, -.5, .35, -.8, -.62, .08, -.32, .05, -.03, 0],
      [.35, .22, .40, -.26, .30, .85, -.35, -.65, -.45, -.6, -.22, -.02, -.05, -.06, -.02, 0],
      [.42, .03, .16, -.50, -.20, .30, -.93, -.75, -.65, 0, .26, -.14, .16, -.15, -.05, 0],
      [.50, -.18, -.12, -.40, -.75, -.35, -.55, -.5, -.6, .62, .55, -.22, .28, -.19, -.08, 0],
      [.62, -.28, -.24, -.24, -.82, -.52, .10, .1, -.5, .85, .66, -.22, .32, -.18, -.08, 0],
      [.78, -.18, -.20, -.30, -.60, -.10, -.70, -.3, -.8, .4, .36, -.10, .16, -.08, -.04, 0],
      [1, .16, -.10, -.32, -.12, .35, -.90, -.2, -.8, -.4, -.05, 0, 0, 0, 0, 0]],
    [ // revés horizontal: volta da esquerda para a direita, na altura do peito
      [0, .10, -.10, -.34, -.40, .30, -.85, .4, -.8, -.4, .10, 0, .05, 0, 0, 1],
      [.14, -.16, .04, -.30, -.85, .22, -.10, .3, .1, -.95, .50, -.02, .22, .02, -.03, 1],
      [.27, -.26, .10, -.20, -.80, .20, .55, .5, .1, -.85, .72, -.02, .34, .04, -.05, 1],
      [.35, -.14, .12, -.40, -.88, .14, -.45, .6, .0, -.8, .36, -.05, .12, -.05, -.05, 1],
      [.42, .12, .13, -.54, -.15, .10, -.98, 1, 0, -.1, -.12, -.09, -.10, -.14, -.05, 1],
      [.50, .38, .12, -.36, .80, .06, -.58, .6, 0, .8, -.46, -.08, -.26, -.17, -.05, 1],
      [.62, .46, .10, -.12, .90, .08, .42, -.4, 0, .9, -.60, -.05, -.32, -.15, -.04, 1],
      [.78, .36, .0, -.26, .45, .25, -.85, .7, -.4, .5, -.35, -.02, -.18, -.07, -.02, 1],
      [1, .18, -.10, -.32, -.10, .35, -.90, -.2, -.8, -.4, -.05, 0, 0, 0, 0, 0]],
    [ // estocada (o último número recolhe o cotovelo para trás); a lâmina compensa o giro do tronco e segue reta para a frente
      [0, .20, -.08, -.30, -.10, .30, -.92, -.2, -.8, -.4, -.05, 0, 0, 0, 0, 0, 0],
      [.14, .23, -.05, -.13, -.62, .12, -.76, -.15, -.95, -.1, -.45, .02, -.25, .06, -.06, 0, .7],
      [.28, .30, -.02, -.09, -.83, .06, -.55, -.1, -.97, 0, -.64, .03, -.36, .08, -.09, 0, 1],
      [.36, .17, .10, -.28, -.12, .03, -.99, -.1, -.97, 0, -.10, -.08, -.02, -.10, -.10, 0, .7],
      [.42, .35, .17, -.49, .50, .02, -.86, -.1, -.97, 0, .34, -.20, .22, -.22, -.12, 0, .2],
      [.52, .39, .17, -.48, .58, 0, -.81, -.1, -.97, 0, .40, -.22, .25, -.24, -.12, 0, .1],
      [.68, .21, .04, -.31, .18, .12, -.97, -.15, -.95, -.1, .12, -.10, .08, -.12, -.06, 0, .2],
      [1, .16, -.10, -.32, -.12, .35, -.90, -.2, -.8, -.4, -.05, 0, 0, 0, 0, 0, 0]]],
  machado: [
    [ // pesado, de cima para baixo: demora a subir e despenca
      [0, .22, -.10, -.28, .05, .45, -.88, -.1, -.8, -.4, -.05, 0, 0, 0, 0, 0],
      [.16, .30, .26, -.14, .12, .98, .15, -.1, .1, -1, -.34, .10, -.18, .05, -.01, 0],
      [.30, .24, .52, .04, .05, .55, .83, -.05, .85, -.5, -.42, .17, -.22, .08, .0, 0],
      [.37, .16, .48, -.28, .0, .90, -.40, -.05, -.4, -.9, -.12, .0, -.04, -.06, -.04, 0],
      [.42, .06, .16, -.52, -.04, .20, -.98, 0, -1, -.2, .20, -.24, .12, -.18, -.12, 0],
      [.52, .0, -.22, -.42, -.08, -.55, -.83, 0, -.8, .55, .32, -.42, .18, -.22, -.18, 0],
      [.66, .0, -.28, -.38, -.08, -.62, -.78, 0, -.8, .6, .32, -.42, .18, -.21, -.17, 0],
      [.82, .10, -.16, -.32, -.02, .05, -1, 0, -1, 0, .12, -.18, .08, -.09, -.08, 0],
      [1, .18, -.12, -.28, .05, .40, -.90, -.1, -.8, -.4, -.05, 0, 0, 0, 0, 0]],
    [ // lateral, com o corpo todo girando
      [0, .22, -.10, -.28, .05, .45, -.88, -.1, -.8, -.4, -.05, 0, 0, 0, 0, 0],
      [.16, .40, .10, -.06, .75, .55, .30, -.3, 0, -.95, -.52, .02, -.28, .04, -.03, 0],
      [.30, .44, .18, .12, .60, .45, .66, -.6, 0, -.8, -.78, .04, -.42, .07, -.05, 0],
      [.37, .34, .16, -.26, .88, .20, -.42, -.55, 0, -.85, -.20, -.04, -.06, -.06, -.07, 0],
      [.42, .08, .08, -.53, .10, .04, -.99, -1, 0, -.1, .22, -.14, .16, -.17, -.10, 0],
      [.52, -.24, -.02, -.36, -.85, -.10, -.50, -.5, 0, .85, .62, -.18, .34, -.20, -.10, 0],
      [.66, -.32, -.06, -.16, -.90, -.12, .35, .3, 0, .95, .74, -.17, .38, -.18, -.09, 0],
      [.82, -.10, -.12, -.32, -.45, .10, -.88, -.6, -.5, .4, .30, -.08, .16, -.08, -.04, 0],
      [1, .18, -.12, -.28, .05, .40, -.90, -.1, -.8, -.4, -.05, 0, 0, 0, 0, 0]]],
  maca: [
    [ // de cima para baixo: sobe por trás do ombro, para um instante no alto e desce com o peso do corpo
      [0, .22, -.10, -.28, .05, .45, -.88, -.1, -.8, -.4, -.05, 0, 0, 0, 0, 0],
      [.16, .28, .24, -.14, .14, .96, .22, -.1, .1, -1, -.30, .09, -.16, .05, .0, 0],
      [.31, .20, .56, .06, .08, .42, .90, -.05, .9, -.4, -.36, .20, -.20, .10, .02, 0],
      [.37, .13, .54, -.22, .02, .93, -.36, -.05, -.35, -.93, -.10, .02, -.04, -.04, -.03, 0],
      [.42, .04, .18, -.54, -.02, .22, -.97, 0, -1, -.22, .16, -.26, .10, -.20, -.14, 0],
      [.51, .0, -.24, -.44, -.04, -.62, -.78, 0, -.78, .62, .26, -.48, .15, -.24, -.21, 0],
      [.67, .0, -.27, -.40, -.05, -.60, -.80, 0, -.8, .6, .26, -.46, .15, -.23, -.19, 0],
      [.83, .10, -.17, -.32, -.02, .02, -1, 0, -1, 0, .10, -.18, .07, -.09, -.08, 0],
      [1, .18, -.12, -.28, .05, .40, -.90, -.1, -.8, -.4, -.05, 0, 0, 0, 0, 0]],
    [ // outra vez de cima, agora vindo da esquerda, com o pé direito à frente
      [0, .20, -.12, -.28, .0, .42, -.90, 0, -.8, -.4, .0, 0, 0, 0, 0, 1],
      [.16, .02, .22, -.22, -.42, .88, .10, .2, .1, -.95, .30, .06, .16, .04, -.01, 1],
      [.31, -.04, .52, .02, -.34, .46, .82, .3, .8, -.4, .42, .16, .22, .08, .0, 1],
      [.37, .02, .50, -.26, -.22, .90, -.36, .3, -.35, -.9, .20, .0, .06, -.05, -.04, 1],
      [.42, .12, .16, -.54, .02, .20, -.98, .1, -1, -.2, -.02, -.25, -.06, -.19, -.13, 1],
      [.51, .22, -.22, -.42, .22, -.60, -.77, .1, -.78, .6, -.18, -.45, -.14, -.23, -.20, 1],
      [.67, .24, -.25, -.38, .24, -.58, -.78, .1, -.8, .58, -.18, -.43, -.14, -.22, -.18, 1],
      [.83, .22, -.17, -.32, .06, .02, -1, 0, -1, 0, -.08, -.18, -.06, -.09, -.08, 1],
      [1, .18, -.12, -.28, .05, .40, -.90, -.1, -.8, -.4, -.05, 0, 0, 0, 0, 0]]],
  tocha: [
    [ // varre a brasa da direita para a esquerda
      [0, .26, .0, -.30, .05, .90, -.42, -.2, -.4, -.9, -.05, 0, 0, 0, 0, 0],
      [.15, .42, .14, -.10, .65, .72, .20, -.5, .1, -.85, -.48, .02, -.24, .03, -.02, 0],
      [.27, .44, .18, .04, .70, .55, .45, -.6, 0, -.8, -.64, .03, -.32, .05, -.03, 0],
      [.42, .08, .14, -.54, -.05, .35, -.93, -1, 0, 0, .20, -.10, .12, -.13, -.05, 0],
      [.52, -.20, .08, -.38, -.75, .30, -.58, -.5, 0, .8, .54, -.12, .26, -.16, -.05, 0],
      [.64, -.28, .06, -.20, -.80, .40, .10, .2, 0, .95, .62, -.10, .30, -.14, -.05, 0],
      [.80, .04, .02, -.34, -.20, .75, -.62, -.4, -.4, -.4, .24, -.04, .1, -.06, -.02, 0],
      [1, .26, .0, -.30, .05, .90, -.42, -.2, -.4, -.9, -.05, 0, 0, 0, 0, 0]],
    [ // e volta
      [0, .20, .0, -.30, -.10, .85, -.50, .2, -.4, -.9, .05, 0, 0, 0, 0, 1],
      [.15, -.18, .10, -.28, -.75, .62, .05, .4, 0, -.9, .50, 0, .22, .03, -.02, 1],
      [.27, -.24, .14, -.20, -.72, .52, .42, .6, 0, -.8, .64, 0, .30, .05, -.03, 1],
      [.42, .12, .14, -.54, .02, .32, -.94, 1, 0, 0, -.12, -.08, -.10, -.13, -.05, 1],
      [.52, .40, .12, -.34, .75, .30, -.55, .5, 0, .8, -.46, -.08, -.24, -.15, -.05, 1],
      [.64, .46, .10, -.14, .82, .42, .10, -.2, 0, .95, -.56, -.05, -.28, -.13, -.04, 1],
      [.80, .32, .02, -.28, .30, .80, -.50, .4, -.4, -.6, -.25, -.02, -.1, -.05, -.02, 0],
      [1, .26, .0, -.30, .05, .90, -.42, -.2, -.4, -.9, -.05, 0, 0, 0, 0, 0]]] };
{ const v = (...a) => new T.Vector3(...a), o = (g, b, e, polo) => ({ g: v(...g), b: v(...b), e: v(...e), polo: v(...polo) });
  HEROI.GUARDA = { espada: o([.15, -.06, -.36], [-.16, .62, -.77], [-.1, -.75, -.6], [.7, -.75, .3]), machado: o([.20, -.02, -.30], [.0, .85, -.52], [0, -.5, -.85], [.7, -.75, .3]), tocha: o([.18, .06, -.42], [0, .8, -.6], [0, -.6, -.8], [.7, -.8, .2]) };
  // guarda do bloqueio. d: mão da arma (palma, para onde a ARMA aponta, para onde o fio olha); e: mão esquerda solta (palma, polegar, dedos)
  // apoio: a que distância, ao longo da arma, a esquerda a segura. A segunda linha de cada arma é a primeira pessoa
  const pd = [.75, -.65, .3], pe = [-.85, -.55, .2], g = (al, p, D, f, e, apoio = 0) => { const b = v(...D).normalize(), k = v(...f); k.addScaledVector(b, -k.dot(b)).normalize(); const c = Math.cos(al), q = Math.sin(al); return { d: { g: v(...p), b: b.clone().multiplyScalar(c).addScaledVector(k, -q), e: k.multiplyScalar(c).addScaledVector(b, q), polo: v(...pd) }, e: o(...e, pe), linha: b, apoio }; }; // al: quanto a arma pende para o fio em relação à mão
  const livre = [[-.22, .24, -.32], [.35, .75, .5], [.35, .75, -.55]], livreFP = [[-.24, .30, -.36], [.35, .75, .5], [.35, .75, -.55]];
  HEROI.BLOQUEIO = {
    espada: [g(.42, [.23, .08, -.40], [-.80, .56, -.16], [-.2, -.2, -.95], [[0, 0, 0], [.85, .45, .2], [-.35, .80, -.45]], .46), g(.42, [.25, .33, -.36], [-.88, .30, -.32], [-.2, -.3, -.95], [[0, 0, 0], [.85, .45, .2], [-.35, .80, -.45]], .46)],
    machado: [g(.25, [.23, .04, -.38], [-.70, .70, -.12], [-.2, -.35, -.9], [[0, 0, 0], [-.55, .75, .1], [.55, .5, -.65]], .32), g(.25, [.22, .27, -.35], [-.88, .40, -.14], [-.2, -.35, -.9], [[0, 0, 0], [-.55, .75, .1], [.55, .5, -.65]], .32)],
    tocha: [g(.25, [.12, .08, -.42], [-.36, .90, -.24], [-.2, -.4, -.9], livre), g(.25, [.27, .24, -.38], [-.30, .82, -.48], [-.2, -.4, -.9], livreFP)],
    arco: [g(0, [.10, .10, -.42], [-.62, .78, .05], [-.2, .1, -1], livre), g(0, [.20, .25, -.40], [-.74, .66, -.08], [-.2, .1, -1], livreFP)],
    maos: [g(0, [.10, .33, -.29], [.45, .35, .85], [-.35, .9, -.15], [[-.10, .30, -.31], [-.45, .35, .85], [.35, .9, -.15]]), g(0, [.14, .43, -.34], [.45, .35, .85], [-.35, .9, -.35], [[-.13, .41, -.36], [-.45, .35, .85], [.35, .9, -.35]])] };
  HEROI.GUARDA.maca = HEROI.GUARDA.machado; HEROI.BLOQUEIO.maca = HEROI.BLOQUEIO.machado;
  HEROI.BASE_FP = { espada: o([.27, .17, -.46], [-.24, .62, -.75], [-.15, -.75, -.6], [.7, -.8, .3]), machado: o([.27, .17, -.44], [-.14, .80, -.58], [0, -.55, -.8], [.7, -.8, .3]), tocha: o([.29, .16, -.46], [-.05, .88, -.48], [0, -.5, -.85], [.7, -.8, .3]), arco: o([.24, .12, -.44], [-.45, .85, .1], [-.1, .1, -1], [.7, -.8, .3]), comida: o([.20, .17, -.42], [-.5, .5, -.7], [-.3, .2, -.9], [.7, -.8, .3]) }; HEROI.BASE_FP.maca = HEROI.BASE_FP.machado; }
// braçadas: volta da mão direita no eixo do tronco (deitado, y é para onde se nada e -z é para o fundo)
const CRAWL = [[.13, .74, -.10], [.17, .56, -.34], [.12, .12, -.50], [.22, -.30, -.14], [.42, -.06, .24], [.34, .44, .22]];
const PEITO = [[.06, .74, -.14], [.30, .66, -.18], [.50, .40, -.26], [.32, .06, -.36], [.10, .08, -.28], [.05, .42, -.18]];
// quanto o corpo desce e avança para mexer em cada coisa
const AGACHA = {
  bau: { perto: 0.62, hy: -.24, hz: -.05, qx: -.24, px: -.34, dE: -.20, dD: .16, rD: .45, kx: -.15 },
  fruta: { perto: 0.62, hy: -.05, hz: -.05, qx: -.06, px: -.16, dE: -.16, dD: .08, rD: .15, kx: -.10 },
  carne: { perto: 0.55, hy: -.46, hz: .02, qx: -.16, px: -.42, dE: -.24, dD: .22, rD: 1.05, kx: -.25 },
  bebe: { perto: 0.5, hy: -.46, hz: -.02, qx: -.22, px: -.46, dE: -.24, dD: .22, rD: 1.05, kx: -.10 } };

function criaHeroi({ especie, sexo, tom }) {
  const chave = especie + '-' + sexo, cena0 = T.SKU.clone(HEROI.mod[chave].gltf.scene), X = HEROI.tex, x = X[chave], o = new T.Group(), osso = {}, malha = {}, pd = T.MeshStandardMaterial;
  cena0.traverse(n => { if (n.isBone) osso[n.name] = n; if (n.isSkinnedMesh) malha[n.name] = n; }); o.add(cena0);
  const cor = tomDePele(DADOS.especies[especie].cores[tom] || tom, { humano: .30, iguanilo: .22, bulldon: 0 }[especie]), nv = (a, b = a) => new T.Vector2(a, b), humano = especie === 'humano';
  if (humano) cor.multiplyScalar(.86); // pele clara não estoura no sol
  const mats = {
    pele: new pd({ map: x.cor, normalMap: x.nor, normalScale: nv(humano ? .8 : 1), color: cor, roughness: humano ? .54 : 1, roughnessMap: x.orm, envMapIntensity: .8 }),
    roupa: new pd({ map: X.roupa.cor, normalMap: X.roupa.nor, roughnessMap: X.roupa.orm, metalnessMap: X.roupa.orm, aoMap: X.roupa.orm, roughness: 1, metalness: 1, normalScale: nv(1.1), side: T.DoubleSide }),
    capa: new pd({ map: X.capa.cor, normalMap: X.capa.nor, roughness: .92, vertexColors: true, side: T.DoubleSide, normalScale: nv(.9), envMapIntensity: .8 }),
    olhos: new pd({ map: X.olhos, roughness: .07, envMapIntensity: 1.5 }),
    pelo: humano ? new pd({ map: X.cabelo, alphaTest: .42, vertexColors: true, roughness: .68, side: T.DoubleSide, color: '#a59d96', envMapIntensity: .4 }) : new pd({ vertexColors: true, roughness: .5 }) };
  mats.punho = mats.roupa;
  // no azul da textura orm dos bichos fica a máscara do que tem cor própria (focinho, orelha, disco da bochecha) e não recebe o tom
  if (!humano) mats.pele.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec4 corT = texture2D(map, vMapUv); float solto = texture2D(roughnessMap, vRoughnessMapUv).b; diffuseColor.rgb = mix(diffuseColor.rgb * corT.rgb, corT.rgb, solto);'); };
  if (typeof refinaHeroi === 'function') refinaHeroi(mats, especie, sexo); // acabamento de pele, cabelo e capa (itens.js)
  if (humano && tom > 2) for (const m of [mats.pelo, mats.fios]) m?.color.multiplyScalar(tom > 3 ? .5 : .72); // cabelo mais escuro nas peles escuras
  for (const k in malha) { const m = malha[k]; abreGeometria(m.geometry); m.material = mats[k]; m.castShadow = k !== 'olhos'; m.receiveShadow = true; m.frustumCulled = false; }
  // segunda passada do cabelo: só as bordas translúcidas dos fios, misturadas ao fundo (dispensa MSAA)
  if (humano && mats.fios) { const p = malha.pelo, f = new T.SkinnedMesh(p.geometry, mats.fios); f.bind(p.skeleton, p.bindMatrix); f.receiveShadow = true; f.frustumCulled = false; f.renderOrder = -1; p.add(f); }

  /* ---------- medidas do esqueleto em repouso ---------- */
  o.updateMatrixWorld(true); const rep = {}, V = T.Vector3, Q = T.Quaternion; for (const k in osso) rep[k] = osso[k].getWorldPosition(new V());
  const dirDe = (a, b) => rep[b].clone().sub(rep[a]), perna = {}, bracos = {};
  for (const s of 'DE') { const a = dirDe('coxa' + s, 'canela' + s), b = dirDe('canela' + s, 'pe' + s); perna[s] = { a: a.length(), b: b.length(), da: a.clone().normalize(), db: b.clone().normalize() }; const c = dirDe('braco' + s, 'ante' + s), d = dirDe('ante' + s, 'mao' + s); bracos[s] = { a: c.length(), b: d.length(), da: c.clone().normalize(), db: d.clone().normalize() }; }
  const nPe = rep.peD.y, OLHO = 1.62;
  // centro da palma de cada mão, onde a arma é empunhada
  const palma = {}, mao = new T.Group(); for (const s of 'DE') palma[s] = new V(-.030 * HEROI.LADO[s], rep['dedos' + s].y - rep['mao' + s].y + .004, rep['dedos' + s].z - rep['mao' + s].z);
  mao.position.copy(palma.D); osso.maoD.add(mao); const maoEsq = new T.Group(); maoEsq.position.copy(palma.E); osso.maoE.add(maoEsq);
  const cab = new T.Object3D(); cab.position.set(0, .1, 0); osso.cabeca.add(cab);

  // em primeira pessoa o rosto fica na frente da lente: a pele a menos de um palmo da câmera não é desenhada (a sombra continua inteira)
  const lente = { value: 0 }; { const antes = mats.pele.onBeforeCompile, chaveP = 'pele' + (humano ? 'H' : 'B') + antes.toString().length; mats.pele.onBeforeCompile = function (s, r) { antes.call(this, s, r); s.uniforms.lente = lente; s.fragmentShader = 'uniform float lente;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if ( vViewPosition.z < lente ) discard;'); }; mats.pele.customProgramCacheKey = () => chaveP; }

  /* ---------- cinemática inversa de dois ossos ---------- */
  const t1 = new V(), t2 = new V(), t3 = new V(), t4 = new V(), q1 = new Q(), q2 = new Q(), q3 = new Q(), pq = new Q(), eu = new T.Euler(), m4 = new T.Matrix4();
  // posição e rotação de um osso no espaço de o, montadas à mão (evita atualizar a cena inteira)
  const est = {}; for (const k in osso) est[k] = { p: new V(), q: new Q() };
  const pais = {}; for (const k in osso) pais[k] = osso[k].parent.isBone ? osso[k].parent.name : null;
  const resolve = k => { const b = osso[k], e = est[k], P = pais[k] && est[pais[k]]; if (P) { e.p.copy(b.position).applyQuaternion(P.q).add(P.p); e.q.multiplyQuaternions(P.q, b.quaternion); } else { e.p.copy(b.position); e.q.copy(b.quaternion); } };
  function alcanca(a, b, m, alvo, polo) { // m: medidas; gira a e b para a ponta chegar em alvo, dobrando para o lado de polo
    resolve(a); const H = est[a].p; t1.copy(alvo).sub(H); let d = lim(t1.length(), Math.abs(m.a - m.b) + .02, (m.a + m.b) * .998); t1.normalize(); const c = (m.a * m.a + d * d - m.b * m.b) / (2 * d), h = Math.sqrt(Math.max(0, m.a * m.a - c * c));
    t2.copy(polo).addScaledVector(t1, -polo.dot(t1)).normalize(); t3.copy(t1).multiplyScalar(c).addScaledVector(t2, h); // joelho relativo ao quadril
    q1.setFromUnitVectors(m.da, t4.copy(t3).normalize());
    // sem isto a coxa gira em torno de si mesma quando a perna sobe muito: alinha a frente do osso com o polo
    t4.set(0, 0, m.polo || -1).applyQuaternion(q1); t4.addScaledVector(t3, -t4.dot(t3) / t3.lengthSq()); if (m.gira && t4.lengthSq() > 1e-6) { t4.normalize(); q2.setFromUnitVectors(t4, t2.addScaledVector(t3, -t2.dot(t3) / t3.lengthSq()).normalize()); q3.identity().slerp(q2, m.gira); q1.premultiply(q3); }
    osso[a].quaternion.copy(pq.copy(est[pais[a]].q).invert()).multiply(q1); resolve(a);
    t4.copy(t1).multiplyScalar(d).sub(t3).normalize(); t3.copy(m.db).applyQuaternion(q1); q2.setFromUnitVectors(t3, t4).multiply(q1); osso[b].quaternion.copy(pq.copy(est[a].q).invert()).multiply(q2); resolve(b); }
  for (const s of 'DE') perna[s].gira = 1;
  const mundoPara = (k, q) => { osso[k].quaternion.copy(pq.copy(est[pais[k]].q).invert()).multiply(q); resolve(k); };

  /* ---------- tecido: cadeias de pontos no espaço do mundo ---------- */
  const cadeias = [], nova = (nomes, fim, rig, colide) => { const c = { nomes, rig, colide, L: [], dir: [], p: [], v: [], ant: [], wq: new Q(), r: new V() }; nomes.forEach((n, i) => { const a = rep[n], b = i + 1 < nomes.length ? rep[nomes[i + 1]] : fim(a, rep[nomes[i - 1]]), d = b.clone().sub(a); c.L.push(d.length()); c.dir.push(d.normalize()); c.ant.push(new V()); }); cadeias.push(c); return c; };
  const capaC = []; for (let c = 0; c < HEROI.COLUNAS; c++) capaC.push(nova([0, 1, 2, 3].map(k => `capa${c}${k}`), (a, b) => a.clone().add(a.clone().sub(b)), .035, true));
  const largC = capaC.slice(1).map((c, i) => c.nomes.map((n, k) => rep[n].distanceTo(rep[capaC[i].nomes[k]])));
  if (osso.cabelo0) { const c = nova(['cabelo0', 'cabelo1', 'cabelo2'], a => a.clone().add(new V(0, -.11, .02)), sexo === 'f' ? .22 : .30, false); c.costas = c.nomes.map((n, k) => (k < 2 ? rep[c.nomes[k + 1]].z : rep[n].z + .02) - rep.peito.z - .004); c.raiz = rep.cabelo0.clone().sub(rep.peito); { const m = capaC[2]; c.manto = rep.capa20.z + m.dir[0].z * m.L[0] - rep.peito.z; } } // z (no peito) atrás do qual cada ponto do cabelo deve ficar
  const eixoQ = new Q(), pos0 = new V(1e9, 0, 0), grav = new V(), oq = new Q(), oqi = new Q(), op = new V(), aw = new V(), bw = new V(), vento = new V();
  function empurraDe(p, a, b, r) { t2.copy(b).sub(a); const t = lim(t3.copy(p).sub(a).dot(t2) / t2.lengthSq(), 0, 1); t3.copy(a).addScaledVector(t2, t); t4.copy(p).sub(t3); const d = t4.length(); if (d < r) { if (d < 1e-4) t4.set(0, 0, 1); p.addScaledVector(t4.normalize(), r - d); return true; } return false; }
  // pernas e cotovelos empurram o pano; os braços só entram na conta quando estão perto das costas
  const corpoC = [['coxaD', 'canelaD', .172], ['canelaD', 'peD', .135], ['coxaE', 'canelaE', .172], ['canelaE', 'peE', .135], ['bracoD', 'anteD', .085], ['anteD', 'maoD', .075], ['bracoE', 'anteE', .085], ['anteE', 'maoE', .075], ...(osso.cauda0 ? [['cauda0', 'cauda1', .15], ['cauda1', 'cauda2', .14], ['cauda2', 'cauda3', .115]] : [])].map(([a, b, r], i) => ({ a, b, r, braco: i > 3 && i < 8, usa: true, A: new V(), B: new V() })), tronC = { A: new V(), B: new V() };
  function tecidos(dt, t, vel, agua) {
    op.copy(o.position); oq.copy(o.quaternion); const salto = op.distanceTo(pos0) > 1.5; pos0.copy(op); const passos = salto ? 1 : lim(Math.round(dt * 90), 1, 5), h = Math.min(dt, .06) / passos, mundo = p => p.applyQuaternion(oq).add(op);
    if (osso.cauda0) for (let k = 0; k < 4; k++) resolve('cauda' + k); // a cauda levanta a capa em vez de atravessá-la
    for (const c of corpoC) { mundo(c.A.copy(est[c.a].p)); mundo(c.B.copy(est[c.b].p)); if (c.braco) { t1.copy(est[c.b].p).sub(est.peito.p).applyQuaternion(pq.copy(est.peito.q).invert()); c.usa = t1.z > -.02; } } mundo(tronC.A.copy(est.quadril.p)); mundo(tronC.B.copy(est.peito.p));
    for (const c of cadeias) if (c.costas) { t1.copy(c.raiz).applyQuaternion(est.peito.q).add(est.peito.p); t2.copy(osso.cabelo0.userData.p0 ||= osso.cabelo0.position.clone()).applyQuaternion(est.cabeca.q).add(est.cabeca.p); t2.lerp(t1, .8); osso.cabelo0.position.copy(t2.sub(est.cabeca.p).applyQuaternion(pq.copy(est.cabeca.q).invert())); } // a nuca acompanha o tronco
    for (const c of cadeias) { const P = est[pais[c.nomes[0]]]; c.wq.multiplyQuaternions(oq, c.costas ? est.peito.q : P.q); // o cabelo comprido repousa nas costas, não na cabeça
      mundo(c.r.copy(osso[c.nomes[0]].position).applyQuaternion(P.q).add(P.p));
      if (salto || !c.p.length) { c.p = []; c.v = []; let q = c.r; for (let k = 0; k < c.L.length; k++) { q = q.clone().addScaledVector(t1.copy(c.dir[k]).applyQuaternion(c.wq), c.L[k]); c.p.push(q); c.v.push(new V()); } } }
    eixoQ.multiplyQuaternions(oq, est.peito.q); const raj = .55 + .45 * Math.sin(t * .43) * Math.sin(t * .29 + 1); // rajadas lentas de vento
    for (let s = 0; s < passos; s++) {
      const am = Math.exp(-h * (agua ? 5 : 2.6));
      cadeias.forEach((c, ci) => { let base = c.r; for (let k = 0; k < c.L.length; k++) { const p = c.p[k], v = c.v[k]; c.ant[k].copy(p); grav.set((Math.sin(t * 1.3 + ci * .9) * .6 + Math.sin(t * 3.1 + k + ci) * .4 + .5) * raj, agua ? -1.2 : -9.8, (Math.cos(t * 1.1 + ci * 1.3) * .6 + Math.sin(t * 2.3 + k * .7) * .3) * raj); v.addScaledVector(grav, h).multiplyScalar(am); p.addScaledVector(v, h);
          t1.copy(c.dir[k]).applyQuaternion(c.wq).multiplyScalar(c.L[k]).add(base); p.lerp(t1, 1 - Math.pow(1 - c.rig * (k ? 1 : 2.4), h * 60)); base = p; } });
      for (let it = 0; it < 3; it++) {
        for (let c = 1; c < capaC.length; c++) for (let k = 0; k < 4; k++) { const a = capaC[c - 1].p[k], b = capaC[c].p[k], L = largC[c - 1][Math.min(3, k + 1)] * 1.05; t1.copy(b).sub(a); const d = t1.length(), e = d > L * 1.18 ? d - L * 1.18 : d < L * .82 ? d - L * .82 : 0; if (e) { t1.multiplyScalar(e * .5 / d); a.add(t1); b.sub(t1); } }
        for (const c of cadeias) { let base = c.r; for (let k = 0; k < c.L.length; k++) { const p = c.p[k]; if (c.colide) { for (const q of corpoC) if (q.usa) empurraDe(p, q.A, q.B, q.r); empurraDe(p, tronC.A, tronC.B, .20); if (p.y < op.y + .04) p.y = op.y + .04; } if (c.costas) { t2.copy(tronC.B); t3.set(0, 0, 1).applyQuaternion(eixoQ); const z = t4.copy(p).sub(t2).dot(t3), z0 = c.costas[k] + Math.max(0, t4.copy(capaC[2].p[0]).sub(t2).dot(t3) - c.manto - .05) * [.2, .6, 1][k]; if (z < z0) p.addScaledVector(t3, z0 - z); t3.set(1, 0, 0).applyQuaternion(eixoQ); const x = t4.copy(p).sub(t2).dot(t3); if (Math.abs(x) > .05) p.addScaledVector(t3, Math.sign(x) * .05 - x); } t1.copy(p).sub(base); const d = t1.length() || 1; p.copy(base).addScaledVector(t1, c.L[k] / d); base = p; } } }
      for (const c of cadeias) for (let k = 0; k < c.L.length; k++) { c.v[k].copy(c.p[k]).sub(c.ant[k]).multiplyScalar(1 / Math.max(h, 1e-4)); if (c.v[k].lengthSq() > 100) c.v[k].setLength(10); } }
    oqi.copy(oq).invert();
    for (const c of cadeias) { let base = c.r; for (let k = 0; k < c.L.length; k++) { const n = c.nomes[k], P = est[pais[n]]; t1.copy(c.p[k]).sub(base).applyQuaternion(oqi).normalize(); base = c.p[k]; t2.copy(c.dir[k]).applyQuaternion(P.q); q1.setFromUnitVectors(t2, t1).multiply(P.q); osso[n].quaternion.copy(pq.copy(P.q).invert()).multiply(q1); est[n].q.copy(q1); } } }

  // a bainha pende do ombro e a ponta descansa sobre a capa: segue os pontos do tecido mais próximos dela
  const bn = { rep: rep.ponteira.clone().sub(rep.bainha), viz: [], vis: new V() }; { const l = []; capaC.forEach(c => c.L.forEach((_, k) => { const q = rep[c.nomes[k]].clone().addScaledVector(c.dir[k], c.L[k]); l.push({ c, k, q, d: q.distanceTo(rep.ponteira) }); })); l.sort((a, b) => a.d - b.d); let s = 0; for (const q of l.slice(0, 4)) { q.w = 1 / (q.d * q.d + .004); s += q.w; bn.viz.push(q); } bn.viz.forEach(q => q.w /= s); }
  function bainhaNasCostas(dt) { resolve('bainha'); const P = est.peito; t1.set(0, 0, 0); for (const q of bn.viz) { aw.copy(q.c.p[q.k]).sub(op).applyQuaternion(oqi).sub(P.p).applyQuaternion(pq.copy(P.q).invert()).add(rep.peito).sub(q.q); t1.addScaledVector(aw, q.w); } t1.z = lim(t1.z, -.01, .55); t1.x *= .5; t1.y = 0; bn.vis.lerp(t1, MOV.k(14, dt)); t2.copy(bn.rep).add(bn.vis).normalize(); q1.setFromUnitVectors(t3.copy(bn.rep).normalize(), t2); osso.bainha.quaternion.copy(q1); }

  /* ---------- pose: canais que cada estado preenche e que são misturados por peso ----------
     h: deslocamento do quadril; q, c, p, k: giro de quadril, coluna, peito e cabeça; bD/bE: braços; a: cotovelo; m: punho; g: dedos;
     LD/LE: pé solto (nado, pulo, queda), medido a partir do repouso no eixo do quadril; dD/dE: onde o pé pousa parado; rD/rE: calcanhar erguido */
  const CANAIS = 'hx hy hz qx qy qz cx cz px py pz kx ky kz bDx bDy bDz aD mD bEx bEy bEz aE mE gD gE LDx LDy LDz LDp LEx LEy LEz LEp dDx dDz dEx dEz rD rE'.split(' '), LIVRES = ['LDx', 'LDy', 'LDz', 'LDp', 'LEx', 'LEy', 'LEz', 'LEp'];
  const zero = () => { const p = {}; for (const k of CANAIS) p[k] = 0; return p; }, limpa = p => { for (const k of CANAIS) p[k] = 0; return p; };
  const mistura = (p, b, w) => { if (w > 0) for (const k of CANAIS) p[k] += (b[k] - p[k]) * w; };
  const P = zero(), S = zero();
  const m0 = () => ({ x: 0, v: 0 }), ML = { afunda: m0(), frente: m0(), lado: m0(), dorX: m0(), dorZ: m0(), dorY: m0(), corda: m0(), coice: m0(), cauda: m0(), caudaX: m0(), apara: m0() };
  let fase = 0, andando = false, item = null, guardado = null, velS = 0, rumo = 0, yaw0 = null, pernaYaw = 0, troncoYaw = 0, olhaS = 0, resp = 0, seno = 0, wAr = 0, wNado = 0, wRaso = 0, wGuarda = 0, wPrim = 0, wCai = 0, tAr = 9, tParado = 0, mergV = 0, nadoF = 0, nadoV = 0, nadoP = 0, wEsq = 0, wGira = 0, solto = false, contato = 0;
  const vA = new V(), vS = new V(), acel = new V(), clipe = { w: 0, g: 0, id: null, n: 0 }, acaoV = { w: 0, tipo: null, u: 0 };

  /* ---------- pés: cada um pousa num ponto do mundo e só sai dele no próximo passo ---------- */
  const novoPe = s => ({ s, l: HEROI.LADO[s], apoio: true, x: 0, y: 0, z: 0, yaw: 0, gx: 0, gz: 0, p: 0, u: 0, u0: 0, dur: .25, ix: 0, iy: 0, iz: 0, ip: 0, iyaw: 0, igx: 0, igz: 0, tyaw: 0, tgx: 0, tgz: 0, tp: 0, arco: 0, k: 1, a: new V(), q: new Q(), livre: 0, dedo: 0 });
  const pes = { D: novoPe('D'), E: novoPe('E') }, pivoB = { y: rep.dedaoD.y - rep.peD.y, z: rep.dedaoD.z - rep.peD.z }, pivoC = { y: -nPe, z: .045 }, qPe = new Q(), nor = new V(), CIMA = new V(0, 1, 0), RX = rep.peD.x, RZ = rep.peD.z;
  const chaoEm = (x, z) => { const y = o.position.y, h = solo(x, z, y + .08); return h < y - .5 ? y - .12 : Math.min(h, y + .5); };
  const inclina = (f, x, z, y, pre) => { if (Math.abs(altura(x, z) - y) < .01) { f[pre + 'gx'] = lim((altura(x + .16, z) - altura(x - .16, z)) / .32, -.7, .7); f[pre + 'gz'] = lim((altura(x, z + .16) - altura(x, z - .16)) / .32, -.7, .7); } else f[pre + 'gx'] = f[pre + 'gz'] = 0; };
  // tornozelo de um pé cujo contato está em (x,y,z), girando na ponta (p<0) ou no calcanhar (p>0)
  function tornozelo(f, x, y, z, yaw, p, gx, gz, sai) { const b = p < 0 ? pivoB : pivoC, c = Math.cos(p), s = Math.sin(p), oy = nPe + b.y - (b.y * c - b.z * s), oz = b.z - (b.y * s + b.z * c); nor.set(-gx, 1, -gz).normalize(); qPe.setFromUnitVectors(CIMA, nor); sai.set(Math.sin(yaw) * oz, oy, Math.cos(yaw) * oz).applyQuaternion(qPe); sai.x += x; sai.y += y; sai.z += z; f.q.copy(qPe).multiply(q3.setFromEuler(eu.set(p, yaw - f.l * .10, 0, 'YXZ'))); return sai; }
  function ergue(f, u0 = 0) { f.apoio = false; f.u = f.u0 = u0; f.ix = f.a.x; f.iy = f.a.y; f.iz = f.a.z; f.ip = f.p; f.iyaw = f.yaw; f.igx = f.gx; f.igz = f.gz; }
  function pousa(f, x, z, yaw, forca) { f.apoio = true; f.x = x; f.z = z; f.y = chaoEm(x, z); f.yaw = yaw; inclina(f, x, z, f.y, ''); if (forca > 0) api.aoPisar?.(f.s, x, f.y, z, forca); }
  function giraPara(a, b, w) { return a + MOV.ang(b - a) * w; }

  function passada(dt, e, yaw, v, dx, dz) {
    const px = o.position.x, pz = o.position.z, py = yaw + pernaYaw, sn = Math.sin(py), cs = Math.cos(py), G = MOV.andadura(v, -dx * Math.sin(py) - dz * Math.cos(py)), noChao = e.chao && !e.nado && !(e.cai > .3) && !solto && !(e.monta?.w > .25);
    if (!noChao) { andando = false; for (const f of [pes.D, pes.E]) if (!f.apoio || tAr > .10 || e.nado || e.cai > .3 || !e.salto) { f.apoio = false; f.u = -1; } return; } // no salto, os pés ainda empurram o chão por um instante
    for (const f of [pes.D, pes.E]) if (!f.apoio && f.u < 0) { // voltou ao chão: o pé pousa onde está
      pousa(f, f.a.x, f.a.z, py, 0); f.p = 0; }
    if (!andando && v > .4 && e.quer) { andando = true; // começa pelo pé que está mais atrás
      const at = f => (f.x - px) * dx + (f.z - pz) * dz, prim = !pes.D.apoio ? 'D' : !pes.E.apoio ? 'E' : at(pes.D) <= at(pes.E) ? 'D' : 'E'; fase = prim === 'D' ? G.ap : (G.ap + .5) % 1; for (const s of 'DE') { const f = pes[s]; if (!f.apoio) ergue(f, 0); } }
    else if (andando && (v < .3 || !e.quer && v < .9)) { andando = false; for (const s of 'DE') { const f = pes[s]; if (!f.apoio) { ergue(f); f.dur = .2; f.arco = .03; } } }
    if (andando) { // se o pé de apoio já ficou longe demais atrás (arrancada), a passada apressa
      let est = 0; for (const s of 'DE') { const f = pes[s]; if (f.apoio) est = Math.max(est, -((f.x - px) * dx + (f.z - pz) * dz)); }
      fase = (fase + dt * G.cad * (1 + 1.3 * suave(G.tras * 1.08, G.tras * 1.5, est))) % 1; }
    for (const s of 'DE') { const f = pes[s], lx = f.l * (andando ? lerp(RX * .72, RX * .42, G.corr) : RX + .012);
      if (andando) { const c = (fase + (s === 'E' ? .5 : 0)) % 1, tsw = (1 - G.ap) / G.cad;
        const bx = px + lx * cs + RZ * sn, bz = pz - lx * sn + RZ * cs;
        if (c < G.ap) { const uA = c / G.ap; if (!f.apoio) { const av = v * (G.frente - c / G.cad); pousa(f, bx + dx * av, bz + dz * av, py, lerp(.5, 1, G.pique)); }
          // rolamento do pé: calcanhar, planta e ponta
          f.p = uA < .16 ? lerp(G.toca, 0, suave(0, .16, uA)) : -G.sai * Math.pow(lim((uA - G.rola) / (1 - G.rola), 0, 1), 1.7);
          const lon = (f.x - bx) * dx + (f.z - bz) * dz; if (Math.abs(lon) > .72) { const m = lon - Math.sign(lon) * .72; f.x -= dx * m; f.z -= dz * m; f.y = chaoEm(f.x, f.z); } }
        else { if (f.apoio) ergue(f); const u = lim(((c - G.ap) / (1 - G.ap) - f.u0) / (1 - f.u0), 0, 1); f.u = u; const av = v * ((1 - (c - G.ap) / (1 - G.ap)) * tsw + G.frente), tx = bx + dx * av, tz = bz + dz * av, ty = chaoEm(tx, tz); inclina(f, tx, tz, ty, 't');
          const k = lerp(.8, .5, G.corr), w = lerp(u, u * u * (3 - 2 * u), k); tornozelo(f, tx, ty, tz, py, G.toca, f.tgx, f.tgz, t1); f.a.set(lerp(f.ix, t1.x, w), lerp(f.iy, t1.y, w) + G.sobe * (1 - .85 * suave(.05, .40, f.iy - t1.y)) * Math.sin(Math.PI * Math.pow(u, lerp(.62, .8, G.corr))), lerp(f.iz, t1.z, w)); f.a.y = Math.max(f.a.y, lerp(f.iy, chaoEm(f.a.x, f.a.z) + nPe + .03 * Math.sin(u * Math.PI), Math.min(1, u * 6))); f.a.y = Math.min(f.a.y, lerp(f.a.y, o.position.y + .52, suave(o.position.y + .42, o.position.y + .8, f.a.y)));
          f.p = lerp(f.ip, G.toca, suave(.08, .92, u)) - G.corr * .42 * Math.sin(u * Math.PI) * (1 - u); f.yaw = giraPara(f.iyaw, py, suave(0, .8, u)); f.gx = lerp(f.igx, f.tgx, w); f.gz = lerp(f.igz, f.tgz, w); } }
      else { // parado: passinhos de ajuste quando o corpo girou ou mudou de postura
        const ox = f.l * (RX + .012) + P['d' + s + 'x'], oz = RZ + P['d' + s + 'z'], sb = Math.sin(yaw), cb = Math.cos(yaw), tx = px + ox * cb + oz * sb, tz = pz - ox * sb + oz * cb, ty = yaw + (e.passoFirme ? 0 : f.l * -.06);
        if (f.apoio) { f.p = lerp(f.p, -P['r' + s], MOV.k(16, dt)); const d = Math.hypot(tx - f.x, tz - f.z), a = Math.abs(MOV.ang(ty - f.yaw)); f.erro = Math.max(d / .07, a / .42); }
        else { f.erro = 0; f.u += dt / f.dur; const u = Math.min(1, f.u), w = suave(0, 1, u), y1 = chaoEm(tx, tz); inclina(f, tx, tz, y1, 't'); tornozelo(f, tx, y1, tz, ty, -P['r' + s], f.tgx, f.tgz, t1); f.a.set(lerp(f.ix, t1.x, w), lerp(f.iy, t1.y, w) + f.arco * Math.sin(u * Math.PI), lerp(f.iz, t1.z, w)); f.p = lerp(f.ip, -P['r' + s], w) - .25 * Math.sin(u * Math.PI) * (1 - u); f.yaw = giraPara(f.iyaw, ty, w); f.gx = lerp(f.igx, f.tgx, w); f.gz = lerp(f.igz, f.tgz, w); if (f.u >= 1) pousa(f, tx, tz, ty, .22); } } }
    if (!andando && pes.D.apoio && pes.E.apoio) { const f = pes.D.erro > pes.E.erro ? pes.D : pes.E; if (f.erro > 1) { ergue(f); f.dur = lerp(.27, .15, suave(1, 4, f.erro)); f.arco = lerp(.035, .08, suave(1, 4, f.erro)); } } }

  /* ---------- mãos: alvo (palma), direção da arma e fio, no eixo do tronco ou da visão ---------- */
  const FK = { q: new Q(), o: new V() }, mk = s => ({ s, w: 0, g: new V(), q: new Q(), polo: new V(), fg: new V(), fq: new Q() }), MA = { D: mk('D'), E: mk('E') }, OMBROS = rep.bracoD.clone().add(rep.bracoE).multiplyScalar(.5).sub(rep.peito), bx = new V(), by = new V(), bz = new V(), incQ = new Q(), qm = new Q();
  // monta o giro da mão: o polegar aponta para b e os dedos (o fio da lâmina) para e
  const giraMao = (b, e, sai) => { bz.copy(b).normalize().negate(); by.copy(e).negate(); by.addScaledVector(bz, -by.dot(bz)).normalize(); bx.crossVectors(by, bz); return sai.setFromRotationMatrix(m4.makeBasis(bx, by, bz)); };
  function comecaMao(M) { const a = 'ante' + M.s, h = 'mao' + M.s; M.w = 0; M.q.copy(est[h].q); M.g.copy(palma[M.s]).applyQuaternion(M.q).add(est[h].p); M.polo.copy(est[a].p).sub(est['braco' + M.s].p).addScaledVector(t1.copy(est[h].p).sub(est['braco' + M.s].p), -.5); }
  function levaMao(M, w, g, q, polo) { if (w <= 0) return; M.g.lerp(g, w); M.q.slerp(q, w); t1.copy(M.polo).normalize(); M.polo.copy(t1.lerp(t2.copy(polo).normalize(), w)); M.w = Math.max(M.w, w); }
  // leva um ponto do eixo do tronco (z negativo é a frente) para o espaço de o, inclinando pela mira em volta dos ombros
  const noTronco = (g, mi, sai) => { sai.copy(g).sub(PIVO.o); if (mi) sai.applyQuaternion(incQ.setFromEuler(eu.set(mi, 0, 0))); return sai.add(PIVO.o).applyQuaternion(FK.q).add(FK.o); };
  const dirTronco = (d, mi, sai) => { sai.copy(d); if (mi) sai.applyQuaternion(incQ.setFromEuler(eu.set(mi, 0, 0))); return sai.applyQuaternion(FK.q); };
  function firmaMao(M) { if (M.w <= 0) return; const s = M.s, br = 'braco' + s, an = 'ante' + s, h = 'mao' + s; aw.copy(palma[s]).multiplyScalar(1 - (M.mole || 0)).applyQuaternion(M.q); aw.subVectors(M.g, aw); alcanca(br, an, bracos[s], aw, bw.copy(M.polo));
    // o punho não dobra além do possível; a torção é dividida com o antebraço
    qm.copy(est[an].q).invert().multiply(M.q); const n = Math.hypot(qm.y, qm.w) || 1; q1.set(0, qm.y / n, 0, qm.w / n); if (q1.w < 0) q1.set(0, -q1.y, 0, -q1.w); q2.copy(qm).multiply(q3.copy(q1).invert()); if (q2.w < 0) q2.set(-q2.x, -q2.y, -q2.z, -q2.w); const an2 = 2 * Math.acos(Math.min(1, q2.w)); if (an2 > 1.15) q2.slerp(q3.identity(), 1 - 1.15 / an2); if (M.mole) { q2.slerp(q3.identity(), M.mole); q1.slerp(q3, M.mole * .8); }
    q3.identity().slerp(q1, .5); osso[an].quaternion.multiply(q3); resolve(an); osso[h].quaternion.copy(q3.invert()).multiply(q2).multiply(q1); resolve(h); }

  /* ---------- arco: corda e flecha próprias, para puxar e soltar ---------- */
  let arco = null, besta = null; const noCorda = new V();
  function montaArco(g, mad, id) { const c = copiaForma.c[id + 'Nu'].corda, r = { mad, puxa: 0, soltou: false, a: new V(...c.a), b: new V(...c.b), z: c.z, fios: [], fl: modeloFlecha() }; for (let i = 0; i < 2; i++) { const m = new T.Mesh(HEROI.fio ||= new T.CylinderGeometry(.0026, .0026, 1, 5, 1).translate(0, .5, 0), HEROI.fioM ||= new T.MeshStandardMaterial({ color: '#e9dfc6', roughness: .8 })); m.castShadow = true; g.add(m); r.fios.push(m); } r.fl.visible = false; g.add(r.fl); if (DADOS.itens[id].dupla) { r.fl2 = modeloFlecha(); r.fl2.position.set(0, .045, 0); r.fl.add(r.fl2); } return r; }
  function quadroArco(puxa, solta) { const f = 1 + puxa * .5, y = 1 - puxa * .07; arco.mad.scale.set(1, y, f); // a madeira verga e a corda vibra ao soltar
    noCorda.set(0, 0, arco.z + puxa * .34 + (solta ? ML.corda.x : 0)); [arco.a, arco.b].forEach((p, i) => { const m = arco.fios[i]; m.position.set(p.x, p.y * y, p.z * f); t1.copy(noCorda).sub(m.position); m.scale.set(1, t1.length(), 1); m.quaternion.setFromUnitVectors(CIMA, t1.normalize()); }); }

  /* ---------- besta: a corda vai da noz (armada) até a frente, e o virote fica na calha ---------- */
  function montaBesta(g) { const r = { fios: [], fl: modeloVirote(), foi: false }; for (let i = 0; i < 2; i++) { const m = new T.Mesh(HEROI.fio ||= new T.CylinderGeometry(.0026, .0026, 1, 5, 1).translate(0, .5, 0), HEROI.fioM ||= new T.MeshStandardMaterial({ color: '#e9dfc6', roughness: .8 })); m.castShadow = true; g.add(m); r.fios.push(m); } r.fl.position.set(0, BESTA.y + .012, BESTA.noz - .22); g.add(r.fl); return r; }
  function quadroBesta(puxa, tem) { noCorda.set(0, BESTA.y, lerp(BESTA.solta, BESTA.noz, puxa)); [1, -1].forEach((l, i) => { const m = besta.fios[i]; m.position.set(l * BESTA.x, BESTA.y - .004, BESTA.z + .035 * puxa); t1.copy(noCorda).sub(m.position); m.scale.set(1, t1.length(), 1); m.quaternion.setFromUnitVectors(CIMA, t1.normalize()); }); besta.fl.visible = tem; }

  /* ---------- armas nas mãos ---------- */
  function poe(id) { if (item) mao.remove(item); item = null; arco = besta = null; if (id) { const m = EMPUNHA[id] || EMPUNHA.padrao;
      if (EH_ARCO(id)) { item = new T.Group(); const mad = formaArcoNu(id); item.add(mad); arco = montaArco(item, mad, id); quadroArco(0); } else item = modeloItem(id); if (id === 'besta') { besta = montaBesta(item); quadroBesta(1, true); }
      item.rotation.set(m.x, 0, m.z, 'XYZ'); mao.add(item); } api.item = id; mostraArma(); }
  function mostraArma() { const id = api.item, some = guardado && DADOS.itens[id]?.tipo !== 'comida'; if (item) item.visible = !guardado; malha.punho.visible = id !== 'espada' || !!some; }

  const lista = (P, a) => { for (const k in a) P[k] = a[k]; }, gv = new Float32Array(16), gv0 = new Float32Array(16), vg = new V(), vb = new V(), ve = new V(), vp = new V(), qa = new Q();
  // aplica um alvo de mão dado no eixo do tronco: palma g, polegar/arma b, dedos/fio e, cotovelo polo
  function poeMao(M, w, g, b, e, polo, mi = 0) { if (w <= 0) return; noTronco(g, mi, vg); giraMao(dirTronco(b, mi, vb), dirTronco(e, mi, ve), qa); levaMao(M, w, vg, qa, dirTronco(polo, 0, vp)); }
  const c1 = new V(), c2 = new V(), c3 = new V(), c4 = new V(), PIVO = { o: OMBROS.clone() };

  let wMonta = 0; const api = { quadrilY: rep.quadril.y, o, malha, tronco: osso.peito, cab, item: null, osso, aoPisar: null, pes, fase: 0,
    segura(id) { api.troca = null; poe(id); },
    trocaPara(id) { api.troca = { id, t: 0, dur: .42, feito: false }; },
    impulso(dir, f) { const a = MOV.ang(dir - o.rotation.y); ML.dorX.v += Math.cos(a) * 9 * f; ML.dorZ.v -= Math.sin(a) * 9 * f; ML.dorY.v += Math.sin(a) * 6 * f; ML.afunda.v -= 1.6 * f; }, // dir: de onde veio a pancada
    pontaDoArco(v) { return v.copy(MA.D.g).applyQuaternion(o.quaternion).add(o.position); }, // de onde a flecha sai, no mundo
    apara(f, perfeita) { ML.apara.v += (perfeita ? -3.2 : 4.2) * f; if (!perfeita) ML.afunda.v -= .9 * f; }, // pancada na guarda: cede para trás; na defesa perfeita, empurra para a frente
    salta() { ML.afunda.v -= 1.7; }, pousa(vy) { ML.afunda.v -= Math.min(9, vy * .85); },
    anima(dt, t, e) { // e: ver atualizaJogador em jogo.js
      if (dt <= 0) return; const id = this.item, tipo = TIPO_MAO(id), yaw = o.rotation.y, K = r => MOV.k(r, dt);
      if (yaw0 === null || op.distanceTo(o.position) > 3) { yaw0 = yaw; for (const s of 'DE') { const f = pes[s], x = o.position.x + Math.cos(yaw) * f.l * RX, z = o.position.z - Math.sin(yaw) * f.l * RX; f.a.set(x, o.position.y + nPe, z); pousa(f, x, z, yaw, 0); f.p = f.livre = 0; } vA.set(e.vx, 0, e.vz); vS.copy(vA); }
      /* ----- grandezas do movimento ----- */
      vS.lerp(t1.set(e.vx, 0, e.vz), K(16)); velS = vS.length(); const v = velS, sy = Math.sin(yaw), cy = Math.cos(yaw), dx = v > .05 ? vS.x / v : -sy, dz = v > .05 ? vS.z / v : -cy;
      t1.set((e.vx - vA.x) / dt, 0, (e.vz - vA.z) / dt); vA.set(e.vx, 0, e.vz); acel.lerp(t1, K(10)); const aFr = lim(-acel.x * sy - acel.z * cy, -18, 18); rumo += (lim(MOV.ang(yaw - yaw0) / dt, -7, 7) - rumo) * K(9); yaw0 = yaw;
      wAr += ((!e.chao && !e.nado && !e.cai ? 1 : 0) - wAr) * K(e.chao ? 13 : 11); wNado += ((e.nado ? 1 : 0) - wNado) * K(5); wRaso += ((e.nado ? 0 : suave(.45, .95, e.agua)) - wRaso) * K(6); wPrim += ((e.prim ? 1 : 0) - wPrim) * (dt > .1 ? 1 : K(20)); wCai = e.cai || 0; tAr = e.chao || e.nado ? 0 : tAr + dt; if (wAr < .002) wAr = 0; if (wNado < .002) wNado = 0;
      const mv = suave(.2, 1, velS) * (e.nado ? 0 : 1), k1 = 1 - mv, G = MOV.andadura(velS), corr = G.corr, pique = G.pique; wGuarda += ((e.alerta && !e.nado && !e.cai ? 1 : 0) * (1 - corr) - wGuarda) * K(5);
      // quando anda de lado ou de costas encarando a mira, o quadril e as pernas acompanham o caminho
      let ang = v > .3 ? MOV.ang(Math.atan2(-dx, -dz) - yaw) : 0; if (Math.abs(ang) > 1.9) ang = MOV.ang(ang + Math.PI); if (e.nado) ang = 0; pernaYaw += (lim(ang, -1.25, 1.25) * mv - pernaYaw) * K(10);

      /* ----- estado de cada camada de ação ----- */
      const g = e.golpe; if (g >= 0) { if (clipe.n !== e.clipeN) { clipe.n = e.clipeN; gv0.set(gv); clipe.tem = clipe.w > .25; } clipe.g = g; clipe.id = e.clipeId; clipe.i = e.clipe; }
      const cTipo = TIPO_MAO(clipe.id), saiG = cTipo === 'corpo' ? (e.fila ? 1 : 1 - suave(.70, 1, clipe.g)) : cTipo === 'arco' || cTipo === 'besta' ? 1 - suave(.80, 1, clipe.g) : 1 - suave(.80, 1, clipe.g); clipe.w += ((g >= 0 ? saiG : 0) - clipe.w) * K(g >= 0 && clipe.g < .5 ? 22 : 13); if (clipe.w < .004) clipe.w = 0;
      if (e.acao) { acaoV.tipo = e.acao.tipo; acaoV.u = e.acao.u; acaoV.a = e.acao; } acaoV.w += ((e.acao ? suave(0, .2, e.acao.u) * (1 - suave(.72, 1, e.acao.u)) : 0) - acaoV.w) * K(e.acao ? 24 : 14); if (acaoV.w < .004) acaoV.w = 0; const wA = acaoV.w, uA = acaoV.u;
      let wT = 0; if (api.troca) { const c = api.troca; c.t += dt / c.dur; if (!c.feito && (c.t > .46 || g >= 0)) { c.feito = true; poe(c.id); } wT = suave(0, .4, c.t) * (1 - suave(.52, 1, c.t)); if (c.t >= 1) api.troca = null; }
      const wS = cTipo === 'corpo' ? clipe.w : 0, wF = cTipo === 'arco' ? clipe.w : 0, wX = cTipo === 'besta' ? clipe.w : 0, wC = cTipo === 'comida' ? clipe.w : 0;
      { const guarda = e.nado && g < 0 && wNado > .15 || wA > .15 && ['bebe', 'carne'].includes(acaoV.tipo) && tipo === 'comida' || !!e.costas && wCai > .05 || wMonta > .5 && g < 0 && clipe.w < .04 && !!id && id !== 'tocha' && id !== 'cajado'; if (guarda !== !!guardado) { guardado = guarda; mostraArma(); } }
      if (wS > 0) { const L = GOLPES[clipe.id] || GOLPES.espada; gv[15] = 0; MOV.curva(L[clipe.i % L.length], clipe.g, gv); if (clipe.tem) { const u = suave(0, .15, clipe.g); for (let i = 0; i < 16; i++) gv[i] = lerp(gv0[i], gv[i], u); } }

      /* ----- parado, andando, trotando e correndo ----- */
      const fad = e.fadiga * (e.cai ? 0 : 1); resp += dt * lerp(1.7, 5.2, Math.max(fad, velS * .06)); const r = Math.sin(resp), rA = lerp(1, 3.2, fad); nadoF += dt;
      const w = fase * 6.28319, cD = Math.cos(w), ap2 = Math.cos((fase - G.ap / 2) * 6.28319), sob = Math.cos((fase - G.ap / 2) * 12.56637), ow = (Math.sin(t * .47) + Math.sin(t * .31 + 2) * .7) * .6 * k1 * (1 - wGuarda), freia = lim(aFr * .011, -.16, .13); limpa(P);
      P.hy = -.018 * k1 + r * .0022 * rA * k1 + mv * lerp(-.024 + sob * .017, -.040 - sob * lerp(.030, .040, pique), corr); P.hx = ow * .030 + mv * ap2 * lerp(.022, .010, corr);
      P.qx = -mv * lerp(.015, .07, corr) - pique * .05 - freia * .5; P.qy = cD * lerp(.09, .15, corr) * mv; P.qz = mv * ap2 * lerp(.045, .05, corr) + ow * .035;
      const banco = lim(velS * rumo * .013, -.26, .26) * mv; P.qz += banco * .6; P.hx -= banco * .5;
      P.px = r * .013 * rA * k1 - mv * lerp(.03, .07, corr) - pique * .07 - freia * .8 - fad * .20 * k1; P.py = -cD * lerp(.20, .36, corr) * mv + ow * .04; P.pz = -(P.qz - banco * .6) * .8 - ow * .02 + banco * .3; P.cz = 0;
      const olharA = e.olhar === undefined || Math.abs(e.olhar) > 2.1 || e.prim ? 0 : lim(e.olhar, -1.15, 1.15); olhaS += (olharA * (1 - .35 * corr) - olhaS) * K(6); P.ky = olhaS * .62 + (Math.sin(t * .37) * Math.sin(t * .23) * .30) * k1 * (1 - Math.min(1, Math.abs(olhaS) * 2)) * (1 - wGuarda); P.py += olhaS * .22; P.kx = lim(e.mira || 0, -.7, .7) * .7 - fad * .12 * k1 + mv * sob * .015;
      // braços: cada um acompanha a perna do lado oposto; o cotovelo fecha quando a mão vai à frente
      const amp = lerp(lerp(.30, .46, suave(.6, 1.8, velS)), lerp(.60, .78, pique), corr), cb = Math.cos(w - .18), cot = lerp(.20, lerp(1.25, 1.38, pique), corr), abre = lerp(.07, .13, corr) + r * .008 * rA;
      P.bDx = mv * (-cb * amp + lerp(0, -.12, corr)) + .04 * k1; P.bEx = mv * (cb * amp + lerp(0, -.12, corr)) + .04 * k1; P.aD = lerp(.16, cot - cb * lerp(.14, .22, corr), mv); P.aE = lerp(.16, cot + cb * lerp(.14, .22, corr), mv); P.bDz = abre; P.bEz = -abre; P.bDy = .30 * corr * mv + .10; P.bEy = -P.bDy; P.gE = .28 + .42 * mv * corr; P.gD = id ? 1 : P.gE; P.mD = P.mE = .06;
      if (tipo === 'corpo' && !EM_PE.has(id)) { P.bDx = P.bDx * lerp(1, .60, mv) - .06 * k1 + .02; P.aD = lerp(.42, lerp(.50, .95 - cb * .10, corr), mv); P.bDz += .12; P.bDy = -.14; const lam = lerp(-.16, lerp(-.10, .28 - cb * .10, corr), mv); /* o punho segura a lâmina quase firme enquanto o braço balança */ P.mD = lim(lam - P.bDx - P.aD - P.px - P.qx, -1.1, .5); }
      if (EM_PE.has(id)) { P.bDx = .62 - cb * .10 * mv; P.aD = 1.30 + r * .02 - cb * .05 * mv; P.mD = -.25; P.bDz = .20; P.bDy = -.05; }
      if (id === 'besta') { P.bDx = P.bDx * .35 + .30; P.aD = 1.05 - cb * .05 * mv; P.bDz += .10; P.mD = -.05; P.bDy = .25; } if (wX > 0) P.px = lerp(P.px, (e.mira || 0) * .22, wX);
      if (EH_ARCO(id)) { P.bDx = P.bDx * .5; P.aD = lerp(.30, .8, corr * mv); P.bDz += .12; P.mD = .1; P.bDy = -.1; }
      if (tipo === 'comida') { P.aD = Math.max(P.aD, .85); P.mD = -.1; P.gD = .75; }
      if (wGuarda > 0) { const gw = wGuarda; P.hy -= .055 * gw * k1; P.px -= .07 * gw; P.qy -= .20 * gw * k1; P.py -= .16 * gw * k1; P.dEz = -.17 * gw; P.dDz = .15 * gw; P.dDx = .05 * gw; P.bEx = lerp(P.bEx, .55, gw * .8); P.aE = lerp(P.aE, 1.15, gw * .8); P.bEz -= .12 * gw; P.hy += Math.sin(t * 2.6) * .006 * gw * k1; P.hx += Math.sin(t * 1.3) * .014 * gw * k1; }
      if (wRaso > 0) { const a = wRaso * (1 - wNado); P.bDz += .45 * a; P.bEz -= .45 * a; P.aD = lerp(P.aD, 1.15, a * .8); P.aE = lerp(P.aE, 1.15, a * .8); P.bDx = lerp(P.bDx, .35 + P.bDx * .4, a); P.bEx = lerp(P.bEx, .35 + P.bEx * .4, a); P.px -= .06 * a; }

      /* ----- agachar para mexer em coisas; passo e quadril nos golpes; postura do arqueiro ----- */
      if (wA > 0) { const A = AGACHA[acaoV.tipo]; if (A) { const a = wA * (acaoV.tipo === 'fruta' ? 1 : k1); P.hy += A.hy * a; P.qx += A.qx * a; P.px += A.px * a; P.dEz = lerp(P.dEz, A.dE, a); P.dDz = lerp(P.dDz, A.dD, a); P.rD = A.rD * a; { const dist = Math.hypot(acaoV.a.x - o.position.x, acaoV.a.z - o.position.z), vai = lim(dist - A.perto, 0, .34) * a; P.hz -= vai; P.dEz -= vai; } P.hz += A.hz * a; P.kx = lerp(P.kx, A.kx, a); P.ky *= 1 - a; } }
      if (wS > 0) { const a = wS, b = a * lerp(1, .45, mv); P.py = lerp(P.py, gv[9], a); P.px += gv[10] * a; P.qy += gv[11] * b; P.hz += gv[12] * b * k1; P.hy += gv[13] * b * k1; P.qx -= .05 * b; const ps = suave(.02, .1, clipe.g) * (1 - suave(.74, .9, clipe.g)) * a * k1 * (e.prim ? 0 : 1); P.dEz = lerp(P.dEz, -.30, ps * (gv[14] > 0 ? 0 : 1)); P.dDz = lerp(P.dDz, gv[14] > 0 ? -.22 : .10, ps); P.dEz = lerp(P.dEz, .10, gv[14] > 0 ? ps : 0); P.ky = P.ky * (1 - a); P.bEx = lerp(P.bEx, .35 - gv[9] * .7, a); P.bEz = lerp(P.bEz, -.45, a); P.aE = lerp(P.aE, 1.05, a); P.bEy = lerp(P.bEy, 0, a); }
      const mi = lim(e.mira || 0, -1.1, 1); let tiroPuxa = 0;
      if (wF > 0) { const a = wF; P.qy = lerp(P.qy, .55 * lerp(1, .4, mv), a); P.py = lerp(P.py, .42 + (1 - lerp(1, .4, mv)) * .5, a); P.px = lerp(P.px, mi * .22, a); P.qx = lerp(P.qx, mi * .08, a); P.kx = lerp(P.kx, mi * .75, a); P.ky = lerp(P.ky, 0, a); P.dEz = lerp(P.dEz, .16, a); P.dEx = lerp(P.dEx, -.02, a); P.dDz = lerp(P.dDz, -.18, a); P.hy -= .02 * a * k1; }

      /* ----- no ar: sobe recolhendo as pernas, cai procurando o chão ----- */
      if (wAr > 0) { mistura(S, P, 1); const cai = suave(1.5, -4, e.vy), an = Math.min(1, velS / 4), f0 = fase < .5 ? 1 : -1; lista(S, { hy: 0, hx: 0, qx: lerp(-.10, .02, cai) - .05 * an, px: lerp(-.10, -.16, cai), qz: 0, py: 0, qy: 0, kx: lerp(.12, -.10, cai) });
        const fr = f0 > 0 ? 'D' : 'E', tr = f0 > 0 ? 'E' : 'D'; S['L' + fr + 'y'] = lerp(.26, .10, cai); S['L' + fr + 'z'] = lerp(-.20, -.16, cai) * (.5 + .5 * an); S['L' + fr + 'p'] = lerp(-.35, .05, cai); S['L' + tr + 'y'] = lerp(.16, .05, cai); S['L' + tr + 'z'] = lerp(.26, .10, cai) * (.4 + .6 * an); S['L' + tr + 'p'] = lerp(-.95, -.35, cai); S.LDx = .02; S.LEx = -.02;
        S.bDx = lerp(.35, .25, cai) - .5 * an * f0 * (1 - cai); S.bEx = lerp(.35, .25, cai) + .5 * an * f0 * (1 - cai); S.bDz = lerp(.35, .85, cai); S.bEz = -S.bDz; S.aD = Math.max(P.aD, lerp(.9, .6, cai)); S.aE = lerp(1.0, .6, cai); if (EM_PE.has(id)) lista(S, { bDx: .7, aD: 1.2, bDz: .3 }); mistura(P, S, wAr); }
      /* ----- na água: crawl na superfície, peito debaixo dela, parado boia de pé mexendo mãos e pernas ----- */
      const nav = suave(.5, 1.5, velS); let wMergulho = 0; if (wNado > 0) { nadoV += ((e.nado ? nav : 0) - nadoV) * K(5); nadoP += ((e.sub ? 1 : 0) - nadoP) * K(4); wMergulho = nadoP; const n = Math.max(nadoV, nadoP * .75), cr = nadoF * 5.0, pt = nadoF * 4.4, bat = nadoF * 15, ps = Math.sin(pt), rola = Math.sin(cr) * .42 * n * (1 - nadoP); mergV += (lim(e.vy, -2.2, 2.2) - mergV) * K(5);
        const ix = lerp(-1.36, -1.42 + mergV * .30, nadoP); limpa(S); lista(S, { hy: lerp(-.20 + Math.sin(t * 2) * .012, .04 * (1 - nadoP), n), hz: .30 * n, qx: lerp(-.10, ix, n), py: rola, qy: 0, px: .10 * n, kx: lerp(.12, .55, n), ky: -rola * .5 + Math.max(0, Math.sin(cr + .6)) * .5 * n * (1 - nadoP), gD: .12, gE: .12, bDx: .6, bEx: .6, aD: .6, aE: .6, bDz: .6, bEz: -.6 });
        // pernada: batida alternada no crawl, tesoura de rã no peito, pedalada quando parado
        const ra = suave(-.2, 1, Math.sin(pt + 1.2)) * nadoP; for (const s of 'DE') { const l = s === 'D' ? 1 : -1, bt = Math.sin(bat + (l > 0 ? 0 : Math.PI)), pd = nadoF * 3.4 + (l > 0 ? 0 : Math.PI), L = 'L' + s; S[L + 'x'] = l * (lerp(.05 + Math.cos(pd) * .05, -.05, n) + ra * .20 * n); S[L + 'y'] = lerp(.18 + Math.sin(pd) * .10, .035 + ra * .36, n); S[L + 'z'] = lerp(-.10 + Math.cos(pd) * .15, bt * .115 * (1 - nadoP * .85) + ra * -.10, n); S[L + 'p'] = lerp(-.5, lerp(-1.15, -.4, ra), n); } mistura(P, S, wNado); }
      /* ----- cair desacordado e levantar ----- */
      if (wCai > 0) { const a = suave(0, .42, wCai), b = suave(.34, .95, wCai); limpa(S); lista(S, { hy: lerp(-.40 * a, -.775, b), hz: lerp(-.04 * a, -.30, b), qx: lerp(-.18 * a, -1.50, b), px: lerp(-.45 * a, .02, b), qz: .10 * b, py: .06 * b, kx: lerp(-.4 * a, .15, b), ky: lerp(0, .95, b), kz: 0, bDx: .3, bEx: .3, aD: .5, aE: .5, bDz: .2, bEz: -.2, gD: id ? 1 : .3, gE: .3, LDx: .05, LEx: -.10, LDy: .02 * b, LEy: .10 * b, LDz: .02, LEz: -.03, LDp: -1.15, LEp: -1.2, dDz: .22 * a, dEz: -.06 * a, rD: 1.0 * a, rE: .5 * a }); { const m = Math.sin(b * Math.PI); S.hy += .13 * m; S.LDy += .36 * m; S.LEy += .30 * m; S.px += -.12 * m; } // passa de joelhos, tanto ao cair quanto ao levantar
        mistura(P, S, Math.min(1, wCai * 6)); }
      /* ----- derrubado de costas por um chefão: queda, luta com braços e pernas contra o bicho, mordida; volta sentando e agachando ----- */
      if (wCai > 0 && e.costas) { const a = suave(0, .45, wCai), b = suave(.30, .95, wCai), pr = e.preso, lt = pr ? 1 : 0, px = pr ? pr.puxao : 0, mo = e.morto ? 1 : 0, vv = b * lt * (e.calmo ? .5 : 1), s1 = Math.sin(t * 13), s2 = Math.sin(t * 9.3 + 1), m = Math.sin(b * Math.PI); limpa(S);
        lista(S, { hy: lerp(-.42 * a, -.80, b) + .03 * vv * Math.abs(s2) + .07 * px, hz: lerp(.10 * a, .34, b), qx: lerp(.20 * a, 1.46, b) - .10 * px, qy: .05 * vv * s1, qz: .06 * vv * s2, px: lerp(-.50 * a, .06, b) - .16 * vv - .16 * px, py: .10 * vv * s1, kx: lerp(-.25 * a, -.10 - .42 * lt, b), ky: (.30 * s2 * vv + .75 * mo) * b, kz: .10 * s1 * vv, bDx: 1.1, bEx: 1.1, aD: .9, aE: .9, bDz: .5, bEz: -.5, gD: .35, gE: .35 });
        lista(S, { LDx: .07, LEx: -.09, LDy: b * (.30 - .16 * mo + .07 * vv * s1 + .10 * px), LEy: b * (.38 - .32 * mo - .07 * vv * s1 + .10 * px), LDz: b * (.05 - .10 * px) - .12 * m, LEz: b * (.05 - .12 * vv * Math.max(0, s2)) - .12 * m, LDp: b * (-1.25 + .5 * mo), LEp: b * (-1.3 + .4 * mo), dDz: -.10 * a, dEz: -.24 * a, rE: .2 * a }); S.LDy += .20 * m; S.LEy += .26 * m;
        mistura(P, S, Math.min(1, wCai * 6)); }

      /* ----- agachado: quadril baixo, tronco à frente, um pé adiantado; levanta um pouco no golpe ----- */
      const wG = (e.agacha || 0) * (1 - wNado) * (1 - wAr) * (1 - Math.min(1, wCai * 4)) * (1 - wEsq) * (1 - wS * .35);
      if (wG > 0) { const b = wG; P.hy = lerp(P.hy, -.37 + P.hy * .4 + r * .003, b); P.hz += .07 * b; P.qx -= .30 * b; P.px -= .34 * b; P.py += .10 * k1 * b; P.kx += .06 * b; P.dEz = lerp(P.dEz, -.24, b); P.dDz = lerp(P.dDz, .17, b); P.dDx = lerp(P.dDx, .06, b); P.dEx = lerp(P.dEx, -.04, b); P.rD = lerp(P.rD, .55, b * k1); P.bEx = lerp(P.bEx, .62 + P.bEx * .35, b); P.aE = lerp(P.aE, .95, b); P.bEz -= .16 * b; P.bDx += .34 * b; P.aD += .22 * b; P.mD -= .18 * b; P.bDz += .10 * b; }
      /* ----- sentado, com os antebraços nas coxas; ao falar, a mão esquerda e a cabeça acompanham ----- */
      if (e.senta) { const b = e.senta, f = e.fala || 0, s1 = Math.sin(t * 2.3) * Math.sin(t * .9 + 1), s2 = Math.sin(t * 3.1 + .6); limpa(S); lista(S, { hy: e.assento + .10 - rep.quadril.y, qx: -.10, px: -.30 + r * .018 + .07 * f, py: olhaS * .28 + .05 * f * s1, pz: .02 * Math.sin(t * .4), kx: -.06 - .10 * (1 - f) * (1 - Math.min(1, Math.abs(olhaS) * 3)) + .07 * f * s2, ky: olhaS * .72 + .06 * f * s1, kz: .05 * f * s1, bDx: .52, bDy: .10, bDz: .16, aD: .98, mD: -.15, bEx: lerp(.52, .66 + .12 * s1, f), bEy: -.10, bEz: lerp(-.16, -.24, f), aE: lerp(.98, 1.35 + .28 * s2, f), mE: -.15 + .25 * f * s1, gD: .45, gE: lerp(.45, .15, f), dDx: .07, dEx: -.07, dDz: -.44, dEz: -.36 }); mistura(P, S, b); }

      /* ----- guarda do bloqueio: joelhos dobrados, pé esquerdo à frente, tronco encolhido atrás da arma ----- */
      const wB = (e.bloq || 0) * (1 - wNado) * (1 - Math.min(1, wCai * 4)) * (1 - wS), wQ = e.quebra >= 0 ? suave(0, .10, e.quebra) * (1 - suave(.50, 1, e.quebra)) : 0; MOV.mola(ML.apara, 0, 15, .55, dt); const ap = lim(ML.apara.x, -.20, .26);
      if (wB > 0) { const b = wB; P.hy += (-.085 + Math.sin(t * 2.6) * .004) * b; P.hz += .03 * b * k1; P.qx = lerp(P.qx, -.05, b); P.qy = lerp(P.qy, -.22 * k1, b); P.px = lerp(P.px, -.15, b); P.py = lerp(P.py, .16 * k1, b); P.kx = lerp(P.kx, -.04 + lim(e.mira || 0, -.5, .5) * .5, b); P.ky = lerp(P.ky, .05, b); P.dEz = lerp(P.dEz, -.21, b); P.dDz = lerp(P.dDz, .17, b); P.dDx = lerp(P.dDx, .05, b); P.dEx = lerp(P.dEx, -.02, b); P.rD = lerp(P.rD, .22, b); P.gE = lerp(P.gE, 1, b); }
      if (wB > 0 || Math.abs(ap) > 1e-3) { P.px += ap * .9; P.hz += ap * .45; P.hy -= Math.abs(ap) * .25; P.kx -= ap * .5; }
      // guarda quebrada: os braços se abrem, o tronco vai para trás e o corpo cambaleia até se firmar
      if (wQ > 0) { const a = wQ, s1 = Math.sin(e.quebra * 9); P.px = lerp(P.px, .34, a); P.qx = lerp(P.qx, .10, a); P.hy -= .10 * a; P.hz = lerp(P.hz, .10, a); P.py = lerp(P.py, -.30, a); P.pz += s1 * .14 * a; P.hx += s1 * .05 * a; P.kx = lerp(P.kx, .22, a); P.kz += s1 * .16 * a; P.dDz = lerp(P.dDz, .24, a); P.dEz = lerp(P.dEz, -.06, a); P.rD = lerp(P.rD, .3, a); P.gE = lerp(P.gE, .1, a); }
      /* ----- esquiva: rolamento por cima do ombro, com o corpo encolhido, ou passo curto com um salto rente ao chão ----- */
      const q = e.esq >= 0 ? e.esq : -1, rola = q >= 0 && e.esqTipo === 'rola'; if (q >= 0) wGira = rola ? suave(0, .13, q) * (1 - suave(.80, 1, q)) : 0; else wGira *= 1 - K(16); if (wGira < .004) wGira = 0; const pulo = q >= 0 && !rola ? suave(0, .16, q) * (1 - suave(.72, 1, q)) : 0;
      wEsq = q >= 0 ? Math.max(wGira, pulo) : wEsq * (1 - K(16)); if (wEsq < .004) wEsq = 0; solto = rola ? q > .13 && q < .80 : q > .14 && q < .70; let encolhe = 0; contato = 0;
      if (rola && wGira > 0) { const u = lim((q - .05) / .74, 0, 1), th = -6.28319 * lerp(u, suave(0, 1, u), .45), T0 = encolhe = suave(.06, .27, q) * (1 - suave(.68, .90, q)), c = Math.cos(th), s = Math.sin(th), mg = suave(.10, .30, q) * (1 - suave(.55, .75, q)); limpa(S); contato = suave(.10, .22, q) * (1 - suave(.78, .92, q));
        lista(S, { hy: lerp(-.30, -.46, suave(.5, .8, q)), hz: -(s * .20 - c * .13) * T0 - .13 * T0, qx: MOV.ang(th), qy: .20 * mg, qz: .22 * mg, px: lerp(-.45, -1.05, T0), kx: lerp(-.25, -.95, T0), py: .12 * mg, bDx: 1.0, bEx: 1.0, aD: 1.2, aE: 1.2, bDz: .25, bEz: -.25, gD: 1, gE: lerp(.1, .6, T0) });
        lista(S, { LDx: .02, LEx: -.02, LDy: lerp(.30, .50, T0), LEy: lerp(.24, .47, T0), LDz: lerp(.05, -.17, T0), LEz: lerp(-.10, -.20, T0), LDp: lerp(-.3, -.55, T0), LEp: lerp(-.2, -.45, T0), dDz: .14, dEz: -.16, rD: .5 }); { const k = P.qx + MOV.ang(S.qx - P.qx); P.qx = S.qx = k; } mistura(P, S, wGira); }
      else if (pulo > 0) { const a = Math.sin(lim((q - .10) / .68, 0, 1) * Math.PI), X = e.esqX, Z = e.esqZ, fp = wPrim, G = .24 + .12 * fp; P.hy += -G * pulo + a * .15; P.px += -(.16 + .10 * Math.max(0, Z)) * pulo; P.qx += -Z * .16 * pulo; P.qz += -X * .20 * pulo; P.pz += X * .10 * pulo; P.kx += .16 * pulo; const vai = suave(.18, .66, q), pri = X < -.5 ? 'E' : 'D'; for (const s of 'DE') { const l = HEROI.LADO[s], L = 'L' + s, r = s === pri ? lerp(-.12, .30, vai) : lerp(-.34, -.16, vai); /* a perna do lado do movimento abre e pousa primeiro; a outra empurra e recolhe */ P[L + 'x'] = (l * .05 + X * r) * pulo; P[L + 'y'] = (G - .11 + a * (s === pri ? .04 : .09)) * pulo; P[L + 'z'] = Z * r * pulo; P[L + 'p'] = lerp(-.5, s === pri ? -.15 : .10, vai) * pulo; } P.bDz += .30 * pulo; P.bEz -= .42 * pulo; P.bEx = lerp(P.bEx, .55, pulo); P.aE = lerp(P.aE, 1, pulo); P.aD = Math.max(P.aD, .8 * pulo); P.dEz = lerp(P.dEz, -.16, pulo); P.dDz = lerp(P.dDz, .16, pulo); }

      /* ----- montado: pernas abertas em volta do cavalo, mãos nas rédeas. e.monta = { w: 0 a 1, v: m/s, f: fase da passada, torce: para onde o tronco gira, sobe: no ar } (cavalo.js) ----- */
      const M_ = e.monta, wM = M_ ? M_.w * (1 - Math.min(1, wCai * 6)) : 0; wMonta = wM;
      if (wM > 0) { const gal = suave(6, 10, M_.v), tr = suave(2.4, 3.6, M_.v) * (1 - gal), f1 = M_.f * 6.28319, bt = Math.sin(f1), lo = Math.sin(t * .6) * .5 * (1 - suave(0, 1, M_.v)), age = Math.max(wS, wF, wC), sb = M_.sobe || 0; limpa(S);
        lista(S, { hy: tr * (.035 + .035 * bt) + gal * (.05 + .015 * bt) + sb * .07, hz: -gal * .03 - sb * .05, qx: -.04 - gal * .20 - sb * .14, px: -.03 + r * .012 - tr * .05 - gal * .18 + gal * .05 * bt - sb * .10, py: (M_.torce || 0) + (gv[9] || 0) * .75 * wS + .55 * wF, pz: lo * .03, kx: lerp(-.02, .30, gal) + lim(e.mira || 0, -.7, .7) * .45, ky: olhaS * .62 * (1 - age), bDx: .34 + gal * .28 + tr * .02 * bt, bDy: -.10, bDz: .15, aD: 1.12 + gal * .10 - gal * .10 * bt, mD: -.12, bEx: .34 + gal * .28, bEy: .10, bEz: -.15, aE: 1.12 + gal * .10 - gal * .10 * bt, mE: -.12, gD: 1, gE: .9 });
        if (wS > 0) { S.px += gv[10] * .7 * wS; } if (wF > 0) S.px = lerp(S.px, (e.mira || 0) * .22, wF); if (EM_PE.has(id)) lista(S, { bDx: .72, aD: 1.25, bDz: .30, mD: -.25 });
        for (const s of 'DE') { const l = s === 'D' ? 1 : -1, L = 'L' + s; S[L + 'x'] = l * (.265 - RX * .5); S[L + 'y'] = .235 + gal * .07 + tr * (.012 - .012 * bt) + sb * .05; S[L + 'z'] = -.075 + gal * .10 + sb * .06 + lo * .008 * l; S[L + 'p'] = .10 - gal * .10; }
        mistura(P, S, wM); }

      /* ----- molas: aterrissagem, freada e pancadas ----- */
      MOV.mola(ML.afunda, 0, 13, .62, dt); MOV.mola(ML.dorX, 0, 11, .45, dt); MOV.mola(ML.dorZ, 0, 11, .45, dt); MOV.mola(ML.dorY, 0, 11, .5, dt); MOV.mola(ML.corda, 0, 160, .06, dt); MOV.mola(ML.coice, 0, 20, .5, dt);
      const af = lim(ML.afunda.x, -.46, .05) * (1 - wCai); P.hy += af; P.px += af * .75; P.qx += af * .35; P.hz -= af * .12; P.kx -= af * .5; P.bDz -= af * .8; P.bEz += af * .8; P.px += lim(ML.dorX.x, -.5, .5); P.qx += ML.dorX.x * .3; P.pz += lim(ML.dorZ.x, -.5, .5); P.py += ML.dorY.x * .7; P.hz += ML.dorX.x * .18; P.hx -= ML.dorZ.x * .16; P.kx -= ML.dorX.x * .6; P.bEx += Math.abs(ML.dorX.x) * 1.2; P.bEz -= Math.abs(ML.dorZ.x) * .9; P.aE += (Math.abs(ML.dorX.x) + Math.abs(ML.dorZ.x)) * 1.2;
      if (wPrim > 0) { const a = wPrim * (1 - wNado) * (1 - wCai); P.px *= 1 - a * .9; P.qx *= 1 - a * .9; P.py *= 1 - a * .8; }
      const cp = 1 - Math.max(wCai, wGira);

      /* ----- pés no mundo e tronco nos ossos ----- */
      passada(dt, e, yaw, velS, dx, dz); api.fase = fase; api.andando = andando;
      const R = (k, a = 0, b = 0, c = 0) => { osso[k].quaternion.setFromEuler(eu.set(a, b, c, 'YXZ')); }, qyT = P.qy + pernaYaw * .8, soX = P.qx + P.px + P.cx, soY = qyT + P.py - pernaYaw * .8, compY = -pernaYaw * .8 * (1 - wNado);
      for (const s of 'DE') { const f = pes[s], ar = Math.max(wAr, wNado, suave(.30, .6, wCai), wEsq, suave(.1, .5, wMonta)); f.livre = f.apoio ? Math.max(0, f.livre - dt * 14) : f.u < 0 ? Math.max(ar, f.livre) : f.livre * (1 - K(18)); if (f.apoio) tornozelo(f, f.x, f.y, f.z, f.yaw, f.p, f.gx, f.gz, f.a); else if (f.u >= 0) { nor.set(-f.gx, 1, -f.gz).normalize(); f.q.setFromUnitVectors(CIMA, nor).multiply(q3.setFromEuler(eu.set(f.p, f.yaw - f.l * .10, 0, 'YXZ'))); } }
      osso.quadril.position.set(rep.quadril.x + P.hx, rep.quadril.y + P.hy, rep.quadril.z + P.hz); R('quadril', P.qx, qyT, P.qz); resolve('quadril');
      // o quadril desce o bastante para a perna de apoio alcançar o chão em rampas e degraus
      { let falta = 0; const cy1 = Math.cos(yaw), sy1 = Math.sin(yaw); for (const s of 'DE') { const f = pes[s]; if (!f.apoio || !e.chao) continue; t1.copy(osso['coxa' + s].position).applyQuaternion(est.quadril.q).add(est.quadril.p); const ax = f.a.x - o.position.x, az = f.a.z - o.position.z, X = ax * cy1 - az * sy1 - t1.x, Z = ax * sy1 + az * cy1 - t1.z, L = (perna[s].a + perna[s].b) * .994, h = Math.sqrt(Math.max(.05, L * L - X * X - Z * Z)); falta = Math.max(falta, t1.y - (f.a.y - o.position.y) - h); }
        falta = Math.min(falta, .42); seno += (falta - seno) * K(falta > seno ? 18 : 12); osso.quadril.position.y -= seno * (1 - Math.max(wAr, wNado, wGira)); }
      R('coluna', P.cx + P.px * .4, compY * .5 + P.py * .35, P.cz + P.pz * .4); R('peito', P.px * .6, compY * .5 + P.py * .65, P.pz * .6); R('pescoco', P.kx * .35 - soX * .4 * cp, P.ky * .4 - soY * .4 * cp, -(P.qz + P.pz) * .4 + P.kz * .4); R('cabeca', P.kx * .65 - soX * .5 * cp, P.ky * .6 - soY * .45 * cp, -(P.qz + P.pz) * .3 + P.kz * .6);
      for (const k of ['quadril', 'coluna', 'peito', 'pescoco', 'cabeca']) resolve(k);
      // no rolamento, o ponto mais baixo do corpo encosta no chão: nem flutua, nem afunda
      if (contato > 0) { let y = 1e9; for (const [k, x0, y0, z0, r0] of ROLA) { t1.set(x0, y0, z0).applyQuaternion(est[k].q).add(est[k].p); const X = t1.x * Math.cos(yaw) + t1.z * Math.sin(yaw), Z = -t1.x * Math.sin(yaw) + t1.z * Math.cos(yaw); y = Math.min(y, t1.y - r0 - (chaoEm(X + o.position.x, Z + o.position.z) - o.position.y)); }
        for (const s of 'DE') { const L = 'L' + s; t1.copy(rep['pe' + s]).sub(rep.quadril); t1.x += P[L + 'x']; t1.y += P[L + 'y']; t1.z += P[L + 'z']; t1.applyQuaternion(est.quadril.q).add(est.quadril.p); y = Math.min(y, t1.y - .09); } osso.quadril.position.y -= y * contato; for (const k of ['quadril', 'coluna', 'peito', 'pescoco', 'cabeca']) resolve(k); }
      lente.value = wPrim > .5 ? .30 : 0; if (wPrim > 0) { const c = est.cabeca.p, b = osso.quadril.position, a = wPrim; b.x -= c.x * a * .7; b.z += (.09 - c.z) * a; if (e.baixa > .002) b.y += (OLHO - .09 - e.baixa - c.y) * a * Math.min(1, e.baixa * 12); if (wNado > 0) b.y += (OLHO - .10 - c.y) * a * wNado; resolve('quadril'); for (const k of ['coluna', 'peito', 'pescoco', 'cabeca']) resolve(k); }
      const ofego = Math.max(0, r) * .05 * fad; R('clavD', 0, 0, Math.max(0, P.bDx - 1.3) * .20 + Math.max(0, P.bDz - .5) * .25 + ofego); R('clavE', 0, 0, -Math.max(0, P.bEx - 1.3) * .20 + Math.min(0, P.bEz + .5) * .25 - ofego);
      R('bracoD', P.bDx, P.bDy, P.bDz); R('bracoE', P.bEx, P.bEy, P.bEz); R('anteD', P.aD); R('anteE', P.aE); R('maoD', P.mD); R('maoE', P.mE);
      for (const k of ['clavD', 'clavE', 'bracoD', 'anteD', 'maoD', 'bracoE', 'anteE', 'maoE']) resolve(k);

      /* ----- pernas ----- */
      const cy1 = Math.cos(yaw), sy1 = Math.sin(yaw), pesoL = 1 - (1 - wAr) * (1 - wNado) * (1 - Math.min(1, wCai * 6)) * (1 - wEsq) * (1 - wMonta); qa.setFromEuler(eu.set(0, -yaw, 0, 'YXZ')); for (const s of 'DE') { const f = pes[s], L = 'L' + s, lv = f.livre; aw.set(f.a.x - o.position.x, f.a.y - o.position.y, f.a.z - o.position.z); { const x = aw.x * cy1 - aw.z * sy1, z = aw.x * sy1 + aw.z * cy1; aw.x = x; aw.z = z; } q3.copy(qa).multiply(f.q); let pp = f.p;
        if (lv > 0) { const k = pesoL > .01 ? 1 / pesoL : 0; t2.copy(rep['pe' + s]).sub(rep.quadril); t2.x += P[L + 'x'] * k; t2.y += P[L + 'y'] * k; t2.z += P[L + 'z'] * k; t2.applyQuaternion(est.quadril.q).add(est.quadril.p); if ((wCai > 0 || wEsq > 0) && !wNado) t2.y = Math.max(t2.y, chaoEm(t2.x * cy1 + t2.z * sy1 + o.position.x, -t2.x * sy1 + t2.z * cy1 + o.position.z) - o.position.y + .07); if (f.u < 0 && !f.apoio) { t1.copy(aw); aw.lerp(t2, lv); f.a.x += (aw.x * cy1 + aw.z * sy1 + o.position.x - f.a.x); f.a.y = aw.y + o.position.y; f.a.z = -aw.x * sy1 + aw.z * cy1 + o.position.z; } else aw.lerp(t2, lv); pp = lerp(f.p, P[L + 'p'] * k, lv); q1.copy(est.quadril.q).multiply(q2.setFromEuler(eu.set(P[L + 'p'] * k, -f.l * .10, 0, 'YXZ'))); q3.slerp(q1, lv); if (f.u < 0) { f.p = pp; f.yaw = yaw; } }
        qPe.copy(q3); bw.set(f.l * lerp(.12, 1.05, wMonta), .5, -1).applyQuaternion(est.quadril.q); if (!(lv > .5)) { t1.set(-Math.sin(f.yaw - yaw - f.l * .1), .5, -Math.cos(f.yaw - yaw - f.l * .1)); bw.lerp(t1, .45); } alcanca('coxa' + s, 'canela' + s, perna[s], aw, bw); mundoPara('pe' + s, qPe); f.dedo += ((f.apoio || lv > .5 ? Math.min(.95, Math.max(0, -pp)) * (lv > .5 ? .25 : 1) : 0) - f.dedo) * K(30); osso['dedao' + s].quaternion.setFromEuler(eu.set(f.dedo, 0, 0)); }

      /* ----- mãos: empunhadura base, golpes, tiro e ações ----- */
      const D = MA.D, E = MA.E; comecaMao(D); comecaMao(E); D.mole = E.mole = 0; const naFP = wPrim > .5 && !e.nado && !e.cai;
      if (naFP) { const bal = e.calmo ? 0 : 1, ph = fase * 6.28319; FK.q.setFromEuler(eu.set(0, lim(rumo * .012, -.06, .06) * bal, 0)); FK.o.copy(rep.peito); FK.o.x += Math.cos(ph) * .012 * mv * bal; FK.o.y += -.01 + (Math.cos(ph * 2) * .009 * mv + r * .002 * rA) * bal + Math.max(-.12, af * .4); FK.o.z += .02 + .05 * corr * mv; PIVO.o.set(0, OLHO - rep.peito.y, -.02); FK.o.y -= e.baixa || 0; } else { FK.q.copy(est.peito.q); FK.o.copy(est.peito.p); PIVO.o.copy(OMBROS); }
      const mB = naFP ? mi : 0, mG = naFP ? mi : mi * .75;
      if (naFP && id) { const B = HEROI.BASE_FP[id] || HEROI.BASE_FP.comida; poeMao(D, 1, B.g, B.b, B.e, B.polo, mB); }
      else if (wGuarda > 0 && tipo === 'corpo' && !e.nado) { const B = HEROI.GUARDA[id] || HEROI.GUARDA.espada; c1.copy(B.g); c1.y += Math.sin(t * 2.6) * .008; poeMao(D, wGuarda * (1 - .8 * mv * corr), c1, B.b, B.e, B.polo, mi * .3); }
      if (wNado > 0 && !e.cai) { const cr = nadoF * 5.0 / 6.28319, pt = nadoF * 4.4 / 6.28319 + .0, sc = nadoF * 3.2, n = nadoV; for (const s of 'DE') { const M = MA[s], l = M === D ? 1 : -1; MOV.laco(CRAWL, cr + (l > 0 ? 0 : .5), c1); MOV.laco(PEITO, pt, c2); c1.lerp(c2, nadoP); c3.set(.40 + Math.cos(sc) * .10, -.02 + Math.sin(sc * 2) * .04, -.26 + Math.sin(sc) * .12); c3.lerp(c1, Math.max(n, nadoP * .9)); c3.x *= l; c4.set(l * .9, -.25, lerp(.35, -.1, nadoP)); const ww = wNado * (id && g >= 0 && s === 'D' ? 1 - clipe.w : 1); noTronco(c3, 0, vg); levaMao(M, ww, vg, M.q, dirTronco(c4, 0, vp)); M.mole = ww; } }
      if (wS > 0) { c1.set(gv[0], gv[1], gv[2]); c2.set(gv[3], gv[4], gv[5]); c3.set(gv[6], gv[7], gv[8]); if (naFP) { const u = 1 - suave(0, .14, clipe.g) + suave(.68, .95, clipe.g); c1.x = c1.x * .80 + .06 * u; c1.y = c1.y * .62 + .13 + .10 * u; c1.z = Math.min(c1.z, -.30) - .06; c2.normalize(); if (clipe.id === 'espada' && clipe.i % 3 === 2 || clipe.id === 'lanca') { q3.setFromAxisAngle(CIMA, (gv[9] + gv[11]) * .9); c1.applyQuaternion(q3); c2.applyQuaternion(q3); c1.x += .08; } c2.z = Math.min(c2.z, -.30); } const f = suave(.15, .42, clipe.g); poeMao(D, wS, c1, c2, c3, c4.set(lerp(.75, .30, gv[15]), lerp(-.6, -.05, gv[15]), lerp(.25, 1, gv[15])), naFP ? mi : mG * f); D.mole *= 1 - wS; if (clipe.id === 'lanca') { const n = c2.normalize(); c1.addScaledVector(n, naFP ? .34 : .46); c1.y -= .02; poeMao(E, wS * (1 - suave(.80, 1, clipe.g)), c1, n, c3.set(.85, .5, -.1), c4.set(-.7, -.7, .1), naFP ? mi : mG * f); E.mole *= 1 - wS; } }
      if (wB > 0) { const W = (HEROI.BLOQUEIO[id] || HEROI.BLOQUEIO.maos)[naFP ? 1 : 0], rec = ap * (naFP ? .18 : .55), mb = naFP ? mi : mi * .45; // a mão da arma e a que apoia cedem juntas na pancada
        c1.copy(W.d.g); c1.y -= ap * .10; c1.z += rec; poeMao(D, wB, c1, W.d.b, W.d.e, W.d.polo, mb); D.mole *= 1 - wB;
        if (W.apoio) { c1.addScaledVector(W.linha, W.apoio).add(W.e.g); c1.z += .03; } else { c1.copy(W.e.g); c1.z += rec; } poeMao(E, wB, c1, W.e.b, W.e.e, W.e.polo, mb); E.mole *= 1 - wB; }
      if (wQ > 0) { const s1 = Math.sin(e.quebra * 11) * .04; poeMao(D, wQ, c1.set(naFP ? .27 : .52, (naFP ? .34 : .16) + s1, naFP ? -.40 : -.06), c2.set(naFP ? .10 : .62, .74, naFP ? -.30 : .20), c3.set(.3, -.3, -.9), c4.set(.6, -.7, .4), naFP ? mi : 0); poeMao(E, wQ, c1.set(naFP ? -.30 : -.50, (naFP ? .33 : .10) - s1, naFP ? -.40 : -.10), c2.set(.2, .9, .3), c3.set(-.75, .2, -.6), c4.set(-.6, -.7, .4), naFP ? mi : 0); }
      // rolando: a arma fica deitada para o lado, paralela ao eixo do giro, e não toca o chão; a esquerda apoia no chão e depois abraça o joelho
      if (wGira > 0 && !naFP) { const m = suave(.16, .34, q < 0 ? 1 : q); poeMao(D, wGira, c1.set(lerp(.30, .34, m), lerp(.10, -.12, m), lerp(-.46, -.26, m)), c2.set(1, EH_ARCO(id) ? .55 : .10, EH_ARCO(id) ? -.5 : -.10), c3.set(0, -.5, -.85), c4.set(.8, -.4, .5)); poeMao(E, wGira, c1.set(lerp(-.20, -.23, m), lerp(.16, -.20, m), lerp(-.52, -.34, m)), c2.set(lerp(1, .3, m), 0, lerp(0, -.9, m)), c3.set(0, lerp(.4, -.8, m), lerp(-.9, -.5, m)), c4.set(-.8, -.4, .4)); }
      if (wF > 0) tiroPuxa = atira(wF, clipe.g, mi, naFP, K); else if (arco && arco.puxa) { arco.puxa = 0; arco.fl.visible = false; quadroArco(0, true); }
      if (besta) atiraBesta(wX, wX > 0 ? clipe.g : 1, mi, naFP);
      if (arco && !wF && Math.abs(ML.corda.x) > 1e-4) quadroArco(0, true);
      if (wC > 0) { const G2 = clipe.g, m = suave(.05, .30, G2) * (1 - suave(.72, .95, G2)); t1.set(.045, boca.y - rep.cabeca.y - .02 + Math.sin(G2 * 40) * .008 * m, boca.z - rep.cabeca.z - .045).applyQuaternion(est.cabeca.q).add(est.cabeca.p); if (naFP) { noTronco(c1.set(.05, .34, -.22), mi, t1); } vg.copy(t1); dirTronco(c2.set(-.55, .55, -.55), 0, vb); dirTronco(c3.set(-.5, .55, .7), 0, ve); giraMao(vb, ve, qa); levaMao(D, wC * m, vg, qa, dirTronco(c4.set(.8, -.9, -.1), 0, vp)); }
      if (wA > 0 && tipo === 'corpo' && acaoV.tipo !== 'fruta' && !naFP) poeMao(D, wA, c1.set(.40, -.16, -.10), c2.set(.62, .42, -.66), c3.set(.3, -.8, -.3), c4.set(.8, -.3, .5)); // afasta a arma para não fincá-la no chão
      if (wA > 0) mexe(wA, uA, acaoV, id, tipo, naFP, mi);
      if (wT > 0) { const comida = tipo === 'comida' || DADOS.itens[api.troca?.id]?.tipo === 'comida' && api.troca?.feito; if (naFP) poeMao(D, wT, c1.set(.40, -.45, -.10), c2.set(0, .3, -1), c3.set(0, -1, -.3), c4.set(.8, -.4, .3), mi); else if (comida) poeMao(D, wT, c1.set(.24, -.30, .06), c2.set(-.3, -.5, -.8), c3.set(0, -1, 0), c4.set(.6, 0, 1)); else poeMao(D, wT, c1.set(.20, .42, .15), c2.set(-.35, -.75, .45), c3.set(-.2, -.4, 1), c4.set(.7, .5, -.35)); }
      if (wCai > .3 && !naFP) { const a = suave(.3, .9, wCai); poeMao(D, a, c1.set(.46, .34, -.09), c2.set(.35, 1, 0), c3.set(1, -.35, 0), c4.set(.9, -.2, .3)); poeMao(E, a, c1.set(-.40, .42, -.10), c2.set(.5, .3, 0), c3.set(-.3, 1, 0), c4.set(-1, -.2, .3)); }
      // de costas: as duas mãos empurram o peito e o pescoço do bicho; livre ou desmaiado, os braços se apoiam ao lado
      if (e.costas && wCai > .08) { const a = suave(.08, .45, wCai), pr = e.preso, px = pr ? pr.puxao : 0, mo = pr ? pr.morde : 0, s1 = Math.sin(t * 13) * .022, s2 = Math.sin(t * 15.7 + 2) * .022; for (const M of [D, E]) { const l = M === D ? 1 : -1; if (pr) { const z = -.40 - .10 * px + .12 * mo + (l > 0 ? s1 : s2); poeMao(M, a, c1.set(l * (.15 + .10 * mo), .20 + (l > 0 ? s2 : s1) - .05 * mo, z), c2.set(-l * .85, .45, -.15), c3.set(-l * .15, .55, -.8), c4.set(l * .95, -.45, .1)); } else poeMao(M, a, c1.set(l * lerp(.36, .47, wCai), e.morto && l < 0 ? .40 : -.10, lerp(-.02, .12, wCai)), c2.set(l * -.3, .9, -.2), c3.set(l * .8, -.5, .3), c4.set(l * .9, -.2, .3)); M.mole = pr ? 0 : .5; } }
      firmaMao(D); firmaMao(E);
      const dd = id ? 1 : P.gD; R('dedosD', 0, 0, -dd * .72); R('pontasD', 0, 0, -dd * .95); const de = Math.max(P.gE * (1 - wNado * .7), wF * .75, wA * .45); R('dedosE', 0, 0, de * .72); R('pontasE', 0, 0, de * .95);

      /* ----- cauda, pano, cabelo e bainha ----- */
      if (osso.cauda0) { MOV.mola(ML.cauda, lim(-rumo * .16, -.75, .75), 7, .42, dt); MOV.mola(ML.caudaX, lim(P.hy * 1.5 + af * 2 - aFr * .01, -.4, .4), 9, .4, dt); const mw = mv > .3 ? w : t * 1.1; const enrola = rola ? suave(.06, .32, q) * (1 - suave(.56, .82, q)) : 0; /* no rolamento a cauda se enrola por baixo das pernas */ for (let k = 0; k < 6; k++) { const at = Math.sin(mw - k * .75) * (.045 + k * .022 + .05 * mv) + Math.sin(nadoF * 5 - k * .8) * .16 * wNado; R('cauda' + k, (k > 1 ? .05 + mv * .055 * (1 + corr) : -mv * .06) + Math.sin(w * 2 - k * .7) * .03 * mv + ML.caudaX.x * (.1 + k * .06) + wNado * (k ? .16 : 0) + suave(.3, .9, wCai) * (k ? k === 1 ? .28 : .02 : .50) - enrola * (k ? .46 : .30) + wMonta * [-.86, -.12, .08, .16, .18, .14][k], at + ML.cauda.x * (.22 + k * .09), 0); } }
      tecidos(dt, t, velS, e.nado); bainhaNasCostas(dt); } };
  // pontos do corpo que podem tocar o chão no rolamento: osso, deslocamento e raio
  const ROLA = [['cabeca', 0, .12, 0, .115], ['peito', .13, .16, .04, .115], ['peito', -.13, .16, .04, .115], ['peito', 0, 0, .04, .12], ['coluna', 0, 0, .02, .12], ['quadril', 0, 0, .03, .14]];
  const boca = rep.cabeca.clone().add(new V(0, humano ? 0 : .05, humano ? -.13 : -.20));

  // tiro com arco: pega a flecha nas costas, encaixa, puxa a corda até o rosto, solta e absorve o recuo. A direita segura o arco.
  function atira(w, G, mi, naFP, K) {
    const sobe = suave(0, .16, G) * (1 - suave(.80, 1, G)), nas = suave(.0, .09, G) * (1 - suave(.10, .19, G)), puxa = suave(.20, .37, G) * (G < .42 ? 1 : 0), solta = G >= .42;
    if (solta && arco && !arco.soltou) { arco.soltou = true; ML.corda.x = .035; ML.coice.v += 1.6; } if (!solta && arco) arco.soltou = false;
    // linha da mira no espaço de o, saindo do ombro direito
    const al = w * sobe; t3.set(0, Math.sin(mi), -Math.cos(mi)); if (naFP) c1.set(.10, OLHO - .10, .0).addScaledVector(t3, .52); else c1.copy(est.bracoD.p).addScaledVector(t3, bracos.D.a + bracos.D.b + .055); c1.addScaledVector(t3, -ML.coice.x * .5); c1.y += ML.coice.x * .12;
    const mira1 = c2.copy(t3); vb.set(0, Math.cos(mi), Math.sin(mi)); vb.x = .10; giraMao(vb, mira1, qa); levaMao(MA.D, al, c1, qa, vp.set(.5, -1, .1)); MA.D.mole = 0;
    // mão da corda: das costas para a corda e dela para o rosto
    const zc = arco ? arco.z : .28; c4.copy(mira1).multiplyScalar(-(zc + puxa * .34)).add(c1); c4.y += .0;
    noTronco(c3.set(-.12, .34, .16), 0, t4); // topo das costas
    c3.copy(c4).lerp(t4, solta ? 0 : nas); if (solta) { const s = suave(.42, .52, G); c3.copy(c1).addScaledVector(mira1, -(zc + .34)); c3.x -= .16 * s; c3.y -= .04 * s; c3.addScaledVector(mira1, -.10 * s); }
    const wE = w * suave(0, .07, G) * (1 - suave(.60, .85, G)); vb.set(.25, .95, 0); giraMao(vb, bw.copy(mira1).lerp(t1.set(.35, 0, 0), .4), qa); levaMao(MA.E, wE, c3, qa, vp.set(-1, lerp(.1, -.35, nas), .35)); MA.E.mole = 0;
    if (arco) { const temF = G > .10 && !solta && w > .4; arco.puxa = puxa; if (!arco.soltou) ML.corda.x = ML.corda.v = 0; quadroArco(puxa, solta); arco.fl.visible = temF; if (temF) { const enc = suave(.12, .20, G); arco.fl.position.set(.012, .02, arco.z + puxa * .34 - .4); arco.fl.position.y -= (1 - enc) * .10; arco.fl.position.x -= (1 - enc) * .05; arco.fl.rotation.set((1 - enc) * -.5, 0, 0); } }
    return puxa; }

  // tiro de besta: ergue ao ombro e dispara; depois abaixa a ponta, puxa a corda até a noz e põe outro virote
  function atiraBesta(w, G, mi, naFP) { const saiu = G >= .16, rec = suave(.26, .42, G) * (1 - suave(.82, .97, G)), pux = suave(.48, .72, G); if (saiu && !besta.foi && G < .5) { besta.foi = true; ML.coice.v += 1.9; } if (!saiu) besta.foi = false; quadroBesta(saiu ? pux : 1, !saiu || G > .80); if (w <= 0) return;
    const m2 = mi - .50 * rec, al = w * suave(0, .08, G); t3.set(0, Math.sin(m2), -Math.cos(m2)); if (naFP) c1.set(.13, OLHO - .17 - .10 * rec, 0).addScaledVector(t3, .40); else { c1.copy(est.bracoD.p).addScaledVector(t3, .33); c1.x -= .09; c1.y -= .05 + .13 * rec; } c1.addScaledVector(t3, -ML.coice.x * .6); c1.y += ML.coice.x * .16;
    const mira1 = c2.copy(t3); vb.set(0, Math.cos(m2), Math.sin(m2)); giraMao(vb, mira1, qa); levaMao(MA.D, al, c1, qa, vp.set(.7, -.8, .3)); MA.D.mole = 0; const sobeE = suave(.40, .48, G) * (1 - suave(.74, .82, G)), mao2 = lerp(.27, lerp(-BESTA.solta, -BESTA.noz, pux) - .02, sobeE);
    c3.copy(c1).addScaledVector(mira1, mao2).addScaledVector(vb, lerp(BESTA.y - .045, BESTA.y + .03, sobeE)); c3.x -= .015; giraMao(bw.copy(mira1).lerp(t1.set(.6, .3, 0), sobeE), c4.set(.9, lerp(.35, -.3, sobeE), 0), qa); levaMao(MA.E, al * (1 - suave(.86, 1, G)), c3, qa, vp.set(-.7, -.8, .1)); MA.E.mole = 0; }

  // baú, fruta, carne, água: a mão esquerda trabalha (as duas quando a direita está livre)
  function mexe(w, u, A, id, tipo, naFP, mi) { const duas = !id || tipo === 'comida' || ['bebe'].includes(A.tipo) && guardado, a = A.a, ax = a.x - o.position.x, az = a.z - o.position.z, cy = Math.cos(o.rotation.y), sy = Math.sin(o.rotation.y), X = ax * cy - az * sy, Z = ax * sy + az * cy, Y = a.y - o.position.y;
    for (const s of duas ? 'ED' : 'E') { const M = MA[s], l = s === 'D' ? 1 : -1; vp.set(l * .8, -.5, .4); let ab = 0;
      if (A.tipo === 'bau') { const s1 = suave(.28, .78, u); c1.set(X + l * .16, Y + s1 * .34, Z + .02 - s1 * .16); vb.set(-l * 1, .15, 0); ve.set(0, .55 + s1 * .4, -.8); }
      else { const vai = suave(.12, .40, u), volta = suave(.48, .80, u), pux = A.tipo === 'carne' ? Math.sin(u * 26) * .035 * vai * (1 - volta) : 0; c1.set(X + l * (duas ? .055 : 0), Y + pux, Z + pux); if (A.tipo === 'bebe') t4.set(.045 * l, boca.y - rep.cabeca.y - .09, boca.z - rep.cabeca.z - .05).applyQuaternion(est.cabeca.q).add(est.cabeca.p); else noTronco(t2.set(l * .20, -.24, -.12), 0, t4); c1.lerp(t4, volta); vb.set(-l * .35, .75, -.3 + volta * .5); ve.set(-l * .15, A.tipo === 'bebe' ? lerp(-.55, .25, volta) : lerp(-.35, -.8, volta), -.9 + volta * .9); if (A.tipo === 'bebe') vb.set(l * .9, .25, 0); }
      // não estica além do braço
      t2.copy(est['braco' + s].p); t3.copy(c1).sub(t2); const L = bracos[s].a + bracos[s].b + .06; if (t3.length() > L) c1.copy(t2).addScaledVector(t3.normalize(), L); giraMao(vb, ve, qa); levaMao(M, w, c1, qa, vp); M.mole = 0; } }
  return api;
}

/* ---------- arco sem corda nem flecha: usa o mesmo desenho de itens.js e para quando chega na corda ---------- */
function formaArcoNu(id = 'arco') { let corda = { a: [0, .57, .28], b: [0, -.57, .28] }, para = false; const g = copiaForma(id + 'Nu', ob => FORMAS[id](new Proxy(ob, { get(t, k) { if (typeof t[k] !== 'function') return t[k]; return (...a) => { if (!para && k === 'tubo' && a[0] === 'pano' && a[1].length === 5) { para = true; corda = { a: [...a[1][0]], b: [...a[1][4]] }; } return para ? 0 : t[k](...a); }; } }))); if (!copiaForma.c[id + 'Nu'].corda) { corda.z = corda.a[2] + .004; copiaForma.c[id + 'Nu'].corda = corda; } return g; }
