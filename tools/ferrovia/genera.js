// Generatore della ferrovia di Valdovia (v223). Si esegue nella pagina del gioco (serve NW già costruito):
// restituisce i dati della linea: tracciato (x,z,quota ogni 10 m), ponti, gallerie, stazioni e passaggi a livello.
// Uso dal banco di prova: page.evaluate(questo file) → JSON da salvare in js/02b_ferrovia_dati.js
(()=>{const NW=__sim.NW,S=window.__simb;if(S&&!S.grid)S.bInit();
const ORD=['Collebruna','Prato Lungo','Casalvento','Valdorna','Porto Calvino','Fontanile','Mulinetto','Lido Serena','Borgofreddo'];
const C=ORD.map(n=>NW.cities.find(c=>c.n===n));
const GS=40,X0=Math.min(...C.map(c=>c.wx))-2500,Z0=Math.min(...C.map(c=>c.wz))-2500,X1=Math.max(...C.map(c=>c.wx))+2500,Z1=Math.max(...C.map(c=>c.wz))+2500,NX=Math.ceil((X1-X0)/GS),NZ=Math.ceil((Z1-Z0)/GS);
const water=(x,z)=>{const L=NW.lakeAt&&NW.lakeAt(x,z);return L&&NW.Hg(x,z)<(L.lv||0)+0.3;};
const riv=(NW.J.rivers||[]);
// costo di ogni cella
const cost=new Float32Array(NX*NZ),H=new Float32Array(NX*NZ);
for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const x=X0+i*GS,z=Z0+j*GS;H[j*NX+i]=NW.Hg(x,z);}
for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const k=j*NX+i,x=X0+i*GS,z=Z0+j*GS;if(!NW.inside(x,z)){cost[k]=1e9;continue;}
  const hx=(H[j*NX+Math.min(NX-1,i+1)]-H[j*NX+Math.max(0,i-1)])/(2*GS),hz=(H[Math.min(NZ-1,j+1)*NX+i]-H[Math.max(0,j-1)*NX+i])/(2*GS),sl=Math.hypot(hx,hz);
  let c=1+Math.max(0,sl-0.025)*80+Math.max(0,sl-0.08)*400;
  if(water(x,z))c+=30;
  if(S&&S.nearB(x,z,10))c+=60;
  const ci=NW.cityAt(x,z);if(ci){const d=Math.hypot(x-ci.wx,z-ci.wz)/ci.r1;c+=d<0.45?10:1.5;}
  const yh=NW.yh;NW.yh=NaN;const L=NW.near(x,z,45);NW.yh=yh;let on=false,par=false;
  for(const q of L){if(q.R.c>=9)continue;if(q.d<q.R.w/2+4){on=true;c+=q.R.c===0?500:q.R.c<=3?40:25;}else if(q.d<40&&q.R.c<=6)par=true;}
  if(!on&&par)c*=0.75;cost[k]=c;}
// A* fra due celle
function astar(a,b){const N=NX*NZ,g=new Float32Array(N).fill(1e30),from=new Int32Array(N).fill(-1),open=[[0,a]];g[a]=0;const bi=b%NX,bj=(b/NX)|0;
  const D=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]];
  const push=(f,k)=>{open.push([f,k]);let c=open.length-1;while(c>0){const p=(c-1)>>1;if(open[p][0]<=open[c][0])break;[open[p],open[c]]=[open[c],open[p]];c=p;}};
  const pop=()=>{const t=open[0],l=open.pop();if(open.length){open[0]=l;let c=0;for(;;){const a2=2*c+1,b2=a2+1;let m=c;if(a2<open.length&&open[a2][0]<open[m][0])m=a2;if(b2<open.length&&open[b2][0]<open[m][0])m=b2;if(m===c)break;[open[m],open[c]]=[open[c],open[m]];c=m;}}return t;};
  open.length=0;push(0,a);while(open.length){const[f,k]=pop();if(k===b)break;const i=k%NX,j=(k/NX)|0;if(f-Math.hypot(i-bi,j-bj)*0.75>g[k]+1e-3)continue;
    for(const[di,dj,w]of D){const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>=NX||nj>=NZ)continue;const nk=nj*NX+ni,ng=g[k]+w*(cost[k]+cost[nk])/2;if(ng<g[nk]){g[nk]=ng;from[nk]=k;push(ng+Math.hypot(ni-bi,nj-bj)*0.75,nk);}}}
  const P=[];for(let k=b;k>=0;k=from[k]){P.push([X0+(k%NX)*GS,Z0+((k/NX)|0)*GS]);if(k===a)break;}return P.reverse();}
const cell=(x,z)=>Math.round((z-Z0)/GS)*NX+Math.round((x-X0)/GS);
// stazioni: vicino al centro ma fuori dal nucleo fitto, sul lato che guarda la linea
const STN=C.map((c,k)=>{const p=C[(k+C.length-1)%C.length],n=C[(k+1)%C.length];let best=null;
  for(let f=0.35;f<=1.0;f+=0.05)for(let a=0;a<6.283;a+=0.1){const x=c.wx+Math.cos(a)*c.r1*f,z=c.wz+Math.sin(a)*c.r1*f;let dx=n.wx-p.wx,dz=n.wz-p.wz;const L=Math.hypot(dx,dz);dx/=L;dz/=L;
    let bad=0;for(let s=-130;s<=130;s+=10){const px=x+dx*s,pz=z+dz*s;if(S&&S.nearB(px,pz,9))bad+=3;if(water(px,pz))bad+=10;const yh=NW.yh;NW.yh=NaN;if(NW.near(px,pz,6).some(q=>q.R.c<9&&q.d<q.R.w/2+3))bad+=1;NW.yh=yh;}
    const h0=NW.Hg(x-dx*130,z-dz*130),h1=NW.Hg(x+dx*130,z+dz*130),sc=bad*80+Math.abs(h1-h0)*8+Math.hypot(x-c.wx,z-c.wz)*0.25+(Math.hypot(x-p.wx,z-p.wz)+Math.hypot(x-n.wx,z-n.wz))*0.15;
    if(!best||sc<best.sc)best={sc,x,z,dx,dz,n:c.n,bad};}return best;});
// tracciato: banchine dritte di 260 m in stazione, A* fra una stazione e l'altra
let PTS=[];STN.forEach((s,k)=>{const t=STN[(k+1)%STN.length];PTS.push([s.x-s.dx*130,s.z-s.dz*130,1],[s.x,s.z,1],[s.x+s.dx*130,s.z+s.dz*130,1]);
  const a=cell(s.x+s.dx*170,s.z+s.dz*170),b=cell(t.x-t.dx*170,t.z-t.dz*170);const P=astar(a,b);P.forEach(p=>PTS.push([p[0],p[1],0]));});
// semplificazione (Douglas-Peucker, i punti di stazione restano)
function dp(P,tol){const keep=new Uint8Array(P.length);keep[0]=keep[P.length-1]=1;P.forEach((p,i)=>{if(p[2])keep[i]=1;});
  const st=[[0,P.length-1]];while(st.length){const[a,b]=st.pop();let md=0,mi=-1;const ax=P[a][0],az=P[a][1],ex=P[b][0]-ax,ez=P[b][1]-az,l=Math.hypot(ex,ez)||1;
    for(let i=a+1;i<b;i++){const d=keep[i]?1e9:Math.abs((P[i][0]-ax)*ez-(P[i][1]-az)*ex)/l;if(d>md){md=d;mi=i;}}if(mi>=0&&md>tol){keep[mi]=1;st.push([a,mi],[mi,b]);}}
  return P.filter((p,i)=>keep[i]);}
PTS=dp(PTS,45);
// curve: ogni spigolo diventa un arco (raggio fino a 700 m, minimo quello che ci sta)
function round(P,R0){const out=[P[0]];let used=0;for(let i=1;i<P.length-1;i++){const A=P[i-1],B=P[i],Cc=P[i+1],ax=B[0]-A[0],az=B[1]-A[1],bx=Cc[0]-B[0],bz=Cc[1]-B[1],la=Math.hypot(ax,az),lb=Math.hypot(bx,bz);
    if(la<1||lb<1){out.push(B);used=0;continue;}const ux=ax/la,uz=az/la,vx=bx/lb,vz=bz/lb,th=Math.acos(Math.max(-1,Math.min(1,ux*vx+uz*vz)));if(th<0.01||B[2]){out.push(B);used=0;continue;}
    let t=R0*Math.tan(th/2);t=Math.min(t,(la-used)*0.98,lb*0.49);const r=t/Math.tan(th/2),sx=B[0]-ux*t,sz=B[1]-uz*t,side=ux*vz-uz*vx>0?1:-1,cx=sx-uz*r*side,cz=sz+ux*r*side;
    const a0=Math.atan2(sz-cz,sx-cx),a1=Math.atan2(B[1]+vz*t-cz,B[0]+vx*t-cx);let da=a1-a0;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;const n=Math.max(2,Math.ceil(Math.abs(da)*r/10));
    for(let k=0;k<=n;k++){const a=a0+da*k/n;out.push([cx+Math.cos(a)*r,cz+Math.sin(a)*r,0]);}used=t;}out.push(P[P.length-1]);return out;}
PTS.push(PTS[0]);let Q=round(PTS,700);
// passo regolare di 10 m
const X=[],Z=[];{let acc=0;X.push(Q[0][0]);Z.push(Q[0][1]);for(let i=1;i<Q.length;i++){let ax=Q[i-1][0],az=Q[i-1][1];const bx=Q[i][0],bz=Q[i][1];let L=Math.hypot(bx-ax,bz-az);
   while(acc+L>=10){const f=(10-acc)/L;ax+=(bx-ax)*f;az+=(bz-az)*f;X.push(ax);Z.push(az);L=Math.hypot(bx-ax,bz-az);acc=0;}acc+=L;}}
const N=X.length,G=X.map((x,i)=>NW.Hg(x,Z[i])),W=X.map((x,i)=>water(x,Z[i])?1:0);
// incroci con le strade
const LC=[],OV=[];for(let i=0;i<N-1;i++){const ax=X[i],az=Z[i],bx=X[i+1],bz=Z[i+1];const yh=NW.yh;NW.yh=NaN;const L=NW.near((ax+bx)/2,(az+bz)/2,20);NW.yh=yh;const seen=new Set();
  for(const q of L){const R=q.R;if(R.c>=9||seen.has(R))continue;seen.add(R);for(let k=Math.max(0,q.i-3);k<Math.min(R.N-1,q.i+3);k++){const cx=R.X[k],cz=R.Z[k],dx=R.X[k+1]-cx,dz=R.Z[k+1]-cz,ex=bx-ax,ez=bz-az,den=ex*dz-ez*dx;if(Math.abs(den)<1e-9)continue;
      const t=((cx-ax)*dz-(cz-az)*dx)/den,u=((cx-ax)*ez-(cz-az)*ex)/den;if(t<0||t>1||u<0||u>1)continue;const h=R.Hh[k]+(R.Hh[k+1]-R.Hh[k])*u,ri=NW.roads.indexOf(R);
      const e={i:i+t,ri,h,c:R.c,a:Math.atan2(dz,dx),w:R.w,x:ax+ex*t,z:az+ez*t};if(R.c===0||R.b||R.t)OV.push(e);else LC.push(e);break;}}}
// profilo: terreno lisciato, poi vincoli (passaggi a livello alla quota della strada, sopra l'autostrada almeno 7,5 m) con rilassamento
const sm=(A,r)=>A.map((_,i)=>{let s=0,n=0;for(let k=-r;k<=r;k++){const j=(i+k+N)%N;s+=A[j];n++;}return s/n;});
const MW=[],fixU=[];let P0=sm(G.map((g,i)=>W[i]?g+6:g),25);let P=P0.slice();const fixE=[],fixL=[];
// tipo di incrocio: a raso se la quota naturale della linea è vicina a quella della strada, altrimenti la ferrovia passa sopra su un ponte
const LC2=[];LC.forEach(e=>{const i=Math.round(e.i)%N;if(Math.abs(P0[i]-e.h)<=3.2){fixE.push([i,e.h]);LC2.push(e);}else if(P0[i]>e.h){fixL.push([i,e.h+7.2]);OV.push(Object.assign(e,{up:1}));}else{fixE.push([i,e.h]);LC2.push(e);}});LC.length=0;LC2.forEach(e=>LC.push(e));
OV.forEach(e=>{const i=Math.round(e.i)%N,R=NW.roads[e.ri];e.p0=+P0[i].toFixed(1);e.hb=R.b?1:0;e.ht=R.t?1:0;if(e.c===0&&!e.up){if((R.b&&P0[i]<e.h-6.5)||(R.t&&P0[i]>e.h+6)){e.under=1;return;}(e.c===0?MW:fixL).push([i,e.h,e]);}});
// stazioni in piano
const stI=STN.map(s=>{let bi=0,bd=1e9;for(let i=0;i<N;i++){const d=Math.hypot(X[i]-s.x,Z[i]-s.z);if(d<bd){bd=d;bi=i;}}return bi;});
for(const i of stI){let s=0;for(let k=-13;k<=13;k++)s+=P0[(i+k+N)%N];s/=27;
  // un passaggio a livello vicino alla stazione detta la quota dei binari in stazione (altrimenti gradino)
  let best=null;for(const[c,v]of fixE){const d=Math.abs(((c-i)%N+N+N/2)%N-N/2);if(d<45&&(!best||d<best[0]))best=[d,v];}if(best)s=best[1];
  for(let k=-13;k<=13;k++)fixE.push([(i+k+N)%N,s]);}
for(let it=0;it<4000;it++){const Pn=P.slice();for(let i=0;i<N;i++){const a=P[(i+N-1)%N],b=P[(i+1)%N];Pn[i]=P[i]+0.5*((a+b)/2-P[i])+0.0004*(P0[i]-P[i]);}P=Pn;
  for(const[i,h]of fixE)P[i]=h;for(const[i,h]of fixL)for(let k=-2;k<=2;k++){const j=(i+k+N)%N;P[j]=Math.max(P[j],h);}}
// pendenza massima: attorno a ogni vincolo un "cono" al 2% (rampe di accesso ai ponti, raccordi ai passaggi a livello), poi una lisciata leggera
const GM=0.035*10;const EQ=new Map();for(const[c,v]of fixE)EQ.set(c,v);const EI=[...EQ.keys()].sort((a,b)=>a-b);
const nbr=i=>{let lo=0,hi=EI.length;while(lo<hi){const m=(lo+hi)>>1;if(EI[m]<=i)lo=m+1;else hi=m;}const a=EI[(lo-1+EI.length)%EI.length],b=EI[lo%EI.length];return[a,b];};
const cd=(a,b)=>((b-a)%N+N)%N;const NEQ=new Uint8Array(N);for(const c of EI)for(let k=-6;k<=6;k++)NEQ[(c+k+N)%N]=1;
// autostrada: la ferrovia ci passa sopra (ponte) o sotto (breve galleria sotto il rilevato), secondo dove la porta il profilo fra i vincoli vicini
const TUx=[];for(const[i,h,e]of MW){let lin=P0[i];if(EI.length>1){const[a,b]=nbr(i),va=EQ.get(a),vb=EQ.get(b),L=cd(a,b)||1;lin=va+(vb-va)*cd(a,i)/L;}
  e.lin=+lin.toFixed(1);if(Math.abs(lin-(h-7.8))<Math.abs(lin-(h+7.6))){fixU.push([i,h-7.8]);e.under=1;TUx.push([(i-3+N)%N,(i+3)%N]);}else{fixL.push([i,h+7.6]);}}
const cone=()=>{for(const[c,v]of fixL)for(let k=-60;k<=60;k++){const j=(c+k+N)%N;P[j]=Math.max(P[j],v-GM*Math.max(0,Math.abs(k)-2));}
  if(EI.length>1)for(let i=0;i<N;i++){if(EQ.has(i)){P[i]=EQ.get(i);continue;}const[a,b]=nbr(i),va=EQ.get(a),vb=EQ.get(b),L=cd(a,b)||1,da=cd(a,i),db=cd(i,b),ge=Math.max(GM,Math.abs(vb-va)/L*1.15);
    P[i]=Math.min(va+ge*da,Math.max(va-ge*da,P[i]));P[i]=Math.min(vb+ge*db,Math.max(vb-ge*db,P[i]));}
  for(const[c,v]of fixL)for(let k=-220;k<=220;k++){const j=(c+k+N)%N;if(!NEQ[j])P[j]=Math.max(P[j],v-0.35*Math.max(0,Math.abs(k)-2));}
  for(const[c,v]of fixU)for(let k=-220;k<=220;k++){const j=(c+k+N)%N;if(!NEQ[j])P[j]=Math.min(P[j],v+0.35*Math.max(0,Math.abs(k)-3));}};
for(let it=0;it<80;it++){cone();const Pn=P.slice();for(let i=0;i<N;i++){const a=P[(i+N-1)%N],b=P[(i+1)%N];Pn[i]=P[i]+0.5*((a+b)/2-P[i]);}P=Pn;}cone();
for(let it=0;it<12;it++){const Pn=P.slice();for(let i=0;i<N;i++){if(EQ.has(i))continue;const a=P[(i+N-1)%N],b=P[(i+1)%N];Pn[i]=P[i]+0.5*((a+b)/2-P[i]);}P=Pn;}
let clr=0;for(const[c,v]of fixL)if(P[c]<v-0.5)clr++;for(const[c,v]of fixU)if(P[c]>v+0.5)clr++;
let mg=0;for(let i=0;i<N;i++)mg=Math.max(mg,Math.abs(P[(i+1)%N]-P[i])/10);
// ponti e gallerie
const BR=[],TU=[];const run=(f,out)=>{let s=-1;for(let i=0;i<=N;i++){const v=i<N&&f(i);if(v&&s<0)s=i;if(!v&&s>=0){out.push([s,i-1]);s=-1;}}};
run(i=>W[i]||P[i]-G[i]>4.5,BR);run(i=>G[i]-P[i]>13,TU);TUx.forEach(t=>TU.push(t));
// ponti: almeno 30 m; si allungano di un passo per parte
const BR2=BR.filter(b=>b[1]-b[0]>=2).map(b=>[Math.max(0,b[0]-1),Math.min(N-1,b[1]+1)]);
// edifici sul tracciato (vanno tolti)
let nb=0;if(S)for(let i=0;i<N;i++)if(S.nearB(X[i],Z[i],5))nb++;
const r1=v=>Math.round(v*10)/10;
return JSON.stringify({v:1,clr,N,G:G.map(g=>Math.round(g)),len:N*10,maxGrade:+mg.toFixed(4),nBld:nb,pts:X.map((x,i)=>[r1(x),r1(Z[i]),r1(P[i])]).flat(),br:BR2,tu:TU,st:STN.map((s,k)=>({n:s.n,i:stI[k],bad:s.bad})),lc:LC.map(e=>({i:+e.i.toFixed(2),ri:e.ri,h:r1(e.h),a:+e.a.toFixed(3),w:e.w})),ov:OV.map(e=>({i:+e.i.toFixed(2),ri:e.ri,c:e.c,h:r1(e.h),p0:e.p0,hb:e.hb,ht:e.ht,up:e.up||0,under:e.under||0,lin:e.lin}))});})()
