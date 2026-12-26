# R02 · Efeitos, interface e som

Integrar `jogo/palco.js`, `jogo/hud.js`, `jogo/jogo.js`, `jogo/duelo.css`, `interface.mjs`, `mixar.mjs` e `provar-c.mjs`. A abertura, a síntese e os WAV continuam os da r01.

- Na Rede de Arrasto, os três puxões usam `fx.ordem` de 1 a 3. O quarto e a ausência do campo acionam a descarga maior. Para o contra, basta que o impacto traga a ordem. `fx.osso` usa o nome do osso do atacante. Na ausência do nome, o rastro segue a mão, o pé, o centro da tarrafa ou a ponta do cetro conforme a ação.
- Na cópia isolada, o motor r01 ainda omite os dois campos. A régua oficial roda sem nenhuma adaptação. Em separado, `node provar-c.mjs --ensaio` repete a luta em `provas/c/ensaio-r02` com a ordem calculada pelos tempos das batidas somente no HTML temporário. O teste também fornece nomes de ossos em quatro estados isolados e verifica as projeções do contato e do rastro.
- Na montagem com B, depois de `bash ciclo/regua.sh r02`, rodar `node provar-c.mjs && node mixar.mjs ciclo/provas/r02 provas/c/sons.json`. A trilha passa pelo mesmo código da partida interativa e começa no quadro 1 com tempo de vídeo zero. A saída com som é `ciclo/provas/r02/partida.mp4`. Conferir em `provas/c/sincronia.json` as ordens de 1 a 4, os instantes de contato e as camadas de áudio.

Na prova isolada, o aviso de K.O. ficou dos quadros 1001 a 1030. A régua final passou com p95 de 5,6 ms, p99 de 8,2 ms e máximo de 17,1 ms. A mixagem calcula o tempo pela contagem de amostras para evitar salto ao sair do normalizador. Os dois vídeos de 1.160 quadros têm 928.000 amostras decodificadas a 48 kHz.
