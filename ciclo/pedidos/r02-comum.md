# r02 · correções, três autores em paralelo

A r01 foi montada em `piloto/v6` e passou na régua. A sua cópia já está sincronizada com ela: leia de novo os arquivos antes de editar, porque os dos outros autores mudaram. Valem as regras, o protocolo e a divisão de arquivos de `ciclo/pedidos/r01-comum.md`, com um ajuste: a rede do especial saiu de `rig.mjs` para `rede.mjs`, que é do Autor A.

Os defeitos abaixo foram aprovados na triagem. Os números de quadro são de `ciclo/provas/r01/luta.mp4`, contados a partir de 1. Veja o quadro antes de mexer e o quadro equivalente depois. Corrija a causa, sem piorar o que já está bom. Se um achado estiver errado, diga por quê em vez de aplicar.

Acertos comuns novos:
- **Nocaute:** com `estado==='nocaute'` e `t>=5`, o cetro sai da mão (Autor A anima a queda dele até deitar na areia ao lado do corpo; Autor B relaxa a mão).
- **Acertos do especial** (Rede de Arrasto): seguem em t 16, 27, 38 e 54, sendo o de 54 o golpe final. `game.fx` do especial traz `ordem` de 1 a 4 (Autor B grava, Autor C lê; ausente = 4).
- **Ponto de contato:** o Autor B grava em `game.fx` o campo `osso` (nome do osso que bate), e os efeitos nascem dele por `osso(id,nome)`.

Devolução em até 20 linhas: por achado, o que mudou e a imagem que prova; o que falhou; o que o condutor integra. Régua inteira na sua cópia antes de devolver: `bash ciclo/regua.sh r02`.
