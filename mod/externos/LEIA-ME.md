# Modelos 3D de fora

O jogo já sabe importar. Para trocar o corpo de uma espécie:

1. Ponha o arquivo nesta pasta, por exemplo `mod/externos/lobo.glb`.
2. Em `js/dados.js`, em `modelosExternos`, escreva:
   `lobo: { arquivo: 'lobo.glb', altura: .85, giro: 0, passada: { passo: 1.02, trote: 1.60, galope: 2.70 } }`

## O que o arquivo precisa ter

- Formato: glTF binário (`.glb`), com malha, esqueleto, texturas e animações no mesmo arquivo. Compressão Meshopt é aceita; Draco não.
- Malha: uma só, com pele (skin). De 15 a 40 mil triângulos, no máximo 60 ossos e 4 influências por vértice. Pés em y = 0.
- Frente do bicho para -z. Se vier para +z, use `giro: 3.1416`.
- Um osso com `head` no nome (ou diga o nome em `cabeca`).
- Texturas em 2048 x 2048 (webp, jpg ou png):
  - cor (baseColor), com alfa nas mechas de pelo;
  - relevo (normal), no padrão OpenGL;
  - ORM: sombra no vermelho, aspereza no verde, metal no azul (0).
- Animações no lugar, sem deslocamento da raiz, em 30 quadros por segundo. Em ciclo, menos `hit` e `death`.
  - Obrigatórias: `idle`, `walk`.
  - Desejadas: `trot`, `run`, `eat`, `drink`, `lie`, `sleep`, `alert`, `growl`, `attack`, `hit`, `death`.
- `passada`: quantos metros o bicho anda em uma volta de cada animação. É o que impede o pé de escorregar.

Nomes: boi, cervo, lobo, urso, alce, raposa, lince, coelho, castor, esquilo, bisao, lebre, coiote, antilocapra, puma.
O cavalo fica de fora, porque a montaria depende do esqueleto do jogo.
