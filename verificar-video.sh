set -euo pipefail
v=$1
id=$2
taxa=$3
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,duration,nb_frames -of json "$v" > "provas/$id.json"
ffmpeg -loglevel error -y -i "$v" -vf "fps=$taxa,scale=240:-2,tile=5x6:padding=1" -frames:v 1 -q:v 2 "provas/$id.jpg"
ffmpeg -v error -i "$v" -f null -
cat "provas/$id.json"
