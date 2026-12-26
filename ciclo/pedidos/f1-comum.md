# F1 · regras comuns

- Sua pasta já é a cópia da v6 atual (fora `ciclo/provas/`, `provas/` e `node_modules/`). Entregue `integracao.md` com a lista de arquivos e um patch contra essa base.
- Triagem inteira: `f1-triagem.md`. Os quatro autores trabalham ao mesmo tempo. Mexa só no que é seu e no mínimo de linhas em arquivo dividido (`anatomia.mjs`, `rig.mjs`, `captura.mjs`, `arena.mjs`, `jogo/palco.js`).
- `separacao.mjs`, `alcance.mjs`, `cetro.mjs`, `contorno.mjs`, `volume.mjs` e `maos.mjs` são do B; `apoios.mjs`, `passada.mjs` e as reações, do D; `rede.mjs`, do C.
- É a fase de fechamento: conserte a causa do que está pedido e não refaça o que passou. Três médios desta lista nasceram de correções da r08.
- Medidas em zero, que não podem voltar a acusar: `articulacoes`, `membros`, `cruzar`, `perna`, `sola`, `tornozelo`, `grossura`, `lente`, `tranco`, `coluna`; punho até 45°. Medida nova: `apoio.mjs` (D zera). Confira também em lutas que você não usou para corrigir (`SEMENTES=`).
- Não mexa na câmera (`camera.mjs`) nem nas medidas. Se uma acusar algo que está certo, mostre os quadros e me diga.
- Agarrão, quedas e levantar do pescador têm leitura, contatos e tempo aprovados pelo Victor. O motor (alcance, dano, colisão, tempo) não muda.
- Contrato, versão 5 intocada, nada pago, nenhuma janela na tela. O Victor usa a máquina: sem lote pesado desnecessário.
- Antes de entregar, abra todos os quadros seguidos do que mudou, ampliados, e grave antes e depois em `provas/f1-<letra>/`. Rode `node teste.mjs`, `node contato.mjs` e as medidas acima.
