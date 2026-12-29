// Guido · 14b ferrovia — parte del codice del gioco (i file in js/ condividono lo stesso spazio globale e vengono eseguiti in ordine)
// =====================================================================================
// ================= FERROVIA DI VALDOVIA (v223) =================
// Anello a doppio binario (circolazione a sinistra, come sulle linee italiane) fra i centri principali; tracciato e profilo in js/02b_ferrovia_dati.js.
// Qui: massicciata, traversine, rotaie, linea aerea, ponti; stazioni con banchine, pensilina, fabbricato viaggiatori e cartelli blu;
// passaggi a livello con semibarriere, luci rosse alternate e campanella; treni elettrici che si fermano in ogni stazione.
// =====================================================================================
const FERR=(()=>{if(!NW||!NW.rail)return null;try{
  const RL=NW.rail,N=RL.N,X=RL.X,Z=RL.Z,H=RL.H,F=RL.F,L=N*10,TO=2.0;
  const md=i=>((i%N)+N)%N;
  // tangenti e normali; raggio di curvatura e velocità ammessa
  const TX=new Float32Array(N),TZ=new Float32Array(N),VL=new Float32Array(N);
  for(let i=0;i<N;i++){const a=md(i-1),b=md(i+1),dx=X[b]-X[a],dz=Z[b]-Z[a],l=Math.hypot(dx,dz)||1;TX[i]=dx/l;TZ[i]=dz/l;}
  for(let i=0;i<N;i++){const a=md(i-3),b=md(i+3),c1=TX[a]*TZ[b]-TZ[a]*TX[b],ang=Math.asin(Math.max(-1,Math.min(1,Math.abs(c1)))),R=ang>1e-4?60/ang:1e9;VL[i]=Math.min(33,Math.sqrt(1.0*R));}
  for(let p=0;p<2;p++)for(let i=0;i<N;i++){VL[i]=Math.min(VL[i],VL[md(i-1)]+0.9,VL[md(i+1)]+0.9);}
  // posizione sul binario: s in metri lungo l'anello, lato (+1 sinistra rispetto al verso crescente)
  function at(s,off){s=((s%L)+L)%L;const f=s/10,i=Math.floor(f),t=f-i,j=md(i+1);const x=X[i]+(X[j]-X[i])*t,z=Z[i]+(Z[j]-Z[i])*t,h=H[i]+(H[j]-H[i])*t,tx=TX[i]+(TX[j]-TX[i])*t,tz=TZ[i]+(TZ[j]-TZ[i])*t,l=Math.hypot(tx,tz)||1;
    // sinistra di chi va verso s crescente: (tz,-tx)
    return {x:x+tz/l*off,z:z-tx/l*off,h,tx:tx/l,tz:tz/l,i};}
  const LEFT=1;   // il verso crescente usa il binario di sinistra (+TO), il verso opposto quello di destra (-TO)
  // ---------- materiali ----------
  const ballTex=canvasTex(256,(g,n)=>{g.fillStyle='#6f6a62';g.fillRect(0,0,n,n);for(let k=0;k<5200;k++){const v=70+Math.random()*90|0;g.fillStyle=`rgb(${v},${v-4},${v-10})`;g.fillRect(Math.random()*n,Math.random()*n,2+Math.random()*3,2+Math.random()*3);}});
  ballTex.wrapS=ballTex.wrapT=THREE.RepeatWrapping;
  const slpTex=canvasTex(256,(g,n)=>{g.fillStyle='#625d55';g.fillRect(0,0,n,n);for(let k=0;k<2500;k++){const v=70+Math.random()*80|0;g.fillStyle=`rgb(${v},${v-4},${v-10})`;g.fillRect(Math.random()*n,Math.random()*n,2,2);}
    // traversine in cemento: 4 per riquadro (passo 0,6 m), lunghe quanto la larghezza
    for(let k=0;k<4;k++){const y=k*64+18;g.fillStyle='#a8a59c';g.fillRect(0,y,n,26);g.fillStyle='rgba(0,0,0,.18)';g.fillRect(0,y+22,n,4);}});
  slpTex.wrapS=slpTex.wrapT=THREE.RepeatWrapping;
  const ballM=new THREE.MeshStandardMaterial({map:ballTex,roughness:1,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  const slpM=new THREE.MeshStandardMaterial({map:slpTex,roughness:0.95,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
  const railM=new THREE.MeshStandardMaterial({color:0x9da2a6,metalness:0.85,roughness:0.32,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8});
  const railSideM=new THREE.MeshStandardMaterial({color:0x5a4434,roughness:0.85});
  const poleM=new THREE.MeshStandardMaterial({color:0x7d8a84,metalness:0.6,roughness:0.5});
  const wireM=new THREE.LineBasicMaterial({color:0x2a2c2e});
  const concM=new THREE.MeshStandardMaterial({color:0xb5b0a6,roughness:0.9}),deckM=new THREE.MeshStandardMaterial({color:0xaaa59b,roughness:0.9,side:THREE.DoubleSide});
  const platM=new THREE.MeshStandardMaterial({color:0x8f8b84,roughness:0.95});
  const yelM=new THREE.MeshBasicMaterial({color:0xf2c200});
  // ---------- pezzi di linea: 50 punti (500 m) per volta, costruiti quando la camera si avvicina ----------
  const CH=50,NC=Math.ceil(N/CH),chunks=new Array(NC).fill(null);
  function rib(P,U,I,pts,uvs){const b=P.length/3;pts.forEach(p=>P.push(p[0],p[1],p[2]));uvs.forEach(u=>U.push(u[0],u[1]));return b;}
  function buildChunk(c){const a=c*CH,b=Math.min(N,a+CH),G=new THREE.Group();
    const BP=[],BU=[],BI=[],SP=[],SU=[],SI=[],RP=[],RI=[],RS=[],RSI=[],DP=[],DI=[],WP=[],poles=[],piers=[];
    for(let i=a;i<=b;i++){const k=md(i),x=X[k],z=Z[k],h=H[k],nx=TZ[k],nz=-TX[k],s=i*10,br=RL.BR[k],last=i===a;
      // massicciata: sezione trapezia (sul ponte solo la parte superiore)
      const sec=br?[[-4.95,-0.34],[-4.8,-0.3],[4.8,-0.3],[4.95,-0.34]]:[[-6.3,-0.95],[-4.7,-0.3],[4.7,-0.3],[6.3,-0.95]];
      const base=BP.length/3;sec.forEach(([o,dy],q)=>{BP.push(x+nx*o,h+dy,z+nz*o);BU.push(q/(sec.length-1)*3,s/4);});
      if(i>a){const n=sec.length,p=base-n;for(let q=0;q<n-1;q++)BI.push(p+q,base+q,p+q+1,p+q+1,base+q,base+q+1);}
      // traversine e rotaie dei due binari
      [TO,-TO].forEach((o,ti)=>{const sb=SP.length/3;[-1.3,1.3].forEach((w,q)=>{SP.push(x+nx*(o+w),h-0.21,z+nz*(o+w));SU.push(q,s/2.4);});if(i>a){const p=sb-2;SI.push(p,sb,p+1,p+1,sb,sb+1);}
        [-0.7175,0.7175].forEach(r=>{const rb=RP.length/3,cx=x+nx*(o+r),cz=z+nz*(o+r);RP.push(cx-nx*0.036,h,cz-nz*0.036,cx+nx*0.036,h,cz+nz*0.036);if(i>a){const p=rb-4*2+0;}
          const sb2=RS.length/3;RS.push(cx-nx*0.036,h-0.02,cz-nz*0.036,cx-nx*0.036,h-0.2,cz-nz*0.036,cx+nx*0.036,h-0.02,cz+nz*0.036,cx+nx*0.036,h-0.2,cz+nz*0.036);});});
      // linea aerea: pali ogni 50 m all'esterno di ciascun binario
      if(k%5===0&&!RL.TU[k])for(const sd of[1,-1]){const px=x+nx*sd*5.1,pz=z+nz*sd*5.1;if(NW.free&&!NW.free(px,pz,0.6,{sw:true,bld:false,rail:false}))continue;poles.push([px,h-0.3,pz,Math.atan2(nx*sd,nz*sd)]);}   // (v254) mai un palo sulla carreggiata (passaggi a livello, strade lungo la linea)
      if(br&&k%3===0){const g=NW.Hg(x,z),hh=h-2.4-g;if(hh>1)piers.push([x,g-1,z,hh+1,Math.atan2(TX[k],TZ[k])]);}
      if(br){const db=DP.length/3;[[-5.2,-0.9],[5.2,-0.9],[-5.2,-2.4],[5.2,-2.4],[-5.5,0.25],[-5.2,0.25],[5.2,0.25],[5.5,0.25]].forEach(([o,dy])=>DP.push(x+nx*o,h+dy,z+nz*o));
        if(i>a&&RL.BR[md(i-1)]){const p=db-8;
          // impalcato: piano, fianchi, intradosso; parapetti bassi ai lati
          const Q=(q0,q1)=>{DI.push(p+q0,db+q0,p+q1,p+q1,db+q0,db+q1);};Q(0,1);Q(2,0);Q(1,3);Q(3,2);Q(0,5);Q(1,6);}}
      if(k%2===0&&!RL.TU[k])for(const o of[TO,-TO]){WP.push(x+nx*o,h+5.6,z+nz*o);}
    }
    // rotaie: nastri del piano di rotolamento (2 vertici per punto) e fianchi (4 vertici per punto)
    {const per=8;for(let i=1;i<=b-a;i++){for(let r=0;r<4;r++){const p=(i-1)*per+r*2,q=i*per+r*2;RI.push(p,q,p+1,p+1,q,q+1);const p2=(i-1)*16+r*4,q2=i*16+r*4;RSI.push(p2,q2,p2+1,p2+1,q2,q2+1,p2+2,p2+3,q2+2,q2+2,p2+3,q2+3);}}}
    const mk=(P,I,m,U)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));if(U)g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();const o=new THREE.Mesh(g,m);o.receiveShadow=true;G.add(o);return o;};
    mk(BP,BI,ballM,BU);mk(SP,SI,slpM,SU);mk(RP,RI,railM);mk(RS,RSI,railSideM);
    if(DI.length){const o=mk(DP,DI,deckM);o.castShadow=true;}
    // fili: contatto sopra ogni binario (segmenti fra punti consecutivi)
    if(WP.length>6){const A=[];for(let q=0;q+3*2<WP.length;q+=6){A.push(WP[q],WP[q+1],WP[q+2],WP[q+6],WP[q+7],WP[q+8]);A.push(WP[q+3],WP[q+4],WP[q+5],WP[q+9],WP[q+10],WP[q+11]);}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(A,3));G.add(new THREE.LineSegments(g,wireM));}
    if(poles.length){const pg=new THREE.CylinderGeometry(0.13,0.17,7.6,6).translate(0,3.8,0),ag=new THREE.BoxGeometry(0.12,0.12,4.6).translate(0,6.5,-2.2),im=new THREE.InstancedMesh(pg,poleM,poles.length),ia=new THREE.InstancedMesh(ag,poleM,poles.length),M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),S1=new THREE.Vector3(1,1,1),Y=new THREE.Vector3(0,1,0);
      poles.forEach(([x,y,z,r],q)=>{Q.setFromAxisAngle(Y,r);M4.compose(V.set(x,y,z),Q,S1);im.setMatrixAt(q,M4);ia.setMatrixAt(q,M4);});im.castShadow=true;G.add(im,ia);}
    if(piers.length){const pg=new THREE.BoxGeometry(6.5,1,2.2).translate(0,0.5,0),im=new THREE.InstancedMesh(pg,concM,piers.length),M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),S=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0);
      piers.forEach(([x,y,z,hh,r],q)=>{Q.setFromAxisAngle(Y,r);M4.compose(V.set(x,y,z),Q,S.set(1,hh,1));im.setMatrixAt(q,M4);});im.castShadow=true;G.add(im);}
    scene.add(G);return G;}
  function chunkCenter(c){const i=md(c*CH+CH/2);return[X[i],Z[i]];}
  // ---------- stazioni ----------
  const STZ=[];const stDone=new Set();
  const signTexF=n=>canvasTex(512,(g)=>{g.canvas.height=96;g.fillStyle='#1d4f91';g.fillRect(0,0,512,96);g.strokeStyle='#fff';g.lineWidth=5;g.strokeRect(6,6,500,84);g.fillStyle='#fff';g.font='bold 54px Arial';g.textAlign='center';g.fillText(n.toUpperCase(),256,68);});
  function buildStation(S){const k=S.i,x=X[k],z=Z[k],h=H[k],tx=TX[k],tz=TZ[k],nx=tz,nz=-tx,G=new THREE.Group(),ry=Math.atan2(tx,tz),dyn=[];
    const box=(w,hh,d,m,u,v,y,rot)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,hh,d),m);b.position.set(x+tx*u+nx*v,y,z+tz*u+nz*v);b.rotation.y=rot==null?ry:rot;b.castShadow=true;b.receiveShadow=true;G.add(b);return b;};
    const st=signTexF(S.n),stM=new THREE.MeshStandardMaterial({map:st,roughness:0.5,emissiveMap:st,emissive:0xffffff,emissiveIntensity:0.1});
    // banchine laterali alte 55 cm, con la linea gialla di sicurezza
    for(const sd of[1,-1]){const v=sd*5.75;box(4,0.85,250,platM,0,v,h+0.55-0.425);box(0.2,0.02,250,yelM,0,sd*4.45,h+0.56);
      dyn.push([x+nx*sd*3.75-tx*125,z+nz*sd*3.75-tz*125,x+nx*sd*3.75+tx*125,z+nz*sd*3.75+tz*125],[x+nx*sd*7.75-tx*125,z+nz*sd*7.75-tz*125,x+nx*sd*7.75+tx*125,z+nz*sd*7.75+tz*125]);
      // pensilina: pali e tetto
      for(let u=-36;u<=36;u+=12){box(0.2,3.2,0.2,poleM,u,sd*6.6,h+0.55+1.6);}box(3.6,0.18,80,new THREE.MeshStandardMaterial({color:0xd8d3c8,roughness:0.6}),0,sd*6.1,h+0.55+3.3);
      // cartelli blu col nome, come nelle stazioni italiane
      for(const u of[-90,-30,30,90]){const p=new THREE.Mesh(new THREE.PlaneGeometry(3.4,0.64),stM);const q=new THREE.Group();q.position.set(x+tx*u+nx*sd*7.2,h+0.55+2.6,z+tz*u+nz*sd*7.2);q.rotation.y=Math.atan2(-nx*sd,-nz*sd);p.rotation.y=0;q.add(p);
        const bk=new THREE.Mesh(new THREE.BoxGeometry(3.45,0.68,0.05),poleM);bk.position.z=-0.04;q.add(bk);G.add(q);}
      // lampioni sulla banchina
      for(let u=-110;u<=110;u+=22)box(0.12,4.5,0.12,poleM,u,sd*7.3,h+0.55+2.25);}
    // fabbricato viaggiatori sul lato verso il centro abitato
    const ci=NW.cityAt(x,z)||NW.cities.find(c=>Math.hypot(c.wx-x,c.wz-z)<1500);let bs=1;if(ci){const vx=ci.wx-x,vz=ci.wz-z;bs=Math.sign(vx*nx+vz*nz)||1;}
    const wallM=new THREE.MeshStandardMaterial({color:0xe9d7b0,roughness:0.9}),roofM2=new THREE.MeshStandardMaterial({color:0xa8492e,roughness:0.85});
    const gb=NW.Hg(x+nx*bs*15,z+nz*bs*15);const by=Math.max(h,gb);box(10,8,34,wallM,0,bs*14.5,by+4-0.3);const rf=box(11,1.2,35,roofM2,0,bs*14.5,by+8.2);
    {const p=new THREE.Mesh(new THREE.PlaneGeometry(9,1.6),stM);p.position.set(x+nx*bs*9.45,by+6.2,z+nz*bs*9.45);p.rotation.y=Math.atan2(-nx*bs,-nz*bs);G.add(p);}
    // finestre e porte sulla facciata verso i binari
    const winM=new THREE.MeshStandardMaterial({color:0x3a4650,roughness:0.3,emissive:0xffd590,emissiveIntensity:0});
    for(const fc of[9.44,19.56])for(let u=-14;u<=14;u+=4){for(const yy of[2,5]){const w=new THREE.Mesh(new THREE.PlaneGeometry(1.4,yy===2?2.4:1.8),winM);const sg=fc<10?-1:1;w.position.set(x+tx*u+nx*bs*fc,by+yy,z+tz*u+nz*bs*fc);w.rotation.y=Math.atan2(nx*bs*sg,nz*bs*sg);G.add(w);}}
    // cornici e zoccolo color mattone, come i fabbricati viaggiatori di una volta
    box(10.3,0.9,34.3,new THREE.MeshStandardMaterial({color:0x9a5a3a,roughness:0.9}),0,bs*14.5,by+0.15);box(10.2,0.35,34.2,new THREE.MeshStandardMaterial({color:0xcfc3a8,roughness:0.9}),0,bs*14.5,by+3.6);
    {const c0=[x+nx*bs*9.5,z+nz*bs*9.5],c1=[x+nx*bs*19.5,z+nz*bs*19.5],e=[tx*17,tz*17];dyn.push([c0[0]-e[0],c0[1]-e[1],c0[0]+e[0],c0[1]+e[1]],[c1[0]-e[0],c1[1]-e[1],c1[0]+e[0],c1[1]+e[1]],[c0[0]-e[0],c0[1]-e[1],c1[0]-e[0],c1[1]-e[1]],[c0[0]+e[0],c0[1]+e[1],c1[0]+e[0],c1[1]+e[1]]);}
    scene.add(G);const D=NWT&&NWT.addDyn?NWT.addDyn(dyn):null;return {G,D,winM,k,n:S.n};}
  // ---------- passaggi a livello ----------
  const armTex=canvasTex(256,(g,n)=>{g.canvas.height=32;for(let k=0;k<8;k++){g.fillStyle=k%2?'#ffffff':'#d81e1e';g.fillRect(k*32,0,32,32);}});
  const armM=new THREE.MeshStandardMaterial({map:armTex,roughness:0.6}),postM=new THREE.MeshStandardMaterial({color:0xe8e8e8,roughness:0.6}),lampOff=new THREE.MeshStandardMaterial({color:0x3a0806,emissive:0xff1a08,emissiveIntensity:0});
  const lampOn=new THREE.MeshStandardMaterial({color:0x3a0806,emissive:0xff1a08,emissiveIntensity:3.2,toneMapped:false});
  const crossTex=canvasTex(256,(g,n)=>{g.clearRect(0,0,n,n);g.save();g.translate(128,128);for(const a of[0.75,-0.75]){g.save();g.rotate(a);g.fillStyle='#d81e1e';g.fillRect(-120,-16,240,32);g.fillStyle='#fff';g.fillRect(-114,-10,228,20);g.restore();}g.restore();});
  const crossM=new THREE.MeshStandardMaterial({map:crossTex,transparent:true,alphaTest:0.4,side:THREE.DoubleSide,roughness:0.6});
  const LCS=F.lc.map(e=>{const s=e.i*10,ri=e.ri,R=NW.roads[ri];if(!R)return null;
    // ascissa dell'incrocio lungo la strada
    let cR=0,bd=1e9;const p=at(s,0);for(let k=0;k<R.N-1;k++){const ax=R.X[k],az=R.Z[k],ex=R.X[k+1]-ax,ez=R.Z[k+1]-az,l2=ex*ex+ez*ez||1;let t=((p.x-ax)*ex+(p.z-az)*ez)/l2;t=Math.max(0,Math.min(1,t));const d=Math.hypot(p.x-ax-ex*t,p.z-az-ez*t);if(d<bd){bd=d;cR=R.cum[k]+Math.sqrt(l2)*t;}}
    return {s,ri,R,cR,w:R.w,x:p.x,z:p.z,h:e.h,a:e.a,built:null,close:0,ang:0,closed:false,dyn:null,bellT:0};}).filter(Boolean);
  function buildLC(C){const G=new THREE.Group(),hw=C.w/2,arms=[],lamps=[];
    // (v268) pali, croci e semibarriere si dispongono lungo la STRADA (non lungo i binari): con un incrocio obliquo prima finivano in mezzo alla carreggiata.
    // Direzione della strada all'incrocio e distanza dai binari corretta per l'angolo; ogni palo sta 0,7 m oltre il bordo, e se lì c'è un'altra strada si allontana
    const R=C.R;let k0=0;for(let k=0;k<R.N-1;k++)if(R.cum[k]<=C.cR)k0=k;const tx0=R.X[k0+1]-R.X[k0],tz0=R.Z[k0+1]-R.Z[k0],tl=Math.hypot(tx0,tz0)||1,rx=tx0/tl,rz=tz0/tl,qx=-rz,qz=rx;
    const ra=Math.abs(Math.sin(Math.atan2(rz,rx)-C.a))||1,dS=Math.min(16,7.6/Math.max(0.45,ra));
    for(const side of[1,-1])for(const edge of[1,-1]){let off=hw+0.7,ox=0,oz=0;for(let tr=0;tr<5;tr++){ox=C.x+rx*side*dS+qx*edge*off;oz=C.z+rz*side*dS+qz*edge*off;if(!NW.free||NW.free(ox,oz,0.4,{sw:true,bld:false,rail:false}))break;off+=0.6;}const y=NW.H(ox,oz);
      const post=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.1,2.6,8).translate(0,1.3,0),postM);post.position.set(ox,y,oz);post.castShadow=true;G.add(post);
      const bx=new THREE.Mesh(new THREE.BoxGeometry(0.4,0.9,0.35),new THREE.MeshStandardMaterial({color:0x222222}));bx.position.set(ox,y+0.6,oz);G.add(bx);
      // due luci rosse sulla testata, rivolte alla strada
      const lp=[];for(const o of[-0.22,0.22]){const l=new THREE.Mesh(new THREE.CircleGeometry(0.11,12),lampOff);l.position.set(ox+qx*o+rx*side*0.2,y+2.25,oz+qz*o+rz*side*0.2);l.rotation.y=Math.atan2(rx*side,rz*side);G.add(l);lp.push(l);}lamps.push(lp);
      const cr=new THREE.Mesh(new THREE.PlaneGeometry(1.4,1.4),crossM);cr.position.set(ox,y+3.15,oz);cr.rotation.y=Math.atan2(rx*side,rz*side);G.add(cr);
      const cr2=cr.clone();cr2.position.y+=0.55;cr2.scale.set(0.8,0.8,0.8);G.add(cr2);   // croce doppia: due binari
      // asta: perno sul palo, lunga mezza carreggiata
      const pv=new THREE.Group();pv.position.set(ox,y+1.05,oz);pv.rotation.y=Math.atan2(-qx*edge,-qz*edge);const arm=new THREE.Mesh(new THREE.BoxGeometry(0.1,0.1,hw+0.2).translate(0,0,(hw+0.2)/2),armM);pv.add(arm);G.add(pv);
      arms.push({pv,ox,oz,ex:-qx*edge,ez:-qz*edge,len:hw+0.2});}
    scene.add(G);C.built={G,arms,lamps};}
  // ---------- treni ----------
  const STOPS=F.st.map(s=>s.i*10);const TRL=49;
  const trains=[];for(const[dir,s0]of[[1,0],[1,L/2],[-1,L/4],[-1,L*3/4]]){trains.push({dir,s:s0,v:0,dwell:0,next:-1,g:null,cars:null,lastSt:-1,hornL:null});}
  // il modello: due casse (motrice e rimorchiata), separate per seguire le curve
  let TPL=null;function tpl(){if(TPL!==null)return TPL;TPL=false;const Mo=typeof MODELS!=='undefined'&&MODELS.hd_train;if(!Mo)return TPL;try{const sc=Mo.scene;sc.updateMatrixWorld(true);const A=new THREE.Group(),B=new THREE.Group(),lights=[];
      sc.traverse(o=>{if(!o.isMesh)return;const bb=new THREE.Box3().setFromObject(o),cx=(bb.min.x+bb.max.x)/2,m=o.clone();m.matrixAutoUpdate=false;const M=o.matrixWorld.clone();const grp=cx>-11.3?A:B,c0=grp===A?1.15:-23.2;
        M.premultiply(new THREE.Matrix4().makeTranslation(-c0,0,0));m.matrix.copy(M);m.castShadow=true;if(m.material&&/light|emission/.test(m.material.name||'')){m.material=m.material.clone();lights.push(m.material);}grp.add(m);});
      TPL={A,B,lights};}catch(e){console.warn('modello treno',e);}return TPL;}
  function boxCar(front){const g=new THREE.Group(),w=new THREE.MeshStandardMaterial({color:0xf2f2ee,roughness:0.5}),b=new THREE.MeshStandardMaterial({color:0x1d4f91,roughness:0.5}),gl=new THREE.MeshStandardMaterial({color:0x1a2228,roughness:0.2,metalness:0.4});
    const body=new THREE.Mesh(new THREE.BoxGeometry(24,3.1,2.9),w);body.position.y=2.2;g.add(body);const st=new THREE.Mesh(new THREE.BoxGeometry(24.05,0.5,2.95),b);st.position.y=1.5;g.add(st);
    const win=new THREE.Mesh(new THREE.BoxGeometry(22,0.9,2.95),gl);win.position.y=2.6;g.add(win);if(front){const n=new THREE.Mesh(new THREE.BoxGeometry(0.6,2.6,2.7),new THREE.MeshStandardMaterial({color:0xd8261e}));n.position.set(12,2.1,0);g.add(n);}g.traverse(o=>{if(o.isMesh)o.castShadow=true;});return g;}
  function makeTrain(T){const P=tpl(),g=new THREE.Group();T.cars=[];if(P){const a=P.A.clone(),b=P.B.clone();T.cars=[a,b];T.lights=P.lights;}else T.cars=[boxCar(true),boxCar(false)];T.cars.forEach(c=>g.add(c));scene.add(g);T.g=g;}
  // ---------- suoni: rotolamento, tromba, campanella ----------
  let SND=null;function snd(){if(SND||!AC)return SND;try{const b=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=b.getChannelData(0);let lp=0;for(let i=0;i<d.length;i++){lp=lp*0.97+(Math.random()*2-1)*0.03;d[i]=lp*6+(Math.random()*2-1)*0.08;}
    const src=AC.createBufferSource();src.buffer=b;src.loop=true;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=700;const g=AC.createGain();g.gain.value=0;src.connect(f).connect(g).connect(ACOUT());src.start();
    const bg=AC.createGain();bg.gain.value=0;bg.connect(ACOUT());SND={g,f,bg,bellT:0};}catch(e){SND=false;}return SND;}
  // (v254) tromba del treno a due toni, come sui treni italiani: nota alta poi nota bassa (a volte solo una lunga), timbro di tromba ad aria con vibrato leggero
  function horn(vol){if(!AC||vol<0.02)return;const t=AC.currentTime,two=Math.random()<0.7,seq=two?[[0,0.5,[622,740]],[0.55,0.75,[523,622]]]:[[0,1.2,[554,659]]],out=AC.createGain();out.gain.value=0.16*vol*(CFG.vTraf??1);
    const lf=AC.createBiquadFilter();lf.type='lowpass';lf.frequency.value=2200;out.connect(lf).connect(ACOUT());
    for(const[t0,du,fs]of seq){const g=AC.createGain();g.gain.setValueAtTime(0,t+t0);g.gain.linearRampToValueAtTime(1,t+t0+0.06);g.gain.setValueAtTime(1,t+t0+du-0.08);g.gain.linearRampToValueAtTime(0,t+t0+du);g.connect(out);
      for(const f of fs){const o=AC.createOscillator(),v=AC.createOscillator(),vg=AC.createGain();o.type='sawtooth';o.frequency.value=f;v.frequency.value=5.5;vg.gain.value=f*0.004;v.connect(vg).connect(o.frequency);const bp=AC.createBiquadFilter();bp.type='peaking';bp.frequency.value=f*2;bp.gain.value=6;o.connect(bp).connect(g);o.start(t+t0);v.start(t+t0);o.stop(t+t0+du+0.05);v.stop(t+t0+du+0.05);}}}
  // (v254) campanella elettromeccanica del passaggio a livello: colpi rapidi su una campana di metallo (fondamentale e parziali non armoniche, attacco secco, coda breve)
  function bell(vol){if(!AC||vol<0.02)return;const t=AC.currentTime,g=AC.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(0.11*vol*(CFG.vTraf??1),t+0.004);g.gain.exponentialRampToValueAtTime(0.002,t+0.32);g.connect(ACOUT());
    [[1210,1],[2890,0.45],[4370,0.22]].forEach(([f,a])=>{const o=AC.createOscillator(),gg=AC.createGain();o.type='sine';o.frequency.value=f*(0.995+Math.random()*0.01);gg.gain.value=a;o.connect(gg).connect(g);o.start(t);o.stop(t+0.34);});}
  function crack(vol){if(!AC)return;const t=AC.currentTime,n=AC.createBufferSource(),b=AC.createBuffer(1,AC.sampleRate*0.3|0,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3);n.buffer=b;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=1800;f.Q.value=0.8;const g=AC.createGain();g.gain.value=0.5*vol;n.connect(f).connect(g).connect(ACOUT());n.start(t);}
  // ---------- distanza lungo l'anello ----------
  const ahead=(from,to,dir)=>{let d=(to-from)*dir;d=((d%L)+L)%L;return d;};
  // ---------- tick ----------
  let simT=0,dynTrain=[];const FLY=[];
  // auto del traffico: davanti a un passaggio a livello chiuso si fermano (chiamata dal traffico di 14)
  const LCbyR=new Map();LCS.forEach(C=>{let l=LCbyR.get(C.ri);if(!l)LCbyR.set(C.ri,l=[]);l.push(C);});
  window.__lcGap=(e,dir,s)=>{const l=LCbyR.get(e.ri);if(!l)return 1e9;const R=NW.roads[e.ri],c0=R.cum[e.i0],c1=R.cum[e.i1];let g=1e9;for(const C of l){if(!C.closed&&C.close<0.05)continue;if(C.cR<c0-1||C.cR>c1+1)continue;const sL=dir?(c1-C.cR):(C.cR-c0),d=sL-s;if(d>2&&d<80)g=Math.min(g,d-9.5);}return g;};
  function tick(dt){if(!started)return;dt=Math.min(dt,0.1);simT+=dt;const cx=camera.position.x,cz=camera.position.z;
    // pezzi di linea vicini
    for(let c=0;c<NC;c++){const[x,z]=chunkCenter(c),d=Math.abs(x-cx)+Math.abs(z-cz);if(d<2600&&!chunks[c])chunks[c]=buildChunk(c);else if(d>3600&&chunks[c]){scene.remove(chunks[c]);chunks[c].traverse(o=>{if(o.geometry)o.geometry.dispose();});chunks[c]=null;}}
    // stazioni vicine
    F.st.forEach((S,q)=>{const x=X[S.i],z=Z[S.i],d=Math.abs(x-cx)+Math.abs(z-cz);if(d<2200&&!STZ[q])STZ[q]=buildStation(S);else if(d>3200&&STZ[q]){scene.remove(STZ[q].G);if(STZ[q].D)NWT.remDyn(STZ[q].D);STZ[q]=null;}
      if(STZ[q])STZ[q].winM.emissiveIntensity=NIGHT?0.9:0;});
    // treni: marcia, fermate, velocità ammessa
    for(const T of trains){if(T.dwell>0){T.dwell-=dt;T.v=0;if(T.dwell<=0)T.lastSt=T.next;}else{
        // prossima fermata nel verso di marcia (il treno si ferma con la testa 24 m oltre il centro della banchina)
        let best=1e9,bi=-1;STOPS.forEach((s,q)=>{if(q===T.lastSt)return;const d=ahead(T.s,s+T.dir*24,T.dir);if(d<best){best=d;bi=q;}});T.next=bi;
        const i=md(Math.floor(T.s/10));let vl=VL[i];for(let k=1;k<30;k+=3)vl=Math.min(vl,VL[md(i+T.dir*k)]+Math.sqrt(2*0.6*k*10));
        const vs=Math.sqrt(2*0.75*Math.max(0,best-1));const vt=Math.min(vl,vs);T.v+=Math.max(-1.1*dt,Math.min(0.7*dt,vt-T.v));if(best<1.5&&T.v<0.6){T.v=0;T.dwell=28;}
        T.s=((T.s+T.dir*T.v*dt)%L+L)%L;}
      // posa delle casse
      const off=T.dir>0?TO*LEFT:-TO*LEFT,fr=at(T.s,off),dc=Math.abs(fr.x-cx)+Math.abs(fr.z-cz);if(dc>2200){if(T.g)T.g.visible=false;continue;}
      if(!T.g)makeTrain(T);T.g.visible=true;
      T.cars.forEach((c,q)=>{const sc=T.s-T.dir*(12.3+q*24.4),a=at(sc-T.dir*8.5,off),b=at(sc+T.dir*8.5,off);c.position.set((a.x+b.x)/2,(a.h+b.h)/2,(a.z+b.z)/2);c.rotation.set(0,Math.atan2(-(b.z-a.z),b.x-a.x),0);
        c.rotateZ(Math.atan2(b.h-a.h,Math.hypot(b.x-a.x,b.z-a.z)));});
      if(T.lights)T.lights.forEach(m=>{if(m.emissive)m.emissiveIntensity=NIGHT||DAYLV<0.45?2.2:0.6;});}
    // urti: le casse dei treni vicini al giocatore sono ostacoli
    if(NWT&&NWT.addDyn){if(dynTrain.length){dynTrain.forEach(D=>NWT.remDyn(D));dynTrain=[];}
      for(const T of trains){if(!T.g||!T.g.visible)continue;for(const c of T.cars){const dx=c.position.x-pl.x,dz=c.position.z-pl.z;if(Math.abs(dx)+Math.abs(dz)>45)continue;const a=-c.rotation.y,ux=Math.cos(a),uz=Math.sin(a),vx=-uz,vz=ux,hl=12.2,hw=1.55,P=[[-hl,-hw],[hl,-hw],[hl,hw],[-hl,hw]].map(([p,q])=>[c.position.x+ux*p+vx*q,c.position.z+uz*p+vz*q]);
        dynTrain.push(NWT.addDyn([0,1,2,3].map(k=>[P[k][0],P[k][1],P[(k+1)%4][0],P[(k+1)%4][1]])));}}}
    // (v254) PASSAGGI A LIVELLO come quelli veri: quando il treno è a ~25 s (o a 150 m) si accendono le luci rosse alternate e suona la campanella;
    // dopo 5 s le semibarriere scendono (8 s); restano giù finché la coda del treno non ha passato l'incrocio, poi si rialzano (6 s) e luci e campanella tacciono.
    // Le sbarre abbassate sono un ostacolo vero; se le prendi forte (oltre ~25 km/h) si spezzano e volano via; si rimettono a posto quando il passaggio si riapre.
    const S=snd();
    for(const C of LCS){let want=false,occ=false;for(const T of trains){const d=ahead(T.s,C.s,T.dir),back=ahead(C.s,T.s,T.dir);if(back<TRL+14){occ=true;want=true;}else if(d<150||(d<1300&&d/Math.max(3,T.v)<25)){want=true;}
        if(d<520&&d>60&&T.v>8&&C.hornT!==T&&Math.abs(C.x-pl.x)+Math.abs(C.z-pl.z)<1400){C.hornT=T;horn(Math.max(0,1-Math.hypot(C.x-pl.x,C.z-pl.z)/900));}}
      if(C.ph==null){C.ph='open';C.pt=0;}C.pt+=dt;
      if(want){if(C.ph==='open'||C.ph==='up'){C.ph='warn';C.pt=0;}else if(C.ph==='warn'&&C.pt>5){C.ph='down';C.pt=0;}}
      else if(C.ph==='warn'||C.ph==='down'){C.ph='up';C.pt=0;}else if(C.ph==='up'&&C.close<=0.001){C.ph='open';C.pt=0;}
      const tgt=C.ph==='down'?1:0,rate=C.ph==='down'?1/8:1/6;C.close=Math.max(0,Math.min(1,C.close+Math.sign(tgt-C.close)*Math.min(Math.abs(tgt-C.close),rate*dt)));
      C.closed=C.ph==='warn'||C.ph==='down';const dd=Math.abs(C.x-cx)+Math.abs(C.z-cz);
      if(dd<900&&!C.built)buildLC(C);else if(dd>1500&&C.built){scene.remove(C.built.G);C.built=null;if(C.dyn){NWT.remDyn(C.dyn);C.dyn=null;}}
      const lit=C.ph==='warn'||C.ph==='down'||(C.ph==='up'&&C.close>0.05);
      if(C.built){const e=C.close,ee=e*e*(3-2*e),ang=(1-ee)*Math.PI/2*0.97;C.built.arms.forEach(A=>{A.pv.rotation.x=-ang;});const ph=(simT*1.6)%1<0.5;
        C.built.lamps.forEach(lp=>{lp[0].material=lit&&ph?lampOn:lampOff;lp[1].material=lit&&!ph?lampOn:lampOff;});
        // campanella: dall'accensione delle luci finché le sbarre non sono giù (poi tace, come sulle linee italiane), e di nuovo mentre si rialzano
        const ring=C.ph==='warn'||(C.ph==='down'&&C.close<0.999)||(C.ph==='up'&&C.close>0.05);if(ring){const dp=Math.hypot(C.x-pl.x,C.z-pl.z);C.bellT-=dt;if(C.bellT<=0&&dp<380){C.bellT=0.24;bell(1-dp/380);}}
        // sbarre spezzate: si rimettono quando il passaggio è di nuovo aperto
        if(C.ph==='open')C.built.arms.forEach(A=>{if(A.broken){A.broken=false;A.pv.children[0].visible=true;}});
        // urto forte contro una sbarra abbassata: si spezza
        if(C.close>0.6){const v=Math.abs(pl.vx||0),fx=Math.cos(pl.h),fz=-Math.sin(pl.h);for(const A of C.built.arms){if(A.broken)continue;const ax=A.ox,az=A.oz,bx=A.ox+A.ex*A.len,bz=A.oz+A.ez*A.len,ex=bx-ax,ez=bz-az,l2=ex*ex+ez*ez||1;let t=((pl.x-ax)*ex+(pl.z-az)*ez)/l2;t=Math.max(0,Math.min(1,t));const qx=ax+ex*t,qz=az+ez*t,dx=qx-pl.x,dz=qz-pl.z,dq=Math.hypot(dx,dz);
            if(v>7&&dq<2.6+v*0.08&&(dx*fx+dz*fz)*Math.sign(pl.vx||1)>0){A.broken=true;const arm=A.pv.children[0];arm.updateMatrixWorld();const piece=arm.clone();piece.matrixAutoUpdate=true;arm.matrixWorld.decompose(piece.position,piece.quaternion,piece.scale);arm.visible=false;scene.add(piece);
              const sv=Math.sign(pl.vx||1)*v;FLY.push({m:piece,vx:fx*sv*0.7+(Math.random()-0.5)*3,vy:3+Math.random()*2.5,vz:fz*sv*0.7+(Math.random()-0.5)*3,wx:(Math.random()-0.5)*9,wz:(Math.random()-0.5)*9,t:0});
              pl.vx*=0.93;crack(Math.min(1,v/20));if(typeof thump==='function')thump(0.6);if(C.dyn){NWT.remDyn(C.dyn);C.dyn=null;}}}}}
      // sbarre abbassate (e non spezzate) = ostacolo
      const shut=C.close>0.6&&C.built;if(shut&&!C.dyn&&NWT.addDyn){const W=C.built.arms.filter(A=>!A.broken).map(A=>[A.ox,A.oz,A.ox+A.ex*A.len,A.oz+A.ez*A.len]);if(W.length)C.dyn=NWT.addDyn(W);}else if(!shut&&C.dyn){NWT.remDyn(C.dyn);C.dyn=null;}}
    // pezzi di sbarra che volano e cadono
    for(let q=FLY.length-1;q>=0;q--){const F=FLY[q];F.t+=dt;const m=F.m,g=NW.H(m.position.x,m.position.z)+0.06;F.vy-=9.8*dt;m.position.x+=F.vx*dt;m.position.y+=F.vy*dt;m.position.z+=F.vz*dt;m.rotation.x+=F.wx*dt;m.rotation.z+=F.wz*dt;
      if(m.position.y<g){m.position.y=g;F.vy*=-0.25;F.vx*=0.6;F.vz*=0.6;F.wx*=0.5;F.wz*=0.5;}if(F.t>25){scene.remove(m);FLY.splice(q,1);}}
    // (v254) tromba del treno: ogni tanto lungo la linea (e alla partenza dalle stazioni) se è abbastanza vicino da sentirla
    for(const T of trains){if(!T.g||!T.g.visible)continue;const c=T.cars&&T.cars[0];if(!c)continue;const dp=Math.hypot(c.position.x-pl.x,c.position.z-pl.z);if(T.hT==null)T.hT=20+Math.random()*60;
      if(T.dwell>0&&T.dwell<1.5&&!T.dep){T.dep=1;if(dp<900)horn(Math.max(0,1-dp/900)*0.8);}if(T.dwell<=0)T.dep=0;
      T.hT-=dt;if(T.hT<=0){T.hT=50+Math.random()*90;if(T.v>10&&dp<1200)horn(Math.max(0,1-dp/1200));}}
    // rombo del treno più vicino
    if(S){let dmin=1e9,v=0;for(const T of trains){if(!T.g||!T.g.visible)continue;for(const c of T.cars){const d=Math.hypot(c.position.x-pl.x,c.position.z-pl.z);if(d<dmin){dmin=d;v=T.v;}}}
      const k=Math.max(0,1-dmin/380)*Math.min(1,v/12+0.08);S.g.gain.setTargetAtTime(0.32*k*k,AC.currentTime,0.25);S.f.frequency.setTargetAtTime(300+v*28,AC.currentTime,0.3);}}
  window.__ferr={trains,LCS,N,L,at,STOPS,tick:dt=>tick(dt)};
  return {tick,at,trains,LCS,L,near:(x,z,r)=>RL.near(x,z,r)};}catch(e){console.warn('ferrovia',e);return null;}})();
