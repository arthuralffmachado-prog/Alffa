// ALFFA · imagem final. Aqui ficam: (1) o ar (névoa com altura e cor do sol) e a cor de cinema, usados por todos os materiais;
// (2) a sequência de imagem do Normal e do Alto (oclusão, feixes de luz, brilho, cor, nitidez); (3) a resolução adaptável.
const DIR_SOL = new THREE.Vector3(-44, 32, 22).normalize(); // de onde vem a luz agora (sol ou lua); ciclo.js muda com a hora

/* ============================== 1. AR E COR, comuns a todos os materiais ============================== */
{ const C = THREE.ShaderChunk; // uAr: direção e cores da hora, ver ciclo.js
  // arCor: a cor do ar em cada direção. O horizonte do céu usa a mesma função, por isso a mata distante se funde nele sem emenda.
  // base é uAr[12], a cor de cena.fog em linear.
  C.common += `
    vec3 arCor( vec3 base, vec3 dir ) {
      vec3 q = vec3( dir.x, dir.y * 0.35, dir.z ); float a = max( dot( q, uAr[0].xyz ) * inversesqrt( dot( q, q ) ), 0.0 ), a2 = a * a, a4 = a2 * a2;
      return base * ( 1.0 - uAr[0].w * a ) + uAr[1].rgb * ( a2 * a ) + uAr[2].rgb * ( a4 * a4 * a4 * a2 );
    }
    // quanto do ar cobre um ponto: distância, mais uma bruma rasa que se deita nos baixios em lençóis irregulares
    float arQuanto( vec3 raio, vec3 olho, float perto, float longe ) {
      float d = length( raio ), t = clamp( ( d - perto ) / ( longe - perto ), 0.0, 1.0 ), f = t * t * ( 0.62 + 0.38 * t );
      float k = raio.y / 5.0, col = exp( - clamp( ( olho.y - 1.6 - uAr[7].w ) / 5.0, - 0.4, 6.0 ) ) * ( abs( k ) < 0.01 ? 1.0 - 0.5 * k : ( 1.0 - exp( - k ) ) / k );
      float onda = 0.75;
      #ifndef TONE_MAPPING
        vec3 p = olho + raio; onda += 0.45 * sin( p.x * 0.061 + 1.0 ) * sin( p.z * 0.053 ) + 0.25 * sin( p.x * 0.13 - p.z * 0.11 ); // no Leve a bruma é lisa
      #endif
      return 1.0 - ( 1.0 - f ) * exp( - max( d - 16.0, 0.0 ) * 0.0062 * uAr[1].w * min( col, 3.0 ) * onda );
    }`;
  C.fog_pars_vertex = `#ifdef USE_FOG\n varying vec3 vFogDir;\n#endif`;
  C.fog_vertex = `#ifdef USE_FOG\n vFogDir = transpose( mat3( viewMatrix ) ) * mvPosition.xyz;\n#endif`;
  C.fog_pars_fragment = `#ifdef USE_FOG\n varying vec3 vFogDir;\n #ifdef FOG_EXP2\n  uniform float fogDensity;\n #else\n  uniform float fogNear;\n  uniform float fogFar;\n #endif\n#endif`;
  // A névoa entra antes do tom de cinema (e não depois, como no three): assim Leve, Normal e Alto têm as mesmas cores.
  C.fog_fragment = '';
  C.tonemapping_fragment = `#ifdef USE_FOG
    { vec3 corAr = uAr[12].rgb; // e não fogColor, que muda de formato conforme o modo gráfico
      #ifdef FOG_EXP2
        float quantoAr = 1.0 - exp( - fogDensity * fogDensity * dot( vFogDir, vFogDir ) );
      #else
        float quantoAr;
        if ( fogNear < 2.0 ) quantoAr = pow( clamp( ( length( vFogDir ) - fogNear ) / ( fogFar - fogNear ), 0.0, 1.0 ), 0.8 ); // debaixo da água
        else { quantoAr = arQuanto( vFogDir, cameraPosition, fogNear, fogFar ); corAr = arCor( corAr, normalize( vFogDir ) ); }
      #endif
      gl_FragColor.rgb = mix( gl_FragColor.rgb, corAr, quantoAr ); }
  #endif\n` + C.tonemapping_fragment;
  // No Leve a cor de cinema roda dentro de cada material, numa versão ajustada por mínimos quadrados à COR_CINEMA abaixo (erro médio de 0,7%) e bem mais barata.
  C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `
    vec3 CustomToneMapping( vec3 color ) {
      vec3 v = max( mat3( 1.4449, 0.1273, 0.0262, 0.5185, 1.9596, 0.2181, 0.0578, 0.0428, 2.0954 ) * color * toneMappingExposure, vec3( 0.0 ) );
      v = v * ( 3.1744 * v + 0.0299 ) / ( v * ( 1.9367 * v + 1.3696 ) + 0.2815 );
      return clamp( mat3( 0.9701, - 0.0406, 0.0046, - 0.2117, 0.6723, - 0.0684, - 0.0168, 0.0227, 0.6339 ) * v, 0.0, 1.0 );
    }`); }
// Cor de cinema completa: curva fílmica e acabamento, uma vez por ponto da tela no Normal e no Alto.
// Se mudar algo aqui, refaça o ajuste da versão barata acima, senão o Leve fica com outra cor.
const COR_CINEMA = `vec3 corCinema( vec3 color ) {
      color = max( color, vec3( 0.0 ) ); vec3 c = mix( ACESFilmicToneMapping( color ), clamp( AgXToneMapping( color * 1.9 ), 0.0, 1.0 ), 0.45 ); // contraste do ACES com as luzes macias do AgX
      c = pow( max( c, vec3( 0.0 ) ), vec3( 1.0 / 2.2 ) ); float l = dot( c, vec3( 0.25, 0.65, 0.10 ) );
      c = max( mix( vec3( l ), c, 1.10 ), vec3( 0.0 ) );                                 // saturação
      c = mix( c, c * c * ( 3.0 - 2.0 * c ), 0.34 );                                     // pretos firmes, luzes abertas
      c *= mix( vec3( 0.95, 0.99, 1.055 ), vec3( 1.035, 1.0, 0.95 ), smoothstep( 0.08, 0.62, l ) ); // sombras frias, luzes douradas
      return pow( clamp( c, 0.0, 1.0 ), vec3( 2.2 ) );
    }`;

/* ============================== 2. SEQUÊNCIA DE IMAGEM ============================== */
const IMG = { comp: null, base: 1, movel: matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0 && Math.min(innerWidth, innerHeight) < 700 };
const IMG_VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';
const imgFase = (frag, u, d = {}) => new THREE.ShaderMaterial({ vertexShader: IMG_VERT, fragmentShader: frag, uniforms: u, defines: d, depthTest: false, depthWrite: false, toneMapped: false });

// oclusão (r) e feixes de sol (g), em meia resolução, a partir da profundidade e do próprio mapa de sombra; b guarda a distância
const IMG_AR = `#include <packing>
  uniform sampler2D tProf, tSombra; uniform mat4 mSombra, mVolta; uniform vec4 lente; uniform vec2 px; uniform vec3 olho; uniform float temSol; varying vec2 vUv;
  float dist( vec2 u ) { float z = texture2D( tProf, u ).x; return lente.x * lente.y / ( lente.y - z * ( lente.y - lente.x ) ); }
  vec3 ponto( vec2 u, float d ) { return vec3( ( u * 2.0 - 1.0 ) * lente.zw, - 1.0 ) * d; }
  void main() {
    float d = dist( vUv ); vec3 P = ponto( vUv, d ); vec2 pix = floor( gl_FragCoord.xy );
    float gira = mod( pix.x * 3.0 + pix.y * 7.0 + floor( pix.y * 0.5 ) * 2.0, 16.0 ) / 16.0; // 16 giros que o borrão 4x4 desfaz
    float ao = 0.0;
    if ( d < 60.0 ) {
      float dR = dist( vUv + vec2( px.x, 0.0 ) ), dL = dist( vUv - vec2( px.x, 0.0 ) ), dU = dist( vUv + vec2( 0.0, px.y ) ), dD = dist( vUv - vec2( 0.0, px.y ) );
      vec3 X = abs( dR - d ) < abs( dL - d ) ? ponto( vUv + vec2( px.x, 0.0 ), dR ) - P : P - ponto( vUv - vec2( px.x, 0.0 ), dL );
      vec3 Y = abs( dU - d ) < abs( dD - d ) ? ponto( vUv + vec2( 0.0, px.y ), dU ) - P : P - ponto( vUv - vec2( 0.0, px.y ), dD ); vec3 N = normalize( cross( X, Y ) );
      float R = 0.75, rt = min( R / d / lente.w * 0.5, 0.16 );
      for ( int i = 0; i < AMOSTRAS; i ++ ) { float f = ( float( i ) + 0.5 + gira * 0.5 ) / float( AMOSTRAS ), a = ( float( i ) * 2.399963 + gira * 6.2831853 ); vec2 q = vUv + vec2( cos( a ) * lente.w / lente.z, sin( a ) ) * rt * f * f;
        vec3 V = ponto( q, dist( q ) ) - P; float v2 = dot( V, V ); ao += max( dot( V, N ) - 0.012 * d * 0.15 - 0.008, 0.0 ) / ( v2 + 0.02 ) * max( 0.0, 1.0 - v2 / ( R * R ) ) * 0.42; }
      ao = clamp( ao * 3.4 / float( AMOSTRAS ), 0.0, 1.0 ) * smoothstep( 60.0, 25.0, d );
    }
    float sol = 0.0;
    #ifdef FEIXES
    if ( temSol > 0.5 ) { vec3 raio = ( mVolta * vec4( normalize( P ), 0.0 ) ).xyz; float L = min( d * length( P ) / max( d, 0.001 ), 46.0 ), passo = L / float( FEIXES );
      for ( int i = 0; i < FEIXES; i ++ ) { float t = ( float( i ) + gira ) * passo; vec3 w = olho + raio * t; vec4 s = mSombra * vec4( w, 1.0 );
        float lz = ( s.x > 0.0 && s.x < 1.0 && s.y > 0.0 && s.y < 1.0 ) ? step( s.z - 0.0006, unpackRGBAToDepth( texture2D( tSombra, s.xy ) ) ) : 0.5;
        sol += lz * exp( - max( w.y - 2.0, 0.0 ) * 0.09 ) * smoothstep( 1.0, 7.0, t ); }
      sol *= passo * 0.05; }
    #endif
    gl_FragColor = vec4( 1.0 - ao, sol, d, 1.0 );
  }`;
// média 4x4 que respeita as bordas dos objetos
const IMG_BORRA = `uniform sampler2D t; uniform vec2 px; varying vec2 vUv;
  void main() { vec3 c = texture2D( t, vUv ).rgb; float ao = 0.0, w = 0.0, s = 0.0; for ( int y = 0; y < 4; y ++ ) for ( int x = 0; x < 4; x ++ ) { vec3 q = texture2D( t, vUv + ( vec2( x, y ) - 1.5 ) * px ).rgb; float k = max( 0.001, 1.0 - abs( q.b - c.b ) / ( 0.06 * c.b + 0.05 ) ); ao += q.r * k; w += k; s += q.g; }
    gl_FragColor = vec4( ao / w, s / 16.0, c.b, 1.0 ); }`;
// brilho: desce a imagem em passos de metade, guardando só o que é forte, e volta somando
const IMG_DESCE = `uniform sampler2D t; uniform vec2 px; uniform float corte; varying vec2 vUv;
  vec3 le( vec2 o ) { vec3 c = texture2D( t, vUv + o * px ).rgb; if ( !( c.r >= 0.0 && c.g >= 0.0 && c.b >= 0.0 && c.r < 1e4 && c.g < 1e4 && c.b < 1e4 ) ) return vec3( 0.0 ); c = min( c, vec3( 14.0 ) ); if ( corte > 0.0 ) { float m = max( c.r, max( c.g, c.b ) ); c *= max( m - corte, 0.0 ) / ( m + 0.001 ) / ( 1.0 + 0.12 * m ); } return c; }
  void main() { gl_FragColor = vec4( le( vec2( 0.0 ) ) * 0.25 + ( le( vec2( - 1.0 ) ) + le( vec2( 1.0 ) ) + le( vec2( - 1.0, 1.0 ) ) + le( vec2( 1.0, - 1.0 ) ) ) * 0.125 + ( le( vec2( - 1.9, 0.0 ) ) + le( vec2( 1.9, 0.0 ) ) + le( vec2( 0.0, 1.9 ) ) + le( vec2( 0.0, - 1.9 ) ) ) * 0.0625, 1.0 ); }`;
const IMG_SOBE = `uniform sampler2D t, u; uniform vec2 px; varying vec2 vUv;
  void main() { vec3 c = texture2D( t, vUv ).rgb * 0.25; for ( int i = 0; i < 4; i ++ ) { float s = i < 2 ? 1.0 : - 1.0, r = i == 0 || i == 2 ? 1.0 : 0.0; c += texture2D( t, vUv + vec2( r, 1.0 - r ) * s * px ).rgb * 0.125 + texture2D( t, vUv + vec2( s, r * 2.0 - 1.0 ) * px ).rgb * 0.0625; } gl_FragColor = vec4( texture2D( u, vUv ).rgb + c * 0.85, 1.0 ); }`;
// junta tudo e aplica a cor de cinema. Um único pixel inválido (NaN) é trocado pelo vizinho antes de qualquer conta.
const CorFinal = { fragmentShader: `uniform sampler2D tDiffuse, tAr, tBrilho; uniform float sub, tempo, dor; uniform vec2 px; uniform vec3 olhar, lado, alto, deOnde, corFeixe; varying vec2 vUv;
  #include <common>
  #include <tonemapping_pars_fragment>
  ${COR_CINEMA}
  bool ruim( vec3 v ) { return !( v.r >= 0.0 && v.r < 1e4 && v.g >= 0.0 && v.g < 1e4 && v.b >= 0.0 && v.b < 1e4 ); }
  void main() {
    vec2 u = vUv; u += sub * vec2( sin( u.y * 22.0 + tempo * 2.0 ), cos( u.x * 18.0 + tempo * 1.7 ) ) * 0.0035;
    vec3 c = texture2D( tDiffuse, u ).rgb; if ( ruim( c ) ) { c = texture2D( tDiffuse, u + vec2( 0.004, 0.0 ) ).rgb; if ( ruim( c ) ) c = vec3( 0.05 ); } c = min( c, vec3( 40.0 ) );
    #ifdef COM_AR
      vec3 ar = texture2D( tAr, u ).rgb; float claro = dot( c, vec3( 0.3, 0.6, 0.1 ) );
      c *= mix( vec3( 1.0 ), pow( vec3( ar.r ), vec3( 1.0, 1.06, 1.12 ).bgr ), ( 1.0 - sub ) * mix( 1.0, 0.45, smoothstep( 0.25, 1.4, claro ) ) );
      vec3 dir = normalize( olhar + ( u.x * 2.0 - 1.0 ) * lado + ( u.y * 2.0 - 1.0 ) * alto ); float m = max( dot( dir, deOnde ), 0.0 );
      c += corFeixe * ar.g * ( 0.035 + 0.13 * m * m + 0.30 * pow( m, 6.0 ) ) * ( 1.0 - sub );
      c += texture2D( tBrilho, u ).rgb * 0.055;
    #endif
    c *= mix( vec3( 1.0 ), vec3( 0.45, 0.85, 1.0 ), sub * 0.6 );
    c *= mix( 0.66, 1.0, smoothstep( 0.92, 0.30, distance( vUv, vec2( 0.5 ) ) ) ); // cantos mais escuros
    gl_FragColor = vec4( corCinema( c ), 1.0 );
    gl_FragColor.rgb = mix( pow( gl_FragColor.rgb, vec3( 0.41666 ) ) * 1.055 - 0.055, gl_FragColor.rgb * 12.92, vec3( lessThanEqual( gl_FragColor.rgb, vec3( 0.0031308 ) ) ) );
  }` };
// suaviza serrilhado das folhas (o MSAA não alcança recortes), devolve nitidez e põe um grão quase invisível
const IMG_FIM = `uniform sampler2D t; uniform vec2 px; uniform float tempo; varying vec2 vUv; float lu( vec3 c ) { return dot( c, vec3( 0.3, 0.59, 0.11 ) ); }
  void main() { vec3 c = texture2D( t, vUv ).rgb, n = texture2D( t, vUv + vec2( 0.0, px.y ) ).rgb, s = texture2D( t, vUv - vec2( 0.0, px.y ) ).rgb, e = texture2D( t, vUv + vec2( px.x, 0.0 ) ).rgb, w = texture2D( t, vUv - vec2( px.x, 0.0 ) ).rgb;
    float C = lu( c ), No = lu( n ), S = lu( s ), E = lu( e ), W = lu( w ), a = min( C, min( min( No, S ), min( E, W ) ) ), b = max( C, max( max( No, S ), max( E, W ) ) ), k = b - a; vec3 r = c;
    if ( k > max( 0.05, b * 0.13 ) ) { // borda: mistura ao longo dela
      float ne = lu( texture2D( t, vUv + px ).rgb ), so = lu( texture2D( t, vUv - px ).rgb ), no = lu( texture2D( t, vUv + vec2( - px.x, px.y ) ).rgb ), se = lu( texture2D( t, vUv + vec2( px.x, - px.y ) ).rgb );
      vec2 g = vec2( ( no + so ) * 0.5 + W - ( ne + se ) * 0.5 - E, ( so + se ) * 0.5 + S - ( no + ne ) * 0.5 - No ), t2 = vec2( - g.y, g.x ); float m = max( min( abs( t2.x ), abs( t2.y ) ), 0.02 ); t2 = clamp( t2 / m, - 3.0, 3.0 ) * px;
      vec3 A = 0.5 * ( texture2D( t, vUv + t2 * 0.1667 ).rgb + texture2D( t, vUv - t2 * 0.1667 ).rgb ), B = A * 0.5 + 0.25 * ( texture2D( t, vUv + t2 * 0.5 ).rgb + texture2D( t, vUv - t2 * 0.5 ).rgb ); float lb = lu( B ); r = mix( c, lb < a || lb > b ? A : B, 0.62 );
    } else r = clamp( c + ( c - ( n + s + e + w ) * 0.25 ) * 0.42, min( c, min( min( n, s ), min( e, w ) ) ), max( c, max( max( n, s ), max( e, w ) ) ) ) ;
    float gr = fract( sin( dot( floor( vUv / px ) + fract( tempo * 7.0 ) * 91.0, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) - 0.5; r += gr * 0.013 * ( 1.0 - 0.6 * lu( r ) );
    gl_FragColor = vec4( r, 1.0 ); }`;

function montaImagem() { // refeito quando muda o modo gráfico ou o tamanho da janela
  const w = PALCO.w, h = PALCO.h, g = J.grafico, d = devicePixelRatio || 1; IMG.comp?.dispose?.(); IMG.comp = null; IMG.precisaProf = !IMG.movel || g === 'Alto';
  IMG.base = g === 'Leve' ? Math.min(d, 1) : g === 'Normal' ? Math.min(d, IMG.movel ? 1.3 : 1.25) : Math.min(d, 2); const pr = IMG.base;
  rend.setPixelRatio(pr); rend.setSize(w, h, false); if (g === 'Leve') return;
  const W = Math.max(2, w * pr | 0), H = Math.max(2, h * pr | 0), ar = !IMG.movel || g === 'Alto', alto = g === 'Alto', lixo = [], v2 = (a, b) => new T.Vector2(a, b);
  const alvo = (a, b, o = {}) => { const t = new T.WebGLRenderTarget(Math.max(2, a | 0), Math.max(2, b | 0), { type: T.HalfFloatType, depthBuffer: false, ...o }); lixo.push(t); return t; }, val = value => ({ value });
  const cenaRT = alvo(W, H, { depthBuffer: true, samples: alto ? 4 : IMG.movel ? 2 : 4 }), quad = new T.Mesh(new T.PlaneGeometry(2, 2)), camQ = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; lixo.push(quad.geometry);
  const fase = (m, rt) => { quad.material = m; rend.setRenderTarget(rt); rend.render(quad, camQ); }, F = {}, U = { tDiffuse: val(cenaRT.texture), tAr: val(null), tBrilho: val(null), sub: val(0), tempo: val(0), dor: val(0), px: val(v2(1 / W, 1 / H)), olhar: val(new T.Vector3()), lado: val(new T.Vector3()), alto: val(new T.Vector3()), deOnde: val(DIR_SOL), corFeixe: val(new T.Vector3()), toneMappingExposure: val(1) };
  F.cor = imgFase(CorFinal.fragmentShader, U, ar ? { COM_AR: 1 } : {}); let A, B, N = [], sai;
  if (ar) {
    cenaRT.depthTexture = new T.DepthTexture(W, H, T.UnsignedIntType); lixo.push(cenaRT.depthTexture); const w2 = W >> 1, h2 = H >> 1; A = alvo(w2, h2); B = alvo(w2, h2);
    F.ar = imgFase(IMG_AR, { tProf: val(cenaRT.depthTexture), tSombra: val(null), mSombra: val(null), mVolta: val(cam.matrixWorld), lente: val(new T.Vector4()), px: val(v2(1 / w2, 1 / h2)), olho: val(cam.position), temSol: val(1) }, { AMOSTRAS: alto ? 14 : 9, FEIXES: alto ? 20 : 11 });
    F.borra = imgFase(IMG_BORRA, { t: val(A.texture), px: val(v2(1 / w2, 1 / h2)) });
    let a = W >> 2, b = H >> 2; for (let i = 0; i < 5 && Math.min(a, b) > 4; i++) { N.push({ desce: alvo(a, b), sobe: alvo(a, b), px: v2(1 / a, 1 / b) }); a >>= 1; b >>= 1; }
    F.desce = imgFase(IMG_DESCE, { t: val(null), px: val(null), corte: val(0) }); F.sobe = imgFase(IMG_SOBE, { t: val(null), u: val(null), px: val(null) }); U.tAr.value = B.texture; U.tBrilho.value = N[0].sobe.texture;
    sai = alvo(W, H, { type: T.UnsignedByteType }); F.fim = imgFase(IMG_FIM, { t: val(sai.texture), px: U.px, tempo: U.tempo });
  }
  IMG.comp = { alvos: { cenaRT, A, B }, dispose() { for (const q of lixo) q.dispose(); for (const k in F) F[k].dispose(); },
    render() { rend.setRenderTarget(cenaRT); rend.render(cena, cam); const auto = rend.shadowMap.autoUpdate; rend.shadowMap.autoUpdate = false; const te = Math.tan(cam.fov * Math.PI / 360);
      U.toneMappingExposure.value = rend.toneMappingExposure; U.sub.value = J.camSub ? 1 : 0; U.tempo.value = J.t % 97; cam.getWorldDirection(U.olhar.value); U.lado.value.setFromMatrixColumn(cam.matrixWorld, 0).multiplyScalar(te * cam.aspect); U.alto.value.setFromMatrixColumn(cam.matrixWorld, 1).multiplyScalar(te);
      if (ar) { const a = F.ar.uniforms; a.lente.value.set(cam.near, cam.far, te * cam.aspect, te); a.tSombra.value = sol.shadow.map?.cor || null; a.mSombra.value = sol.shadow.matrix; U.corFeixe.value.fromArray(CICLO_V.feixe); a.temSol.value = J.camSub || !sol.shadow.map || CICLO.luzQ < .02 || CAVERNA.em ? 0 : 1; fase(F.ar, A); fase(F.borra, B);
        const D = F.desce.uniforms, S = F.sobe.uniforms; N.forEach((n, i) => { D.t.value = i ? N[i - 1].desce.texture : cenaRT.texture; D.px.value = i ? N[i - 1].px : U.px.value.clone().multiplyScalar(2); D.corte.value = i ? 0 : 1.15; fase(F.desce, n.desce); });
        for (let i = N.length - 1; i >= 0; i--) { const u = N[Math.min(i + 1, N.length - 1)]; S.t.value = i === N.length - 1 ? N[i].desce.texture : u.sobe.texture; S.u.value = N[i].desce.texture; S.px.value = u.px; fase(F.sobe, N[i].sobe); }
        fase(F.cor, sai); fase(F.fim, null); } else fase(F.cor, null);
      rend.shadowMap.autoUpdate = auto; rend.setRenderTarget(null); } };
}
function desenha() { sombraDoQuadro(); if (!IMG.comp) return rend.render(cena, cam); IMG.comp.render(); }

/* ============================== 3. RESOLUÇÃO ADAPTÁVEL ============================== */
// Os gráficos só mudam quando o jogador escolhe na pausa: nada aqui baixa a resolução nem troca de modo, mesmo com o jogo lento.
