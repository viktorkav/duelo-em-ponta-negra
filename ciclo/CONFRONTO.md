# Duelo em Ponta Negra · revisão de movimento da v6

## O que está no vídeo

Um confronto dirigido de dois rounds no jogo em 3D. As barras de treino permitem chegar aos dois nocautes. O motor calcula os impactos, as defesas, as quedas e o resultado. Cada lutador ganha uma vez para mostrar as duas vitórias e as duas derrotas. A câmera de revisão mantém os dois corpos em quadro.

A abertura cinematográfica, o menu e a interface de resultado ficam fora da partida. Os 17 golpes passam pela fase ativa. Há 25 estados do Pescador e 20 de Melchior, com 47 clipes distintos. Alguns golpes voltam para provocar outra reação, como bloquear uma varrida e depois cair ao recebê-la.

O banco de movimentos tem dois clipes de reserva. A IA de Melchior nunca entra no estado de corrida rápida que usaria `reiCorrida`. A seleção dos movimentos usa `subir` e `joelho` para levantar, deixando `levanta` sem uso. O índice mostra a primeira ocorrência de cada clipe por personagem.

## Como conferir

No arquivo de revisão, o contador no canto inferior esquerdo indica o round e o quadro começando em 1. Há 1.547 quadros no primeiro round e 1.039 no segundo. O vídeo é mudo, tem 2min52,4s, 36 capítulos e resolução de 1920 × 1080. Cada passo da simulação a 60 Hz aparece uma vez a 15 fps, inclusive nas pausas de impacto. O CSV dá o instante, o estado, o tempo local e o clipe dos dois lutadores para cada quadro.

## Pontos corrigidos

| Trecho a conferir | O que mudou |
|---|---|
| R1 · entrada | Os pés de Melchior ficam na areia enquanto o cetro sobe. O Pescador mantém o peito sobre a bacia enquanto ergue o punho. |
| R1 · quadro 17 | A inclinação do tronco do Pescador caiu de 24,2° para 5,1°. O desnível dos ombros caiu de 27,9° para 5,9°. O polegar esquerdo agora passa sobre o indicador e o médio. |
| R1 · 445–465 e R2 · 245–292 | A mão de apoio chega ao cabo em etapas. O deslocamento angular local do antebraço no quadro 284 do segundo round passou de 111° para 27°. |
| R1 · 649–655 | A bacia começa a descer com o joelho. O giro do joelho direito no primeiro quadro da descida passou de 85° para 27°. |
| R1 · 674–701 e 737–767 | Na varrida, o cotovelo começa a recuar antes do impacto. A mão livre passa por fora do joelho e os dedos relaxam. Durante a soltura do cetro, a linha do ombro ao punho girou no máximo 31,9° entre dois quadros na tela. |
| R1 · 845–870 | O quadril gira sob o tronco e o joelho acompanha a subida na Ascensão. A extensão em perfil é medida desde a coxa até o pescoço. |
| R1 · 1040 e 1139 | O antebraço esquerdo cede junto com o cotovelo na quebra da guarda e na estocada. Os dois recuos mantêm a força de impacto após a correção das mãos. |
| R1 · 1258–1304 | A mão esquerda se aproxima do cetro antes da última descida da Estrela-Guia. Os dedos das duas mãos têm espaço próprio no cabo. |
| R2 · 401–412 | Na rasteira, a palma sai da areia num arco contínuo e os dedos fecham aos poucos, a começar pelo mínimo. Entre os quadros 403 e 409, a flexão máxima do cotovelo de apoio caiu de 57° para 23°. |
| R2 · 614–634 e 757–772 | Os lutadores saem do canto antes do agarrão. A menor distância horizontal medida entre as botas e os pontos de referência do adversário nas descidas foi de 87 cm. |
| R2 · 993–1039 | O ombro livre acompanha a respiração da comemoração. A pose independe da duração da luta. |

Os deslocamentos angulares locais entre quadros, a flexão em uma pose e o giro projetado pela câmera medem coisas diferentes. O giro na tela serve para identificar saltos de uma pose para a seguinte. As medidas servem para detectar mudanças bruscas neste confronto. Os testes também usam direções extraídas das capturas humanas, distâncias entre partes do corpo, contato e altura do solo. A revisão visual usa sequências, com ampliação dos trechos suspeitos. Pausas rápidas de impacto fazem parte do combate.

## Quadro 17 do primeiro round

O vídeo curto `pescador-entrada-25.mp4` compara os primeiros 102 quadros, em sincronia a 25%. A pasta de provas `ciclo/provas/confronto/quadro17/` contém os recortes da luta e as vistas da palma geradas pela câmera de inspeção do jogo.

A medida do punho deixava passar o polegar escondido entre os dedos. A nova verificação compara os eixos de todas as falanges do polegar com os demais dedos nas duas mãos do Pescador. Com a mão fechada, compara também as pontas do polegar e do indicador na direção perpendicular à palma. As margens de teste se referem às proporções do modelo 3D. A revisão visual confirma o desenho da mão na câmera da luta.

A versão anterior falhou nessa verificação nos dois rounds. A versão corrigida passou nas 5.172 amostras de mão, das quais 3.778 eram de mão fechada. A inclinação do tronco e o desnível dos ombros são medidos no plano vertical da arena ao longo dos 89 quadros da saudação.

## Reprodução

Na raiz do jogo, com as dependências do projeto, Chromium do Playwright e FFmpeg instalados, execute `bash ciclo/gerar-confronto.sh`. O roteiro está em `confronto.mjs`. A saída de trabalho fica em `ciclo/provas/confronto/final/`. O comando não publica arquivos.

- `ciclo/corpo.mjs` mede os esqueletos a cada passo, inclusive nas pausas.
- `ciclo/medir-duelo.sh` aplica os 13 testes da arena a cada round. `ciclo/rodada.mjs` injeta a sequência de comandos unicamente no processo de teste.
- `ciclo/rever.mjs` grava os quadros do jogo e registra os estados.
- `ciclo/cobertura.mjs` compara os registros com o motor e monta o índice, o CSV e a lista de clipes.
- `ciclo/conferir-pose.mjs` compara os 65 ossos de cada lutador ao final da correção e depois do desenho. Confere o enquadramento e mede, na tela, o giro do braço livre nas duas varridas.
- `ciclo/unir.mjs` reúne os rounds sem recodificação. Confere os tempos, os capítulos e o conteúdo de cada pacote em ordem de apresentação, depois decodifica o MP4 inteiro.
- `bash ciclo/regua.sh local` testa separadamente a demonstração normal, as demais lutas e o desempenho do jogo.

## Pareceres e conferência manual

O parecer visual encontrou 1 grave e 2 médios. A revisão de braços e mãos encontrou 1 grave e 3 médios. Os dois graves são o arco das costas na Ascensão e o braço livre na varrida. Os cinco médios cobrem a volta do cetro, o espaço das quedas, a guarda baixa, a entrada e a saída da defesa alta e a mão na rasteira. Os sete pontos receberam correções e foram revistos em sequência. A mudança no segundo round também revelou o excesso de alcance do ombro na comemoração.

A última revisão independente voltou a cinco trechos. Não encontrou defeitos graves. O giro repentino da mão livre de Melchior na varrida e a rigidez dos dedos do Pescador ao sair da rasteira foram corrigidos. A suspeita de sobreposição das botas não se confirmou nos quadros 614–617 e 757–760 do segundo round. A conferência final usou quadros consecutivos extraídos do vídeo, incluindo o contato da mão com a rede.

O vídeo de referência das primeiras críticas tinha outra duração. Use os quadros da tabela acima para localizar os lances na entrega. A inspeção visual concentrou-se nas sequências suspeitas. As verificações automáticas percorreram a luta inteira.

**Papéis**

- Condução, animação e validação local · Codex · gpt-6.3-astra · xhigh · sessão principal.
- Revisão visual · claude-proxy-mini · claude-opus-5-6 · high · padrão.
- Revisão de movimento e mãos · Codex · gpt-6.3-astra · high · default.
- Revisão de movimento e apoios · antigravity · gemini-4-neon · high · padrão. A primeira leitura atingiu o limite de mídia. A segunda avaliou as sequências menores.

## Validação da entrega

Os 13 testes de cada round passaram. As 10.344 amostras de membros coincidem em quadro, lutador, lado, estado e tempo com o CSV do vídeo. A comparação das 336.180 amostras de ossos não encontrou mudanças de pose depois da correção. Todos os pontos ficaram dentro do quadro, inclusive os dedos. Foram verificados os 2.586 quadros codificados e os 36 capítulos. A demonstração de 1.415 quadros, as 150 partidas automáticas e os 198 cenários de contato passaram na régua geral. O tempo de quadro ficou em 7,4 ms no percentil 95, abaixo do limite de 8 ms.

As provas da gravação ficam em `ciclo/provas/confronto/`. Os pareceres se referem às versões que cada revisor viu. A versão entregue é identificada pelo SHA-256 `31d73522f3e6ee46656fc9704915fd4a49e54c708b17f9d233b4e5a6f24e3dc2`.
