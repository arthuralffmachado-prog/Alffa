// ALFFA · sol, luz ambiente, sombra, fogueiras e mergulho. Chamado por jogo.js: montaLuz, ambienteDoCeu, ajustaLuz, quadroLuz.
const LUZ = { ar: '#8fa0a3', meia: 37, fogos: [], eixoX: new THREE.Vector3(), eixoY: new THREE.Vector3(), alvo: new THREE.Vector3(), marco: new THREE.Vector3(), // marco: ponto do mundo em que a grade da sombra se apoia
  gira() { this.marco.copy(this.alvo); this.eixoX.set(DIR_SOL.z, 0, -DIR_SOL.x).normalize(); this.eixoY.crossVectors(DIR_SOL, this.eixoX).normalize(); } }; // a luz mudou de direção: a grade gira em torno do jogador, e as sombras perto dele não tremem
 // meia: metade do lado da área com sombra, em metros

function montaLuz() { // cores, forças e direção de cada hora: ciclo.js
  rend.toneMapping = T.CustomToneMapping; rend.toneMappingExposure = 1; // a curva fica em imagem.js, igual nos três modos
  cena.fog.color.set(LUZ.ar); cena.fog.near = 26; cena.fog.far = 128;
  LUZ.hemi = new T.HemisphereLight('#a9c0de', '#433c2a', .95); cena.add(LUZ.hemi); sol = new T.DirectionalLight('#ffcb92', 5.4); sol.castShadow = true; const c = sol.shadow.camera, m = LUZ.meia; c.left = c.bottom = -m; c.right = c.top = m; c.near = 20; c.far = 210;
  // folga mínima: a sombra encosta nos pés. O desvio pela normal evita listras nas paredes
  sol.shadow.bias = -.00022; sol.shadow.normalBias = .035; sol.shadow.mapSize.set(2048, 2048); cena.add(sol, sol.target);
  LUZ.gira();
  // só duas luzes de fogo existem de verdade; elas vão para as fogueiras mais próximas (número fixo de luzes = nenhum engasgo para recompilar materiais)
  for (let i = 0; i < 2; i++) { const l = new T.PointLight('#ff8f3c', 0, 13, 1.6); cena.add(l); LUZ.fogos.push(l); }
}
// Luz ambiente tirada do próprio céu, com uma faixa de mata escura no horizonte: é ela que dá reflexos e sombras frias aos materiais.
// Um para cada fase do dia (AMBIENTES, em ciclo.js), todos feitos aqui, na carga.
function ambienteDoCeu() { CICLO.criaEstrelas(); const e = new T.Scene(), c = MUNDO.ceu.clone(false); c.position.set(0, 0, 0); e.add(c); const lixo = [];
  const chao = new T.Mesh(new T.CircleGeometry(390, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#4b4530' })); chao.position.y = -14; e.add(chao); lixo.push(chao);
  { const n = 180, p = [], cor = [], ix = [], a = new T.Color('#10150d'), b = new T.Color('#27301d'), r = semente(12); for (let i = 0; i <= n; i++) { const g = i / n * 6.28318, h = 34 + 26 * ruido(i % n * .31, 4) + r() * 16; for (const [y, k] of [[-16, a], [h * .55, a], [h, b]]) { p.push(Math.cos(g) * 200, y, Math.sin(g) * 200); cor.push(k.r, k.g, k.b); } if (i) for (let q = 0; q < 2; q++) { const u = i * 3 + q; ix.push(u - 3, u, u + 1, u - 3, u + 1, u - 2); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cor, 3)); g.setIndex(ix); const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })); m.frustumCulled = false; e.add(m); lixo.push(m); }
  const chaoCor = chao.material.color.clone(), [m0, m1] = lixo.map(m => m.material); CICLO.prontos((V, u) => { m0.color.setRGB(chaoCor.r * u[40], chaoCor.g * u[41], chaoCor.b * u[42]); m1.color.setRGB(u[40], u[41], u[42]); return e; }); for (const m of lixo) { m.geometry.dispose(); m.material.dispose(); } }

function ajustaLuz() { const L = J.grafico === 'Leve', t = L ? 1024 : J.grafico === 'Alto' ? 4096 : 2048; if (sol.shadow.mapSize.x !== t || !sol.shadow.map) { sol.shadow.mapSize.set(t, t); mapaDeSombra(); } sol.shadow.normalBias = L ? .07 : .035; sol.shadow.bias = L ? -.0005 : -.00022; }

function quadroLuz() { aguaCamera(); const p = J.pos, s = J.s; // todo quadro, depois da câmera
  const sub = cam.position.y < nivelAgua(cam.position.x, cam.position.z) && naAgua(cam.position.x, cam.position.z); if (sub !== J.camSub) { J.camSub = sub; cena.fog.near = sub ? 1 : 26; cena.fog.far = sub ? 22 : 128; MUNDO.ceu.visible = !sub; cena.background = sub ? new T.Color('#1c4f5a') : null; }
  CICLO.quadro(); // hora, cores e direção da luz
  // a bruma se deita sobre o chão de cada lugar: nas terras altas sobe, na várzea desce. Na região central fica como sempre
  { const e = suave(CENTRO, COSTURA + 20, Math.max(Math.abs(p.x), Math.abs(p.z))); let h = 0; if (e > 0) { for (let i = 0; i < 8; i++) h += altura(p.x + Math.cos(i * .785) * 24, p.z + Math.sin(i * .785) * 24); h = (h / 8 - 2.7) * e; if (p.z > 300) h = brumaDaBeira(p, h); } LUZ.bruma = Math.abs((LUZ.bruma || 0) - h) > 9 ? h : lerp(LUZ.bruma || 0, h, .02); if (e === 0 && Math.abs(LUZ.bruma) < .02) LUZ.bruma = 0; CICLO.u[31] = LUZ.bruma; }
  MUNDO.ceu.position.copy(cam.position);
  // a área com sombra anda aos saltos de um ponto do mapa, senão a borda das sombras treme quando o jogador anda
  const c = LUZ.alvo.set(p.x - Math.sin(s.dir) * 17, p.y, p.z - Math.cos(s.dir) * 17), px = LUZ.meia * 2 / sol.shadow.mapSize.x, X = LUZ.eixoX, Y = LUZ.eixoY, a = c.dot(X) - LUZ.marco.dot(X), b = c.dot(Y) - LUZ.marco.dot(Y);
  c.addScaledVector(X, Math.round(a / px) * px - a).addScaledVector(Y, Math.round(b / px) * px - b); sol.target.position.copy(c); sol.position.copy(c).addScaledVector(DIR_SOL, 110);
  const N = CICLO.noite; J.luz.intensity *= 1 + N * .25; J.luz.distance = 14 + N * 8; // de noite o olho se acostuma: tocha e fogueiras alcançam mais
  // fogueiras: as duas mais próximas ganham luz de verdade, com chama que oscila
  const L = MUNDO.fogos.map(([, l]) => l).filter(l => l.isObject3D).map(l => [l, l.position.distanceTo(p)]).sort((q, w) => q[1] - w[1]);
  LUZ.fogos.forEach((l, i) => { const f = L[i]; if (!f || f[1] > 40) { l.intensity = 0; return; } const o = f[0].userData, t = J.t + f[0].id * 3.1; l.position.copy(f[0].position); l.color.set(o.cor); l.distance = o.alcance * (1 + N * .7); l.intensity = o.forca * (1 + N * .5) * suave(40, 24, f[1]) * (1 - (o.treme ?? .16) * (.5 + .3 * Math.sin(t * 11) + .2 * Math.sin(t * 17.3))); });
}
// na beira do Planalto a bruma fica lá embaixo, na várzea: de cima se vê o lago
function brumaDaBeira(p, h) { const n = noPlanalto(p.x, p.z); return n > 0 ? lerp(h, Math.min(h, -4), (1 - naSudoeste(p.x, p.z)) * n * suave(48, 18, -leGrade(BORV, NB, 7, p.x, p.z)) * (1 - naGarganta(rampaEm(p.x, p.z), p.x, p.z))) : h; }
