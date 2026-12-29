// ALFFA · mouse no computador: basta mexer para olhar. O jogo prende o cursor; Esc solta.
// Se o navegador não deixar prender, a câmera segue o cursor solto e continua girando quando ele encosta na borda.
const MOUSE = { usa: false, preso: false, jaPrendeu: false, sens: 1, soltou: -9e9, pedindo: false, bordaX: 0, bordaY: 0, querAtacar: false,
  jogando() { return !!(J.ativo && !J.pausado && !aberto && !NPCS.c && $('#carrega').hidden); },
  prende(atacaSeNaoDer = false) { // só funciona logo depois de um clique ou tecla
    if (!this.usa || this.preso || this.pedindo || !this.jogando()) return; this.querAtacar = atacaSeNaoDer; if (!cv.requestPointerLock) return this.negado();
    this.pedindo = true; try { const r = cv.requestPointerLock(); r?.catch?.(e => { this.erro = String(e); this.negado(); }); } catch { this.negado(); } },
  negado() { if (!this.pedindo && cv.requestPointerLock) return; this.pedindo = false; if (!this.jaPrendeu && this.querAtacar) { this.semTrava = true; ataca(); } /* recusa sem clique (após carregar, por exemplo) não conta */ this.dica(); this.querAtacar = false; },
  solta() { this.bordaX = this.bordaY = 0; if (this.preso) { this.deProposito = true; document.exitPointerLock(); } this.dica(); },
  dica() { $('#clique').hidden = !(this.usa && !this.preso && !this.semTrava && this.jogando()); },
  olha(dx, dy) { if (J.preso || !J.s) return; const k = .0024 * this.sens, m = v => lim(v, -250, 250); J.s.dir -= m(dx) * k; J.s.incl = lim(J.s.incl - m(dy) * k, -1.2, 1); },
  quadro(dt) { if (this.usa && !this.preso && !this.jaPrendeu && this.jogando() && !J.preso) { J.s.dir -= this.bordaX * dt * 2.4 * this.sens; J.s.incl = lim(J.s.incl - this.bordaY * dt * 1.2 * this.sens, -1.2, 1); } } };

document.addEventListener('pointerlockchange', () => { const antes = MOUSE.preso; MOUSE.preso = document.pointerLockElement === $('#tela'); MOUSE.pedindo = false; document.body.classList.toggle('mousePreso', MOUSE.preso);
  if (MOUSE.preso) { MOUSE.jaPrendeu = true; MOUSE.semTrava = false; if (!MOUSE.jogando()) return MOUSE.solta(); } else if (antes) { MOUSE.soltou = performance.now(); J.tecla = {}; if (!MOUSE.deProposito && MOUSE.jogando() && !J.morto) abre('pausa'); }
  if (!MOUSE.preso) MOUSE.deProposito = false; MOUSE.dica(); });
document.addEventListener('pointerlockerror', () => MOUSE.negado());

addEventListener('mousemove', e => { if (document.body.classList.contains('toque') && !e.movementX && !e.movementY) return; if (!MOUSE.jogando()) return; if (MOUSE.preso) return MOUSE.olha(e.movementX, e.movementY);
  if (!MOUSE.usa || e.target.closest?.('button')) { MOUSE.bordaX = MOUSE.bordaY = 0; return; } const t = performance.now(), novo = t - (MOUSE.tMexe || 0) > 400; MOUSE.tMexe = t; if (novo) return; /* o primeiro movimento depois de uma pausa pode vir com um salto */ MOUSE.olha(e.movementX, e.movementY); const b = (v, t) => { const f = v / t; return f < .06 ? f / .06 - 1 : f > .94 ? (f - .94) / .06 : 0; }; MOUSE.bordaX = b(e.clientX, innerWidth); MOUSE.bordaY = b(e.clientY, innerHeight); });
document.addEventListener('mouseleave', () => { MOUSE.bordaX = MOUSE.bordaY = 0; });
// celular: o toque também gera eventos de mouse, então só um ponteiro do tipo "mouse" liga este modo
addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !MOUSE.usa) { MOUSE.usa = true; document.body.classList.remove('toque'); MOUSE.dica(); } else if (e.pointerType === 'touch') MOUSE.usa = false; }, true);
addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { MOUSE.usa = false; return; } MOUSE.usa = true; if (!MOUSE.jogando() || e.target.closest('button') && !MOUSE.preso) return; if (e.button === 1) e.preventDefault(); SOM.liga();
  if (!MOUSE.preso) return MOUSE.prende(e.button === 0); if (e.button !== 0) return; if (J.preso) CHEFOES.aperta(); else ataca(); }, true);
addEventListener('mousedown', e => { if (e.button === 1 && MOUSE.jogando()) e.preventDefault(); if (!MOUSE.usa || !MOUSE.jogando() || e.target.closest?.('button') && !MOUSE.preso) return;
  if (e.button === 2) { e.preventDefault(); J.tecla.bloqM = true; } // botão direito: guarda. Com ele seguro, o navegador só avisa o clique esquerdo por aqui
  else if (e.button === 0 && e.buttons & 2) { if (J.preso) CHEFOES.aperta(); else ataca(); } });
addEventListener('mouseup', e => { if (e.button === 2) J.tecla.bloqM = false; });
addEventListener('contextmenu', e => { if (J.ativo && MOUSE.usa && !e.target.closest?.('#painel')) e.preventDefault(); });
// a roda do mouse troca o item da barra rápida
let rodaT = 0; addEventListener('wheel', e => { if (!MOUSE.usa || !MOUSE.jogando() || J.preso) return; const t = performance.now(); if (t - rodaT < 130 || Math.abs(e.deltaY) < 4) return; rodaT = t; const B = J.s.barra, n = B.length; for (let i = 1; i <= n; i++) { const k = ((J.s.sel + Math.sign(e.deltaY) * i) % n + n) % n; if (B[k]) return void (k !== J.s.sel && seleciona(k)); } }, { passive: true });
