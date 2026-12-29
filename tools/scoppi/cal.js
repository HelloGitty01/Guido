const fs=require('fs');const {Eng}=require('../../js/scoppi_worklet.js');
const SR=44100,raw=fs.readFileSync('../../snd/scoppi.bin'),n=96,len=1776,G=[];
for(let i=0;i<n;i++){const a=new Float32Array(len);for(let j=0;j<len;j++)a[j]=raw.readInt16LE((i*len+j)*2)/32767*0.1992861;G.push(a);}
function traj(idle,red,sh){const R=[],Ld=[];const hold=(r,d,l)=>{for(let i=0;i<d*SR;i++){R.push(r);Ld.push(l);}};
  const ramp=(r0,r1,d,l0,l1,p=1)=>{const N=Math.round(d*SR);for(let i=0;i<N;i++){const u=Math.pow(i/N,p);R.push(r0+(r1-r0)*u);Ld.push(l0+(l1-l0)*i/N);}};
  hold(idle,2.5,0.05);ramp(idle,idle*1.4,0.35,0.05,1);ramp(idle*1.4,red*0.92,2.6,1,1,0.8);ramp(red*0.92,red*0.6,sh,0,0.3);ramp(red*0.6,red*0.92,3.4,1,1);
  ramp(red*0.92,red*0.66,sh+0.05,0,0.3);ramp(red*0.66,red*0.88,4,1,1);ramp(red*0.88,idle*1.9,5,0,0,0.7);ramp(idle*1.9,idle,1.2,0,0.05);hold(idle,2,0.05);return[R,Ld];}
function trajBus(idle,red){const R=[],Ld=[];const hold=(r,d,l)=>{for(let i=0;i<d*SR;i++){R.push(r);Ld.push(l);}};const ramp=(r0,r1,d,l0,l1,p=1)=>{const N=Math.round(d*SR);for(let i=0;i<N;i++){const u=Math.pow(i/N,p);R.push(r0+(r1-r0)*u);Ld.push(l0+(l1-l0)*i/N);}};
  hold(idle,3,0.05);ramp(idle,idle*1.3,0.6,0.05,0.9);for(let g=0;g<3;g++){ramp(red*(g?0.55:0.34),red*0.9,3.2,0.9,0.9);ramp(red*0.9,red*0.6,1.1,0.45,0.6);}ramp(red*0.6,red*0.8,3,0.9,0.9);ramp(red*0.8,idle*1.2,4,0,0,0.8);hold(idle,3,0.05);return[R,Ld];}
const CARS={l4:[850,6200,0.35,0.48],v8:[700,5400,0.35,0.48],v6:[750,6500,0.35,0.48*0.7],d4:[780,4400,1.0,0.48],b6:[600,2300,1,0.48],mc:[700,5400,0.35,0.48],fh:[620,4600,0.5,0.48*0.85]};
const out={};
for(const p in CARS){const[idle,red,sh,tgt]=CARS[p],[R,Ld]=p==='b6'?trajBus(idle,red):traj(idle,red,sh);
  const run=(C,cal,save)=>{const e=new Eng(p,idle,SR,12345,C);e.setGrains(G,22050);e.rpm=idle;if(cal)e.calib={};let s2=0,si=0,ni=0;const y=save?new Float32Array(R.length):null;
    for(let i=0;i<R.length;i++){e.tRpm=R[i];e.tLd=Ld[i];const v=e.sample();s2+=v*v;if(i>0.5*SR&&i<2.4*SR){si+=v*v;ni++;}if(y)y[i]=v;}
    return{c:e.calib,rms:Math.sqrt(s2/R.length),idle:Math.sqrt(si/ni),y};};
  const a=run({},true),c=a.c,N=c.N,rm=k=>Math.sqrt(c[k]/N),C={};
  if(p==='l4'){C.gy=rm('gy');C.pul=c.pulM;C.asp=rm('asp');C.mec=rm('mec');}
  if(p==='v8'||p==='mc'||p==='fh'){C.rms=rm('rms');C.asp=rm('asp');}
  if(p==='v6'){C.rms=rm('rms');C.asp=rm('asp');}
  if(p==='b6'){C.rms=rm('rms');C.asp=rm('asp');}
  if(p==='d4'){C.rms=rm('rms');C.asp=rm('asp');C.sw=rm('sw');C.swe=1/(c.sweM||1);}
  if(p==='v8'){const b=run(C,true);C.popK=b.c.yvM*0.9/(b.c.popM||1);}
  if(p==='mc'){const b=run(C,true);C.popK=b.c.yvM*0.85/(b.c.popM||1);}
  const b=run(C,false);C.out=tgt/b.rms;const f=run(C,false,true);
  out[p]={C,idle:f.idle,rms:f.rms};fs.writeFileSync('/tmp/cal/'+p+'.f32',Buffer.from(f.y.buffer));
  console.log(p,JSON.stringify(out[p]));}
fs.writeFileSync('/tmp/cal/consts.json',JSON.stringify(out));
