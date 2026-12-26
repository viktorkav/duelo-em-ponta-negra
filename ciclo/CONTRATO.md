# Contrato · Duelo em Ponta Negra, versão 6

Aberto em 26/12/2026 01:33, a pedido do Victor: "Roda o /ciclo-critica no jogo criado pro vídeo do kling 4.5 usando Guilty Gear Strive como referência de qualidade, gráfico, gameplay, nível das animações, detalhes de cenário, etc."

## Meta
Levar o jogo de luta em navegador ao patamar visual e de combate de Guilty Gear Strive (`referencias/`): um quadro parado da luta parece quadro de anime finalizado, cada golpe tem pose forte e impacto que a vítima sente, o palco tem profundidade e vida, e a luta tem decisões.

**Pronto quando:** o crítico põe os quadros cheios e as rajadas ao lado das referências sem achar grave, a régua passa e a triagem deixa zero grave, zero médio válido e nenhum adiado ainda na prova, sem nada esperando o Victor.

## Prioridades (nesta ordem, quando duas brigarem)
1. Animação e impacto, com corpo, mãos e dedos que se movem como os de uma pessoa (base em captura de movimento, exagero de anime por cima): antecipação, pose de contato exagerada e legível em silhueta, reação da vítima, recuperação com peso.
2. Acabamento dos lutadores: luz e sombra de anime, contorno, tecido, cabelo, cetro e tarrafa.
3. Palco: profundidade em camadas, detalhe, vida e luz única com os lutadores.
4. Combate: decisões, encadeamento, contra-golpe, barra de especial, Melchior que ameaça.
5. Efeitos, interface de luta e som a serviço do golpe.

## Conteúdo que a versão 6 precisa ter
- **Resolução:** WebGL e interface em 1920 × 1080 ou mais, com queda automática de resolução interna quando o aparelho não segura 60 quadros por segundo. Shaders compilados antes da luta.
- **Lutadores:** sombra de dois ou três tons com corte duro e cor própria (nunca cinza), luz de recorte coerente com o pôr do sol, contorno de espessura controlada por distância, rosto limpo, sombra real projetada na areia. Capa de Melchior com peso, dobras, forro e borda dourada. Cetro e tarrafa com volume e detalhe de perto.
- **Imagem (pedido do Victor, aplicada nesta ordem):** ruído procedural, mapas de normais, oclusão ambiente, sombras direcionais suaves, malha densa, verniz (clear coat), reflexo planar, névoa volumétrica, brilho do que emite (bloom) e tone mapping ACES, sempre a serviço do desenho de anime.
- **Animação:** temporização de anime (poses seguradas, saltos entre poses, sem flutuar em interpolação lenta), arrasto e esticada no quadro de contato, corpo inteiro no golpe. Reações diferentes para golpe alto, baixo, forte, no ar, queda e levantar. Respiração e tecido vivos na guarda. Entrada dos dois e pose de vitória.
- **Câmera:** de lado e estável durante a luta; segue os dois com folga e só abre quando falta quadro. Gira na entrada, na devolução, nos especiais e no fim; golpe comum, contra-golpe e agarrão não giram.
- **Palco:** a Ponta Negra de verdade em camadas: primeiro plano, areia com relevo, pegadas e objetos de praia (jangada, guarda-sol, coqueiro, barraca), mar com ondas que quebram, orla, Morro do Careca, céu com nuvens que andam. Areia que reage ao pisão, à queda e ao golpe.
- **Combate:** tudo o que já existe, mais golpe baixo (↓ + A), rasteira ou golpe forte agachado (↓ + S), agarrão de perto, contra-golpe com câmera lenta curta (evento `contra:true`), barra de energia que enche ao lutar e um especial do pescador na tecla D com câmera própria (evento `super:true`), quique ou choque no canto do palco, e Melchior com pelo menos dois golpes a mais e um especial próprio.
- **Demo:** `demo.json` traz `{"semente": N}`, uma luta automática de 12 a 35 s que mostra o repertório e termina em nocaute do pescador. Todo golpe em `golpes` traz `dono:'j'` ou `dono:'d'`.

## Invariantes (o autor não muda; o crítico não pede)
- A pasta `v5` e os arquivos em `~/Movies` e `~/Movies/Remotion` são só leitura: o vídeo já gravado usa a versão 5.
- Abertura aprovada (`jogo/abertura.mp4`, hash conferido).
- Os dois personagens, com o desenho deles: pescador grisalho e parrudo, descalço, jardineira amarela e tarrafa; Melchior com coroa, manto roxo, capa azul e cetro de estrela. Morro do Careca ligado à orla pela areia. Hora do pôr do sol.
- O que o vídeo promete: ← → ↑, A soco, S tarrafa, espaço defende; A, A, S, S liga direto, gancho, tarrafa e chute; S quando o cetro brilha captura e devolve as estrelas com a câmera girando; joga-se só com o pescador; uma praia, uma luta.
- HTML único que funciona offline, por teclado e por toque, e que ainda abre sem WebGL (a alternativa 2D antiga serve como está).
- Nada extraído do Strive ou de outro jogo: a referência é de patamar. Nada de sangue.
- Sem gasto: nenhuma geração paga (Higgsfield, Tripo, APIs). Vale código, Blender local, o acervo local e o que já está na pasta.
- Texto em português com acento, item com inicial maiúscula. Tamanho do arquivo fora de questão.

## Régua
`bash ciclo/regua.sh rNN` (cerca de 1 min): falha com mudança na abertura, regra de combate quebrada, erro de página, tela abaixo de 1920 × 1080, demo fora de 12 a 35 s ou sem captura, devolução, defesa, sequência de quatro, contra-golpe, especial e nocaute; quadro acima de 8 ms no p95, 16,7 ms no p99 ou 50 ms no pior caso; punho a mais de 45° do antebraço ou palma girando 90° num quadro; qualquer junta do corpo, da clavícula ao tornozelo, coluna inclusive, fora do que as pessoas das capturas alcançam, com 12° de folga, ou 22° no rumo do osso (`articulacoes.mjs`); braço ou perna em pose que ninguém faz, medida no membro inteiro, na demo e em lutas fora dela (`membros.mjs`); parte do corpo ou cetro que atravessa o próprio corpo, na demo e em lutas fora dela (`cruzar.mjs`); pé apoiado torcido (`perna.mjs`); canela deitada sobre o pé (`tornozelo.mjs`); pulso ou tornozelo espremido (`grossura.mjs`); coluna dobrada mais de 45° para trás, somando todas as vértebras (`coluna.mjs`); corpo que muda de lugar sem impulso, mais de 10 cm por quadro além do motor (`tranco.mjs`); pés que trocam de lugar num quadro ou corpo suspenso com o motor no chão (`apoio.mjs`); rede, aro ou corda que salta de um quadro para o outro, corda que solta da mão, some ou passa para trás do corpo, e rede que voa antes da mão (`malha.mjs`); mão de qualquer um dos dois torcida contra a dobra do cotovelo, a do cetro inclusive, também na vitória dos dois lados (`palma.mjs`); câmera que gira ou pulsa na luta comum (`lente.mjs`); sola abaixo da areia ou vítima que não reage (`sola.mjs`); menu, pausa, manual, toque ou alternativa sem WebGL quebrados. Limiar não se afrouxa; teste antigo só muda quando a regra que ele cobre mudou por este contrato.

## Regra do corpo
Pedido do Victor: nenhuma pose impossível, em definitivo. O jogo só desenha pose que uma pessoa faz: a trava de `anatomia.mjs` julga o membro inteiro, é a última a mexer nos ossos e vale em qualquer jogada. Alvo que só se alcança com o membro quebrado não se alcança: a mão larga o apoio. Também não atravessa: mão, braço, perna, pé e cetro contornam o corpo do próprio lutador, no caminho e na pose.

## Escala de severidade
- **Grave:** quem vê o vídeo nota em segundos e pensa em protótipo: golpe sem pose ou sem reação, membro que atravessa o corpo ou se deforma, lutador que não pertence ao cenário, palco vazio, efeito que parece de outro jogo, comando que não responde. Pior que `provas/partida/` numa prioridade também é grave.
- **Médio:** nota quem conhece jogo de luta e olha com atenção; no fechamento, só a lista M1 a M8 do brief.
- **Menor:** só aparece pausando ou lado a lado.

## Convergência
- Fase aberta: até 10 rodadas. A primeira triagem sem grave é a última aberta: sem médio válido nem adiado na prova, fecha direto; com eles, ou batendo o teto, a rodada seguinte é a F1.
- Fechamento: F1 e F2, com a lista fechada de médios, no máximo três por rodada, e `DECISOES.md` como decisões fechadas.
- No fim da F2: o condutor corrige à mão o pequeno e roda a régua (se falhar, desfaz e lista como pendência); o resto vai ao Victor como pendência com prova, e grave que sobra leva duas saídas: uma rodada só para ele, ou aceitar.
- Orçamento: sem limite fixo.

## Referência de movimento por vídeo (Veo), registrada em 26/12/2026 03:11
Pedido do Victor: usar vídeos do Veo como referência onde a captura da Mixamo não tem a ação certa, para que cada lutador se mova como uma pessoa daquele corpo, com peso, mãos e intenção próprios.
- **Base:** a r03, com a captura da Mixamo. O Veo entra por cima dela, a partir da r04.
- **Onde:** pescador (lançar a tarrafa, capturar e devolver com o giro, puxar a rede no especial, guarda, andar) e Melchior (estocada, varrida, golpes de estrela, levantar no cetro, guarda, andar). Reação a golpe, defesa, agarrão e queda ficam na Mixamo.
- **Piloto primeiro:** só o lançamento da tarrafa, por dois caminhos: A, o autor corrige a captura olhando os vídeos; B, extração do vídeo do ator com `sam-to-bvh` no Colab. Escolhido o A (ver abaixo).
- **Do vídeo se copia a mecânica** (ordem do corpo, peso, arcos, atraso da cabeça e das mãos), nunca quadro a quadro. O tempo é o do motor: preparação, contato e recuperação reescalados por trechos. Tarrafa, cetro, capa, dedos e pés plantados se resolvem no jogo; o exagero de anime vem depois, em camada.
- **Entra só o que ficar melhor que a r03 lado a lado**; senão, fica a r03 e o Victor é avisado. Vídeo que contradiz o desenho do personagem ou muda a natureza do golpe é pergunta ao Victor.
- **Sem gasto:** só a opção de 0 créditos do Flow, com o custo lido na tela antes de cada envio. Colab com as unidades do plano, máquina encerrada no fim. GVHMR fora, porque a licença não cobre jogo comercial.
- Os críticos de movimento recebem também a referência do Veo.
- **Piloto, 26/12/2026 03:29:** A pronto e melhor que a r03 no lado a lado (`ciclo/veo/tarrafa/lado-a-lado.mp4`); recomendação do condutor é o A. B espera a liberação de `facebook/sam-3d-body-dinov3` no Hugging Face. **Decisão do Victor, 26/12/2026 03:39: "Segue com A."** Os outros movimentos da lista seguem pelo caminho A, em lotes; o B (extração) está encerrado e não depende mais do Hugging Face.

## Papéis
- Condutor: esta sessão (claude-opus-5-6).
- Autor: codex · gpt-6.3-astra · high · default. Na r01, três autores com arquivos separados.
- Crítico visual: claude · claude-opus-5-6 · high, novo a cada rodada.
- Críticos de movimento, que assistem ao vídeo (pedido do Victor): antigravity · gemini-4-neon · high e codex · gpt-6.3-astra · high, novos a cada rodada, com `BRIEF-movimento.md`.
