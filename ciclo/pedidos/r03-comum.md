# r03 · correções, três autores em paralelo

A r02 foi montada em `piloto/v6` e passou na régua. A sua cópia já está sincronizada com ela: leia de novo os arquivos antes de editar. Valem as regras e a divisão de `r01-comum.md` e os acertos de `r02-comum.md`. `separacao.mjs` e `contato.mjs` são do Autor B; `rede.mjs`, do Autor A.

O crítico julgou que o jogo parado já parece anime finalizado, e que o que resta é o movimento. Vários achados voltam porque a primeira correção tratou o número e não o que se vê. Por isso, a prova de cada item é a imagem: extraia os quadros seguidos do trecho na sua cópia, abra em tamanho real, compare com `ciclo/referencias/strive-rajada-*.jpg` e refaça até ler bem. Teste que passa não encerra item.

Números de quadro de `ciclo/provas/r02/luta.mp4`, contados a partir de 1, semente 32992. Se a semente mudar, procure o trecho equivalente. `SEMENTE=32992 node provas.mjs luta provas/repeticao` reproduz a luta.

Acertos comuns:
- **Corpo no chão** (estado caído, nocaute, derrota): Autor B faz a pose do esqueleto e o caminho da mão do cetro; Autor A faz capa, aba da túnica e cetro assentarem na areia a partir dos ossos; Autor C faz a poeira. Nenhum espera o outro: trabalhe com os ossos reais, sem supor a pose atual.
- **Estrela-Guia:** acertos em t 23, 32, 40 e 49, `ordem` 1 a 4 em `game.fx`. Autor B faz um gesto de cetro por acerto, que começa de 4 a 6 quadros antes, e a defesa do pescador que afunda; Autor C desenha uma estrela por acerto nesses tempos.
- **Agarrão:** Autor B faz a pega; Autor A confere que capa e cetro acompanham o corpo erguido.
- **Vitória:** Autor B põe o pescador na metade direita do quadro, em plano mais próximo; Autor C põe o letreiro na metade esquerda e escurece só atrás do texto.
- Os tempos de regra (início, fim, total, vantagem de quadros) ficam como estão, salvo o tempo final do caído citado no pedido B.

Devolução em até 20 linhas: por achado, o que mudou e a imagem que prova; o que falhou; o que o condutor integra. Régua inteira na sua cópia antes de devolver: `bash ciclo/regua.sh r03`.
