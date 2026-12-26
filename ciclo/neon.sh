#!/bin/bash
# uso: neon.sh rNN  (na raiz do jogo)
P=ciclo/provas/$1; O=provas/r03-b
lento(){ ffmpeg -v error -y -i "$1" -vf "select='not(mod(n,$3))',scale=$4:-2,setpts=N/TB" -r 1 -fps_mode cfr -c:v libx264 -preset slow -threads 3 -b:v $5k -maxrate $(( $5*3 ))k -bufsize 2M -g 12 -pix_fmt yuv420p -an "$2"; }
lento $O/original-pescador.mp4 $P/neon-pescador.mp4 4 854 62 & lento $O/original-melchior.mp4 $P/neon-melchior.mp4 4 854 62 &
lento $O/original-maos.mp4 $P/neon-maos.mp4 6 854 80 & lento $P/luta.mp4 $P/neon-luta.mp4 6 960 90 & wait
for f in $P/neon-*.mp4; do echo "$f $(stat -f %z $f) $(ffprobe -v error -count_frames -show_entries stream=nb_read_frames,duration -of csv=p=0 $f)"; done
# o Neon recebe tudo na mesma conversa, em base64, com teto de 25 MB: a soma fica em 14 MB
T=$(cat $P/neon-*.mp4 | wc -c); echo "soma $T"; [ $T -le 14000000 ] || { echo "ACIMA DE 14 MB"; exit 1; }
