# r02 · Luta e animação

Copiar jogo/motor.js, jogo/movimentos.json, rig.mjs, maos.mjs, movimentos.mjs, camera.mjs, sim.mjs, demo.json, teste.mjs e os dois módulos novos separacao.mjs e contato.mjs. Rodar a montagem depois da cópia. A demo usa a semente 32992.

O rig resolve a distância do par ao finalizar a segunda pose. Manter a ordem a.anim(j,tick), b.anim(d,tick) com o mesmo conjunto de movimentos, seguida dos adereços e da câmera. Malha e Estrela são marcadores na superfície do alvo. Cetro é a ponta obtida pela pegada. Todos estão disponíveis como osso(f.quem,f.osso) para impacto, contra e guarda. Priorizar esse valor sobre f.ponto antigo na primeira projeção. A ordem da Rede de Arrasto e da Estrela-Guia vai de 1 a 4.

No nocaute, abrir a mão a partir de t=5 coincide com o instante em que A solta o cetro. A vitória começa com acabar=46. A faixa de C precisa sair antes. O clipe de som deve ser renderizado de novo a partir do registro da demo integrada.

Os quadros da semente 24966 continuam reproduzíveis com SEMENTE=24966 node provas.mjs luta provas/repeticao. Conferir especialmente os quadros 351 a 366, 688 a 694 e 735 a 792 nessa sequência. A demo 32992 mostra o agarrão completo entre 564 e 625, choque no canto em 948 e último especial de 1200 a 1250.
