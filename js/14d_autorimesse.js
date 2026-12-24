// Guido · 14d autorimesse — parte del codice del gioco (i file in js/ condividono lo stesso spazio globale e vengono eseguiti in ordine)
// =====================================================================================
// ================= PARCHEGGI SOTTERRANEI DEI CENTRI COMMERCIALI (v225) =================
// Sotto ogni ipermercato/galleria (80×40 m) un piano interrato (P −1) raggiungibile con una rampa a doppio senso dal piazzale.
// Fisica: piani carrabili (NW.decks) che l'auto segue quando è alla loro quota; muri e pilastri come ostacoli solo sottoterra
// (segmenti con fascia di quota); buco nel terreno sopra la rampa (NW.holes). Dentro: stalli, auto parcheggiate, luci, e auto
// che scendono, fanno il giro e risalgono.
// =====================================================================================
const GARAGE=(()=>{if(!NW||!NWT||!NWT.malls||!NW.decks)return null;try{
  const FD=3.5,CL=0.45,RA0=29.8,RA1=37.2,RB0=-15,RB1=8,LIST=[];
  const malls=NWT.malls()||[];
  for(const M of malls)if(NW.flats)NW.flats.push({x:M.x,z:M.z,tx:M.tx,tz:M.tz,nx:M.nx,nz:M.nz,ha:48,hb:45,h:M.y+0.12});
  for(const M of malls){const{x,z,tx,tz,nx,nz,y}=M,loc=(px,pz)=>{const dx=px-x,dz=pz-z;return[dx*tx+dz*tz,dx*nx+dz*nz];},P=(a,b)=>[x+tx*a+nx*b,z+tz*a+nz*b],F=y-FD;
    const top=NW.Hground(...P(33.5,RB0));
    // rampa: da quota piazzale (b = −15) al piano interrato (b = 8), poi il piano intero
    NW.decks.push({h:(px,pz)=>{const[a,b]=loc(px,pz);if(a>RA0-0.2&&a<RA1+0.2&&b>RB0-1&&b<RB1){const t=Math.max(0,Math.min(1,(b-RB0)/(RB1-RB0)));return top+(F-top)*t;}if(a>-40.6&&a<40.6&&b>1.8&&b<42.6)return F;return null;}});
    const Q=[P(RA0,RB0),P(RA1,RB0),P(RA1,2),P(RA0,2)];let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;Q.forEach(([a,b])=>{x0=Math.min(x0,a);x1=Math.max(x1,a);z0=Math.min(z0,b);z1=Math.max(z1,b);});
    NW.holes.push({x0,x1,z0,z1,in:(px,pz)=>{const[a,b]=loc(px,pz);return a>RA0-1&&a<RA1+1&&b>RB0-0.5&&b<2.5;}});
    LIST.push({M,P,loc,F,y,top,built:null,cars:[],dyn:null,moving:[],t:0});}
  const M_=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:0.9},o||{}));
  const concM=M_(0x6e6c66),floorM=M_(0x34363a,{roughness:0.85}),wallM=M_(0x7d7970),lineM=new THREE.MeshBasicMaterial({color:0xe8e8e0}),yelM=M_(0xe0b000,{roughness:0.6});
  const lampM=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xfff4dc,emissiveIntensity:1.6,toneMapped:false});
  const pTex=canvasTex(128,(g,n)=>{g.fillStyle='#1d4f9c';g.fillRect(0,0,n,n);g.fillStyle='#fff';g.font='bold 92px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('P',n/2,n/2+6);});
  const pM=new THREE.MeshStandardMaterial({map:pTex,roughness:0.5});
  const lvTex=canvasTex(256,(g)=>{g.canvas.height=96;g.fillStyle='#1d4f9c';g.fillRect(0,0,256,96);g.fillStyle='#fff';g.font='bold 44px Arial';g.textAlign='center';g.fillText('P  −1',128,46);g.font='bold 22px Arial';g.fillText('altezza max 2,10 m',128,80);});
  const lvM=new THREE.MeshStandardMaterial({map:lvTex,roughness:0.5});
  function build(G){const{P,F,y,top}=G,grp=new THREE.Group(),segs=[],ry=Math.atan2(-G.M.tz,G.M.tx);
    const box=(a,b,yy,w,h,d,m,rot)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m),[px,pz]=P(a,b);o.position.set(px,yy+h/2,pz);o.rotation.y=ry+(rot||0);o.receiveShadow=true;o.castShadow=true;grp.add(o);return o;};
    const seg=(a0,b0,a1,b1,lo,hi)=>{const[p0,q0]=P(a0,b0),[p1,q1]=P(a1,b1);segs.push([p0,q0,p1,q1,lo,hi]);};
    const lo=F-0.5,hi=y-CL;
    // pavimento, soffitto, muri perimetrali (varco della rampa sul lato verso il piazzale)
    box(0,22,F-0.3,82,0.3,41.2,floorM);box(0,22,hi,82,0.4,41.2,concM);
    box(0,42.3,F,82,FD,0.4,wallM);box(-40.8,22,F,0.4,FD,41.2,wallM);box(40.8,22,F,0.4,FD,41.2,wallM);
    box(-5.4,1.8,F,70.8,FD,0.4,wallM);box(39.1,1.8,F,3.4,FD,0.4,wallM);
    seg(-41,42.3,41,42.3,lo,hi);seg(-40.8,1.8,-40.8,42.3,lo,hi);seg(40.8,1.8,40.8,42.3,lo,hi);seg(-40.8,1.8,RA0,1.8,lo,hi);seg(RA1,1.8,40.8,1.8,lo,hi);
    // rampa: piano inclinato, muri di sostegno ai lati, ringhiera in superficie
    {const L=RB1-RB0,ang=Math.atan2(top-F,L),rp=new THREE.Mesh(new THREE.BoxGeometry(RA1-RA0,0.3,Math.hypot(L,top-F)),floorM),[px,pz]=P(33.5,(RB0+RB1)/2);rp.position.set(px,(top+F)/2-0.15,pz);rp.rotation.set(0,ry,0);const sb=Math.sign(G.M.nx*(-G.M.tz)+G.M.nz*G.M.tx)||1;rp.rotateX(ang*sb);rp.receiveShadow=true;grp.add(rp);
      for(const a of[RA0-0.25,RA1+0.25]){const[wx,wz]=P(a,(RB0+2)/2);const w=new THREE.Mesh(new THREE.BoxGeometry(0.4,y-F+1.0,2-RB0),wallM);w.position.set(wx,(y+F)/2+0.4-0.5,wz);w.rotation.y=ry;grp.add(w);
        seg(a,RB0,a,RB1+0.5,lo,y+3);box(a,(RB0+2)/2,y+0.4,0.08,0.06,2-RB0,yelM);for(let b=RB0;b<=2;b+=2.5)box(a,b,y+0.4,0.06,1.0,0.06,yelM);}
      // strisce gialle e nere all'imbocco, portale con limite d'altezza e cartelli
      for(let k=0;k<6;k++)box(RA0+0.6+k*1.25,RB0+0.6,top+0.02,0.6,0.02,0.25,k%2?concM:yelM);
      const pm=box(33.5,RB0-0.5,y+2.4,7.8,0.35,0.35,yelM);box(RA0-0.5,RB0-0.5,y,0.25,2.6,0.25,concM);box(RA1+0.5,RB0-0.5,y,0.25,2.6,0.25,concM);
      {const s=new THREE.Mesh(new THREE.PlaneGeometry(2.6,0.98),lvM),[px,pz]=P(33.5,RB0-0.7);s.position.set(px,y+3.1,pz);s.rotation.y=Math.atan2(-G.M.nx,-G.M.nz);grp.add(s);}
      {const s=new THREE.Mesh(new THREE.PlaneGeometry(1.2,1.2),pM),[px,pz]=P(RA1+2,RB0-3);s.position.set(px,y+2.8,pz);s.rotation.y=Math.atan2(-G.M.nx,-G.M.nz);grp.add(s);box(RA1+2,RB0-2.95,y,0.1,2.2,0.1,concM);}}
    // pilastri, stalli, luci
    for(const a of[-24,-8,8,24])for(const b of[17,27]){box(a,b,F,0.7,FD-CL,0.7,concM);const r=0.75;seg(a-r,b,a+r,b,lo,hi);seg(a,b-r,a,b+r,lo,hi);}
    const rows=[[38.8,-1],[5.2,1],[19.6,1],[24.4,-1]];const stalls=[];
    for(const[b,dir]of rows)for(let a=-38;a<=38;a+=2.6){if(b<10&&a>RA0-4)continue;if(b>10&&b<30&&(a<-28||a>27))continue;box(a,b,F,0.1,0.02,4.8,lineM);if(a<38)stalls.push([a+1.3,b,dir]);}
    for(let a=-36;a<=36;a+=9)for(const b of[11,32])box(a,b,hi-0.08,1.4,0.06,0.25,lampM);
    // frecce di senso di marcia sul pavimento
    for(const[a,b,r]of[[0,12,0],[-20,12,0],[20,12,0],[-35,22,Math.PI/2],[0,32,Math.PI],[35,22,-Math.PI/2]]){box(a,b,F+0.005,0.35,0.02,2.2,lineM,r);}
    // auto parcheggiate (un po' più della metà dei posti)
    stalls.forEach(([a,b,dir],k)=>{if(((a*7+b*13)|0)%10>5)return;const kt=randType(),m=makeCar(/bus|camion/.test(kt)?'utilitaria':kt,randColor(),false),[px,pz]=P(a,b);m.position.set(px,F,pz);m.rotation.y=ry+Math.PI/2+(dir>0?0:Math.PI);grp.add(m);
      const c=Math.cos(ry+Math.PI/2),s=Math.sin(ry+Math.PI/2);seg(a-0.9,b-2.1*dir,a+0.9,b-2.1*dir,lo,hi);seg(a-0.9,b+2.1*dir,a+0.9,b+2.1*dir,lo,hi);seg(a-0.9,b-2.1,a-0.9,b+2.1,lo,hi);seg(a+0.9,b-2.1,a+0.9,b+2.1,lo,hi);});
    scene.add(grp);G.built=grp;G.dyn=NWT.addDyn(segs);}
  function unbuild(G){scene.remove(G.built);G.built.traverse(o=>{if(o.geometry&&!o.isSkinnedMesh)o.geometry.dispose();});G.built=null;if(G.dyn){NWT.remDyn(G.dyn);G.dyn=null;}G.moving.forEach(c=>{scene.remove(c.m);if(c.d)NWT.remDyn(c.d);});G.moving=[];}
  // percorso delle auto che usano l'autorimessa: scendono sulla corsia destra della rampa, girano attorno all'isola centrale, risalgono
  const PATH=[[35.3,-22,1],[35.3,RB0,1],[35.3,RB1,0],[35.3,12,0],[-35,12,0],[-35,32,0],[31.5,32,0],[31.5,14,0],[31.7,RB1,0],[31.7,RB0,1],[31.7,-22,1]];
  const pcum=[0];for(let i=1;i<PATH.length;i++)pcum.push(pcum[i-1]+Math.hypot(PATH[i][0]-PATH[i-1][0],PATH[i][1]-PATH[i-1][1]));const PL=pcum[pcum.length-1];
  function pathAt(G,s){let i=0;while(i<PATH.length-2&&pcum[i+1]<s)i++;const A=PATH[i],B=PATH[i+1],L=pcum[i+1]-pcum[i]||1,t=Math.max(0,Math.min(1,(s-pcum[i])/L)),a=A[0]+(B[0]-A[0])*t,b=A[1]+(B[1]-A[1])*t;
    let h;if(b<=RB0)h=NW.Hground(...G.P(a,b));else if(b<RB1)h=G.top+(G.F-G.top)*(b-RB0)/(RB1-RB0);else h=G.F;const[px,pz]=G.P(a,b),[qx,qz]=G.P(a+(B[0]-A[0])/L,b+(B[1]-A[1])/L);return{x:px,z:pz,h,dx:qx-px,dz:qz-pz};}
  function tick(dt){if(!started)return;const cx=camera.position.x,cz=camera.position.z;
    for(const G of LIST){const d=Math.abs(G.M.x-cx)+Math.abs(G.M.z-cz);if(d<700&&!G.built)build(G);else if(d>1000&&G.built)unbuild(G);if(!G.built)continue;
      // auto in movimento: una nuova ogni 20–40 s, al massimo 3
      G.t-=dt;if(G.t<=0&&G.moving.length<3){G.t=20+Math.random()*20;const kt=randType(),m=makeCar(/bus|camion/.test(kt)?'utilitaria':kt,randColor(),false);scene.add(m);G.moving.push({m,s:0,v:0,d:null});}
      for(let k=G.moving.length-1;k>=0;k--){const c=G.moving[k];
        // si rallenta sulla rampa e nelle curve; ci si ferma se il giocatore è davanti
        const p0=pathAt(G,c.s),la=pathAt(G,Math.min(PL,c.s+7));let vt=c.s<12||c.s>PL-12?6:4.2;if(Math.hypot(la.x-pl.x,la.z-pl.z)<4.5&&Math.abs(la.h-(pl.yb??pl.terrH))<2)vt=0;
        for(const o of G.moving){if(o===c)continue;if(o.s>c.s&&o.s-c.s<8)vt=0;}
        c.v+=Math.max(-4*dt,Math.min(1.5*dt,vt-c.v));c.s+=c.v*dt;if(c.s>=PL){scene.remove(c.m);if(c.d)NWT.remDyn(c.d);G.moving.splice(k,1);continue;}
        const p=pathAt(G,c.s),l=Math.hypot(p.dx,p.dz)||1,ux=p.dx/l,uz=p.dz/l;c.m.position.set(p.x,p.h+0.02,p.z);const ty=Math.atan2(-uz,ux);c.yaw=c.yaw==null?ty:c.yaw+Math.atan2(Math.sin(ty-c.yaw),Math.cos(ty-c.yaw))*Math.min(1,dt*5);c.m.rotation.y=c.yaw;
        if(c.d){NWT.remDyn(c.d);c.d=null;}if(Math.abs(p.x-pl.x)+Math.abs(p.z-pl.z)<20){const vx=-uz,vz=ux,Q=[[-2.2,-0.9],[2.2,-0.9],[2.2,0.9],[-2.2,0.9]].map(([a,b])=>[p.x+ux*a+vx*b,p.z+uz*a+vz*b]);c.d=NWT.addDyn([0,1,2,3].map(q=>[Q[q][0],Q[q][1],Q[(q+1)%4][0],Q[(q+1)%4][1],p.h-1,p.h+1.8]));}}}}
  // la telecamera non sale oltre il soffitto quando si è sotto
  window.__camCeil=(x,z,yh)=>{for(const G of LIST){if(!G.built)continue;const[a,b]=G.loc(x,z);if(a>-41&&a<41&&b>1.8&&b<42.6&&yh<G.y-2)return G.y-CL-0.35;}return null;};
  window.__garage=LIST;window.__inMall=(px,pz)=>{for(const G of LIST){const[a,b]=G.loc(px,pz);if(a>-49&&a<49&&b>-46&&b<46)return true;}return false;};
  return {tick,LIST};}catch(e){console.warn('autorimesse',e);return null;}})();
