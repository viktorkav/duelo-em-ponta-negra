# F2 · C · Uma tarrafa só, do lançamento ao ombro

Última rodada do ciclo. Regras: `f1-comum.md`, com as provas em `provas/f2-c/`. Triagem: `f2-triagem.md`. Você é o único autor desta rodada. Todos os arquivos já trazem A, B, C e D da F1.

Os cinco itens da triagem têm o mesmo fundo: a tarrafa são várias peças (malha, aro, corda, feixe do ombro) que aparecem e somem em tempos diferentes, e a forma é filtrada pelo quadro anterior sem olhar os corpos. Resolva por aí, em vez de remendar quadro por quadro. O filtro não pode atrasar o contato.

1. **Grave · A tarrafa que acerta.** No quadro do acerto, a boca já passou da coroa e desce pelos ombros; na pausa do golpe ela continua fechando em volta de Melchior, na pose de quem levou a pancada, e não na de pé. Se o limite de deslocamento por quadro impedir, a queda começa antes do contato. Perto, médio e longe. A referência de forma é a r08 (`v6/ciclo/provas/r08/galeria-pescador-1.jpg`), sem o salto que ela tinha.
2. **Médio · Volta no nocaute.** A rede volta por fora, entre os dois, com o topo abaixo do queixo do pescador e já fechando. O punho fica fechado na corda até o feixe estar formado.
3. **Médio · Do punho às costas.** Com a mão no ombro, o feixe passa por cima dele e assenta atrás; só então os dedos abrem e o braço volta à guarda. O feixe não desce mais ao peito. A causa medida está na triagem. A hora de abrir os dedos nesse gesto (`maos.mjs`, `contorno.mjs`, `anatomia.mjs`) é sua nesta rodada; o caminho do braço do B fica.
4. **Médio · Aro solto.** Fios, aro e chumbadas encolhem juntos e chegam juntos à mão, também quando o golpe não acerta e na Rede de Arrasto.
5. **Menor · Pontilhado.** A malha encolhe até o tamanho do feixe antes da troca.
6. **Sugestão, se couber.** Na varrida (`luta.mp4`, q687–695), a lasca dourada da faísca fica no eixo da haste e parece uma lâmina.

**Complete a medida `malha.mjs`** (já na régua, com as lutas em paralelo), com cenários isolados além das lutas: tarrafa que acerta a 300, 430 e 560 de distância, tarrafa defendida, no vazio e interrompida; Rede de Arrasto com acerto, no vazio e com nocaute. Ela passa a acusar também:
- no acerto, rede que não cobre a cabeça e os ombros de Melchior até o segundo quadro da pausa;
- malha, aro ou feixe que atravessa o tronco, a cabeça ou os braços de qualquer um dos dois;
- aro, corda ou chumbadas visíveis sem a malha, e rede aberta sem mão na corda na volta.
Mostre que ela acusa os casos 1 a 4 na base atual e fica em zero na sua versão. Até um minuto de execução.

**Aceite:** a medida em zero nas lutas 32992, 11, 23, 47, 9, 88, 512 e 777 e nos cenários; todos os quadros seguidos dos itens 1 a 4 abertos e ampliados, inclusive os que a demo não mostra; todas as outras medidas da régua em zero; custo por quadro sem subir; agarrão da demo (q560–604) idêntico.
