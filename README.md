# Duelo em Ponta Negra

> Faz parte da [base de IA do ViktorKav](https://github.com/viktorkav/ia), com prompts, skills e projetos inteiros para usar como ponto de partida.

Jogo de luta em 3D com cara de anime, direto no navegador. Um pescador com a tarrafa enfrenta Melchior, um dos três Reis Magos, na praia de Ponta Negra, em Natal.

**[Jogue no navegador](https://viktorkav.com.br/apoio/duelo-em-ponta-negra/)** · [Baixe para jogar sem internet](https://github.com/viktorkav/duelo-em-ponta-negra/releases/latest)

![O pescador prende na tarrafa as estrelas que Melchior lançou](docs/devolucao.jpg)

O jogo nasceu num [vídeo do canal ViktorKav](https://youtu.be/DkFor9k5nAI). O Kling 4.5 animou a luta, e o golpe de devolver as estrelas com a tarrafa saiu de uma cena dele. A primeira versão ficou pronta em 2h15, com o GPT-6.3 Astra; depois, o jogo passou por mais 10 rodadas de construtor e crítico. Esta é a versão das cenas finais do vídeo.

## Controles

| Tecla | Ação |
|---|---|
| ← → | Andar; duas vezes → para a arrancada |
| ↑ | Pular |
| ↓ | Agachar |
| A | Soco |
| S | Tarrafa |
| Espaço | Defender |
| ← ou → com A, de perto | Agarrar |
| ↑ com A | Voadora |
| ↓ com A | Soco baixo |
| ↓ com S | Rasteira |
| D | Rede de Arrasto, com a energia cheia |
| M | Som |
| Esc | Pausa |
| R | Reinicia a luta |

O combo é A, A, S, S. Quando o cetro de Melchior brilhar, aperte S: a tarrafa pega as estrelas e devolve. No celular, os botões aparecem na tela.

## Como rodar

Com o [Node.js](https://nodejs.org/) instalado:

```sh
git clone https://github.com/viktorkav/duelo-em-ponta-negra.git
cd duelo-em-ponta-negra
npm install
npm run montar
```

Abra o `Duelo-em-Ponta-Negra.html` que aparece na pasta. É um arquivo só, com cerca de 105 MB, e funciona sem internet. Depois de mudar o código, rode `npm run montar` de novo.

Para servir por HTTP, publique a pasta `jogo/` depois da montagem. Sem WebGL, o jogo abre numa versão 2D mais simples.

## O que tem em cada pasta

| Caminho | Conteúdo |
|---|---|
| `jogo/` | A página do jogo: regras (`motor.js`, `combate.js`), efeitos (`palco.js`), interface (`hud.js`, `duelo.css`), imagens, sons, movimentos e abertura |
| `arena.mjs` e os outros `.mjs` da raiz | A luta em 3D, em three.js: praia, luz, corpo, mãos, tarrafa, capa e câmera. A montagem junta tudo em `jogo/arena.js` |
| `modelos/` | O pescador, Melchior e o Morro do Careca em GLB, com a imagem que deu origem a cada um |
| `referencias/` | As três imagens da abertura e a cena de 10 segundos do Kling 4.5 |
| `ciclo/` | O processo com a IA: contrato, decisões, pedidos aos construtores, pareceres dos críticos e a régua |
| `fontes/` | As licenças das fontes |

## O que foi pedido à IA

A abertura de 30 segundos saiu do Kling 4.5 com as três imagens de `referencias/` e uma frase:

> Uma batalha bem animada, estilo battle shounen em que, ao final de 30s, o pescador vence o Rei Mago.

Para o ciclo que levou o jogo a esta versão, comece pelo [contrato](ciclo/CONTRATO.md): meta, prioridades, o que não pode mudar e quando parar. O [brief do crítico visual](ciclo/BRIEF-critico.md) e o [brief do crítico de movimento](ciclo/BRIEF-movimento.md) mostram como as rodadas foram avaliadas. As [decisões](ciclo/DECISOES.md) contam o que foi aceito, o que foi recusado e o porquê. Os textos completos estão em [`ciclo/pedidos/`](ciclo/pedidos) e [`ciclo/criticas/`](ciclo/criticas).

O Claude Opus 5.6 conduziu o ciclo e fez a crítica visual. O GPT-6.3 Astra escreveu a maior parte do código. O Gemini 4 Neon e o Astra assistiram aos vídeos da luta para criticar o movimento. Esses textos citam imagens e vídeos de prova que ficaram fora do repositório, por causa do tamanho.

## A régua

`npm run regua` joga lutas inteiras e reprova pose impossível: cotovelo, joelho, punho, coluna, pé que afunda na areia, tarrafa que escapa da mão. Também mede o tempo de cada quadro. Ela foi feita num Mac e precisa do Chromium do Playwright (`npx playwright-core install chromium`). Em máquina mais lenta, a parte de desempenho pode reprovar sem haver defeito no jogo.

A [revisão das articulações](ciclo/CONFRONTO.md) mostra o que mudou em cada golpe e no quadro 17 da entrada do Pescador. Com o Chromium do Playwright, FFmpeg e FFprobe instalados, rode `bash ciclo/gerar-confronto.sh` para gerar os dois rounds a 25% da velocidade. O vídeo e o índice de quadros ficam em `ciclo/provas/confronto/final/`.

## Movimentos

Os golpes, as reações e as quedas partem de capturas da [Mixamo](https://www.mixamo.com/), da Adobe, ajustadas por código para o corpo dos lutadores. Elas estão em `jogo/movimentos.json`, já convertidas, e **seguem os termos da Adobe, não a licença deste repositório**. Para trocar um movimento, baixe com a sua conta os FBX listados em `elenco.json` e o novo, ponha tudo na pasta `fbx/` e rode `blender -b -P converter.py`. No `elenco.json`, `magia/standing idle` aponta para `fbx/magia/standing idle.fbx`, e `heroi:87`, para o arquivo de `fbx/heroi/` com `__87__` no nome.

## Licença

Uso não comercial.

- **Código:** [PolyForm Noncommercial 1.0.0](LICENSE.md).
- **Modelos, imagens, vídeos e sons:** [CC BY-NC 4.0](LICENSE-ASSETS.md), com crédito.
- **Fora dessas licenças:** os movimentos da Mixamo, as fontes (SIL OFL 1.1) e o three.js (MIT). Os detalhes estão em [LICENSE-ASSETS.md](LICENSE-ASSETS.md).

Você pode estudar, mexer e fazer o seu próprio jogo a partir deste, desde que não seja para uso comercial.
