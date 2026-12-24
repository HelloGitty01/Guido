// Guido · 14c centro prove — parte del codice del gioco (i file in js/ condividono lo stesso spazio globale e vengono eseguiti in ordine)
// =====================================================================================
// ================= CENTRO PROVE SEGRETO (v224) =================
// A sud dello svincolo di Valdorna, dietro una recinzione: anello di alta velocità (2,9 km), circuito di guida, piazzale dinamico con i coni.
// Cancello con sbarra e garitta, hangar, torre di controllo, prototipi camuffati (uno gira sull'anello). Cronometro sul giro dell'anello.
// Le strade sono in 03 (PGDEF); qui tutto il resto. Sulla mappa non compare: è segreto.
// =====================================================================================
const PGRO=(()=>{const D=window.PGDEF;if(!D||!NW)return null;try{
  const h0=D.h,X0=17730,X1=19070,Z0=16350,Z1=16880,GX=18120,G=new THREE.Group();let built=false,inside=false,welcomed=false;
  const M=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:0.8},o||{}));
  const box=(w,h,d,m,x,y,z,ry)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y+h/2,z);if(ry)b.rotation.y=ry;b.castShadow=true;b.receiveShadow=true;G.add(b);return b;};
  const dyn=[];const seg=(x1,z1,x2,z2)=>dyn.push([x1,z1,x2,z2]);
  // mimetica dei prototipi: macchie bianche e nere arrotolate
  const camo=canvasTex(256,(g,n)=>{g.fillStyle='#e8e8e8';g.fillRect(0,0,n,n);for(let k=0;k<90;k++){g.fillStyle=k%3?'#111':'#7a7a7a';g.beginPath();const x=Math.random()*n,y=Math.random()*n;g.moveTo(x,y);
    for(let q=0;q<6;q++)g.quadraticCurveTo(x+(Math.random()-0.5)*60,y+(Math.random()-0.5)*60,x+(Math.random()-0.5)*50,y+(Math.random()-0.5)*50);g.fill();}});camo.wrapS=camo.wrapT=THREE.RepeatWrapping;
  const camoM=new THREE.MeshStandardMaterial({map:camo,roughness:0.55,metalness:0.2});
  function proto(k){let m;try{m=makeCar(k,0xffffff,true,false);}catch(e){return null;}m.traverse(o=>{if(!o.isMesh||!o.material)return;const mm=Array.isArray(o.material)?o.material:[o.material];
      o.material=mm.map(q=>{if(!q.color)return q;const c=q.color,lum=c.r*0.3+c.g*0.59+c.b*0.11;return lum>0.55&&!q.transparent&&(q.metalness||0)<0.8?camoM:q;});if(o.material.length===1)o.material=o.material[0];});return m;}
  const signTex=(lines,bg,fg)=>canvasTex(512,(g)=>{g.canvas.height=256;g.fillStyle=bg;g.fillRect(0,0,512,256);g.strokeStyle=fg;g.lineWidth=10;g.strokeRect(10,10,492,236);g.fillStyle=fg;g.textAlign='center';
    lines.forEach((l,i)=>{g.font=(i?'bold 34px':'bold 58px')+' Arial';g.fillText(l,256,i?110+i*44:86);});});
  function build(){if(built)return;built=true;
    // recinzione: pali ogni 4 m, rete semitrasparente, filo spinato; aperta al cancello
    const netTex=canvasTex(64,(g,n)=>{g.clearRect(0,0,n,n);g.strokeStyle='rgba(200,205,210,.9)';g.lineWidth=2;for(let k=-n;k<n*2;k+=12){g.beginPath();g.moveTo(k,0);g.lineTo(k+n,n);g.stroke();g.beginPath();g.moveTo(k+n,0);g.lineTo(k,n);g.stroke();}});netTex.wrapS=netTex.wrapT=THREE.RepeatWrapping;
    const netM=new THREE.MeshStandardMaterial({map:netTex,transparent:true,alphaTest:0.3,side:THREE.DoubleSide,roughness:0.6,metalness:0.4}),postM=M(0x6d7378,{metalness:0.6,roughness:0.5});
    const SD=[[X0,Z0,X1,Z0],[X1,Z0,X1,Z1],[X1,Z1,GX+7,Z1],[GX-7,Z1,X0,Z1],[X0,Z1,X0,Z0]],posts=[];
    for(const[ax,az,bx,bz]of SD){const L=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/L,uz=(bz-az)/L;for(let s=0;s<L-0.01;s+=40){const e=Math.min(L,s+40),x0=ax+ux*s,z0=az+uz*s,x1=ax+ux*e,z1=az+uz*e,len=e-s,cxm=(x0+x1)/2,czm=(z0+z1)/2,y=NW.H(cxm,czm);
        const p=new THREE.Mesh(new THREE.PlaneGeometry(len,2.4),netM);p.position.set(cxm,y+1.25,czm);p.rotation.y=Math.atan2(-uz,ux);G.add(p);for(let q=0;q<=len;q+=4)posts.push([x0+ux*q,z0+uz*q]);seg(x0,z0,x1,z1);}}
    netM.map.repeat.set(1,1);
    {const im=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05,0.05,2.7,5).translate(0,1.35,0),postM,posts.length),M4=new THREE.Matrix4(),V=new THREE.Vector3();posts.forEach(([x,z],q)=>{M4.makeTranslation(x,NW.H(x,z),z);im.setMatrixAt(q,M4);});G.add(im);}
    // cancello: garitta, sbarra, cartelli
    const gy=NW.H(GX,Z1+2);box(3,2.8,3,M(0xe6e2d8),GX+7.5,gy,Z1+3);box(3.4,0.25,3.4,M(0x3a3e42),GX+7.5,gy+2.8,Z1+3);
    {const w=new THREE.Mesh(new THREE.PlaneGeometry(2.4,1.1),M(0x29404f,{roughness:0.2,metalness:0.4,emissive:0xffe0a0,emissiveIntensity:0}));w.position.set(GX+5.98,gy+1.7,Z1+3);w.rotation.y=-Math.PI/2;G.add(w);PG.win=w.material;}
    PG.bar=new THREE.Group();PG.bar.position.set(GX+5.6,gy+1.0,Z1+6);const arm=new THREE.Mesh(new THREE.BoxGeometry(11,0.12,0.12).translate(-5.5,0,0),new THREE.MeshStandardMaterial({map:canvasTex(256,(g,n)=>{g.canvas.height=32;for(let k=0;k<8;k++){g.fillStyle=k%2?'#fff':'#d81e1e';g.fillRect(k*32,0,32,32);}})}));PG.bar.add(arm);G.add(PG.bar);
    box(0.4,1.1,0.4,M(0xd8d8d8),GX+5.6,gy,Z1+6);
    {const t=signTex(['CENTRO PROVE','AREA RISERVATA','VIETATO L\'ACCESSO','AI NON AUTORIZZATI'],'#ffffff','#c8102e'),p=new THREE.Mesh(new THREE.PlaneGeometry(3.2,1.6),new THREE.MeshStandardMaterial({map:t,roughness:0.6}));p.position.set(GX-7,gy+2.1,Z1+8);G.add(p);box(0.1,1.4,0.1,postM,GX-8.3,gy,Z1+7.95);box(0.1,1.4,0.1,postM,GX-5.7,gy,Z1+7.95);}
    {const t=signTex(['VALDOVIA AUTO','reparto collaudi','sorvegliato 24 h'],'#1a1a1a','#f2c200'),p=new THREE.Mesh(new THREE.PlaneGeometry(3.2,1.6),new THREE.MeshStandardMaterial({map:t,roughness:0.6}));p.position.set(GX+12,gy+2.1,Z1+8);G.add(p);box(0.1,1.4,0.1,postM,GX+10.7,gy,Z1+7.95);box(0.1,1.4,0.1,postM,GX+13.3,gy,Z1+7.95);}
    // hangar e torre di controllo nella fascia nord, fra l'anello e la recinzione
    const hM=M(0xb9c0c6,{metalness:0.5,roughness:0.45}),dM=M(0x4a5056,{metalness:0.4});
    for(const[x,w]of[[18300,46],[18420,46],[18560,36]]){const y=NW.H(x,16842);box(w,11,24,hM,x,y-0.3,16842);box(w*0.8,8,0.2,dM,x,y-0.3,16829.9);
      const rf=new THREE.Mesh(new THREE.CylinderGeometry(12.4,12.4,w+0.4,20,1,false,0,Math.PI).rotateZ(Math.PI/2).rotateX(Math.PI/2),hM);rf.scale.set(1,0.25,1);rf.position.set(x,y+10.7,16842);rf.rotation.y=0;G.add(rf);
      seg(x-w/2,16830,x+w/2,16830);seg(x-w/2,16854,x+w/2,16854);seg(x-w/2,16830,x-w/2,16854);seg(x+w/2,16830,x+w/2,16854);}
    {const x=18210,z=16842,y=NW.H(x,z);box(6,16,6,M(0xe6e2d8),x,y-0.3,z);const gl=new THREE.MeshStandardMaterial({color:0x22313c,roughness:0.15,metalness:0.6,emissive:0x9fd8ff,emissiveIntensity:0});box(8,3.4,8,gl,x,y+15.7,z);box(8.6,0.4,8.6,M(0x3a3e42),x,y+19.1,z);PG.tw=gl;
      seg(x-3,z-3,x+3,z-3);seg(x+3,z-3,x+3,z+3);seg(x+3,z+3,x-3,z+3);seg(x-3,z+3,x-3,z-3);}
    // prototipi camuffati parcheggiati davanti agli hangar
    [['berlina',18290],['suv',18310],['hellcat',18412],['sw',18430]].forEach(([k,x])=>{const m=proto(k);if(!m)return;const z=16822,y=NW.H(x,z);m.position.set(x,y,z);m.rotation.y=Math.PI/2;G.add(m);seg(x-1,z-2.3,x+1,z+2.3);});
    // piazzale: slalom e cambio di corsia con i coni del cantiere; righe di frenata
    const cone=(x,z)=>{let m=null;if(typeof HDX!=='undefined'&&HDX&&HDX.roadProp)m=HDX.roadProp('cone',0);if(!m){m=new THREE.Mesh(new THREE.ConeGeometry(0.22,0.7,10).translate(0,0.35,0),M(0xff6a00));}m.position.set(x,NW.H(x,z),z);G.add(m);};
    for(let x=18090;x<=18270;x+=18)cone(x,16550);
    for(const[x,z]of[[18100,16640],[18100,16644],[18112,16640],[18112,16644],[18150,16652],[18150,16656],[18162,16652],[18162,16656],[18200,16640],[18200,16644],[18212,16640],[18212,16644]])cone(x,z);
    {const lm=new THREE.MeshBasicMaterial({color:0xf2f2f2,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-12});
      // linea del traguardo sull'anello (rettilineo sud) e scacchi
      const fz=D.cz-D.oz,fl=new THREE.Mesh(new THREE.PlaneGeometry(1.2,15).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:canvasTex(64,(g,n)=>{for(let a=0;a<2;a++)for(let b=0;b<16;b++){g.fillStyle=(a+b)%2?'#111':'#f2f2f2';g.fillRect(a*32,b*4,32,4);}}),polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-12}));
      fl.position.set(18400,h0+0.07,fz);G.add(fl);
      for(let x=18080;x<18290;x+=30){const s=new THREE.Mesh(new THREE.PlaneGeometry(14,0.3).rotateX(-Math.PI/2),lm);s.position.set(x,h0+0.07,16740);G.add(s);}}
    scene.add(G);PG.dyn=NWT&&NWT.addDyn?NWT.addDyn(dyn):null;}
  const PG={};
  // prototipo che gira sull'anello (corsia esterna)
  const RING=D.ring,RN=RING.length;const rcum=[0];for(let i=1;i<RN;i++)rcum.push(rcum[i-1]+Math.hypot(RING[i][0]-RING[i-1][0],RING[i][1]-RING[i-1][1]));const RL=rcum[RN-1];
  const ringAt=s=>{s=((s%RL)+RL)%RL;let lo=0,hi=RN-1;while(hi-lo>1){const m=(lo+hi)>>1;if(rcum[m]<=s)lo=m;else hi=m;}const a=RING[lo],b=RING[lo+1],L=rcum[lo+1]-rcum[lo]||1,t=(s-rcum[lo])/L,tx=(b[0]-a[0])/L,tz=(b[1]-a[1])/L;return{x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,tx,tz};};
  let bot=null,botS=600,botD=null;
  // cronometro
  let lapT0=null,lastX=null,best=+(localStorage.getItem('sim_pg_best')||0)||0;const fmt=t=>{const m=Math.floor(t/60),s=t-m*60;return m+':'+(s<10?'0':'')+s.toFixed(1);};
  function tick(dt){if(!started)return;const d=Math.abs(pl.x-D.cx)+Math.abs(pl.z-D.cz),cd=Math.abs(camera.position.x-D.cx)+Math.abs(camera.position.z-D.cz);
    if(!built&&Math.min(d,cd)<2200)build();if(!built)return;G.visible=cd<3500;
    // sbarra: si alza quando ci si avvicina al cancello
    const gd=Math.hypot(pl.x-GX,pl.z-(Z1+4));PG.open=(PG.open||0)+((gd<28?1:0)-(PG.open||0))*Math.min(1,dt*1.5);if(PG.bar)PG.bar.rotation.z=-PG.open*Math.PI*0.47;
    if(PG.win)PG.win.emissiveIntensity=NIGHT?1.2:0;if(PG.tw)PG.tw.emissiveIntensity=NIGHT?0.6:0;
    const inn=pl.x>X0&&pl.x<X1&&pl.z>Z0&&pl.z<Z1;if(inn&&!inside&&!welcomed){welcomed=true;pl.navMsg='Centro prove riservato: benvenuto, collaudatore. Giro cronometrato sull\'anello, slalom sul piazzale.';pl.navMsgT=6;}inside=inn;
    // giro: si taglia il traguardo (x=18400) sul rettilineo sud andando verso est
    const fz=D.cz-D.oz;if(lastX!=null&&Math.abs(pl.z-fz)<9&&lastX<18400&&pl.x>=18400){const now=performance.now()/1000;if(lapT0!=null){const t=now-lapT0;if(t>25){const rec=!best||t<best;if(rec){best=t;try{localStorage.setItem('sim_pg_best',String(t));}catch(e){}}pl.navMsg='Giro: '+fmt(t)+(rec?'  · nuovo record!':'  · record '+fmt(best));pl.navMsgT=4;}}else{pl.navMsg='Cronometro avviato: fai un giro dell\'anello'+(best?' (record '+fmt(best)+')':'');pl.navMsgT=3;}lapT0=now;}
    lastX=pl.x;if(!inn)lapT0=null;
    // prototipo sull'anello
    if(cd<2500){if(!bot){bot=proto('hellcat');if(bot)scene.add(bot);}if(bot){botS+=dt*46;const p=ringAt(botS),o=-3.6,x=p.x-p.tz*o,z=p.z+p.tx*o;bot.position.set(x,h0,z);bot.rotation.y=Math.atan2(-p.tz,p.tx);bot.visible=true;
      if(botD){NWT.remDyn(botD);botD=null;}if(Math.abs(x-pl.x)+Math.abs(z-pl.z)<30&&NWT.addDyn){const ux=p.tx,uz=p.tz,vx=-uz,vz=ux,P=[[-2.3,-0.95],[2.3,-0.95],[2.3,0.95],[-2.3,0.95]].map(([a,b])=>[x+ux*a+vx*b,z+uz*a+vz*b]);botD=NWT.addDyn([0,1,2,3].map(k=>[P[k][0],P[k][1],P[(k+1)%4][0],P[(k+1)%4][1]]));}}}
    else if(bot)bot.visible=false;}
  window.__pg={D,tick:dt=>tick(dt),get built(){return built;}};
  return {tick};}catch(e){console.warn('centro prove',e);return null;}})();
