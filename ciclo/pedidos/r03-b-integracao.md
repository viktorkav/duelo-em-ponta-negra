# Integração do Autor B · r03

## Conjunto a copiar

- Motor e demonstração em `jogo/motor.js`, `sim.mjs` e `camera.mjs`. A semente de `demo.json` continua 32992.
- Esqueletos e contato em `jogo/movimentos.json`, `rig.mjs`, `captura.mjs`, `apoios.mjs`, `maos.mjs` e `separacao.mjs`.
- Fontes e conversão em `movimentos.mjs`, `repouso.mjs`, `elenco.json`, `converter.py` e `ciclo/pedidos/elenco-de-clipes.md`.
- Testes e gravação em `contato.mjs`, `teste.mjs`, `movimento.mjs` e `provas/r03-b/folhas.sh`. A versão montada do jogo vem de `node montar.mjs` na pasta integrada.

Os 49 clipes locais estão nos dados de movimento, com repouso próprio para cada GLB. A montagem lê os dados já convertidos. Se o Autor A mudar o repouso, os nomes ou as proporções dos ossos, reconverter com `blender -b -t 4 --python-exit-code 1 -P converter.py`. O conversor chama o gerador da camada de exagero. Para um ajuste apenas nessa camada, `node movimentos.mjs` preserva a captura existente.

## Provas e acertos entre autores

- `bash ciclo/regua.sh r03` roda a régua e grava a luta. `bash provas/r03-b/folhas.sh` recorta os quadros seguidos. `node movimento.mjs` grava os dois lutadores e os closes das mãos. Cada filme exibe 100% a 60 Hz e depois 25%, com um quadro de origem a cada 1/15 s em câmera lenta. O sufixo `-960` identifica as três cópias para o crítico. Os filmes isolam os gestos sem o impacto da interface. O agarrão inclui os dois esqueletos.
- A primeira Estrela-Guia é defendida nos quadros 469, 483, 496 e 510. A segunda acerta em 1084, 1097, 1109 e 1122, deixa o pescador com 13 de vida e usa outra câmera. As quatro emissões visuais e a poeira baixa dependem do Autor C. O texto final ocupa a esquerda. A posição da cabeça do vencedor fica à direita.
- O Autor A deve verificar a capa, a túnica e o cetro com a nova pose de costas e a alça na mão direita durante a tração. O centro da pegada e o eixo continuam disponíveis em `pegada`.
- A régua exige até 45° de desvio do punho. Para o apoio da rasteira, o antebraço desce com a clavícula, o punho dobra cerca de 41° e os dedos se abrem. Parte do apoio recai sobre os dedos. A medição do pé plantado considera os trechos de apoio de guarda, avanço, freio e recuo. A correção de separação do par pode deslocar os pés durante os impactos.
