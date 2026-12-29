// ================= LUCI VERE VICINO AL GIOCATORE (v232) =================
// Un piccolo gruppo fisso di luci puntiformi si sposta sui lampioni e sulle insegne al neon più vicini alla telecamera:
// di notte strada, muri e carrozzerie passando prendono il colore della sorgente (arancio sotto il lampione, rosa o azzurro vicino a un neon).
// Il numero di luci è deciso all'avvio e non cambia mai (cambiarlo ricompilerebbe tutti i materiali): sui computer leggeri e sui telefoni non ci sono.
// Con la qualità automatica bassa restano spente. Anche le lampade sospese sui cavi (14e) contano come lampioni.
const CITYL=(()=>{if(!NWT)return null;const N=(QG.lo||MOBILE||LIGHT)?0:QG.hi?6:4;if(!N)return null;
  const L=[];for(let i=0;i<N;i++){const p=new THREE.PointLight(0xffc080,0,16,2);p.position.set(0,-999,0);scene.add(p);L.push(p);}
  const NC=[0xfff2dc,0xff7cc8,0x7fdcff,0xffb870],LC=0xffc27a;let acc=1,lv=0;const cand=[];
  const fill=(cx,cz)=>{cand.length=0;const R2=55*55;
    NWT.tiles.forEach(T=>{const x0=T.i*400,z0=T.j*400;if(cx<x0-60||cx>x0+460||cz<z0-60||cz>z0+460)return;
      const P=T.lampP;if(P)for(let k=0;k<P.length;k+=3){const d=(P[k]-cx)**2+(P[k+2]-cz)**2;if(d<R2)cand.push(d,P[k],P[k+1]-0.6,P[k+2],LC,0.3,11);}
      const Q=T.neon;if(Q)for(let k=0;k<Q.length;k+=4){const d=(Q[k]-cx)**2+(Q[k+2]-cz)**2;if(d<R2)cand.push(d*1.15,Q[k],Q[k+1],Q[k+2],NC[Q[k+3]],0.45,7);}
      const H=T.hangL;if(H)for(let k=0;k<H.length;k+=3){const d=(H[k]-cx)**2+(H[k+2]-cz)**2;if(d<R2)cand.push(d,H[k],H[k+1],H[k+2],LC,0.25,9);}});};
  const idx=[];
  function tick(dt){const want=(NWT.nightLv?NWT.nightLv():0)*((QG.volT??1)>=1?1:0);lv+=(want-lv)*Math.min(1,dt*1.5);
    if(lv<0.02){L.forEach(p=>{p.intensity=0;});return;}
    if((acc+=dt)>0.35){acc=0;const cx=camera.position.x,cz=camera.position.z;fill(cx,cz);idx.length=0;for(let k=0;k<cand.length;k+=7)idx.push(k);idx.sort((a,b)=>cand[a]-cand[b]);
      for(let i=0;i<N;i++){const p=L[i];if(i<idx.length){const k=idx[i];p.position.set(cand[k+1],cand[k+2],cand[k+3]);p.color.setHex(cand[k+4]);p.userData.i0=cand[k+5];p.distance=cand[k+6];}else p.userData.i0=0;}}
    const fl=NWT.NEON?NWT.NEON.ms:null;
    for(let i=0;i<N;i++){const p=L[i];let k=p.userData.i0||0;if(fl&&p.color.getHex()!==LC&&k){const j=NC.indexOf(p.color.getHex());if(j>=0)k*=Math.min(1.2,fl[j].opacity);}p.intensity=k*lv;}}
  return{L,tick};})();
// ================= PANNELLO «REGOLA IMMAGINE» (v232) =================
// F7 durante la guida (o il pulsante nel menu Grafica): cursori per esposizione, viraggio, contrasto, vignettatura e grana; i valori restano salvati.
// Quando il bagliore è spento, vignettatura e grana sono un livello CSS sopra lo schermo (quasi gratis).
const GRADEUI=(()=>{const F=[['exp','Esposizione',0.6,1.5,0.01],['sh','Ombre verso il blu petrolio',0,1,0.01],['hi','Luci verso l\'arancio',0,1,0.01],['con','Contrasto a S',0,0.6,0.01],['vig','Vignettatura',0,0.8,0.01],['grain','Grana',0,0.1,0.002],['sat','Saturazione',0.4,1.3,0.01]];
  const box=document.createElement('div');box.id='gradeP';box.style.cssText='position:fixed;right:14px;top:70px;z-index:60;background:rgba(18,22,26,.88);color:#eee;font:13px Arial,sans-serif;padding:12px 14px;border-radius:10px;width:270px;display:none;box-shadow:0 4px 18px rgba(0,0,0,.4)';
  const save=()=>{try{localStorage.setItem('sim_grade',JSON.stringify(GRADE));}catch(e){}gradeSync();if(typeof applyEnv==='function')try{applyEnv(true);}catch(e){}};
  let html='<b>Regola immagine</b> <span style="opacity:.6">(F7)</span><div id="gradeNote" style="font-size:11px;opacity:.7;margin:4px 0 6px"></div>';
  F.forEach(([k,n,a,b,s])=>{html+=`<label style="display:block;margin:6px 0 0">${n} <span id="gv_${k}" style="float:right;opacity:.8"></span><input type="range" id="gr_${k}" min="${a}" max="${b}" step="${s}" style="width:100%"></label>`;});
  html+='<div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap"><button id="grDef" class="sm">Stile Guido</button><button id="grFilm" class="sm">Stile film</button><button id="grX" class="sm">Chiudi</button></div>';box.innerHTML=html;document.body.appendChild(box);
  const sync=()=>F.forEach(([k])=>{const e=document.getElementById('gr_'+k);e.value=GRADE[k]??1;document.getElementById('gv_'+k).textContent=(+(GRADE[k]??1)).toFixed(k==='grain'?3:2);});
  F.forEach(([k])=>{document.getElementById('gr_'+k).oninput=e=>{GRADE[k]=parseFloat(e.target.value);document.getElementById('gv_'+k).textContent=GRADE[k].toFixed(k==='grain'?3:2);save();};});
  document.getElementById('grDef').onclick=()=>{Object.assign(GRADE,GRADE_DEF);sync();save();};document.getElementById('grFilm').onclick=()=>{Object.assign(GRADE,GRADE_FILM);sync();save();};
  const show=on=>{box.style.display=on?'block':'none';if(on){sync();document.getElementById('gradeNote').textContent=BLOOM.use()?'':'Bagliore spento (telefoni e computer lenti): si vedono solo esposizione e vignettatura.';}};
  document.getElementById('grX').onclick=()=>show(false);
  addEventListener('keydown',e=>{if(e.code==='F7'){e.preventDefault();show(box.style.display==='none');}});
  {const b=document.getElementById('gradeBtn');if(b)b.onclick=()=>show(true);}
  // livello CSS per quando il bagliore è spento
  const ov=document.createElement('div');ov.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:2;display:none';document.body.appendChild(ov);
  const gr=document.createElement('div');gr.style.cssText='position:absolute;inset:-64px;mix-blend-mode:overlay';ov.appendChild(gr);
  {const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),d=g.createImageData(128,128);for(let i=0;i<d.data.length;i+=4){const v=_rnd()*255|0;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255;}g.putImageData(d,0,0);gr.style.backgroundImage=`url(${c.toDataURL()})`;}
  let t=0;function tick(dt){const on=!BLOOM.use()&&GRADE.vig>0.01&&renderer.domElement.style.display!=='none';gr.style.display='none';   /* (v234) niente grana col livello CSS: sui telefoni sembrava un televisore senza segnale */ov.style.display=on?'block':'none';if(!on)return;
    ov.style.background=`radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(0,0,0,${(GRADE.vig*0.9).toFixed(3)}) 100%)`;}
  return{show,tick};})();
// casella «Fasci di luce» nel menu Grafica
{const e=document.getElementById('cfgVolum');if(e){e.checked=CFG.volum!==false;e.onchange=()=>{CFG.volum=e.checked;savePrefs();if(typeof AUTOQ!=='undefined')AUTOQ.apply();else QG.volT=e.checked?1:-1;};}}
// ================= (v233) PIOGGIA DENTRO I FASCI DI LUCE =================
// Di notte con la pioggia, nei coni dei lampioni più vicini cadono gocce illuminate (righe chiare più vive al centro del cono e in alto),
// come quando si guarda la pioggia sotto un lampione. 700 gocce in tutto, ridistribuite fra i 4 lampioni più vicini ogni mezzo secondo.
const RAINL=(()=>{if(MOBILE||LIGHT)return null;const N=700,P=new Float32Array(N*6),C=new Float32Array(N*6),D=new Float32Array(N*4);   // D: lampada, raggio, angolo, altezza relativa
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('color',new THREE.BufferAttribute(C,3).setUsage(THREE.DynamicDrawUsage));
  const m=new THREE.LineBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false});const ls=new THREE.LineSegments(g,m);ls.frustumCulled=false;ls.visible=false;ls.renderOrder=5;scene.add(ls);
  for(let i=0;i<N;i++){D[i*4]=i%4;D[i*4+1]=Math.sqrt(_rnd());D[i*4+2]=_rnd()*6.283;D[i*4+3]=_rnd();}
  const lamps=[[0,-999,0,6],[0,-999,0,6],[0,-999,0,6],[0,-999,0,6]];let acc=1;
  function pick(){const cx=camera.position.x,cz=camera.position.z,c=[];NWT.tiles.forEach(T=>{const x0=T.i*400,z0=T.j*400;if(cx<x0-50||cx>x0+450||cz<z0-50||cz>z0+450)return;
      const Pp=T.lampP;if(Pp)for(let k=0;k<Pp.length;k+=3){const d=(Pp[k]-cx)**2+(Pp[k+2]-cz)**2;if(d<40*40)c.push([d,Pp[k],Pp[k+1],Pp[k+2],6]);}
      const H=T.hangL;if(H)for(let k=0;k<H.length;k+=3){const d=(H[k]-cx)**2+(H[k+2]-cz)**2;if(d<40*40)c.push([d,H[k],H[k+1],H[k+2],4.5]);}});
    c.sort((a,b)=>a[0]-b[0]);for(let i=0;i<4;i++){const e=c[i];if(e){NW.yh=NaN;const gh=NW.H(e[1],e[3]);lamps[i]=[e[1],e[2],e[3],Math.max(3,e[2]-gh-0.5)];}else lamps[i]=[0,-999,0,6];}}
  function tick(dt,k){ls.visible=k>0.02;if(!ls.visible)return;if((acc+=dt)>0.5){acc=0;pick();}const fall=dt*9/1;
    for(let i=0;i<N;i++){const L=lamps[D[i*4]],h=L[3];let t=D[i*4+3]+fall/h;if(t>1)t-=1;D[i*4+3]=t;const r=D[i*4+1]*(0.25+2.6*t),a=D[i*4+2],x=L[0]+Math.cos(a)*r,z=L[2]+Math.sin(a)*r,y=L[1]-0.3-t*h;
      P[i*6]=x;P[i*6+1]=y;P[i*6+2]=z;P[i*6+3]=x+0.02;P[i*6+4]=y-0.6;P[i*6+5]=z+0.02;
      const b=1.7*k*(1-D[i*4+1]*0.85)*Math.pow(1-t,1.3)*Math.min(1,t*12);C[i*6]=C[i*6+3]=b;C[i*6+1]=C[i*6+4]=b*0.85;C[i*6+2]=C[i*6+5]=b*0.62;}
    g.attributes.position.needsUpdate=true;g.attributes.color.needsUpdate=true;}
  return{tick};})();
// ================= (v233) BAGLIORE CONTROLUCE =================
// Sole basso davanti: un alone sul disco (nascosto da palazzi e colline grazie alla profondità) e qualche riflesso dell'obiettivo
// lungo la linea sole-centro dello schermo, che si spegne se il sole è coperto (controllo lungo la direzione del sole: palazzi e terreno).
// Di notte, fari delle auto che vengono incontro: un alone con una striscia orizzontale su ciascun faro (anche questi nascosti dagli ostacoli).
const GLARE=(()=>{const mkT=(fn)=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');fn(g);const t=new THREE.CanvasTexture(c);return t;};
  const glowT=mkT(g=>{let r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(0.12,'rgba(255,244,220,0.8)');r.addColorStop(0.4,'rgba(255,220,170,0.18)');r.addColorStop(1,'rgba(255,200,150,0)');g.fillStyle=r;g.fillRect(0,0,128,128);
    r=g.createLinearGradient(0,0,128,0);r.addColorStop(0,'rgba(200,220,255,0)');r.addColorStop(0.5,'rgba(220,235,255,0.55)');r.addColorStop(1,'rgba(200,220,255,0)');g.fillStyle=r;g.fillRect(0,62,128,4);});
  const ringT=mkT(g=>{const r=g.createRadialGradient(64,64,30,64,64,62);r.addColorStop(0,'rgba(255,255,255,0)');r.addColorStop(0.7,'rgba(255,255,255,0.35)');r.addColorStop(0.85,'rgba(255,255,255,0.12)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128);});
  const discT=mkT(g=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,0.5)');r.addColorStop(0.8,'rgba(255,255,255,0.3)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128);});
  const spr=(t,c,dt)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,color:c,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:dt,toneMapped:false,fog:false,opacity:0}));s.renderOrder=6;s.visible=false;s.frustumCulled=false;scene.add(s);return s;};
  const sun=spr(glowT,0xfff0d0,true);
  const GH=[[0.55,ringT,0xffd8a0,0.09],[0.2,discT,0x9fd0ff,0.035],[-0.25,discT,0xffb070,0.05],[-0.6,ringT,0xb0ffd0,0.12],[-1.0,discT,0xffe0b0,0.03]].map(([f,t,c,s])=>({f,s,o:spr(t,c,false)}));
  const HL=[];for(let i=0;i<20;i++)HL.push(spr(glowT,0xfff4e0,true));
  const V=new THREE.Vector3(),SD=new THREE.Vector3(),FW=new THREE.Vector3(),dbg={};let vis=0,acc=0;
  function sunVisible(){const S=window.__simb;const cx=camera.position.x,cy=camera.position.y,cz=camera.position.z;
    for(let d=6;d<260;d+=d<60?4:12){const x=cx+SD.x*d,y=cy+SD.y*d,z=cz+SD.z*d;NW.yh=NaN;const gh=NW.Hground(x,z);if(gh>y)return false;if(d<120&&y<gh+22&&S&&S.nearB&&S.nearB(x,z,0.3))return false;}return true;}   /* palazzi: solo se il raggio passa sotto i 22 m dal suolo */
  function tick(dt){const day=Math.max(0,Math.min(1,(DAYLV-0.2)/0.5)),on=CFG.glare!==false;
    // sole
    SD.copy(SUNOFF).normalize();camera.getWorldDirection(FW);const el=Math.asin(SD.y),fac=FW.dot(SD);
    let want=on&&day>0&&WX!=='fog'&&el<0.5&&fac>0.55?day*(1-RK*0.9)*Math.min(1,1.3*(1-el/0.5)):0;
    if(want>0&&(acc+=dt)>0.2){acc=0;sun.userData.ok=sunVisible();}if(!sun.userData.ok)want=0;dbg.day=day;dbg.el=el;dbg.fac=fac;dbg.ok=sun.userData.ok;dbg.want=want;vis+=(want-vis)*Math.min(1,dt*4);
    if(vis<0.01){sun.visible=false;GH.forEach(g=>g.o.visible=false);}else{const D=Math.min(camera.far*0.85,800);sun.position.copy(camera.position).addScaledVector(SD,D);sun.scale.setScalar(D*0.55);sun.material.opacity=0.85*vis;sun.visible=true;
      V.copy(sun.position).project(camera);const sx=V.x,sy=V.y,inS=Math.abs(sx)<1.3&&Math.abs(sy)<1.3&&V.z<1;const k=vis*Math.max(0,Math.min(1,(fac-0.55)/0.3))*(inS?1:0);
      GH.forEach(g=>{if(k<0.01){g.o.visible=false;return;}V.set(sx*g.f,sy*g.f,0.5).unproject(camera);const d=V.sub(camera.position).normalize();g.o.position.copy(camera.position).addScaledVector(d,10);g.o.scale.setScalar(10*g.s*2.4);g.o.material.opacity=Math.min(1,k*0.45);g.o.visible=true;});}
    // fari di fronte, di notte
    const night=NWT&&NWT.nightLv?NWT.nightLv():(NIGHT?1:0);let n=0;
    if(on&&night>0.05&&typeof CARLOD!=='undefined'){const cx=camera.position.x,cz=camera.position.z,L=CARLOD.list;const cand=[];
      for(let i=0;i<L.length&&cand.length<40;i++){const e=L[i],g=e.g;if(e.stat||!g.parent||!g.visible)continue;const dx=cx-g.position.x,dz=cz-g.position.z,d=Math.hypot(dx,dz);if(d>90||d<3)continue;
        const fx=Math.cos(g.rotation.y),fz=-Math.sin(g.rotation.y),face=(fx*dx+fz*dz)/d;if(face<0.6)continue;if(FW.x*-dx+FW.z*-dz<0.4*d)continue;cand.push([d,e,face]);}
      cand.sort((a,b)=>a[0]-b[0]);
      for(const[d,e,face]of cand){if(n>=HL.length-1)break;const g=e.g,T=TYPES[e.k]||{L:4.2,W:1.8};const k=night*Math.pow((face-0.6)/0.4,1.5)*(1-Math.max(0,d-40)/50)*(1+0.6*VOLW);
        for(const sd of[-1,1]){V.set(T.L/2+0.3,0.68,sd*(T.W||1.8)*0.34).applyMatrix4(g.matrixWorld);const s=HL[n++];s.position.copy(V);const sz=Math.min(4.5,1.1+d*0.05)*(0.8+0.4*k);s.scale.set(sz*1.8,sz,1);s.material.opacity=Math.min(0.8,k*0.55);s.visible=true;}}}
    for(let i=n;i<HL.length;i++)HL[i].visible=false;
    // pioggia nei fasci e riflessi sull'asfalto: stesse condizioni dei fasci di luce
    const vk=(CFG.volum===false||(QG.volT??1)<1)?0:night;STREAKK.value=vk*PUD.value*1.5;if(RAINL)RAINL.tick(dt,vk*Math.max(0,(PUD.value-0.15)/0.85)*0.9);}
  return{tick,dbg};})();
{const e=document.getElementById('cfgGlare');if(e){e.checked=CFG.glare!==false;e.onchange=()=>{CFG.glare=e.checked;savePrefs();};}}
window.__glare=GLARE;window.__pud=PUD;

// ================= (v238) RIFLESSI DEI LAMPIONI SULLE CARROZZERIE =================
// Di notte l'ambiente riflesso da vernici e vetri non è più un cielo buio fisso: tre volte al secondo si ridisegna attorno alla tua auto
// con una macchia calda per ogni lampione (e colorata per ogni neon) vicino, nella sua direzione vera. Passando sotto un lampione il riflesso
// scorre sul tetto e sul cofano, allontanandosi si rimpicciolisce e sparisce. Il riflesso fisso della luna sulla vernice lucida si allarga di notte
// (trasparente più ruvido), così non sembra più un lampione appiccicato al tetto.
const NENV=(()=>{if(QG.lo||!NWT)return null;const S=32,faces=[],ctx=[];for(let i=0;i<6;i++){const c=document.createElement('canvas');c.width=c.height=S;faces.push(c);ctx.push(c.getContext('2d'));}
  let cur=null,acc=1,wasN=false;const NC=['#fff2dc','#ff7cc8','#7fdcff','#ffb870'];
  const blob=(d,col,r,a)=>{const x=-d.x,y=d.y,z=d.z,ax=Math.abs(x),ay=Math.abs(y),az=Math.abs(z);let f,sc,tc,ma;   // x specchiato: three.js ribalta le mappe a cubo
    if(ax>=ay&&ax>=az){ma=ax;if(x>0){f=0;sc=-z;tc=-y;}else{f=1;sc=z;tc=-y;}}else if(ay>=az){ma=ay;if(y>0){f=2;sc=x;tc=z;}else{f=3;sc=x;tc=-z;}}else{ma=az;if(z>0){f=4;sc=x;tc=-y;}else{f=5;sc=-x;tc=-y;}}
    const u=(sc/ma+1)/2*S,v=(tc/ma+1)/2*S,g=ctx[f],R=r*S,gr=g.createRadialGradient(u,v,0,u,v,R);gr.addColorStop(0,col);gr.addColorStop(0.35,col);gr.addColorStop(1,'rgba(0,0,0,0)');g.globalAlpha=a;g.fillStyle=gr;g.fillRect(u-R,v-R,R*2,R*2);g.globalAlpha=1;};
  const D=new THREE.Vector3();
  function tick(dt){const night=NIGHT;if(night!==wasN){wasN=night;window.__ccR=night?0.32:0.05;(window.__CCM||[]).forEach(m=>{m.clearcoatRoughness=window.__ccR;});if(!night){window.__nEnv=null;}}
    if(!night||(acc+=dt)<0.33)return;acc=0;const px=pl.x,pz=pl.z,py=(pl.terrH||0)+1.2;
    ctx.forEach((g,i)=>{g.fillStyle=i===2?'#0b1426':i===3?'#06080c':'#090f1c';g.fillRect(0,0,S,S);if(i!==2&&i!==3){g.fillStyle='#05070b';g.fillRect(0,S*0.55,S,S*0.45);}});
    NWT.tiles.forEach(T=>{const x0=T.i*400,z0=T.j*400;if(px<x0-60||px>x0+460||pz<z0-60||pz>z0+460)return;
      const P=T.lampP;if(P)for(let k=0;k<P.length;k+=3){const dx=P[k]-px,dz=P[k+2]-pz,d=Math.hypot(dx,dz);if(d>45)continue;D.set(dx,P[k+1]-py,dz).normalize();blob(D,'#ffe2b0',Math.min(0.55,2.0/Math.max(2.5,d)),Math.min(1,12/Math.max(4,d)));}
      const H=T.hangL;if(H)for(let k=0;k<H.length;k+=3){const dx=H[k]-px,dz=H[k+2]-pz,d=Math.hypot(dx,dz);if(d>35)continue;D.set(dx,H[k+1]-py,dz).normalize();blob(D,'#ffe0b0',Math.min(0.4,1.2/Math.max(2.5,d)),Math.min(1,8/Math.max(5,d)));}
      const Q=T.neon;if(Q)for(let k=0;k<Q.length;k+=4){const dx=Q[k]-px,dz=Q[k+2]-pz,d=Math.hypot(dx,dz);if(d>30)continue;D.set(dx,Q[k+1]-py,dz).normalize();blob(D,NC[Q[k+3]],Math.min(0.35,1.0/Math.max(2.5,d)),Math.min(0.9,6/Math.max(5,d)));}});
    const t=new THREE.CubeTexture(faces.map(c=>{const n=document.createElement('canvas');n.width=n.height=S;n.getContext('2d').drawImage(c,0,0);return n;}));t.encoding=THREE.sRGBEncoding;t.needsUpdate=true;   /* cielo notturno davvero scuro: a dominare sono le macchie dei lampioni */
    const old=cur;cur=t;window.__nEnv=t;scene.environment=t;if(old)setTimeout(()=>old.dispose(),100);}
  return{tick};})();
