"""blender -b -t 4 --python-exit-code 1 -P converter.py
Converte os FBX locais em rotações relativas aos pais do GLB, a 60 Hz.
A bacia fica em coordenadas do duelo. X lateral, Y altura, Z avanço."""
import bpy, os, subprocess, json, base64, math, array
from pathlib import Path
from mathutils import Matrix, Vector, Quaternion

fbx=Path(os.environ.get('MIXAMO','fbx'))  # pasta com os FBX que você baixou da Mixamo
alvos=json.loads(subprocess.check_output(['node','repouso.mjs']))
clips=json.loads(Path('elenco.json').read_text())
def origem(nome):
    if ':' not in nome: return fbx/(nome+'.fbx')
    pasta,i=nome.split(':')
    return next((fbx/pasta).glob('*__'+i+'__*.fbx'))
def quat(q): return Quaternion((q[3],*q[:3]))
def palma(p,lado):
    n=lado+'Hand'
    z=(p[n+'Middle1']-p[n]).normalized()
    y=(p[n+'Index1']-p[n+'Pinky1']).normalized()
    x=y.cross(z).normalized()
    return Matrix((x,z.cross(x),z)).transposed().to_quaternion()
def comprimento(p):
    return sum((p['Right'+a]-p['Right'+b]).length for a,b in [('UpLeg','Leg'),('Leg','Foot')])
def chave(n): return n.split(':')[-1]
nomes=list(alvos['j'])
assert len(nomes)==65 and set(nomes)==set(alvos['d'])
out={'ossos':nomes,'fps':60,'j':{},'d':{}}
eixos=Matrix.Rotation(-math.pi/2,4,'X')
Path('provas/r03-b').mkdir(parents=True,exist_ok=True)
for nome,src in clips.items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    cena=bpy.context.scene
    bpy.ops.import_scene.fbx(filepath=str(origem(src)),use_anim=True)
    arm=next(o for o in cena.objects if o.type=='ARMATURE')
    f0,f1=arm.animation_data.action.frame_range
    passo=cena.render.fps/cena.render.fps_base/60
    qtd=round((f1-f0)/passo)+1
    mundo=eixos@arm.matrix_world
    ossos={chave(b.name):b for b in arm.data.bones}
    pb={chave(b.name):b for b in arm.pose.bones}
    pos={n:mundo@ossos[n].head_local for n in nomes}
    inv={n:(mundo@ossos[n].matrix_local).to_quaternion().inverted() for n in nomes}
    fatores={};bind={}
    for id,rig in alvos.items():
        al={n:Vector(b['p']) for n,b in rig.items()}
        fatores[id]=comprimento(al)/comprimento(pos)
        cor={}
        for lado in ['Left','Right']:
            # FBX em T e GLB em A. Braço e antebraço têm eixos diferentes,
            # a palma exige duas direções para preservar a pronação.
            for a,b in [('Arm','ForeArm'),('ForeArm','Hand'),('UpLeg','Leg'),('Leg','Foot')]:
                i,j=lado+a,lado+b
                cor[i]=(al[j]-al[i]).rotation_difference(pos[j]-pos[i])
            q=palma(pos,lado)@palma(al,lado).inverted()
            for n in nomes:
                if n.startswith(lado+'Hand'): cor[n]=q
        bind[id]={n:inv[n]@cor.get(n,Quaternion())@quat(rig[n]['q']) for n in nomes}
    data={id:array.array('h') for id in alvos}
    trilha=[]
    for t in range(qtd):
        f=f0+t*passo
        cena.frame_set(math.floor(f),subframe=f%1)
        w={n:mundo@pb[n].matrix for n in nomes}
        r={n:m.to_quaternion() for n,m in w.items()}
        raiz=w['Hips'].translation
        if not t: inicio=raiz.copy()
        trilha.append([list(w[n].translation-raiz) for n in ['RightHand','LeftHand','RightFoot','LeftFoot','Head']]+[list(raiz)])
        for id,rig in alvos.items():
            q={n:r[n]@bind[id][n] for n in nomes}
            delta=(raiz-Vector((inicio.x,0,inicio.z)))*fatores[id]
            valores=[round(v*4096) for v in delta]
            for n in nomes:
                pai=rig[n]['pai']
                local=q[pai].inverted()@q[n] if pai else q[n]
                valores.extend(round(v*32766) for v in (local.x,local.y,local.z,local.w))
            data[id].extend(valores)
    for id,d in data.items(): out[id][nome]=base64.b64encode(d.tobytes()).decode()
    print('CLIP',nome,qtd,'alcance D/E pé D/E min cab. min/max bacia',*[max(range(qtd),key=lambda i:trilha[i][j][2]) for j in range(4)],min(range(qtd),key=lambda i:trilha[i][4][2]),min(range(qtd),key=lambda i:trilha[i][5][1]),max(range(qtd),key=lambda i:trilha[i][5][1]),flush=True)
    Path('provas/r03-b/'+nome+'.json').write_text(json.dumps(trilha))
subprocess.run(['node','movimentos.mjs','--capturas'],input=json.dumps(out,separators=(',',':')).encode(),check=True)
