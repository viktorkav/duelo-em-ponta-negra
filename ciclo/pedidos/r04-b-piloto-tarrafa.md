# Autor B · piloto do lançamento da tarrafa

Pedido do Victor. **Só este golpe.** O resto da r04 vem depois, noutra mensagem. Trabalhe em `v6-b`, já sincronizada com a r03 fechada. Não mexa na `v6`, na `v5`, em `~/Movies` nem em outra pasta.

## Objetivo
Que ele lance a rede como um pescador daquele corpo: pesado, com intenção, as duas mãos no trabalho. Hoje o golpe é um soco com a rede na mão (clipe `heroi:05`).

## Leia, nesta ordem
1. `../v6/ciclo/veo/tarrafa/LEITURA.md`: o que copiar, o que não copiar e a tabela de tempo.
2. Os vídeos e pacotes na mesma pasta: `P1_1_4.mp4`, `A2_1_1.mp4`, `A2_1_3.mp4`, `pacote-*/` (folha, pose, `angulos.csv`). Abra os quadros; não trabalhe só pelos números.

## Como
- Parta da captura da r03 nos 65 ossos e corrija contra o vídeo. Copie a mecânica (ordem do corpo, transferência de peso, arcos, atraso de cabeça e mãos), nunca quadro a quadro. Se outro clipe da biblioteca der base melhor de pernas ou de tronco, pode combinar.
- O motor não muda: `inicio` 16, `fim` 25, `total` 48. O contato cai no quadro 16.
- Dedos, pés plantados, rede e corda se resolvem no jogo. A direita fecha na boca da rede na carga, as duas mãos abrem na soltura, a direita volta a fechar na corda para o puxão. Os pés não patinam: o da frente alivia e replanta, o de trás faz pivô no antepé e o calcanhar sobe.
- O exagero de anime vem por último, em camada, com a pose de contato segurada.
- Você pode alterar em `rede.mjs` e `aderecos.mjs` **apenas** o ramo da tarrafa (rede sai do ombro, passa atrás do quadril, abre na soltura). O autor A trabalha nos mesmos arquivos agora: liste as linhas que mudou.
- Todo o resto do jogo fica igual à r03: a captura, a devolução e o cancelamento em chute a partir da tarrafa continuam sem salto.
- Se o vídeo contradisser o desenho do pescador ou mudar a natureza do golpe, pare e devolva a dúvida.

## Prepare também o caminho B
O mesmo golpe será extraído do vídeo do ator por `sam-to-bvh`. Deixe o conversor aceitar um `.bvh` como origem: nomes Mixamo sem prefixo, repouso em T, raiz no mundo em centímetros, eixo Y para cima, 24 quadros por segundo, 30 ossos de dedo opcionais. Ossos ausentes ficam no repouso. O resultado vira um clipe com outro nome, escolhido por `TARRAFA=b` na montagem, com o mesmo mapa de tempo. Prove com uma ida e volta: exporte um dos FBX para BVH, converta e meça a diferença angular. Não instale nada e não use o Colab.

## Entrega
- `TARRAFA` ausente ou `a`: o seu golpe, em `Duelo-em-Ponta-Negra.html` da `v6-b`.
- `provas/r04-piloto/tarrafa-a.mp4`: só este golpe, na lupa de `movimento.mjs`, a 100% e a 25%, e uma folha com os quadros 0, 3, 7, 10, 12, 14, 16, 20, 26, 32, 40 e 48.
- `node teste.mjs` e `bash ciclo/regua.sh` passando; diga os números de punho e de giro da palma.
- Relatório curto: o que mudou, arquivos e linhas, o que não ficou bom. Compare com a r03 com honestidade.
