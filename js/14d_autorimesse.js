// Guido · 14d centri commerciali — parte del codice del gioco (i file in js/ condividono lo stesso spazio globale e vengono eseguiti in ordine)
// =====================================================================================
// ================= GRANDI CENTRI COMMERCIALI CON PARCHEGGIO SOTTERRANEO (v225, ingranditi nella v227) =================
// Uno per città (posti scelti da malls() in 14): galleria di 150×70 m alta 15 m, piazzale di 184×156 m spianato, viali d'accesso dalla strada,
// e sotto la galleria il piano −1 (148×66 m) con una rampa a doppio senso sul piazzale, stalli, pilastri, luci e auto che entrano ed escono.
// Fisica: piani carrabili (NW.decks) seguiti quando l'auto è alla loro quota; muri e pilastri come ostacoli solo sottoterra (segmenti con fascia
// di quota); buco nel terreno sopra la rampa (NW.holes); terreno spianato sotto il piazzale (NW.flats).
// Sistema locale: a lungo la strada, b verso l'interno (la strada è a b ≈ −(larghezza/2 + 92)); edificio fra b = 0 e b = 70.
// =====================================================================================
const GARAGE=(()=>{if(!NW||!NWT||!NWT.malls||!NW.decks)return null;try{
  const FD=3.5,CL=0.45,RA0=64,RA1=71.4,RC=(RA0+RA1)/2,RB0=-16,RB1=8,GA=74.6,GB0=1.8,GB1=68.6,LIST=[];
  const malls=(NWT.malls()||[]).filter(M=>M.big);
  for(const M of malls)NW.flats.push({x:M.x,z:M.z,tx:M.tx,tz:M.tz,nx:M.nx,nz:M.nz,ha:97,hb:83,h:M.y+0.02});
  for(const M of malls){const{x,z,tx,tz,nx,nz,y}=M,loc=(px,pz)=>{const dx=px-x,dz=pz-z;return[dx*tx+dz*tz,dx*nx+dz*nz];},P=(a,b)=>[x+tx*a+nx*b,z+tz*a+nz*b],F=y-FD,top=y+0.25;
    NW.decks.push({h:(px,pz)=>{const[a,b]=loc(px,pz);if(a>RA0-0.2&&a<RA1+0.2&&b>RB0-1&&b<RB1){const t=Math.max(0,Math.min(1,(b-RB0)/(RB1-RB0)));return top+(F-top)*t;}if(a>-GA&&a<GA&&b>GB0&&b<GB1)return F;if(a>-92.5&&a<92.5&&b>-78.5&&b<78.5)return top;return null;}});   // piazzale: superficie della lastra (il terreno sotto è 23 cm più in basso)
    const Q=[P(RA0,RB0),P(RA1,RB0),P(RA1,1),P(RA0,1)];let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;Q.forEach(([a,b])=>{x0=Math.min(x0,a);x1=Math.max(x1,a);z0=Math.min(z0,b);z1=Math.max(z1,b);});
    NW.holes.push({x0,x1,z0,z1,in:(px,pz)=>{const[a,b]=loc(px,pz);return a>RA0-1&&a<RA1+1&&b>RB0-0.5&&b<0.8;}});
    LIST.push({M,P,loc,F,y,top,built:null,dyn:null,moving:[],t:0});}
  const M_=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:0.9},o||{}));
  const concM=M_(0x5e5c57,{envMapIntensity:0.2}),floorM=M_(0x24262a,{roughness:0.85,envMapIntensity:0.15}),wallM=M_(0x6d6a62,{envMapIntensity:0.2}),lineM=new THREE.MeshBasicMaterial({color:0xe8e8e0}),yelM=M_(0xe0b000,{roughness:0.6}),asphM=M_(0x2b2d30,{roughness:0.95,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
  const lampM=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xfff4dc,emissiveIntensity:1.6,toneMapped:false});
  const glassM=new THREE.MeshStandardMaterial({color:0x3a5566,roughness:0.12,metalness:0.7,envMapIntensity:1.3,emissive:0xffe2b0,emissiveIntensity:0});
  const pTex=canvasTex(128,(g,n)=>{g.fillStyle='#1d4f9c';g.fillRect(0,0,n,n);g.fillStyle='#fff';g.font='bold 92px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('P',n/2,n/2+6);});
  const pM=new THREE.MeshStandardMaterial({map:pTex,roughness:0.5});
  const lvTex=canvasTex(256,(g)=>{g.canvas.height=96;g.fillStyle='#1d4f9c';g.fillRect(0,0,256,96);g.fillStyle='#fff';g.font='bold 44px Arial';g.textAlign='center';g.fillText('P  −1',128,46);g.font='bold 22px Arial';g.fillText('altezza max 2,10 m',128,80);});
  const lvM=new THREE.MeshStandardMaterial({map:lvTex,roughness:0.5});
  const PAL=[[0xe9e4da,'#c8312e'],[0xdfe3e6,'#1d5fa8'],[0xece2cc,'#2e7d3a'],[0xe4dedb,'#8a2a6a']];
  const signTex=(txt,col)=>canvasTex(1024,(g)=>{g.canvas.height=200;g.fillStyle='#fff';g.fillRect(0,0,1024,200);g.fillStyle=col;g.font='900 128px Oswald, Impact, Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(txt.toUpperCase(),512,104);});
  const small=(txt,bg)=>canvasTex(512,(g)=>{g.canvas.height=128;g.fillStyle=bg;g.fillRect(0,0,512,128);g.fillStyle='#fff';g.font='bold 66px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,256,68);});
  function build(G){const{P,F,y,top,M}=G,grp=new THREE.Group(),segs=[],ry=Math.atan2(-M.tz,M.tx),sb=Math.sign(M.nx*(-M.tz)+M.nz*M.tx)||1;
    const box=(a,b,yy,w,h,d,m,rot,cs)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m),[px,pz]=P(a,b);o.position.set(px,yy+h/2,pz);o.rotation.y=ry+(rot||0);o.receiveShadow=true;o.castShadow=cs!==false;grp.add(o);return o;};
    const face=(a,b,yy,w,h,m)=>{const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m),[px,pz]=P(a,b);o.position.set(px,yy,pz);o.rotation.y=Math.atan2(-M.nx,-M.nz);grp.add(o);return o;};   // rivolto verso la strada (−b)
    const seg=(a0,b0,a1,b1,lo,hi)=>{const[p0,q0]=P(a0,b0),[p1,q1]=P(a1,b1);segs.push([p0,q0,p1,q1,lo,hi]);};
    const lo=F-0.5,hi=y-CL,[wc,bc]=PAL[M.k%PAL.length];
    // ---------- piazzale (lastre attorno al varco della rampa) e viali d'accesso dalla strada ----------
    for(const[a0,a1,b0,b1]of[[-92,RA0-0.5,-78,78],[RA1+0.5,92,-78,78],[RA0-0.5,RA1+0.5,0.5,78],[RA0-0.5,RA1+0.5,-78,RB0]])box((a0+a1)/2,(b0+b1)/2,y-1.75,a1-a0,2,b1-b0,asphM,0,false);
    // viali: pezzi di 3 m che seguono il terreno dal bordo strada al piazzale
    {const rb=-(M.rw/2+92),b0=rb+M.rw/2-0.8;for(const[a,w]of[[0,11],[-62,8]])for(let b=b0;b<-78;b+=3){const[px,pz]=P(a,b+1.5),h=NW.Hground(px,pz);box(a,b+1.5,h-0.25,w,0.32,3.1,asphM,0,false);}}
    // ---------- galleria: corpo principale, ingresso vetrato, pensilina, insegne ----------
    const wM=M_(wc,{roughness:0.85});box(0,35,y,150,15,70,wM);box(0,35,y+15,151,0.8,71,M_(0x6a6e72));
    box(0,-3,y,34,18,8,glassM);box(0,-3,y+18,35,0.6,9,M_(0x6a6e72));
    box(-45,-3.5,y+5.2,50,0.35,7,M_(0xd8d8d8));box(45,-3.5,y+5.2,50,0.35,7,M_(0xd8d8d8));for(const a of[-68,-56,-44,-32,32,44,56])box(a,-6.6,y,0.25,5.2,0.25,M_(0x8a8e92));
    {const t=signTex(M.n,bc),s=face(0,-7.1,y+14.5,30,5.86,new THREE.MeshStandardMaterial({map:t,roughness:0.5,emissiveMap:t,emissive:0xffffff,emissiveIntensity:0.15}));G.signM=s.material;}
    // due grandi negozi d'àncora alle estremità e la fascia dei negozi
    const anch=[['IPERMERCATO','#c8312e'],['ELETTRONICA','#1d5fa8'],['CINEMA','#2a2a2a'],['BRICO','#e07a10'],['SPORT','#2e7d3a']];
    const A1=anch[M.k%anch.length],A2=anch[(M.k+2)%anch.length];face(-56,-0.08,y+9,26,6.5,new THREE.MeshStandardMaterial({map:small(A1[0],A1[1]),roughness:0.5}));face(56,-0.08,y+9,26,6.5,new THREE.MeshStandardMaterial({map:small(A2[0],A2[1]),roughness:0.5}));
    for(let a=-70;a<=70;a+=10){if(Math.abs(a)<20)continue;face(a,-0.06,y+2.6,8.4,3.6,glassM);}
    for(let k=0;k<8;k++){const a=-60+k*17,b=20+((k*37)%40);box(a,b,y+15.8,6,2.2,4,M_(0x9aa0a6));}
    seg(-75,0,75,0,y-0.7,y+40);seg(75,0,75,70,y-0.7,y+40);seg(75,70,-75,70,y-0.7,y+40);seg(-75,70,-75,0,y-0.7,y+40);seg(-17,-7,17,-7,y-0.7,y+40);seg(-17,-7,-17,0,y-0.7,y+40);seg(17,-7,17,0,y-0.7,y+40);
    // ---------- stalli, lampioni, auto parcheggiate sul piazzale ----------
    const busy=(a,b)=>(a>RA0-5&&a<RA1+5&&b>-34&&b<2)||Math.abs(a)<7||Math.abs(a+62)<5;let nc=0;
    for(const b of[-16,-32,-48,-64])for(let a=-88;a<=88;a+=2.6){if(busy(a,b))continue;box(a,b-2.5,y+0.26,0.1,0.02,5,lineM,0,false);box(a,b+2.5,y+0.26,0.1,0.02,5,lineM,0,false);
      for(const s of[-1,1]){if(nc>70||Math.abs((a*13+b*7+s*5+M.k)|0)%7>2)continue;const kt=randType(),m=makeCar(/bus|camion/.test(kt)?'utilitaria':kt,randColor(),false),[px,pz]=P(a+1.3,b+s*2.5);m.position.set(px,y+0.25,pz);m.rotation.y=ry+Math.PI/2+(s>0?0:Math.PI);grp.add(m);nc++;}}
    for(const b of[-8,-24,-40,-56,-72])for(let a=-84;a<=84;a+=28){if(busy(a,b))continue;box(a,b,y,0.2,9,0.2,M_(0x6a6e72));const h=box(a,b,y+9,1.6,0.25,0.6,lampM);h.castShadow=false;}
    // totem col nome vicino al viale d'ingresso
    box(-10,-82,y,1.4,9,1.4,M_(0x333333));face(-10,-82.75,y+7,6,1.2,new THREE.MeshStandardMaterial({map:signTex(M.n,bc),roughness:0.5}));
    // ---------- piano interrato ----------
    box(0,(GB0+GB1)/2,F-0.3,2*GA+1,0.3,GB1-GB0+0.4,floorM,0,false);box(0,(GB0+GB1)/2,hi,2*GA+1,0.4,GB1-GB0+0.4,concM,0,false);
    box(0,GB1+0.2,F,2*GA+1,FD,0.4,wallM,0,false);box(-GA-0.2,(GB0+GB1)/2,F,0.4,FD,GB1-GB0,wallM,0,false);box(GA+0.2,(GB0+GB1)/2,F,0.4,FD,GB1-GB0,wallM,0,false);
    box((-GA+RA0)/2,GB0,F,RA0+GA,FD,0.4,wallM,0,false);box((RA1+GA)/2,GB0,F,GA-RA1,FD,0.4,wallM,0,false);
    seg(-GA,GB1,GA,GB1,lo,hi);seg(-GA,GB0,-GA,GB1,lo,hi);seg(GA,GB0,GA,GB1,lo,hi);seg(-GA,GB0,RA0,GB0,lo,hi);seg(RA1,GB0,GA,GB0,lo,hi);
    // rampa: piano inclinato, muri di sostegno, ringhiera e portale in superficie
    {const L=RB1-RB0,ang=Math.atan2(top-F,L),rp=new THREE.Mesh(new THREE.BoxGeometry(RA1-RA0,0.3,Math.hypot(L,top-F)),floorM),[px,pz]=P(RC,(RB0+RB1)/2);rp.position.set(px,(top+F)/2-0.15,pz);rp.rotation.set(0,ry,0);rp.rotateX(ang*sb);rp.receiveShadow=true;grp.add(rp);
      for(const a of[RA0-0.25,RA1+0.25]){const[wx,wz]=P(a,(RB0+0.5)/2);const w=new THREE.Mesh(new THREE.BoxGeometry(0.4,y-F+1.0,0.5-RB0),wallM);w.position.set(wx,(y+F)/2,wz);w.rotation.y=ry;grp.add(w);
        seg(a,RB0,a,RB1+0.5,lo,y+3);box(a,(RB0+0.5)/2,y+0.95,0.08,0.06,0.5-RB0,yelM);for(let b=RB0;b<=0;b+=2.5)box(a,b,y+0.15,0.06,0.85,0.06,yelM);}
      for(let k=0;k<6;k++)box(RA0+0.6+k*1.25,RB0+0.6,top+0.02,0.6,0.02,0.25,k%2?concM:yelM,0,false);
      box(RC,RB0-0.5,y+2.4,7.8,0.35,0.35,yelM);box(RA0-0.5,RB0-0.5,y,0.25,2.6,0.25,concM);box(RA1+0.5,RB0-0.5,y,0.25,2.6,0.25,concM);
      face(RC,RB0-0.72,y+3.1,2.6,0.98,lvM);face(RA1+2.5,RB0-3,y+2.8,1.2,1.2,pM);box(RA1+2.5,RB0-2.95,y,0.1,2.2,0.1,concM);
      // cartelli "P" lungo il viale e sul piazzale che portano alla rampa
      for(const[a,b]of[[-58,-70],[40,-30],[RC,-44]]){box(a,b,y,0.1,2.4,0.1,concM);face(a,b-0.07,y+2.9,1.1,1.1,pM);}}
    // pilastri, stalli, luci, frecce
    for(const a of[-56,-40,-24,-8,8,24,40,56])for(const b of[17,27,38,48]){box(a,b,F,0.7,FD-CL,0.7,concM);seg(a-0.75,b,a+0.75,b,lo,hi);seg(a,b-0.75,a,b+0.75,lo,hi);}
    const rows=[[64.6,-1],[5.2,1],[19.6,1],[24.4,-1],[40.6,1],[45.4,-1]];const stalls=[];
    for(const[b,dir]of rows)for(let a=-72;a<=72;a+=2.6){if(b<10&&a>RA0-5)continue;if(b>10&&b<50&&(a<-60||a>58))continue;box(a,b,F,0.1,0.02,4.8,lineM,0,false);if(a<72)stalls.push([a+1.3,b,dir]);}
    for(let a=-70;a<=70;a+=10)for(const b of[12,33,55])box(a,b,hi-0.08,1.4,0.06,0.25,lampM,0,false);
    for(const[a,b,r]of[[0,12,0],[-40,12,0],[40,12,0],[-68,33,Math.PI/2],[0,55,Math.PI],[40,55,Math.PI],[66,33,-Math.PI/2]])box(a,b,F+0.005,0.35,0.02,2.2,lineM,r,false);
    stalls.forEach(([a,b,dir])=>{if(Math.abs((a*7+b*13)|0)%10>5)return;const kt=randType(),m=makeCar(/bus|camion/.test(kt)?'utilitaria':kt,randColor(),false),[px,pz]=P(a,b);m.position.set(px,F,pz);m.rotation.y=ry+Math.PI/2+(dir>0?0:Math.PI);grp.add(m);
      seg(a-0.9,b-2.1,a+0.9,b-2.1,lo,hi);seg(a-0.9,b+2.1,a+0.9,b+2.1,lo,hi);seg(a-0.9,b-2.1,a-0.9,b+2.1,lo,hi);seg(a+0.9,b-2.1,a+0.9,b+2.1,lo,hi);});
    scene.add(grp);G.built=grp;G.dyn=NWT.addDyn(segs);}
  function unbuild(G){scene.remove(G.built);G.built.traverse(o=>{if(o.geometry)o.geometry.dispose();});G.built=null;if(G.dyn){NWT.remDyn(G.dyn);G.dyn=null;}G.moving.forEach(c=>{scene.remove(c.m);if(c.d)NWT.remDyn(c.d);});G.moving=[];}
  // auto che usano l'autorimessa: scendono sulla corsia destra della rampa, fanno il giro (corsia sud, ovest, nord, est) e risalgono
  const PATH=[[69.5,-30,1],[69.5,RB0,1],[69.5,RB1,0],[69.5,12,0],[-68,12,0],[-68,55,0],[66,55,0],[66,14,0],[65.9,RB1,0],[65.9,RB0,1],[65.9,-30,1]];
  const pcum=[0];for(let i=1;i<PATH.length;i++)pcum.push(pcum[i-1]+Math.hypot(PATH[i][0]-PATH[i-1][0],PATH[i][1]-PATH[i-1][1]));const PL=pcum[pcum.length-1];
  function pathAt(G,s){let i=0;while(i<PATH.length-2&&pcum[i+1]<s)i++;const A=PATH[i],B=PATH[i+1],L=pcum[i+1]-pcum[i]||1,t=Math.max(0,Math.min(1,(s-pcum[i])/L)),a=A[0]+(B[0]-A[0])*t,b=A[1]+(B[1]-A[1])*t;
    const h=b<=RB0?G.top:b<RB1?G.top+(G.F-G.top)*(b-RB0)/(RB1-RB0):G.F;const[px,pz]=G.P(a,b),[qx,qz]=G.P(a+(B[0]-A[0])/L,b+(B[1]-A[1])/L);return{x:px,z:pz,h,dx:qx-px,dz:qz-pz};}
  function tick(dt){if(!started)return;const cx=camera.position.x,cz=camera.position.z;
    for(const G of LIST){const d=Math.abs(G.M.x-cx)+Math.abs(G.M.z-cz);if(d<900&&!G.built)build(G);else if(d>1300&&G.built)unbuild(G);if(!G.built)continue;
      glassM.emissiveIntensity=NIGHT?0.55:0;if(G.signM)G.signM.emissiveIntensity=NIGHT?1.1:0.15;
      G.t-=dt;if(G.t<=0&&G.moving.length<4){G.t=14+Math.random()*16;const kt=randType(),m=makeCar(/bus|camion/.test(kt)?'utilitaria':kt,randColor(),false);scene.add(m);G.moving.push({m,s:0,v:0,d:null});}
      for(let k=G.moving.length-1;k>=0;k--){const c=G.moving[k];
        const la=pathAt(G,Math.min(PL,c.s+7));let vt=c.s<16||c.s>PL-16?6:4.5;if(Math.hypot(la.x-pl.x,la.z-pl.z)<4.5&&Math.abs(la.h-(pl.yb??pl.terrH))<2)vt=0;
        for(const o of G.moving){if(o!==c&&o.s>c.s&&o.s-c.s<8)vt=0;}
        c.v+=Math.max(-4*dt,Math.min(1.5*dt,vt-c.v));c.s+=c.v*dt;if(c.s>=PL){scene.remove(c.m);if(c.d)NWT.remDyn(c.d);G.moving.splice(k,1);continue;}
        const p=pathAt(G,c.s),l=Math.hypot(p.dx,p.dz)||1,ux=p.dx/l,uz=p.dz/l;c.m.position.set(p.x,p.h+0.02,p.z);const ty=Math.atan2(-uz,ux);c.yaw=c.yaw==null?ty:c.yaw+Math.atan2(Math.sin(ty-c.yaw),Math.cos(ty-c.yaw))*Math.min(1,dt*5);c.m.rotation.y=c.yaw;
        if(c.d){NWT.remDyn(c.d);c.d=null;}if(Math.abs(p.x-pl.x)+Math.abs(p.z-pl.z)<20){const vx=-uz,vz=ux,Q=[[-2.2,-0.9],[2.2,-0.9],[2.2,0.9],[-2.2,0.9]].map(([a,b])=>[p.x+ux*a+vx*b,p.z+uz*a+vz*b]);c.d=NWT.addDyn([0,1,2,3].map(q=>[Q[q][0],Q[q][1],Q[(q+1)%4][0],Q[(q+1)%4][1],p.h-1,p.h+1.8]));}}}}
  window.__camCeil=(x,z,yh)=>{for(const G of LIST){if(!G.built)continue;const[a,b]=G.loc(x,z);if(a>-GA-0.5&&a<GA+0.5&&b>GB0&&b<GB1+0.5&&yh<G.y-2)return G.y-CL-0.35;}return null;};
  window.__garage=LIST;window.__inMall=(px,pz)=>{for(const G of LIST){const[a,b]=G.loc(px,pz);if(a>-93&&a<93&&b>-90&&b<79)return true;}return false;};
  return {tick,LIST};}catch(e){console.warn('centri commerciali',e);return null;}})();
