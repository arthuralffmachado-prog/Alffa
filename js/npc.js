// ALFFA · personagens com quem se conversa. As falas ficam em DADOS.npcs (dados.js); aqui ficam o corpo, a câmera e a caixa de fala.
// Fala: uma lista de textos vira uma sequência com "Continuar". Texto entre colchetes é narração, não fala.
const NPCS = { lista: [], c: null, camW: 0,
  cria() { for (const D of DADOS.npcs) { const h = criaHeroi({ ...D.corpo, tom: D.corpo.cor }), y = altura(D.x, D.z); vesteVelho(h, D.roupa); h.segura(null); h.o.rotation.order = 'YXZ'; h.o.position.set(D.x, y, D.z); h.o.rotation.y = D.giro; h.o.visible = false; cena.add(h.o);
      colisor({ x: D.x, z: D.z, r: .34, y0: y - 1, y1: y + 1.3 }); this.lista.push({ D, h, fala: 0, olhar: 0 }); } },
  // só se mexe perto do jogador; longe nem é desenhado. par: no Leve a animação roda em quadros alternados a partir de 14 m
  quadro(dt) { for (const n of this.lista) { const { D, h } = n, dx = J.pos.x - D.x, dz = J.pos.z - D.z, d = Math.hypot(dx, dz); h.o.visible = d < 60; if (d > 42) continue;
      n.ac = (n.ac || 0) + dt; if (d > 14 && (n.par = !n.par)) continue; const passo = Math.min(.1, n.ac); n.ac = 0; const conv = this.c?.n === n;
      n.fala += ((conv && this.c.falando ? 1 : 0) - n.fala) * MOV.k(5, passo); const a = MOV.ang(Math.atan2(-dx, -dz) - D.giro), ve = d < 7 && Math.abs(a) < 1.9; n.olhar += ((ve ? lim(a, -1.05, 1.05) : 0) - n.olhar) * MOV.k(3, passo);
      h.anima(passo, J.t + 40, { vx: 0, vz: 0, quer: false, chao: true, vy: 0, golpe: -1, clipe: 0, clipeN: 0, mira: 0, olhar: n.olhar, fadiga: 0, agua: 0, cai: 0, calmo: J.calmo, esq: -1, quebra: -1, senta: 1, assento: D.assento, fala: n.fala }); } },
  interacao(v) { if (J.alerta) return; for (const n of this.lista) { const d = Math.hypot(J.pos.x - n.D.x, J.pos.z - n.D.z); if (d < 3) v(d * .8, { txt: 'Falar com ' + n.D.nome, faz: () => this.comeca(n) }); } },

  /* ---------- conversa ---------- */
  comeca(n) { if (this.c || J.morto || J.preso) return; const D = n.D, ja = (J.s.conversas ||= {})[D.id]; this.c = { n, fila: [], falando: false, feitas: new Set() }; J.acao = null; J.guarda = false; J.corre = false; $('#bCorre').classList.remove('on'); J.tecla = {}; J.manche.x = J.manche.y = 0; SOM.clique(); this.lado = 0;
    document.body.classList.add('falando'); $('#fala').hidden = false; $('#fala h2').textContent = D.nome; MOUSE.solta(); if (ja) this.diz(D.reencontro, () => this.perguntas()); else this.diz(D.abertura, () => this.opcoes(D.respostas.map(r => [r.texto, () => this.diz(r.fala, () => { J.s.conversas[D.id] = 1; salva(); // 1: já se conhecem; 2: já se despediram
         this.perguntas(); })]))); },
  diz(textos, depois) { const c = this.c; c.fila = [...textos]; c.depois = depois; this.proximo(); },
  proximo() { const c = this.c; if (!c) return; const t = c.fila.shift(); if (t === undefined) { c.falando = false; return c.depois?.(); } const nar = t.startsWith('['); c.falando = !nar; c.cheio = nar ? t.slice(1, -1) : t; c.n0 = J.calmo ? c.cheio.length : 0; c.lendo = true; const p = $('#fala p'); p.classList.toggle('nar', nar); p.setAttribute('aria-label', c.cheio); this.escreve();
    $('#fala .ops').innerHTML = '<button class="ouro" data-fala="segue">Continuar</button>'; clearInterval(this.rel); this.rel = setInterval(() => { if (!this.c) return clearInterval(this.rel); if (J.pausado) return; c.n0 += 2; this.escreve(); }, 34); },
  // o texto inteiro já ocupa o lugar dele; as letras só vão aparecendo, sem a caixa mudar de tamanho
  escreve() { const c = this.c, p = $('#fala p'), i = Math.min(c.n0, c.cheio.length), s = document.createElement('span'); s.textContent = c.cheio.slice(i); p.textContent = c.cheio.slice(0, i); p.append(s); if (i >= c.cheio.length) { clearInterval(this.rel); c.lendo = false; c.falando = false; } },
  segue() { const c = this.c; if (!c || J.pausado) return; if (c.lendo) { c.n0 = 1e9; return this.escreve(); } if (c.ops) return; SOM.clique(); this.proximo(); },
  opcoes(l, tchau = false) { const c = this.c; c.ops = l; $('#fala .ops').innerHTML = l.map(([t, , feita], i) => `<button data-fala="${i}" class="${feita ? 'feita' : ''}"><i>${i + 1}</i>${t}</button>`).join('') + (tchau ? '<button class="ouro" data-fala="tchau">Até mais</button>' : ''); },
  escolhe(i) { const o = this.c?.ops?.[i]; if (!o || J.pausado) return; this.c.ops = null; SOM.clique(); o[1](); },
  perguntas() { const c = this.c, D = c.n.D; c.falando = false; const p = $('#fala p'); p.classList.add('nar'); p.textContent = D.espera; p.removeAttribute('aria-label'); this.opcoes(D.perguntas.map((q, i) => [q.texto, () => { c.feitas.add(i); this.diz(q.fala, () => this.perguntas()); }, c.feitas.has(i)]), true); },
  // Até mais: a despedida completa só acontece uma vez
  despede() { const c = this.c; if (!c || J.pausado) return; const D = c.n.D; if (J.s.conversas[D.id] === 2) return this.acaba(); c.ops = null; this.diz(D.despedida, () => { J.s.conversas[D.id] = 2; salva(); this.acaba(); }); },
  acaba() { if (!this.c) return; this.c = null; clearInterval(this.rel); document.body.classList.remove('falando'); $('#fala').hidden = true; J.tecla = {}; MOUSE.dica(); MOUSE.prende(); },
  tecla(k) { if (k === 'escape') return this.acaba(); if ('123456789'.includes(k)) return this.escolhe(+k - 1); if ((k === 'e' || k === ' ' || k === 'enter') && !this.c.ops) this.segue(); },

  /* ---------- câmera da conversa: de frente para quem fala, um pouco de lado, e volta suave no fim ---------- */
  camera(dt) { const c = this.c; this.camW = lim(this.camW + (c ? dt / .7 : -dt / .5), 0, 1); if (this.camW <= 0) { this.f = null; return; } const w = suave(0, 1, this.camW);
    if (c) { const D = c.n.D, f = this.f ||= { p: new V3(), q: new T.Quaternion(), m: new T.Matrix4(), a: new V3() }; if (!this.lado) { const a = MOV.ang(Math.atan2(-(J.pos.x - D.x), -(J.pos.z - D.z)) - D.giro); this.lado = a > 0 ? 1 : -1; } const g = D.giro + this.lado * .62, y = c.n.h.o.position.y, R = 1.95; // do lado em que o jogador está, para onde ele olha
      f.a.set(D.x - Math.sin(D.giro) * .25, y + D.assento + .52, D.z - Math.cos(D.giro) * .25); f.p.set(D.x - Math.sin(g) * R, y + 1.32, D.z - Math.cos(g) * R); f.m.lookAt(f.p, f.a, cam.up); f.q.setFromRotationMatrix(f.m); if (PALCO.h <= 480 && PALCO.w > PALCO.h) f.q.multiply(f.v ||= new T.Quaternion().setFromAxisAngle(cam.up, -.52)); } // celular deitado: ele fica à esquerda e a caixa de fala à direita
    const f = this.f; if (!f) return; cam.position.lerp(f.p, w); cam.quaternion.slerp(f.q, w); if (!J.prim && cam.position.distanceTo(J.pos) < 2.1 && w > .4) J.h.o.visible = false; if (J.prim && w > .1) J.h.o.visible = false; } };

// roupa gasta: tira a cor original, tinge de marrom e desbota em manchas. O desenho do pano, as costuras e as dobras continuam
function vesteVelho(h, cor) { const c = new T.Color(cor); for (const k of ['roupa', 'capa']) { const m = h.malha[k].material, antes = m.onBeforeCompile, ch = m.customProgramCacheKey.call(m); m.onBeforeCompile = (s, r) => { antes.call(m, s, r); s.uniforms.corVelha = { value: c };
      s.fragmentShader = 'uniform vec3 corVelha; float manV( vec2 p ){ vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); vec4 h = fract( sin( vec4( dot( i, vec2( 127.1, 311.7 ) ), dot( i + vec2( 1., 0. ), vec2( 127.1, 311.7 ) ), dot( i + vec2( 0., 1. ), vec2( 127.1, 311.7 ) ), dot( i + 1., vec2( 127.1, 311.7 ) ) ) ) * 43758.5 ); return mix( mix( h.x, h.y, f.x ), mix( h.z, h.w, f.x ), f.y ); }\n'
        + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n{ float l = dot( diffuseColor.rgb, vec3( .3, .59, .11 ) ), a = manV( vMapUv * 9. ) * .6 + manV( vMapUv * 31. ) * .4; vec3 v = corVelha * ( l * ${k === 'capa' ? '7.' : '4.5'} + .10 ); v = mix( v, vec3( dot( v, vec3( .33 ) ) ) * vec3( 1.15, 1.04, .92 ) + .012, smoothstep( .5, .85, a ) * .6 ); v *= mix( .55, 1.12, smoothstep( .12, .55, a ) ); diffuseColor.rgb = ${k === 'capa' ? 'v' : 'mix( diffuseColor.rgb, v, .88 )'}; }`)
          .replace('#include <lights_physical_fragment>', `${k === 'capa' ? 'metalnessFactor = 0.; roughnessFactor = 1.;' : 'metalnessFactor *= .5;'}\n#include <lights_physical_fragment>`); }; m.customProgramCacheKey = () => 'velho' + k + ch; m.needsUpdate = true; } }
