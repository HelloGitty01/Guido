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
      const P=T.lampP;if(P)for(let k=0;k<P.length;k+=3){const d=(P[k]-cx)**2+(P[k+2]-cz)**2;if(d<R2)cand.push(d,P[k],P[k+1]-0.6,P[k+2],LC,0.85,16);}
      const Q=T.neon;if(Q)for(let k=0;k<Q.length;k+=4){const d=(Q[k]-cx)**2+(Q[k+2]-cz)**2;if(d<R2)cand.push(d*1.15,Q[k],Q[k+1],Q[k+2],NC[Q[k+3]],0.9,9);}
      const H=T.hangL;if(H)for(let k=0;k<H.length;k+=3){const d=(H[k]-cx)**2+(H[k+2]-cz)**2;if(d<R2)cand.push(d,H[k],H[k+1],H[k+2],LC,0.7,11);}});};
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
const GRADEUI=(()=>{const F=[['exp','Esposizione',0.6,1.5,0.01],['sh','Ombre verso il blu petrolio',0,1,0.01],['hi','Luci verso l\'arancio',0,1,0.01],['con','Contrasto a S',0,0.6,0.01],['vig','Vignettatura',0,0.8,0.01],['grain','Grana',0,0.1,0.002]];
  const box=document.createElement('div');box.id='gradeP';box.style.cssText='position:fixed;right:14px;top:70px;z-index:60;background:rgba(18,22,26,.88);color:#eee;font:13px Arial,sans-serif;padding:12px 14px;border-radius:10px;width:270px;display:none;box-shadow:0 4px 18px rgba(0,0,0,.4)';
  const save=()=>{try{localStorage.setItem('sim_grade',JSON.stringify(GRADE));}catch(e){}gradeSync();if(typeof applyEnv==='function')try{applyEnv(true);}catch(e){}};
  let html='<b>Regola immagine</b> <span style="opacity:.6">(F7)</span><div id="gradeNote" style="font-size:11px;opacity:.7;margin:4px 0 6px"></div>';
  F.forEach(([k,n,a,b,s])=>{html+=`<label style="display:block;margin:6px 0 0">${n} <span id="gv_${k}" style="float:right;opacity:.8"></span><input type="range" id="gr_${k}" min="${a}" max="${b}" step="${s}" style="width:100%"></label>`;});
  html+='<div style="margin-top:8px;display:flex;gap:8px"><button id="grDef" class="sm">Valori iniziali</button><button id="grX" class="sm">Chiudi</button></div>';box.innerHTML=html;document.body.appendChild(box);
  const sync=()=>F.forEach(([k])=>{const e=document.getElementById('gr_'+k);e.value=GRADE[k];document.getElementById('gv_'+k).textContent=(+GRADE[k]).toFixed(k==='grain'?3:2);});
  F.forEach(([k])=>{document.getElementById('gr_'+k).oninput=e=>{GRADE[k]=parseFloat(e.target.value);document.getElementById('gv_'+k).textContent=GRADE[k].toFixed(k==='grain'?3:2);save();};});
  document.getElementById('grDef').onclick=()=>{Object.assign(GRADE,GRADE_DEF);sync();save();};
  const show=on=>{box.style.display=on?'block':'none';if(on){sync();document.getElementById('gradeNote').textContent=BLOOM.use()?'':'Bagliore spento: si vedono esposizione, vignettatura e grana; viraggio e contrasto solo col bagliore attivo.';}};
  document.getElementById('grX').onclick=()=>show(false);
  addEventListener('keydown',e=>{if(e.code==='F7'){e.preventDefault();show(box.style.display==='none');}});
  {const b=document.getElementById('gradeBtn');if(b)b.onclick=()=>show(true);}
  // livello CSS per quando il bagliore è spento
  const ov=document.createElement('div');ov.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:2;display:none';document.body.appendChild(ov);
  const gr=document.createElement('div');gr.style.cssText='position:absolute;inset:-64px;mix-blend-mode:overlay';ov.appendChild(gr);
  {const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),d=g.createImageData(128,128);for(let i=0;i<d.data.length;i+=4){const v=_rnd()*255|0;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255;}g.putImageData(d,0,0);gr.style.backgroundImage=`url(${c.toDataURL()})`;}
  let t=0;function tick(dt){const on=!BLOOM.use()&&(GRADE.vig>0.01||GRADE.grain>0.002)&&renderer.domElement.style.display!=='none';ov.style.display=on?'block':'none';if(!on)return;
    ov.style.background=`radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(0,0,0,${(GRADE.vig*0.9).toFixed(3)}) 100%)`;gr.style.opacity=Math.min(1,GRADE.grain*9).toFixed(3);
    if((t+=dt)>0.05){t=0;gr.style.transform=`translate(${(_rnd()*64)|0}px,${(_rnd()*64)|0}px)`;}}
  return{show,tick};})();
// casella «Fasci di luce» nel menu Grafica
{const e=document.getElementById('cfgVol');if(e){e.checked=CFG.vol!==false;e.onchange=()=>{CFG.vol=e.checked;savePrefs();if(typeof AUTOQ!=='undefined')AUTOQ.apply();else QG.volT=e.checked?1:-1;};}}
