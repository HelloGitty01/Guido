// (v260) Motore a scoppi: ogni accensione di un cilindro fa suonare uno "scoppio" vero, ritagliato da una registrazione
// del minimo. Gli scoppi si ripetono alla cadenza dei giri, quindi il tono sale senza deformare il timbro.
// Profili: l4 (Lasley), v8 (Phoenix), v6 (Carter, taxi), d4 (furgoni diesel). I numeri ricalcano le anteprime approvate.
const PROF={
  l4:{cyl:4,fpr:2,src:744,cE:0.38,cK:1,cyg:0.12,cyo:0.03,bank:[0,0,0,0],bg:[1,1],
      a0:0.45,a1:0.75,aq:0.22,aqm:3,aj:0.08,coastL:0.15,coastQ:1.3,ca:0.5,cr:0.3,popP:0,blip:0.015,tj:0.012,tjq:true,ldF:8,
      post:'l4',noise:1.8},
  v8:{cyl:8,fpr:4,src:744,cE:0.28,cK:0.72,cyg:0.2,cyo:0,bank:[0,1,0,0,1,0,1,1],bg:[1,0.55],
      a0:0.5,a1:0.8,aq:0.2,aqm:4,aj:0.22,irr:true,coastL:0.15,coastQ:1.25,ca:0.4,cr:0.3,popP:0.06,blip:0,tj:0.035,ldF:8,post:'v8'},
  v6:{cyl:6,fpr:3,src:744,cE:0.33,cK:0.8,cyg:0.06,cyo:0,bank:[0,1,0,1,0,1],bg:[1,0.9],
      a0:0.55,a1:0.6,aq:0.15,aqm:5,aj:0.05,coastL:0.15,coastQ:1.25,ca:0.55,cr:0.15,popP:0,blip:0,tj:0.006,ldF:6,post:'v6'},
  d4:{cyl:4,fpr:2,src:744,cE:0.35,cK:0.85,cyg:0.05,cyo:0.008,bank:[0,0,0,0],bg:[1,1],
      a0:0.65,a1:0.5,aq:0.12,aqm:4,aj:0.14,irrD:true,coastL:0.15,coastQ:1.25,ca:0.45,cr:0.2,popP:0,blip:0,tj:0.016,ldF:4,post:'d4'},
  mc:{cyl:8,fpr:4,src:744,cE:0.28,cK:0.74,cyg:0.2*1.45,cyo:0,bank:[0,1,0,0,1,0,1,1],bg:[1,0.42],a0:0.5,a1:0.8,aq:0.2,aqm:4,aj:0.22,irr:true,irrK:1.45,
      coastL:0.15,coastQ:1.25,ca:0.4,cr:0.3,popP:0.09,blip:0,tj:0.035,ldF:8,post:'v8p',wob:true,
      V:{lp0:3200,lp1:2200,hcF:4500,hcK:0.35,lo:1.0,sat:1.0,popLP:1100,popN:0.2,asp:0.06,aspHi:600,fin:7500,lo2:1.2,mid:0.35,pres:0.5}},
  fh:{cyl:8,fpr:4,src:744,cE:0.28,cK:0.68,cyg:0.2*0.55,cyo:0,bank:[0,1,0,0,1,0,1,1],bg:[1,0.78],a0:0.5,a1:0.8,aq:0.2,aqm:4,aj:0.22,irr:true,irrK:0.55,
      coastL:0.15,coastQ:1.25,ca:0.4,cr:0.3,popP:0,blip:0,tj:0.035,ldF:8,post:'v8p',
      V:{lp0:1300,lp1:950,hcF:1800,hcK:0.8,lo:1.3,sat:0.5,popLP:1400,popN:0.35,asp:0.08,aspHi:600,fin:2000,lo2:0,mid:0,pres:0}},
  b6:{cyl:6,fpr:3,src:744,cE:0.3,cK:0.55,cyg:0.05,cyo:0,bank:[0,0,0,0,0,0],bg:[1,1],
      a0:0.7,a1:0.45,aq:0.1,aqm:3,aj:0.1,irrB:true,coastL:0.15,coastQ:1.2,ca:0.5,cr:0.15,popP:0,blip:0,tj:0.01,ldF:3,post:'b6'}};
class LP{constructor(f,sr){this.a=Math.exp(-2*Math.PI*f/sr);this.z=0;}s(x){this.z=(1-this.a)*x+this.a*this.z;return this.z;}}
class PK{constructor(f,Q,sr){const w=2*Math.PI*f/sr,al=Math.sin(w)/(2*Q),a0=1+al;this.b0=al/a0;this.b2=-al/a0;this.a1=-2*Math.cos(w)/a0;this.a2=(1-al)/a0;this.x1=this.x2=this.y1=this.y2=0;}
  s(x){const y=this.b0*x+this.b2*this.x2-this.a1*this.y1-this.a2*this.y2;this.x2=this.x1;this.x1=x;this.y2=this.y1;this.y1=y;return y;}}
class Eng{
  constructor(prof,idle,sr,seed,C){const P=this.P=PROF[prof];this.idle=idle;this.sr=sr;this.C=C||{};this.s=seed>>>0||1;this.G=null;
    this.cg=[];this.co=[];for(let i=0;i<P.cyl;i++){this.cg.push(1+P.cyg*this.n());this.co.push(P.cyo*this.n());}
    this.v=[];this.next=0;this.k=0;this.rpm=0;this.ld=0;this.tRpm=0;this.tLd=0;this.on=0;
    this.ldA=Math.exp(-2*Math.PI*P.ldF/sr);
    const L=f=>new LP(f,sr);this.f={};const F=this.f;
    if(P.post==='l4'){F.h=L(1200);F.pul=L(180);F.a1=L(350);F.a2=L(2600);F.m1=L(2500);F.m2=L(7000);}
    if(P.post==='v8'){F.b0=L(1700);F.b1=L(1100);F.lo=L(180);F.hc=L(2200);F.h=L(700);F.p1=L(200);F.p2=L(3200);F.a1=L(150);F.a2=L(1100);}
    if(P.post==='v6'){F.b0=L(1500);F.b1=L(1300);F.lo=L(160);F.e=L(1600);F.hc=L(900);F.h=L(600);F.a1=L(200);F.a2=L(1400);}
    if(P.post==='d4'){F.b0=L(850);F.b0b=L(1100);F.lo=L(110);F.h=L(600);F.k1=L(1200);F.k2=L(5000);F.kp=new PK(2700,8,sr);F.a1=L(250);F.a2=L(1800);
      F.bst=L(1.2);F.dl=L(20);F.sw1=L(900);F.sw2=L(5000);F.swe=L(15);this.ph=0;this.ldPrev=0;}
    if(P.post==='v8p'){const V=P.V;F.b0=L(V.lp0);F.b1=L(V.lp1);F.lo=L(180);F.hc=L(V.hcF);F.h=L(700);F.p1=L(60);F.p2=L(V.popLP);F.a1=L(120);F.a2=L(V.aspHi);
      F.f1=L(V.fin);F.f2=L(V.fin*1.4);F.l2=L(140);F.m1=L(250);F.m2=L(600);F.r1=L(1500);F.r2=L(3500);this.wt=0;}
    if(P.post==='b6'){F.b0=L(650);F.b0b=L(900);F.lo=L(90);F.h=L(450);F.bst=L(0.8);F.n1=L(120);F.n2=L(900);this.ph=0;this.ph2=0;}
    this.calib=null;}
  cs(n,x){const c=this.calib;if(!c)return;c[n]=(c[n]||0)+x*x;c[n+'M']=Math.max(c[n+'M']||0,Math.abs(x));}
  r(){let x=this.s;x^=x<<13;x^=x>>>17;x^=x<<5;this.s=x>>>0;return this.s/4294967296;}
  n(){const u=Math.max(1e-9,this.r()),v=this.r();return Math.sqrt(-2*Math.log(u))*Math.cos(6.283185307*v);}
  setGrains(G,gsr){this.G=G;this.gsr=gsr;this.grp=[];for(let c=0;c<this.P.cyl;c++){const a=[];for(let i=c;i<G.length;i+=this.P.cyl)a.push(G[i]);this.grp.push(a);}}
  fire(){const P=this.P,q=this.rpm/this.idle,cy=this.k%P.cyl,b=P.bank[cy],L=this.ld;
    const c=P.cK*Math.pow(this.rpm/P.src,P.cE),g=this.grp[cy][(this.r()*this.grp[cy].length)|0];
    let amp=this.cg[cy]*P.bg[b]*(P.a0+P.a1*L)*(1+P.aq*Math.min(q-1,P.aqm));
    const irr=(P.irrK||1)*(P.irrB?Math.min(0.8,Math.max(0.1,1.4-q*0.35)):P.irr?Math.min(1.3,Math.max(0.2,1.6-q*0.25)):P.irrD?Math.min(1,Math.max(0.15,1.5-q*0.3)):1);
    amp*=P.irrB?Math.max(0.5,1+P.aj*irr*this.n()):P.irr?Math.max(0.2,1+P.aj*irr*this.n()):P.irrD?Math.max(0.4,1+P.aj*irr*this.n()):(1+P.aj*this.n());
    const coast=L<P.coastL&&q>P.coastQ;
    if(coast){amp*=P.ca+P.cr*this.r();if(P.blip&&this.r()<P.blip)amp*=2.5;}
    this.v.push({g,pos:0,step:c*this.gsr/this.sr,amp,b,d:Math.max(0,Math.round((this.co[cy]+0.04)*this.per))});
    if(P.popP&&coast&&this.r()<P.popP*Math.min(1,(q-1.2)/2)){const m=Math.round((P.V?0.015+0.02*this.r():0.012+0.018*this.r())*this.sr);
      this.v.push({pop:1,i:0,m,amp:0.6+this.r(),f:P.V?60+35*this.r():70+40*this.r()});}
    if(P.knock)this.v.push({kn:1,i:0,m:Math.round(0.004*this.sr),amp:this.cg[cy]*(0.7+0.5*L+0.4*Math.max(0,2-q))*(1+0.25*this.n())});
    this.fireAmp=amp;
    this.next+=this.per*(1+(P.tjq?P.tj/Math.sqrt(Math.max(q,0.3)):(P.irr||P.irrD||P.irrB)?P.tj*irr:P.tj)*this.n());this.k++;}
  sample(){const P=this.P,F=this.f,C=this.C;
    this.rpm+=(this.tRpm-this.rpm)*0.002;this.ld=this.tLd+(this.ld-this.tLd)*this.ldA;
    if(!this.G||this.rpm<60)return 0;
    let rw=this.rpm;if(P.wob){this.wt+=1/this.sr;const idl=Math.min(1,Math.max(0,1.8-this.rpm/this.idle*0.6));rw*=1+0.05*idl*Math.sin(6.283185*1.25*this.wt)+0.02*idl*Math.sin(6.283185*2.9*this.wt+1);}
    this.per=this.sr/(rw/60*P.fpr);this.fireAmp=0;
    while(this.next<=0)this.fire();this.next-=1;
    let s0=0,s1=0,pop=0,kn=0;const V=this.v;
    for(let j=V.length-1;j>=0;j--){const o=V[j];
      if(o.pop){const t=o.i/this.sr,pv=P.V,x=(pv?(this.n()*Math.exp(-t/0.005)*pv.popN+Math.sin(6.283185*o.f*t)*Math.exp(-t/0.025)*1.8):(this.n()*Math.exp(-t/0.006)+Math.sin(6.283185*o.f*t)*Math.exp(-t/0.02)*1.6))*o.amp;pop+=x;if(++o.i>=o.m)V.splice(j,1);continue;}
      if(o.kn){const t=o.i/this.sr;kn+=this.n()*Math.exp(-t/0.0008)*o.amp;if(++o.i>=o.m)V.splice(j,1);continue;}
      if(o.d>0){o.d--;continue;}
      const g=o.g,p=o.pos,i0=p|0;if(i0>=g.length-1){V.splice(j,1);continue;}
      const x=(g[i0]+(g[i0+1]-g[i0])*(p-i0))*o.amp;if(o.b)s1+=x;else s0+=x;o.pos+=o.step;}
    const q=this.rpm/this.idle,ld=this.ld,cl=(x,a,b)=>x<a?a:x>b?b:x;let y=0;
    if(P.post==='l4'){y=s0+s1;const hi=y-F.h.s(y);y+=hi*(0.6*ld-0.35);this.cs('gy',y);
      const nz=this.n(),pr=F.pul.s(this.fireAmp);this.cs('pul',pr);const pul=pr/(C.pul||1),asp=(F.a2.s(nz)-F.a1.s(nz))*(0.35+0.65*Math.min(1,pul)),mec=F.m2.s(nz)-F.m1.s(nz);this.cs('asp',asp);this.cs('mec',mec);
      const gy=C.gy||1;y+=asp/(C.asp||1)*gy*P.noise*0.55*Math.pow(cl((q-1.5)/5,0,1),1.2)*(0.3+0.7*ld)+mec/(C.mec||1)*gy*P.noise*0.25*cl((q-2)/6,0,1);
      }
    if(P.post==='v8'){y=F.b0.s(s0)+F.b1.s(s1)*1.25;y+=F.lo.s(y)*1.6;y-=(y-F.hc.s(y))*0.75;this.cs('rms',y);
      const R=C.rms||1;y=Math.tanh(y/R*0.7)*R/0.7;const hi=y-F.h.s(y);y+=hi*(0.35*ld-0.3);this.cs('yv',y);
      const p=F.p2.s(pop)-F.p1.s(pop);y+=p*(C.popK||1);this.cs('pop',p);
      const nz=this.n(),asp=F.a2.s(nz)-F.a1.s(nz);this.cs('asp',asp);y+=asp/(C.asp||1)*R*0.45*Math.pow(cl((q-1.5)/4.5,0,1),1.3)*(0.3+0.7*ld);}
    if(P.post==='v6'){y=F.b0.s(s0)+F.b1.s(s1);y+=F.lo.s(y)*1.1;y=F.e.s(y);y-=(y-F.hc.s(y))*0.4;const hi=y-F.h.s(y);y+=hi*(0.3*ld-0.2);
      this.cs('rms',y);const R=C.rms||1,nz=this.n(),asp=F.a2.s(nz)-F.a1.s(nz);this.cs('asp',asp);y+=asp/(C.asp||1)*R*0.25*Math.pow(cl((q-2)/5,0,1),1.4)*(0.3+0.7*ld);}
    if(P.post==='d4'){y=F.b0b.s(F.b0.s(s0+s1));y+=F.lo.s(y)*0.6;const hi=y-F.h.s(y);y+=hi*(0.2*ld-0.3);this.cs('rms',y);const R=C.rms||1;
      const bo=F.bst.s(cl(ld*(q-1.4)/2.2,0,1));this.ph+=6.283185*(2600+4200*bo)/this.sr;if(this.ph>6.283185)this.ph-=6.283185;
      y+=Math.sin(this.ph)*(0.6+0.12*this.n())*R*0.18*Math.pow(bo,1.5);
      const dld=F.dl.s(ld),dl=cl((this.ldPrev-dld)*this.sr*0.25,0,1)*cl(bo*3,0,1);this.ldPrev=dld;const nz=this.n(),sw=F.sw2.s(nz)-F.sw1.s(nz),se=F.swe.s(dl);this.cs('sw',sw);this.cs('swe',se);
      y+=sw/(C.sw||1)*R*0.5*Math.min(1,se*(C.swe||1));
      const nz2=this.n(),asp=F.a2.s(nz2)-F.a1.s(nz2);this.cs('asp',asp);y+=asp/(C.asp||1)*R*0.35*Math.pow(cl((q-1.5)/3.5,0,1),1.2)*(0.3+0.7*ld);}
    if(P.post==='v8p'){const V=P.V;y=F.b0.s(s0)+F.b1.s(s1)*1.25;y+=F.lo.s(y)*V.lo;y-=(y-F.hc.s(y))*V.hcK;this.cs('rms',y);
      const R=C.rms||1;y=Math.tanh(y/R*V.sat)*R/V.sat;const hi=y-F.h.s(y);y+=hi*(0.3*ld-0.3);this.cs('yv',y);
      const p=F.p2.s(pop)-F.p1.s(pop);this.cs('pop',p);y+=p*(C.popK||0);
      const nz=this.n(),asp=F.a2.s(nz)-F.a1.s(nz);this.cs('asp',asp);y+=asp/(C.asp||1)*R*V.asp*Math.pow(cl((q-1.5)/4.5,0,1),1.3)*(0.3+0.7*ld);
      y=F.f2.s(F.f1.s(y));
      if(V.lo2){y+=F.l2.s(y)*V.lo2;const m=F.m2.s(y)-F.m1.s(y);y-=m*V.mid;const pr=F.r2.s(y)-F.r1.s(y);y+=pr*V.pres*ld;}}
    if(P.post==='b6'){y=F.b0b.s(F.b0.s(s0+s1));y+=F.lo.s(y)*0.9;this.cs('rms',y);const R=C.rms||1,hi=y-F.h.s(y);y+=hi*(0.25*ld-0.3);
      this.ph+=6.283185*(this.rpm/60*9)/this.sr;if(this.ph>6.283185)this.ph-=6.283185;y+=(Math.sin(this.ph)+0.4*Math.sin(2*this.ph))*R*0.06*(0.4+0.6*ld)*cl(q-0.9,0,1);
      const bo=F.bst.s(cl(ld*(q-1.3)/1.8,0,1));this.ph2+=6.283185*(1800+2200*bo)/this.sr;if(this.ph2>6.283185)this.ph2-=6.283185;y+=Math.sin(this.ph2)*R*0.07*Math.pow(bo,1.5);
      const nz=this.n(),ns=F.n2.s(nz)-F.n1.s(nz);this.cs('asp',ns);y+=ns/(C.asp||1)*R*0.4*(0.4+0.6*cl((q-1)/2.5,0,1));}
    if(this.calib)this.calib.N=(this.calib.N||0)+1;
    return y*(C.out||1);}
}
if(typeof AudioWorkletProcessor!=='undefined'){
  class PulseEngine extends AudioWorkletProcessor{
    constructor(o){super();const p=o.processorOptions||{};this.e=new Eng(p.prof,p.idle,sampleRate,p.seed||7,p.C);this.vol=0;this.tVol=0;
      this.port.onmessage=ev=>{const d=ev.data;if(d.kill){this.dead=1;return;}if(d.grains)this.e.setGrains(d.grains,d.gsr);if(d.rpm!=null){this.e.tRpm=d.rpm;this.e.tLd=d.load;this.tVol=d.on;}};}
    process(_,outs){if(this.dead)return false;const o=outs[0][0],e=this.e;for(let i=0;i<o.length;i++){this.vol+=(this.tVol-this.vol)*0.003;o[i]=this.vol>1e-4||e.v.length?e.sample()*this.vol:0;}return true;}}
  registerProcessor('pulse-engine',PulseEngine);
}
if(typeof module!=='undefined')module.exports={Eng,PROF};
