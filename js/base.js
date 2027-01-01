// ALFFA · funções comuns e construtor de malhas simples.
const T = THREE, LADO = 1456 /* de norte a sul */, LADOX = 2856 /* de oeste a leste: as Terras Vastas acrescentaram 1008 m ao oeste e, com a cidade de Auren, mais 392. Não passa de 2867: a pintura do chão tem 40 pontos a cada 28 m e muitos celulares só leem imagens de até 4096 */, MEIO = 2128, MEIOZ = 504, ANTIGO = 392, AGUA = 0; // o Brejo dos Afogados e a Mata Queimada acrescentaram 112 m a leste e ao sul (LADO era 1344); o Lago Sem Fim acrescentou 112 m a leste e ao sul (LADO era 1232); a Mata do Duelo acrescentou 112 m a oeste e ao sul (LADO era 1120, MEIO 616). MEIO era 392: os Campos do Abismo ocuparam a sobra que havia a leste, passada para o oeste; ANTIGO é o canto do primeiro mundo, de onde os sorteios contam. (LADO era 896: o Planalto do Sul acrescentou 224 m ao sul; a grade continua quadrada, e a sobra a leste fica vazia) o mundo vai de -MEIO a LADO - MEIO em x (leste) e de -MEIOZ a LADO - MEIOZ em z (sul): cresceu 112 m para o norte e para o leste, e o que já existia ficou no lugar. // AGUA: nível do rio na região central; em outro lugar use nivelAgua(x, z)
const semente = s => () => ((s = Math.imul(s ^ s >>> 15, 2246822519) + 0x6D2B79F5 | 0) >>> 0) / 4294967296;
const lerp = (a, b, t) => a + (b - a) * t, lim = (v, a, b) => Math.max(a, Math.min(b, v));
const suave = (a, b, v) => { v = lim((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

/* ---------- texturas em pixel ---------- */
function textura(w, h, pinta, rep = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); pinta(g, w, h, semente(w * 31 + h + 7));
  const t = new T.CanvasTexture(c); t.magFilter = T.NearestFilter; t.minFilter = T.NearestMipmapLinearFilter;
  t.colorSpace = T.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}
const cinza = v => `rgb(${v},${v},${v})`;
const TX = {
  pano: textura(32, 32, (g, w, h, r) => { for (let i = 0; i < w * h; i++) { g.fillStyle = cinza(205 + r() * 50 | 0); g.fillRect(i % w, i / w | 0, 1, 1); } }),
  chao: textura(64, 64, (g, w, h, r) => { for (let i = 0; i < w * h; i++) { g.fillStyle = cinza(196 + r() * 40 | 0); g.fillRect(i % w, i / w | 0, 1, 1); }
    for (let i = 0; i < 150; i++) { g.fillStyle = cinza(r() < .5 ? 172 : 252); g.fillRect(r() * 64 | 0, r() * 64 | 0, 1 + r() * 3 | 0, 1); } }),
  pedra: textura(64, 64, (g, w, h, r) => { g.fillStyle = '#6b6b66'; g.fillRect(0, 0, w, h);
    for (let l = 0; l < 6; l++) { const y = l * 64 / 6 | 0, H = 10; let x = l % 2 ? -7 : 0; while (x < 64) { const L = 11 + (r() * 9 | 0), v = 150 + r() * 70 | 0;
      g.fillStyle = `rgb(${v},${v},${v - 6})`; g.fillRect(x, y, L - 1, H - 1); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x, y, L - 1, 1);
      for (let k = 0; k < 14; k++) { g.fillStyle = r() < .5 ? 'rgba(0,0,0,.13)' : 'rgba(255,255,255,.13)'; g.fillRect(x + r() * L | 0, y + r() * H | 0, 2, 1); } x += L; } } }),
  madeira: textura(32, 32, (g, w, h, r) => { for (let x = 0; x < w; x++) { const b = x % 8 === 0 ? 120 : 185 + r() * 40; for (let y = 0; y < h; y++) { g.fillStyle = cinza(b + r() * 28 | 0); g.fillRect(x, y, 1, 1); } } }),
  folha: textura(32, 32, (g, w, h, r) => { for (let i = 0; i < w * h; i++) { g.fillStyle = cinza([120, 165, 205, 240][r() * 4 | 0]); g.fillRect(i % w, i / w | 0, 1, 1); } }),
  capim: textura(32, 32, (g, w, h, r) => { for (let i = 0; i < 17; i++) { let x = 2 + r() * 28; const H = 10 + r() * 20, d = (r() - .5) * .5, c = ['#8a9a3c','#a5ab48','#c9bd5e','#e0d077','#738a3a'][r() * 5 | 0];
      for (let y = 0; y < H; y++) { g.fillStyle = c; g.fillRect(x | 0, 31 - y, y < H * .6 ? 2 : 1, 1); x += d; } if (r() < .16) { g.fillStyle = '#f3ecd0'; g.fillRect((x | 0) - 1, 31 - H | 0, 2, 2); } } }, false),
  agua: textura(128, 128, (g, w, h, r) => { g.fillStyle = '#2f7187'; g.fillRect(0, 0, w, h); for (let i = 0; i < 240; i++) { g.fillStyle = ['#2b6a80','#347a90','#3b8297'][r() * 3 | 0]; g.fillRect(r() * w | 0, r() * h | 0, 8 + r() * 34, 1); }
    for (let i = 0; i < 15; i++) { g.fillStyle = 'rgba(214,236,228,.75)'; g.fillRect(r() * w | 0, r() * h | 0, 8 + r() * 24, 1); } })
};
const MAT = {}; for (const k of ['pano', 'pedra', 'madeira', 'folha']) MAT[k] = new T.MeshLambertMaterial({ map: TX[k], vertexColors: true, side: k === 'folha' ? T.DoubleSide : T.FrontSide });
MAT.brilho = new T.MeshBasicMaterial({ vertexColors: true });

/* ---------- construtor de malhas: soma formas simples em uma malha por material ---------- */
class Malha {
  constructor() { this.p = {}; }
  soma(geo, mat, cor, x, y, z, rx = 0, ry = 0, rz = 0, uv = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(), m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(1, 1, 1));
    g.applyMatrix4(m); const b = this.p[mat] ||= { pos: [], nor: [], uv: [], cor: [] }, c = new T.Color(cor), n = g.attributes.position.count, P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv.array;
    for (let i = 0; i < n * 3; i++) { b.pos.push(P[i]); b.nor.push(N[i]); }
    for (let i = 0; i < n; i++) { if (uv) { const ax = Math.abs(N[i*3]), ay = Math.abs(N[i*3+1]), az = Math.abs(N[i*3+2]);
        b.uv.push((ax > az && ax > ay ? P[i*3+2] : P[i*3]) * uv, (ay > ax && ay > az ? P[i*3+2] : P[i*3+1]) * uv); } else b.uv.push(U[i*2], U[i*2+1]); b.cor.push(c.r, c.g, c.b); }
    return this;
  }
  caixa(mat, cor, x, y, z, w, h, d, rx, ry, rz) { return this.soma(new T.BoxGeometry(w, h, d), mat, cor, x, y, z, rx, ry, rz, mat === 'pedra' ? .28 : mat === 'madeira' ? .8 : 1.3); }
  cil(mat, cor, x, y, z, r1, r2, h, rx, ry, rz, s = 8) { return this.soma(new T.CylinderGeometry(r1, r2, h, s), mat, cor, x, y, z, rx, ry, rz); }
  bola(mat, cor, x, y, z, a, b = a, c = a, rx, ry, rz) { return this.soma(new T.SphereGeometry(1, 10, 8).scale(a, b, c), mat, cor, x, y, z, rx, ry, rz); }
  geo(mat) { const b = this.p[mat], g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.nor, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(b.cor, 3)); return g; }
  monta(sombra = true) { const o = new T.Group(); for (const k in this.p) { const m = new T.Mesh(this.geo(k), MAT[k]); m.castShadow = sombra && k !== 'brilho'; m.receiveShadow = true; o.add(m); } return o; }
}

