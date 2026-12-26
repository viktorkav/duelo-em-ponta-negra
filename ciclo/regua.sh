#!/bin/bash
# Régua do ciclo. Na raiz do jogo: bash ciclo/regua.sh rNN. Roda as partes em paralelo e devolve todas as falhas juntas.
set -uo pipefail
cd "$(dirname "$0")/.."
dir="ciclo/provas/$1"; mkdir -p "$dir" provas; log="$dir/logs"; mkdir -p "$log"
rm -f "$dir"/*.jpg "$dir"/*.json "$dir"/luta.mp4
date > "$dir/hora"
node montar.mjs || { echo "RÉGUA FALHOU: montagem"; exit 1; }
nomes=(); pids=()
# No máximo 4 provas por vez: com 11 abertas juntas, o Mac do Victor travava.
rodar(){ while [ "$(jobs -rp | wc -l)" -ge 4 ]; do sleep 0.2; done; nomes+=("$1"); shift; "$@" > "$log/${nomes[${#nomes[@]}-1]}.log" 2>&1 & pids+=($!); }
rodar abertura shasum -a 256 -c ciclo/abertura.sha256
rodar regras node teste.mjs
rodar luta node provas.mjs luta "$dir"
rodar galeria node provas.mjs galeria "$dir"
rodar maos node provas.mjs maos "$dir"
rodar articulacoes node articulacoes.mjs "$dir"
rodar perna node perna.mjs "$PWD"
rodar sola node sola.mjs "$PWD"
rodar membros node membros.mjs "$dir"
rodar html node testar.mjs
rodar semwebgl node testar-html.mjs
rodar interface env PROVA="$dir/interface" node interface.mjs
falhou=0
colher(){ for i in "${!pids[@]}"; do wait "${pids[$i]}" || { falhou=1; echo "RÉGUA FALHOU: ${nomes[$i]}"; grep -v '^$' "$log/${nomes[$i]}.log" | tail -n 12; }; done; nomes=(); pids=(); }
colher
# Segunda leva: estas abrem uma página por luta e, com as outras, atrasam o teste sem WebGL.
rodar cruzar node cruzar.mjs "$dir"
rodar tornozelo node tornozelo.mjs "$dir"
rodar grossura node grossura.mjs "$dir"
rodar lente node lente.mjs "$dir"
rodar tranco node tranco.mjs "$dir"
rodar coluna node coluna.mjs "$dir"
rodar apoio node apoio.mjs "$dir"
rodar malha node malha.mjs "$dir"
rodar palma node palma.mjs "$dir"
rodar punho node punho.mjs "$dir"
colher
# O desempenho roda sozinho para não disputar a GPU com as outras provas.
node provas.mjs desempenho "$dir" > "$log/desempenho.log" 2>&1 || { falhou=1; echo "RÉGUA FALHOU: desempenho"; tail -n 8 "$log/desempenho.log"; }
cat "$log/desempenho.log" "$log/maos.log" | grep -E '^(desempenho|maos)'
node conferir.mjs "$dir" || falhou=1
[ $falhou = 0 ] && echo "RÉGUA PASSOU $1" || exit 1
