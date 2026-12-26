# R01 · Integração de efeitos, interface e som

Copiar de `v6-c` os arquivos `jogo/{palco.js,hud.js,jogo.js,index.html,duelo.css}`, `{interface,testar,testar-html,mixar,provar-c}.mjs` e os doze sons `jogo/{leve,medio,forte,guarda,contra,rede,estrela,areia,especial,nocaute,passos,mar}.wav`. Também dá para gerar esses WAV com `node mixar.mjs sintetizar`. A abertura e os outros quatro WAV permanecem intactos. Rodar a montagem depois de reunir A, B e C.

- A deve fornecer a arena em 1920 × 1080 e `osso(id,nome)` em coordenadas lógicas 1280 × 720. Uso Head, Hips, RightHand, RightToeBase, RightArm e RightUpLeg. O canvas de interface já está escalado em jogo.js.
- B deve fornecer o motor e a demo do protocolo comum. A cópia isolada usa 6438 na ausência de demo.json. Os testes de teclado e toque conferem a chegada de down e especial. A validação de que eles executam os golpes depende do motor de B.
- A prova independente `node provar-c.mjs` captura em `provas/c/estados` e gera `provas/c/sons.json` com as camadas do jogo para a mesma semente. Use `node mixar.mjs ciclo/provas/r01 provas/c/sons.json` depois da régua para obter `partida.mp4` com som. O vídeo da régua continua mudo. O jogo inicia com som desligado.
- A régua de v6-c passou nas suítes e nos tempos. Só falharam WebGL 1280 × 720, demo 11,35 s, falta de contra e especial na demo. Os retratos e os golpes novos em provas/c/estados foram ensaiados com estados simulados. Reconfira o alinhamento da rede e do cetro com as poses finais do B.
