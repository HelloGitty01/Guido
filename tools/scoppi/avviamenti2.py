import json
src=open('starts.py').read().split("D={}")[0]
src=src.replace("'def pulsesDiesel']","'def pulsesDiesel','def pulsesV8p','def muscle2']")
exec(src)
idP=700
C=json.load(open('/tmp/cal/consts.json'));D={}
mini_cr=load('mini',1.15,2.12)
cr=mini_cr.copy();n2=int(len(cr)/0.86);cr=np.interp(np.linspace(0,len(cr)-1,n2),np.arange(len(cr)),cr)
ts=np.linspace(0,1.85,int(1.85*SR));fl=idP*(0.55+1.2*np.exp(-((ts-0.45)/0.32)**2)+0.45*(1-np.exp(-ts/0.5)));ldS=0.6*np.exp(-((ts-0.35)/0.25)**2)+0.05
catch=muscle2(fl,ldS,21);catch[:fi]*=np.linspace(0,1,fi)
gcr=np.sqrt((catch[int(0.3*SR):int(0.6*SR)]**2).mean())/np.sqrt((lp1(cr,2500)**2).mean())*0.45
D['mc']=fin(join(lp1(cr,2500)*gcr,catch,0.07),C['mc']['idle'],'phoenix')
idF=620;kw=dict(dark=0.68,bg1=0.78,irrK=0.55,lp0=1300,lp1_=950,hcF=1800,hcK=0.8,sat=0.5,popP=0.0,asp=0.08,aspHi=600,fin=2000,lo=1.3)
tsF=np.linspace(0,2.0,int(2.0*SR));flF=idF*(0.55+0.7*np.exp(-((tsF-0.4)/0.3)**2)+0.45*(1-np.exp(-tsF/0.45)))
catchF=pulsesV8p(G,T,idle,idF,flF,0.3*np.exp(-((tsF-0.35)/0.25)**2)+0.05,seed=91,**kw);catchF[:fi]*=np.linspace(0,1,fi)
crF=lp1(load('station',0.05,0.55),1800);gF=np.sqrt((catchF[int(0.3*SR):int(0.6*SR)]**2).mean())/np.sqrt((crF**2).mean())*0.5
D['fh']=fin(join(crF*gF,catchF,0.06),C['fh']['idle'],'fairheaven')
print(D)
