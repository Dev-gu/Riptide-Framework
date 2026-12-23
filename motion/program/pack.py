# packs the app's pages into web.zip, with only the three.js parts they use
import re,os,shutil,zipfile
H=os.path.dirname(os.path.abspath(__file__));W=os.path.join(H,'..','web','');seen=set()
def add(p):
    p=os.path.normpath(p)
    if p in seen: return
    if not os.path.isfile(W+p): print('skipped',p); return
    seen.add(p)
    if p.endswith('.js') and 'three.module' not in p:
        for m in re.findall(r"""(?:from|import)\s*['"]([^'"]+)['"]""",open(W+p).read()):
            if m.startswith('three/addons/'): add('lib/jsm/'+m[13:])
            elif m.startswith('.'): add(os.path.join(os.path.dirname(p),m))
for p in ['index.html','style.css','main.js','lib/three.module.min.js','lib/outfit.woff2',*[f'builds/{n}/{f}.js' for n in sorted(os.listdir(W+'builds')) for f in ('motion','sim')]]: add(p)
for f in os.listdir(W+'chars'): add('chars/'+f)
for f in sorted(os.listdir(W+'sounds')): add('sounds/'+f)
for f in os.listdir(W+'clips'): add('clips/'+f)
shutil.copy(os.path.join(H,'..','docs','clips.md'),os.path.join(H,'clips.md'))
Z=os.path.join(H,'web.zip')
with zipfile.ZipFile(Z,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for p in sorted(seen): z.write(W+p,p)
    z.write(os.path.join(H,'licences.txt'),'licences.txt')
print(len(seen),os.path.getsize(Z)/1e6)
