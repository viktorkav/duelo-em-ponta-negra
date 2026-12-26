#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
: "${RODADAS:=1 2}"
export SEMENTES="" CASOS=32992
falha=0
# Reservar um dos quatro lugares da régua para o vídeo.
colher(){
 for pid in "${pids[@]}"; do wait "$pid" || falha=1; done
 pids=()
}
for r in $RODADAS; do
 export ROUND="$r"
 pasta="ciclo/provas/confronto/$r"
 mkdir -p "$pasta"
 pids=()
 for teste in ${TESTES:-punho palma membros articulacoes apoio perna sola tranco tornozelo grossura coluna cruzar malha};do
  dir="$pasta"
  if [[ "$teste" = perna || "$teste" = sola ]]; then dir="$PWD";fi
  (node --import ./ciclo/rodada.mjs "$teste.mjs" "$dir" > "$pasta/$teste.log" 2>&1 || { echo "FALHA $r $teste";tail -10 "$pasta/$teste.log";exit 1; }) &
  pids+=("$!")
  if [[ "${#pids[@]}" = 3 ]]; then colher; fi
 done
 if [[ "${#pids[@]}" != 0 ]]; then colher; fi
 echo "Round $r medido"
done
exit "$falha"
