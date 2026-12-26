#!/bin/bash
# Reproduz o confronto dirigido com o HTML local. Node, FFmpeg e Chromium
# do Playwright devem estar disponíveis, como nas demais provas da v6.
set -eu
cd "$(dirname "$0")/.."
unset FOTOS SIMULAR TESTES
export RODADAS="1 2"
dir=ciclo/provas/confronto/final
mkdir -p "$dir"
node montar.mjs
node teste.mjs > "$dir/regras.log"
node ciclo/corpo.mjs > "$dir/dinamica.log"
bash ciclo/medir-duelo.sh
node ciclo/rever.mjs "$dir"
node ciclo/cobertura.mjs "$dir"
node ciclo/conferir-pose.mjs "$dir"
node ciclo/unir.mjs "$dir"
printf 'Vídeo e índice em %s\n' "$dir"
