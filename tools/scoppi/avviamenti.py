import json
exec(open('ren.py').read().split("idle,red=750,6500")[0])
seg=load('berlina',4.0,10.0);G,T=grains(seg,24.82);idle=750
src=open('ren.py').read()
# riuso le funzioni definite nelle anteprime senza rieseguire i render
from scipy.signal import lfilter,iirpeak
for name in ['def bp','def pulses2','def idle_p','def join','def pulsesV8(','def pulsesV8c','def pulsesV6','def pulsesDiesel']:
    i=src.index(name);L=src[i:].split('\n');body=[L[0]]
    for l in L[1:]:
        if l and not l[0].isspace():break
        body.append(l)
    exec('\n'.join(body),globals())
C=json.load(open('/tmp/cal/consts.json'));fi=int(0.08*SR)
def fin(y,tgt,name):
    t=np.sqrt((y[-int(0.6*SR):-int(0.25*SR)]**2).mean());y=y*tgt/t
    fo=int(0.25*SR);y[-fo:]*=np.linspace(1,0,fo)**0.5;y[:int(0.005*SR)]*=np.linspace(0,1,int(0.005*SR))
    pk=np.abs(y).max();f=min(1,0.95/pk);y=y*f;print(name,len(y)/SR,pk);y=np.clip(y,-1,1)
    subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-b:a','128k','/home/claude/gp/snd/%s_start.mp3'%name],input=(y*32767).astype(np.int16).tobytes())
    return [round(len(y)/SR,3),round(1/f,3)]
D={}
# Lasley: motorino lungo della mini, poi prende con la berlina
mini_cr=load('mini',1.15,2.12);ber_catch=load('berlina',0.5,2.45)
g=np.sqrt((ber_catch[:int(0.3*SR)]**2).mean())/np.sqrt((mini_cr[-int(0.3*SR):]**2).mean())*0.7
D['l4']=fin(join(mini_cr*g,ber_catch,0.06),C['l4']['idle'],'lasley')
# Phoenix
idP=700;cr=mini_cr.copy();n2=int(len(cr)/0.86);cr=np.interp(np.linspace(0,len(cr)-1,n2),np.arange(len(cr)),cr);cr=lp1(cr,2500)
ts=np.linspace(0,1.85,int(1.85*SR));fl=idP*(0.55+1.2*np.exp(-((ts-0.45)/0.32)**2)+0.45*(1-np.exp(-ts/0.5)));ldS=0.6*np.exp(-((ts-0.35)/0.25)**2)+0.05
catch=pulsesV8c(G,T,idle,idP,fl,ldS,seed=21);catch[:fi]*=np.linspace(0,1,fi)
gcr=np.sqrt((catch[int(0.3*SR):int(0.6*SR)]**2).mean())/np.sqrt((cr**2).mean())*0.45
D['v8']=fin(join(cr*gcr,catch,0.07),C['v8']['idle'],'phoenix')
# V6 (Carter, taxi)
idV=750;tsV=np.linspace(0,2.2,int(2.2*SR));flV=idV*(0.6+0.75*np.exp(-((tsV-0.35)/0.3)**2)+0.4*(1-np.exp(-tsV/0.35)))
catchV=pulsesV6(G,T,idle,idV,flV,0.2*np.exp(-((tsV-0.3)/0.2)**2)+0.05,seed=41);catchV[:fi]*=np.linspace(0,1,fi)
crV=lp1(load('berlina',0.05,0.62),1800);gV=np.sqrt((catchV[int(0.3*SR):int(0.6*SR)]**2).mean())/np.sqrt((crV**2).mean())*0.5
D['v6']=fin(join(crV*gV,catchV,0.06),C['v6']['idle'],'v6')
# Diesel
idD=780;tsD=np.linspace(0,1.9,int(1.9*SR));flD=idD*(0.55+0.55*np.exp(-((tsD-0.3)/0.25)**2)+0.45*(1-np.exp(-tsD/0.3)))
catchD=pulsesDiesel(G,T,idle,idD,flD,0.3*np.exp(-((tsD-0.25)/0.2)**2)+0.05,seed=61);catchD[:fi]*=np.linspace(0,1,fi)
crD=load('mini',1.25,1.95);crD=np.interp(np.linspace(0,len(crD)-1,int(len(crD)/0.8)),np.arange(len(crD)),crD);crD=lp1(crD,2200)
gD=np.sqrt((catchD[int(0.3*SR):int(0.6*SR)]**2).mean())/np.sqrt((crD**2).mean())*0.5
D['d4']=fin(join(crD*gD,catchD,0.06),C['d4']['idle'],'diesel')
json.dump(D,open('/tmp/cal/starts.json','w'));print(D)
