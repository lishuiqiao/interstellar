"""Build the standalone report from frozen benchmark inputs and frame grabs."""
from pathlib import Path
import base64, hashlib, json
from statistics import mean, median
root=Path(__file__).resolve().parent
src=root.parent/'src'
read=lambda f:(root/f).read_text('utf-8-sig')
load=lambda f:json.loads(read(f+'.json'))
out=root.parent/'outputs'
old=root/'baseline.html'
baseline=hashlib.sha256(old.read_bytes()).hexdigest()
new=hashlib.sha256((out/'Horizon.html').read_bytes()).hexdigest()
data=dict(recheck=load('differences-recheck'),endurance=load('endurance'),cpu=load('shadow-times'),gpu=load('results-final-time'),
          play=load('results-final-play')+load('results-reverse-play'),
          soft=load('results-softFinal-gpu'),auto=load('results-softFinal-auto'),
          camera=load('results-cameraFinal-camera'),image=load('differences-base-final'),
          cpuName='Intel Core i7-13700F',node='24.24.0',hashes=dict(base=baseline,new=new))
for topic in ['gpu','play','soft','auto','camera']:
 group=data[topic]
 for g in group:
  if g['errors'] or g['sourceHash']!=data['hashes'][g['version']]:
   raise SystemExit("Build differs from the recorded benchmark. Use the original build or measure the new version before regenerating its report.")
  if topic=='gpu':assert g['timer'] and g['size']==[1920,1080] and len(g['records'])==11
  if topic=='play':assert all(r['size']==[1920,1080] for r in g['records'])
  if topic=='soft':assert g['size']==[960,540]
 if topic in ['gpu','play']:assert [g['version'] for g in group]==['base','new','new','base']
 if topic=='camera':continue
 metric='fps' if topic in ['play','auto'] else 'med'
 values=[mean(r[metric] for g in group if g['version']==v for r in g['records']) for v in ['base','new']]
 print(topic,values,'ratio',values[1]/values[0] if metric=='fps' else values[0]/values[1])
long_run=data['endurance']
assert long_run['sourceHash']==new and not long_run['errors'] and long_run['end']==150
assert all(r['stats']['size']==[3840,2160] for r in long_run['records'])
assert len(data['image'])==len(data['recheck'])==13
assert set(d['frame'] for d in data['image'])==set(d['frame'] for d in data['recheck'])
assert data['cpu']['worst']==0
worst=min(data['image'],key=lambda f:f['SSIM'])
print('Least similar sample',worst)
data['proof']=worst['frame']
print('CPU',*[median(data['cpu'][s]) for s in ['slow','quick']],data['cpu']['factor'])
def routine(f,name):
 txt=(src/f).read_text('utf-8-sig')
 return txt[txt.index('function shadowProfile('):].strip().replace('function shadowProfile(','function '+name+'(',1)
worker=read('report-worker.js').replace('/*OLD_ROUTINE*/',routine('reference.js','before')).replace('/*NEW_ROUTINE*/',routine('physics.js','after'))
proof=lambda version:'data:image/png;base64,'+base64.b64encode((root/('render-'+version)/data['proof']).read_bytes()).decode()
page=read('report.html').replace('/*DATA*/',json.dumps(data,ensure_ascii=False,separators=(',',':'))).replace('/*WORKER*/',worker)
page=page.replace('PROOF_ORIGINAL',proof('base')).replace('PROOF_OPTIMIZED',proof('final'))
(out/'Horizon-Performance.html').write_bytes(page.encode('utf-8'))
print('Report',len(page))
