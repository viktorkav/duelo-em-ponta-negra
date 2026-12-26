# Autor D · piloto dos três movimentos que voltaram

Trabalhe só em `v6-d`, uma cópia completa do jogo. Tudo fora dela é leitura. É um piloto: o Victor vai ver o antes e o depois e decidir se entra no jogo. O que decide é o movimento visto na câmera do jogo, não o código.

## O problema
Agarrão, queda e levantar do pescador já foram corrigidos duas vezes por ajuste em cima do que existia, e três críticos (visual, Astra e Neon) continuam reprovando. Não ajuste de novo: refaça cada um por outro método.

Veja antes de mexer: `../v6/ciclo/provas/r05-parcial/tres-hoje.mp4` (como está), `../v6/ciclo/provas/r04/tres-defeitos.jpg`, itens 8, 9 e 10 de `../v6/ciclo/pedidos/r05-triagem.md`, as críticas `r04-*.md` em `../v6/ciclo/criticas/`, `../v6/ciclo/CONTRATO.md` e `../v6/ciclo/pedidos/elenco-de-clipes.md`.

## 1 · Agarrão (luta q556 a 608)
Hoje cada corpo toca o próprio clipe e a vítima é levada como uma peça rígida.
- Anime os dois juntos, num espaço comum, com os mesmos marcos: aproximação, pega, carga, alto, giro, soltura.
- Duas pegas fixas do pescador no corpo de Melchior, uma no cinto e outra na axila, com a palma encostada na roupa do quadro da pega ao da soltura. Mão no ar ou atravessando o corpo reprova.
- Quem ergue: desce a bacia sob a carga, sobe pelas pernas, coluna inclina contra o peso, passo de apoio no giro. O esforço aparece no tempo.
- Quem é erguido: bacia é o ponto levado; tórax, cabeça, braços e pernas chegam depois, cada um com seu atraso. Reage à pega antes de sair do chão. Rotação pela pelve.
- Soltura gradual: uma mão, depois a outra. Os dois rostos legíveis na pose do alto.

## 2 · Queda de quem é lançado (Melchior q600 a 646; pescador na varrida q690 a 728 e no astro q778 a 826)
Hoje o corpo gira inteiro em bloco (`voo` em `rig.mjs`, uma rotação só).
- Uma captura por direção de golpe: por cima ou no peito, por baixo nas pernas, e solto do agarrão. Varrida tira as pernas primeiro e o tronco cai depois.
- Bacia e tórax em curvas independentes; cabeça e braços atrasados. No ar, a pose muda do começo ao fim.
- O corpo chega à areia por partes, em quadros diferentes: ombro ou quadril, depois o outro, depois calcanhar e mãos. Assenta com um pequeno retorno, sem quicar inteiro.
- O braço direito de Melchior, hoje travado, cai com peso. No canto do palco o corpo bate e escorre, sem atravessar.

## 3 · Levantar do pescador (q714 a 752)
Hoje passa de deitado a sentado em 3 quadros.
- São 15 quadros de caído e 14 de levantar. Comece a se mexer dentro dos 15: cabeça e ombro rolam para um lado, cotovelo, palma na areia. Depois joelho, pé e impulso das pernas. Peso sobre o apoio em cada etapa, sem salto de pose, até a guarda.
- Estou gerando uma referência em vídeo com o próprio pescador; mando por mensagem, com a leitura. Faça agarrão e queda primeiro.

## Limites
- Agarrão e queda: capturas da Mixamo, com cinemática e camadas por cima. Capturas em `fbx` e `fbx` (conversão por `converter.py`). Se faltar um clipe que mudaria o resultado, diga o nome exato e por quê; não baixe nada.
- O motor não muda: tempos, contatos, distâncias, dano. `teste.mjs` passa e a demo segue idêntica.
- Peles, rede, cenário, efeitos e interface são de outros autores: não mexa em `arena.mjs`, `praia.mjs`, `orla.mjs`, `aderecos.mjs`, `rede.mjs`, `modelos/` nem em `jogo/` fora de `motor.js` (sem alterar regra) e `movimentos.json`. Outro autor mexe agora em `rig.mjs`, `movimentos.mjs`, `separacao.mjs`, `contato.mjs` e `apoios.mjs` noutra cópia: ponha o que for novo em módulos próprios, com chamadas curtas nesses arquivos.
- Nenhuma geração paga, nada publicado. Janela nunca à frente do Victor: navegador só sem tela, como as ferramentas da pasta já fazem.

## Pronto quando
Assistindo ao vídeo a 100% e a 25%, os defeitos acima não aparecem e o resultado é claramente melhor que o de hoje. Se um deles não ficar, diga: ele permanece como está.

## Entrega, em `provas/piloto/`
`agarrao.mp4`, `queda.mp4` e `levantar.mp4`: hoje e novo lado a lado, sincronizados, na câmera do jogo, a 100% e depois a 25%, com rótulos "Hoje" e "Novo". Uma folha de quadros por movimento. Medidas: distância das duas pegas por quadro, quadro em que cada parte toca a areia, maior salto de pose no levantar. `integracao.md` com arquivos e linhas. A régua (`bash ciclo/regua.sh piloto`) passando. Relatório curto com o que não ficou bom.
