// ALFFA · economia sem mudar a imagem. Só corta trabalho que não aparece na tela:
// (1) luz de fogueira apagada ou fora de alcance, e sombra em face que já está de costas para o sol;
// (2) ordem de desenho: o que está na frente primeiro, o céu por último, para não pintar o que será coberto;
// (3) memória de imagem que ninguém lê depois; (4) no celular, sombra a cada dois quadros e no máximo 60 quadros por segundo;
// (5) objetos escondidos não têm a posição recalculada.
const LEVEZA = { par: 0, curtos: 0, ultimo: 0, tela120: false };

/* (1) materiais com luz que atravessa (folhas, pele, cabelo) definem LUZ_ATRAS e continuam lendo a sombra dos dois lados */
{ const C = THREE.ShaderChunk, troca = (s, a, b) => { if (!s.includes(a)) throw new Error('leveza: trecho não encontrado'); return s.replace(a, b); };
  let s = C.lights_fragment_begin; const i = s.indexOf('NUM_POINT_LIGHTS'), f = s.indexOf('NUM_SPOT_LIGHTS', i); if (i < 0 || f < 0) throw new Error('leveza: luzes');
  s = s.slice(0, i) + troca(s.slice(i, f), 'RE_Direct(', 'if ( directLight.visible ) RE_Direct(') + s.slice(f);
  const d = s.lastIndexOf('NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'); if (d < 0) throw new Error('leveza: sol');
  s = s.slice(0, d) + troca(s.slice(d), '( directLight.visible && receiveShadow )', '( directLight.visible && receiveShadow && COM_SOMBRA )');
  C.lights_fragment_begin = `#ifdef LUZ_ATRAS\n #define COM_SOMBRA true\n#else\n #define COM_SOMBRA dot( geometryNormal, directLight.direction ) > 0.0\n#endif\n` + s; }

/* (1b) sombra macia: a mesma média de 4x4 pontos de antes, com 4 leituras comparadas pela placa no lugar de 17 leituras desempacotadas no material */
{ const C = THREE.ShaderChunk; let s = C.shadowmap_pars_fragment; const a = 'uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];'; if (!s.includes(a) || !s.includes('float getShadow(')) throw new Error('leveza: sombra');
  s = s.replace(a, 'uniform highp sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];').replace('float getShadow(', `float getShadow( highp sampler2DShadow mapa, vec2 lado, float folga, float raio, vec4 c ) {
      c.xyz /= c.w; c.z += folga; if ( !( c.x >= 0.0 && c.x <= 1.0 && c.y >= 0.0 && c.y <= 1.0 && c.z <= 1.0 ) ) return 1.0;
      vec2 q = c.xy * lado + 0.5, f = fract( q ), i = floor( q ) - 0.5, pa = 2.0 - f, pb = 1.0 + f, a = ( i - 1.0 + 1.0 / pa ) / lado, b = ( i + 1.0 + f / pb ) / lado;
      return ( pa.x * pa.y * texture( mapa, vec3( a, c.z ) ) + pb.x * pa.y * texture( mapa, vec3( b.x, a.y, c.z ) ) + pa.x * pb.y * texture( mapa, vec3( a.x, b.y, c.z ) ) + pb.x * pb.y * texture( mapa, vec3( b, c.z ) ) ) / 9.0;
    }
    float getShadow(`); C.shadowmap_pars_fragment = s; }
function mapaDeSombra() { const T = THREE, n = sol.shadow.mapSize.x, o = sol.shadow.map; if (o) { o.texture = o.cor; o.dispose(); }
  const d = new T.DepthTexture(n, n, T.UnsignedIntType); d.compareFunction = T.LessEqualCompare; d.minFilter = d.magFilter = T.LinearFilter;
  const r = new T.WebGLRenderTarget(n, n, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthTexture: d }); rend.setRenderTarget(r); rend.setRenderTarget(null); // cria na placa
  r.cor = r.texture; r.texture = d; /* os materiais leem a profundidade; os feixes de sol leem r.cor */ sol.shadow.map = r; sol.shadow.camera.updateProjectionMatrix(); sol.shadow.needsUpdate = true; LEVEZA.p?.set(1e9, 0, 0); }

/* (1c) volumes que só existem para fazer sombra: este material só é visível enquanto a sombra é desenhada, então não gasta chamada na tela */
const MAT_SOMBRA = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); Object.defineProperty(MAT_SOMBRA, 'visible', { get: () => LEVEZA.naSombra === true, set() {} });
function soNaSombra(rend) { const s = rend.shadowMap, f = s.render; s.render = function (...a) { LEVEZA.naSombra = true; try { return f.apply(s, a); } finally { LEVEZA.naSombra = false; } }; }
// junta as malhas de um grupo numa só, sem cor, para a sombra: uma chamada em vez de uma por material. Folhas ficam de fora (precisam do recorte)
function umaSombra(g, folhas) { const L = g.children.filter(m => m.isMesh && m.castShadow && m.material !== folhas); if (L.length < 2) return; let v = 0, q = 0; for (const m of L) { v += m.geometry.attributes.position.count; q += m.geometry.index.count; } const P = new Float32Array(v * 3), I = new Uint32Array(q); v = q = 0;
  for (const m of L) { const a = m.geometry.attributes.position, i = m.geometry.index.array; P.set(a.array, v * 3); for (let k = 0; k < i.length; k++) I[q + k] = i[k] + v; v += a.count; q += i.length; m.castShadow = false; } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setIndex(new THREE.BufferAttribute(I, 1)); const m = new THREE.Mesh(G, MAT_SOMBRA); m.castShadow = true; g.add(m); }

/* (2) */
function ordemDeDesenho() { CICLO.entra(); const M = NAT.m, poe = (l, n) => l.flat(2).forEach(m => m.renderOrder = n); J.h.o.traverse(m => { if (m.isMesh && !m.material.transparent) m.renderOrder = -2; });
  poe([M.f0, M.c0, M.f1, M.c1, M.samb, M.ped, M.gal, Object.values(M.miu), M.lam], 1); poe([M.capim, M.flor], 2); poe([M.longe], 3); poe([NAT.chaos], 4); poe([M.capimL], 5); MUNDO.ceu.renderOrder = 6; }

/* (3) depois de juntar as amostras do serrilhado, as originais são descartadas em vez de gravadas; a profundidade só é copiada quando o Alto precisa dela */
function descartaSobras(gl) { const junta = gl.blitFramebuffer; if (!junta || !gl.invalidateFramebuffer) return;
  gl.blitFramebuffer = (a, b, c, d, e, f, g, h, m, q) => { if (!IMG.precisaProf) m &= ~gl.DEPTH_BUFFER_BIT; junta.call(gl, a, b, c, d, e, f, g, h, m, q); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); }; }

/* (4) */
function sombraDoQuadro() { const s = rend.shadowMap; if (!IMG.movel) { s.autoUpdate = true; return; } s.autoUpdate = false; const p = J.pos, u = LEVEZA.p ||= new THREE.Vector3(1e9, 0, 0); // salto grande (nascer, abrir partida): refaz na hora
  if (!sol.shadow.map || p.distanceToSquared(u) > 4 || (LEVEZA.par ^= 1)) { s.needsUpdate = true; u.copy(p); } }
function pulaQuadro(t) { const d = t - LEVEZA.ultimo; if (IMG.movel && !LEVEZA.tela120) { const v = t - (LEVEZA.antes || 0); LEVEZA.antes = t; LEVEZA.curtos = v > 6 && v < 9.6 ? LEVEZA.curtos + 1 : 0; if (LEVEZA.curtos > 12) LEVEZA.tela120 = true; } // tela de 120 Hz: desenha um quadro sim, outro não
  if (LEVEZA.tela120 && d < 12.5) return true; LEVEZA.ultimo = t; return false; }

/* (5) */
function matrizesVisiveis(cena) { cena.matrixAutoUpdate = false; cena.updateMatrixWorld = function (forca) { const l = this.children; for (let i = 0; i < l.length; i++) if (l[i].visible) l[i].updateMatrixWorld(forca); }; }
