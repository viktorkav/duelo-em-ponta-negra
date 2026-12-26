set -eu
node captar.mjs video | ffmpeg -loglevel error -y -framerate 60 -f mjpeg -i pipe:0 -vf 'scale=out_range=tv,format=yuv420p' -c:v libx264 -crf 16 -preset veryfast -movflags faststart provas/luta.mp4
node mixar.mjs
ffprobe -v error -show_entries stream=codec_name,r_frame_rate,duration,nb_frames -of csv partida.mp4
