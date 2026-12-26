set -eu
set -o pipefail
dir=ciclo/interface
if [ "${1:-}" != juntar ]; then
node gravar-interface.mjs | ffmpeg -v error -y -framerate 30 -f mjpeg -i pipe:0 -vf 'scale=out_range=tv,format=yuv420p' -c:v libx264 -crf 15 -preset veryfast "$dir/provas/telas.mp4"
fi
if [ "${1:-}" = telas ]; then exit 0; fi
ffmpeg -loglevel error -y -i "$dir/provas/telas.mp4" -i partida.mp4 -filter_complex '
[0:v]fps=60,setsar=1,split=3[a][b][c];
[a]trim=end_frame=300,setpts=PTS-STARTPTS[menu];
[b]trim=start_frame=300:end_frame=378,setpts=PTS-STARTPTS[pausa];
[c]trim=start_frame=378,setpts=PTS-STARTPTS[fim];
[1:v]setsar=1,split=2[d][e];
[d]trim=end_frame=210,setpts=PTS-STARTPTS[p1];
[e]trim=start_frame=210:end_frame=620,setpts=PTS-STARTPTS[p2];
[menu][p1][pausa][p2][fim]concat=n=5:v=1:a=0[out];
[1:a]asplit=2[f][g];
[f]atrim=end=3.5,asetpts=PTS-STARTPTS,afade=t=out:st=3.46:d=0.04,adelay=5000:all=1[antes];
[g]atrim=start=3.5:end=10.333,asetpts=PTS-STARTPTS,afade=t=in:d=0.04,adelay=9800:all=1[depois];
[antes][depois]amix=inputs=2:normalize=0,apad[som]' -map '[out]' -map '[som]' -c:v libx264 -pix_fmt yuv420p -crf 16 -preset veryfast -c:a aac -b:a 192k -movflags faststart -shortest "$dir/interface.mp4"
bash verificar-video.sh "$dir/interface.mp4" passeio 1.61

