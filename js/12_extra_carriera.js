// Guido · 12 extra carriera — parte del codice del gioco (i file in js/ condividono lo stesso spazio globale e vengono eseguiti in ordine)
// ================= EXTRA: telecamera orbitale, mappa, modalità foto, clip, carburante, sfide =================
// ---- uscita audio comune: tutto passa da qui, così le clip registrano anche i suoni ----
// uscita audio comune: limitatore (niente distorsione quando tanti suoni si sommano) e sorveglianza: se un nodo produce valori
// non validi (NaN) tutto il mix diventerebbe muto per sempre, clacson compreso; allora si stacca il motore e si ricostruiscono motore e limitatore
function ACOUT(){if(!AC.__m){AC.__m=AC.createGain();AC.__an=AC.createAnalyser();AC.__an.fftSize=1024;AC.__m.connect(AC.__an);busTail();if(!AC.__w)AC.__w=setInterval(busWatch,250);}return AC.__m;}
function busTail(){if(AC.__lim){try{AC.__m.disconnect(AC.__lim);}catch(e){}try{AC.__lim.disconnect();}catch(e){}}
  const L=AC.createDynamicsCompressor();L.threshold.value=-3;L.knee.value=3;L.ratio.value=20;L.attack.value=0.002;L.release.value=0.15;AC.__m.connect(L);L.connect(AC.destination);AC.__lim=L;}
const BUSW={b:new Float32Array(1024),e:new Float32Array(512),bad:0,n:0};
// se il dispositivo non riesce a calcolare l'audio in tempo (l'orologio audio resta indietro rispetto a quello reale) il suono si interrompe:
// dopo alcuni episodi il motore passa alla versione leggera (senza guide d'onda) per il resto della sessione
const AUW={w:0,a:0,g:[]};
function audioLag(){const w=performance.now()/1000,a=AC.currentTime;if(AUW.w&&w-AUW.w>0.2&&w-AUW.w<2){const r=(a-AUW.a)/(w-AUW.w);if(r<0.75&&!document.hidden){AUW.g.push(w);AUW.g=AUW.g.filter(t=>w-t<20);
    if(AUW.g.length>=4&&eng&&eng.wk&&CFG.wg==null&&!window.__wgOff){window.__wgOff=true;console.warn('audio in ritardo: motore audio alleggerito');try{initAudio();}catch(e){}pl.navMsg='🔈 Audio del motore alleggerito (il dispositivo era in affanno)';pl.navMsgT=4;}}}
  AUW.w=w;AUW.a=a;}
function busWatch(){if(!AC)return;if(AC.state==='running')audioLag();if(AC.state==='suspended'&&started&&!paused){AC.resume().catch(()=>{});return;}if(AC.state!=='running')return;const bad=(an,buf)=>{if(!an)return false;an.getFloatTimeDomainData(buf);for(let i=0;i<buf.length;i++){const v=buf[i];if(!(v>-30&&v<30))return true;}return false;};
  const eb=eng&&bad(eng.an,BUSW.e),mb=bad(AC.__an,BUSW.b);if(!eb&&!mb){BUSW.bad=0;return;}
  BUSW.n++;console.warn('audio: valori non validi',eb?'nel motore':'nel mix');
  if(eb||BUSW.bad>=1){try{initAudio();}catch(e){}}busTail();BUSW.bad++;
  if(BUSW.bad>=3){BUSW.bad=0;try{AC.__m.disconnect();}catch(e){}AC.__m=null;AC.__lim=null;ACOUT();try{initAudio();}catch(e){}if(window.__busReset)window.__busReset();}}
// ---- telecamera orbitale nella vista esterna ----
const ORB={yaw:0,pitch:0,zoom:1,w:0,t:-99,drag:null,touch:null};
function orbOK(){return started&&!paused&&view==='chase'&&!PHOTO.on;}
renderer.domElement.addEventListener('mousedown',e=>{if(PHOTO.on){PHOTO.drag={x:e.clientX,y:e.clientY};return;}if(!orbOK()||CFG.dev==='mouse')return;ORB.drag={x:e.clientX,y:e.clientY};});
addEventListener('mousemove',e=>{if(PHOTO.on&&PHOTO.drag){PHOTO.yaw-=(e.clientX-PHOTO.drag.x)*0.004;PHOTO.pitch=Math.max(-1.45,Math.min(1.45,PHOTO.pitch-(e.clientY-PHOTO.drag.y)*0.004));PHOTO.drag={x:e.clientX,y:e.clientY};return;}
  if(!ORB.drag)return;ORB.yaw-=(e.clientX-ORB.drag.x)*0.007;ORB.pitch=Math.max(-0.25,Math.min(1.25,ORB.pitch+(e.clientY-ORB.drag.y)*0.005));ORB.drag={x:e.clientX,y:e.clientY};ORB.t=simT;});
addEventListener('mouseup',()=>{ORB.drag=null;PHOTO.drag=null;});
renderer.domElement.addEventListener('wheel',e=>{if(PHOTO.on){PHOTO.fov=Math.max(15,Math.min(90,PHOTO.fov*Math.exp(e.deltaY*0.001)));e.preventDefault();return;}
  if(!orbOK())return;ORB.zoom=Math.max(0.45,Math.min(3.2,ORB.zoom*Math.exp(e.deltaY*0.0012)));ORB.t=simT;e.preventDefault();},{passive:false});
const t2=e=>{const a=e.touches[0],b=e.touches[1];return{x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2,d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)};};
renderer.domElement.addEventListener('touchstart',e=>{if(PHOTO.on){const t=e.touches[0];PHOTO.drag={x:t.clientX,y:t.clientY};if(e.touches.length===2)PHOTO.pinch=t2(e).d;e.preventDefault();return;}
  if(e.touches.length===2&&orbOK())ORB.touch=t2(e);},{passive:false});
renderer.domElement.addEventListener('touchmove',e=>{if(PHOTO.on){if(e.touches.length===2&&PHOTO.pinch){const d=t2(e).d;PHOTO.move+=(d-PHOTO.pinch)*0.08;PHOTO.pinch=d;}else if(PHOTO.drag){const t=e.touches[0];PHOTO.yaw-=(t.clientX-PHOTO.drag.x)*0.005;PHOTO.pitch=Math.max(-1.45,Math.min(1.45,PHOTO.pitch-(t.clientY-PHOTO.drag.y)*0.005));PHOTO.drag={x:t.clientX,y:t.clientY};}e.preventDefault();return;}
  if(e.touches.length===2&&ORB.touch){const q=t2(e);ORB.yaw-=(q.x-ORB.touch.x)*0.008;ORB.pitch=Math.max(-0.25,Math.min(1.25,ORB.pitch+(q.y-ORB.touch.y)*0.006));ORB.zoom=Math.max(0.45,Math.min(3.2,ORB.zoom*ORB.touch.d/Math.max(20,q.d)));ORB.touch=q;ORB.t=simT;}},{passive:false});
renderer.domElement.addEventListener('touchend',e=>{if(e.touches.length<2)ORB.touch=null;if(!e.touches.length){PHOTO.drag=null;PHOTO.pinch=null;}});
function orbUpdate(dt){const active=ORB.drag||ORB.touch||simT-ORB.t<3.5;
  ORB.w+=((active||Math.abs(pl.vx)<2?1:0)-ORB.w)*Math.min(1,dt*(active?6:0.8));
  if(!active&&Math.abs(pl.vx)>=2){ORB.yaw*=Math.exp(-dt*0.9);ORB.pitch*=Math.exp(-dt*0.9);}
  ORB.yaw=Math.atan2(Math.sin(ORB.yaw),Math.cos(ORB.yaw));}
// ---- modalità foto: gioco in pausa, telecamera libera, scatto PNG ----
const PHOTO={on:false,yaw:0,pitch:0,fov:55,move:0,drag:null,pinch:null,pos:new THREE.Vector3()};
function photoToggle(){if(!started||pl.ended)return;const ui=document.getElementById('photoUI');
  if(!PHOTO.on){if(MAP.on)mapToggle();PHOTO.on=true;PHOTO.wasPaused=paused;paused=true;RADIO.pause(true);if(AC)AC.suspend();setHorn(false);PHOTO.pos.copy(camera.position);
    const d=new THREE.Vector3();camera.getWorldDirection(d);PHOTO.yaw=Math.atan2(-d.x,-d.z);PHOTO.pitch=Math.asin(Math.max(-1,Math.min(1,d.y)));PHOTO.fov=camera.fov;PHOTO.fov0=camera.fov;
    PHOTO.view=view;if(view==='cockpit'){view='chase';applyView();}ui.style.display='flex';document.body.classList.add('photo');PFLT.apply();}
  else{PHOTO.on=false;PFLT.apply();ui.style.display='none';document.body.classList.remove('photo');camera.fov=PHOTO.fov0;camera.updateProjectionMatrix();view=PHOTO.view||view;applyView();
    if(!PHOTO.wasPaused){paused=false;RADIO.pause(false);if(AC)AC.resume();}}}
function photoUpdate(dt){const sp=(keys.ShiftLeft||keys.ShiftRight?40:12)*dt,f=new THREE.Vector3(-Math.sin(PHOTO.yaw)*Math.cos(PHOTO.pitch),Math.sin(PHOTO.pitch),-Math.cos(PHOTO.yaw)*Math.cos(PHOTO.pitch)),r=new THREE.Vector3(Math.cos(PHOTO.yaw),0,-Math.sin(PHOTO.yaw));
  const k=c=>keys[c]?1:0;let fw=k('ArrowUp')+k('KeyW')-k('ArrowDown')-k('KeyS'),st=k('ArrowRight')+k('KeyD')-k('ArrowLeft')-k('KeyA'),up=k('KeyR')+k('PageUp')-k('KeyF')-k('PageDown');
  if(PHOTO.move){fw+=PHOTO.move/sp*dt*3;PHOTO.move*=0.7;if(Math.abs(PHOTO.move)<0.01)PHOTO.move=0;}
  PHOTO.pos.addScaledVector(f,fw*sp).addScaledVector(r,st*sp);PHOTO.pos.y+=up*sp;
  // resta vicino all'auto e sopra il terreno
  const dx=PHOTO.pos.x-pl.x,dz=PHOTO.pos.z-pl.z,dd=Math.hypot(dx,dz);if(dd>250){PHOTO.pos.x=pl.x+dx/dd*250;PHOTO.pos.z=pl.z+dz/dd*250;}
  const g=(NW?NW.Hg(PHOTO.pos.x,PHOTO.pos.z):0)+0.4;if(PHOTO.pos.y<g)PHOTO.pos.y=g;if(PHOTO.pos.y>pl.terrH+150)PHOTO.pos.y=pl.terrH+150;
  camera.position.copy(PHOTO.pos);camera.lookAt(PHOTO.pos.clone().add(f));if(Math.abs(camera.fov-PHOTO.fov)>0.01){camera.fov=PHOTO.fov;camera.updateProjectionMatrix();}}
function stamp(){const d=new Date(),p=n=>String(n).padStart(2,'0');return d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+'_'+p(d.getHours())+p(d.getMinutes())+p(d.getSeconds());}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},4000);}
// (v221) filtri per le foto: pellicola anni '70 (calda, grana, angoli scuri), bianco e nero, Polaroid (cornice bianca con luogo e data)
const PFLT={i:0,L:[['nessuno',''],['pellicola \'70','sepia(.38) saturate(1.3) contrast(1.06) hue-rotate(-10deg) brightness(1.03)'],['bianco e nero','grayscale(1) contrast(1.18) brightness(1.02)'],['Polaroid','saturate(.85) contrast(.94) brightness(1.06) sepia(.18)']],
  cur(){return this.L[this.i];},apply(){const f=PHOTO.on?this.cur()[1]:'';renderer.domElement.style.filter=f;const b=document.getElementById('photoFlt');if(b)b.textContent='🎞 Filtro: '+this.cur()[0];},next(){this.i=(this.i+1)%this.L.length;this.apply();}};
document.getElementById('photoFlt').onclick=()=>PFLT.next();
function photoShot(){if(BLOOM.use())BLOOM.render(scene,camera);else renderer.render(scene,camera);const src=renderer.domElement,[nm,f]=PFLT.cur();
  const done=c=>c.toBlob(b=>{if(!b)return;download(b,'guido_foto_'+stamp()+'.png');try{ALBUM.add({type:'photo',blob:b,name:ALBUM.here()});}catch(e){}const fl=document.getElementById('photoFlash');fl.style.opacity=0.85;setTimeout(()=>fl.style.opacity=0,120);},'image/png');
  if(!f){done(src);return;}const W=src.width,H=src.height,pol=nm==='Polaroid',m=pol?Math.round(W*0.04):0,mb=pol?Math.round(W*0.12):0,c=document.createElement('canvas');c.width=W+m*2;c.height=H+m+mb;const g=c.getContext('2d');
  if(pol){g.fillStyle='#f7f4ec';g.fillRect(0,0,c.width,c.height);}g.filter=f;g.drawImage(src,m,m);g.filter='none';
  if(nm.startsWith('pellicola')||nm==='bianco e nero'){const vg=g.createRadialGradient(W/2,H/2,Math.min(W,H)*0.35,W/2,H/2,Math.max(W,H)*0.72);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,0.42)');g.fillStyle=vg;g.fillRect(0,0,W,H);
    const im=g.getImageData(0,0,W,H),d=im.data,amt=nm==='bianco e nero'?18:14;for(let i=0;i<d.length;i+=4){const n=(Math.random()-0.5)*amt;d[i]+=n;d[i+1]+=n;d[i+2]+=n;}g.putImageData(im,0,0);}
  if(pol){g.fillStyle='#4a4038';g.font='italic '+Math.round(W*0.028)+'px Georgia,serif';g.textAlign='center';g.fillText(ALBUM.here()+' · '+new Date().toLocaleDateString('it-IT',{day:'numeric',month:'long',year:'numeric'}),c.width/2,H+m+mb*0.58);}
  done(c);}
// ================= (v221) MODALITÀ CARTOLINA: in pausa, dopo 25 s senza toccare nulla, la camera gira da sola attorno all'auto con inquadrature lente =================
// Si esce con qualunque tasto, clic o tocco: si torna alla pausa com'era.
const CART={on:false,idle:0,t:0,k:0,p0:null,
  wake(){this.idle=0;if(this.on){this.on=false;document.body.classList.remove('cine');const po=document.getElementById('pauseOv');if(po&&paused)po.style.display='flex';}},
  tick(dt){const rdt=Math.min(0.1,dt||0.016),po=document.getElementById('pauseOv');const can=started&&paused&&!pl.ended&&!PHOTO.on&&menu.style.display!=='flex'&&po&&(po.style.display==='flex'||this.on);
    if(!can){if(this.on)this.wake();this.idle=0;return;}
    if(!this.on){this.idle+=rdt;if(this.idle>25){this.on=true;this.t=0;this.k=0;po.style.display='none';document.body.classList.add('cine');this.p0=camera.position.clone();}return;}
    this.t+=rdt;if(this.t>14){this.t=0;this.k=(this.k+1)%4;this.p0=null;}const t=this.t,e=Math.min(1,t/3),cy=pl.terrH||0,h=pl.h,fx=Math.cos(h),fz=-Math.sin(h);let px,py,pz,lx,ly,lz;
    if(this.k===0){const a=h+Math.PI+t*0.06;px=pl.x+Math.cos(a)*9;pz=pl.z-Math.sin(a)*9;py=cy+2.2;lx=pl.x;ly=cy+0.9;lz=pl.z;}   // giro lento e basso attorno all'auto
    else if(this.k===1){const a=h+0.6+t*0.025;px=pl.x-Math.cos(a)*40;pz=pl.z+Math.sin(a)*40;py=cy+22;lx=pl.x+fx*120;ly=cy+8;lz=pl.z+fz*120;}   // dall'alto verso il paesaggio
    else if(this.k===2){px=pl.x+fx*16-fz*5;pz=pl.z+fz*16+fx*5;py=cy+0.7;lx=pl.x;ly=cy+1.0;lz=pl.z;}   // da bordo strada, rasoterra
    else{const s=-18+t*1.4;px=pl.x+fx*s-fz*3.5;pz=pl.z+fz*s+fx*3.5;py=cy+3.2;lx=pl.x;ly=cy+0.8;lz=pl.z;}   // carrellata laterale
    const g=NW?NW.Hg(px,pz)+0.5:0;if(py<g)py=g;if(!this.p0)this.p0=new THREE.Vector3(px,py,pz);
    camera.position.set(px,py,pz);camera.lookAt(lx,ly,lz);if(t<1.2){const f=document.getElementById('cineFade');}}};
['keydown','pointerdown','wheel','touchstart'].forEach(ev=>addEventListener(ev,()=>CART.wake(),{passive:true}));
window.__cart=CART;
// ---- clip con audio: MP4 se il browser lo sa fare, altrimenti WebM ----
const REC={on:false,mr:null,chunks:[],t0:0,mime:'',ext:'webm',MAX:60};
function recMime(){const L=[['video/mp4;codecs=avc1.42E01E,mp4a.40.2','mp4'],['video/mp4;codecs=avc1,mp4a','mp4'],['video/mp4','mp4'],['video/webm;codecs=vp9,opus','webm'],['video/webm;codecs=vp8,opus','webm'],['video/webm','webm']];
  if(!window.MediaRecorder)return null;for(const [m,e] of L)if(MediaRecorder.isTypeSupported(m))return[m,e];return['',''+'webm'];}
function recToggle(){const ind=document.getElementById('recInd');
  if(REC.on){REC.on=false;try{REC.mr.stop();}catch(e){}ind.style.display='none';return;}
  const mm=recMime();if(!mm||!renderer.domElement.captureStream){pl.navMsg='Questo browser non sa registrare video';pl.navMsgT=3;return;}
  initAudio();const vs=renderer.domElement.captureStream(30),tr=[...vs.getVideoTracks()];
  if(AC){const dst=AC.createMediaStreamDestination();ACOUT().connect(dst);REC.dst=dst;
    // autoradio vera (flusso web): si prova ad aggiungerla, se il browser lo permette
    try{const el=RADIO.el&&RADIO.el();if(el){const cs=el.captureStream?el.captureStream():el.mozCaptureStream?el.mozCaptureStream():null;if(cs&&cs.getAudioTracks().length){const s=AC.createMediaStreamSource(cs);s.connect(dst);REC.rs=s;}}}catch(e){}
    tr.push(...dst.stream.getAudioTracks());}
  let mr;try{mr=new MediaRecorder(new MediaStream(tr),mm[0]?{mimeType:mm[0],videoBitsPerSecond:MOBILE?4e6:8e6}:{});}catch(e){try{mr=new MediaRecorder(new MediaStream(tr));mm[1]='webm';}catch(e2){pl.navMsg='Registrazione non disponibile';pl.navMsgT=3;return;}}
  REC.chunks=[];REC.mr=mr;REC.ext=(mr.mimeType||mm[0]).includes('mp4')?'mp4':'webm';
  mr.ondataavailable=e=>{if(e.data&&e.data.size)REC.chunks.push(e.data);};
  mr.onstop=()=>{const b=new Blob(REC.chunks,{type:mr.mimeType||('video/'+REC.ext)});if(REC.dst){try{ACOUT().disconnect(REC.dst);}catch(e){}REC.dst=null;}if(REC.rs){try{REC.rs.disconnect();}catch(e){}REC.rs=null;}vs.getTracks().forEach(t=>t.stop());
    if(b.size>1000){ALBUM.add({type:'clip',blob:b,ext:REC.ext,name:ALBUM.here()}).then(()=>{pl.navMsg='🎬 Clip salvata nell\'Album ('+(b.size/1048576).toFixed(1)+' MB)';pl.navMsgT=3;}).catch(()=>download(b,'guido_clip_'+stamp()+'.'+REC.ext));}};
  mr.start(1000);REC.on=true;REC.t0=performance.now();ind.style.display='block';}
function recTick(){if(!REC.on)return;const s=(performance.now()-REC.t0)/1000;document.getElementById('recInd').textContent='● REC '+Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')+' · '+REC.ext.toUpperCase();if(s>=REC.MAX)recToggle();}
// ---- mappa grande di Valdovia ----
const MAP={on:false,base:null,S:2048,cx:0,cz:0,sc:1,drag:null,pinch:null};
// ---- (v208) Valdovia da scoprire: la mappa si svela dove sei passato (quadrati di 250 m), e in ogni comune si raccoglie la sua bandiera ----
const EXP={C:250,g:null,nx:0,nz:0,x0:0,z0:0,t:0,st:0,n:0,cv:null,dirty:true,
  init(){if(this.g||!NW)return;const[GX0,GZ0,GS,GNX,GNZ]=NW.J.meta.grid;this.x0=GX0;this.z0=GZ0;this.nx=Math.ceil((GNX-1)*GS/this.C);this.nz=Math.ceil((GNZ-1)*GS/this.C);this.g=new Uint8Array(this.nx*this.nz);
    try{const s=localStorage.getItem('sim_exp_'+SEED);if(s){const b=atob(s);for(let i=0;i<b.length*8&&i<this.g.length;i++)this.g[i]=(b.charCodeAt(i>>3)>>(i&7))&1;}}catch(e){}this.n=this.g.reduce((a,b)=>a+b,0);},
  save(){try{let s='';for(let i=0;i<this.g.length;i+=8){let c=0;for(let k=0;k<8;k++)if(this.g[i+k])c|=1<<k;s+=String.fromCharCode(c);}localStorage.setItem('sim_exp_'+SEED,btoa(s));}catch(e){}},
  tick(dt){if(!started||paused||!NW||HOME.mode)return;this.init();this.t-=dt;if(this.t>0)return;this.t=1;const ci=Math.floor((pl.x-this.x0)/this.C),cj=Math.floor((pl.z-this.z0)/this.C);let add=0;
    for(let j=cj-1;j<=cj+1;j++)for(let i=ci-1;i<=ci+1;i++){if(i<0||j<0||i>=this.nx||j>=this.nz)continue;const k=j*this.nx+i;if(!this.g[k]){this.g[k]=1;add++;}}
    if(add){this.n+=add;this.dirty=true;}if((this.st+=1)>=20){this.st=0;if(add||this.dirty)this.save();}FLAGS.tick();},
  pct(){return this.g?this.n/this.g.length*100:0;},
  // velo color carta sulle zone mai viste, con bordi morbidi
  draw(g,tp,sc){if(!this.g)return;if(!this.cv||this.dirty){const c=this.cv||(this.cv=document.createElement('canvas'));c.width=this.nx;c.height=this.nz;const x=c.getContext('2d'),im=x.createImageData(this.nx,this.nz);
      for(let k=0;k<this.g.length;k++){const o=k*4;im.data[o]=250;im.data[o+1]=247;im.data[o+2]=240;im.data[o+3]=this.g[k]?0:215;}x.putImageData(im,0,0);this.dirty=false;}
    const[a,b]=tp(this.x0,this.z0);g.save();g.imageSmoothingEnabled=true;g.drawImage(this.cv,a,b,this.nx*this.C*sc,this.nz*this.C*sc);g.restore();}};
const FLAGS={got:null,t:0,
  load(){if(this.got)return;try{this.got=JSON.parse(localStorage.getItem('sim_flags')||'{}')||{};}catch(e){this.got={};}},
  list(){return (window.__PIAZ||[]).filter(P=>P.n);},
  tick(){this.load();for(const P of this.list()){if(this.got[P.n])continue;if(Math.abs(P.x-pl.x)<160&&Math.abs(P.z-pl.z)<160&&Math.hypot(P.x-pl.x,P.z-pl.z)<140){this.got[P.n]=Date.now();try{localStorage.setItem('sim_flags',JSON.stringify(this.got));}catch(e){}
      const n=Object.keys(this.got).length,N=this.list().length;pl.navMsg='🚩 Bandiera di '+P.n+' ('+n+'/'+N+')';pl.navMsgT=4;try{ding(1);}catch(e){}if(typeof DJ!=='undefined')DJ.say('',false,'Benvenuti a '+P.n+'! Una bandiera in più nella collezione di Guido.');}}},
  img(P){try{const m=window.__FLAG&&window.__FLAG.comune(P.n,P.emb);return m&&m.map&&m.map.image?m.map.image.toDataURL('image/png'):null;}catch(e){return null;}},
  album(){const box=document.getElementById('flagAlbum');if(!box)return;this.load();const L=this.list().slice().sort((a,b)=>a.n.localeCompare(b.n));const n=L.filter(P=>this.got[P.n]).length;
    const c=document.getElementById('flagCount');if(c)c.textContent=n+' / '+L.length+(EXP.g||NW?' · Valdovia esplorata al '+(EXP.init(),EXP.pct().toFixed(1)).replace('.',',')+'%':'');
    box.innerHTML=L.map(P=>{const g=this.got[P.n],u=g?this.img(P):null;return '<figure class="flag'+(g?' got':'')+'">'+(u?'<img src="'+u+'" alt="">':'<div class="fq">?</div>')+'<figcaption>'+P.n+'</figcaption></figure>';}).join('');}};

function mapBase(){if(MAP.base||!NW)return MAP.base;const S=MAP.S,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');
  const W0=NW.J.meta.OX||8000,SZ=22000;MAP.x0=W0;MAP.z0=W0;MAP.sz=SZ;const k=S/SZ,N=256,cell=S/N,img=g.createImageData(N,N);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=W0+(i+0.5)/N*SZ,z=W0+(j+0.5)/N*SZ,h=NW.Hg(x,z),o=(j*N+i)*4;let c3;
    const lk=NW.lakeAt&&NW.lakeAt(x,z);if(h<0.8||(lk&&h<NW.lakes[lk-1].lv))c3=[70,118,170];else if(h>1250)c3=[236,238,240];else{const t=Math.min(1,h/1100);c3=[150-50*t+40*Math.max(0,t-0.6),178-60*t,118-30*t];}
    img.data[o]=c3[0];img.data[o+1]=c3[1];img.data[o+2]=c3[2];img.data[o+3]=255;}
  const tmp=document.createElement('canvas');tmp.width=tmp.height=N;tmp.getContext('2d').putImageData(img,0,0);g.imageSmoothingEnabled=true;g.drawImage(tmp,0,0,S,S);
  NW.cities.forEach(C=>{g.fillStyle=C.v?'rgba(200,190,175,.55)':'rgba(205,195,180,.75)';g.beginPath();g.arc((C.wx-W0)*k,(C.wz-W0)*k,(C.R||300)*k*0.8,0,7);g.fill();});
  const rc=document.createElement('canvas');rc.width=rc.height=S;MAP.roadsC=rc;{const g=rc.getContext('2d');
  g.lineCap='round';g.lineJoin='round';const col=c=>c===0?'#f2b632':c===1?'#e8d27a':c<=6?'#ffffff':'#e8e4dc',wid=c=>c===0?5:c===1?2.5:c<=6?2.6:c<=7?1.4:0.9;
  [8,7,6,5,4,3,2,1,0].forEach(cl=>{NW.roads.forEach(R=>{if(R.c!==cl&&!(cl===8&&R.c>8))return;g.strokeStyle=R.c===0?'#9c6c10':'rgba(60,60,60,.55)';g.lineWidth=wid(R.c)+1.6;g.beginPath();for(let i=0;i<R.N;i++){const x=(R.X[i]-W0)*k,z=(R.Z[i]-W0)*k;i?g.lineTo(x,z):g.moveTo(x,z);}g.stroke();
    g.strokeStyle=col(R.c);g.lineWidth=wid(R.c);g.stroke();});});}
  MAP.base=c;return c;}
// ---- (v214) giro con tappe: in modalità tappe ogni tocco sulla mappa aggiunge una tappa; il navigatore le segue in ordine ----
const TAPPE={list:[],on:false,
  name(x,z){const c=NW.cityAt(x,z);if(c)return c.n;let b=null,bd=1e18;for(const p of NW.places||[]){const d=(p.x-x)**2+(p.z-z)**2;if(d<bd){bd=d;b=p;}}return b&&bd<9e6?'vicino a '+b.n:'punto sulla mappa';},
  ui(){const b=document.getElementById('mapStops'),c=document.getElementById('mapClr'),h=document.getElementById('mapHint');if(b){b.classList.toggle('on',this.on);b.textContent=this.on?'✓ Fine tappe':'🚩 Giro con tappe';b.style.background=this.on?'#e8794a':'';}
    if(c)c.style.display=this.list.length?'':'none';if(h)h.textContent=this.on?'Tocca i punti del giro, in ordine ('+this.list.length+' tappe)':this.list.length?'Giro con '+this.list.length+' tappe rimaste':'Tocca un punto per andarci';},
  tap(x,z){if(!this.on){this.list=[];mapDest(x,z,true);this.ui();return;}this.list.push({x,z,n:this.name(x,z)});if(this.list.length===1)mapDest(x,z,true);else{say('Tappa '+this.list.length+' aggiunta: '+this.list[this.list.length-1].n);mapDraw();}this.ui();},
  clear(){this.list=[];this.on=false;route=null;destMark.visible=false;MAP.dest=null;this.ui();mapDraw();},
  // arrivo a una tappa: se ce n'è un'altra, il navigatore riparte verso quella
  arrive(){if(!this.list.length)return false;const s=this.list.shift();this.ui();if(!this.list.length){say('Ultima tappa: '+s.n+'. Giro completato!');return false;}
    const nx=this.list[0];say('Tappa raggiunta: '+s.n+'. Prossima tappa: '+nx.n+'.');mapDest(nx.x,nx.z,true);return true;},
  draw(g,tp,dp){if(!this.list.length)return;g.setLineDash([8*dp,8*dp]);g.strokeStyle='rgba(232,121,74,.9)';g.lineWidth=3*dp;g.beginPath();const[a0,b0]=tp(pl.x,pl.z);g.moveTo(a0,b0);this.list.forEach(s=>{const[a,b]=tp(s.x,s.z);g.lineTo(a,b);});g.stroke();g.setLineDash([]);
    this.list.forEach((s,i)=>{const[a,b]=tp(s.x,s.z);g.fillStyle='#e8794a';g.strokeStyle='#fff';g.lineWidth=2*dp;g.beginPath();g.arc(a,b,12*dp,0,7);g.fill();g.stroke();g.fillStyle='#fff';g.font='bold '+(13*dp)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(String(i+1),a,b+dp);});}};
window.__tappe=TAPPE;window.__mapDest=(x,z)=>mapDest(x,z,true);
function mapDest(x,z,keep){if(!keep&&typeof TAPPE!=='undefined'){TAPPE.list=[];TAPPE.ui();}if(!NWT||!NWT.buildRoute)return;const r=NWT.buildRoute('pt_'+x.toFixed(1)+'_'+z.toFixed(1));if(!r){pl.navMsg='Nessuna strada per arrivare lì';pl.navMsgT=3;return;}
  r.started=true;r.free=MODE!=='nav'&&MODE!=='race';route=r;MAP.dest={x,z};destMark.position.set(r.dest.x,TH(r.dest.x,r.dest.z)+30,r.dest.z);destMark.visible=true;
  const c=NW.cityAt(r.dest.x,r.dest.z);let nm=c?c.n:null;if(!nm){let b=null,bd=1e18;for(const p of NW.places||[]){const d=(p.x-r.dest.x)**2+(p.z-r.dest.z)**2;if(d<bd){bd=d;b=p;}}nm=b&&bd<9e6?'vicino a '+b.n:'punto sulla mappa';}
  const km=(r.P.cum[r.P.cum.length-1]/1000);say('Percorso calcolato: '+nm+', '+(km<1?Math.round(km*1000)+' metri':km.toFixed(1).replace('.',',')+' chilometri'));mapDraw();}
function mapToggle(){const ov=document.getElementById('mapOv');if(!MAP.on){if(!started||!NW)return;MAP.on=true;MAP.wasPaused=paused;paused=true;if(AC)AC.suspend();setHorn(false);mapBase();MAP.cx=pl.x;MAP.cz=pl.z;MAP.sc=Math.min(innerWidth,innerHeight)/6000;ov.style.display='block';mapDraw();}
  else{MAP.on=false;ov.style.display='none';if(!MAP.wasPaused){paused=false;if(AC)AC.resume();}}}
function mapDraw(){if(!MAP.on)return;const cv=document.getElementById('mapCv'),W=cv.width=innerWidth*devicePixelRatio,H=cv.height=innerHeight*devicePixelRatio,g=cv.getContext('2d'),dp=devicePixelRatio,sc=MAP.sc*dp,k=MAP.S/MAP.sz;
  const tp=(x,z)=>[W/2+(x-MAP.cx)*sc,H/2+(z-MAP.cz)*sc];g.fillStyle='#4a6f99';g.fillRect(0,0,W,H);
  const [ax,az]=tp(MAP.x0,MAP.z0);g.imageSmoothingEnabled=true;g.drawImage(MAP.base,ax,az,MAP.sz*sc,MAP.sz*sc);if(MAP.sc<=0.12)g.drawImage(MAP.roadsC,ax,az,MAP.sz*sc,MAP.sz*sc);
  if(MAP.sc>0.12){if(!MAP.bb)MAP.bb=NW.roads.map(R=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let i=0;i<R.N;i++){a=Math.min(a,R.X[i]);b=Math.max(b,R.X[i]);c=Math.min(c,R.Z[i]);d=Math.max(d,R.Z[i]);}return[a,b,c,d];});
    const hx=W/2/sc+60,hz=H/2/sc+60,vis=[];NW.roads.forEach((R,ri)=>{const B=MAP.bb[ri];if(B[1]<MAP.cx-hx||B[0]>MAP.cx+hx||B[3]<MAP.cz-hz||B[2]>MAP.cz+hz)return;vis.push(R);});
    vis.sort((a,b)=>b.c-a.c);g.lineCap='round';g.lineJoin='round';
    for(let pass=0;pass<2;pass++)vis.forEach(R=>{const w=Math.max(1.2*dp,R.w*sc*(R.c===0?1.1:1));g.lineWidth=pass?w:w+2*dp;g.strokeStyle=pass?(R.c===0?'#f2b632':R.c===1?'#ecd78a':R.c>8?'#e4dfd4':'#ffffff'):'rgba(70,70,70,.7)';
      g.beginPath();for(let i=0;i<R.N;i++){const[x,z]=tp(R.X[i],R.Z[i]);i?g.lineTo(x,z):g.moveTo(x,z);}g.stroke();});}
  // (v223) ferrovia: linea nera con traversine bianche, stazioni e treni
  if(NW.rail){const R=NW.rail;g.lineCap='butt';for(const[c,w,da]of[['#2a2a2a',Math.max(3*dp,9*sc),null],['#f2f2f2',Math.max(1.2*dp,3.4*sc),[6*dp,6*dp]]]){g.strokeStyle=c;g.lineWidth=w;g.setLineDash(da||[]);g.beginPath();for(let i=0;i<=R.N;i++){const k=i%R.N,[x,z]=tp(R.X[k],R.Z[k]);i?g.lineTo(x,z):g.moveTo(x,z);}g.stroke();}g.setLineDash([]);
    R.F.st.forEach(S=>{const[a,b]=tp(R.X[S.i],R.Z[S.i]);g.fillStyle='#1d4f91';g.strokeStyle='#fff';g.lineWidth=2*dp;g.beginPath();g.arc(a,b,7*dp,0,7);g.fill();g.stroke();if(MAP.sc>0.05){g.font='600 '+(11*dp)+'px sans-serif';g.textAlign='center';g.textBaseline='top';g.lineWidth=3*dp;g.strokeStyle='rgba(0,0,0,.6)';g.strokeText('Stazione di '+S.n,a,b+9*dp);g.fillStyle='#dfe8ff';g.fillText('Stazione di '+S.n,a,b+9*dp);}});
    if(window.__ferr)__ferr.trains.forEach(T=>{const p=__ferr.at(T.s,0),[a,b]=tp(p.x,p.z);g.fillStyle='#e23c3c';g.beginPath();g.arc(a,b,5*dp,0,7);g.fill();});}
  // (v226) centri commerciali con parcheggio sotterraneo: "P" blu e nome
  if(window.__garage)__garage.forEach(G=>{const[a,b]=tp(G.M.x,G.M.z),r=7*dp;g.fillStyle='#1d4f9c';g.strokeStyle='#fff';g.lineWidth=2*dp;g.beginPath();g.rect(a-r,b-r,2*r,2*r);g.fill();g.stroke();g.fillStyle='#fff';g.font='bold '+(11*dp)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('P',a,b+0.5*dp);
    if(MAP.sc>0.05){g.font='600 '+(11*dp)+'px sans-serif';g.textBaseline='top';g.lineWidth=3*dp;g.strokeStyle='rgba(0,0,0,.6)';g.strokeText(G.M.n+' · P −1',a,b+r+2*dp);g.fillStyle='#dfe8ff';g.fillText(G.M.n+' · P −1',a,b+r+2*dp);}});
  EXP.init();EXP.draw(g,tp,sc);TAPPE.draw(g,tp,dp);
  {const L=BELV.L||[];g.font=(15*dp)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';L.forEach(o=>{const[a,b]=tp(o.x,o.z);g.fillStyle='rgba(107,62,34,.9)';g.beginPath();g.arc(a,b,10*dp,0,7);g.fill();g.fillStyle='#fff';g.fillText('⛰',a,b+dp);});}
  if(route&&route.P){g.strokeStyle='#2f8cff';g.lineWidth=5*dp;g.lineCap='round';g.beginPath();route.P.pts.forEach((p,i)=>{const[a,b]=tp(p[0],p[1]);i?g.lineTo(a,b):g.moveTo(a,b);});g.stroke();const[dx,dz]=tp(route.dest.x,route.dest.z);g.fillStyle='#e23c3c';g.beginPath();g.arc(dx,dz,8*dp,0,7);g.fill();}
  if(CH.ring&&MODE==='ring'){CH.ring.forEach((p,i)=>{const[a,b]=tp(p[0],p[1]);g.fillStyle=i<CH.next?'#4cd964':i===CH.next?'#ffcc00':'rgba(255,255,255,.6)';g.beginPath();g.arc(a,b,(i===CH.next?7:4)*dp,0,7);g.fill();});}
  FUEL.st.forEach(f=>{const[a,b]=tp(f.x,f.z);g.font=(15*dp)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.beginPath();g.arc(a,b,10*dp,0,7);g.fill();g.fillText('⛽',a,b+1);});
  if(HOME.ok){const[a,b]=tp(HOME.x,HOME.z);g.font=(20*dp)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.beginPath();g.arc(a,b,13*dp,0,7);g.fill();g.fillText('🏠',a,b+1);if(MAP.sc>0.06){g.font='700 '+(12*dp)+'px sans-serif';g.lineWidth=4*dp;g.strokeStyle='rgba(0,0,0,.6)';g.strokeText('Casa di Guido',a,b+22*dp);g.fillStyle='#fff';g.fillText('Casa di Guido',a,b+22*dp);}}
  g.textAlign='center';g.textBaseline='middle';NW.cities.forEach(C=>{const[a,b]=tp(C.wx,C.wz);if(C.v&&MAP.sc<0.09)return;g.font=(C.v?'600 '+12*dp:'800 '+16*dp)+'px sans-serif';g.lineWidth=4*dp;g.strokeStyle='rgba(0,0,0,.6)';g.strokeText(C.n,a,b);g.fillStyle=C.v?'#f3efe6':'#fff';g.fillText(C.n,a,b);});
  {const[a,b]=tp(pl.x,pl.z),h=pl.h;g.save();g.translate(a,b);g.rotate(-h+Math.PI/2);g.fillStyle='#ff3b30';g.strokeStyle='#fff';g.lineWidth=2*dp;g.beginPath();g.moveTo(0,-13*dp);g.lineTo(8*dp,9*dp);g.lineTo(0,4*dp);g.lineTo(-8*dp,9*dp);g.closePath();g.fill();g.stroke();g.restore();}
  g.fillStyle='rgba(0,0,0,.55)';g.fillRect(12*dp,H-44*dp,250*dp,32*dp);g.fillStyle='#fff';g.font=(13*dp)+'px sans-serif';g.textAlign='left';const km=Math.max(0.5,Math.round(160/MAP.sc/1000*2)/2);
  g.fillRect(22*dp,H-24*dp,km*1000*sc,3*dp);g.fillText(km+' km  ·  trascina per spostare, rotella o pizzico per lo zoom',22*dp,H-34*dp);
  {const t='Valdovia esplorata: '+EXP.pct().toFixed(1).replace('.',',')+'%  ·  bandiere '+(FLAGS.load(),Object.keys(FLAGS.got).length)+'/'+FLAGS.list().length;g.font=(13*dp)+'px sans-serif';const w=g.measureText(t).width;g.fillStyle='rgba(0,0,0,.55)';g.fillRect(12*dp,H-80*dp,w+20*dp,28*dp);g.fillStyle='#fff';g.fillText(t,22*dp,H-61*dp);}}
{const cv=()=>document.getElementById('mapCv');setTimeout(()=>{const c=cv();if(!c)return;
  // tocco/clic senza trascinare = destinazione in quel punto (anche in gioco libero, anche lontano dai paesi)
  const tapAt=(sx,sy)=>{const x=(sx-innerWidth/2)/MAP.sc+MAP.cx,z=(sy-innerHeight/2)/MAP.sc+MAP.cz;TAPPE.tap(x,z);};
  document.getElementById('mapStops').onclick=()=>{TAPPE.on=!TAPPE.on;TAPPE.ui();};document.getElementById('mapClr').onclick=()=>TAPPE.clear();
  c.addEventListener('mousedown',e=>{MAP.drag={x:e.clientX,y:e.clientY};MAP.down={x:e.clientX,y:e.clientY};});c.addEventListener('mouseup',e=>{const d=MAP.down;MAP.down=null;if(d&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<6)tapAt(e.clientX,e.clientY);});
  c.addEventListener('touchstart',e=>{const t=e.touches[0];MAP.tdown=e.touches.length===1?{x:t.clientX,y:t.clientY,mv:0}:null;},{passive:true});c.addEventListener('touchmove',e=>{const t=e.touches[0];if(MAP.tdown)MAP.tdown.mv=Math.max(MAP.tdown.mv,Math.hypot(t.clientX-MAP.tdown.x,t.clientY-MAP.tdown.y));},{passive:true});
  c.addEventListener('touchend',e=>{const d=MAP.tdown;MAP.tdown=null;if(d&&d.mv<8&&!e.touches.length)tapAt(d.x,d.y);});addEventListener('mousemove',e=>{if(!MAP.drag)return;MAP.cx-=(e.clientX-MAP.drag.x)/MAP.sc;MAP.cz-=(e.clientY-MAP.drag.y)/MAP.sc;MAP.drag={x:e.clientX,y:e.clientY};mapDraw();});addEventListener('mouseup',()=>MAP.drag=null);
  c.addEventListener('wheel',e=>{e.preventDefault();const f=Math.exp(-e.deltaY*0.0015),mx=(e.clientX-innerWidth/2)/MAP.sc+MAP.cx,mz=(e.clientY-innerHeight/2)/MAP.sc+MAP.cz;MAP.sc=Math.max(0.03,Math.min(2.5,MAP.sc*f));MAP.cx=mx-(e.clientX-innerWidth/2)/MAP.sc;MAP.cz=mz-(e.clientY-innerHeight/2)/MAP.sc;mapDraw();},{passive:false});
  c.addEventListener('touchstart',e=>{const t=e.touches[0];MAP.drag={x:t.clientX,y:t.clientY};if(e.touches.length===2)MAP.pinch=t2(e).d;e.preventDefault();},{passive:false});
  c.addEventListener('touchmove',e=>{if(e.touches.length===2&&MAP.pinch){const d=t2(e).d;MAP.sc=Math.max(0.03,Math.min(2.5,MAP.sc*d/MAP.pinch));MAP.pinch=d;}else if(MAP.drag){const t=e.touches[0];MAP.cx-=(t.clientX-MAP.drag.x)/MAP.sc;MAP.cz-=(t.clientY-MAP.drag.y)/MAP.sc;MAP.drag={x:t.clientX,y:t.clientY};}mapDraw();e.preventDefault();},{passive:false});
  c.addEventListener('touchend',e=>{if(e.touches.length<2)MAP.pinch=null;if(!e.touches.length)MAP.drag=null;});
  document.getElementById('mapClose').onclick=()=>mapToggle();document.getElementById('mapMe').onclick=()=>{MAP.cx=pl.x;MAP.cz=pl.z;mapDraw();};
  document.getElementById('mapIn').onclick=()=>{MAP.sc=Math.min(2.5,MAP.sc*1.5);mapDraw();};document.getElementById('mapOut').onclick=()=>{MAP.sc=Math.max(0.03,MAP.sc/1.5);mapDraw();};
  addEventListener('resize',()=>mapDraw());},0);}
// ---- carburante e distributori ----
const FUEL={st:[],msgT:0,fill:false,low:false,paid:0,price:1.79};
function fuelInit(){FUEL.st=NW?(NW.J.lms||[]).filter(e=>e[0]==='fuel').map(e=>({x:e[1],z:e[2],rot:e[3],n:e[4],hw:e[5]==='hw'})):[];}
function tankOf(P){return P.tank||(P.m>1700?70:P.m<1000?35:P.m<1250?45:55);}
function fuelTick(dt){if(!pl.P)return;const mode=CFG.fuel??1;if(mode===0){pl.fuel=tankOf(pl.P);return;}
  const tank=tankOf(pl.P);if(pl.fuel==null||pl.fuelFor!==selKey){pl.fuel=pl.fuel==null?tank*0.6:Math.min(tank,pl.fuel);pl.fuelFor=selKey;}
  const P=pl.P,frac=Math.max(0.04,pl.thrIn||0)*Math.min(1,(pl.rpm||P.idle)/P.red),kw=P.Pkw*frac,ls=(0.00022+kw*(P.diesel?0.23:0.27)/3600)*(mode===2?6:1);
  if(pl.sel!=='N'||pl.thrIn>0.05)pl.fuel=Math.max(0,pl.fuel-ls*dt);
  // al distributore: fermi vicino alle pompe si fa il pieno
  let at=null;for(const f of FUEL.st){if(Math.abs(f.x-pl.x)+Math.abs(f.z-pl.z)<16){const c=Math.cos(f.rot),s=Math.sin(f.rot),dx=pl.x-f.x,dz=pl.z-f.z,al=dx*c+dz*s,lt=-dx*s+dz*c;if(Math.abs(al)<11&&Math.abs(lt)<4.5){at=f;break;}}}
  if(at&&Math.abs(pl.vx)<0.4&&pl.fuel<tank-0.05){if(!FUEL.fill){FUEL.fill=true;FUEL.paid=0;}const q=Math.min(tank-pl.fuel,dt*5);pl.fuel+=q;FUEL.paid+=q;pl.navMsg='⛽ Rifornimento… '+FUEL.paid.toFixed(1)+' L · '+(FUEL.paid*FUEL.price).toFixed(2).replace('.',',')+' €';pl.navMsgT=0.6;}
  else if(FUEL.fill){FUEL.fill=false;if(FUEL.paid>0.5){CAR.add(-FUEL.paid*FUEL.price,'Carburante');pl.navMsg='Pieno fatto: '+FUEL.paid.toFixed(1)+' L, '+(FUEL.paid*FUEL.price).toFixed(2).replace('.',',')+' €. Buon viaggio!';pl.navMsgT=3.5;ding(1);}}
  else if(at&&pl.fuel<tank-0.5&&Math.abs(pl.vx)>=0.4){pl.navMsg='⛽ Fermati vicino alle pompe per fare il pieno';pl.navMsgT=0.5;}
  const r=pl.fuel/tank;if(r<0.1&&!FUEL.low){FUEL.low=true;ding(2);let nd=1e9;FUEL.st.forEach(f=>nd=Math.min(nd,Math.hypot(f.x-pl.x,f.z-pl.z)));pl.navMsg='Riserva! Distributore più vicino a '+(nd/1000).toFixed(1)+' km (mappa: tasto Tab)';pl.navMsgT=5;}
  if(r>0.15)FUEL.low=false;
  if(pl.fuel<=0&&!pl.dry){pl.dry=true;pl.navMsg='Serbatoio vuoto! Tasto Invio: arriva il soccorso con una tanica';pl.navMsgT=6;}
  if(pl.fuel>0)pl.dry=false;}
function fuelRescue(){if(pl.fuel<=0.01){pl.fuel=Math.min(tankOf(pl.P),8);pl.navMsg='Il soccorso ti ha portato 8 litri. Vai al distributore!';pl.navMsgT=4;ding(1);return true;}return false;}
function fuelTxt(){if((CFG.fuel??1)===0||pl.fuel==null)return'';return' · ⛽ '+Math.round(pl.fuel/tankOf(pl.P)*100)+'%';}
// (v204) sfide a tempo, gara, carriera, lavori, taxi, polizia ed eventi tolti: Guido è un viaggio rilassante.
// Restano oggetti vuoti con gli stessi nomi, così le chiamate sparse nel codice non vanno toccate una per una.
const CH={dl:null,ring:null};
function chStart(){}function chArrive(){return false;}function chTick(){const b=document.getElementById('chBox');if(b)b.style.display='none';}
function chSummary(){return null;}function lbMenu(){return '';}
// ================= RADIO GUIDO: lo speaker commenta le imprese di Guido =================
const DJ={t:-99,q:null,lines:{
  velocita:['Qualcuno ha fretta oggi! Occhio all\'autovelox, Guido.','Piede pesante, eh? Il paesaggio scappa via.','Più piano, che le strade di Valdovia non scappano!'],
  rosso:['Rosso è rosso, Guido. Anche per te.','Semaforo rosso: la prossima volta ci fermiamo, vero?'],
  contromano:['Contromano! Ma da dove vengono quelle macchine?','Guido, la corsia giusta è l\'altra!'],
  pedone:['Attenzione ai pedoni! Ci sentiamo dopo la pubblicità.','Ahi! Quel signore non l\'ha presa bene.'],
  salto:['Che salto! Le sospensioni ringraziano.','In volo sopra le colline di Valdovia!','Guido decolla! Ricordiamo che non è un aereo.'],
  lavoro:['Lavoro fatto, soldi in tasca!','Un altro cliente soddisfatto. Bravo Guido!','Ecco come si porta avanti la ditta!'],
  presa:['La polizia ha fermato Guido. Sorridi, sei su Guido Radio.','Patente e libretto, prego.'],
  seminata:['Guido ha seminato la pattuglia! Noi non abbiamo visto niente.'],
  pulito:['Tanti chilometri senza un\'infrazione: patente d\'oro!'],
  auto:['Macchina nuova, vita nuova! Complimenti Guido.'],
  galleria:['Entriamo in galleria: il segnale potrebbe…','Galleria: accendete i fari!']},
  pick(k){const L=this.lines[k];return L?L[(Math.random()*L.length)|0]:k;},
  // parla solo se è accesa Guido Radio; i fatti importanti (eventi) anche col testo a schermo
  say(k,force,txt){const now=performance.now()/1000;if(!force&&now-this.t<18)return;if(!(window.RADIO_LBL||'').includes('Guido Radio'))return;this.t=now;const t=txt||this.pick(k);
    const e=document.getElementById('radioTag');if(e){e.textContent='🎙 Guido Radio: '+t;e.style.display='block';clearTimeout(this.q);this.q=setTimeout(()=>e.style.display='none',5000);}
    VOCE.speak(t,{dj:true,duck:true,pitch:1.18,rate:1.08,vol:0.9});}};

// ================= GUIDO RADIO PARLA: dopo un jingle lo speaker presenta il brano con meteo, ora, notizie dai comuni (v207) =================
// Notizie inventate e leggere, legate al posto in cui si guida; mai due volte la stessa di fila.
const DJB={used:new Set(),n:0,
  N:{capitale:['A Valdorna il sindaco ha inaugurato la nuova pista ciclabile sul lungorna: per ora la usano soprattutto i piccioni.','In centro a Valdorna riapre il cinema Excelsior, con una rassegna di film in bianco e nero.','Grattacieli di Valdorna: stasera la torre più alta si illumina di verde bottiglia, il colore della bandiera.'],
     porto:['A Porto Calvino sono rientrati i pescherecci: al mercato del pesce si va prima delle otto.','Il faro di Porto Calvino compie cent\'anni: visite guidate tutto il fine settimana.'],
     lido:['A Lido Serena gli ombrelloni sono a strisce bianche e blu da sempre, e guai a cambiarli.','Sul lungomare di Lido Serena stasera concerto della banda comunale.'],
     lago:['Lago di Ravenzo calmo come uno specchio: giornata perfetta per i pedalò.','A Ravenzo la festa del pesce di lago: profumo di frittura fino alla statale.'],
     lago2:['A Castellago il traghetto per l\'altra sponda parte ogni mezz\'ora.','Castellago: il castello sul lago apre le sale affrescate, ingresso libero la domenica.'],
     borgo:['A Montecastro le mura medievali sono state ripulite: dicono che si vedano dal Passo.','Montecastro: torna il palio delle contrade, quest\'anno con i carretti a pedali.'],
     alpino:['A Pievalta è arrivata la prima neve sulle cime: le baite accendono le stufe.','Pievalta: le mucche tornano dai pascoli alti con i campanacci a festa.'],
     alp:['Nei paesini di montagna le malghe vendono burro e formaggio direttamente sulla strada.'],
     terme:['A San Rocco Terme le piscine all\'aperto fumano nell\'aria fresca: lo spettacolo più rilassante di Valdovia.','San Rocco Terme: tutto esaurito alle terme, ma il parco è aperto a tutti.'],
     industria:['A Ferrandina la vecchia fonderia diventerà un museo: per ora la ciminiera resta dov\'è.','Ferrandina: cambio turno in fabbrica alle sei, un po\' di traffico in uscita.'],
     arte:['A Collebruna la galleria civica espone i ritratti dei sindaci, tutti con gli stessi baffi.','Collebruna: in piazza il mercatino dell\'antiquariato, tra mobili e vecchie radio.'],
     paese:['Nei paesi della pianura è tempo di sagre: tortelli, banda e lotteria.','In campagna i trattori hanno la precedenza morale: pazienza e un saluto con la mano.']},
  G:['Guido Radio, la voce di Valdovia. Guidate tranquilli, che la strada è bella.','Qui Guido Radio: finestrini giù, se il tempo lo permette.','Ricordiamo che in Valdovia le strade panoramiche hanno sempre un belvedere: fermarsi è consigliato.','Guido Radio vi accompagna ovunque in Valdovia, dalle Alpi al mare.'],
  here(){if(!NW)return null;let b=null,bd=1e18;for(const c of NW.cities){const d=(c.wx-pl.x)**2+(c.wz-pl.z)**2;if(d<bd){bd=d;b=c;}}return b?{c:b,d:Math.sqrt(bd)}:null;},
  ora(){const h=TIME==='cycle'?CLOCK:TIME==='night'?23:TIME==='sunset'?19:11,H=Math.floor(h)%24,M=Math.floor((h-Math.floor(h))*60/5)*5;return 'Sono le '+H+(M?' e '+M:'')+' in Valdovia.';},
  meteo(c){const w=WX==='rain'?'pioggia, prudenza sull\'asfalto bagnato':WX==='fog'?'nebbia in pianura, accendete i fendinebbia':'cielo sereno';return 'Meteo'+(c?' su '+c.n:'')+': '+w+'.';},
  pickN(L){const f=L.filter(t=>!this.used.has(t));const A=f.length?f:L;const t=A[(Math.random()*A.length)|0];this.used.add(t);if(this.used.size>40)this.used.clear();return t;},
  talk(){if(!(window.RADIO_LBL||'').includes('Guido Radio')||!started||paused||pl.ended)return;this.n++;const H=this.here(),c=H&&H.d<4000?H.c:null;let t;
    const r=Math.random();if(this.n%3===1)t=this.ora()+' '+this.meteo(c);else if(c&&this.N[c.st]&&r<0.75)t=this.pickN(this.N[c.st]);else if(r<0.5)t=this.pickN(this.N.paese.concat(this.N.capitale));else t=this.pickN(this.G);
    DJ.say('',true,t);}};
window.__djb=DJB;
const CAR={on:false,s:{money:0,own:{},best:{},jobs:0,earned:0,spent:0,fines:0},load(){},save(){},owns(){return true;},fmt(v){return Math.round(v).toLocaleString('it-IT')+' €';},
  add(){},price(){return 0;},buy(){return false;},repairCost(){return 0;},repair(){},start(){},tick(){const e=document.getElementById('cashHud');if(e)e.style.display='none';}};
const JOB={cur:null,offers:[],pax:null,accept(){},arrive(){return false;},open(){},close(){},drop(){},tick(){}};
window.__c={get CAR(){return CAR;},get JOB(){return JOB;},get POL(){return POL;},get EVT(){return EVT;},get DJ(){return DJ;}};

// ================= FUMO: gomme che sgommano o slittano, e gas di scarico (quantità diversa per ogni mezzo) =================
const SMOKE=(()=>{const N=QG.lo?220:650,pos=new Float32Array(N*3),col=new Float32Array(N*3),siz=new Float32Array(N),alp=new Float32Array(N),P=[];let head=0;
  for(let i=0;i<N;i++){P.push({t:9,life:1,vx:0,vy:0,vz:0,s0:1,s1:2,a0:0});alp[i]=0;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('size',new THREE.BufferAttribute(siz,1));g.setAttribute('alpha',new THREE.BufferAttribute(alp,1));
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:true,uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{scale:{value:innerHeight*0.6},lum:{value:1}}]),
    vertexShader:'#include <common>\nattribute float size;attribute float alpha;attribute vec3 color;varying float vA;varying vec3 vC;uniform float scale;\n#include <fog_pars_vertex>\n#include <logdepthbuf_pars_vertex>\nvoid main(){vA=alpha;vC=color;vec4 mvPosition=modelViewMatrix*vec4(position,1.0);gl_PointSize=size*scale/max(0.5,-mvPosition.z);gl_Position=projectionMatrix*mvPosition;\n#include <logdepthbuf_vertex>\n#include <fog_vertex>\n}',
    fragmentShader:'#include <common>\nvarying float vA;varying vec3 vC;uniform float lum;\n#include <fog_pars_fragment>\n#include <logdepthbuf_pars_fragment>\nvoid main(){\n#include <logdepthbuf_fragment>\nvec2 d=gl_PointCoord-0.5;float r=length(d)*2.0;if(r>1.0)discard;float a=vA*(1.0-r*r)*(0.75+0.25*sin(d.x*9.0+d.y*7.0));gl_FragColor=vec4(vC*lum,a);\n#include <fog_fragment>\n}'});
  const pts=new THREE.Points(g,m);pts.frustumCulled=false;pts.renderOrder=5;scene.add(pts);
  const V=new THREE.Vector3();let acc={tyre:0,exh:0};
  function emit(x,y,z,vx,vy,vz,life,s0,s1,a0,c){const p=P[head],i=head;head=(head+1)%N;Object.assign(p,{t:0,life,vx,vy,vz,s0,s1,a0});pos[i*3]=x;pos[i*3+1]=y;pos[i*3+2]=z;col[i*3]=c;col[i*3+1]=c;col[i*3+2]=c*1.03;}
  // quantità di fumo dello scarico per mezzo (la Panda poco, Volvo e Wagoneer molto, il camion moltissimo)
  const EXH={utilitaria:0.3,volvo:1,wagoneer:1,hellcat:0.6,zil:1.7,taxi:0.6,daily:1.1};
  function update(dt){if(!pl.P||!pl.mesh||!started){return;}const M=pl.mesh,T=pl.T,v=Math.abs(pl.vx),ch=Math.cos(pl.h),sh=-Math.sin(pl.h),rx=Math.sin(pl.h),rz=Math.cos(pl.h);
    const air=WX==='rain'?0.5:1,sf=pl.surfR||'asphalt',ud=M.userData;
    // gomme: pattinamento in accelerazione, bloccaggio in frenata, derapata laterale; sull'asfalto fumo bianco, sullo sterrato polvere
    if(!pl.air&&sf!=='water'){const W=ud.wheels||[],lat=Math.max(0,(pl.slip||0)/(pl.alPk||0.2)-0.85)*0.45*Math.min(1,v/7),spk=pl.P.sport||(pl.P.Pkw/pl.P.m>0.12?1:0.3),sp=pl.spinA||[],lk=pl.lockA||[];
      for(let j=0;j<4&&j<W.length;j++){let k=lat*2.2;if(sp[j])k+=0.9*spk*Math.min(1,Math.abs(pl.rpm||0)/3000+0.3);if(lk[j]&&v>4)k+=0.7;if(k<0.05)continue;
        acc.tyre+=k*dt*(sf==='asphalt'?38:26)*air;W[j].getWorldPosition(V);
        while(acc.tyre>=1){acc.tyre-=1;const c=sf==='asphalt'?0.86:0.62;emit(V.x+(Math.random()-0.5)*0.3,pl.terrH+0.25,V.z+(Math.random()-0.5)*0.3,-ch*v*0.25+(Math.random()-0.5)*1.2,0.5+Math.random()*0.6,-sh*v*0.25+(Math.random()-0.5)*1.2,1.6+Math.random()*1.2,0.6,3.4+Math.random()*1.5,0.5*Math.min(1,k),sf==='asphalt'?c:0.55);}}}
    // scarico: più fumo col gas e ai bassi giri, il diesel più scuro (sbuffi neri quando il camion spinge)
    const ex=EXH[selKey]??0.5,thr=pl.thrIn||0,rpm=pl.rpm||800,dz=pl.P.truck?-0.9:-0.42;
    let rate=ex*(1.2+thr*7*(1-Math.min(1,v/25)*0.6))*(pl.engineOn===false?0:1);acc.exh+=rate*dt*air;
    if(acc.exh>=1){const ox=-T.L/2-0.05,oy=pl.P.truck?0.75:0.28;M.localToWorld(V.set(ox,oy,dz));}
    while(acc.exh>=1){acc.exh-=1;const dark=pl.P.diesel?(0.32+0.25*(1-thr)):0.78,c=dark-(pl.P.diesel&&thr>0.7&&rpm<1800?0.18:0);
      emit(V.x,V.y,V.z,-ch*(1.5+v*0.15)+(Math.random()-0.5)*0.5,0.25+Math.random()*0.35,-sh*(1.5+v*0.15)+(Math.random()-0.5)*0.5,0.9+Math.random()*0.8,0.12,0.9+ex*0.6,0.16+0.12*ex*Math.min(1,0.3+thr),c);}
    // invecchiamento: salgono, si allargano, si diradano; il vento le porta via
    const wx=0.6,wz=0.3;for(let i=0;i<N;i++){const p=P[i];if(p.t>=p.life){if(alp[i]){alp[i]=0;}continue;}p.t+=dt;const f=p.t/p.life,dr=Math.exp(-dt*1.6);
      p.vx=p.vx*dr+wx*dt;p.vz=p.vz*dr+wz*dt;p.vy=p.vy*Math.exp(-dt*0.8)+0.25*dt;pos[i*3]+=p.vx*dt;pos[i*3+1]+=p.vy*dt;pos[i*3+2]+=p.vz*dt;
      siz[i]=p.s0+(p.s1-p.s0)*Math.sqrt(f);alp[i]=p.a0*Math.min(1,f*6)*(1-f)*(1-f);}
    g.attributes.position.needsUpdate=g.attributes.alpha.needsUpdate=g.attributes.size.needsUpdate=g.attributes.color.needsUpdate=true;
    pts.visible=true;m.uniforms.scale.value=innerHeight*0.6;m.uniforms.lum.value=Math.min(1,0.18+0.82*ENVB.sun/1.75)*(1-0.6*(TUNL.k||0))+0.15*(TUNL.k||0);}
  return{update,emit,live:()=>P.filter(p=>p.t<p.life).length};})();window.__smoke=()=>SMOKE;

function fmtT(x){return Math.floor(x/60)+':'+String(Math.floor(x%60)).padStart(2,'0')+'.'+Math.floor(x*10%10);}

const POL={c:null,sc:null,trail:[],onInfr(){},end(){},tick(){},scTick(){},cam(){}};
const EVT={list:[],acc:null,tick(){},remove(){}};
// freni ad aria del camion: sbuffo quando si ferma
let hissArm=false;
function airHiss(){if(!AC)return;const t=AC.currentTime,n=AC.createBufferSource(),b=AC.createBuffer(1,AC.sampleRate*0.8,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,1.5);n.buffer=b;
  const f=AC.createBiquadFilter();f.type='highpass';f.frequency.value=2500;const g=AC.createGain();g.gain.value=0.22;n.connect(f).connect(g).connect(ACOUT());n.start(t);}

// ================= CARTOLINE DI VALDOVIA: 20 punti panoramici da scoprire guidando =================
// valichi e belvedere più alti, lungolaghi e coste, le piazze delle città più grandi. Passandoci accanto si scatta la cartolina
const PCARD={list:null,got:{},want:null,t:0,
  load(){try{this.got=JSON.parse(localStorage.getItem('sim_pc')||'{}')||{};}catch(e){this.got={};}},
  build(){if(this.list||!NW)return this.list;const P=NW.places||[],near=(x,z)=>{let b=null,bd=1e18;for(const p of P){const d=(p.x-x)**2+(p.z-z)**2;if(d<bd){bd=d;b=p;}}return b?b.n:'Valdovia';};
    const pts=[];for(const R of NW.roads){if(R.t||R.b||R.priv||R.c>8)continue;for(let i=0;i<R.N;i+=4)pts.push([R.X[i],R.Z[i],R.Hh[i],R]);}
    const far=(L,x,z,d)=>L.every(q=>Math.hypot(q.x-x,q.z-z)>d),out=[];
    // i più alti, distanti fra loro
    pts.slice().sort((a,b)=>b[2]-a[2]).forEach(([x,z,h,R])=>{if(out.length<8&&!NW.cityAt(x,z)&&far(out,x,z,1800))out.push({k:'alto',x,z,n:(R.n&&/passo|panoramica/i.test(R.n)?R.n:'Belvedere di '+near(x,z))});});
    // acqua: lungolaghi e coste
    const wat=[];for(let q=0;q<pts.length;q+=2){const[x,z]=pts[q];if(NW.cityAt(x,z))continue;let w=null;for(const r of[30,60,95]){for(let k=0;k<8&&!w;k++){const a=k*0.785;w=waterLv(x+Math.cos(a)*r,z+Math.sin(a)*r);}if(w)break;}if(w)wat.push([x,z,w]);}
    for(const[x,z,L]of wat){if(out.length>=14)break;if(far(out,x,z,2200)){const sea=(NW.waveAmp?NW.waveAmp(L):0)>0.5;out.push({k:'acqua',x,z,n:(sea?'Costa di ':'Lungolago di ')+near(x,z)});}}
    // piazze delle città (le più grandi)
    (NW.cities||[]).slice().sort((a,b)=>(b.r1||0)-(a.r1||0)).forEach(C=>{if(out.length>=20||C.wx==null)return;let b=null,bd=1e18;for(const[x,z]of pts){const d=(x-C.wx)**2+(z-C.wz)**2;if(d<bd){bd=d;b=[x,z];}}if(b)out.push({k:'città',x:b[0],z:b[1],n:'Piazza di '+C.n});});
    const used=new Set();out.forEach((o,i)=>{o.id='pc'+i;o.hint='vicino a '+near(o.x,o.z);if(used.has(o.n)){const b=o.n.replace(/^(Belvedere|Costa|Lungolago|Piazza) di /,'');for(const v of['Panorama su '+b,'Vista su '+b,'Balcone di '+b,o.n+' (alto)'])if(!used.has(v)){o.n=v;break;}}used.add(o.n);});this.list=out;this.load();return out;},
  tick(dt){return;   /* cartoline tolte: restano foto e clip */
    if(!started||pl.ended||paused||!NW||HOME.mode)return;this.t-=dt;if(this.t>0)return;this.t=0.4;const L=this.build();if(!L)return;
    for(const o of L){if(this.got[o.id])continue;if(Math.abs(o.x-pl.x)<45&&Math.abs(o.z-pl.z)<45&&Math.hypot(o.x-pl.x,o.z-pl.z)<38){this.want=o;break;}}},
  snap(){const o=this.want;this.want=null;if(!o)return;try{const src=renderer.domElement,c=document.createElement('canvas');c.width=360;c.height=240;const g=c.getContext('2d');
      g.fillStyle='#f3efe6';g.fillRect(0,0,360,240);const sw=src.width,sh=src.height,ar=344/196;let w=sw,h=sw/ar;if(h>sh){h=sh;w=sh*ar;}g.drawImage(src,(sw-w)/2,(sh-h)/2,w,h,8,8,344,196);
      g.fillStyle='#2b2422';g.font='italic 600 15px Georgia,serif';g.fillText(o.n.replace(/^(Belvedere|Costa|Lungolago|Piazza|Panorama su|Vista su|Balcone) (di )?/,''),12,226);g.font='11px system-ui';g.fillStyle='#8a1f22';g.textAlign='right';g.fillText('VALDOVIA',348,226);
      this.got[o.id]={t:Date.now(),img:c.toDataURL('image/jpeg',0.72)};localStorage.setItem('sim_pc',JSON.stringify(this.got));}catch(e){this.got[o.id]={t:Date.now()};}
    const n=Object.keys(this.got).length;pl.navMsg='📮 Cartolina: '+o.n+' ('+n+'/'+this.list.length+')';pl.navMsgT=4;if(typeof ding==='function')ding(2);this.album();},
  media(){const box=document.getElementById('mediaAlbum');if(!box)return;ALBUM.list().then(L=>{this.urls&&this.urls.forEach(u=>URL.revokeObjectURL(u));this.urls=[];
      if(!L.length){box.innerHTML='<p class="note">Ancora nessuna foto o clip.</p>';return;}box.innerHTML='';
      L.forEach(it=>{const u=URL.createObjectURL(it.blob);this.urls.push(u);const f=document.createElement('figure');f.className='pc got';
        f.innerHTML=(it.type==='clip'?`<span class="clipTag">▶ clip</span><video src="${u}" muted preload="metadata"></video>`:`<img src="${u}" alt="">`)+`<figcaption>${it.name||'Valdovia'} · ${new Date(it.t).toLocaleDateString('it-IT')}</figcaption>`;
        f.onclick=()=>LBX.show({src:u,clip:it.type==='clip',cap:(it.name||'Valdovia'),file:'guido_'+(it.type==='clip'?'clip':'foto')+'_'+it.id+'.'+(it.type==='clip'?(it.ext||'webm'):'jpg'),blob:it.blob,del:()=>ALBUM.del(it.id).then(()=>this.media())});box.appendChild(f);});});},
  album(){this.media();const box=document.getElementById('pcAlbum');if(!box)return;const L=this.build();if(!L){box.innerHTML='<p class="note">Le cartoline compaiono quando il mondo è caricato.</p>';return;}this.load();
    const n=L.filter(o=>this.got[o.id]).length;document.getElementById('pcCount').textContent=n+' / '+L.length;
    box.innerHTML=L.map(o=>{const g=this.got[o.id];return g&&g.img?`<figure class="pc got" data-id="${o.id}"><img src="${g.img}" alt=""><figcaption>${o.n}</figcaption></figure>`:`<figure class="pc"><div class="q">${o.k==='alto'?'⛰':o.k==='acqua'?'🌊':'🏛'}</div><figcaption>${g?o.n:'??? · '+o.hint}</figcaption></figure>`;}).join('');
    box.querySelectorAll('figure.got').forEach(f=>{const o=L.find(q=>q.id===f.dataset.id),g=this.got[o.id];f.onclick=()=>LBX.show({src:g.img,cap:o.n,file:'cartolina_'+o.n.replace(/\W+/g,'_')+'.jpg'});});}};

// ================= BELVEDERE: ti fermi nel punto panoramico e la camera esce dall'auto per guardare il paesaggio (v209) =================
// I punti sono quelli più alti e quelli sull'acqua (gli stessi calcoli delle vecchie cartoline); ognuno ha panchina e cartello a lato strada.
const BELV={L:null,on:false,t:0,still:0,cur:null,said:null,
  list(){if(this.L)return this.L;const B=PCARD.build();if(!B)return null;this.L=B.filter(o=>o.k!=='città').map(o=>{
      // direzione della vista: dove il terreno scende di più (o c'è acqua) entro un paio di chilometri
      const h0=NW.Hg(o.x,o.z);let best=0,ba=0;for(let k=0;k<24;k++){const a=k/24*6.283;let s=0;for(const d of[400,900,1600]){const x=o.x+Math.cos(a)*d,z=o.z+Math.sin(a)*d;s+=(h0-NW.Hg(x,z))/d*300+(waterLv(x,z)?60:0);}if(s>best||k===0){best=s;ba=a;}}
      return Object.assign({},o,{va:ba,h0});});this.L.forEach(o=>this.prop(o));return this.L;},
  // panchina e cartello marrone «Belvedere», sul lato della strada che guarda il panorama
  prop(o){try{const q=NW.roadAt(o.x,o.z,20);let x=o.x,z=o.z;if(q){const R=q.R,i=Math.min(q.i,R.N-2),ex=R.X[i+1]-R.X[i],ez=R.Z[i+1]-R.Z[i],l=Math.hypot(ex,ez)||1;let nx=-ez/l,nz=ex/l;if(nx*Math.cos(o.va)+nz*Math.sin(o.va)<0){nx=-nx;nz=-nz;}x=R.X[i]+ex*q.t+nx*(R.w/2+3);z=R.Z[i]+ez*q.t+nz*(R.w/2+3);}
    const g=new THREE.Group(),y=NW.Hg(x,z),wood=new THREE.MeshStandardMaterial({color:0x7a5534,roughness:0.9}),iron=new THREE.MeshStandardMaterial({color:0x2e2e2e,roughness:0.6});
    const box=(w,h,d,m,px,py,pz)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(px,py,pz);g.add(b);return b;};
    box(1.8,0.06,0.42,wood,0,0.46,0);box(1.8,0.36,0.05,wood,0,0.72,-0.2);for(const sx of[-0.8,0.8]){box(0.06,0.46,0.4,iron,sx,0.23,0);}
    const c=document.createElement('canvas');c.width=256;c.height=96;const t=c.getContext('2d');t.fillStyle='#6b3e22';t.fillRect(0,0,256,96);t.strokeStyle='#f3efe6';t.lineWidth=5;t.strokeRect(6,6,244,84);t.fillStyle='#f3efe6';t.font='bold 34px sans-serif';t.textAlign='center';t.fillText('BELVEDERE',128,60);
    const tx=new THREE.CanvasTexture(c);tx.encoding=THREE.sRGBEncoding;box(0.07,2.2,0.07,iron,1.6,1.1,0.3);const sg=box(1.1,0.42,0.03,new THREE.MeshStandardMaterial({map:tx,roughness:0.7}),1.6,2.0,0.32);
    g.position.set(x,y,z);g.rotation.y=-o.va+Math.PI/2;g.userData.belv=1;scene.add(g);o.px=x;o.pz=z;}catch(e){console.warn('belvedere',e);}},
  tick(dt){if(!started||pl.ended||paused||!NW||HOME.mode)return;const L=this.list();if(!L)return;
    if(this.on){this.t+=dt;if((pl.thrIn||0)>0.15||Math.abs(pl.steerIn||0)>0.35||Math.abs(pl.vx)>0.8)this.exit();return;}
    let n=null;for(const o of L){if(Math.abs(o.x-pl.x)<90&&Math.abs(o.z-pl.z)<90&&Math.hypot(o.x-pl.x,o.z-pl.z)<70){n=o;break;}}this.cur=n;
    if(!n){this.still=0;this.said=null;return;}
    if(this.said!==n.id&&Math.abs(pl.vx)>1.5){this.said=n.id;pl.navMsg='⛰ '+n.n+': fermati qui per goderti il panorama';pl.navMsgT=4;}
    if(Math.abs(pl.vx)<0.3){this.still+=dt;if(this.still>1.6)this.enter(n);}else this.still=0;},
  enter(o){this.on=true;this.t=0;this.o=o;this.ck=view==='cockpit';if(this.ck){view='chase';applyView();}document.body.classList.add('cine');this.p0=camera.position.clone();
    STOP.rest(o.n);if(RADIO&&RADIO.duck)RADIO.duck(true);setTimeout(()=>{if(this.on&&RADIO&&RADIO.duck)RADIO.duck(false);},6000);
    pl.navMsg=o.n+' · accelera o sterza per ripartire';pl.navMsgT=5;try{if(typeof SHOT!=='undefined'){}}catch(e){}},
  exit(){this.on=false;document.body.classList.remove('cine');if(this.ck){view='cockpit';applyView();}this.still=-3;},
  // lenta panoramica: la camera sale alle spalle dell'auto e scorre a destra e a sinistra lungo il panorama
  cam(dt){const o=this.o,t=this.t,cy=(pl.yb??pl.terrH),a=o.va+Math.sin(t*0.09)*0.55,e=Math.min(1,t/3.5),ee=e*e*(3-2*e);
    const bx=pl.x-Math.cos(a)*7,bz=pl.z-Math.sin(a)*7,by=cy+4.2+Math.sin(t*0.05)*0.8;camera.position.set(this.p0.x+(bx-this.p0.x)*ee,this.p0.y+(by-this.p0.y)*ee,this.p0.z+(bz-this.p0.z)*ee);
    const lx=pl.x+Math.cos(a)*600,lz=pl.z+Math.sin(a)*600,ly=Math.min(cy+2,NW.Hg(lx,lz)+40);camera.lookAt(lx,ly,lz);}};
// ================= SOSTE: stanchezza leggera e pausa caffè (v209) =================
// Dopo un'ora di guida la radio propone una sosta; fermarsi a un belvedere, al bar di un paese (vicino alla piazza) o in un'area di servizio la azzera.
const STOP={drive:0,next:3600,still:0,done:null,
  tick(dt){if(!started||pl.ended||paused||HOME.mode||BELV.on)return;const v=Math.abs(pl.vx);if(v>2)this.drive+=dt;
    if(this.drive>this.next){this.next=this.drive+2700;const h=Math.round(this.drive/3600*2)/2;const t='Sei al volante da '+(h<=1?'un\'ora':String(h).replace('.',',')+' ore')+': che ne dici di una sosta? Un belvedere, o un caffè al bar del prossimo paese.';pl.navMsg='☕ '+t;pl.navMsgT=6;if(typeof DJ!=='undefined')DJ.say('',true,t);}
    if(v<0.3){this.still+=dt;if(this.still>4&&this.drive>900&&this.done===null){const b=this.bar();if(b)this.coffee(b);}}else{this.still=0;this.done=null;}},
  bar(){for(const P of window.__PIAZ||[])if(Math.abs(P.x-pl.x)<90&&Math.abs(P.z-pl.z)<90&&Math.hypot(P.x-pl.x,P.z-pl.z)<P.S/2+45)return 'al bar di '+P.n;
    for(const f of FUEL.st)if(f.hw&&Math.abs(f.x-pl.x)+Math.abs(f.z-pl.z)<70)return 'all\'area di servizio'+(f.n?' '+f.n:'');return null;},
  rest(where){this.drive=0;this.next=3600;},
  coffee(where){this.done=where;this.rest();let o=document.getElementById('pauseCard');if(!o){o=document.createElement('div');o.id='pauseCard';o.style.cssText='position:fixed;left:50%;top:38%;transform:translate(-50%,-50%);z-index:60;background:rgba(255,248,236,.94);color:#3d3328;border-radius:16px;padding:18px 26px;font:600 17px Nunito,system-ui,sans-serif;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.3);transition:opacity .8s;pointer-events:none';document.body.appendChild(o);}
    o.innerHTML='☕ Pausa caffè '+where+'<div style="font-weight:400;font-size:14px;margin-top:6px">Due chiacchiere al banco, poi si riparte riposati.</div>';o.style.opacity=1;o.style.display='block';setTimeout(()=>{o.style.opacity=0;setTimeout(()=>o.style.display='none',900);},5500);
    // suono del bar: brusio di voci, tazzine, la macchina del caffè
    try{if(AC){const t0=AC.currentTime,out=ACOUT(),n=AC.createBufferSource(),b=AC.createBuffer(1,AC.sampleRate*6,AC.sampleRate),d=b.getChannelData(0);let q=0;for(let i=0;i<d.length;i++){q=0.985*q+0.015*(Math.random()*2-1);d[i]=q*(0.6+0.4*Math.sin(i/AC.sampleRate*3.1)*Math.sin(i/AC.sampleRate*1.7))*7;}
      n.buffer=b;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=650;f.Q.value=0.7;const g=AC.createGain();g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(0.5,t0+0.8);g.gain.setValueAtTime(0.5,t0+4.8);g.gain.linearRampToValueAtTime(0,t0+6);n.connect(f).connect(g).connect(out);n.start(t0);
      for(const dt2 of[1.2,2.9,4.1]){const o2=AC.createOscillator(),g2=AC.createGain();o2.frequency.value=2600+Math.random()*900;g2.gain.setValueAtTime(0.06,t0+dt2);g2.gain.exponentialRampToValueAtTime(0.0005,t0+dt2+0.35);o2.connect(g2).connect(out);o2.start(t0+dt2);o2.stop(t0+dt2+0.4);}
      const st=AC.createBufferSource(),sb=AC.createBuffer(1,AC.sampleRate*1.4,AC.sampleRate),sd=sb.getChannelData(0);for(let i=0;i<sd.length;i++)sd[i]=(Math.random()*2-1)*Math.min(1,i/2000)*(1-i/sd.length);st.buffer=sb;const sf=AC.createBiquadFilter();sf.type='highpass';sf.frequency.value=3000;const sg=AC.createGain();sg.gain.value=0.12;st.connect(sf).connect(sg).connect(out);st.start(t0+2);}}catch(e){}}};
window.__belv=BELV;window.__stop=STOP;
// ================= DIARIO DI VIAGGIO: a fine corsa una pagina-ricordo con percorso, numeri, belvedere, bandiere e foto (v210) =================
const TRIP={pts:[],t0:0,km0:0,from:'',hmax:-1e9,belv:new Set(),fl0:0,ph:0,img:null,
  begin(){this.pts=[[pl.x,pl.z]];this.t0=simT;this.km0=pl.km||0;this.from=ALBUM.here();this.hmax=-1e9;this.belv=new Set();FLAGS.load();this.fl0=Object.keys(FLAGS.got).length;this.flN=[];this.ph=0;this.img=null;},
  tick(){if(!started||pl.ended||HOME.mode)return;if(!this.pts.length){this.begin();return;}const l=this.pts[this.pts.length-1];if(Math.abs(pl.x-l[0])+Math.abs(pl.z-l[1])>40&&this.pts.length<6000)this.pts.push([pl.x,pl.z]);this.hmax=Math.max(this.hmax,pl.terrH||0);if(BELV.on&&BELV.o)this.belv.add(BELV.o.n);},
  page(){if(!NW||this.pts.length<2)return null;try{const W=960,H=600,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
    g.fillStyle='#f6efe2';g.fillRect(0,0,W,H);g.strokeStyle='#d9c9ad';g.lineWidth=2;g.strokeRect(10,10,W-20,H-20);
    // mappa del percorso
    let a=1e9,b=-1e9,cz=1e9,d=-1e9;this.pts.forEach(([x,z])=>{a=Math.min(a,x);b=Math.max(b,x);cz=Math.min(cz,z);d=Math.max(d,z);});const m=Math.max(400,(b-a)*0.15,(d-cz)*0.15);a-=m;b+=m;cz-=m;d+=m;
    const MW=540,MH=540,sc=Math.min(MW/(b-a),MH/(d-cz)),ox=30+(MW-(b-a)*sc)/2,oz=30+(MH-(d-cz)*sc)/2,base=mapBase();
    g.save();g.beginPath();g.rect(30,30,MW,MH);g.clip();g.fillStyle='#dfe6d2';g.fillRect(30,30,MW,MH);
    if(base){const k=MAP.S/MAP.sz;g.drawImage(base,(a-MAP.x0)*k,(cz-MAP.z0)*k,(b-a)*k,(d-cz)*k,ox,oz,(b-a)*sc,(d-cz)*sc);if(MAP.roadsC)g.drawImage(MAP.roadsC,(a-MAP.x0)*k,(cz-MAP.z0)*k,(b-a)*k,(d-cz)*k,ox,oz,(b-a)*sc,(d-cz)*sc);}
    const tp=(x,z)=>[ox+(x-a)*sc,oz+(z-cz)*sc];g.lineCap='round';g.lineJoin='round';g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=9;g.beginPath();this.pts.forEach((p,i)=>{const[u,v]=tp(p[0],p[1]);i?g.lineTo(u,v):g.moveTo(u,v);});g.stroke();
    g.strokeStyle='#e8794a';g.lineWidth=5;g.stroke();const[sx,sy]=tp(...this.pts[0]),[ex,ey]=tp(...this.pts[this.pts.length-1]);g.fillStyle='#2e6b3a';g.beginPath();g.arc(sx,sy,8,0,7);g.fill();g.fillStyle='#a8322b';g.beginPath();g.arc(ex,ey,8,0,7);g.fill();
    g.font='600 13px sans-serif';g.fillStyle='#3d3328';(NW.cities||[]).forEach(C=>{const[u,v]=tp(C.wx,C.wz);if(u>30&&u<30+MW&&v>30&&v<30+MH&&!C.v){g.fillText(C.n,u+6,v-6);}});g.restore();g.strokeStyle='#bfae90';g.strokeRect(30,30,MW,MH);
    // testo
    const X=600;let y=70;const line=(t,f,col)=>{g.font=f;g.fillStyle=col||'#3d3328';g.fillText(t,X,y);};
    line('Diario di viaggio','italic 700 30px Georgia,serif','#6b3e22');y+=28;line(new Date().toLocaleDateString('it-IT',{day:'numeric',month:'long',year:'numeric'})+' · Repubblica di Valdovia','15px sans-serif','#7a6a55');y+=42;
    const to=ALBUM.here(),km=Math.max(0,(pl.km||0)-this.km0),min=Math.round((simT-this.t0)/60);
    const R=[['Da',this.from],['A',to],['Mezzo',pl.P?pl.P.label:''],['Strada',km.toFixed(1).replace('.',',')+' km'],['In viaggio',(min>=60?Math.floor(min/60)+' h '+String(min%60).padStart(2,'0')+' min':min+' min')],['Quota più alta',Math.round(this.hmax)+' m']];
    if(ITIN.cur)R.unshift(['Strada d\'autore',ITIN.cur.n]);
    R.forEach(([k,v])=>{g.font='13px sans-serif';g.fillStyle='#8a7a65';g.fillText(k.toUpperCase(),X,y);g.font='600 19px sans-serif';g.fillStyle='#3d3328';g.fillText(String(v).slice(0,26),X+130,y);y+=34;});
    y+=8;FLAGS.load();const nf=Object.keys(FLAGS.got).length-this.fl0;line('⛰ Belvedere: '+(this.belv.size?[...this.belv].slice(0,2).join(', '):'nessuno, la prossima volta!'),'15px sans-serif');y+=26;
    line('🚩 Bandiere nuove: '+nf+'   ·   📷 Foto: '+this.ph,'15px sans-serif');y+=40;g.font='italic 15px Georgia,serif';g.fillStyle='#7a6a55';g.fillText('Guido · Driving in Valdovia',X,H-44);
    return c;}catch(e){console.warn('diario',e);return null;}},
  show(){const box=document.querySelector('#sum .box');if(!box)return;box.style.maxWidth='min(760px,94vw)';box.style.width='94%';let w=document.getElementById('tripW');if(w)w.remove();const c=this.page();if(!c)return;this.img=c;
    w=document.createElement('div');w.id='tripW';w.style.cssText='margin:6px 0 10px';const im=new Image();im.src=c.toDataURL('image/jpeg',0.88);im.style.cssText='width:100%;border-radius:8px;display:block';w.appendChild(im);
    const bt=document.createElement('button');bt.textContent='Salva il diario nell\'album';bt.onclick=()=>{c.toBlob(b=>{if(b)ALBUM.add({type:'photo',blob:b,name:'Diario: '+this.from+' → '+ALBUM.here()}).then(()=>{bt.textContent='Salvato nell\'album ✓';bt.disabled=true;});},'image/jpeg',0.9);};w.appendChild(bt);
    box.insertBefore(w,document.getElementById('sumTab'));}};
window.__trip=TRIP;
// ================= VITA LONTANA: aerei di linea che passano alti con la scia, traghetto sul lago a Castellago (v211) =================
const FARLIFE={pl:null,t:40,fy:null,
  plane(){const g=new THREE.Group(),w=new THREE.MeshBasicMaterial({color:0xe9ecef,fog:false}),d=new THREE.MeshBasicMaterial({color:0x9aa3ad,fog:false});
    const b=new THREE.Mesh(new THREE.CylinderGeometry(1.9,1.6,38,8).rotateZ(Math.PI/2),w);g.add(b);const wi=new THREE.Mesh(new THREE.BoxGeometry(9,0.5,34),d);wi.position.x=1;g.add(wi);const ta=new THREE.Mesh(new THREE.BoxGeometry(5,0.4,12),d);ta.position.x=-17;g.add(ta);const fin=new THREE.Mesh(new THREE.BoxGeometry(5,7,0.4),d);fin.position.set(-17,3.5,0);g.add(fin);
    const tm=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.7,depthWrite:false,fog:false});const tr=new THREE.Mesh(new THREE.BoxGeometry(900,5,5),tm);tr.position.x=-470;g.add(tr);g.userData.tm=tm;
    const lr=new THREE.Mesh(new THREE.SphereGeometry(1.6,6,4),new THREE.MeshBasicMaterial({color:0xff3030,fog:false})),lg=lr.clone();lg.material=new THREE.MeshBasicMaterial({color:0x30ff60,fog:false});lr.position.set(1,0,-17);lg.position.set(1,0,17);g.add(lr,lg);g.userData.lights=[lr,lg];
    g.traverse(o=>{o.frustumCulled=false;o.userData.noManif=1;});return g;},
  ferry(){if(this.fy!==null)return this.fy;this.fy=false;if(!NW||!NW.lakes)return false;const C=NW.cities.find(c=>c.n==='Castellago');if(!C)return false;
    const wet=(x,z)=>{const k=NW.lakeAt(x,z);return k&&NW.Hg(x,z)<NW.lakes[k-1].lv-1;};let best=null;
    for(let k=0;k<32;k++){const a=k/32*6.283,ca=Math.cos(a),sa=Math.sin(a);let d0=null;for(let d=0;d<1500;d+=20){if(wet(C.wx+ca*d,C.wz+sa*d)){d0=d;break;}}if(d0==null)continue;let d1=null;for(let d=d0+40;d<d0+5000;d+=20){if(!wet(C.wx+ca*d,C.wz+sa*d)){d1=d;break;}}if(d1==null)continue;const L=d1-d0;if(L>500&&L<3500&&(!best||d0<best.d0))best={a,d0,d1};}
    if(!best)return false;const ca=Math.cos(best.a),sa=Math.sin(best.a),lv=NW.lakes[NW.lakeAt(C.wx+ca*(best.d0+60),C.wz+sa*(best.d0+60))-1].lv;
    const A=[C.wx+ca*(best.d0+30),C.wz+sa*(best.d0+30)],B=[C.wx+ca*(best.d1-30),C.wz+sa*(best.d1-30)];
    const g=new THREE.Group(),M=(c)=>new THREE.MeshStandardMaterial({color:c,roughness:0.7});const box=(w,h,d,m,x,y,z)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,z);g.add(b);};
    box(30,2.4,9,M(0x1f4f7a),0,0.4,0);box(30.4,0.5,9.4,M(0xf3efe6),0,1.8,0);box(12,3,7,M(0xf3efe6),2,3.5,0);box(11.5,0.6,6.5,M(0x2a3440),2,5.2,0);box(1.6,3,1.6,M(0xc8402e),6,6.4,0);
    const win=new THREE.MeshBasicMaterial({color:0xffe6b0});box(10,0.8,7.1,win,2,4.1,0);g.userData.win=win;
    g.position.set(A[0],lv+0.2,A[1]);g.rotation.y=-Math.atan2(B[1]-A[1],B[0]-A[0]);scene.add(g);this.fy={g,A,B,lv,s:0,dir:1,wait:15};return this.fy;},
  tick(dt){if(!started||!NW)return;const c=camera.position;
    // traghetto: va e viene, 20 s di sosta a ogni approdo
    const F=this.ferry();if(F){const L=Math.hypot(F.B[0]-F.A[0],F.B[1]-F.A[1]);if(F.wait>0)F.wait-=dt;else{F.s+=dt*6*F.dir;if(F.s>=L||F.s<=0){F.s=Math.max(0,Math.min(L,F.s));F.dir=-F.dir;F.wait=20;}}
      const u=F.s/L,x=F.A[0]+(F.B[0]-F.A[0])*u,z=F.A[1]+(F.B[1]-F.A[1])*u;F.g.position.set(x,F.lv+0.2+Math.sin(simT*0.8)*0.12,z);F.g.rotation.y=-Math.atan2((F.B[1]-F.A[1])*F.dir,(F.B[0]-F.A[0])*F.dir);
      F.g.visible=Math.abs(x-c.x)+Math.abs(z-c.z)<6000;F.g.userData.win.color.setHex(NIGHT?0xffd890:0x8fa6b8);}
    // aereo: ogni pochi minuti uno passa alto, a qualche chilometro, con la scia; di notte le luci di via lampeggiano
    if(!this.pl){this.pl=this.plane();this.pl.visible=false;scene.add(this.pl);}const P=this.pl;
    if(P.visible){P.userData.s+=dt*230;const s=P.userData.s,o=P.userData.o;P.position.set(o.x+o.dx*s,o.y,o.z+o.dz*s);if(s>12000)P.visible=false;const bl=NIGHT&&((simT*1.3)%1)<0.15;P.userData.lights.forEach(l=>l.visible=NIGHT?bl:false);P.userData.tm.opacity=WX==='rain'||WX==='fog'?0:NIGHT?0.12:0.65;}
    else{this.t-=dt;if(this.t<=0&&WX!=='fog'){this.t=150+Math.random()*240;const a=Math.random()*6.283,dx=Math.cos(a),dz=Math.sin(a),side=(Math.random()<0.5?-1:1)*(1200+Math.random()*2500),px=-dz,pz=dx;
        P.userData.o={x:c.x+px*side-dx*6000,z:c.z+pz*side-dz*6000,y:(pl.terrH||0)+1700+Math.random()*900,dx,dz};P.userData.s=0;P.rotation.y=-a;P.visible=true;}}}};
window.__far=FARLIFE;
// ================= MONUMENTI SIMBOLO (v221): ogni città importante ha il suo segno riconoscibile, visibile da lontano =================
// faro a Porto Calvino, ruota panoramica a Lido Serena, castello a Castellago, vasche termali fumanti a San Rocco Terme, torre civica a Montecastro.
// Il posto si cerca all'avvio: niente case, strade, acqua, parcheggi né piazze sotto; faro e ruota vicino al mare. Sono anche ostacoli veri.
const SIMB={L:[],built:false,
  S:[{c:'Porto Calvino',k:'faro',r:6,shore:1},{c:'Lido Serena',k:'ruota',r:15,shore:1},{c:'Castellago',k:'castello',r:20,shore:0,hill:1},{c:'San Rocco Terme',k:'terme',r:15},{c:'Montecastro',k:'torre',r:5},{c:'Valdorna',k:'gratt',r:17}],
  grid:null,
  bInit(){if(this.grid)return;this.grid=new Map();(NW.J.blds||[]).forEach(B=>{const r=B[3];if(!r||r.length<6)return;let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let q=0;q<r.length;q+=2){a=Math.min(a,r[q]);b=Math.max(b,r[q]);c=Math.min(c,r[q+1]);d=Math.max(d,r[q+1]);}
    for(let i=Math.floor(a/40);i<=Math.floor(b/40);i++)for(let j=Math.floor(c/40);j<=Math.floor(d/40);j++){const k=i+','+j;let l=this.grid.get(k);if(!l)this.grid.set(k,l=[]);l.push([a,b,c,d]);}});},
  nearB(x,z,m){for(let i=Math.floor((x-m)/40);i<=Math.floor((x+m)/40);i++)for(let j=Math.floor((z-m)/40);j<=Math.floor((z+m)/40);j++){const l=this.grid.get(i+','+j);if(l)for(const[a,b,c,d]of l)if(x>a-m&&x<b+m&&z>c-m&&z<d+m)return true;}return false;},
  wet(x,z){return !!waterLv(x,z)&&NW.Hg(x,z)<(waterLv(x,z).lv||0)+0.3;},
  ok(x,z,r,shore){const yh0=NW.yh;NW.yh=NaN;const rd=NW.near(x,z,r+3).some(q=>q.R.c<10&&!q.R.t);NW.yh=yh0;if(rd)return false;if(NW.railNear&&NW.railNear(x,z,r+12))return false;if(this.nearB(x,z,r+3))return false;
    let lo=1e9,hi=-1e9;for(let a=0;a<6.28;a+=0.785)for(const f of[0.4,1]){const px=x+Math.cos(a)*r*f,pz=z+Math.sin(a)*r*f;if(this.wet(px,pz))return false;const h=NW.Hg(px,pz);lo=Math.min(lo,h);hi=Math.max(hi,h);}
    if(hi-lo>Math.max(1.5,r*0.22))return false;for(const P of window.__PIAZ||[])if(Math.hypot(P.x-x,P.z-z)<P.S/2+r+6)return false;
    for(const[k,ring]of NW.J.areas||[]){if(k!==3)continue;if(Math.hypot(ring[0]-x,ring[1]-z)<r+60){let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let q=0;q<ring.length;q+=2){a=Math.min(a,ring[q]);b=Math.max(b,ring[q]);c=Math.min(c,ring[q+1]);d=Math.max(d,ring[q+1]);}if(x>a-r&&x<b+r&&z>c-r&&z<d+r)return false;}}
    if(shore){let w=false;for(let a=0;a<6.28;a+=0.4){if(this.wet(x+Math.cos(a)*(r+22),z+Math.sin(a)*(r+22))){w=true;break;}}if(!w)return false;}return{lo,hi};},
  find(s){const C=NW.cities.find(c=>c.n===s.c);if(!C)return null;let best=null;
    for(let d=30;d<900&&!best;d+=10)for(let a=0;a<6.283;a+=Math.max(0.05,8/d)){const x=C.wx+Math.cos(a)*d,z=C.wz+Math.sin(a)*d,o=this.ok(x,z,s.r,s.shore);if(o){const h=NW.Hg(x,z);if(!best||(s.hill&&h>best.h)){best={x,z,h,lo:o.lo};if(!s.hill)break;}}}
    if(best&&s.shore){let a0=0,bd=1e9;for(let a=0;a<6.28;a+=0.2){for(let r=5;r<60;r+=5)if(this.wet(best.x+Math.cos(a)*r,best.z+Math.sin(a)*r)){if(r<bd){bd=r;a0=a;}break;}}best.sea=a0;}return best;},
  build(){if(this.built||!NW||!NWT)return;this.built=true;try{this.bInit();for(const s of this.S){const p=this.find(s);if(!p)continue;const g=this[s.k](p);if(!g)continue;g.position.set(p.x,p.lo-0.3,p.z);scene.add(g);this.L.push({s,p,g});
      if(NWT.addDyn){const r=s.k==='ruota'?3:s.r*0.9,segs=[];for(let k=0;k<8;k++){const a=k/8*6.283,b=(k+1)/8*6.283;segs.push([p.x+Math.cos(a)*r,p.z+Math.sin(a)*r,p.x+Math.cos(b)*r,p.z+Math.sin(b)*r]);}NWT.addDyn(segs);}}}catch(e){console.warn('monumenti',e);}window.__monu=this.L.map(m=>[m.s.k,m.p.x|0,m.p.z|0]);},
  M(c,o){return new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:0.8},o||{}));},
  box(g,w,h,d,m,x,y,z,ry){const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y+h/2,z);if(ry)b.rotation.y=ry;b.castShadow=true;b.receiveShadow=true;g.add(b);return b;},
  cyl(g,r1,r2,h,m,x,y,z,n){const b=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,n||16),m);b.position.set(x,y+h/2,z);b.castShadow=true;g.add(b);return b;},
  faro(p){const g=new THREE.Group(),W=this.M(0xf2efe8),R=this.M(0xb8312f),St=this.M(0x8a857c);this.cyl(g,4.5,5,2.4,St,0,0,0,12);for(let k=0;k<6;k++)this.cyl(g,2.4-k*0.12,2.5-k*0.12,3.2,k%2?R:W,0,2.4+k*3.2,0,16);
    const top=2.4+6*3.2;this.cyl(g,2.6,2.6,0.4,St,0,top,0,16);const lm=new THREE.MeshStandardMaterial({color:0xfff4d0,emissive:0xffe2a0,emissiveIntensity:0.2,roughness:0.3});this.cyl(g,1.5,1.5,2.2,lm,0,top+0.4,0,12);this.cyl(g,0.2,1.8,1.6,R,0,top+2.6,0,12);
    const bm=new THREE.MeshBasicMaterial({color:0xfff0c0,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false});const beam=new THREE.Mesh(new THREE.ConeGeometry(9,220,16,1,true).rotateZ(Math.PI/2).translate(110,0,0),bm);
    const piv=new THREE.Group();piv.position.y=top+1.5;piv.add(beam);g.add(piv);g.userData.tick=(dt,night)=>{piv.rotation.y+=dt*0.55;bm.opacity=night?0.13:0;lm.emissiveIntensity=night?3:0.2;};return g;},
  ruota(p){const g=new THREE.Group(),Fr=this.M(0xf2efe8,{metalness:0.4,roughness:0.5}),Cab=[0xd8463a,0x2e6fb8,0xe8b23a,0x3a9a62];const R=14,hub=R+3;
    for(const sd of[-1.2,1.2]){[-1,1].forEach(a=>{const leg=new THREE.Mesh(new THREE.CylinderGeometry(0.25,0.35,Math.hypot(hub,7),8),Fr);leg.position.set(a*3.5,hub/2,sd);leg.rotation.z=-a*Math.atan2(7,hub)*0.5;g.add(leg);});}
    const W=new THREE.Group();W.position.y=hub;g.add(W);for(const sd of[-1.2,1.2]){const rim=new THREE.Mesh(new THREE.TorusGeometry(R,0.22,6,48),Fr);rim.position.z=sd;W.add(rim);}
    const N=16,cabs=[],lg=[];for(let k=0;k<N;k++){const a=k/N*6.283;const sp=new THREE.Mesh(new THREE.BoxGeometry(0.15,R,0.15),Fr);sp.position.set(Math.cos(a)*R/2,Math.sin(a)*R/2,0);sp.rotation.z=a-Math.PI/2;W.add(sp);
      const c=new THREE.Mesh(new THREE.BoxGeometry(1.6,1.8,1.8),this.M(Cab[k%4]));c.position.set(Math.cos(a)*R,Math.sin(a)*R-1.1,0);W.add(c);cabs.push(c);lg.push(Math.cos(a)*R,Math.sin(a)*R,1.3,Math.cos(a)*R,Math.sin(a)*R,-1.3);}
    const lp=new THREE.BufferGeometry();lp.setAttribute('position',new THREE.Float32BufferAttribute(lg,3));const lm=new THREE.PointsMaterial({color:0xffd27a,size:1.4,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false});W.add(new THREE.Points(lp,lm));
    this.box(g,10,0.6,6,this.M(0x9a8f80),0,0,0);g.rotation.y=-(p.sea||0)+Math.PI/2;
    g.userData.tick=(dt,night)=>{W.rotation.z+=dt*0.045;cabs.forEach(c=>c.rotation.z=-W.rotation.z);lm.opacity=night?0.95:0;lm.color.setHSL((performance.now()/9000)%1,0.7,0.65);};return g;},
  castello(p){const g=new THREE.Group(),S=this.M(0xb9ad98),D=this.M(0x8f8576),Rf=this.M(0x8a3a2a);const w=30,H=9;
    for(const[x,z,ry]of[[0,-w/2,0],[0,w/2,0],[-w/2,0,Math.PI/2],[w/2,0,Math.PI/2]]){this.box(g,w,H,2.2,S,x,0,z,ry);for(let k=-6;k<=6;k+=2){const ox=Math.cos(ry)*k*2.1,oz=-Math.sin(ry)*k*2.1;this.box(g,1.2,1.2,2.4,S,x+ox,H,z+oz,ry);}}
    for(const[x,z]of[[-1,-1],[1,-1],[-1,1],[1,1]]){this.cyl(g,3,3.4,H+6,D,x*w/2,0,z*w/2,12);this.cyl(g,0.2,3.8,4,Rf,x*w/2,H+6,z*w/2,12);}
    this.box(g,11,24,11,S,0,0,0);for(let k=-2;k<=2;k++)for(const sd of[-1,1]){this.box(g,1.4,1.6,1.4,S,k*2.2,24,sd*4.9);this.box(g,1.4,1.6,1.4,S,sd*4.9,24,k*2.2);}
    const win=new THREE.MeshStandardMaterial({color:0x2a2620,emissive:0xffc070,emissiveIntensity:0});for(let k=0;k<4;k++){const b=new THREE.Mesh(new THREE.PlaneGeometry(1.2,2),win);const a=k*Math.PI/2;b.position.set(Math.sin(a)*5.55,15,Math.cos(a)*5.55);b.rotation.y=a;g.add(b);}
    this.box(g,4.5,5.5,2.6,this.M(0x3a2c22),0,0,-w/2-0.3);g.userData.tick=(dt,night)=>{win.emissiveIntensity=night?1.6:0;};return g;},
  terme(p){const g=new THREE.Group(),St=this.M(0xe7dfd0),Wt=new THREE.MeshStandardMaterial({color:0x52c4c8,roughness:0.15,metalness:0.1,emissive:0x1a7f86,emissiveIntensity:0.15});
    for(const[x,z,w,d]of[[-6,0,10,14],[7,-3,8,8]]){this.box(g,w+1.6,0.9,d+1.6,St,x,0,z);const wa=new THREE.Mesh(new THREE.PlaneGeometry(w,d).rotateX(-Math.PI/2),Wt);wa.position.set(x,0.92,z);g.add(wa);}
    for(let k=0;k<6;k++)this.cyl(g,0.35,0.4,4.2,St,-12+k*4.8,0,9,10);this.box(g,26,0.6,3,St,0,4.2,9);
    const N=120,P=new Float32Array(N*3),ph=new Float32Array(N);for(let i=0;i<N;i++){P[i*3]=(Math.random()-0.5)*18;P[i*3+1]=1+Math.random()*6;P[i*3+2]=(Math.random()-0.5)*12;ph[i]=Math.random()*9;}
    const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(P,3));const sm=new THREE.PointsMaterial({color:0xffffff,size:3.2,transparent:true,opacity:0.22,depthWrite:false,map:(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,.9)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);})()});
    g.add(new THREE.Points(sg,sm));g.userData.tick=(dt,night)=>{for(let i=0;i<N;i++){P[i*3+1]+=dt*(0.5+(ph[i]%1)*0.6);P[i*3]+=Math.sin(ph[i]+P[i*3+1])*dt*0.2;if(P[i*3+1]>8){P[i*3+1]=1;}}sg.attributes.position.needsUpdate=true;sm.opacity=0.16+0.12*(RK>0.3||night?1:0);Wt.emissiveIntensity=night?0.8:0.15;};return g;},
  torre(p){const g=new THREE.Group(),B=this.M(0x9a5a38),S=this.M(0xcbbd9f);this.box(g,6,30,6,B,0,0,0);this.box(g,6.6,0.6,6.6,S,0,30,0);for(let k=-1;k<=1;k++)for(const sd of[-1,1]){this.box(g,1.2,1.6,0.8,B,k*2.2,30.6,sd*2.9);this.box(g,0.8,1.6,1.2,B,sd*2.9,30.6,k*2.2);}
    const cf=new THREE.MeshStandardMaterial({color:0xf3efe6,emissive:0xfff0c8,emissiveIntensity:0});for(let k=0;k<4;k++){const c=new THREE.Mesh(new THREE.CircleGeometry(1.4,24),cf);const a=k*Math.PI/2;c.position.set(Math.sin(a)*3.02,24,Math.cos(a)*3.02);c.rotation.y=a;g.add(c);const h=new THREE.Mesh(new THREE.BoxGeometry(0.12,1.1,0.05),this.M(0x222222));h.position.set(Math.sin(a)*3.06,24.4,Math.cos(a)*3.06);h.rotation.y=a;g.add(h);}
    this.box(g,2,3.4,0.4,this.M(0x3a2c22),0,0,3.05);g.userData.tick=(dt,night)=>{cf.emissiveIntensity=night?1.2:0;};return g;},
  gratt(p){const g=new THREE.Group(),H=118;const tex=canvasTex(256,(x,n)=>{x.fillStyle='#2a3a4c';x.fillRect(0,0,n,n);for(let r=0;r<32;r++)for(let c=0;c<16;c++){const v=40+Math.random()*30|0;x.fillStyle=`rgb(${v},${v+18},${v+38})`;x.fillRect(c*16+1,r*8+1,14,6);}});
    const lit=canvasTex(256,(x,n)=>{x.fillStyle='#000';x.fillRect(0,0,n,n);for(let r=0;r<32;r++)for(let c=0;c<16;c++){if(Math.random()<0.45){const w=200+Math.random()*55|0;x.fillStyle=`rgb(${w},${w-25|0},${w-80|0})`;x.fillRect(c*16+1,r*8+1,14,6);}}});
    tex.repeat.set(2,6);lit.repeat.set(2,6);const gm=new THREE.MeshStandardMaterial({map:tex,metalness:0.65,roughness:0.18,envMapIntensity:1.4,emissiveMap:lit,emissive:0xffffff,emissiveIntensity:0});
    const fr=this.M(0xd9dde2,{metalness:0.6,roughness:0.35});
    // torre a gradoni: base larga, fusto, coronamento con antenna e luce rossa
    const parts=[[28,40,28],[24,44,24],[19,30,19]];let y=0;for(const[w,h,d]of parts){const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),gm);b.position.y=y+h/2;b.castShadow=true;g.add(b);this.box(g,w+0.6,0.8,d+0.6,fr,0,y+h-0.4,0);y+=h;}
    this.box(g,14,6,14,fr,0,y,0);const an=this.cyl(g,0.35,0.6,22,fr,0,y+6,0,8);
    const red=new THREE.MeshBasicMaterial({color:0xff2a1a});const rl=new THREE.Mesh(new THREE.SphereGeometry(0.7,8,6),red);rl.position.y=y+28.5;g.add(rl);
    this.box(g,34,1.2,34,this.M(0x9a948a),0,0,0);g.userData.tick=(dt,night)=>{gm.emissiveIntensity=night?1.1:0;rl.visible=night?(performance.now()%1600)<800:false;};return g;},
  tick(dt){if(!this.built){if(started&&NW&&NWT&&!NWT.loading)this.build();return;}const night=NIGHT||DAYLV<0.35,c=camera.position;for(const m of this.L){const d=Math.abs(m.p.x-c.x)+Math.abs(m.p.z-c.z),v=d<5000;if(m.g.visible!==v)m.g.visible=v;if(v&&m.g.userData.tick)m.g.userData.tick(dt,night);}}};
window.__simb=SIMB;
// ================= PANNELLI DISTANZIOMETRICI (v222): prima di ogni uscita autostradale, a 300, 200 e 100 m, i tre cartelli verdi con 3, 2 e 1 barra bianca obliqua =================
const DISTZ={done:false,
  tex(n){return canvasTex(128,(g)=>{g.canvas.height=256;g.fillStyle='#1f6e3d';g.fillRect(0,0,128,256);g.strokeStyle='#fff';g.lineWidth=6;g.strokeRect(5,5,118,246);g.fillStyle='#fff';
    const y0=128-(n-1)*36;for(let k=0;k<n;k++){g.save();g.translate(64,y0+k*72);g.rotate(-0.5);g.fillRect(-52,-12,104,24);g.restore();}});},
  tick(){if(this.done||!started||!NW)return;this.done=true;try{const T=[1,2,3].map(n=>this.tex(n)),pole=new THREE.MeshStandardMaterial({color:0x8a8e92,metalness:0.5,roughness:0.5}),G=new THREE.Group();let n=0;
    for(const R of NW.roads){const A=R.acc;if(!A||!A.exit)continue;const M=A.M;
      for(const[d,k]of[[300,3],[200,2],[100,1]]){let s=0,i=A.mi;while(i>0&&s<d){s+=Math.hypot(M.X[i]-M.X[i-1],M.Z[i]-M.Z[i-1]);i--;}if(s<d-15)continue;
        const tx=M.X[i+1]-M.X[i],tz=M.Z[i+1]-M.Z[i],l=Math.hypot(tx,tz)||1,nx=-tz/l*A.sd,nz=tx/l*A.sd,o=M.w/2+2.4,x=M.X[i]+nx*o,z=M.Z[i]+nz*o,h=M.Hh[i];
        const g=new THREE.Group();g.position.set(x,h,z);g.rotation.y=Math.atan2(-tx/l,-tz/l);
        const pn=new THREE.Mesh(new THREE.PlaneGeometry(0.9,1.8),new THREE.MeshStandardMaterial({map:T[k-1],roughness:0.5,emissiveMap:T[k-1],emissive:0xffffff,emissiveIntensity:0.08}));pn.position.y=1.9;g.add(pn);
        const bk=new THREE.Mesh(new THREE.BoxGeometry(0.92,1.82,0.05),pole);bk.position.set(0,1.9,-0.04);g.add(bk);const p=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,2.8,6),pole);p.position.set(0,1.4,-0.08);g.add(p);G.add(g);n++;
        if(NWT&&NWT.addDyn)NWT.addDyn([[x-0.3,z,x+0.3,z]]);}}
    scene.add(G);window.__distz=n;}catch(e){console.warn('distanziometrici',e);}}};
// ================= FIORI DI CAMPO (v221): prati fioriti attorno all'auto, a macchie, secondo la stagione =================
// primavera papaveri rossi con margherite e qualche fiordaliso; estate gialli e viola più radi; autunno pochi colchici; inverno niente.
// Celle di 12 m calcolate una volta (posizioni fisse, così non "ballano"), al massimo 3 per fotogramma; niente fiori su strade, case, acqua.
const FIORI={on:false,C:new Map(),pts:null,N:3000,last:'',t:0,
  PAL:{primavera:{d:0.62,c:[[0.82,0.1,0.08,0.55],[0.96,0.95,0.9,0.22],[0.95,0.8,0.15,0.12],[0.35,0.45,0.9,0.11]]},estate:{d:0.35,c:[[0.98,0.82,0.12,0.45],[0.62,0.4,0.78,0.3],[0.96,0.95,0.9,0.25]]},autunno:{d:0.12,c:[[0.72,0.5,0.82,1]]},inverno:{d:0,c:[]}},
  h(a,b){let n=Math.sin(a*127.1+b*311.7)*43758.5453;return n-Math.floor(n);},
  init(){if(this.pts)return;const g=new THREE.BufferGeometry();this.P=new Float32Array(this.N*3);this.K=new Float32Array(this.N*3);g.setAttribute('position',new THREE.BufferAttribute(this.P,3));g.setAttribute('color',new THREE.BufferAttribute(this.K,3));g.setDrawRange(0,0);
    const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');x.fillStyle='#fff';x.beginPath();x.arc(16,16,13,0,7);x.fill();
    const m=new THREE.PointsMaterial({size:0.5,vertexColors:true,map:new THREE.CanvasTexture(c),alphaTest:0.5,transparent:false});this.pts=new THREE.Points(g,m);this.pts.frustumCulled=false;scene.add(this.pts);},
  cell(i,j,sea){const P=this.PAL[sea],out=[];if(!P||!P.d)return out;const patch=this.h(Math.floor(i/3)+0.37,Math.floor(j/3)+0.71);if(patch>P.d)return out;
    const yh0=NW.yh;NW.yh=NaN;try{for(let k=0;k<26;k++){const x=(i+this.h(i*7+k,j))*12,z=(j+this.h(i,j*7+k))*12;if(NW.cityAt&&NW.cityAt(x,z))continue;if(NW.railNear&&NW.railNear(x,z,6.5))continue;if(NW.near(x,z,3).some(q=>q.R.c<10&&!q.R.t))continue;if(SIMB.nearB(x,z,5))continue;const y=NW.Hg(x,z);if(y>1300)continue;const w=waterLv(x,z);if(w&&y<(w.lv||0)+0.5)continue;
      let r=this.h(x,z),col=P.c[0];for(const cc of P.c){if(r<cc[3]){col=cc;break;}r-=cc[3];}const v=0.85+this.h(z,x)*0.3;out.push(x,y+0.28+this.h(x+1,z)*0.25,z,col[0]*v,col[1]*v,col[2]*v);}}finally{NW.yh=yh0;}return out;},
  tick(dt){if(!started||!NW||!NWT||QG.lo)return;if(!SIMB.grid)SIMB.bInit();this.init();const sea=window.__SEASON||'estate',p=camera.position;
    if(sea!==this.last){this.C.clear();this.last=sea;}const ci=Math.floor(p.x/12),cj=Math.floor(p.z/12),R=6;let made=0,dirty=sea!==this.lastB;this.lastB=sea;
    for(let d=0;d<=R&&made<3;d++)for(let i=ci-d;i<=ci+d&&made<3;i++)for(let j=cj-d;j<=cj+d&&made<3;j++){if(Math.max(Math.abs(i-ci),Math.abs(j-cj))!==d)continue;const k=i+','+j;if(!this.C.has(k)){this.C.set(k,this.cell(i,j,sea));made++;dirty=true;}}
    const key=ci+','+cj;if(key!==this.lk){this.lk=key;dirty=true;}if(!dirty)return;let n=0;
    for(let i=ci-R;i<=ci+R;i++)for(let j=cj-R;j<=cj+R;j++){const L=this.C.get(i+','+j);if(!L)continue;for(let q=0;q<L.length&&n<this.N;q+=6){this.P[n*3]=L[q];this.P[n*3+1]=L[q+1];this.P[n*3+2]=L[q+2];this.K[n*3]=L[q+3];this.K[n*3+1]=L[q+4];this.K[n*3+2]=L[q+5];n++;}}
    const g=this.pts.geometry;g.setDrawRange(0,n);g.attributes.position.needsUpdate=true;g.attributes.color.needsUpdate=true;
    if(this.C.size>900){for(const k of this.C.keys()){const[a,b]=k.split(',').map(Number);if(Math.abs(a-ci)>R+4||Math.abs(b-cj)>R+4)this.C.delete(k);}}}};
window.__fiori=FIORI;
// ================= ALBUM: foto scattate al volo, clip e cartoline, salvate nel browser (IndexedDB) =================
const ALBUM={db:null,
  open(){return this.db||(this.db=new Promise((res,rej)=>{const r=indexedDB.open('guido_album',1);r.onupgradeneeded=()=>r.result.createObjectStore('items',{keyPath:'id',autoIncrement:true});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);}));},
  async add(it){const db=await this.open();it.t=Date.now();return new Promise((res,rej)=>{const tx=db.transaction('items','readwrite');tx.objectStore('items').add(it);tx.oncomplete=()=>{res();if(MTAB&&MTAB.cur==='cart')PCARD.album();};tx.onerror=()=>rej(tx.error);});},
  async list(){const db=await this.open();return new Promise(res=>{const r=db.transaction('items').objectStore('items').getAll();r.onsuccess=()=>res(r.result.sort((a,b)=>b.t-a.t));r.onerror=()=>res([]);});},
  async del(id){const db=await this.open();return new Promise(res=>{const tx=db.transaction('items','readwrite');tx.objectStore('items').delete(id);tx.oncomplete=res;});},
  here(){if(!NW)return'Valdovia';const c=NW.cityAt&&NW.cityAt(pl.x,pl.z);if(c)return c.n;let b=null,bd=1e18;for(const p of NW.places||[]){const d=(p.x-pl.x)**2+(p.z-pl.z)**2;if(d<bd){bd=d;b=p;}}return b&&bd<4e6?'vicino a '+b.n:'Valdovia';}};
// foto al volo: alla pressione del tasto si scatta subito (dopo il prossimo fotogramma), flash e via nell'album
const SHOT={want:false,
  take(){if(!started||pl.ended)return;this.want=true;},
  snap(){this.want=false;TRIP.ph++;const fl=document.getElementById('photoFlash');if(fl){fl.style.transition='none';fl.style.opacity=0.9;requestAnimationFrame(()=>{fl.style.transition='opacity .45s';fl.style.opacity=0;});}
    try{if(AC){const t=AC.currentTime,n=AC.createBufferSource(),b=AC.createBuffer(1,AC.sampleRate*0.08,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3);n.buffer=b;const g=AC.createGain();g.gain.value=0.25;n.connect(g).connect(ACOUT());n.start(t);}}catch(e){}
    const name=ALBUM.here();renderer.domElement.toBlob(b=>{if(!b)return;ALBUM.add({type:'photo',blob:b,name}).then(()=>{pl.navMsg='📷 Foto salvata nell\'Album';pl.navMsgT=2;}).catch(()=>download(b,'guido_foto_'+stamp()+'.jpg'));},'image/jpeg',0.92);}};

// ingrandimento di foto, clip e cartoline con salvataggio sul dispositivo
const LBX={cur:null,show(o){this.cur=o;const b=document.getElementById('lbx'),m=b.querySelector('.media');m.innerHTML=o.clip?`<video src="${o.src}" controls autoplay playsinline></video>`:`<img src="${o.src}" alt="">`;b.querySelector('.cap').textContent=o.cap||'';document.getElementById('lbxDel').style.display=o.del?'':'none';b.classList.add('on');},
  hide(){const b=document.getElementById('lbx');b.classList.remove('on');b.querySelector('.media').innerHTML='';this.cur=null;}};
document.getElementById('lbxClose').onclick=()=>LBX.hide();document.getElementById('lbx').addEventListener('click',e=>{if(e.target.id==='lbx')LBX.hide();});
document.getElementById('lbxSave').onclick=async()=>{const o=LBX.cur;if(!o)return;let b=o.blob;if(!b){b=await (await fetch(o.src)).blob();}download(b,o.file||('guido_'+stamp()+'.jpg'));};
document.getElementById('lbxDel').onclick=()=>{const o=LBX.cur;if(o&&o.del&&confirm('Eliminare dall\'album?')){o.del();LBX.hide();}};
