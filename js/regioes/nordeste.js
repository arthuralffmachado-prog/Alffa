// ALFFA · NORDESTE, os Campos do Levante: um só campo aberto, ondulado e florido, com carvalhos antigos espalhados. A mata fica na beira da serra.
// Entra-se pelo Norte (ao sul do desmoronamento do Posto da Serra) ou pelo Leste (atrás da lagoa alta). Ninguém morou aqui: os tropeiros só soltavam o gado,
// e deixaram um banco e um marco de pedra debaixo do carvalho mais velho. Contorno e passagens: CONTORNO_NE, em terreno.js. Formato: GUIA-REGIOES.md

/* ---------- forma ---------- */
const nordesteMorro = (x, z, cx, cz, r, alto) => { const d = Math.hypot(x - cx, z - cz); return d < r ? alto * suave(r, r * .08, d) : 0; };
const NORDESTE_LAGO = { x: 246, z: -353 };
function nordesteRelevo(x, z, h) { // ondas compridas, com as passagens na altura das regiões vizinhas
  let y = 9.6 + h * .7 + 8.5 * ruido(x / 78 + 3.3, z / 78 + 9.7) + 2.6 * ruido(x / 37 + 7, z / 37 + 2)
    + nordesteMorro(x, z, 335, -373, 66, 8.5) + nordesteMorro(x, z, 262, -284, 46, 4) + nordesteMorro(x, z, 396, -262, 48, 4.5) + nordesteMorro(x, z, 196, -384, 44, 3.5);
  const d = Math.hypot(x - NORDESTE_LAGO.x, (z - NORDESTE_LAGO.z) * 1.25); return d < 52 ? lerp(13.1, y, suave(12, 52, d)) : y; }

/* ---------- carvalhos: [x, z, altura, modelo, giro] ---------- */
const NORDESTE_CARVALHOS = [[337, -377, 21, 2, 1.1], // o ancião
  [205, -290, 16.5, 0, 0], [222, -341, 13.2, 1, 2.2], [229, -333, 15, 0, 4], [178, -334, 15, 1, 1], [211, -394, 15.5, 2, .4], [223, -403, 13.4, 1, 3.6], [266, -375, 16, 0, 2.7], [281, -421, 15, 1, 5],
  [262, -288, 17.5, 2, 3.3], [272, -250, 14, 1, .6], [284, -257, 15.8, 0, 5.2], [275, -263, 12.6, 2, 2], [236, -254, 14.5, 0, 1.4], [311, -319, 15.5, 1, 4.4], [354, -316, 17, 0, 3], [385, -299, 15, 2, 5.6], [396, -308, 13.6, 1, .9],
  [373, -352, 15.4, 1, 2.4], [407, -358, 16.5, 0, 1.9], [384, -404, 15, 2, 4.8], [397, -409, 13, 0, .3], [353, -416, 15.5, 1, 3.9], [369, -262, 16, 2, .2], [400, -243, 14.5, 1, 5.5], [360, -217, 15, 0, 2.5], [317, -231, 14, 1, 1.7]];

/* ---------- o campo ---------- */
// manchas de cor por cima do campo geral, que acompanha o pé da serra e se desfaz em mata nas duas passagens
const nordesteCampo = (x, z) => (1 - naQueimada(x, z)) * suave(9, 19, borda(x, z) + (ruido(x / 13 + 2, z / 13 + 60) - .5) * 16) * suave(140, 166, x + (ruido(x / 11, z / 11 + 8) - .5) * 16) * suave(-166, -194, z + (ruido(x / 12 + 5, z / 12) - .5) * 18);
const NORDESTE_CAMPOS = [
  [300, -274, 34, 19, .5, 1.05, { papoula: .5, margarida: .35, botao: .15 }], [212, -354, 25, 17, -.4, 1.2, { campanula: .75, milefolio: .25 }], [364, -334, 38, 22, .7, 1.0, { botao: .68, margarida: .32 }],
  [254, -404, 35, 16, .1, 1.1, { margarida: .75, milefolio: .25 }], [392, -276, 21, 26, 0, 1.45, { cardo: .45, campanula: .45, milefolio: .1 }], [236, -290, 24, 15, .3, 1.0, { botao: .5, margarida: .4, papoula: .1 }],
  [330, -408, 27, 15, -.2, 1.35, { campanula: .5, margarida: .35, cardo: .15 }], [350, -230, 17, 25, .1, 1.25, { milefolio: .45, papoula: .3, botao: .25 }], [176, -280, 24, 13, .2, 1.1, { margarida: .6, botao: .4 }], [410, -372, 18, 24, .3, 1.4, { milefolio: .5, cardo: .3, margarida: .2 }]
].map(([x, z, rx, rz, giro, capim, flores]) => ({ x, z, rx, rz, giro, capim, denso: 1.25, fartura: 1.8, flores }));
NORDESTE_CAMPOS.push({ x: 300, z: -315, rx: 175, rz: 150, forma: nordesteCampo, capim: 1.22, denso: 1, fartura: 1.7, flores: { margarida: .32, botao: .24, campanula: .2, milefolio: .14, cardo: .06, papoula: .04 } });

REGIOES.define('nordeste', { nome: 'Campos do Levante', relevo: nordesteRelevo,
  aguas: [{ tipo: 'lago', id: 'espelho-levante', ...NORDESTE_LAGO, rx: 16, rz: 10, giro: .35, n: 12.1, f: 1.7, sem: 5, irregular: .3, rampa: 4 }],
  trilhas: [
    { pontos: [[65, -283], [78, -275], [94, -267], [112, -263], [134, -265], [156, -270], [178, -281], [196, -300], [214, -315], [236, -321], [262, -319], [286, -312], [304, -297], [315, -276], [329, -252], [343, -224], [347, -194], [341, -166], [345, -142], [350, -120], [348, -104], [343, -92], [335, -84.5], [326, -84]] }, // do Posto da Serra à lagoa alta
    { pontos: [[196, -300], [190, -322], [198, -350], [217, -374], [244, -390], [276, -397], [302, -390], [319, -376], [329, -368]] },   // volta pelo norte até o ancião
    { pontos: [[286, -312], [299, -330], [313, -345], [321, -359], [329, -368]] } ],
  locais: [{ id: 'carvalho-anciao', nome: 'Carvalho Ancião', x: 334, z: -371, r: 9, bau: [340.4, -371.6], nomeBau: 'baú dos tropeiros velhos', saque: { fruta: 5, ouro: 20 } }],
  campos: NORDESTE_CAMPOS, carvalhos: NORDESTE_CARVALHOS,
  mata: (x, z) => borda(x, z) < -5 ? 0 : 1.1, // nada em cima dos paredões: contra o céu aberto as copas pareceriam soltas no ar
  pedras: [[199, -307.5, .7], [200.4, -308.2, .3], [291, -306, .9], [292.6, -305.2, .35], [251, -366, .8], [318, -262, .6], [378, -318, 1.1], [379.8, -317, .45], [236, -384, .7], [352, -196, .5], [404, -330, .9], [262, -340, .55], [300, -354, 1.2], [301.9, -353, .4], [340, -300, .5]],
  frutas: [[160, -262], [186, -266], [226, -408], [334, -206], [362, -178], [410, -398], [300, -412]],
  rebanhos: [['boi', 238, -304, 5], ['boi', 304, -250, 4], ['cervo', 386, -330, 5], ['cervo', 250, -416, 4], ['lobo', 408, -398, 4]],
  bandos: [['corvo', 262, -288, 5], ['corvo', 372, -350, 4], ['ganso', 246, -353, 8]],
  construcoes: [{ x: 332, z: -369, faz: K => K.local(332, -369, o => { // o banco olha para o campo; o marco dos tropeiros tombou há muito tempo
      const g = (x, z, h = 0) => [x, altura(x, z) + h, z], a = -.62; { const [x, y, z] = g(327.6, -372.6); for (const s of [-.95, .95]) bp(o, x + Math.cos(a) * s, y + .17, z - Math.sin(a) * s, .42, .5, .52, { ry: a, mus: .8 }); bp(o, x, y + .5, z, 2.7, .2, .66, { ry: a, rz: .025, mus: .6 }); K.linha(x - Math.cos(a) * 1.1, z + Math.sin(a) * 1.1, x + Math.cos(a) * 1.1, z - Math.sin(a) * 1.1, .6, .62); }
      { const [x, y, z] = g(330.2, -361.8); o.tubo('pedra', [[x, y - .3, z], [x + .02, y + .45, z], [x + .07, y + .98, z + .03], [x + .1, y + 1.2, z + .05]], f => [.4, .37, .3, .13][Math.round(f * 3)], 10, { cor: CORES_PEDRA[3], topo: 1, bossa: (f, w) => 1 + .17 * Math.cos(w * 2 + .5) + .06 * Math.sin(w * 3 + f * 4), mus: P => lim(.95 - (P.y - y) * .4, .3, .9) }); K.redondo(x, z, .4, 1.1); entulho(o, x + .6, z + .5, 6, .8, .4); } }) }] });
