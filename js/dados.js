// ALFFA · dados do jogo. Mude os números aqui para equilibrar a partida.
const DADOS = {
  jogador: { vida: 200, estamina: 100, andar: 4.2, correr: 7, pulo: 5.6, gravidade: 15,
    gastoCorrida: 11, recuperaEstamina: 15, gastoGolpe: 9, folego: 20,
    fomePorSegundo: 0.09, sedePorSegundo: 0.14, danoPrivacao: 2, curaPorSegundo: 0.8 },
  // Bloqueio: segurar mantém a guarda. arco: graus cobertos à frente; os segundos valem a partir do toque
  bloqueio: { arco: 120, velocidade: .45, gastoPorSegundo: 3, minimo: 6, // minimo: estamina para erguer a guarda
    perfeito: .2, folga: .5,        // defesa perfeita: até este tempo depois de erguer; folga: descanso exigido entre duas tentativas
    atordoa: 1.3, atordoaChefe: 1.5, devolve: 12, // devolve: estamina ganha na defesa perfeita
    quebra: .95, reduzQuebra: .5,   // guarda quebrada: tempo de desequilíbrio e fração da redução que ainda vale naquele golpe
    // reduz: parte do dano que a guarda segura; gasto: estamina por golpe de 20 de dano (golpe mais forte gasta mais)
    itens: { espada: { reduz: .80, gasto: 15 }, machado: { reduz: .72, gasto: 18 }, maca: { reduz: .74, gasto: 17 }, tocha: { reduz: .55, gasto: 21 }, arco: { reduz: .35, gasto: 26 }, lanca: { reduz: .70, gasto: 18 }, besta: { reduz: .40, gasto: 25 }, 'arco-imperador': { reduz: .38, gasto: 26 }, maos: { reduz: .30, gasto: 26 } } },
  // Esquiva: rolamento na direção do movimento, ou passo curto (parado, de costas, na água rasa e em primeira pessoa)
  esquiva: { gasto: 18, recarga: .25, invulDe: .03, invulAte: .36, // segundos sem levar dano, contados do início
    espera: .3,                     // um toque dado cedo demais ainda vale por este tempo
    rola: { dur: .72, dist: 4.1 }, passo: { dur: .44, dist: 2.5 }, desnivel: .7, aguaMax: .55 }, // para antes de quedas e de água mais funda que isto
  multiplicadorCabeca: 1.6,
  salvarACada: 20,
  ciclo: { inicio: 9, dia: 15, noite: 6, amanhece: 5, anoitece: 19 }, // minutos reais do dia (com aurora e entardecer) e da noite; horas do jogo em que cada um começa
  especies: {
    humano:   { nome: 'Humano',   rotuloCor: 'Cor de pele',     cores: ['#f3cfac','#e5aa82','#bd7e52','#9a5a36','#75402a','#4a271f'] },
    iguanilo: { nome: 'Iguanilo', rotuloCor: 'Cor das escamas', cores: ['#b8cb7a','#8fb35c','#5f8443','#386553','#41788c','#ad6a3e'] },
    bulldon:  { nome: 'Bulldon',  rotuloCor: 'Cor da pelagem',  cores: ['#efddba','#dbb781','#ab7a4b','#87503a','#6d6f77','#39373a'] }
  },
  // tipo: corpo | arco | magia | comida | trofeu | material | estaca. bate: fração do golpe em que o tiro sai (sem isso, .42)
  itens: {
    espada:  { nome: 'Espada',  tipo: 'corpo', dano: 90, dtipo: 'Corte', tempo: 1.2, alcance: 2.2 },
    machado: { nome: 'Machado', tipo: 'corpo', dano: 85, dtipo: 'Corte', tempo: 1.0, alcance: 2.0 },
    maca:    { nome: 'Maça', tipo: 'corpo', dano: 92, dtipo: 'Esmagamento', tempo: 1.35, alcance: 2.0 },
    tocha:   { nome: 'Tocha',   tipo: 'corpo', dano: 35, dtipo: 'Chamas', tempo: 1.0, alcance: 1.8 },
    arco:    { nome: 'Arco',    tipo: 'arco',  dano: 55, dtipo: 'Perfuração', tempo: 1.7, velocidade: 42 },
    fruta:   { nome: 'Fruta',   tipo: 'comida', fome: 18, sede: 6, vida: 4 },
    carne:   { nome: 'Carne',   tipo: 'comida', fome: 35, sede: 0, vida: 8 },
    // troféu: não vai para a barra; vale só por estar no inventário. danoAnimais soma ao dano causado a animais e feras
    presa:   { nome: 'Presa do Alfa', tipo: 'trofeu', danoAnimais: .08, efeito: '+8% de dano contra animais',
      desc: 'Arrancada do Lobo Alfa no covil. O cheiro dela ainda assusta a mata.' },
    // empurra: até quantos metros um golpe de Esmagamento lança um inimigo muito leve; o peso de cada bicho (animais.peso, em kg) reduz isso
    garra:   { nome: 'Garra Bruta', tipo: 'trofeu', empurra: 4.5, efeito: 'Golpes de Esmagamento empurram o inimigo; quanto mais leve, mais longe',
      desc: 'Arrancada do Urso-Cinzento Dominante. Ainda parece pesar tanto quanto a pata dele.' },
    // reduz: fração do dano recebido que o couro segura
    couro:   { nome: 'Couro Grutal', tipo: 'trofeu', reduz: .1, efeito: '−10% de todo dano recebido',
      desc: 'Uma tira da pele do Troll-Grutal, grossa como casca. A lâmina escorrega nela.' },
    lanca:   { nome: 'Lança', tipo: 'corpo', dano: 88, dtipo: 'Perfuração', tempo: 1.5, alcance: 3.1 },
    // dupla: metros entre as duas flechas que saem juntas, uma acima da outra; dano é o de cada uma
    'arco-imperador': { nome: 'Arco Imperador', tipo: 'arco', dano: 42, dtipo: 'Perfuração', tempo: 2.05, velocidade: 50, dupla: .22, desc: 'Feito das penas da Águia-Imperador. Dispara duas flechas de uma vez, uma logo acima da outra.' },
    besta:   { nome: 'Besta', tipo: 'arco', dano: 80, dtipo: 'Perfuração', tempo: 2.2, velocidade: 68, bate: .16 }, // o resto do tempo é armar a corda de novo
    // pulso: Pulso Iluminado, no botão de defender. cega: segundos, de perto e na beira do raio; recarga em segundos
    cajado:  { nome: 'Cajado da Gruta', tipo: 'magia', dano: 64, dtipo: 'Luz', tempo: 1.2, velocidade: 36, bate: .30, pulso: { raio: 9, cega: [3.4, 1.8], recarga: 20 } },
    estaca:  { nome: 'Estaca de Renascimento', tipo: 'estaca', receita: { madeira: 4, pedra: 3 }, desc: 'Finque no chão e, se cair, você acorda ao lado dela. Dá para recolher e mudar de lugar quantas vezes quiser.' },
    madeira: { nome: 'Madeira', tipo: 'material', desc: 'Junte galhos caídos ou bata nas árvores com o machado.' },
    pedra:   { nome: 'Pedra', tipo: 'material', desc: 'Pedrinhas soltas, espalhadas pelo chão.' },
    // couros: valor em moedas de cada um, para quando houver quem compre
    'couro-coelho': { nome: 'Couro de Coelho', tipo: 'material', valor: 3 }, 'couro-raposa': { nome: 'Couro de Raposa', tipo: 'material', valor: 12 },
    'couro-castor': { nome: 'Couro de Castor', tipo: 'material', valor: 14 }, 'couro-cervo': { nome: 'Couro de Cervo', tipo: 'material', valor: 10 },
    'couro-boi': { nome: 'Couro de Gado', tipo: 'material', valor: 9 }, 'couro-lobo': { nome: 'Couro de Lobo', tipo: 'material', valor: 16 },
    'couro-cavalo': { nome: 'Couro de Cavalo', tipo: 'material', valor: 18 }, 'couro-lince': { nome: 'Couro de Lince', tipo: 'material', valor: 28 },
    'couro-alce': { nome: 'Couro de Alce', tipo: 'material', valor: 36 }, 'couro-urso': { nome: 'Couro de Urso', tipo: 'material', valor: 60 },
    'couro-alfa': { nome: 'Couro do Lobo Alfa', tipo: 'material', valor: 90 }, 'couro-dominante': { nome: 'Couro do Urso Dominante', tipo: 'material', valor: 150 },
    'couro-corujurso': { nome: 'Couro de Corujurso', tipo: 'material', valor: 220 }, 'couro-troll': { nome: 'Couro de Troll', tipo: 'material', valor: 260 },
    'couro-taurino': { nome: 'Couro de Taurino', tipo: 'material', valor: 320 },
    'couro-cervotroz': { nome: 'Couro de Cervotroz', tipo: 'material', valor: 200 },
    'couro-bisao': { nome: 'Couro de Bisão', tipo: 'material', valor: 48 }, 'couro-lebre': { nome: 'Pele de Lebre', tipo: 'material', valor: 4 }, 'couro-coiote': { nome: 'Couro de Coiote', tipo: 'material', valor: 13 },
    'couro-antilocapra': { nome: 'Couro de Antilocapra', tipo: 'material', valor: 20 }, 'couro-puma': { nome: 'Couro de Puma', tipo: 'material', valor: 42 },
    'couro-esquilo': { nome: 'Pele de Esquilo', tipo: 'material', valor: 3 }, pena: { nome: 'Pena', tipo: 'material', valor: 1, desc: 'Pena de pardal, leve e parda.' }
  },
  inicio: { itens: { espada: 1, fruta: 3 }, barra: ['espada', 'fruta', null, null], ouro: 0 },
  atributos: [
    ['forca', 'Força', '+10% de dano físico e de força para empurrar.'],
    ['energia', 'Energia', '+15 de estamina e +4 s de fôlego.'],
    ['agilidade', 'Agilidade', '+6% de velocidade ao correr e +4% nas ações.'],
    ['qi', 'Qi', '+15% de experiência por descoberta, coleta e caça.'],
    ['astucia', 'Astúcia', '+12% no dano de arco, armas de fogo e magia.'],
    ['durabilidade', 'Durabilidade', 'Reduz o dano recebido e a lentidão causada pela dor.']
  ],
  pontosPorNivel: 1,
  xpParaNivel: n => 100 * n,
  xp: { bau: 30, descoberta: 40, fruta: 5 },
  resistencias: ['Esmagamento','Corte','Perfuração','Chamas','Eletricidade','Gelo','Ácido','Trevas','Luz'],
  // modelos 3D de fora, por espécie (js/externos.js e mod/externos/LEIA-ME.md). Ex.: lobo: { arquivo: 'lobo.glb', altura: .85, passada: { passo: 1.02, trote: 1.60, galope: 2.70 } }
  modelosExternos: {},
  fatorResistencia: { Fraco: 1.6, 'Básico': 1, Resistente: 0.6, Imune: 0 },
  animais: {
    boi:   { nome: 'Gado das Terras Altas', peso: 550, vida: 220, andar: 0.8, correr: 4.6, xp: 25, carne: 3, raio: 0.9, altura: 1.5, resist: {} },
    cervo: { nome: 'Cervo', peso: 160, vida: 100, andar: 1.1, correr: 7.4, xp: 20, carne: 2, raio: 0.6, altura: 1.35, resist: {}, medo: 11 },
    lobo:  { nome: 'Lobo', peso: 45, vida: 120, andar: 1.4, correr: 6.6, xp: 45, carne: 1, raio: 0.55, altura: 0.85, resist: {},
             dano: 16, visao: 24, territorio: 55, recarga: 2.6 },
    corvo: { nome: 'Corvo', peso: 1.2, vida: 18, andar: .55, correr: 1.6, xp: 8, carne: 1, raio: .27, altura: .30, resist: {}, ave: true },
    ganso: { nome: 'Ganso', peso: 5, vida: 45, andar: .42, correr: 1.9, xp: 12, carne: 1, raio: .40, altura: .58, resist: {}, ave: true },
    // Alce: calmo de longe. aviso: metros em que ele avisa e, se o jogador insistir, investe. dano: galhada do macho; coice: mãos da fêmea e do macho novo.
    // vau: água (m) em que ainda entra; vira: rapidez para virar. sexos: o que muda na fêmea, no macho novo e no filhote (o filhote só foge)
    alce:  { nome: 'Alce', peso: 520, vida: 680, andar: 1.25, correr: 7.5, xp: 120, carne: 5, raio: 1.0, altura: 1.75, longo: .92, grosso: .34, resist: {}, bravo: true,
             dano: 46, coice: 38, derruba: .6, queda: 1.6, /* chance de o golpe que pega derrubar; segundos no chão */ aviso: 9.5, calma: 15, territorio: 48, vau: .95, vira: 3.4,
             sexos: { femea: { nome: 'Alce fêmea', peso: 380, xp: 105, carne: 4 }, novo: { nome: 'Alce macho novo', peso: 400, xp: 105, carne: 4, dano: 38 }, filhote: { nome: 'Filhote de alce', peso: 90, vida: 90, xp: 15, carne: 1, raio: .55, altura: 1.0, longo: .5, grosso: .2, correr: 7.2, manso: true } } },
    peru:  { nome: 'Peru-selvagem', peso: 7, vida: 55, andar: .55, correr: 5.6, xp: 14, carne: 1, raio: .42, altura: .66, resist: {}, ave: true },
    // Raposa e cavalo: o comportamento está em fauna.js e cavalo.js (por isso bravo: true). medo: metros em que a raposa foge do jogador; caca: o que ela come
    raposa: { nome: 'Raposa-vermelha', peso: 7, vida: 60, andar: 1.0, correr: 7.8, xp: 22, carne: 1, raio: .32, altura: .40, resist: {}, bravo: true, medo: 21, vira: 9, vau: .22, larg: .14,
             caca: { ganso: .50, peru: .45, corvo: .28, coelho: .50, pardal: .34, esquilo: .42 }, descanso: [120, 230] }, // caca: chance de o bote dar certo; descanso: segundos entre uma caçada e outra (vale para todas)
    // Lince, coelho e truta: comportamento em bichos.js. paciencia: segundos de perseguição até o lince se virar; bote: metros do salto; dano: de cada arranhão
    lince: { nome: 'Lince', peso: 24, vida: 140, andar: 1.05, correr: 9.2, xp: 60, carne: 2, raio: .42, altura: .62, resist: {}, bravo: true, medo: 20, vira: 9, vau: .32, larg: .2,
             dano: 16, paciencia: 2.6, bote: 4.4, caca: { ganso: .62, peru: .58, corvo: .36, coelho: .66, pardal: .44, esquilo: .56 }, descanso: [90, 200] },
    coelho: { nome: 'Coelho', peso: 2, vida: 22, andar: 1.5, correr: 8.4, xp: 8, carne: 1, raio: .22, altura: .24, resist: {}, bravo: true, medo: 10, vira: 12, vau: .1, larg: .1 },
    // Esquilo: comportamento em esquilo.js; cai: abatido no tronco, despenca. Pardal: solta: o que deixa no lugar da carne
    esquilo: { nome: 'Esquilo-cinza', peso: .6, vida: 14, andar: 1.1, correr: 6.6, xp: 6, carne: 1, raio: .16, altura: .20, resist: {}, bravo: true, cai: true, medo: 8.5, vira: 14, vau: .06, larg: .07 },
    pardal: { nome: 'Pardal', peso: .03, vida: 5, andar: .35, correr: 1.2, xp: 3, carne: 1, solta: 'pena', raio: .12, altura: .14, resist: {}, ave: true },
    // Bichos das Terras Vastas: comportamento em campeiros.js. espalha: metros em que o grupo nasce; femea: o que muda nela
    bisao: { nome: 'Bisão macho', peso: 900, vida: 1200, andar: .85, correr: 10.2, xp: 190, carne: 7, raio: 1.05, altura: 1.75, longo: 1.05, grosso: .50, resist: {}, bravo: true, larg: .6, vau: .9, vira: 2.8, espalha: 34,
             dano: 48, queda: 1.8, aviso: 11, calma: 24, territorio: 75, femea: { nome: 'Bisão fêmea', peso: 480, vida: 800, xp: 120, carne: 5, raio: .85, altura: 1.4, longo: .85, grosso: .38, correr: 9.4, aviso: 9, larg: .5 } },
    lebre: { nome: 'Lebre', peso: 4, vida: 30, andar: 1.7, correr: 12.6, xp: 12, carne: 1, raio: .24, altura: .34, resist: {}, bravo: true, medo: 24, vira: 13, vau: .12, larg: .12 },
    // medo: a quantos metros ele foge; paciencia: segundos de perseguição até o grupo se virar; fome: de quanto em quanto tempo (s) ela volta; visao: de onde o grupo faminto parte para cima
    coiote: { nome: 'Coiote', peso: 15, vida: 160, andar: 1.15, correr: 10.8, xp: 48, carne: 1, raio: .42, altura: .60, resist: {}, bravo: true, medo: 21, vira: 9, vau: .3, larg: .18,
             dano: 15, recarga: 2.0, paciencia: 3, territorio: 90, visao: 24, fome: [240, 420], caca: { lebre: .55, pardal: .40 }, descanso: [70, 150] },
    antilocapra: { nome: 'Antilocapra macho', peso: 55, vida: 200, andar: 1.25, correr: 15.5, xp: 45, carne: 3, raio: .55, altura: 1.15, longo: .5, grosso: .2, resist: {}, bravo: true, medo: 27, vira: 6, vau: .4, larg: .3, espalha: 20, femea: { nome: 'Antilocapra fêmea', peso: 45 } },
    // arranca: a quantos metros da presa ele dispara. atraca: o Atracamento, pelas costas
    puma:  { nome: 'Puma', peso: 70, vida: 260, andar: 1.2, correr: 12.4, xp: 130, carne: 3, raio: .52, altura: .78, longo: .5, grosso: .2, resist: {}, bravo: true, vira: 9, vau: .5, larg: .25,
             dano: 26, visao: 34, territorio: 130, bote: 5.2, arranca: 11, caca: { antilocapra: .55, cavalo: .35 }, descanso: [120, 260],
             atraca: { dano: 125, apertos: 3, tempo: 3.2, alcance: 6.5, intervalo: 9, atras: .50, sobe: .26 } },
    truta: { nome: 'Truta', peso: 1.5, vida: 16, andar: .45, correr: 3.6, xp: 8, carne: 1, raio: .22, altura: .10, resist: {}, bravo: true, peixe: true },
    // Castor: comportamento em castor.js. medo: metros em que foge para a água; nado: velocidade na água; vau alto: entra em qualquer fundo
    castor: { nome: 'Castor', peso: 22, vida: 95, andar: .75, correr: 4.2, nado: 2.4, xp: 22, carne: 2, raio: .38, altura: .42, resist: {}, bravo: true, medo: 11, vira: 6, vau: 99, larg: .22 },
    // coice: dano de um cavalo que revida; vau: água (m) em que o cavalo solto ainda entra
    cavalo: { nome: 'Cavalo', peso: 480, vida: 600, andar: 1.35, correr: 9.5, xp: 60, carne: 5, raio: .95, altura: 1.55, longo: .92, grosso: .33, resist: {}, bravo: true, coice: 34, vau: .8, vira: 3.6 },
    // longo e grosso: metade do comprimento e da largura do corpo, para o jogador não entrar nele
    // Urso-cinzento comum: comportamento em ursos.js. aviso: metros em que se ergue e ruge; calma: a quantos metros ele deixa em paz quem se afastou; caca: o que ele caça
    // (maior = prefere); descanso: segundos entre uma caçada e outra. O Dominante, em chefoes, usa daqui só o corpo
    urso:  { nome: 'Urso-cinzento', peso: 430, vida: 750, andar: 1.3, correr: 7.4, xp: 180, carne: 6, raio: 1.0, altura: 1.35, longo: 1.04, grosso: .42, resist: {}, bravo: true, vau: 1.0, vira: 3.4, larg: .5,
             aviso: 11, calma: 16, territorio: 62, dano: 30, caca: { cervo: 1, boi: .7, raposa: .6 }, descanso: [110, 230],
             patada: { dano: 30, dur: 1.0, empurra: 1.2, alcance: 1.05, avanca: .9, frente: 1.5 }, mordida: { dano: 44, dur: 1.4, empurra: .6, alcance: .95, avanca: 1.7, frente: 1.65 } },
    corujurso: { nome: 'Corujurso-Boreal', peso: 620, vida: 3400, andar: 2, correr: 9, xp: 400, carne: 7, raio: 1.10, altura: 1.6, longo: 1.10, grosso: .54, resist: {} }, // só o chefão usa; roteiro em corujurso.js
    taurino: { nome: 'Taurino', peso: 4200, vida: 4700, andar: 2, correr: 12, xp: 600, carne: 12, raio: .92, altura: 1.5, longo: .86, grosso: .44, resist: {} }, // só o chefão usa; roteiro em taurino.js
    cervotroz: { nome: 'Cervotroz', peso: 1100, vida: 2600, andar: 2, correr: 12, xp: 400, carne: 8, raio: .95, altura: 1.5, longo: .92, grosso: .40, resist: {} }, // só o chefão usa; roteiro em cervotroz.js
    // só o chefão usa: em pé, alto e largo (bipede). O corpo e os golpes estão em troll.js
    troll: { nome: 'Troll-Grutal', peso: 1400, vida: 4000, andar: 1.6, correr: 3, xp: 400, carne: 8, raio: .95, altura: 3.2, bipede: true, resist: {} },
    aguia: { nome: 'Águia-Imperador', peso: 260, vida: 1100, andar: 2.4, correr: 5.6, xp: 400, carne: 5, raio: .70, altura: 2.55, bipede: true, resist: {} } // só o chefão usa: corpo, voo e golpes em aguia.js
  },
  // Cavalo domado. frutas: quantas ele pede; max: cavalos por jogador; velocidades em m/s (o jogador corre a 7); pulo: impulso; divide: chance de o golpe pegar no cavalo, e não em quem monta
  cavalo: { frutas: 3, max: 3, passo: 1.9, trote: 4.9, galope: 13, nado: 2.8, pulo: 6.3, divide: .5, cura: 2, xp: 80 },
  // Norte é z negativo; oeste é x negativo. A região central vai até 165 m do meio; as outras ficam em js/regioes/.
  // Agachar: velocidade e quanto os bichos percebem você (fração da distância normal)
  agachar: { velocidade: 2.1, percebe: .5 },
  // Personagens. giro: para onde olha (radianos); assento: altura do banco. [entre colchetes] é narração, não fala
  npcs: [
    { id: 'renon', nome: 'Renon', x: -110.22, z: -79.35, giro: -1.62, assento: .47, corpo: { especie: 'bulldon', sexo: 'm', cor: '#33353a' }, roupa: '#5f5041',
      abertura: ['Faz um bom tempo que não vejo outra pessoa nessas terras.', 'O que traz você a essa região, jovem aventureiro?'],
      respostas: [
        { texto: 'A sede por novas jornadas.', fala: ['É realmente uma sede insaciável, e a cada vez que encontra uma nova aventura, essa sede apenas aumenta ainda mais.'] },
        { texto: 'Desenterrar segredos de um passado remoto.', fala: ['Ah, sim.', 'Sabe, existem bastantes segredos enterrados por aí, e alguns estão muito bem enterrados.', 'Mas desejo uma boa caça para você, e tenho certeza de que vai encontrar muitas coisas nesse mundo louco.'] },
        { texto: 'Apenas andando, vendo as paisagens e matando uns monstros pelo caminho.', fala: ['Realmente não há coisa melhor do que a combinação de contemplar paisagens belas e, em seguida, ter uma explosão de adrenalina para derrotar um Troll-Grutal.', 'Mas por aqui não tem muito mais do que alguns bandos de lobos-cinzentos.'] }],
      espera: 'Renon aguarda a sua pergunta.',
      perguntas: [
        { texto: 'E o que você faz aqui, tão isolado de tudo?', fala: ['Nada tão grandioso, apenas desfruto da tranquilidade de viver em meio à natureza.', 'Apesar de esses lobos serem uns pés no saco às vezes.', 'Mas esses Gados das Terras Altas são bem dóceis, e acabo fazendo amizade com eles.'] },
        { texto: 'O que aconteceu com esse lugar?', fala: ['Após a Era das Ruínas, essa foi só uma de muitas vilas que desabaram.', 'Aqui, no caso, era uma pequena área de habitação que vivia do comércio com viajantes e da criação de animais.', 'Era uma rota bastante movimentada, por isso a alta torre ao nordeste. Ela servia para observar se tinha algo de errado.', 'Resumindo:', 'A Era das Ruínas ascendeu, o fluxo aqui acabou, e os moradores ou foram embora, ou morreram para os lobos.'] },
        { texto: 'Há algum perigo nessas terras no qual eu possa testar minhas habilidades?', fala: ['Sim.', 'No nordeste da região há um lobo bem territorial e agressivo: é o Lobo Alfa desse território.', 'Além de bravo, ele é forte e bem esperto.', 'Sem dúvidas, um bom desafio para você.'] }],
      // despedida: ao tocar em Até mais pela primeira vez; reencontro: ao falar com ele nas outras vezes
      despedida: ['Foi bom conversar com alguém depois de tanto tempo. Acho que faz uma década que não boto o papo em dia.', 'Desejo uma grande e gloriosa jornada a você, aventureiro.'],
      reencontro: ['Olá de novo! Espero que você ainda tenha muito chão para caminhar e muitos monstros para derrotar.'] }
  ],
  locais: [
    { id: 'passo',  nome: 'Passo dos Pinheiros', x: 0,    z: 0,   r: 12, bau: [2.1, -3.2], nomeBau: 'baú antigo', saque: { arco: 1, machado: 1, tocha: 1, ouro: 6 } },
    { id: 'vila',   nome: 'Vila de Pedra',       x: 1,    z: -33, r: 24, bau: [13, -35.6], nomeBau: 'baú da oficina', saque: { fruta: 3, ouro: 8 } },
    { id: 'vigia',  nome: 'Vigia do Norte',      x: 98,   z: -112, r: 17, bau: [101, -107], nomeBau: 'baú da vigia', saque: { fruta: 2, carne: 2, ouro: 18 } },
    { id: 'forte',  nome: 'Forte do Poente',     x: -108, z: -81, r: 19, bau: [-108, -86], nomeBau: 'baú do forte', saque: { carne: 3, ouro: 25 } },
    { id: 'refugio',nome: 'Refúgio do Sul',      x: -94,  z: 107, r: 16, bau: [-91, 104], nomeBau: 'baú do refúgio', saque: { fruta: 5, ouro: 14 } },
    { id: 'patio',  nome: 'Pátio do Carvalho',   x: 106,  z: 72,  r: 17, bau: [106, 66], nomeBau: 'baú do carvalho', saque: { lanca: 1, fruta: 4, ouro: 20 } }
  ],
  // Chefões. Cada um vive em sua área e só luta dentro dela. Para criar outro, copie este item e veja o alto de chefoes.js.
  //   base: animal de animais{} que empresta o modelo; escala e pele vão para criaAnimal; vida e dano são os do chefe
  //   area: centro, raio da luta e entrada (ângulo, em radianos, de x para z). A mata some nesse círculo
  //   golpes: nome do roteiro em GOLPES_CHEFE (chefoes.js); especial: números do golpe especial
  //   xp: primeira vitória; xpRepetido: fração nas seguintes; recompensas: um troféu só é dado na primeira; uma arma, só a quem não a tem
  chefoes: [
    { id: 'alfa', nome: 'Lobo Alfa', titulo: 'Senhor do Covil', base: 'lobo', escala: 1.2, pele: 'alfa', vida: 760, dano: 30, ritmo: [1.16, 1.42], fase2: .6, // ritmo: pressa antes e depois de ficar furioso; fase2: fração da vida em que isso acontece
      area: { nome: 'Covil do Alfa', x: 144, z: -135, raio: 18, entrada: 2.68, pedras: 15 }, golpes: 'lobo',
      especial: { nome: 'Bote na garganta', aviso: .68, primeiro: 6, intervalo: 9, tempo: 2.5, apertos: 4, dano: 120, tonto: 1.1, sobre: -.20 },
      xp: 350, xpRepetido: .4, recompensas: { ouro: 60, carne: 4, 'couro-alfa': 1, presa: 1 } },
    { id: 'urso', nome: 'Urso-Cinzento Dominante', titulo: 'Dono do Barranco', base: 'urso', escala: 1.24, pele: 'cinzento', vida: 1650, dano: 35, atordoa: 1.2, // atordoa: segundos tonto depois de uma defesa perfeita
      area: { nome: 'Barranco do Urso', x: -86, z: 197, raio: 21, entrada: 2.58, estilo: 'urso' }, golpes: 'urso',
      // dur: segundos do golpe inteiro (o aviso é a primeira metade); empurra: metros. avanca: passo dado na hora de bater
      patada: { dano: 35, dur: .92, empurra: 1.5, alcance: 1.12, avanca: 1.2 },
      mordida: { dano: 55, dur: 1.3, empurra: .7, alcance: 1.0, avanca: 2.1 },
      // aviso: segundos até as patas baterem no chão; danoBorda: o que ainda dói na beira do raio; queda: segundos no chão; folga: segundos sem levar
      // golpe depois de levantar; pulo: altura (m) que o pulo precisa ter na hora do impacto; guarda: fração do dano que a guarda segura
      especial: { nome: 'Esmagamento', aviso: 1.45, primeiro: 5, intervalo: 8, dano: 72, danoBorda: 24, raio: 6.4, queda: 2.2, folga: .9, pulo: .82, guarda: .4, aberto: 1.55 },
      furia: { vida: .5, ritmo: 1.22, intervalo: 6.5 }, // com menos desta fração da vida ele apressa os mesmos golpes
      xp: 800, xpRepetido: .4, recompensas: { ouro: 140, carne: 6, 'couro-dominante': 1, garra: 1, maca: 1 } },
    // passo: m/s perto e longe. derruba: chance do Arranhão; raios: círculo de cada um dos três impactos; tonto: segundos desorientado depois de bater em pedra
    { id: 'corujurso', nome: 'Corujurso-Boreal', titulo: 'Senhor do Salão Boreal', base: 'corujurso', escala: 1.45, pele: 'coruja', vida: 3400, dano: 36, atordoa: 1.3, silencio: 'O Salão Boreal está em silêncio',
      area: { nome: 'Salão Boreal', x: 198, z: 444, raio: 27, entrada: -Math.PI / 2, estilo: 'boreal' }, golpes: 'corujurso', passo: [4.4, 9.4],
      arranhao: { dano: 25, dur: .82, empurra: 1.1, alcance: 1.02, avanca: 1.5, derruba: .25 },
      bicada: { dano: 42, dur: 1.18, empurra: .7, alcance: .92, avanca: 2.0 },
      impacto: { dano: 40, danoBorda: 14, dur: 2.5, avanca: 2.9, raio: 4.4, raios: [3.6, 3.6, 4.9], queda: 2, folga: .9, pulo: .7, guarda: .4, intervalo: 11, aberto: 1.6 },
      investida: { dano: 32, aviso: .62, veloz: 15, corrida: 9.5, alcance: .72, /* corrida: metros que ele avança; alcance: tamanho da cabeçada, só acerta encostando */ empurra: 2.4, tonto: 2.4, intervalo: 9 },
      escalada: { veloz: 7.5, espia: .55, intervalo: 13 }, // veloz: m/s subindo; espia: segundos parado no alto
      // dano: cada um dos dois arranhões com o jogador no chão; risca e fim: segundos de cada gesto; a bicada do fim mata. tempo: só o anel do botão
      especial: { nome: 'Estraçalhamento', aviso: 1.35, primeiro: 8, intervalo: 13, alcance: 13, veloz: 19, pega: 1.75, sobre: .55, dano: 20, risca: .72, fim: .95, tempo: 2, apertos: 4, longe: 1.35, aberto: 1.7, solto: 1.1 },
      furia: { vida: .5, ritmo: 1.18, intervalo: 9 }, xp: 1300, xpRepetido: .4, recompensas: { ouro: 240, carne: 7, 'couro-corujurso': 1 } },
    // cav: caverna onde ele vive (cavernas.js). A área fica nas coordenadas de dentro (3000 + x, 3000 + z); entrada aponta para o túnel
    { id: 'troll', nome: 'Troll-Grutal', titulo: 'Fome das Profundezas', base: 'troll', escala: 1, vida: 4000, dano: 30, atordoa: 1.5, cav: 'covil-grutal', silencio: 'A caverna está em silêncio',
      resist: { Corte: 'Resistente', Esmagamento: 'Resistente', Chamas: 'Fraco', Luz: 'Fraco' },
      area: { nome: 'Salão do Grutal', x: 3006, z: 2925, raio: 15.5, entrada: Math.PI / 2, estilo: 'caverna' }, golpes: 'troll', passo: [1.9, 2.9], perto: 2.75, // passo: m/s perto e longe
      // dur: segundos do golpe inteiro; empurra: metros; avanca: passo dado ao bater, se o alvo estiver a mais de 'para' metros
      soco: { dano: 28, dur: .98, empurra: 3.6, alcance: 1.15, avanca: 1.0, para: 2.1 },
      mordida: { dano: 58, dur: 1.55, empurra: .8, alcance: 1.05, avanca: 1.3, para: 2.0 },
      agarrao: { porSegundo: 30, dur: 1.5, alcance: 2.55, avanca: 1.5, para: 1.5, apertos: 5, tempo: 3, intervalo: 11 }, // só termina com os 5 toques; tempo: só o ritmo do anel do botão
      rocha: { dano: 38, dur: 2.6, derruba: 2.2, veloz: 17, queda: 9, raio: .85, mira: .8, guarda: .4, intervalo: 6.5 }, // veloz: m/s; mira: quanto antecipa o rumo do jogador
      especial: { nome: 'Pisão', aviso: 1.35, primeiro: 7, intervalo: 11, dano: 44, danoBorda: 14, raio: 5.6, queda: 2, folga: .9, pulo: .8, guarda: .4, aberto: 1.4 },
      medo: { raio: 5.5, solta: 7.5, furia: 2.6 }, // metros em que a tocha o faz recuar, em que ele se acalma, e o raio depois de irritado
      furia: { vida: .35, ritmo: 1.22, intervalo: 8 }, xp: 1500, xpRepetido: .4, recompensas: { ouro: 300, carne: 8, 'couro-troll': 1, couro: 1 } },
    // escala: 2,8 m do chão ao ombro. O lugar da arena, as rochas e os troncos estão em cervotroz.js e regioes/queimada.js (QU_ARENA). derruba: chance da Chifrada; queda: segundos no chão
    { id: 'cervotroz', nome: 'Cervotroz', titulo: 'Fúria das Cinzas', base: 'cervotroz', escala: 1.942, pele: 'troz', vida: 2600, dano: 26, atordoa: 1.4, silencio: 'A Clareira das Cinzas está em silêncio',
      area: { nome: 'Clareira das Cinzas', x: 540, z: -327, raio: 34, entrada: 1.82, estilo: 'cinzas' }, golpes: 'cervotroz', passo: [2.6, 7.6],
      chifrada: { dano: 26, dur: 1.12, empurra: 1.6, alcance: .66, avanca: 1.3, derruba: .20, queda: 1.7 },
      impacto: { dano: 50, aviso: 1.15, veloz: 17, corrida: 30, alcance: .58, /* só acerta encostando nos chifres */ empurra: 5.5, queda: 2.1, tonto: 3.2, intervalo: 8, aberto: 1.1 },
      coice: { dano: 34, dur: .98, empurra: 5, alcance: .70, intervalo: 2.2 },
      // dano: ao ser enganchado; queda: ao bater no chão; chao: segundos caído; sobe e longe: impulso para cima e para a frente (m/s)
      especial: { nome: 'Arremesso', dur: 1.75, primeiro: 6, intervalo: 13, tempo: 1, avanca: 1.2, raio: 1.55, dano: 20, queda: 32, chao: 2, sobe: 10.5, longe: 2.2, aberto: 1.5 },
      furia: { vida: .5, ritmo: 1.18, intervalo: 9 }, xp: 1100, xpRepetido: .4, recompensas: { ouro: 190, carne: 8, 'couro-cervotroz': 1 } },
    // pousa no alto da torre ao lado da arena e desce quando alguém entra. Lugar da arena e da torre: VA_AGUIA, em regioes/vastas.js
    { id: 'aguia', nome: 'Águia-Imperador', titulo: 'Coroa dos Ventos', base: 'aguia', escala: 1, voa: true, vida: 1100, dano: 22, atordoa: 1.4, silencio: 'O alto da torre ficou vazio',
      area: { nome: 'Arena dos Ventos', x: -1926, z: -292, raio: 42, entrada: 1.05, estilo: 'ventos' }, golpes: 'aguia', passo: [2.5, 5.4],
      bicada: { dano: 22, dur: .98, empurra: .7, alcance: .92, avanca: 1.2 },
      // prende: chance de agarrar quem é acertado; tempo: segundos para os toques; sobe: altura de onde solta; queda: dano ao cair; chao: segundos caído
      garras: { dano: 34, aviso: .72, veloz: 15, corrida: 15, alto: .5, alcance: 1.05, empurra: 2.4, prende: .40, apertos: 3, tempo: 2.4, sobe: 11, queda: 34, chao: 2, intervalo: 6.5 },
      asas: { dano: 5, dur: 1.95, raio: 9, empurra: 2.9, poeira: .25, cega: 3.2, intervalo: 8.5 }, // empurra: metros por rajada, de perto
      voo: { alto: 10.5, veloz: 13.5, raio: 15, primeiro: 10, intervalo: 14 },
      rasante: { dano: 34, veloz: 21, alcance: 1.45, queda: 1.8 },
      rocha: { dano: 46, raio: 1.15, derruba: 1.9, chance: .50, queda: 17, guarda: .4, mira: .85 }, // Coleta. chance: de derrubar
      especial: { nome: 'Aterrissagem', aviso: 1.1, primeiro: 99, intervalo: 99, dano: 48, danoBorda: 14, raio: 5.4, cheio: 1.8, queda: 2, folga: .9, pulo: .8, guarda: .4, aberto: 1.9 }, // cheio: até aqui derruba
      furia: { vida: .5, ritmo: 1.16, intervalo: 9 }, xp: 1000, xpRepetido: .4, recompensas: { ouro: 180, carne: 5, pena: 8, 'arco-imperador': 1 } },
    // escala: 4 m do chão à cernelha. Lugar: VA_TAURO, em regioes/vastas.js; pilares e roteiro em taurino.js. encosto é o Impacto: alcance em metros a partir do flanco; derruba: chance
    { id: 'taurino', nome: 'Taurino', titulo: 'Colosso das Terras Vastas', base: 'taurino', escala: 2.4, deitado: .28, /* metros a mais de altura quando tomba, para não afundar */ pele: 'taurino', vida: 4700, dano: 32, atordoa: 1.6, silencio: 'O Anel dos Colossos está em silêncio', resist: { Esmagamento: 'Resistente' },
      area: { nome: 'Anel dos Colossos', x: -1690, z: 786, raio: 48, entrada: -1.10, estilo: 'colossos' }, golpes: 'taurino', passo: [2.3, 7.2],
      chifrada: { dano: 32, dur: 1.28, empurra: 2.4, alcance: .64, avanca: 1.5 },
      investida: { dano: 64, aviso: 1.35, veloz: 16, corrida: 40, alcance: .60, /* só acerta encostando */ empurra: 7.5, queda: 2.3, tonto: 3.6, intervalo: 9, aberto: 1.3 },
      coice: { dano: 44, dur: 1.15, empurra: 6, alcance: 1.7, intervalo: 2.6 },
      encosto: { dano: 36, dur: 1.20, empurra: 4.5, alcance: 2.0, avanca: 1.5, derruba: .50, queda: 1.8, intervalo: 3.2 },
      furia: { vida: .5, ritmo: 1.15 }, xp: 1700, xpRepetido: .4, recompensas: { ouro: 320, carne: 12, 'couro-taurino': 1 } }
  ],
  rebanhos: [
    ['boi', -9, -13, 5], ['cervo', 25, -20, 5], ['cervo', 60, 20, 4], ['cervo', -80, 30, 4], ['cervo', 50, -140, 4],
    ['boi', -75, 118, 3], ['boi', 95, 95, 3], ['cervo', -130, -140, 4],
    ['lobo', 62, -78, 3], ['lobo', -82, -40, 3], ['lobo', 70, 125, 3], ['lobo', -140, 70, 4], ['lobo', 140, -30, 4], ['lobo', -100, -135, 3]
  ],
  // Bandos de aves: [tipo, x, z, quantidade]. Corvo: 2 a 8, perto de ruínas, frutas e campos. Ganso: 2 a 12, a até uns 40 m da água.
  // As regiões declaram os seus no próprio arquivo: bandos: [['ganso', x, z, n], ...]
  bandos: [
    ['corvo', 9, -38, 5], ['corvo', -106, -76, 7], ['corvo', 97, -108, 6], ['corvo', -92, 104, 4], ['corvo', 104, 74, 2], ['corvo', 45, 10, 3],
    ['ganso', -40, 14, 4], ['ganso', -30, -112, 6], ['ganso', -34, 104, 11], ['ganso', -42, 148, 2]
  ],
  ajuda: [
    ['Exploração','WASD para andar, Shift para correr e Espaço para pular. Mexa o mouse para olhar; Esc solta o cursor. No celular, arraste a cena para olhar, use o manche e toque em correr para alternar.'],
    ['Tela no celular','Para jogar na horizontal com a tela maior, trave a rotação do celular em pé e escolha Jogar na horizontal no início, ou Tela na pausa. O jogo vira de lado e ocupa a tela toda.'],
    ['Câmera e som','Use V ou o botão de olho para alternar entre primeira e terceira pessoa. Para ajustar o volume, abra a pausa. A tecla N liga e desliga o som.'],
    ['Combate','Clique ou pressione F para golpear ou disparar. No celular, use o botão de ataque. Mire a cabeça para causar 60% a mais de dano. O arco tem flechas ilimitadas.'],
    ['Lança, Besta e Cajado','A Lança alcança mais longe que as outras armas de mão, mas demora mais entre um golpe e outro; está no baú do Pátio do Carvalho. A Besta bate mais forte e o virote voa mais rápido que a flecha, mas demora para armar; está no alto da Torre do Vigia, ao lado do cânion. O Cajado da Gruta ilumina em volta, dispara luz e, no botão de defender, solta o Pulso Iluminado, que cega quem estiver perto por até 3,4 segundos (volta em 20 segundos). Ele fica no baú da Caverna do Grutal, que só abre depois de vencer o Troll-Grutal.'],
    ['Coleta e couros','Pedras e galhos soltos aparecem pelo chão: chegue perto e use E, ou toque no aviso. O machado também tira madeira das árvores. Ao recolher a carne de um animal de pelo você leva o couro dele; cada espécie vale um número de moedas, para quando houver quem compre.'],
    ['Estaca de Renascimento','No inventário, fabrique com 4 madeiras e 3 pedras. Finque no lugar que quiser (com o botão de ataque, ou pelo inventário) e, se cair, você acorda ali. Para mudar de lugar, chegue perto, recolha e finque de novo, quantas vezes quiser.'],
    ['Bloqueio','Segure o botão direito do mouse, ou R, para manter a guarda. No celular, segure o escudo; arrastando o dedo você também olha em volta. A guarda cobre só a frente: vire a mira para o inimigo. Cada golpe aparado gasta estamina e, sem ela, a guarda quebra. Espada, maça e machado seguram mais; tocha, menos; arco e mãos, bem pouco.'],
    ['Defesa perfeita','Erga a guarda no instante do golpe. Você não perde vida e o inimigo fica atordoado, aberto para o contra-ataque.'],
    ['Agachar','Pressione C, ou toque no botão de agachar, para andar abaixado; repita para levantar. Você fica mais lento e silencioso: cervos e lobos só o percebem na metade da distância. Correr, pular ou esquivar faz você se levantar.'],
    ['Viagem rápida','Abra o mapa com M, ou pelo botão, e toque num lugar que você já descobriu. Depois toque em Viajar. Não dá para viajar durante a luta contra um chefão, caído, nem com um animal atacando você. Se o cavalo estiver com você, ele vai junto.'],
    ['Vida dos animais','Cada bicho tem fome, sede, sono e temperamento. Eles veem melhor de frente, ouvem quem corre e sentem o cheiro levado pelo vento: chegue devagar, por trás e abaixado. Quem já foi ferido fica mais arisco por alguns minutos. A alcateia observa antes de atacar e pode desistir se você parecer forte; com a tocha na mão, desiste mais fácil.'],
    ['Conversas','Chegue perto de alguém e use E, ou toque no aviso. Toque em Continuar para avançar a fala, escolha uma resposta e, depois, pergunte o que quiser. Até mais encerra a conversa. No teclado: E avança, 1 a 3 escolhem e Esc encerra.'],
    ['Esquiva','Pressione Q, ou toque no botão de esquiva, para rolar na direção em que anda. Parado, você dá um passo para trás. Por um instante nada o atinge. Custa estamina.'],
    ['Lobos','Escute os rosnados e vigie os flancos. Se um lobo se afastar depois da mordida, procure os outros antes de persegui-lo.'],
    ['Alces','De longe, o alce não liga para você. Se chegar perto demais, ele abaixa a cabeça, põe as orelhas para trás e raspa o chão: recue. Se insistir, ele investe, bate forte e pode derrubar você. Saia de lado na última hora, ou bloqueie. A fêmea com filhote perde a paciência mais cedo.'],
    ['Cavalos','Eles vivem em campos abertos e deixam você chegar perto. Ofereça três frutas, uma de cada vez, e monte. Depois de alguns passos ele é seu. Você pode ter até três. Correr faz galopar; pular salta. Se ferir um cavalo solto, ele foge ou revida com um coice, conforme o gênio dele.'],
    ['Seu cavalo','O botão da ferradura (ou H, para assobiar) chama o cavalo e dá as ordens: Seguir, Ficar e Mandar embora (G alterna Seguir e Ficar; J manda embora). Montado, dá para atacar, mas não para bloquear nem esquivar. Ele não entra em cavernas, casas nem nas arenas dos chefões. M mostra no mapa onde cada um está.'],
    ['Ursos-cinzentos','Vivem sozinhos, espalhados por quase todas as regiões, em várias cores. Comem fruta e caçam cervos, bois e raposas. Se você chegar perto, o urso fica em pé e ruge: afaste-se devagar e ele o deixa em paz. Perto da comida ele se irrita de mais longe.'],
    ['Raposas','A raposa-vermelha é arisca e foge de longe. Agachado você chega mais perto. Ela espreita gansos, perus e corvos, e também coelhos; os lobos correm atrás dela.'],
    ['Linces','O lince vive sozinho na mata fechada e some antes de você chegar perto. Se você correr atrás dele, ou o encurralar, ele se vira e ataca com arranhões. Deixe-o ir e ele o deixa em paz.'],
    ['Pardais e esquilos','Os pardais vivem em bandos de 2 a 14 perto de ruínas e campos, e cada um deixa uma pena. O esquilo-cinza anda sozinho ou em dupla: cisca no chão e, assustado, sobe na árvore mais próxima e se esconde do outro lado do tronco. Raposas e linces caçam os dois.'],
    ['Bisões','Vivem nas Terras Vastas, em manadas com um só macho. Se você chegar perto demais, as fêmeas correm para trás dele, e ele abaixa a cabeça, cava o chão e investe. A cabeçada derruba: saia de lado na última hora, ou bloqueie.'],
    ['Pumas','O puma ataca assim que o vê e procura as suas costas. Não o perca de vista: por trás ele salta e se agarra em você. Aperte Sair (ou E, ou o clique) três vezes em 3,2 segundos, ou ele morde o pescoço. De frente ele arranha, e dá para bloquear.'],
    ['Coiotes, lebres e antilocapras','O coiote foge, mas não o persiga: o grupo se vira contra você. Com fome, ele ataca. Come lebres, pardais e bichos mortos. A lebre e a antilocapra fogem de longe e quase nada as alcança: use o arco, chegue agachado ou vá a cavalo.'],
    ['Coelhos e trutas','Os coelhos pastam em bandos e fogem em zigue-zague; chegue agachado. As trutas nadam em cardume em rios e lagos: use o arco da margem, ou nade até elas. A truta ferida boia, e dá para recolher a carne.'],
    ['Chefões','Cada chefão vive numa área própria, marcada no mapa, e não sai dela. A luta começa quando você entra; se fugir, ele recupera a vida. Depois de vencê-lo, entre na arena e toque em Lutar Novamente (ou E) para enfrentá-lo outra vez. Ataque quando ele terminar o golpe e ficar ofegante.'],
    ['Lobo Alfa','As mordidas podem ser bloqueadas; o Bote na garganta, dos olhos acesos, só pode ser evitado saindo da frente ou esquivando na hora do salto. Se ele o derrubar, aperte Sair (ou E, ou o clique) quatro vezes antes que o tempo acabe.'],
    ['Troll-Grutal','Vive no fundo da Caverna do Grutal, nos Campos do Abismo. A pele resiste a corte e a esmagamento, mas queima fácil. Com a tocha na mão, e perto dele, ele cobre o rosto e recua; também evita o clarão que cai do teto. No Agarrão, aperte Sair (ou E, ou o clique) cinco vezes. A Rocha e o Pisão derrubam: esquive, saia da frente ou, no Pisão, pule na hora. Irritado, quase não liga para o fogo.'],
    ['Urso-Cinzento Dominante','A Patada é rápida e empurra; a Mordida demora mais e dói mais. As duas podem ser bloqueadas, mas gastam muita estamina. Quando ele ficar em pé, saia do círculo no chão: o Esmagamento derruba por 2,2 segundos e nenhuma guarda segura. Também vale esquivar, ou pular, bem na hora em que as patas batem.'],
    ['Corujurso-Boreal','Vive no Salão Boreal, as grandes ruínas a leste da Cidadela dos Antigos. O Arranhão às vezes derruba; a Bicada dói mais. No Impacto Bruto ele crava as garras no chão três vezes: saia dos círculos, esquive ou pule na hora. Atraia a Investida contra uma coluna ou um muro e ele fica desorientado. Quando ele ficar em pé e gritar, saia da linha: se o Estraçalhamento pegar, aperte Sair (ou E, ou o clique) quatro vezes antes da bicada. Ele também escala os blocos do salão e salta de lá.'],
    ['Águia-Imperador','Fica pousada no alto da torre de vigia, a noroeste das Terras Vastas, e desce quando alguém entra na arena. A Bicada dá para bloquear. Quando ela agachar, saia da linha: a Investida de Garras às vezes agarra, e aí são três toques para se soltar antes que ela suba e solte você lá de cima. O Bater de Asas empurra e pode encher os olhos de poeira; a guarda ajuda. No ar ela usa o Rasante (saia da linha), a Coleta (saia do círculo onde a rocha vai cair) e termina com a Aterrissagem: só quem fica no meio do círculo é derrubado. Ofegante, depois de pousar, é a hora de atacar. Ela deixa o Arco Imperador, que dispara duas flechas de uma vez.'],
    ['Cervotroz','Vive na Clareira das Cinzas, ao norte da Mata Queimada. A Chifrada é o golpe comum e às vezes derruba; dá para bloquear. Quando ele raspar o chão, saia da linha: o Impacto Veloz atira longe e derruba. Atraia-o contra uma das duas rochas, ou um tronco, e ele fica desorientado. Não fique atrás dele, por causa do Coice. No Arremesso ele baixa a cabeça até o chão: saia do círculo ou esquive, porque a guarda não segura.'],
    ['Taurino','O maior dos chefões vive no Anel dos Colossos, ao sul das Terras Vastas. O couro dele resiste a esmagamento: prefira corte e perfuração. A Chifrada é o golpe comum e dá para bloquear. Quando ele raspar o chão, saia da linha: a Investida atira longe e derruba. Atraia-o contra um dos pilares e ele fica desorientado. Não fique atrás dele, por causa do Coice, nem colado no flanco: no Impacto ele joga o corpo em você e, metade das vezes, derruba.'],
    ['Castores','Vivem em família na beira de rios e lagos e passam o dia entre a terra e a água. Comem frutas e roem o tronco das árvores, sem derrubá-las: procure a madeira clara perto do chão. Se você chegar perto, eles correm para a água, batem a cauda e mergulham. Vá agachado.'],
    ['Itens','Use E ou toque no aviso perto de baús e objetos. Abra o inventário com I, escolha um item e selecione um dos quatro espaços. Use 1 a 4 ou a roda do mouse para trocar de item.'],
    ['Sobrevivência','Coma frutas e carne. Beba no rio a oeste. Segure C ou o botão de mergulho em água funda e solte para subir. Sem comida, água ou ar, você perde vida.'],
    ['Jornada','M abre o mapa. Explore, colete e cace para obter XP. Use P para melhorar atributos. Esc pausa a partida. O progresso fica neste navegador.']
  ]
};
