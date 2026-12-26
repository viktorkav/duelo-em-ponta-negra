F1 · Sem grave de movimento. Falta corrigir o aro que se solta da tarrafa no recolhimento de dois golpes isolados.

| Lutador | Corpo | Mãos |
|---|---|---|
| Pescador | **8,8/10**. Na rasteira, a bacia desce antes da extensão, a palma recebe o peso e o joelho recolhe sob o tronco na saída (`luta.mp4`, 5,47–6,05 s, q328–363). | **8,4/10**. Os dedos abrem para apoiar e fecham depois que o peso sai da mão (`movimento-maos.mp4`, 3,80–4,05 s, q228–243). A mão conduz melhor a volta ao ombro, mas perde a ligação visual com as chumbadas nos dois casos abaixo. |
| Melchior | **8,6/10**. A volta da estocada agora tem uma bota sustentando o corpo enquanto a outra recolhe (`luta.mp4`, 4,00–4,23 s, q240–254). Ainda há pouco arco no recuo após a Estrela-Guia. | **8,7/10**. Na troca de pega da Estrela-Guia, os dedos da esquerda envolvem a haste, acompanham a descida e abrem quando a direita retoma o controle (`movimento-maos.mp4`, 13,28–13,55 s, q797–813). |

## Médio · M3 · Confiança alta · O aro continua no ar depois que os fios voltam à mão

**Regressão frente à r08.** Em `movimento-pescador.mp4`, na tarrafa (10,62–10,70 s, q637–642), os fios ainda alcançam a borda em q637–638. Em q639 a malha se desfaz. Em q640–641 há um feixe pendurado na mão direita e um aro inteiro, com chumbadas, isolado à frente do punho esquerdo. Em q642 as chumbadas reaparecem junto ao braço direito. Na Rede de Arrasto (17,40–17,47 s, q1044–1048), o aro fica sozinho em q1046–1047 e reaparece no feixe em q1048. Na r08, nos mesmos intervalos, a boca encolhe com os fios. É a continuidade da rede de `DECISOES.md`, linhas 201 e 206, que se perde no fim do recolhimento.

**Teste do leitor.** Quem acompanha a borda escura para saber até onde o S ainda alcança vê a mão já recolhida e uma segunda forma de ataque ainda aberta à frente. Em movimento, ela pisca de volta ao ombro sem percorrer o espaço entre os dois. A separação é visível no plano de corpo inteiro, sem ampliar a mão.

**Correção.** Fazer a última volta dos fios e as chumbadas seguirem os mesmos pontos até a boca caber no feixe. Antecipar o recolhimento da borda para conservar a duração do golpe. Em `aderecos.mjs`, linhas 881–882 e 996–1006, o aro continua a ser calculado quando a malha já está oculta. Em `malha.mjs`, linha 35, a medição para justamente aí. Acompanhar a boca até o repouso e conferir esses dois finais com o alvo fora de alcance.

**Limite da prova.** Percorri `luta.mp4` inteiro (0,00–24,57 s, q0–1474). Não vi essa ruptura nas devoluções (2,02–2,20 s, q121–132 e 15,87–16,05 s, q952–963) nem no nocaute (22,00–22,28 s, q1320–1337). A mão leva o feixe ao ombro nesses três trechos. A câmera mantém o contato legível. Não encontrei outra piora de movimento frente à r08.

## Mecânica frente à r08

A classificação compara F1 e r08 usando a mecânica do Veo como referência. P e M indicam `movimento-pescador.mp4` e `movimento-melchior.mp4`. Quadros contados de zero, na primeira passagem a 60 Hz. Os nomes dos vídeos do Veo seguem `veo-ordem.txt`, com quadros locais a 24 Hz. O levantar do pescador foi julgado pela naturalidade.

| Movimento | Prova F1 e r08 | Veo · trecho observado | Mecânica |
|---|---|---|---|
| P · Tarrafa | 10,03–10,70 s · q602–642 | veo-tarrafa · 1,67–2,13 s · q40–51 | **Pior** na volta. Mantém a carga atrás da bacia e a soltura a duas mãos, mas perde o aro. |
| P · Guarda | 1,50–2,95 s · q90–177 | pguarda · 1,92–2,38 s · q46–57 | **Igual**. Base larga, cabeça estável e punhos que baixam com o peito. |
| P · Avanço | 2,97–4,00 s · q178–240 | pandar · 0,42–0,88 s · q10–21 | **Igual**. O pé passa sob a bacia com os punhos altos. |
| P · Captura e devolução | 14,70–16,02 s · q882–961 | devolucao · 1,71–2,17 s · q41–52 | **Melhor**. Mantém a troca de apoio no giro e agora o cotovelo traz o feixe até o ombro. |
| P · Rede de Arrasto | 16,38–17,47 s · q983–1048 | especial · 1,17–1,63 s · q28–39 | **Pior** só no recolhimento. A segunda mão ainda toma a corda antes da tração pelas pernas. |
| P · Levantar | 25,97–26,18 s · q1558–1571 | plevantar · 1,58–2,04 s · q38–49 | **Igual**. O apoio passa da palma ao joelho e ao pé. |
| M · Guarda | 1,50–2,95 s · q90–177 | rguarda · 0,42–0,88 s · q10–21 | **Igual**. O cetro oscila pouco enquanto o peito sobe. |
| M · Avanço | 2,97–4,00 s · q178–240 | randar · 0,50–0,96 s · q12–23 | **Igual**. Passo mais ereto, com balanço do braço livre. |
| M · Estocada | 10,33–11,17 s · q620–670 | estoca · 1,29–1,75 s · q31–42 | **Melhor**. A ponta guia a passada e o recuo já tem apoio. |
| M · Varrida | 13,37–14,12 s · q802–847 | varrida · 2,00–2,46 s · q48–59 | **Melhor**. A estrela prossegue por fora da bota depois do arco baixo. |
| M · Gancho | 12,62–13,18 s · q757–791 | gancho · 1,67–2,13 s · q40–51 | **Igual** no atacante. Pernas estendem e a ponta continua acima da cabeça. |
| M · Astro | 11,35–12,43 s · q681–746 | astro · 1,79–2,25 s · q43–54 | **Melhor** na recuperação. Conserva o joelho alto no salto e volta do avanço com apoio. |
| M · Chuva de estrelas | 8,88–10,15 s · q533–609 | chuva · 1,58–2,04 s · q38–49 | **Igual**. O peito abre sob o cetro e a mão livre contrabalança. |
| M · Estrela-Guia | 15,17–16,52 s · q910–991 | cometa · 2,50–2,96 s · q60–71 | **Melhor**. A esquerda firma a haste na descida e a base sustenta a saída. |
| M · Levantar | 23,32–23,60 s · q1399–1416 | levantar · 1,75–2,21 s · q42–53 | **Igual**. O pomo recebe carga antes de o joelho sair do chão. |

## Sugestões

- **Melchior, saída da Estrela-Guia** (`luta.mp4`, 8,88–9,07 s, q533–544). A bota de trás já sustenta o peso. A da frente volta quase rente à areia em q536–541. Levantar um pouco a ponta no meio desse passo daria um arco mais claro sem mudar o instante em que a guarda volta.

GRAVES: 0 · MÉDIOS: 1 · MENORES: 0 · SUGESTÕES: 1
