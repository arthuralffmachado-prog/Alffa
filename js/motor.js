// ALFFA · carrega o Three.js e depois os arquivos do jogo, em ordem.
import * as T3 from '../lib/three.module.min.js';
import * as BGU from '../lib/utils/BufferGeometryUtils.js';
import * as SKU from '../lib/utils/SkeletonUtils.js';
import { GLTFLoader } from '../lib/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../lib/libs/meshopt_decoder.module.js';
window.THREE = { ...T3, BGU, SKU, GLTFLoader, MeshoptDecoder };
// baixados ao mesmo tempo, executados na ordem da lista
const nomes = ['dados', 'ciclo', 'imagem', 'leveza', 'recursos', 'base', 'terreno', 'regioes', 'regioes/norte', 'regioes/leste', 'regioes/sul', 'regioes/oeste', 'regioes/nordeste', 'regioes/boreal', 'regioes/planalto', 'regioes/poente', 'regioes/cidade', 'regioes/vastas', 'regioes/sudoeste', 'regioes/sudeste', 'regioes/brejo', 'regioes/queimada', 'natureza', 'agua', 'construcoes', 'itens', 'herois', 'armas', 'animais', 'som', 'luz', 'chefoes', 'troll', 'aves', 'fauna', 'jogo', 'npc', 'mouse', 'mapa', 'cavernas', 'cavalo', 'ursos', 'bichos', 'castor', 'corujurso', 'cervotroz', 'taurino', 'aguia', 'esquilo', 'campeiros', 'corpo', 'mente', 'externos', 'ui', 'rede', 'online', 'coleta', 'magia', 'viagem'];
for (const n of nomes) { const s = document.createElement('script'); s.async = false; s.src = `js/${n}.js`; s.onerror = () => window.avisoInicio?.(`O arquivo ${n}.js não chegou.`); document.body.append(s); }
