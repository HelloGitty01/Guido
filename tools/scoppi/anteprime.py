import subprocess,numpy as np,glob
SR=44100
def load(n,a,b):
    f=glob.glob('/mnt/user-data/uploads/*-%s.mp3'%n)[0]
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True).stdout,np.int16)/32768
    return x[int(a*SR):int(b*SR)].copy()
def enc(y,path):
    y=y/np.sqrt((y**2).mean())*0.12;y=np.tanh(y*1.4)/1.4*1.05
    subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-b:a','160k',path],input=(y*32767).astype(np.int16).tobytes())
def lp1(x,fc):
    a=np.exp(-2*np.pi*fc/SR);y=np.empty_like(x);z=0.0
    for i in range(len(x)):z=(1-a)*x[i]+a*z;y[i]=z
    return y
# ---- scoppi: segni di passo sull'inviluppo, uno per accensione ----
def grains(seg,f0):
    T=SR/f0;env=lp1(np.abs(lp1(seg,600)),80)
    marks=[];i=int(T)
    # primo segno: massimo nella prima finestra, poi cerca il massimo vicino a +T
    m=int(np.argmax(env[:int(T)]));marks=[m]
    while marks[-1]+1.5*T<len(seg)-T:
        c=marks[-1]+T;a,b=int(c-0.25*T),int(c+0.25*T);marks.append(a+int(np.argmax(env[a:b])))
    G=[];L=int(T)
    for m in marks[1:-1]:
        g=seg[m-L:m+L].copy()
        if len(g)==2*L:G.append(g*np.hanning(2*L))
    return G,T
# ---- traiettoria di prova: minimo, 1a 2a 3a in pieno, rilascio, minimo ----
def traj(idle,red,sh=0.35):
    ev=[];t=0
    def hold(r,dur,load):
        nonlocal t;n=int(dur*SR);ev.append((np.full(n,r),np.full(n,load)));t+=dur
    def ramp(r0,r1,dur,l0,l1,shape=1):
        nonlocal t;n=int(dur*SR);u=np.linspace(0,1,n)**shape;ev.append((r0+(r1-r0)*u,l0+(l1-l0)*np.linspace(0,1,n)));t+=dur
    hold(idle,2.5,0.05);ramp(idle,idle*1.4,0.35,0.05,1)
    ramp(idle*1.4,red*0.92,2.6,1,1,0.8)          # 1a
    ramp(red*0.92,red*0.6,sh,0,0.3)            # cambio
    ramp(red*0.6,red*0.92,3.4,1,1)               # 2a
    ramp(red*0.92,red*0.66,sh+0.05,0,0.3)            # cambio
    ramp(red*0.66,red*0.88,4.0,1,1)              # 3a
    ramp(red*0.88,idle*1.9,5.0,0,0,0.7)          # rilascio, freno motore
    ramp(idle*1.9,idle,1.2,0,0.05);hold(idle,2.0,0.05)
    return np.concatenate([e[0] for e in ev]),np.concatenate([e[1] for e in ev])
# ---- metodo attuale: minimo accelerato come un nastro (fino a 3,2x), poi niente sintetico qui ----
def tape(loop,idle,rpm,load):
    q=np.clip(rpm/idle,0.45,3.2);ph=np.cumsum(q)%len(loop);i0=ph.astype(int);fr=ph-i0
    y=loop[i0]*(1-fr)+loop[(i0+1)%len(loop)]*fr
    return y*(0.72+0.55*lp1(load,5))*(1+0.3*np.clip(q-1,0,1.5))
# ---- metodo a scoppi ----
def pulses(G,T,f0idle,idle,rpm,load,cyl_pattern=None,seed=1):
    rng=np.random.default_rng(seed);N=len(rpm);y=np.zeros(N+4*int(T)+10);bright=np.zeros_like(y)
    ld=lp1(load,8);t=0.0;k=0;Lg=len(G[0])
    while t<N-1:
        i=int(t);q=rpm[i]/idle;per=T/q
        if cyl_pattern is not None:per*=cyl_pattern[k%len(cyl_pattern)]
        c=q**0.55                                  # lo scoppio si accorcia meno del passo: niente effetto cartone
        g=G[rng.integers(len(G))]
        n=int(Lg/c);src=np.linspace(0,Lg-1,n);gi=np.interp(src,np.arange(Lg),g)
        L=ld[i];amp=(0.45+0.75*L)*(1+0.25*min(q-1,3))*(1+0.18*rng.standard_normal())
        if L<0.15 and q>1.3:                       # rilascio: scoppi deboli e irregolari, qualche borbottio
            amp*=0.5+0.3*rng.random()
            if rng.random()<0.015:amp*=2.5
        a=int(t)-n//2
        if a>=0:y[a:a+n]+=gi*amp;bright[a:a+n]+=np.abs(gi)*amp*L
        t+=per*(1+0.015*rng.standard_normal());k+=1
    y=y[:N]
    # con il gas il suono si apre (più alte), in rilascio si chiude
    hi=y-lp1(y,1200);y=y+hi*(0.6*ld-0.35)
    return y
idle,red=750,6500
seg=load('berlina',4.0,10.0);f0=24.82
G,T=grains(seg,f0);print('scoppi',len(G),'T ms',T/SR*1000)
rpm,ld=traj(idle,red)
loop=seg[:int(3*SR)]
enc(tape(loop,idle,rpm,ld),'/tmp/snd/carter_attuale.mp3')
enc(pulses(G,T,f0,idle,rpm,ld),'/tmp/snd/carter_scoppi.mp3')
print(len(rpm)/SR)

# ---- v2: ogni cilindro con la sua voce, meno compressione dello scoppio, aspirazione e meccanica che crescono coi giri ----
def bp(x,f1,f2):return lp1(x,f2)-lp1(x,f1)
def pulses2(G,T,idle,rpm,load,cyl=4,noise=1.0,seed=3):
    rng=np.random.default_rng(seed);N=len(rpm);Lg=len(G[0]);y=np.zeros(N+4*Lg);ld=lp1(load,8)
    # ogni cilindro pesca da un suo gruppo di scoppi e ha volume e anticipo leggermente diversi (come un motore vero)
    grp=[G[i::cyl] for i in range(cyl)];cg=1+0.12*rng.standard_normal(cyl);co=0.03*rng.standard_normal(cyl)
    t=0.0;k=0;fire=np.zeros(N)
    while t<N-1:
        i=int(t);q=rpm[i]/idle;per=T/q;cy=k%cyl
        c=q**0.38;Gc=grp[cy];g=Gc[rng.integers(len(Gc))]
        n=int(Lg/c);gi=np.interp(np.linspace(0,Lg-1,n),np.arange(Lg),g)
        L=ld[i];amp=cg[cy]*(0.45+0.75*L)*(1+0.22*min(q-1,3))*(1+0.08*rng.standard_normal())
        if L<0.15 and q>1.3:
            amp*=0.5+0.3*rng.random()
            if rng.random()<0.015:amp*=2.5
        a=int(t+co[cy]*per)-n//2
        if 0<=a<N:y[a:a+n]+=gi*amp;fire[a]+=amp
        t+=per*(1+(0.012/q**0.5)*rng.standard_normal());k+=1
    y=y[:N];hi=y-lp1(y,1200);y=y+hi*(0.6*ld-0.35)
    # aspirazione: soffio filtrato, pulsato dagli scoppi; meccanica: fruscio alto; entrambi crescono con giri e gas
    q=rpm/idle;pul=lp1(fire,180);pul=pul/ (pul.max()+1e-9)
    nz=rng.standard_normal(N);asp=bp(nz,350,2600)*(0.35+0.65*pul);mec=bp(nz,2500,7000)
    gy=np.sqrt((y**2).mean())
    w_asp=gy*noise*0.55*np.clip((q-1.5)/5,0,1)**1.2*(0.3+0.7*ld);w_mec=gy*noise*0.25*np.clip((q-2)/6,0,1)
    return y+asp/np.sqrt((asp**2).mean())*w_asp+mec/np.sqrt((mec**2).mean())*w_mec
enc(pulses2(G,T,idle,rpm,ld,noise=1.0),'/tmp/snd/Carter - motore a scoppi.mp3')
enc(pulses2(G,T,idle,rpm,ld,noise=1.8),'/tmp/snd/Carter - motore a scoppi (piu aspirazione).mp3')

# ---- avviamenti per la Lasley, seguiti dal minimo a scoppi ----
def idle_p(sec,seed=5):
    n=int(sec*SR);return pulses2(G,T,idle,np.full(n,idle*1.0),np.full(n,0.05),noise=1.0,seed=seed)
def join(a,b,xf=0.25):
    n=int(xf*SR);u=np.linspace(0,1,n);ra=np.sqrt((a[-int(0.4*SR):-n]**2).mean());rb=np.sqrt((b[:int(0.5*SR)]**2).mean());b=b*ra/rb
    return np.concatenate([a[:-n],a[-n:]*np.cos(u*np.pi/2)+b[:n]*np.sin(u*np.pi/2),b[n:]])
ber=load('berlina',0.05,2.9);mini_cr=load('mini',1.15,2.12);ber_catch=load('berlina',0.5,2.9)
# A: l'avviamento rapido della berlina (stessa auto da cui vengono gli scoppi)
A=join(ber,idle_p(4))
# B: motorino lungo della mini (auto anni '60) che poi "prende" con il motore della berlina
g=np.sqrt((ber_catch[:int(0.3*SR)]**2).mean())/max(1e-6,np.sqrt((mini_cr[-int(0.3*SR):]**2).mean()))*0.7
B=join(np.concatenate([mini_cr*g,np.zeros(0)]),ber_catch,0.06);B=join(B,idle_p(4,7))
silence=np.zeros(int(0.6*SR))
enc(np.concatenate([silence,A]),'/tmp/snd/Lasley - avvio rapido.mp3')
enc(np.concatenate([silence,B]),'/tmp/snd/Lasley - avvio con motorino lungo.mp3')
print(len(A)/SR,len(B)/SR)

# ---- Phoenix: V8 a croce, più cupo e roco ----
def pulsesV8(G,T,idle_src,idle,rpm,load,seed=11,dark=0.74,noise=1.4):
    rng=np.random.default_rng(seed);N=len(rpm);Lg=len(G[0]);y=np.zeros(N+6*Lg);ld=lp1(load,8)
    # ordine d'accensione 1-8-4-3-6-5-7-2: la bancata di ogni scoppio (S/D) è irregolare, da qui il borbottio
    bank=[0,1,0,0,1,0,1,1];bg=[1.0,0.72];bco=[0.0,0.02]
    grp=[G[i::8] for i in range(8)];cg=1+0.14*rng.standard_normal(8)
    yb=[np.zeros(N+6*Lg),np.zeros(N+6*Lg)];t=0.0;k=0;fire=np.zeros(N)
    while t<N-1:
        i=int(t);q=rpm[i]/idle;per=(SR/(rpm[i]/60*4));cy=k%8;b=bank[cy]
        # scoppio rallentato (più grave) e meno compresso ai giri alti
        c=dark*(rpm[i]/idle_src)**0.3;g=grp[cy][rng.integers(len(grp[cy]))]
        n=int(Lg/c);gi=np.interp(np.linspace(0,Lg-1,n),np.arange(Lg),g)
        L=ld[i];amp=cg[cy]*bg[b]*(0.5+0.8*L)*(1+0.2*min(q-1,4))*(1+0.1*rng.standard_normal())
        if L<0.15 and q>1.3:
            amp*=0.45+0.35*rng.random()
            if rng.random()<0.03:amp*=2.8   # scoppiettii in rilascio
        a=int(t+bco[b]*per)-n//2
        if 0<=a<N:yb[b][a:a+n]+=gi*amp;fire[a]+=amp
        t+=per*(1+(0.02/q**0.5)*rng.standard_normal());k+=1
    # due scarichi con timbro diverso
    y=lp1(yb[0][:N],2200)+lp1(yb[1][:N],1500)*1.1
    # cupo: più bassi, meno alti; roco: un po' di saturazione
    lo=lp1(y,220);y=y+lo*1.2;y=y-(y-lp1(y,2800))*0.6
    rms=np.sqrt((y**2).mean());y=np.tanh(y/rms*0.55)*rms/0.55
    hi=y-lp1(y,900);y=y+hi*(0.5*ld-0.3)
    nz=rng.standard_normal(N);asp=bp(nz,180,1600)*(0.3+0.7*lp1(fire,120)/(lp1(fire,120).max()+1e-9));q=rpm/idle
    w=rms*noise*0.5*np.clip((q-1.5)/4.5,0,1)**1.2*(0.3+0.7*ld)
    return y+asp/np.sqrt((asp**2).mean())*w
idP,redP=700,5400
rpmP,ldP=traj(idP,redP)
# avvio: motorino della mini un po' più grave, poi il V8 prende con una sgasata e si assesta
cr=mini_cr.copy();n2=int(len(cr)/0.86);cr=np.interp(np.linspace(0,len(cr)-1,n2),np.arange(len(cr)),cr);cr=lp1(cr,2500)
ts=np.linspace(0,3.2,int(3.2*SR));fl=idP*(0.55+1.2*np.exp(-((ts-0.45)/0.32)**2)+0.45*(1-np.exp(-ts/0.5)))
ldS=0.6*np.exp(-((ts-0.35)/0.25)**2)+0.05
catch=pulsesV8(G,T,idle,idP,fl,ldS,seed=21)
fi=int(0.08*SR);catch[:fi]*=np.linspace(0,1,fi)
gcr=np.sqrt((catch[int(0.3*SR):int(0.6*SR)]**2).mean())/np.sqrt((cr**2).mean())*0.45
start=join(cr*gcr,catch,0.07)
drive=pulsesV8(G,T,idle,idP,rpmP,ldP,seed=12)
full=join(start,drive,0.3)
enc(np.concatenate([np.zeros(int(0.6*SR)),full]),'/tmp/snd/Phoenix - V8 da scoppi.mp3')
print(len(full)/SR)

# ---- Phoenix v2: più roco (saturazione e raschio pulsato) e metallico (risonanze del tubo che "suonano") ----
from scipy.signal import lfilter,iirpeak
def metal(y,fire_env,ld,rng,qq=None):
    N=len(y);rms=np.sqrt((y**2).mean())
    # roco: saturazione più spinta, asimmetrica (armoniche pari come uno scarico che gracchia)
    d=y/rms*1.05;y2=(np.tanh(d+0.25)-np.tanh(0.25))*rms/1.05
    # raschio: rumore 900–3500 Hz acceso da ogni scoppio
    nz=rng.standard_normal(N);r=bp(nz,900,3500)*fire_env;y2=y2+r/np.sqrt((r**2).mean()+1e-12)*rms*0.32*(0.5+0.5*ld)*(0.3+0.7*np.clip((qq-1)/3,0,1))
    # metallico: risonanze strette del tubo e della marmitta, più un corto pettine (eco di 1,3 ms)
    m=np.zeros(N)
    for f,Q,g in [(820,18,0.5),(1650,22,0.55),(2480,26,0.45),(3350,30,0.3)]:
        b,a=iirpeak(f,Q,SR);m+=lfilter(b,a,y2)*g
    D=int(0.0013*SR);c=y2.copy();c[D:]+=0.45*y2[:-D]
    out=c*0.75+m*1.1
    return out/np.sqrt((out**2).mean())*rms
_orig=pulsesV8
def pulsesV8b(G,T,idle_src,idle,rpm,load,seed=11):
    rng=np.random.default_rng(seed+100);y=_orig(G,T,idle_src,idle,rpm,load,seed=seed,dark=0.78,noise=1.2)
    ld=lp1(load,8);N=len(rpm);per=SR/(rpm/60*4)
    # inviluppo degli scoppi ricostruito dalla cadenza (per il raschio)
    ph=np.cumsum(1/per)%1;fe=np.exp(-ph*6)
    return metal(y,fe,ld,rng,rpm/idle)
catch=pulsesV8b(G,T,idle,idP,fl,ldS,seed=21);catch[:fi]*=np.linspace(0,1,fi)
gcr=np.sqrt((catch[int(0.3*SR):int(0.6*SR)]**2).mean())/np.sqrt((cr**2).mean())*0.45
start=join(cr*gcr,catch,0.07);drive=pulsesV8b(G,T,idle,idP,rpmP,ldP,seed=12)
enc(np.concatenate([np.zeros(int(0.6*SR)),join(start,drive,0.3)]),'/tmp/snd/Phoenix - V8 da scoppi.mp3')

# ---- Phoenix v3: cupo e borbottante, niente ronzio metallico, scoppiettii veri in rilascio ----
def pulsesV8c(G,T,idle_src,idle,rpm,load,seed=11):
    rng=np.random.default_rng(seed);N=len(rpm);Lg=len(G[0]);ld=lp1(load,8)
    bank=[0,1,0,0,1,0,1,1];bg=[1.0,0.55]
    grp=[G[i::8] for i in range(8)];cg=1+0.2*rng.standard_normal(8)
    yb=[np.zeros(N+6*Lg),np.zeros(N+6*Lg)];t=0.0;k=0;pops=np.zeros(N+SR)
    while t<N-1:
        i=int(t);q=rpm[i]/idle;per=SR/(rpm[i]/60*4);cy=k%8;b=bank[cy]
        c=0.72*(rpm[i]/idle_src)**0.28;g=grp[cy][rng.integers(len(grp[cy]))]
        n=int(Lg/c);gi=np.interp(np.linspace(0,Lg-1,n),np.arange(Lg),g)
        L=ld[i]
        # borbottio: ai bassi giri gli scoppi sono molto irregolari in forza e tempo, ai giri alti si fanno regolari
        irr=np.clip(1.6-q*0.25,0.2,1.3)
        amp=cg[cy]*bg[b]*(0.5+0.8*L)*(1+0.2*min(q-1,4))*max(0.2,1+0.22*irr*rng.standard_normal())
        coast=L<0.15 and q>1.25
        if coast:amp*=0.4+0.3*rng.random()
        a=int(t)-n//2
        if 0<=a<N:yb[b][a:a+n]+=gi*amp
        # scoppiettii in rilascio: piccoli colpi dallo scarico, più fitti a metà giri
        if coast and rng.random()<0.06*min(1,(q-1.2)/2) and a>0:
            m=int(rng.uniform(0.012,0.03)*SR);tt=np.arange(m)/SR
            burst=rng.standard_normal(m)*np.exp(-tt/0.006)+np.sin(2*np.pi*rng.uniform(70,110)*tt)*np.exp(-tt/0.02)*1.6
            pops[a:a+m]+=burst*rng.uniform(0.6,1.6)
        t+=per*(1+0.035*irr*rng.standard_normal());k+=1
    y=lp1(yb[0][:N],1700)+lp1(yb[1][:N],1100)*1.25
    lo=lp1(y,180);y=y+lo*1.6;y=y-(y-lp1(y,2200))*0.75        # cupo
    rms=np.sqrt((y**2).mean());y=np.tanh(y/rms*0.7)*rms/0.7  # roco ma morbido
    hi=y-lp1(y,700);y=y+hi*(0.35*ld-0.3)
    p=bp(pops[:N],200,3200);p=p/(np.abs(p).max()+1e-9)*np.abs(y).max()*0.9
    # aspirazione grave, poca
    nz=rng.standard_normal(N);asp=bp(nz,150,1100);w=rms*0.45*np.clip((rpm/idle-1.5)/4.5,0,1)**1.3*(0.3+0.7*ld)
    return y+p+asp/np.sqrt((asp**2).mean())*w
catch=pulsesV8c(G,T,idle,idP,fl,ldS,seed=21);catch[:fi]*=np.linspace(0,1,fi)
gcr=np.sqrt((catch[int(0.3*SR):int(0.6*SR)]**2).mean())/np.sqrt((cr**2).mean())*0.45
start=join(cr*gcr,catch,0.07);drive=pulsesV8c(G,T,idle,idP,rpmP,ldP,seed=12)
enc(np.concatenate([np.zeros(int(0.6*SR)),join(start,drive,0.3)]),'/tmp/snd/Phoenix - V8 da scoppi.mp3')

# ---- V6 2.5 moderno, cupo e silenzioso (berlina) ----
def pulsesV6(G,T,idle_src,idle,rpm,load,seed=31):
    rng=np.random.default_rng(seed);N=len(rpm);Lg=len(G[0]);ld=lp1(load,6)
    bank=[0,1,0,1,0,1];bg=[1.0,0.9]              # V6 a 60°: scoppi regolari, bancate alternate
    grp=[G[i::6] for i in range(6)];cg=1+0.06*rng.standard_normal(6)
    yb=[np.zeros(N+6*Lg),np.zeros(N+6*Lg)];t=0.0;k=0
    while t<N-1:
        i=int(t);q=rpm[i]/idle;per=SR/(rpm[i]/60*3);cy=k%6;b=bank[cy]
        c=0.8*(rpm[i]/idle_src)**0.33;g=grp[cy][rng.integers(len(grp[cy]))]
        n=int(Lg/c);gi=np.interp(np.linspace(0,Lg-1,n),np.arange(Lg),g)
        L=ld[i];amp=cg[cy]*bg[b]*(0.55+0.6*L)*(1+0.15*min(q-1,5))*(1+0.05*rng.standard_normal())
        if L<0.15 and q>1.25:amp*=0.55+0.15*rng.random()   # rilascio pulito, senza scoppiettii
        a=int(t)-n//2
        if 0<=a<N:yb[b][a:a+n]+=gi*amp
        t+=per*(1+0.006*rng.standard_normal());k+=1
    y=lp1(yb[0][:N],1500)+lp1(yb[1][:N],1300)
    # marmitte moderne: tutto smorzato, bassi pieni ma morbidi, niente saturazione
    lo=lp1(y,160);y=y+lo*1.1;y=lp1(y,1600);y=y-(y-lp1(y,900))*0.4
    hi=y-lp1(y,600);y=y+hi*(0.3*ld-0.2)
    rms=np.sqrt((y**2).mean())
    # un filo di aspirazione e un ronzio meccanico leggero ai giri alti
    nz=rng.standard_normal(N);asp=bp(nz,200,1400);q=rpm/idle
    w=rms*0.25*np.clip((q-2)/5,0,1)**1.4*(0.3+0.7*ld)
    return y+asp/np.sqrt((asp**2).mean())*w
idV,redV=700,6200
rpmV,ldV=traj(idV,redV)
# avvio moderno: breve girata (berlina) e minimo che si assesta
tsV=np.linspace(0,2.2,int(2.2*SR));flV=idV*(0.6+0.75*np.exp(-((tsV-0.35)/0.3)**2)+0.4*(1-np.exp(-tsV/0.35)))
catchV=pulsesV6(G,T,idle,idV,flV,0.2*np.exp(-((tsV-0.3)/0.2)**2)+0.05,seed=41);catchV[:fi]*=np.linspace(0,1,fi)
crV=load('berlina',0.05,0.62);crV=lp1(crV,1800)
gV=np.sqrt((catchV[int(0.3*SR):int(0.6*SR)]**2).mean())/np.sqrt((crV**2).mean())*0.5
startV=join(crV*gV,catchV,0.06);driveV=pulsesV6(G,T,idle,idV,rpmV,ldV,seed=32)
y=join(startV,driveV,0.3);y=y/np.sqrt((y**2).mean())*0.12*0.7   # più silenzioso degli altri
y=np.concatenate([np.zeros(int(0.6*SR)),y])
subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-b:a','160k','/tmp/snd/Berlina V6 2.5 moderna.mp3'],input=(np.clip(y,-1,1)*32767).astype(np.int16).tobytes())

# ---- Diesel turbo anni '90 (4 cilindri 2.5, furgone/camion leggero) ----
def pulsesDiesel(G,T,idle_src,idle,rpm,load,seed=51):
    rng=np.random.default_rng(seed);N=len(rpm);Lg=len(G[0]);ld=lp1(load,4)
    grp=[G[i::4] for i in range(4)];cg=1+0.05*rng.standard_normal(4);co=0.008*rng.standard_normal(4)
    y=np.zeros(N+6*Lg);kn=np.zeros(N+SR);t=0.0;k=0
    while t<N-1:
        i=int(t);q=rpm[i]/idle;per=SR/(rpm[i]/60*2);cy=k%4
        c=0.85*(rpm[i]/idle_src)**0.35;g=grp[cy][rng.integers(len(grp[cy]))]
        n=int(Lg/c);gi=np.interp(np.linspace(0,Lg-1,n),np.arange(Lg),g)
        L=ld[i];irr=np.clip(1.5-q*0.3,0.15,1.0);amp=cg[cy]*(0.65+0.5*L)*(1+0.12*min(q-1,4))*max(0.4,1+0.14*irr*rng.standard_normal())   # borbottio ai bassi giri
        if L<0.15 and q>1.25:amp*=0.45+0.2*rng.random()
        a=int(t+co[cy]*per)-n//2
        if 0<=a<N:y[a:a+n]+=gi*amp
        # il "toc" del diesel: colpo secco di combustione a ogni scoppio, più forte a freddo/al minimo e sotto sforzo
        m=int(0.004*SR);tt=np.arange(m)/SR;kk=int(t)
        if kk+m<len(kn):kn[kk:kk+m]+=rng.standard_normal(m)*np.exp(-tt/0.0008)*cg[cy]*(0.7+0.5*L+0.4*max(0,2-q))*(1+0.25*rng.standard_normal())
        t+=per*(1+0.016*irr*rng.standard_normal());k+=1
    y=y[:N];y=lp1(lp1(y,850),1100);lo=lp1(y,110);y=y+lo*0.6;rms=np.sqrt((y**2).mean())   # niente saturazione: è lei che 'pernacchiava'
    hi=y-lp1(y,600);y=y+hi*(0.2*ld-0.3)
    # ticchettio: banda 1,2–5 kHz, con una risonanza metallica del blocco motore
    knb=bp(kn[:N],1200,5000);b,a=iirpeak(2700,8,SR);knb=knb+lfilter(b,a,knb)*0.6
    knb=knb/np.sqrt((knb**2).mean())*rms*0.5
    # turbo: fischio che sale con la pressione; quando si molla il gas, un soffio
    q=rpm/idle;boost=lp1(np.clip(ld*(q-1.4)/2.2,0,1),1.2)
    fT=2600+4200*boost;ph=np.cumsum(2*np.pi*fT/SR);wh=np.sin(ph)*(0.6+0.4*rng.standard_normal(N)*0.3)
    wh=wh*rms*0.18*boost**1.5
    dl=np.clip(-np.gradient(lp1(ld,20))*SR*0.25,0,1)*np.clip(boost*3,0,1);sw=bp(rng.standard_normal(N),900,5000)*lp1(dl,15)
    sw=sw/np.sqrt((sw**2).mean()+1e-12)*rms*0.5*(np.abs(sw).max()>0)
    nz=bp(rng.standard_normal(N),250,1800);w=rms*0.35*np.clip((q-1.5)/3.5,0,1)**1.2*(0.3+0.7*ld)
    return y+0*knb+wh+sw*lp1(dl,15)/(lp1(dl,15).max()+1e-9)+nz/np.sqrt((nz**2).mean())*w
idD,redD=780,4400
rpmD,ldD=traj(idD,redD,1.0)
# avvio: girata breve di motorino (diesel già preriscaldato), parte con un rombo e il ticchettio forte
tsD=np.linspace(0,1.9,int(1.9*SR));flD=idD*(0.55+0.55*np.exp(-((tsD-0.3)/0.25)**2)+0.45*(1-np.exp(-tsD/0.3)))
catchD=pulsesDiesel(G,T,idle,idD,flD,0.3*np.exp(-((tsD-0.25)/0.2)**2)+0.05,seed=61);catchD[:fi]*=np.linspace(0,1,fi)
crD=load('mini',1.25,1.95);crD=np.interp(np.linspace(0,len(crD)-1,int(len(crD)/0.8)),np.arange(len(crD)),crD);crD=lp1(crD,2200)
gD=np.sqrt((catchD[int(0.3*SR):int(0.6*SR)]**2).mean())/np.sqrt((crD**2).mean())*0.5
startD=join(crD*gD,catchD,0.06);driveD=pulsesDiesel(G,T,idle,idD,rpmD,ldD,seed=52)
enc(np.concatenate([np.zeros(int(0.6*SR)),join(startD,driveD,0.3)]),'/tmp/snd/Furgone diesel anni 90.mp3')

# ---- Autobus urbano: 6 cilindri in linea diesel ~10 L, anni '90-2000, cambio automatico ----
def pulsesBus(G,T,idle_src,idle,rpm,load,seed=71):
    rng=np.random.default_rng(seed);N=len(rpm);Lg=len(G[0]);ld=lp1(load,3)
    grp=[G[i::6] for i in range(6)];cg=1+0.05*rng.standard_normal(6)
    y=np.zeros(N+8*Lg);t=0.0;k=0
    while t<N-1:
        i=int(t);q=rpm[i]/idle;per=SR/(rpm[i]/60*3);cy=k%6
        c=0.55*(rpm[i]/idle_src)**0.3;g=grp[cy][rng.integers(len(grp[cy]))]   # scoppi molto rallentati: cilindri enormi
        n=int(Lg/c);gi=np.interp(np.linspace(0,Lg-1,n),np.arange(Lg),g)
        irr=np.clip(1.4-q*0.35,0.1,0.8);L=ld[i]
        amp=cg[cy]*(0.7+0.45*L)*(1+0.1*min(q-1,3))*max(0.5,1+0.1*irr*rng.standard_normal())
        if L<0.15 and q>1.2:amp*=0.5+0.15*rng.random()
        a=int(t)-n//2
        if 0<=a<N:y[a:a+n]+=gi*amp
        t+=per*(1+0.01*irr*rng.standard_normal());k+=1
    y=y[:N];y=lp1(lp1(y,650),900);lo=lp1(y,90);y=y+lo*0.9;rms=np.sqrt((y**2).mean())
    hi=y-lp1(y,450);y=y+hi*(0.25*ld-0.3)
    q=rpm/idle
    # cambio automatico: lamento della trasmissione che segue i giri, leggero
    fW=rpm/60*9.0;ph=np.cumsum(2*np.pi*fW/SR);wh=(np.sin(ph)+0.4*np.sin(2*ph))*rms*0.06*(0.4+0.6*ld)*np.clip(q-0.9,0,1)
    # turbo grave, fischio basso e morbido
    boost=lp1(np.clip(ld*(q-1.3)/1.8,0,1),0.8);fT=1800+2200*boost;tb=np.sin(np.cumsum(2*np.pi*fT/SR))*rms*0.07*boost**1.5
    # ventola del radiatore e rombo del vano motore
    nz=bp(rng.standard_normal(N),120,900);w=rms*0.4*(0.4+0.6*np.clip((q-1)/2.5,0,1))
    return y+wh+tb+nz/np.sqrt((nz**2).mean())*w
def trajBus(idle,red):
    ev=[]
    def hold(r,d,l):n=int(d*SR);ev.append((np.full(n,r),np.full(n,l)))
    def ramp(r0,r1,d,l0,l1,p=1):n=int(d*SR);u=np.linspace(0,1,n)**p;ev.append((r0+(r1-r0)*u,l0+(l1-l0)*np.linspace(0,1,n)))
    hold(idle,3,0.05);ramp(idle,idle*1.3,0.6,0.05,0.9)
    for g in range(3):   # automatico: cambiate morbide, il gas non si stacca del tutto
        ramp(red*(0.55 if g else 0.34)+0,red*0.9,3.2,0.9,0.9);ramp(red*0.9,red*0.6,1.1,0.45,0.6)
    ramp(red*0.6,red*0.8,3,0.9,0.9);ramp(red*0.8,idle*1.2,4,0,0,0.8);hold(idle,3,0.05)
    return np.concatenate([e[0] for e in ev]),np.concatenate([e[1] for e in ev])
idB,redB=600,2300
rpmB,ldB=trajBus(idB,redB)
# avvio: motorino pesante e lento, poi il 6 cilindri prende
tsB=np.linspace(0,2.0,int(2.0*SR));flB=idB*(0.5+0.5*np.exp(-((tsB-0.35)/0.3)**2)+0.5*(1-np.exp(-tsB/0.4)))
catchB=pulsesBus(G,T,idle,idB,flB,0.25*np.exp(-((tsB-0.3)/0.25)**2)+0.05,seed=81);catchB[:fi]*=np.linspace(0,1,fi)
crB=load('mini',1.25,1.95);crB=np.interp(np.linspace(0,len(crB)-1,int(len(crB)/0.62)),np.arange(len(crB)),crB);crB=lp1(crB,1500)
gB=np.sqrt((catchB[int(0.3*SR):int(0.6*SR)]**2).mean())/np.sqrt((crB**2).mean())*0.5
startB=join(crB*gB,catchB,0.08);driveB=pulsesBus(G,T,idle,idB,rpmB,ldB,seed=72)
# fermata: sfiato dei freni ad aria alla fine
hiss=bp(np.random.default_rng(3).standard_normal(int(1.2*SR)),1500,9000)*np.exp(-np.linspace(0,1.2,int(1.2*SR))/0.35)
y=join(startB,driveB,0.3);hs=np.zeros_like(y);p0=len(y)-int(2.6*SR);hs[p0:p0+len(hiss)]=hiss/np.sqrt((hiss**2).mean())*np.sqrt((y**2).mean())*0.5
enc(np.concatenate([np.zeros(int(0.6*SR)),y+hs]),'/tmp/snd/Autobus diesel.mp3')

# ---- V8 parametrico: Phoenix senza fruscio, Fairheaven SW morbida ----
def pulsesV8p(G,T,idle_src,idle,rpm,load,seed=11,dark=0.72,bg1=0.55,irrK=1.0,lp0=1700,lp1_=1100,hcF=2200,hcK=0.75,sat=0.7,popP=0.06,popLP=1400,popN=0.35,asp=0.12,aspHi=700,fin=2400,lo=1.6):
    rng=np.random.default_rng(seed);N=len(rpm);Lg=len(G[0]);ld=lp1(load,8)
    bank=[0,1,0,0,1,0,1,1];bg=[1.0,bg1];grp=[G[i::8] for i in range(8)];cg=1+0.2*irrK*rng.standard_normal(8)
    yb=[np.zeros(N+6*Lg),np.zeros(N+6*Lg)];t=0.0;k=0;pops=np.zeros(N+SR)
    while t<N-1:
        i=int(t);q=rpm[i]/idle;per=SR/(rpm[i]/60*4);cy=k%8;b=bank[cy]
        c=dark*(rpm[i]/idle_src)**0.28;g=grp[cy][rng.integers(len(grp[cy]))]
        n=int(Lg/c);gi=np.interp(np.linspace(0,Lg-1,n),np.arange(Lg),g);L=ld[i]
        irr=np.clip(1.6-q*0.25,0.2,1.3)*irrK
        amp=cg[cy]*bg[b]*(0.5+0.8*L)*(1+0.2*min(q-1,4))*max(0.2,1+0.22*irr*rng.standard_normal())
        coast=L<0.15 and q>1.25
        if coast:amp*=0.4+0.3*rng.random()
        a=int(t)-n//2
        if 0<=a<N:yb[b][a:a+n]+=gi*amp
        if coast and rng.random()<popP*min(1,(q-1.2)/2) and a>0:
            m=int(rng.uniform(0.015,0.035)*SR);tt=np.arange(m)/SR
            burst=rng.standard_normal(m)*np.exp(-tt/0.005)*popN+np.sin(2*np.pi*rng.uniform(60,95)*tt)*np.exp(-tt/0.025)*1.8
            pops[a:a+m]+=burst*rng.uniform(0.6,1.6)
        t+=per*(1+0.035*irr*rng.standard_normal());k+=1
    y=lp1(yb[0][:N],lp0)+lp1(yb[1][:N],lp1_)*1.25
    l=lp1(y,180);y=y+l*lo;y=y-(y-lp1(y,hcF))*hcK
    rms=np.sqrt((y**2).mean());y=np.tanh(y/rms*sat)*rms/sat
    hi=y-lp1(y,700);y=y+hi*(0.3*ld-0.3)
    p=bp(pops[:N],60,popLP);p=p/(np.abs(p).max()+1e-9)*np.abs(y).max()*0.85 if popP>0 else 0
    nz=rng.standard_normal(N);a2=bp(nz,120,aspHi);w=rms*asp*np.clip((rpm/idle-1.5)/4.5,0,1)**1.3*(0.3+0.7*ld)
    y=y+p+a2/np.sqrt((a2**2).mean())*w
    return lp1(lp1(y,fin),fin*1.4)      # niente aria in alto: è da lì che veniva il fruscio
# Phoenix: stesso carattere, senza sibilo
catch=pulsesV8p(G,T,idle,idP,fl,ldS,seed=21);catch[:fi]*=np.linspace(0,1,fi)
gcr=np.sqrt((catch[int(0.3*SR):int(0.6*SR)]**2).mean())/np.sqrt((lp1(cr,1800)**2).mean())*0.45
start=join(lp1(cr,1800)*gcr,catch,0.07);drive=pulsesV8p(G,T,idle,idP,rpmP,ldP,seed=12)
enc(np.concatenate([np.zeros(int(0.6*SR)),join(start,drive,0.3)]),'/tmp/snd/Phoenix - V8 senza fruscio.mp3')
# Fairheaven SW: V8 5.0 anni '80, morbido, pigro, ovattato, borbottio leggero
idF,redF=620,4600;rpmF,ldF=traj(idF,redF,0.5)
kw=dict(dark=0.68,bg1=0.78,irrK=0.55,lp0=1300,lp1_=950,hcF=1800,hcK=0.8,sat=0.5,popP=0.0,asp=0.08,aspHi=600,fin=2000,lo=1.3)
tsF=np.linspace(0,2.0,int(2.0*SR));flF=idF*(0.55+0.7*np.exp(-((tsF-0.4)/0.3)**2)+0.45*(1-np.exp(-tsF/0.45)))
catchF=pulsesV8p(G,T,idle,idF,flF,0.3*np.exp(-((tsF-0.35)/0.25)**2)+0.05,seed=91,**kw);catchF[:fi]*=np.linspace(0,1,fi)
crF=load('station',0.05,0.55);crF=lp1(crF,1800)
gF=np.sqrt((catchF[int(0.3*SR):int(0.6*SR)]**2).mean())/np.sqrt((crF**2).mean())*0.5
startF=join(crF*gF,catchF,0.06);driveF=pulsesV8p(G,T,idle,idF,rpmF,ldF,seed=92,**kw)
y=join(startF,driveF,0.3);y=y/np.sqrt((y**2).mean())*0.12*0.85;y=np.concatenate([np.zeros(int(0.6*SR)),y])
subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-b:a','160k','/tmp/snd/Fairheaven - V8 morbido.mp3'],input=(np.clip(np.tanh(y*1.4)/1.4*1.05,-1,1)*32767).astype(np.int16).tobytes())

# ---- Phoenix "muscle car": minimo che galoppa (albero a camme spinto), petto, ruggito sotto sforzo, scoppi in rilascio ----
def muscle(rpm,load,seed):
    t=np.arange(len(rpm))/SR;q=rpm/idP;idl=np.clip(1.8-q*0.6,0,1)
    rpmW=rpm*(1+0.05*idl*np.sin(2*np.pi*1.25*t)+0.02*idl*np.sin(2*np.pi*2.9*t+1))   # galoppo del minimo
    y=pulsesV8p(G,T,idle,idP,rpmW,load,seed=seed,dark=0.7,bg1=0.42,irrK=1.45,lp0=1900,lp1_=1150,hcF=2400,hcK=0.65,sat=1.05,popP=0.09,popLP=1100,popN=0.25,asp=0.1,aspHi=650,fin=2700,lo=1.9)
    b,a=iirpeak(420,1.2,SR);y=y+lfilter(b,a,y)*0.9          # "petto": medio-bassi pieni
    ld=lp1(load,6);b,a=iirpeak(1300,1.5,SR);y=y+lfilter(b,a,y)*0.45*ld   # ruggito sotto sforzo
    return lp1(y,3000)
catch=muscle(fl,ldS,21);catch[:fi]*=np.linspace(0,1,fi)
gcr=np.sqrt((catch[int(0.3*SR):int(0.6*SR)]**2).mean())/np.sqrt((lp1(cr,1800)**2).mean())*0.45
start=join(lp1(cr,1800)*gcr,catch,0.07);drive=muscle(rpmP,ldP,12)
enc(np.concatenate([np.zeros(int(0.6*SR)),join(start,drive,0.3)]),'/tmp/snd/Phoenix - muscle car.mp3')

# ---- Phoenix muscle car v2: niente "scatola" (via il picco a 420 Hz), alti aperti ma senza fruscio (il rumore resta filtrato a parte) ----
def muscle2(rpm,load,seed):
    t=np.arange(len(rpm))/SR;q=rpm/idP;idl=np.clip(1.8-q*0.6,0,1)
    rpmW=rpm*(1+0.05*idl*np.sin(2*np.pi*1.25*t)+0.02*idl*np.sin(2*np.pi*2.9*t+1))
    y=pulsesV8p(G,T,idle,idP,rpmW,load,seed=seed,dark=0.74,bg1=0.42,irrK=1.45,lp0=3200,lp1_=2200,hcF=4500,hcK=0.35,sat=1.0,popP=0.09,popLP=1100,popN=0.2,asp=0.06,aspHi=600,fin=7500,lo=1.0)
    lo=lp1(y,140);y=y+lo*1.2                                   # bassi profondi invece dei medi "a scatola"
    m=lp1(y,600)-lp1(y,250);y=y-m*0.35                          # un po' meno 250–600 Hz: è lì il suono di cartone
    ld=lp1(load,6);pr=lp1(y,3500)-lp1(y,1500);y=y+pr*0.5*ld     # presenza sotto sforzo (armoniche, non rumore)
    return y
catch=muscle2(fl,ldS,21);catch[:fi]*=np.linspace(0,1,fi)
gcr=np.sqrt((catch[int(0.3*SR):int(0.6*SR)]**2).mean())/np.sqrt((lp1(cr,2500)**2).mean())*0.45
start=join(lp1(cr,2500)*gcr,catch,0.07);drive=muscle2(rpmP,ldP,12)
enc(np.concatenate([np.zeros(int(0.6*SR)),join(start,drive,0.3)]),'/tmp/snd/Phoenix - muscle car.mp3')
