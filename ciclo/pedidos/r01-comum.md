# r01 · obra de base, três autores em paralelo

Leia antes: `ciclo/CONTRATO.md` (meta, conteúdo, invariantes, régua) e abra as imagens de `ciclo/referencias/` (comece por `indice.jpg`, `strive-luta-8.6.jpg`, `strive-luta-38.jpg`, `strive-palco-48.3.jpg`, `strive-rajada-27.5.jpg`) e de `ciclo/provas/partida/` (o jogo hoje: `cheio-parado.jpg`, `galeria-*.jpg`, `rajada-j-direto.jpg`, `maos-1.jpg`). O salto pedido é grande: quem abrir as duas versões lado a lado tem de achar que é outro jogo.

Cada autor trabalha SÓ na própria cópia e SÓ nos próprios arquivos (abaixo). Os outros dois mexem no resto ao mesmo tempo; no fim, o condutor junta os arquivos de cada dono. Arquivo novo é livre dentro da sua área, com nome próprio. Precisou de algo em arquivo alheio: não edite, escreva em `ciclo/pedidos/r01-<letra>-integracao.md` o que o condutor deve fazer.

| Autor | Pasta | Arquivos |
|---|---|---|
| A · Acabamento e palco | `piloto/v6-a` | `arena.mjs`, `praia.mjs`, `orla.mjs`, `aderecos.mjs`, `modelos/`, texturas em `jogo/` |
| B · Luta e animação | `piloto/v6-b` | `jogo/motor.js`, `jogo/movimentos.json`, `rig.mjs`, `maos.mjs`, `camera.mjs`, `movimentos.mjs`, `sim.mjs`, `teste.mjs`, `demo.json` |
| C · Efeitos, interface e som | `piloto/v6-c` | `jogo/palco.js`, `jogo/hud.js`, `jogo/jogo.js`, `jogo/index.html`, `jogo/duelo.css`, sons novos em `jogo/`, `mixar.mjs`, `interface.mjs`, `testar.mjs`, `testar-html.mjs` |

`provas.mjs`, `conferir.mjs`, `montar.mjs` e `ciclo/regua.sh` são do condutor.

## Protocolo comum (os três seguem; quem lê um campo que ainda não existe na própria cópia trata a ausência)
- **Comandos** (`game.comando(k,on)`): `left right jump guard light heavy`, mais `down` (↓) e `especial` (tecla D). O código de teclado e toque é do C; a regra é do B.
- **Golpes** em `golpes`, cada um com `dono`. Pescador: os atuais mais `baixo` (↓A), `rasteira` (↓S), `agarrao` (A colado no adversário com → ou ←), `especial` (nome de tela "Rede de Arrasto"). Melchior: os atuais mais `varrida` (rasteira com o cetro), `ascensao` (antiaéreo) e `cometa` (especial, nome de tela "Estrela-Guia"). Campo opcional `peso`: `'leve'`, `'medio'`, `'forte'`, `'super'`.
- **Lutador** `p`: campos atuais mais `energia` (0 a 100) e `reacao` quando apanha (`'alto' 'baixo' 'forte' 'ar'`). Estados novos: `agachado`, `quique` (batida no canto), `caido`, `levantar`, `agarrado`, `entrada`, `vitoria`.
- **Partida** `game`: `iniciar(true)` começa com a entrada dos dois (`game.entrada` conta para zero, no máximo 100 quadros, relógio parado, qualquer comando pula); `iniciar()` continua direto. `game.lento` maior que zero: câmera lenta do contra-golpe. `game.clarao = {quem,t}`: congelamento de abertura do especial, com `t` subindo de 0 até uns 40.
- **Efeitos** `game.fx`: `{tipo,x,y,forca,dir,n,acao,fatal}`; tipos `impacto guarda areia`, mais `contra`, `super`, `quique`, `queda`. `game.registro` ganha `contra:true` e `super:true` nos acertos correspondentes.
- **Retorno de `renderArena(game)`:** tudo o que já devolve (`anchor rastro image project hand net star`), mais `osso(id,nome)` com a posição do osso em tela (sistema 1280 × 720). As coordenadas de `palco.js` e `hud.js` seguem em 1280 × 720 com escala por cima; o canvas é que passa a 1920 × 1080 ou mais.
- **Ganchos das provas** que ficam: `renderArena.atores`, `renderArena.lupa(ponto,dir,so)`, `renderArena.fundo`, `window.captura`, `window.arenaPronta`, `pintar(g,im,game)` síncrono e determinístico pelo `tick`.

## Como trabalhar
- Provas rápidas, na sua cópia: `node montar.mjs && node provas.mjs luta provas/x` (ou `galeria`, `maos`, `desempenho`). A régua inteira: `bash ciclo/regua.sh r01`. Falha que depende de arquivo alheio é esperada na sua cópia; liste-a no fim.
- Olhe as imagens que gerou, em tamanho cheio, ao lado das referências, e refaça até convencer você. Script que não quebra não é prova de que está bonito.
- Comando longo em paralelo quando as partes não dependem uma da outra. Navegador só sem janela; no fim, nenhum processo seu rodando.
- Sem subagentes, sem gasto, sem publicar, sem tocar em `v5` nem em `~/Movies`.
- Termine a tarefa inteira antes de devolver. Devolução em até 25 linhas: o que mudou, arquivos, os 4 a 6 caminhos de imagem que melhor provam, o que falhou e o que o condutor precisa integrar.
