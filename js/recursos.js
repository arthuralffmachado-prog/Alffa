// ALFFA · carregador de texturas (jpg/webp) e malhas (glb guardado como texto .json {"b64":...}).
// Declare os recursos no topo do seu arquivo. Nada é baixado na hora: a fila só anda em RECURSOS.pronto(),
// depois que a tela inicial já funciona. Arquivos de um herói só são baixados quando ele é escolhido.
const RECURSOS = { itens: [], cache: {}, sempre: DADOS.npcs.map(n => n.corpo.especie + '-' + n.corpo.sexo),
  _novo(url, faz) { const m = url.match(/personagens\/(humano|iguanilo|bulldon)[-_]([mf])/); this.itens.push({ url, faz, grupo: m ? m[1] + '-' + m[2] : null, ok: false }); },
  // no celular usa a pasta tex-p/, com as mesmas imagens em tamanho menor
  _caminho(url) { return IMG.movel ? url.replace(/^tex\//, 'tex-p/') : url; },
  _imagem(src) { return new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => no(new Error('imagem')); i.src = src; }); },
  // srgb: true só para cor (albedo). Normal, rugosidade e AO ficam lineares.
  tex(url, { srgb = false, rep = 1, aniso = 8, repete = true } = {}) {
    const k = url + srgb + rep + repete; if (this.cache[k]) return this.cache[k];
    const t = this.cache[k] = new THREE.Texture(); if (repete) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = IMG.movel ? Math.min(aniso, 4) : aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    this._novo(url, async n => { const u = this._caminho(url), i = await (n % 2 ? fetch(u).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(b => this._imagem(URL.createObjectURL(b))) : this._imagem(u)); t.image = i; t.needsUpdate = true; }); return t; },
  // devolve um objeto { gltf: null } preenchido após o carregamento. Sem texturas dentro do glb.
  malha(url) { const o = { gltf: null };
    this._novo(url, async () => { const r = await fetch(url); if (!r.ok) throw new Error(r.status); const b = atob((await r.json()).b64), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); const l = new THREE.GLTFLoader(); l.setMeshoptDecoder(THREE.MeshoptDecoder); o.gltf = await l.parseAsync(a.buffer, ''); }); return o; },
  // baixa o que falta, poucos por vez, com prazo e novas tentativas. Falha com o nome do arquivo.
  async pronto(heroi, aviso) { const fila = this.itens.filter(i => !i.ok && (!i.grupo || i.grupo === heroi || this.sempre.includes(i.grupo))), total = fila.length; let feitos = 0; aviso?.(0, total);
    const um = async i => { for (let n = 0; ; n++) { let r; try { await Promise.race([i.faz(n), new Promise((_, no) => { r = setTimeout(() => no(new Error('demorou demais')), 30000 + n * 30000); })]); i.ok = true; aviso?.(++feitos, total); return; } catch (e) { if (n >= 3) throw new Error(`${i.url} (${e.message})`); await new Promise(ok => setTimeout(ok, 600 * (n + 1))); } finally { clearTimeout(r); } } };
    const vez = async () => { while (fila.length) await um(fila.shift()); }; await Promise.all(Array.from({ length: IMG.movel ? 5 : 8 }, vez)); } };
