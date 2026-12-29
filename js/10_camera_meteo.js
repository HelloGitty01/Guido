// Guido · 10 camera meteo — parte del codice del gioco (i file in js/ condividono lo stesso spazio globale e vengono eseguiti in ordine)
// ================= TRAFFICO (con il giocatore come ostacolo) =================
function limitAt(x,z){if(NW&&x>6000&&NW.inside(x,z))return NW.limit(x,z);if(Math.abs(x)<=L+3&&Math.abs(z)<=L+3)return 50;if(x>L&&x<RX0+2&&Math.abs(z)<ROAD_HALF+1)return 70;if(Math.abs(ringSDF(x,z))<10)return 110;{const q=mRoad(x,z);if(q&&q.dist<6)return 50;}{const q2=lRoad(x,z);if(q2&&q2.dist<6)return (lPath.endPt&&Math.hypot(x-lPath.endPt.x,z-lPath.endPt.z)<150)?50:70;}return 90;}
function checkInfractions(){
  if(!pl.P)return;
  const box=ints.find(I=>Math.abs(pl.x-I.x)<ROAD_HALF&&Math.abs(pl.z-I.z)<ROAD_HALF)||null;
  if(box&&box!==pl.inBox&&Math.abs(pl.vx)>1.5){
    const ax=Math.abs(Math.cos(pl.h))>Math.abs(Math.sin(pl.h))?'X':'Z';
    if(box.state[ax]==='R'){pl.infr.rosso++;penalty('rosso');pl.infrMsg='Semaforo rosso!';pl.infrT=2.5;
      cars.forEach(c=>{const p=c.mesh.position;if(Math.hypot(p.x-box.x,p.z-box.z)<40)aiAngry(c,0.7);});}}
  pl.inBox=box;
  let wrong=false;const fx=Math.cos(pl.h),fz=-Math.sin(pl.h);
  lanes.forEach(ln=>{if(wrong||!ln.near(pl.x,pl.z))return;const q=ln.proj(pl.x,pl.z);
    if(Math.abs(q.lat-ln.off)<1.6&&(ln.loop||(q.s>ln.smin&&q.s<ln.smax))){const fdot=fx*q.dx+fz*q.dz;if(fdot<-0.6&&pl.vx>2&&!ints.some(I=>Math.abs(pl.x-I.x)<ROAD_HALF+2&&Math.abs(pl.z-I.z)<ROAD_HALF+2))wrong=true;}});
  if(wrong&&!pl.wrongNow){pl.infr.contromano++;pl.infrMsg='Contromano!';pl.infrT=2.5;penalty('contromano');}
  pl.wrongNow=wrong;
}
function updateTraffic(dt){
  const transfers=[];
  const pw=pl.P?getWorldVel():[0,0],pfx=Math.cos(pl.h||0),pfz=-Math.sin(pl.h||0);
  const cam=camera.position;
  lanes.forEach(ln=>{
    const cs=ln.cars,n=cs.length;if(!n)return;cs.sort((a,b)=>b.s-a.s);
    let pS=null;
    if(pl.P&&ln.near(pl.x,pl.z)){const q=ln.proj(pl.x,pl.z);
      if(Math.abs(q.lat-ln.off)<2.3){const fdot=pfx*q.dx+pfz*q.dz;pS={s:q.s-pl.T.L/2,v:Math.max(0,pw[0]*q.dx+pw[1]*q.dz),wrong:fdot<-0.5&&Math.abs(pl.vx)>1};
        // il giocatore è fermo "per buoni motivi": semaforo non verde davanti, auto ferma davanti, pedone che attraversa
        const pf=q.s+pl.T.L/2,stp=ln.stops.find(o=>o.s-STOP_D-pf>-1);
        pS.legit=(stp&&stp.s-STOP_D-pf<25&&stp.I.state[ln.axis]!=='G')||cs.some(o=>{const d=o.s-o.T.L/2-pf;return d>-0.5&&d<14&&o.v<1;})||peds.some(pd=>pd.edge.cross&&!pd.waitCross&&!pd.down&&Math.hypot(pd.m.position.x-pl.x,pd.m.position.z-pl.z)<16);}}
    cs.forEach((c,i)=>{
      const front=c.s+c.T.L/2;let acc=idm(c,1e4,0);
      let lead=cs[i-1],lgap=1e9;
      if(lead)lgap=(lead.s-lead.T.L/2)-front;else if(ln.loop&&n>1){lead=cs[n-1];lgap=(lead.s+ln.len-lead.T.L/2)-front;}
      if(lead)acc=Math.min(acc,idm(c,lgap,c.v-lead.v));
      let gap=null;
      if(pS){gap=pS.s-front;if(ln.loop){gap=((gap%ln.len)+ln.len)%ln.len;if(gap>ln.len-pl.T.L-2)gap-=ln.len;}}
      if(pS&&gap>-pl.T.L-1&&gap<lgap){const ap=idm(c,Math.max(gap,0.05),c.v-pS.v);acc=Math.min(acc,ap);
        if(gap<45&&gap>-2){
          if(pS.wrong&&gap<40)aiAngry(c,0.9);
          else if(ap<-3.5&&c.v>3)aiAngry(c,0.35);
          else if(pS.v<0.5&&c.v<0.5&&gap<12&&!pS.legit){c.waitT+=dt;if(c.waitT>6){aiHonk(c,0.3);c.waitT=2;}}
        }}
      else if(c.v>0.5)c.waitT=0;
      const st=ln.stops.find(o=>o.s-STOP_D-front>-0.5);
      if(!ln.ring&&st&&st.I.round&&!c.turn){const dI=st.s-c.s;if(dI<28)acc=Math.min(acc,0.8*(7.5-c.v));
        if(dI<16&&dI>9&&st.I.inside.some(o=>o!==c&&o.ln.axis!==ln.axis))acc=Math.min(acc,idm(c,Math.max(0.3,dI-10.5-c.T.L/2),c.v));}
      if(!ln.ring&&st&&!c.turn&&!st.I.round){if(c.planI!==st.I){c.planI=st.I;c.turnPlan=undefined;}const dI=st.s-c.s;
        if(c.turnPlan===undefined&&dI<40&&dI>15){c.turnPlan=null;const rnd=Math.random();if(rnd<0.42&&!c.em){const left=rnd<0.14;const r=left?{x:ln.d.z,z:-ln.d.x}:{x:-ln.d.z,z:ln.d.x},rd=ln.axis==='X'?st.I.x:st.I.z;
          const to=lanes.find(l=>!l.ring&&l.axis!==ln.axis&&l.d.x===r.x&&l.d.z===r.z&&l.road===rd);if(to)c.turnPlan={to,I:st.I,left};}}
        if(c.turnPlan&&dI<40){const dd=Math.max(1,dI-5.75);acc=Math.min(acc,(36-c.v*c.v)/(2*dd));
          // svolta a sinistra: precedenza ai veicoli che arrivano di fronte
          if(c.turnPlan.left&&dI<8){const opp=lanes.find(l=>!l.ring&&l.axis===ln.axis&&l.road===ln.road&&l!==ln);c.waitLeft=false;
            if(opp&&opp.cars.some(o=>{const so=opp.stops.find(z=>z.I===st.I);if(!so)return false;const dd2=so.s-o.s;return dd2>-7&&dd2<38&&o.v>1.5&&!o.turnPlan;}))c.waitLeft=true;
            if(c.waitLeft)acc=Math.min(acc,idm(c,Math.max(0.3,dI-5.75-c.T.L/2+0.5),c.v));}}}
      if(c.turn)acc=Math.min(acc,0.8*(6-c.v));
      if(!ln.ring){for(const pd of peds){if(!pd.edge.cross||pd.down||pd.waitCross||pd.t<=0||pd.t>=1)continue;const q=pedPos(pd),qq=ln.proj(q.x,q.z);
        if(Math.abs(qq.lat-ln.off)<3&&qq.s-front>-0.5&&qq.s-front<40)acc=Math.min(acc,idm(c,Math.max(0.3,qq.s-front-1.5),c.v));}}
      if(st){const ls=st.I.state[ln.axis];const dist=st.s-STOP_D-front;
        if(c.em){if(ls!=='G'&&dist<30&&dist>-8)acc=Math.min(acc,0.9*(7-c.v));}
        else if(ls!=='G'&&(ls==='R'||dist>c.v*c.v/6))acc=Math.min(acc,idm(c,Math.max(dist,0.05),c.v));}
      if(!c.em){const em=cs.find(o=>o.em&&o.s<c.s&&c.s-o.s<55);if(em){c.yieldT=1.5;acc=Math.min(acc,0.8*(3-c.v));}}
      if(c.yieldT>0){c.yieldT-=dt;if(!c.avSide)c.loT=Math.max(c.loT,1.5);}
      // rotta di collisione con il giocatore: sceglie un lato e lo mantiene, poi rientra con calma
      if(pl.P){const pp=lanePos(ln,c.s,ln.off+c.lo),dx=pl.x-pp.x,dz=pl.z-pp.z,along=dx*pp.dx+dz*pp.dz,lat=dx*(-pp.dz)+dz*pp.dx;
        let threat=false;
        if(along>1&&along<40&&Math.abs(lat)<3.4){const pv=pw[0]*pp.dx+pw[1]*pp.dz,clos=c.v-pv;
          if(clos>0.5){const ttc=(along-c.T.L/2-pl.T.L/2)/clos;
            if(ttc<3.8){threat=true;
              if(!c.avSide){c.avSide=lat>0?-1:1;const room=ln.ring?(ln.kind==='slow'?(c.avSide>0?2.6:2.2):(c.avSide>0?0.7:2.2)):1.3;c.avMag=Math.min(room,Math.max(0.8,3.4-Math.abs(lat)));}
              if(ttc<2.4)acc=Math.min(acc,-6.5*(1-ttc/2.4)-1.5);if(ttc<3)aiAngry(c,0.5);}}}
        if(threat)c.avT=1.6;else c.avT=(c.avT||0)-dt;
        if(c.avT>0&&c.avSide)c.loT=c.avSide*c.avMag;else{c.loT=c.yieldT>0?1.5:0;if(Math.abs(c.lo)<0.05)c.avSide=0;}}
      if(c.yieldPl>simT){const stp=st&&!st.I.round&&st.I.state[ln.axis]!=='G'&&(st.s-STOP_D-front)<30,
          ahead=cs.some(o=>o!==c&&o.s>c.s&&o.s-c.s<c.T.L+8&&o.v<2.5);
        if(stp||ahead||c.turn||c.em)c.yieldPl=0;   // fermo al semaforo, in coda o in manovra: non può spostarsi
        else{if(!c.avSide)c.loT=ln.ring?(ln.kind==='slow'?2.3:0):1.05;if(ln.ring&&ln.kind==='fast'){c.overtaking=true;c.lcT=0;}
          acc=Math.min(acc,c.v>3?-2.2:0.6*(1-c.v));c.lcBlink=Math.max(c.lcBlink||0,0.6);c.lcSide=1;}}
      if(c.hold>0){c.hold-=dt;acc=-8;}
      acc=Math.max(-8,acc);c.a=(c.a||0)+Math.max(-14*dt,Math.min(9*dt,acc-(c.a||0)));if(c.hold>0)c.a=acc;   // strappi limitati
      c.brk=c.a<-0.6||c.v<0.3;
    });
    cs.forEach(c=>{c.v=Math.max(0,c.v+c.a*dt);c.s+=c.v*dt;c.lv=(c.lv||0);{const al=Math.max(-2.2,Math.min(2.2,3.2*(c.loT-c.lo)-3.4*c.lv));c.lv=Math.max(-1.7,Math.min(1.7,c.lv+al*dt));c.lo+=c.lv*dt;}
      const yT=c.v>1.5?Math.atan2(c.lv,c.v):0;c.yawOff=(c.yawOff||0)+(yT-(c.yawOff||0))*Math.min(1,dt*6);
      if(ln.loop){if(c.s>=ln.len)c.s-=ln.len;}
      else if(c.s>ln.smax-3){const e=lanePos(ln,ln.smax,ln.off),b=lanePos(ln,ln.smin,ln.off);
        const far=!pl.P||!(ln.axis==='X'&&ln.road===0)||(Math.hypot(e.x-pl.x,e.z-pl.z)>110&&Math.hypot(b.x-pl.x,b.z-pl.z)>110);
        const last=cs.reduce((m,o)=>o!==c&&o.s<m?o.s:m,1e9);
        if(far&&last>ln.smin+18){c.s=ln.smin+2;c.v=c.v0*0.7;}else{c.s=ln.smax-3;c.v=0;}}
      if(c.turnPlan&&!c.turn&&!c.waitLeft){const st2=ln.stops.find(o=>o.I===c.turnPlan.I);if(st2&&c.s>=st2.s-5.75&&c.s<st2.s){const d=ln.d,r={x:-d.z,z:d.x},I=c.turnPlan.I;
          if(!c.turnPlan.left){const R0=1.75+4;c.turn={cx:I.x+r.x*R0-d.x*R0,cz:I.z+r.z*R0-d.z*R0,a0:Math.atan2(-r.z,-r.x),sg:1,rad:4,t:0,to:c.turnPlan.to,ex:I.x+r.x*R0-d.x*1.75,ez:I.z+r.z*R0-d.z*1.75};}
          else{const Rl=7.5;c.turn={cx:I.x-r.x*5.75-d.x*5.75,cz:I.z-r.z*5.75-d.z*5.75,a0:Math.atan2(r.z,r.x),sg:-1,rad:Rl,t:0,to:c.turnPlan.to,ex:I.x-r.x*5.75+d.x*1.75,ez:I.z-r.z*5.75+d.z*1.75};}}}
      let p;
      if(c.turn){const Tn=c.turn,rad=Tn.rad||4,sg=Tn.sg||1;Tn.t+=c.v*dt/(Math.PI/2*rad);const a=Tn.a0+sg*Math.min(1,Tn.t)*Math.PI/2;
        p={x:Tn.cx+Math.cos(a)*rad,z:Tn.cz+Math.sin(a)*rad,dx:-Math.sin(a)*sg,dz:Math.cos(a)*sg};
        if(Tn.t>=1){transfers.push([c,ln,Tn.to,Tn.to.proj(Tn.ex,Tn.ez).s]);}}
      else{let ro=0;if(!ln.ring&&RB){for(const o of ln.stops){if(!o.I.round)continue;const ds=c.s-o.s;if(Math.abs(ds)<12){ro=6.4*Math.cos(Math.PI*ds/24)**2;if(!o.I.inside.includes(c))o.I.inside.push(c);}else{const k=o.I.inside.indexOf(c);if(k>=0)o.I.inside.splice(k,1);}}}
        p=lanePos(ln,c.s,ln.off+c.lo+ro);}
      c.dx=p.dx;c.dz=p.dz;
      const hy=p.x>L?TH(p.x,p.z):0;c.mesh.position.set(p.x,hy,p.z);c.mesh.rotation.y=Math.atan2(-p.dz,p.dx)-(c.yawOff||0);knock(c,dt);
      const vis=Math.abs(p.x-cam.x)+Math.abs(p.z-cam.z)<650;c.mesh.visible=vis;if(!vis)return;
      c.slope=p.x>L?Math.atan2(TH(p.x+p.dx*2,p.z+p.dz*2)-TH(p.x-p.dx*2,p.z-p.dz*2),4):0;
      c.pv=(c.pv||0)+(78*(c.a*0.006-(c.pp||0))-5.5*(c.pv||0))*dt;c.pp=(c.pp||0)+c.pv*dt;c.mesh.rotation.z=c.pp+(c.slope||0);c.mesh.userData.tailM.emissiveIntensity=c.brk?2.2:(NIGHT||WX!=='clear'?0.8:0.12);
      c.honkCd-=dt;if(c.flashT>0){c.flashT-=dt;c.mesh.userData.headM.emissiveIntensity=((c.flashT*7)|0)%2?4:0.15;}else c.mesh.userData.headM.emissiveIntensity=NIGHT||WX!=='clear'?2.4:0.15;
      if(c.em){c.em.ph+=dt*7.5;const on=Math.sin(c.em.ph)>0;c.em.bM.emissiveIntensity=on?4:0;c.em.bM2.emissiveIntensity=on?0:4;}
      // frecce delle auto del traffico (svolte e cambi corsia)
      const bl=c.turnPlan?(c.turnPlan.left?-1:1):(c.lcBlink>0?c.lcSide:0);if(c.lcBlink>0)c.lcBlink-=dt;const on=bl&&((simT*1.45)%1<0.5),ud=c.mesh.userData;if(ud.indL){ud.indL.emissiveIntensity=on&&bl<0?3:0;ud.indR.emissiveIntensity=on&&bl>0?3:0;}});
  });
  // cambi di corsia completati / svolte completate
  transfers.forEach(([c,from,to,s2])=>{ints.forEach(I=>{const k=I.inside.indexOf(c);if(k>=0)I.inside.splice(k,1);});from.cars.splice(from.cars.indexOf(c),1);to.cars.push(c);c.ln=to;c.s=s2;c.turn=null;c.turnPlan=undefined;c.lo=0;c.lv=0;});
  // sorpassi sull'anello: dalla corsia lenta a quella veloce e ritorno
  lcTimer-=dt;if(lcTimer<=0){lcTimer=0.5;
    [[ringPath,lanes.filter(l=>l.ring&&l.at===ringPath.at)],[ringPathR,lanes.filter(l=>l.ring&&l.at===ringPathR.at)]].forEach(([P,pair])=>{
      const slow=pair.find(l=>l.kind==='slow'),fast=pair.find(l=>l.kind==='fast');if(!slow||!fast)return;
      const gapIn=(ln,s,self)=>{let ah=1e9,bh=1e9,vb=0;ln.cars.forEach(o=>{if(o===self)return;let d=o.s-s;if(d>ln.len/2)d-=ln.len;if(d<-ln.len/2)d+=ln.len;if(d>=0&&d<ah)ah=d;if(d<0&&-d<bh){bh=-d;vb=o.v;}});return{ah,bh,vb};};
      slow.cars.slice().forEach(c=>{if(c.T.truck||(c.lcT||0)>simT||Math.abs(c.lo)>0.3||c.avSide)return;const me=gapIn(slow,c.s,c);const lead=slow.cars.find(o=>{let d=o.s-c.s;if(d<0)d+=slow.len;return o!==c&&d<45&&d>0&&o.v<c.v0b-2.5;});
        if(!lead)return;const g2=gapIn(fast,c.s,c);if(g2.ah>30&&g2.bh>22+Math.max(0,g2.vb-c.v)*2.5){slow.cars.splice(slow.cars.indexOf(c),1);fast.cars.push(c);c.ln=fast;c.lo=slow.off-fast.off;c.v0=Math.min(33,c.v0b+5);c.lcT=simT+8;c.lcBlink=2.5;c.lcSide=-1;c.overtaking=true;}});
      fast.cars.slice().forEach(c=>{if(!c.overtaking||(c.lcT||0)>simT||Math.abs(c.lo)>0.3||c.avSide)return;const g2=gapIn(slow,c.s,c);
        if(g2.ah>60&&g2.bh>28+Math.max(0,g2.vb-c.v)*2){fast.cars.splice(fast.cars.indexOf(c),1);slow.cars.push(c);c.ln=slow;c.lo=fast.off-slow.off;c.v0=c.v0b;c.lcT=simT+10;c.lcBlink=2.5;c.lcSide=1;c.overtaking=false;}});});}
}
let lcTimer=1;

// ================= CAMERA / VISTE =================
let view='cockpit';
// vista strada: dal posto di guida ma senza abitacolo né cofano, si vede tutta la strada (pensata per lo smartphone). È la vista 'cockpit' con roadV acceso
let roadV=false;
// il faro esiste da subito (spento): aggiungerlo al primo uso faceva ricompilare tutti i materiali, con uno scatto
let _gt=null;const GLOWTEX=()=>{if(_gt)return _gt;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(0.18,'rgba(255,255,255,.85)');r.addColorStop(0.45,'rgba(255,255,255,.22)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);_gt=new THREE.CanvasTexture(c);return _gt;};
let headSpot=new THREE.SpotLight(0xfff2d6,0,60,0.45,0.5,1.2);scene.add(headSpot);scene.add(headSpot.target);
// (v266) due fari, due coni: il secondo segue il primo (stessa intensità, dall'altro lato)
const headSpot2=new THREE.SpotLight(0xfff2d6,0,60,0.45,0.5,1.2);scene.add(headSpot2);scene.add(headSpot2.target);
// (v265) abbaglianti: fascio supplementare, stretto e lungo, che si somma agli anabbaglianti
const highSpot=new THREE.SpotLight(0xf4f6ff,0,190,0.3,0.45,1.1);scene.add(highSpot);scene.add(highSpot.target);
function toggleLights(){pl.lights=!pl.lights;
  if(!headSpot){headSpot=new THREE.SpotLight(0xfff2d6,0,60,0.45,0.5,1.2);scene.add(headSpot);scene.add(headSpot.target);}
  headSpot.intensity=pl.lights?2.2:0;}
function tick(hi){if(!AC)return;const t=AC.currentTime,o=AC.createOscillator(),gg=AC.createGain(),f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=hi?2600:1900;f.Q.value=3;
  o.type='square';o.frequency.value=hi?1300:950;gg.gain.setValueAtTime(0.18,t);gg.gain.exponentialRampToValueAtTime(0.001,t+0.035);o.connect(f).connect(gg).connect(ACOUT());o.start(t);o.stop(t+0.05);}
function manualBlink(dir){if(pl.blink===dir){pl.blink=0;}else{pl.blink=dir;pl.blinkMan=true;pl.blinkArmed=false;}}
function updateBlinker(dt){const wa=pl.delta*pl.P.ratio*57.3,v=Math.abs(pl.vx);
  {const gi=document.getElementById('gripInd');if(gi){const u=Math.max((pl.slip||0)/(pl.alPk||0.2)*(Math.abs(pl.vx)>4?1:0),pl.spinW>0?1.05:0,(pl.lockF||pl.lockR)&&Math.abs(pl.vx)>3?1.1:0,pl.absOn?0.97:0);pl.gripU=(pl.gripU||0)+(u-(pl.gripU||0))*0.25;const g=pl.gripU,on=started&&!pl.ended&&!CINE.intro&&g>0.6;gi.style.display=on?'block':'none';gi.classList.toggle('ck',view==='cockpit'&&!roadV);if(on){const c=gi.querySelector('circle');c.setAttribute('stroke',g>0.93?'#ff3b30':'#ffb020');gi.style.opacity=Math.min(1,(g-0.6)/0.25).toFixed(2);}}}
  {const e=document.getElementById('steerInd');if(e){const on=started&&!pl.ended&&(view!=='cockpit'||roadV)&&CFG.steerInd!==false;e.style.display=on?'block':'none';if(on){e.firstElementChild.style.transform='rotate('+wa.toFixed(1)+'deg)';e.lastElementChild.textContent=Math.abs(wa)<4?'0°':Math.round(Math.abs(wa))+'°'+(wa<0?' ◀':' ▶');}}}
  // automatica: solo svolte vere (volante oltre 100° sotto i 35 km/h); si spegne quando il volante torna dritto
  if(!pl.blink&&Math.abs(wa)>100&&v<9.7&&v>0.5){pl.blink=Math.sign(wa);pl.blinkMan=false;pl.blinkArmed=true;}
  if(pl.blink&&Math.abs(wa)>100&&Math.sign(wa)===pl.blink)pl.blinkArmed=true;
  if(pl.blink&&pl.blinkArmed&&Math.abs(wa)<20)pl.blink=0;
  const any=pl.blink!==0||pl.hazard;pl.blinkT=(pl.blinkT||0)+dt;const on=any&&((pl.blinkT%0.7)<0.35);
  if(on!==pl.blinkOn){pl.blinkOn=on;if(any)tick(on);}
  if(!any)pl.blinkT=0;
  const ud=pl.mesh.userData;ud.indL.emissiveIntensity=(on&&(pl.blink<0||pl.hazard))?3:0;ud.indR.emissiveIntensity=(on&&(pl.blink>0||pl.hazard))?3:0;}
// campo visivo: un po' più ampio sul telefono (schermo piccolo) e si allarga leggermente con la velocità, per avere più spazio per reagire
const PHONE=matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<600;
function camFov(base,extra,dt){if(PHOTO&&PHOTO.on)return;const v=Math.abs(pl.vx),k=Math.max(0,Math.min(1,(v-11)/27)),f=base+(PHONE?7:0)+extra*k*(2-k);   /* il campo visivo si allarga con la velocità (da 40 a 140 km/h): i bordi scorrono più in fretta */const nf=camera.fov+(f-camera.fov)*Math.min(1,dt*1.5);if(Math.abs(nf-camera.fov)>0.02){camera.fov=nf;camera.updateProjectionMatrix();}}
// a giro: abitacolo → strada → esterna → abitacolo
function toggleView(){pl.autoOut=false;if(view==='cockpit'&&!roadV)roadV=true;else if(view==='cockpit'){roadV=false;view='chase';}else view='cockpit';applyView();
  pl.navMsg=view==='chase'?'Vista esterna':roadV?'Vista strada':'Vista abitacolo';pl.navMsgT=1.2;}
function ckRestore(){if(pl.mesh)pl.mesh.children.forEach(c=>{if(c.userData._ckH){c.visible=true;delete c.userData._ckH;}});}
function applyView(){if(!pl.ck)return;ckRestore();pl.camInit=false;pl.ck.g.visible=view==='cockpit';pl.mesh.userData.body.visible=view!=='cockpit';pl.bodyClip.visible=view==='cockpit';if(pl.mesh.userData.cabx){pl.mesh.userData.cabx.visible=view!=='cockpit';pl.mesh.userData.ckx.visible=view==='cockpit';pl.bodyClip.visible=false;}if(pl.mesh.userData.glb){const ck=view==='cockpit';(pl.mesh.userData.cage||[]).forEach(o=>o.visible=!ck);pl.mesh.userData.allMats.forEach(m=>{const G=m.userData.glass;if(G){m.transparent=true;m.opacity=ck?Math.min(G.op,0.14):G.op;}});pl.mesh.userData.body.visible=true;pl.mesh.userData.allMats.forEach(m=>{m.clippingPlanes=view==='cockpit'?pl.clipPlanes:null;m.clipIntersection=true;m.needsUpdate=true;});}(pl.mesh.userData.mir||[]).forEach(m=>m.visible=view!=='cockpit');if(view==='cockpit'&&roadV)pl.ck.g.visible=false;document.body.classList.toggle('roadv',view==='cockpit'&&roadV);document.getElementById('ext').style.display=(view==='chase'||(view==='cockpit'&&roadV))?'block':'none';
  camera.fov=view==='cockpit'?(roadV?66:pl.ck&&pl.ck.model?60:72):58;camera.updateProjectionMatrix();ckOverlay();}
const tmpV=new THREE.Vector3(),camLook=new THREE.Vector3(),CAMS={y:0,vy:0,ax:0,ay:0};
// abitacoli disegnati (immagini scelte da Giorgio): i vetri sono trasparenti e mostrano il mondo vero, gli specchi mostrano la vista dietro
// schermo del navigatore negli abitacoli disegnati: centro e larghezza nell'immagine (sulla Challenger è lo schermo di bordo)
const CKNAV={volvo:[1315,815,256],utilitaria:[1825,892,370],wagoneer:[1314,950,236],taxi:[1315,815,240],hellcat:[1740,785,300],zil:[1321,925,224],daily:[1321,925,224]};
// abitacoli fotografici (immagini scelte da Giorgio, ritoccate): vetri trasparenti sul mondo vero, lancette, spie, display e specchi veri.
// g: [x,y,raggio,tipo (s velocità, r giri, f benzina, t temperatura),fondo scala,colore,angolo iniziale,angolo finale]
const CKIMG={wagoneer:{g:[[903,784,95,"L",160,"#f08a30",12],[744,795,32,"f",1,"#f08a30",200,340],[1050,795,32,"t",1,"#f08a30",200,340]],wheel:{src:"cockpit/fair_w.webp",c:[850,950],box:[465,581,1235,1319]},src:"cockpit/fair.webp",size:[2576,1438],glass:{C:[1118,240,1460,328],L:[62,606,290,736],R:[2306,606,2544,738]},spd:[897,817],fs:15,spdCol:"#f6f6f0",turnL:[770,818],turnR:[965,818],beam:[835,818],ifs:13},
  daily:{g:[[890,772,62,"s",200,"#f07a30"],[772,758,30,"r",1,"#f07a30",200,340],[742,802,30,"f",1,"#f07a30",200,340],[1027,750,30,"t",1,"#f07a30",200,340]],man:true,wheel:{src:"cockpit/lct_w.webp",c:[850,905],box:[447,520,1253,1290]},src:"cockpit/lct.webp",size:[2576,1438],glass:{C:[1118,240,1460,328],L:[56,536,276,748],R:[2319,536,2546,748]},spd:[890,800],fs:14,spdCol:"#f6f6f0",turnL:[775,712],turnR:[1030,712],beam:[960,712],ifs:13},
  zil:{g:[[890,772,62,"s",200,"#f07a30"],[772,758,30,"r",1,"#f07a30",200,340],[742,802,30,"f",1,"#f07a30",200,340],[1027,750,30,"t",1,"#f07a30",200,340]],man:true,wheel:{src:"cockpit/lct_w.webp",c:[850,905],box:[447,520,1253,1290]},src:"cockpit/lct.webp",size:[2576,1438],glass:{C:[1118,240,1460,328],L:[56,536,276,748],R:[2319,536,2546,748]},spd:[890,800],fs:14,spdCol:"#f6f6f0",turnL:[775,712],turnR:[1030,712],beam:[960,712],ifs:13},
  hellcat:{g:[[807,792,54,"s",260,"#e23020"],[967,792,54,"r",1,"#e23020"],[662,807,40,"f",1,"#e23020",200,340],[1102,805,40,"t",1,"#e23020",200,340]],man:true,wheel:{src:"cockpit/phx_w.webp",c:[850,950],box:[465,581,1235,1319]},src:"cockpit/phx.webp",size:[2576,1438],glass:{C:[1118,240,1460,328],L:[52,606,286,736],R:[2316,606,2536,736]},spd:[807,812],fs:12,spdCol:"#f6f6f0",turnL:[740,862],turnR:[1035,862],beam:[887,742],ifs:13},
  taxi:{g:[[907,782,57,"s",220,"#f4f4ec"],[804,800,38,"r",1,"#f4f4ec"],[1027,798,38,"f",1,"#f4f4ec",200,340]],wheel:{src:"cockpit/taxi_w.webp",c:[850,950],box:[465,581,1235,1319]},src:"cockpit/taxi.webp",size:[2576,1438],glass:{C:[1118,240,1460,328],L:[52,597,290,744],R:[2298,597,2536,744]},spd:[907,808],fs:16,spdCol:"#f6f6f0",turnL:[752,750],turnR:[1080,752],beam:[850,744],ifs:13,meter:[1610,636,156]},
  volvo:{g:[[907,787,56,'s',220,'#f4f4ec'],[792,800,38,'r',1,'#f4f4ec'],[1015,800,38,'f',1,'#f4f4ec',200,340]],
    wheel:{src:'cockpit/carter_w.webp',c:[860,960],a:330,b:315,box:[476,593,1246,1328]},src:'cockpit/carter.webp',size:[2576,1438],
    glass:{C:[1120,243,1458,328],L:[52,597,298,740],R:[2298,597,2532,742]},spd:[907,816],fs:17,spdCol:'#f6f6f0',turnL:[745,752],turnR:[1068,752],beam:[850,744],ifs:13},
  utilitaria:{g:[[1288,857,80,'s',140,'#f06030'],[1113,859,29,'f',1,'#f4f4ec',200,340],[1462,859,29,'t',1,'#f4f4ec',200,340]],man:true,
    wheel:{src:'cockpit/lasley_w.webp',c:[760,1030],a:430,b:410,box:[310,600,1210,1460]},src:'cockpit/lasley.webp',size:[2576,1438],
    glass:{C:[1150,210,1428,310],L:[72,522,228,678],R:[2352,534,2508,690]},round:{L:1,R:1},spd:[1288,900],fs:34,spdCol:'#f6f6f0',turnL:[1180,800],turnR:[1398,800],beam:[1288,958],ifs:20}};
const CKO={on:false,cfg:null,s:1,l:0,t:0,hud:new THREE.Scene(),cam:new THREE.OrthographicCamera(0,1,1,0,-1,1),q:{}};
function ckGeo(u0,u1,v0,v1){const g=new THREE.PlaneGeometry(1,1),uv=g.attributes.uv;for(let i=0;i<uv.count;i++){const u=uv.getX(i),v=uv.getY(i);uv.setXY(i,u1-(u1-u0)*u,v0+(v1-v0)*v);}return g;}
function ckQuad(k,u0,u1,v0,v1){const m=new THREE.Mesh(ckGeo(u0,u1,v0,v1),mirrorM);m.userData.uv=[u0,u1,v0,v1];CKO.hud.add(m);CKO.q[k]=m;return m;}
ckQuad('C',0.32,0.68,0.12,0.92);ckQuad('L',0.66,1.0,0.08,0.92);ckQuad('R',0.0,0.34,0.08,0.92);
// lancette vere sui quadranti dell'abitacolo (tachimetro e contagiri), sopra la foto e sotto il volante
// sedile più alto: le foto (tranne la Lasley) sono già scese di 55 px sotto il cielo dell'abitacolo, qui si spostano le coordinate
CKIMG.volvo&&(CKIMG.volvo.lit='#b8ffc4');{const D=55;['volvo','wagoneer','daily','zil','hellcat','taxi'].forEach(k=>{const C=CKIMG[k];if(!C||C.dy)return;C.dy=D;C.g.forEach(e=>e[1]+=D);C.wheel.c[1]+=D;C.wheel.box[1]+=D;C.wheel.box[3]+=D;Object.values(C.glass).forEach(b=>{b[1]+=D;b[3]+=D;});['spd','turnL','turnR','beam','meter','gear'].forEach(q=>{if(C[q])C[q][1]+=D;});if(CKNAV[k])CKNAV[k][1]+=D;});}
// quadranti retroilluminati: dalla foto si estraggono numeri e tacche (le parti chiare) e si colorano come luce del cruscotto
function ckBacklit(C){const img=document.getElementById('ckImg');if(!img||!img.complete||!img.naturalWidth||!C.g)return null;if(CKO.blK===img.src)return CKO.bl;
  const G=C.g.filter(q=>q[3]!=='L');if(!G.length)return null;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const[x,y,r]of G){x0=Math.min(x0,x-r);y0=Math.min(y0,y-r);x1=Math.max(x1,x+r);y1=Math.max(y1,y+r);}
  x0=Math.floor(x0);y0=Math.floor(y0);const W=Math.ceil(x1-x0),H=Math.ceil(y1-y0),sx=img.naturalWidth/C.size[0],sy=img.naturalHeight/C.size[1];
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.save();g.beginPath();for(const[x,y,r]of G){g.moveTo(x-x0+r*0.97,y-y0);g.arc(x-x0,y-y0,r*0.97,0,7);}g.clip();
  g.filter='grayscale(1) brightness(1.25) contrast(6)';g.drawImage(img,x0*sx,y0*sy,W*sx,H*sy,0,0,W,H);g.filter='none';
  g.globalCompositeOperation='multiply';g.fillStyle=C.lit||'#ffd9a0';g.fillRect(0,0,W,H);g.restore();
  CKO.blK=img.src;CKO.bl={c,x:x0,y:y0};return CKO.bl;}
// ================= INTRO: il cruscotto che si accende =================
// Tutto 2D e animato dal compositore del browser (trasformazioni, opacità, filtri): resta fluido anche mentre il mondo 3D si carica dietro.
const CKINTRO=(()=>{let root=null,iv=null;
  function backlit(C,img){const G=(C.g||[]).filter(q=>q[3]!=='L');if(!G.length)return null;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const[x,y,r]of G){x0=Math.min(x0,x-r);y0=Math.min(y0,y-r);x1=Math.max(x1,x+r);y1=Math.max(y1,y+r);}
    x0=Math.floor(x0);y0=Math.floor(y0);const W=Math.ceil(x1-x0),H=Math.ceil(y1-y0),sx=img.naturalWidth/C.size[0],sy=img.naturalHeight/C.size[1];const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
    g.save();g.beginPath();for(const[x,y,r]of G){g.moveTo(x-x0+r*0.97,y-y0);g.arc(x-x0,y-y0,r*0.97,0,7);}g.clip();g.filter='grayscale(1) brightness(1.25) contrast(6)';g.drawImage(img,x0*sx,y0*sy,W*sx,H*sy,0,0,W,H);g.filter='none';
    g.globalCompositeOperation='multiply';g.fillStyle=C.lit||'#ffd9a0';g.fillRect(0,0,W,H);g.restore();return{c,x:x0,y:y0,W,H};}
  function start(sp){try{if(root||!sp)return;const key=CKIMG[selKey]?selKey:Object.keys(CKIMG)[0],C=CKIMG[key];if(!C)return;
    root=document.createElement('div');root.id='ckIntro';root.style.cssText='position:absolute;inset:0;z-index:0;overflow:hidden';sp.insertBefore(root,sp.firstChild);
    const shade=document.createElement('div');shade.style.cssText='position:absolute;inset:0;background:#000;opacity:1;transition:opacity 2.4s ease';root.appendChild(shade);root.__shade=shade;
    const cv=renderer.domElement;cv.style.transition='filter 3s ease';cv.style.filter='blur(14px)';
    const W=innerWidth,H=innerHeight,[iw,ih]=C.size,s=Math.max(W/iw,H/ih),l=(W-iw*s)/2,t=H-ih*s;
    const box=document.createElement('div');box.style.cssText=`position:absolute;left:${l}px;top:${t}px;width:${iw*s}px;height:${ih*s}px;filter:brightness(.1);transition:filter 3.2s ease;will-change:filter`;root.appendChild(box);
    const ck=new Image();ck.src=C.src;{const d=document.createElement('div');d.style.cssText=`position:absolute;inset:0;background:url(${C.src}) 0 0/100% 100% no-repeat`;box.appendChild(d);}   // div e non <img>: lo stile della schermata iniziale ridimensiona le immagini
    // quadranti: numeri retroilluminati (canvas fermo, solo la sua opacità si anima) e lancette (div ruotati)
    const lay=document.createElement('div');lay.style.cssText=`position:absolute;left:${l}px;top:${t}px;width:${iw*s}px;height:${ih*s}px;opacity:0;transition:opacity .6s ease`;root.appendChild(lay);
    const wbox=box.cloneNode(false);root.appendChild(wbox);
    ck.onload=()=>{const B=backlit(C,ck);if(B){B.c.style.cssText=`position:absolute;left:${B.x*s}px;top:${B.y*s}px;width:${B.W*s}px;height:${B.H*s}px`;lay.insertBefore(B.c,lay.firstChild);}};
    const anims=[];(C.g||[]).forEach(([x,y,r,ty,mx,col,a0,a1])=>{
      if(ty==='L'){const n=document.createElement('div');n.style.cssText=`position:absolute;left:${(x-r)*s}px;top:${(y-a0)*s}px;width:${2.4*s*1.6}px;height:${2*a0*s}px;background:${col}`;lay.appendChild(n);
        anims.push([n,[{transform:'translateX(0)'},{transform:`translateX(${2*r*s}px)`,offset:0.45},{transform:'translateX(0)'}]]);return;}
      const A0=a0??135,A1=a1??405,lw=Math.max(1.3,r*0.04)*s,L=r*1.14*s,n=document.createElement('div');
      n.style.cssText=`position:absolute;left:${(x-r*0.22)*s}px;top:${y*s-lw/2}px;width:${L}px;height:${lw}px;background:${col};border-radius:${lw}px;transform-origin:${r*0.22*s}px 50%;transform:rotate(${A0}deg);box-shadow:0 0 ${lw*1.5}px ${col}`;lay.appendChild(n);
      const rest=ty==='f'?A0+(A1-A0)*0.72:ty==='t'?A0+(A1-A0)*0.4:ty==='s'?A0:A0+(A1-A0)*0.16;
      anims.push([n,[{transform:`rotate(${A0}deg)`},{transform:`rotate(${A1}deg)`,offset:0.45},{transform:`rotate(${rest}deg)`}],ty==='r'?[rest,A0+(A1-A0)*0.19]:null]);});
    if(C.wheel){const B=C.wheel.box,w=document.createElement('div');w.style.cssText=`position:absolute;left:${B[0]*s}px;top:${B[1]*s}px;width:${(B[2]-B[0])*s}px;height:${(B[3]-B[1])*s}px;background:url(${C.wheel.src}) 0 0/100% 100% no-repeat`;wbox.appendChild(w);}
    // logo e payoff restano dove sono, ma arrivano a cruscotto acceso
    const lg=sp.querySelector('img.logo'),sb=sp.querySelector('.sub');if(lg)lg.style.animationDelay='3.2s';if(sb)sb.style.animationDelay='4.4s';
    const at=(ms,f)=>setTimeout(()=>{if(root)f();},ms);
    at(700,()=>{lay.style.opacity='1';});
    at(1100,()=>anims.forEach(([n,k,idle])=>{const a=n.animate(k,{duration:1900,easing:'cubic-bezier(.45,0,.3,1)',fill:'forwards'});if(idle)a.onfinish=()=>n.animate([{transform:`rotate(${idle[0]}deg)`},{transform:`rotate(${idle[1]}deg)`}],{duration:900,iterations:Infinity,direction:'alternate',easing:'ease-in-out'});}));
    at(2500,()=>{shade.style.opacity='0';cv.style.filter='blur(0px)';box.style.filter='brightness(.85)';wbox.style.filter='brightness(.85)';});
  }catch(e){console.warn('intro abitacolo',e);}}
  // stacco fra un'inquadratura e l'altra: il parabrezza va al nero e torna
  function dip(){if(!root||!root.__shade)return;const sh=root.__shade;sh.style.transition='opacity .45s ease';sh.style.opacity='1';setTimeout(()=>{if(root){sh.style.transition='opacity .9s ease';sh.style.opacity='0';}},700);}
  // finale dopo circa 30 s (sempre su un tempo forte): sfuma al nero e torna il logo al centro, col pulsante che batte come un cuore
  function finale(){st='end';if(shade){shade.style.transition='opacity 1.6s ease';shade.style.opacity='1';}const sp=root&&root.parentNode;if(sp){const lg=sp.querySelector('img.logo');if(lg){lg.style.transition='opacity 1.2s';lg.style.opacity='0';}setTimeout(()=>{if(on&&lg)lg.style.cssText='';if(on)sp.classList.add('fine');},1700);}}
  function stop(){const sp=root&&root.parentNode;if(sp)sp.classList.remove('fine');if(iv)clearInterval(iv);iv=null;if(root)root.remove();root=null;const cv=renderer.domElement;cv.style.filter='';cv.style.transition='';}
  return{start,stop,dip,get on(){return !!root;}};})();
// ================= INTRO: Valdorna, un giorno nella capitale, a tempo con la sigla =================
// Si apre con un volo d'uccello sulla città, poi tagli secchi a tempo di musica ("Driving", 115 battiti al minuto):
// ogni stacco cade sull'inizio di una battuta e i movimenti di macchina durano esattamente una o due battute.
// Riprese: viali dall'alto sopra il traffico, ad altezza d'auto, dal marciapiede tra i pedoni, drone attorno alla piazza,
// salita verticale fino ai tetti; ore e meteo cambiano a ogni stacco (alba nella nebbia, mattina, mezzogiorno, pioggia,
// tramonto, crepuscolo, notte, notte di pioggia). Tutta la zona si costruisce una volta sola a schermo nero, all'inizio.
const DRONE=(()=>{let BIRDA=0,NX=null,on=false,root=null,shade=null,S=null,seq=[],si=0,st='load',wait=0,wx0=null,pl0=null,P=null,ROADS=null,TOP=null,loops=0;
  const BEAT=60/115,BAR=BEAT*4,OFF=1.088;   // griglia della sigla: primo tempo forte a 1,088 s (misurata sul file)
  let Tr=null,mS=null,CP=null,CL=null,T=0,lastIdx=null,bars=0,frac=0,useM=null;
  const LK={alba:{clk:6.05,wx:'fog'},mattina:{clk:8.4,wx:'clear'},oro:{clk:17.4,wx:'clear'},mezzodi:{clk:12.6,wx:'clear'},pioggia:{clk:15.2,wx:'rain'},
    tramonto:{clk:19.1,wx:'clear'},crepuscolo:{clk:20.15,wx:'clear'},notte:{clk:22.6,wx:'clear'},nottepioggia:{clk:23.4,wx:'rain'}};
  const SEQ=[['avenue','mezzodi',2],['car','mattina',2],['orbit','tramonto',2],['walk','alba',1],['car','pioggia',1],['rise','crepuscolo',2],['avenue','notte',2],['walk','nottepioggia',1],['car','notte',1],['orbit','crepuscolo',2]];
  // ---------- dati della città ----------
  function roads(){if(ROADS)return ROADS;const out=[];for(const R of NW.roads){if(R.t||R.b||R.priv||R.c<4||R.c>7||!R.cum)continue;const Ltot=R.cum[R.N-1];if(Ltot<60)continue;
      for(let i=1;i<R.N-2;i+=4){const x=R.X[i],z=R.Z[i],d=Math.hypot(x-P.x,z-P.z);if(d>520||d<30)continue;if(NW.nearJ(x,z,18))continue;const left=Ltot-R.cum[i];if(left<60)continue;out.push({R,i,d,left,w:R.w||7});}}
    return ROADS=out;}
  // altezza dei tetti su una griglia di 25 m attorno al centro: il volo d'uccello passa sempre sopra
  function tops(){if(TOP)return TOP;const C=25,N=120,x0=P.x-N*C/2,z0=P.z-N*C/2,A=new Float32Array(N*N).fill(-1e9);
    for(const b of NW.J.blds){const r=b[3];if(!r||r.length<6)continue;const top=(b[2]||0)+(b[0]||10)*1.2+4;for(let q=0;q<r.length;q+=2){const i=Math.floor((r[q]-x0)/C),j=Math.floor((r[q+1]-z0)/C);if(i<0||j<0||i>=N||j>=N)continue;
      for(let a=-1;a<=1;a++)for(let c=-1;c<=1;c++){const ii=i+a,jj=j+c;if(ii<0||jj<0||ii>=N||jj>=N)continue;if(A[jj*N+ii]<top)A[jj*N+ii]=top;}}}
    return TOP=(x,z)=>{const i=Math.floor((x-x0)/C),j=Math.floor((z-z0)/C);return(i<0||j<0||i>=N||j>=N)?-1e9:A[j*N+i];};}
  function path(c,need){const R=c.R,X=[],Z=[],Y=[],L=[];let s=0;for(let i=c.i;i<R.N;i++){if(i>c.i)s+=Math.hypot(R.X[i]-R.X[i-1],R.Z[i]-R.Z[i-1]);X.push(R.X[i]);Z.push(R.Z[i]);Y.push(R.Hh?R.Hh[i]:NW.H(R.X[i],R.Z[i]));L.push(s);if(s>need)break;}
    const at=q=>{q=Math.max(0,Math.min(L[L.length-1],q));let j=0;while(j<L.length-2&&L[j+1]<q)j++;const f=(q-L[j])/((L[j+1]-L[j])||1);return{x:X[j]+(X[j+1]-X[j])*f,z:Z[j]+(Z[j+1]-Z[j])*f,h:Y[j]+(Y[j+1]-Y[j])*f};};
    const dir=q=>{const a=at(q-2),b=at(q+2),dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;return{dx:dx/l,dz:dz/l};};return{at,dir,len:L[L.length-1],w:c.w};}
  function pickRoad(need,wide,dbl){const ok=c=>!dbl||!c.R.o;const L=roads().filter(c=>ok(c)&&c.left>need+10&&(!wide||c.w>=10));const A=L.length?L:roads().filter(c=>ok(c)&&c.left>need*0.6);   // dbl: solo strade a doppio senso (si sta sulla corsia di destra come il traffico)if(!A.length)return null;
    A.sort((a,b)=>a.d-b.d);const c=A[Math.floor(Math.pow(Math.random(),1.6)*Math.min(A.length,60))];return path(c,need+60);}
  // ---------- volo d'uccello: curva morbida che arriva da fuori, scende fra i grattacieli, vira sulla piazza e risale ----------
  function bird(a){const f=[Math.cos(a),Math.sin(a)],n=[-f[1],f[0]],sd=Math.random()<0.5?1:-1,g=NW.H(P.x,P.z);
    const K=[[-800,80,270],[-520,105,215],[-260,130,160],[0,155,118],[230,170,100],[430,180,108],[650,185,130]].map(([u,v,h])=>[P.x+f[0]*u+n[0]*v*sd,P.z+f[1]*u+n[1]*v*sd,g+h]);   // planata quasi diritta, niente virate
    const cr=(p0,p1,p2,p3,t)=>{const t2=t*t,t3=t2*t;return 0.5*(2*p1+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t2+(-p0+3*p1-3*p2+p3)*t3);};
    const M=240,X=[],Y=[],Z=[],top=tops();for(let i=0;i<=M;i++){const s=i/M*(K.length-3),k=Math.min(K.length-4,Math.floor(s)),t=s-k,q=[0,1,2].map(c=>cr(K[k][c],K[k+1][c],K[k+2][c],K[k+3][c],t));
      X.push(q[0]);Z.push(q[1]);Y.push(Math.max(q[2],top(q[0],q[1])+28,NW.H(q[0],q[1])+40));}
    // quota morbida: inviluppo dei tetti su un tratto lungo, poi lisciato più volte; si alza per tempo prima dei grattacieli e non fa su e giù
    {const Q=Y.slice(),W=24,E=Q.map((_,i)=>{let m=-1e9;for(let j=Math.max(0,i-W);j<=Math.min(M,i+W);j++)m=Math.max(m,Q[j]);return m;});
      let A=E;for(let r=0;r<4;r++){const B=A.slice();for(let i=0;i<=M;i++){let s=0,c=0;for(let j=Math.max(0,i-12);j<=Math.min(M,i+12);j++){s+=A[j];c++;}B[i]=s/c;}A=B;}
      for(let i=0;i<=M;i++)Y[i]=Math.max(A[i],Q[i]);}
    const at=u=>{const s=Math.max(0,Math.min(1,u))*M,i=Math.min(M-1,Math.floor(s)),t=s-i;return[X[i]+(X[i+1]-X[i])*t,Y[i]+(Y[i+1]-Y[i])*t,Z[i]+(Z[i+1]-Z[i])*t];};return{at};}
  // ---------- riprese ----------
  function mkShot(ty,lk,nb){const s={ty,look:LK[lk],nb,a0:Math.random()*6.283,dir:Math.random()<0.5?1:-1,x:P.x,z:P.z,g:NW.H(P.x,P.z),side:Math.random()<0.5?1:-1};
    if(ty==='car')s.side=1;   // a destra del senso di marcia, come si guida in Valdovia
    const dur=nb*BAR;if(ty==='avenue')s.p=pickRoad(dur*22+80,true);else if(ty==='car')s.p=pickRoad(dur*13+50,false,true);else if(ty==='walk')s.p=pickRoad(20);else if(ty==='bird')s.b=bird(BIRDA);
    if((ty==='avenue'||ty==='car'||ty==='walk')&&!s.p)s.ty='orbit';return s;}
  function nextSeq(){const L=SEQ.map(x=>x.slice());if(loops>0){for(let i=L.length-1;i>0;i--){const j=(Math.random()*(i+1))|0;[L[i],L[j]]=[L[j],L[i]];}}loops++;return L;}
  function look(L){WX=L.wx;CLOCK=L.clk;TIME='cycle';if(CINE.film){CINE.film.clk=L.clk;CINE.film.envT=0.3;}applyEnv();}
  // pedoni: nascono fra 60 e 230 m dal "giocatore", che quindi si mette poco lontano dal marciapiede inquadrato
  function peds(x,z){const T=NWT&&NWT.TRF;if(!T)return;const a=Math.random()*6.283;pl.x=x+Math.cos(a)*100;pl.z=z+Math.sin(a)*100;try{for(let n=0;n<10;n++)T.step(0.26);}catch(e){}}
  function next(){if(si>=seq.length){seq=nextSeq();si=0;}const[ty,lk,nb]=seq[si++];return mkShot(ty,lk,nb);}
  function cut(){S=NX||next();NX=null;S.p0=bars+frac;S.end=Math.floor(S.p0+0.02)+S.nb;if(S.end-S.p0<0.6)S.end+=1;
    look(S.look);if(S.ty==='walk'){const q=S.p.at(5);peds(q.x,q.z);}}
  function prepareAll(){const T=NWT&&NWT.TRF;tops();roads();
    // quartieri dettagliati anche lungo la linea del volo d'uccello (che va e viene sempre lungo lo stesso asse)
    window.__tileFreeze=false;try{for(const k of[-1,1,0]){const x=P.x+Math.cos(BIRDA)*400*k,z=P.z+Math.sin(BIRDA)*400*k;camera.position.set(x,NW.H(x,z)+40,z);NWT.update(0,true);NWT.update(0,true);}}catch(e){}window.__tileFreeze=true;
    pl.x=P.x+60;pl.z=P.z+60;pl.h=0;if(T){try{for(let n=0;n<45;n++)T.spawnNear(true,false,15,480);for(let n=0;n<45;n++)T.step(0.1);}catch(e){console.warn('intro traffico',e);}}}
  // orologio musicale: se la sigla suona si segue il suo tempo, altrimenti un orologio interno alla stessa velocità
  function clock(dt){T+=dt;const m=window.SIGLA&&SIGLA.pos?SIGLA.pos():null;let idx,f;
    // il tempo della musica arriva a scatti (l'audio lo aggiorna a pacchetti): si segue con un orologio liscio che lo insegue piano
    if(m!=null){if(mS==null||Math.abs(m-mS)>0.25)mS=m;else mS+=dt+(m-mS)*Math.min(1,dt*2);}else mS=null;
    if(m!=null){const b=(mS-OFF)/BAR;idx='m'+Math.floor(b);f=b-Math.floor(b);}else{idx='i'+Math.floor(T/BAR);f=T/BAR-Math.floor(T/BAR);}
    if(lastIdx!==null&&idx!==lastIdx)bars++;lastIdx=idx;frac=f;return bars+frac;}
  function start(sp){try{if(on||!NW||!NWT)return;P=(window.__PIAZ||[]).find(q=>q.n==='Valdorna');if(!P){const C=NW.cities&&NW.cities.find(c=>c.n==='Valdorna');if(C)P={x:C.wx,z:C.wz,n:'Valdorna'};}if(!P)return;
    wx0=WX;pl0={x:pl.x,z:pl.z,h:pl.h};BIRDA=Math.random()*6.283;NX=null;on=true;st='load';wait=2;seq=[];si=0;loops=0;S=null;T=0;Tr=null;lastIdx=null;bars=0;frac=0;mS=null;CP=null;
    root=document.createElement('div');root.style.cssText='position:absolute;inset:0;z-index:0;pointer-events:none';sp.insertBefore(root,sp.firstChild);
    shade=document.createElement('div');shade.style.cssText='position:absolute;inset:0;background:#000;opacity:1;transition:opacity 1s ease';root.appendChild(shade);}catch(e){console.warn('intro Valdorna',e);on=false;}}
  function frame(dt){if(!on)return false;dt=Math.min(dt,0.05);
    if(st==='load'){if(wait-->0)return true;try{prepareAll();}catch(e){console.warn('intro Valdorna',e);}clock(0);seq=nextSeq();si=0;cut();st='play';
      requestAnimationFrame(()=>{if(shade){shade.style.transition='opacity 1.2s ease';shade.style.opacity='0';}});}
    if(st==='end')return true;
    const p=clock(dt);if(Tr==null)Tr=p;if(p>=S.end){if(p-Tr>=13.5){finale();return true;}cut();}   // ~14 battute = circa 30 s di siglaelse if(!NX&&p-S.p0>0.5)NX=next();   // la ripresa seguente si prepara in anticipo: sul tempo forte resta solo lo stacco
    try{if(NWT&&NWT.TRF)NWT.TRF.step(dt);}catch(e){}if(typeof updateRain==='function')updateRain(dt);
    const u=Math.max(0,Math.min(1,(p-S.p0)/(S.end-S.p0))),e=u*u*(3-2*u),dur=(S.end-S.p0)*BAR,el=u*dur,H=(x,z)=>NW.H(x,z);let px,py,pz,lx,ly,lz,fov=50;
    if(S.ty==='bird'){const q=S.b.at(u),q2=S.b.at(u+0.06);px=q[0];py=q[1];pz=q[2];lx=q2[0];lz=q2[2];ly=q2[1]-34;fov=62;}
    else if(S.ty==='orbit'){const a=S.a0+S.dir*e*0.55,r=340*(1.05-0.12*e);px=S.x+Math.cos(a)*r;pz=S.z+Math.sin(a)*r;py=S.g+200-e*30;lx=S.x;lz=S.z;ly=S.g;fov=52;}
    else if(S.ty==='avenue'){const s=el*22,q=S.p.at(s),q2=S.p.at(s+75);px=q.x;pz=q.z;py=q.h+30-8*e;lx=q2.x;lz=q2.z;ly=q2.h+1;fov=56;}
    else if(S.ty==='car'){if(S.s==null){S.s=0;S.v=13;}
      // si segue il traffico a distanza: se c'è un'auto davanti sulla nostra corsia si rallenta e si resta ad almeno 20 m
      {let gap=1e9;const q0=S.p.at(S.s),d0=S.p.dir(S.s),o0=Math.min(S.p.w*0.21,2.1);const cx=q0.x-d0.dz*o0,cz=q0.z+d0.dx*o0;
        try{for(const c of NWT.TRF.list){const m=c.mesh;if(!m||!m.visible)continue;const rx=m.position.x-cx,rz=m.position.z-cz,ah=rx*d0.dx+rz*d0.dz,lat=Math.abs(-rx*d0.dz+rz*d0.dx);if(ah>0&&ah<70&&lat<2.4&&ah<gap)gap=ah;}}catch(e){}
        const vt=gap<1e8?Math.max(0,Math.min(13,(gap-20)*0.9)):13;S.v+=(vt-S.v)*Math.min(1,dt*2.5);S.s+=S.v*dt;}
      const s=S.s,q=S.p.at(s),d=S.p.dir(s),o=Math.min(S.p.w*0.21,2.1),q2=S.p.at(s+40),d2=S.p.dir(s+40);px=q.x-d.dz*o;pz=q.z+d.dx*o;py=q.h+1.25;lx=q2.x-d2.dz*o;lz=q2.z+d2.dx*o;ly=q2.h+1.05;fov=62;}
    else if(S.ty==='walk'){const s=el*1.5,q=S.p.at(s),d=S.p.dir(s),o=(S.p.w/2+1.7)*S.side,b=0;px=q.x-d.dz*o;pz=q.z+d.dx*o;py=q.h+1.7+b;
      const q2=S.p.at(s+30),ox=o*0.45;lx=q2.x-d.dz*ox;lz=q2.z+d.dx*ox;ly=q2.h+1.5;fov=60;}
    else{const a=S.a0+S.dir*e*0.7,y=S.g+3+e*250,cx=S.x-Math.cos(a)*22,cz=S.z-Math.sin(a)*22;px=cx;pz=cz;py=y;const fwd=90*(1-e*0.88);lx=S.x+Math.cos(a)*fwd;lz=S.z+Math.sin(a)*fwd;ly=S.g+2+(y-S.g)*(1-e)*0.96;fov=54;}
    py=Math.max(py,H(px,pz)+(S.ty==='walk'||S.ty==='car'?1.1:3));
    // movimento morbido: posizione e punto guardato filtrati (come una testa stabilizzata); a ogni stacco si riparte dal punto esatto
    if(!CP||S.__new!==false){CP=[px,py,pz];CL=[lx,ly,lz];S.__new=false;}else{const k=1-Math.exp(-dt/0.12),kl=1-Math.exp(-dt/0.22);CP[0]+=(px-CP[0])*k;CP[1]+=(py-CP[1])*k;CP[2]+=(pz-CP[2])*k;CL[0]+=(lx-CL[0])*kl;CL[1]+=(ly-CL[1])*kl;CL[2]+=(lz-CL[2])*kl;}
    px=CP[0];py=CP[1];pz=CP[2];camera.position.set(px,py,pz);camera.lookAt(CL[0],CL[1],CL[2]);
    if(Math.abs(camera.fov-fov)>0.05){camera.fov=fov;camera.updateProjectionMatrix();}
    sun.position.set(px+SUNOFF.x,py+SUNOFF.y,pz+SUNOFF.z);sun.target.position.set(px,py,pz);return true;}
  // finale dopo circa 30 s (sempre su un tempo forte): sfuma al nero e torna il logo al centro, col pulsante che batte come un cuore
  function finale(){st='end';if(shade){shade.style.transition='opacity 1.6s ease';shade.style.opacity='1';}const sp=root&&root.parentNode;if(sp){const lg=sp.querySelector('img.logo');if(lg){lg.style.transition='opacity 1.2s';lg.style.opacity='0';}setTimeout(()=>{if(on&&lg)lg.style.cssText='';if(on)sp.classList.add('fine');},1700);}}
  function stop(){const sp=root&&root.parentNode;if(sp)sp.classList.remove('fine');if(!on)return;on=false;window.__tileFreeze=false;if(root)root.remove();root=shade=null;
    if(pl0){pl.x=pl0.x;pl.z=pl0.z;pl.h=pl0.h;pl0=null;}{const sw=document.getElementById('selWx');WX=sw?sw.value:(wx0||'clear');}applyEnv();}
  return{start,stop,frame,get on(){return on;},get st(){return st;},get shot(){return S;},go(i){if(on&&st==='play'){if(si>=seq.length)seq=nextSeq();si=i%seq.length;NX=null;cut();}}};})();   // go: salta a una ripresa (per le prove)
window.__ckIntro=DRONE;

function ckNeedles(){const C=CKO.cfg,kmh=Math.abs(pl.vx)*3.6,rpm=pl.rpm||0,dk=CKO.dark||0,key=Math.round(kmh)+'|'+Math.round(rpm/50)+'|'+Math.round(dk*20);if(key===CKO.nv)return;CKO.nv=key;
  const c=document.getElementById('ckNdl'),g=c.getContext('2d'),k=CKO.nk||1;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);{const b=CKO.nb||[0,0];g.setTransform(k,0,0,k,-b[0]*k,-b[1]*k);}g.lineCap='round';
  if(dk>0.05){const B=ckBacklit(C);if(B){g.globalAlpha=Math.min(1,dk*1.1);g.drawImage(B.c,B.x,B.y);g.globalAlpha=1;}else CKO.nv=null;}   // di notte: numeri e tacche retroilluminati, quadrante scuro
  for(const[x,y,r,t,max,col,a0,a1]of C.g){if(t==='L'){const f=Math.min(1.02,kmh/max),px=x-r+2*r*f;g.strokeStyle=col;g.lineWidth=2.4;g.beginPath();g.moveTo(px,y-a0);g.lineTo(px,y+a0);g.stroke();continue;}const f=t==='s'?Math.min(1.04,kmh/max):t==='f'?Math.max(0,Math.min(1,(pl.fuel??tankOf(pl.P))/tankOf(pl.P))):t==='t'?Math.min(1,(simT-(pl.t0||0))/90)*0.5:Math.min(1.04,rpm/(pl.P.red*1.2)),a=((a0??135)+((a1??405)-(a0??135))*f)*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a),lw=Math.max(1.3,r*0.04);
    g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=lw*1.5;g.beginPath();g.moveTo(x-ca*r*0.22+0.5,y-sa*r*0.22+0.6);g.lineTo(x+ca*r*0.92+0.5,y+sa*r*0.92+0.6);g.stroke();
    g.strokeStyle=col;g.lineWidth=lw;g.beginPath();g.moveTo(x-ca*r*0.22,y-sa*r*0.22);g.lineTo(x+ca*r*0.92,y+sa*r*0.92);g.stroke();
    g.fillStyle='#1a1a1c';g.beginPath();g.arc(x,y,Math.max(1.4,r*0.12),0,7);g.fill();}}
function ckLayout(){const C=CKO.cfg;if(!C){camera.clearViewOffset();camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();return;}
  const W=innerWidth,H=innerHeight,[iw,ih]=C.size,s0=Math.max(W/iw,H/ih),w0=iw*s0,h0=ih*s0,l0=(W-w0)/2,t0=H-h0;
  // zoom: l'immagine dell'abitacolo si ingrandisce ancorata in alto, il cofano scende e si vede più strada (la scena resta dov'è)
  const zw=Math.max(0,Math.min(1,1-(W/H-1.8)/0.45)),s=s0*(1+((C.zoom||1)-1)*zw),w=iw*s,h=ih*s,l=(W-w)/2,t=t0;Object.assign(CKO,{s,l,t});
  const img=document.getElementById('ckImg');img.style.width=w+'px';img.style.height=h+'px';img.style.left=l+'px';img.style.top=t+'px';{const c=document.getElementById('ckNdl');c.style.display=C.g?'block':'none';if(C.g){const k=Math.min(2,(window.devicePixelRatio||1)*s);
    // la tela delle lancette copre solo il quadro strumenti, non tutto lo schermo
    let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const[x,y,r,t,,,a0]of C.g){const rx=r*1.2,ry=t==='L'?Math.max(r*0.2,(a0||10)+6):r*1.2;x0=Math.min(x0,x-rx);x1=Math.max(x1,x+rx);y0=Math.min(y0,y-ry);y1=Math.max(y1,y+ry);}
    CKO.nb=[x0,y0];c.width=Math.round((x1-x0)*k);c.height=Math.round((y1-y0)*k);c.style.width=((x1-x0)*s)+'px';c.style.height=((y1-y0)*s)+'px';c.style.left=(l+x0*s)+'px';c.style.top=(t+y0*s)+'px';CKO.nk=k;CKO.nv=null;}}
  const at=(id,p,fs)=>{const e=document.getElementById(id);e.style.left=(l+p[0]*s)+'px';e.style.top=(t+p[1]*s)+'px';if(fs)e.style.fontSize=(fs*s)+'px';};
  if(C.wheel){const B=C.wheel.box,wi=document.getElementById('ckWheel');wi.style.left=(l+B[0]*s)+'px';wi.style.top=(t+B[1]*s)+'px';wi.style.width=((B[2]-B[0])*s)+'px';wi.style.height=((B[3]-B[1])*s)+'px';wi.style.transformOrigin=((C.wheel.c[0]-B[0])*s)+'px '+((C.wheel.c[1]-B[1])*s)+'px';}
  {const N=CKNAV[selKey];if(N&&pl.ck){const e=pl.ck.scv;e.style.left=(l+N[0]*s)+'px';e.style.top=(t+N[1]*s)+'px';e.style.width=(N[2]*s)+'px';e.style.height=(N[2]*s/2)+'px';}}
  {const e=document.getElementById('ckMeter');e.style.display=C.meter?'flex':'none';if(C.meter){e.style.left=(l+C.meter[0]*s)+'px';e.style.top=(t+C.meter[1]*s)+'px';e.style.width=(C.meter[2]*s)+'px';e.style.height=(C.meter[2]*s*0.5)+'px';e.style.fontSize=(C.meter[2]*s*0.17)+'px';}}
  at('ckSpd',C.spd,C.fs);at('ckGear',C.gear||[C.spd[0],C.spd[1]+C.fs*1.05],C.fs*0.7);at('ckTL',C.turnL,C.ifs||7);at('ckTR',C.turnR,C.ifs||7);at('ckBeam',C.beam,(C.ifs||7)*0.85);at('ckPark',C.park||[C.beam[0]+(C.ifs||7)*2.4,C.beam[1]],(C.ifs||7)*0.8);
  ['ckSpd','ckGear'].forEach(id=>{const e=document.getElementById(id);e.style.color=C.spdCol||'';e.style.textShadow=C.spdCol?'0 1px 3px rgba(0,0,0,.85)':'';});
  ['L','R'].forEach(k=>{const q=CKO.q[k],rd=!!(C.round&&C.round[k]);if(q.userData.rd!==rd){q.userData.rd=rd;const u=q.userData.uv;let g;if(rd){g=new THREE.CircleGeometry(0.5,40);const P=g.attributes.position,U=g.attributes.uv;for(let i=0;i<P.count;i++){const x=P.getX(i)+0.5,y=P.getY(i)+0.5;U.setXY(i,u[1]-(u[1]-u[0])*x,u[2]+(u[3]-u[2])*y);}}else g=ckGeo(...u);q.geometry.dispose();q.geometry=g;}});
  // la telecamera inquadra come nella foto: stesso campo visivo riferito all'immagine intera, poi ritagliato come lo schermo
  camera.aspect=w0/h0;camera.setViewOffset(w0,h0,-l0,-t0,W,H);camera.updateProjectionMatrix();
  CKO.cam.left=0;CKO.cam.right=W;CKO.cam.top=H;CKO.cam.bottom=0;CKO.cam.updateProjectionMatrix();
  ['C','L','R'].forEach(k=>{const q=CKO.q[k],g=C.glass[k];q.visible=!!g;if(!g)return;const x0=l+g[0]*s,x1=l+g[2]*s,y0=t+g[1]*s,y1=t+g[3]*s;q.position.set((x0+x1)/2,H-(y0+y1)/2,0);q.scale.set(x1-x0,y1-y0,1);});}
// con l'abitacolo fotografico la carrozzeria 3D (cofano compreso) non si disegna: dal parabrezza si vede solo la strada
function ckBody(show){const m=pl.mesh;if(!m)return;if(CKO.hid&&CKO.hid!==m){CKO.hid=null;}
  if(!show){if(CKO.hid===m)return;m.traverse(o=>{if(o.isMesh||o.isLine||o.isPoints){o.userData._ckh=true;o.layers.set(5);}});CKO.hid=m;}
  else if(CKO.hid===m){m.traverse(o=>{if(o.userData._ckh){o.layers.set(0);delete o.userData._ckh;}});CKO.hid=null;}}
const _upY=new THREE.Vector3(0,1,0);
function lookStep(dt){const ty=LOOK.back?Math.PI*0.96:-LOOK.px*1.75,tp=-LOOK.py*0.45,k=Math.min(1,dt*(LOOK.px||LOOK.py||LOOK.back?7:5));LOOK.yaw+=(ty-LOOK.yaw)*k;LOOK.pitch+=(tp-LOOK.pitch)*k;}
function ckOverlay(){CKO.th=null;const C=(view==='cockpit'&&!roadV&&pl.P&&!PHOTO.on&&!HOME.mode&&!LOOK.free)?CKIMG[selKey]:null;CKO.on=!!C;CKO.cfg=C||null;ckBody(!C&&!(view==='cockpit'&&roadV&&!PHOTO.on));const ov=document.getElementById('ckOv');ov.style.display=C?'block':'none';
  if(C){const img=document.getElementById('ckImg');if(img.dataset.src!==C.src){img.src=C.src;img.dataset.src=C.src;}
    ov.querySelectorAll('canvas.ckNav').forEach(c=>{if(!pl.ck||c!==pl.ck.scv)c.remove();});if(pl.ck&&CKNAV[selKey]&&pl.ck.scv.parentNode!==ov){pl.ck.scv.className='ckNav';ov.insertBefore(pl.ck.scv,document.getElementById('ckWheel'));}
    const wi=document.getElementById('ckWheel');wi.style.display=C.wheel?'block':'none';if(C.wheel&&wi.dataset.src!==C.wheel.src){wi.src=C.wheel.src;wi.dataset.src=C.wheel.src;}}
  if(pl.mesh&&C)pl.mesh.children.forEach(c=>{if(c===rearCam)return;if(c.visible){c.visible=false;c.userData._ckH=1;}});
  ckLayout();}
addEventListener('resize',()=>setTimeout(ckLayout,0));
// qualità automatica: se i fotogrammi scendono sotto i ~45 al secondo si abbassa la risoluzione di disegno (fino al 60%),
// e se non basta si accorcia la distanza degli alberi 3D; quando torna fluido si risale piano piano
// qualità automatica: una scala di gradini, dal meno visibile al più visibile. Decide sulla mediana dei tempi (un picco isolato non conta),
// scende sotto ~45 fps, risale solo sopra ~57 fps e dopo un'attesa: niente avanti e indietro. Durante la sigla misura in fretta e sceglie da sé il punto di partenza.
const AUTOQ={base:QG.pr,lvl:0,sc:1,t:[],acc:0,cool:0,good:0,last:0,mir:QG.mir,shBase:sun.shadow.mapSize.x,
  // dal gradino 2 in giù, anche cose che pesano ma quasi non si vedono: arredo lontano (pd), ombre ricalcolate meno spesso (se), specchietti più corti (mf).
  // (v191) niente gradino «senza ombre»: spegnerle obbliga a ricompilare tutti i materiali, e sulle schede vecchie sono ~12 s di blocco.
  // ck (v195): distanze entro cui le auto usano il modello completo (14 m) e quello intermedio (90 m), moltiplicate: nei parcheggi
  // le auto vicine col modello completo (~15 pezzi col materiale più caro, a tutto schermo) sono il costo maggiore sulle schede lente
  STEPS:[{pr:1},{pr:0.92,pd:320},{pr:0.86,mir:2,mf:150,ck:0.8},{pr:0.8,sh:1024,pd:260},{pr:0.76,tr:1,se:3,ck:0.6},{pr:0.72,sh:768,shR:50,mf:110},{pr:0.68,tr:2,mir:4,pd:200,ck:0.45},{pr:0.64,sh:512,shR:40,se:4},{pr:0.6,mir:6,mf:80,pd:160,ck:0.35},{pr:0.55,pd:120,ck:0.25},
    // (v202) gradini per schede video lente: risoluzione più bassa e nebbia più vicina (oltre la nebbia zone e terreno lontano non si disegnano)
    {pr:0.5,vk:0.8},{pr:0.47,vk:0.65},{pr:0.44,vk:0.5}],
  apply(){const S=this.STEPS,L=this.lvl;let pr=1,mir=1,sh=this.shBase,shR=45,tr=0,pd=380,se=2,mf=200,so=0,ck=1,vk=1;for(let k=0;k<=L;k++){const s=S[k];if(s.pr)pr=s.pr;if(s.mir)mir=s.mir;if(s.sh)sh=Math.min(this.shBase,s.sh);if(s.shR)shR=s.shR;if(s.tr)tr=s.tr;if(s.pd)pd=s.pd;if(s.se)se=s.se;if(s.mf)mf=s.mf;if(s.so)so=1;if(s.ck)ck=s.ck;if(s.vk)vk=s.vk;}QG.carK=ck;if(QG.viewK!==vk){QG.viewK=vk;try{if(typeof applyEnv==='function')applyEnv(true);}catch(e){}}
    QG.propD=pd;QG.shE=se;QG.volT=CFG.volum===false?-1:L<=3?2:L<=6?1:0;   /* (v232) fasci di luce: lontani, vicini, solo i propri fari */
if(rearCam.far!==mf){rearCam.far=mf;rearCam.updateProjectionMatrix();}
    if(pr!==this.sc){this.sc=pr;renderer.setPixelRatio(this.base*pr);renderer.setSize(innerWidth,innerHeight);if(typeof ckLayout==='function'&&CKO.on)ckLayout();}
    QG.mir=Math.max(this.mir,mir);
    if(sun.shadow.mapSize.x!==sh){sun.shadow.mapSize.set(sh,sh);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}}
    const c=sun.shadow.camera;if(c.right!==shR){c.left=-shR;c.right=shR;c.top=shR;c.bottom=-shR;c.updateProjectionMatrix();}
    if(window.HDTQ&&this.tr!==tr){this.tr=tr;HDTQ(tr);}
    try{localStorage.setItem('sim_aq',String(this.lvl));}catch(e){}},
  init(){if(CFG.autoQ===false)return;let l=0;try{l=parseInt(localStorage.getItem('sim_aq')||'0',10)||0;}catch(e){}this.lvl=Math.max(0,Math.min(this.STEPS.length-1,l-1));this.apply();},
  frame(now){if(CFG.autoQ===false||(typeof BENCH!=='undefined'&&BENCH.on)||(paused&&started)||document.hidden){this.last=0;return;}const d=this.last?now-this.last:0;this.last=now;if(!d||d>1500)return;
    this.t.push(d);this.acc+=d;const probe=!started,win=probe?1200:3000;if(this.acc<win)return;
    const T=this.t.slice().sort((a,b)=>a-b),med=T[T.length>>1],fps=1000/med;this.t.length=0;this.acc=0;this.fps=fps;if(this.tr===undefined&&window.HDTQ)this.apply();
    if(this.cool>0){this.cool--;return;}
    // (v232) obiettivo: 60 sui computer, 30 sui telefoni (prima anche i telefoni puntavano a 45 e scendevano inutilmente al minimo)
    const LO=MOBILE?28:45,HI=MOBILE?40:57;
    if(fps<LO&&this.lvl<this.STEPS.length-1){this.lvl+=fps<LO*0.66?2:1;this.lvl=Math.min(this.lvl,this.STEPS.length-1);this.good=0;this.apply();this.cool=probe?0:1;}
    else if(fps>HI&&this.lvl>0){if(++this.good>=(probe?1:2)){this.lvl--;this.good=0;this.apply();this.cool=probe?0:2;}}
    else this.good=0;},
  tick(){}};
AUTOQ.init();
// prova prestazioni (Grafica → Prova prestazioni): a auto ferma misura per qualche secondo diverse configurazioni e mostra una tabella.
// Per ognuna: fps (mediana) e lavoro del processore per fotogramma; se il fotogramma dura molto più del lavoro del processore, il limite è la scheda video.
window.__bench=null;const BENCH={want:false,on:false,k:-1,t:0,ms:[],res:[],sv:null,
  CF:[['Com\'è ora',()=>{}],['Senza specchietti',()=>{QG.noMir=1;}],['Risoluzione al 50%',()=>{renderer.setPixelRatio(AUTOQ.base*AUTOQ.sc*0.5);renderer.setSize(innerWidth,innerHeight);}],
    ['Vista a 600 m',()=>{camera.far=600;camera.updateProjectionMatrix();QG.propD=150;}],['Qualità automatica al minimo',()=>{BENCH.sv.lvl=AUTOQ.lvl;AUTOQ.lvl=AUTOQ.STEPS.length-1;AUTOQ.apply();}],['Vista esterna',()=>{view=BENCH.sv.view==='cockpit'?'chase':'cockpit';applyView();}],
    ['Senza ombre',()=>{sun.castShadow=false;}],['Senza bagliore',()=>{QG.noBloom=1;}],['Senza fasci di luce',()=>{BENCH.sv.vt=QG.volT;QG.volT=-1;}],
    ['Tutto ridotto insieme',()=>{QG.noMir=1;renderer.setPixelRatio(AUTOQ.base*AUTOQ.sc*0.5);renderer.setSize(innerWidth,innerHeight);camera.far=600;camera.updateProjectionMatrix();QG.propD=150;}]],
  restore(){const s=this.sv;sun.castShadow=s.sh;QG.noBloom=0;if(s.vt!==undefined){QG.volT=s.vt;delete s.vt;}if(s.lvl!==undefined){AUTOQ.lvl=s.lvl;delete s.lvl;AUTOQ.apply();}QG.noMir=0;renderer.setPixelRatio(s.pr);renderer.setSize(innerWidth,innerHeight);camera.far=s.far;camera.updateProjectionMatrix();QG.propD=s.pd;if(view!==s.view){view=s.view;applyView();}if(typeof ckLayout==='function'&&CKO.on)ckLayout();},
  start(){this.wm=0;this.pt=null;PT.on=false;this.sv={sh:sun.castShadow,pr:renderer.getPixelRatio(),far:camera.far,pd:QG.propD,view};this.on=true;this.want=false;this.k=-1;this.res=[];this.t=-3;this.ms=[];this.cpu=[];
    },
  frame(now){
    // (v190) attesa del caricamento in sottofondo al massimo 30 s (sui computer lenti poteva non finire mai: l'auto restava ferma senza spiegazioni)
    if(this.want&&started&&!paused&&menu.style.display==='none'&&!(NWT&&NWT.loading)){pl.vx=0;pl.vy=0;if(!this.w0)this.w0=now;const el=(now-this.w0)/1000,pend=NWT?NWT.pending():0;
      if(pend===0||el>30){this.w0=0;this.start();}else{pl.navMsg='Prova prestazioni: finisco di caricare la zona · parte tra al massimo '+Math.ceil(30-el)+' s · l\'auto resta ferma apposta';pl.navMsgT=1;}}
    if(!this.on)return;
    pl.vx=0;pl.vy=0;pl.r=0;if(paused||!started){this.stop(true);return;}
    const d=this.last?now-this.last:0;this.last=now;if(!d)return;if(d>1500&&this.k>=0){this.t=0;this.ms=[];this.cpu=[];this.stall=(this.stall||0)+1;return;}this.t+=d/1000;
    pl.navMsg=this.k<0?'Prova prestazioni: si parte tra '+Math.max(1,Math.ceil(-this.t))+' s · l\'auto resta ferma apposta':'Prova prestazioni '+(this.k+1)+'/'+this.CF.length+' · '+this.CF[this.k][0]+' · ancora '+Math.max(1,Math.ceil(5*(this.CF.length-this.k)-this.t))+' s';pl.navMsgT=1;
    if(this.k===0&&this.t>2&&!PT.on&&!this.pt)PT.start();if(this.k>=0&&this.t>2){this.ms.push(d);if(PERF.cpu.length)this.cpu.push(PERF.cpu[PERF.cpu.length-1]);}
    if(this.t>=5||(this.k<0&&this.t>=0)){
      if(this.k===0&&PT.on)this.pt=PT.stop();if(this.k>=0){const T=this.ms.slice().sort((a,b)=>a-b),med=T[T.length>>1]||0,c=this.cpu.reduce((a,b)=>a+b,0)/Math.max(1,this.cpu.length);this.res.push([this.CF[this.k][0]+(this.stall?' *':''),med?1000/med:0,c,med,renderer.info.render.calls,renderer.info.render.triangles]);this.restore();}
      this.k++;this.t=0;this.ms=[];this.cpu=[];this.stall=0;if(this.k>=this.CF.length){this.stop(false);return;}
      try{this.CF[this.k][1]();}catch(e){console.warn('prova',e);}}},
  stop(abort){pl.navMsg=abort?'Prova prestazioni interrotta':'Prova prestazioni finita';pl.navMsgT=3;if(this.k>=0&&this.k<this.CF.length)this.restore();this.on=false;this.last=0;if(abort)return;this.show();},
  show(){let o=document.getElementById('benchOv');if(!o){o=document.createElement('div');o.id='benchOv';document.body.appendChild(o);}
    let gpu='?';try{const gl=renderer.getContext(),x=gl.getExtension('WEBGL_debug_renderer_info');gpu=(x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)).replace(/ANGLE \(|\)$/g,'');}catch(e){}
    const b=this.res[0]||[0,1],rows=this.res.map(r=>'<tr><td>'+r[0]+'</td><td><b>'+r[1].toFixed(1)+'</b></td><td>'+(r[1]/Math.max(0.01,b[1])).toFixed(1)+'×</td><td>'+r[2].toFixed(1)+' ms</td><td>'+r[3].toFixed(0)+' ms</td><td>'+(r[3]>22&&r[2]<r[3]*0.6?'scheda video':r[3]>22?'processore':'ok')+'</td></tr>').join('');
    // (v232) effetti singoli in ordine di peso: quanti ms per fotogramma si risparmiano togliendoli (le prove combinate restano fuori)
    const one=this.res.slice(1).filter(r=>!/^(Tutto|Qualità|Vista esterna)/.test(r[0])).map(r=>[r[0].replace(/^Senza /,'').replace(/^Risoluzione al 50%/,'risoluzione piena').replace(/^Vista a 600 m/,'vista lontana'),b[3]-r[3]]).sort((x,y)=>y[1]-x[1]);
    const wt=one.length?'<h4 style="margin:12px 0 4px">Effetti in ordine di peso (ms per fotogramma risparmiati togliendoli)</h4><table class="pt">'+one.map(r=>'<tr><td>'+r[0]+'</td><td><b>'+(r[1]>0?r[1].toFixed(1):'≈0')+' ms</b></td></tr>').join('')+'</table>':'';
    const cv=renderer.domElement;o.innerHTML='<div class="bb"><h3>Prova prestazioni</h3><div class="bi">'+gpu+'<br>'+cv.width+'×'+cv.height+' · '+((document.querySelector('footer')||{}).textContent||'').split(' ·')[0]+' · mondo '+(ULTRA?'ultraleggero':LIGHT?'leggero':'completo')+' · qualità '+QG.q+' · livello auto '+AUTOQ.lvl+'/'+(AUTOQ.STEPS.length-1)+' · stile '+(PAINT?'dipinto':'realistico')+' · '+(navigator.hardwareConcurrency||'?')+' processori · '+(navigator.deviceMemory?navigator.deviceMemory+' GB':'')+'</div><table><tr><th>Configurazione</th><th>fps</th><th>rispetto a ora</th><th>processore</th><th>fotogramma</th><th>limite</th></tr>'+rows+'</table>'+wt+(this.pt&&this.pt.length?'<h4 style="margin:12px 0 4px">Dove va il tempo del processore («Com\'è ora», ms per fotogramma)</h4><table class="pt">'+this.pt.filter(r=>r[1]>=0.05).map(r=>'<tr><td>'+r[0]+'</td><td><b>'+r[1].toFixed(1)+' ms</b></td><td style="text-align:left"><i style="display:inline-block;height:9px;border-radius:4px;background:#e8794a;width:'+Math.min(220,r[1]*4).toFixed(0)+'px"></i></td></tr>').join('')+'</table>':'')+'<div class="bn">* = all\'avvio di questa prova il gioco si è bloccato per più di 1,5 s (di solito per preparare i materiali): quel blocco non è contato.<br>Fai uno screenshot di questa tabella e mandalo a chi sviluppa il gioco.</div><button id="benchX">Chiudi</button></div>';
    o.style.display='flex';document.getElementById('benchX').onclick=()=>{o.style.display='none';};}};
window.__bench=BENCH;window.__PT=PT;
// (v237) gocce sul parabrezza dell'abitacolo 3D (tela in 06): coordinate in metri sul vetro (z di lato, s dal basso verso l'alto)
function wrainTick(R,dt,th,W){const v=Math.abs(pl.vx),D=R.d,hw=R.hw,ul=R.ul,c=R.cv,g=R.g;
  for(let i=0,n=Math.min(30,dt*(50+v*1.6)*RK);i<n;i++)if(D.length<260)D.push({z:(_rnd()*2-1)*hw,s:_rnd()*ul,r:0.004+_rnd()*0.009});
  for(const p of D){if(v>8){p.s+=v*dt*0.012*(1+p.r*60);p.z+=p.z*dt*v*0.004;}else if(p.r>0.009)p.s-=dt*0.05;}
  const a0=Math.min(R.th0,th),a1=Math.max(R.th0,th);R.th0=th;
  if(a1-a0>0.001)for(let i=D.length-1;i>=0;i--){const p=D[i];for(const w of W){const dz=p.z-w.piv.z,ds=p.s,a=Math.atan2(ds,dz),r=Math.hypot(dz,ds);if(r<0.6&&a>=a0-0.04&&a<=a1+0.04){D.splice(i,1);break;}}}
  for(let i=D.length-1;i>=0;i--){const p=D[i];if(p.s>ul||p.s<-0.02||Math.abs(p.z)>hw)D.splice(i,1);}
  g.clearRect(0,0,c.width,c.height);const kx=c.width/(2*hw),ky=c.height/ul;
  for(const p of D){const x=(hw-p.z)*kx,y=c.height-p.s*ky,r=Math.max(1.2,p.r*kx),e=v>8?1.5:1;g.fillStyle='rgba(225,232,240,0.38)';g.beginPath();g.ellipse(x,y,r,r*e,0,0,7);g.fill();g.fillStyle='rgba(255,255,255,0.6)';g.fillRect(x-r*0.35,y-r*0.5*e,Math.max(1,r*0.4),Math.max(1,r*0.4));}
  R.tex.needsUpdate=true;}
// pioggia sul parabrezza (abitacoli fotografici): gocce che si posano, scorrono col vento della corsa e il tergicristallo che le spazza.
// Il disegno sta sotto la foto dell'abitacolo, quindi si vede solo attraverso i vetri
const RAINW={cv:null,g:null,spr:null,d:[],a:-1.3,dir:1,
  tick(dt){const on=CKO.on&&WX==='rain'&&started&&!pl.ended&&!PHOTO.on;
    if(!this.cv){if(!on)return;const c=document.createElement('canvas');c.id='ckRain';c.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none';const ov=document.getElementById('ckOv');ov.insertBefore(c,ov.firstChild);this.cv=c;this.g=c.getContext('2d');
      const sp=document.createElement('canvas');sp.width=sp.height=32;const q=sp.getContext('2d'),gr=q.createRadialGradient(13,12,1,16,16,15);gr.addColorStop(0,'rgba(255,255,255,.72)');gr.addColorStop(0.45,'rgba(210,220,230,.26)');gr.addColorStop(0.85,'rgba(20,25,30,.4)');gr.addColorStop(1,'rgba(20,25,30,0)');q.fillStyle=gr;q.beginPath();q.arc(16,16,15,0,7);q.fill();this.spr=sp;}
    const c=this.cv;if(!on){if(c.style.display!=='none'){c.style.display='none';this.d.length=0;}return;}if(c.style.display==='none')c.style.display='block';
    const W=Math.round(innerWidth/2),H=Math.round(innerHeight/2);if(c.width!==W||c.height!==H){c.width=W;c.height=H;}
    const v=Math.abs(pl.vx),D=this.d;for(let i=0,n=Math.min(40,dt*(70+v*2));i<n;i++)if(D.length<380)D.push({x:Math.random()*W,y:Math.random()*H*0.8,r:1.2+Math.random()*3.2,s:0});
    const cx=W/2;for(const p of D){if(v>7){p.x+=(p.x-cx)/W*v*1.6*dt*10;p.y-=v*dt*(2.2+p.r*0.6);}else{p.s+=dt;if(p.r>3)p.y+=dt*(6+p.r*4);}}
    // tergicristallo: va avanti e indietro (più veloce con la pioggia forte), pulisce lo spicchio che attraversa
    const a0=this.a;if(pl.wipM!=='off')this.a+=this.dir*dt*3.1;if(this.a>1.3){this.a=1.3;this.dir=-1;}if(this.a<-1.3){this.a=-1.3;this.dir=1;}
    const px=W*0.5,py=H*1.08,lo=Math.min(a0,this.a),hi=Math.max(a0,this.a),L=H*1.0;
    for(let i=D.length-1;i>=0;i--){const p=D[i],ang=Math.atan2(p.x-px,py-p.y),dd=Math.hypot(p.x-px,py-p.y);if((ang>=lo-0.03&&ang<=hi+0.03&&dd<L)||p.y<-10||p.x<-10||p.x>W+10||p.y>H+10)D.splice(i,1);}
    const g=this.g;g.clearRect(0,0,W,H);for(const p of D){const r=p.r*(v>7?1:1);g.drawImage(this.spr,p.x-r,p.y-r*(v>7?1.25:1),r*2,r*2*(v>7?1.25:1));}
    g.strokeStyle='rgba(12,12,14,.92)';g.lineWidth=Math.max(3,H*0.012);g.lineCap='round';g.beginPath();g.moveTo(px+Math.sin(this.a)*H*0.15,py-Math.cos(this.a)*H*0.15);g.lineTo(px+Math.sin(this.a)*L,py-Math.cos(this.a)*L);g.stroke();}};
// (v219) in abitacolo con la pioggia: gocce che tamburellano sul tetto (fruscio cupo e colpetti) e il tergicristallo che va e viene (fruscio e tonfo a fine corsa)
const CABS={g:null,src:null,t:0,ph:0,lastS:0,
  tick(dt){if(!AC)return;const inCab=view==='cockpit'&&started&&!pl.ended&&!PHOTO.on&&!document.body.classList.contains('cine'),k=inCab&&!TUNL.in?RK:0;
    if(k>0.05&&!this.src){const b=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=b.getChannelData(0);let q=0;for(let i=0;i<d.length;i++){q=0.92*q+0.08*(Math.random()*2-1);d[i]=q*3;}
      this.src=AC.createBufferSource();this.src.buffer=b;this.src.loop=true;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=900;this.g=AC.createGain();this.g.gain.value=0;this.src.connect(f).connect(this.g).connect(ACOUT());this.src.start();}
    if(this.g)this.g.gain.setTargetAtTime(0.05*k*(1+Math.min(1,Math.abs(pl.vx)/30)*0.4),AC.currentTime,0.4);
    if(this.src&&k<=0.01&&this.g&&this.g.gain.value<0.002){try{this.src.stop();}catch(e){}this.src=null;this.g=null;}
    if(k<=0.05)return;
    // colpetti delle gocce più grosse sul tetto
    this.t-=dt;if(this.t<=0){this.t=0.02+Math.random()*0.12/k;const t0=AC.currentTime,o=AC.createBufferSource(),n=Math.floor(AC.sampleRate*0.03),b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/(n*0.12));o.buffer=b;
      const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=1200+Math.random()*1800;f.Q.value=1.2;const g=AC.createGain();g.gain.value=(0.02+Math.random()*0.03)*k;o.connect(f).connect(g).connect(ACOUT());o.start(t0);}
    // tergicristallo: un passaggio ogni ~1,6 s (più spesso con la pioggia forte)
    if(WX!=='rain')return;this.ph+=dt*(0.55+0.35*k);const s=Math.floor(this.ph*2);if(s!==this.lastS){this.lastS=s;const t0=AC.currentTime,dur=0.5;
      const o=AC.createBufferSource(),n=Math.floor(AC.sampleRate*dur),b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++){const u=i/n;d[i]=(Math.random()*2-1)*Math.sin(Math.PI*u)*0.8;}o.buffer=b;
      const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=2400;f.Q.value=0.8;const g=AC.createGain();g.gain.value=0.028;o.connect(f).connect(g).connect(ACOUT());o.start(t0);
      const th=AC.createOscillator(),tg=AC.createGain();th.type='sine';th.frequency.setValueAtTime(140,t0+dur);th.frequency.exponentialRampToValueAtTime(70,t0+dur+0.08);tg.gain.setValueAtTime(0.0001,t0);tg.gain.setValueAtTime(0.05,t0+dur);tg.gain.exponentialRampToValueAtTime(0.0005,t0+dur+0.12);th.connect(tg).connect(ACOUT());th.start(t0);th.stop(t0+dur+0.15);}}};
// sensazione di velocità: tremolio della visuale e sfocatura ai bordi, entrambi crescono oltre i 90 km/h
const SFX={b:-1,el:null,ox:0,oy:0};
function speedFx(dt){const v=Math.abs(pl.vx),on=started&&!PHOTO.on&&!pl.ended&&!CINE.intro&&!document.body.classList.contains('cine')&&!HOME.mode;
  const k=on?Math.max(0,Math.min(1,(v-13)/24)):0,kb=on?Math.max(0,Math.min(1,(v-22)/22)):0;   /* vibrazione da 50 km/h, sfocatura ai bordi da 80 */
  if(CFG.shake!==false&&k>0&&!pl.air){const t=simT,a=k*(view==='cockpit'?0.003:0.0022)*(pl.surfR==='asphalt'||!pl.surfR?1:1.8);
    const nx=Math.sin(t*9.3)*0.6+Math.sin(t*15.7+1.1)*0.4,ny=Math.sin(t*11.1+0.4)*0.6+Math.sin(t*19.3)*0.4;camera.rotateX(a*ny);camera.rotateY(a*nx*0.7);
    const ov=document.getElementById('ckOv');if(ov&&CKO.on){const px=Math.round(nx*k*1.6*10)/10,py=Math.round(ny*k*1.6*10)/10;if(px!==SFX.ox||py!==SFX.oy){SFX.ox=px;SFX.oy=py;ov.style.transform='translate('+px+'px,'+py+'px)';}}}
  else if(SFX.ox||SFX.oy){SFX.ox=SFX.oy=0;const ov=document.getElementById('ckOv');if(ov)ov.style.transform='';}
  const bl=(CFG.blur??!document.body.classList.contains('mob'))?Math.round(kb*kb*5):0;
  if(bl!==SFX.b){SFX.b=bl;const e=SFX.el||(SFX.el=document.getElementById('spdBlur'));if(e){e.style.display=bl?'block':'none';e.style.backdropFilter=e.style.webkitBackdropFilter=bl?'blur('+bl+'px)':'';}}}
function camKick(v){CAMS.vy-=v*2.2;}
function updateCamera(dt){
  const m=pl.mesh,S=pl.susp;if(pl.wat){const W=pl.wat;m.position.set(pl.x,W.y,pl.z);m.rotation.set(W.roll,pl.h,W.pitch);m.updateMatrixWorld();}else if(pl.flip){const F=pl.flip;m.position.set(pl.x,pl.terrH+Math.abs(Math.sin(F.phi))*pl.T.W*0.45+Math.max(0,-Math.cos(F.phi))*pl.T.H*0.85,pl.z);m.rotation.set(F.phi,pl.h,0);}else{m.position.set(pl.x,(pl.yb??pl.terrH)+S.h,pl.z);m.rotation.set(S.r+pl.slopeR,pl.h,S.p+pl.slopeP+(pl.air?Math.max(-0.12,Math.min(0.12,-(pl.vb||0)*0.012)):0));}m.updateMatrixWorld();
  pl.ck.spin.rotation.x=pl.delta*pl.P.ratio;if(m.userData.steerW)m.userData.steerW.rotation.x=pl.delta*pl.P.ratio;
  // con l'abitacolo fotografico si vede solo la foto: niente cofano 3D dal parabrezza (le luci restano accese)
  {const hid=CKO.on||(view==='cockpit'&&roadV&&!PHOTO.on);   /* anche nella vista strada l'auto non si disegna: solo la strada davanti */
  if(pl.mesh&&pl.mesh.userData.ckHid!==hid){pl.mesh.userData.ckHid=hid;pl.mesh.traverse(o=>{if(o.isMesh||o.isSprite||o.isPoints||o.isLine)o.layers.set(hid?1:0);});}}
  // di notte l'abitacolo si oscura seguendo la luce esterna; quadro strumenti e schermo restano accesi
  if(CKO.on){const lum=Math.max(0.1,Math.min(1,sun.intensity/1.6*0.75+hemiL.intensity/0.62*0.35)),dk=1-Math.min(1,(lum-0.1)/0.75);if(Math.abs(dk-(CKO.dark||0))>0.01){CKO.dark=dk;const f='brightness('+(1-0.86*dk).toFixed(3)+') saturate('+(1-0.4*dk).toFixed(3)+')';document.getElementById('ckImg').style.filter=f;const w=document.getElementById('ckWheel');if(w)w.style.filter=f;
    // bagliore del quadro strumenti (anche sulle auto senza lancette disegnate)
    let gl=document.getElementById('ckGlow');if(!gl){gl=document.createElement('div');gl.id='ckGlow';gl.style.cssText='position:absolute;pointer-events:none;border-radius:50%;mix-blend-mode:screen;background:radial-gradient(closest-side,rgba(255,226,180,.55),rgba(255,210,150,.22) 60%,rgba(255,210,150,0));';const ov=document.getElementById('ckOv');ov.insertBefore(gl,document.getElementById('ckWheel'));}
    const C=CKO.cfg,cc=C.g?[C.g.reduce((a,q)=>a+q[0],0)/C.g.length,C.g.reduce((a,q)=>a+q[1],0)/C.g.length]:C.spd||[512,330],rx=C.g?Math.max(60,(Math.max(...C.g.map(q=>q[0]))-Math.min(...C.g.map(q=>q[0])))/2+C.g[0][2]*1.6):70,ry=rx*0.55;
    Object.assign(gl.style,{left:(CKO.l+(cc[0]-rx)*CKO.s)+'px',top:(CKO.t+(cc[1]-ry)*CKO.s)+'px',width:(2*rx*CKO.s)+'px',height:(2*ry*CKO.s)+'px',opacity:(0.22*dk).toFixed(3),display:dk>0.05?'block':'none'});}}
  if(CKO.on&&CKO.cfg.g)ckNeedles();
  // volante: segue lo sterzo con una piccola inerzia a molla (solo effetto visivo, lo sterzo vero non cambia)
  if(CKO.on&&CKO.cfg.wheel){const Wh=CKO.cfg.wheel,tg=pl.delta*pl.P.ratio,h=Math.min(dt,0.05),w0=20,z=0.82;if(CKO.thv==null||!isFinite(CKO.thv)){CKO.thv=tg;CKO.thw=0;}
    for(let i=0,n=Math.ceil(h/0.008),hh=h/Math.max(1,n);i<n;i++){const a=w0*w0*(tg-CKO.thv)-2*z*w0*CKO.thw;CKO.thw+=a*hh;CKO.thv+=CKO.thw*hh;}
    const th=CKO.thv,c=Math.cos(th),sn=Math.sin(th),k=Wh.a&&Wh.b?Wh.a/Wh.b:1;if(Math.abs(th-(CKO.th??99))>0.0004){CKO.th=th;document.getElementById('ckWheel').style.transform='matrix('+c+','+sn/k+','+(-sn*k)+','+c+',0,0)';}}
  if(pl.ck.wipers.length){const on=pl.wipM==='on'||(pl.wipM!=='off'&&WX==='rain');   /* (v265) tasto 4: automatici / accesi / spenti */pl.wipT=(pl.wipT||0)+(on?dt:0);const th=on?(1-Math.cos(pl.wipT*Math.PI*1.25))/2*1.35:0;
    {const R=pl.ck.wrain;if(R){const vis=WX==='rain'&&view==='cockpit'&&!CKO.on;R.mesh.visible=vis;if(vis)wrainTick(R,dt,th,pl.ck.wipers);else if(R.d.length)R.d.length=0;}}
    pl.ck.wipers.forEach(w=>{const dir=new THREE.Vector3(0,0,1).multiplyScalar(Math.cos(th)).add(w.u.clone().multiplyScalar(Math.sin(th)));w.bl.position.copy(w.piv).addScaledVector(dir,0.29);w.bl.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0),dir);w.bl.visible=on||true;});}
  {const f=new THREE.Vector3(Math.cos(pl.h),0,-Math.sin(pl.h)),pf=new THREE.Vector3(pl.clipXf,0,0),pr=new THREE.Vector3(pl.clipXr,0,0);m.localToWorld(pf);m.localToWorld(pr);
   pl.clipPlanes[0].setFromNormalAndCoplanarPoint(f,pf);pl.clipPlanes[1].setFromNormalAndCoplanarPoint(f.clone().negate(),pr);}
  {const v=Math.abs(pl.vx),base=view==='cockpit'?72:58,tf=base+Math.min(view==='cockpit'?12:15,v*0.12+Math.max(0,v-14)*0.26);if(Math.abs(camera.fov-tf)>0.05){camera.fov+=(tf-camera.fov)*Math.min(1,dt*2);camera.updateProjectionMatrix();}}
  // ruote anteriori sterzanti
  const w=m.userData.wheels;w[0].rotation.y=w[1].rotation.y=-pl.delta;
  if(m.userData.glb){const rel=Math.max(-0.06,Math.min(pl.P.truck?0.17:0.13,(pl.yb??pl.terrH)-pl.terrH));for(const q of w){if(q.userData.y0==null)q.userData.y0=q.position.y;q.position.y=q.userData.y0-rel;}}
  if(m.userData.glb){const a=(pl.lockF?0:pl.vx+(pl.spinW||0)*Math.sign(pl.vx||1)*3)*dt/(pl.T.wr||0.31);for(let i=0;i<w.length;i++){const sp=w[i].children[0];if(sp&&sp.name==='WSPIN')sp.rotation.z-=a;}}
  // auto ribaltata: l'abitacolo-foto non può capovolgersi, quindi si passa alla vista esterna e si rientra quando l'auto è di nuovo sulle ruote
  {const up=m.matrixWorld.elements[5]-(pl.wat&&pl.wat.y<pl.wat.lv-0.8?1:0);if(view==='cockpit'&&pl.flip&&up<0.3&&!PHOTO.on){pl.autoOut=true;pl.autoOutT=0;view='chase';applyView();}
   else if(pl.autoOut&&view==='chase'){if(up>0.96&&!pl.flip){pl.autoOutT=(pl.autoOutT||0)+dt;if(pl.autoOutT>1.2){pl.autoOut=false;view='cockpit';applyView();}}else pl.autoOutT=0;}}
  if(view==='cockpit'){
    // sedile un filo più alto (7 cm) e sguardo che segue il profilo della strada davanti, come fa chi guida: a inizio salita o su un dosso guarda dove va la strada
    tmpV.copy(pl.ck.eye);tmpV.y+=0.07;{const lb=Math.max(0,Math.min(1,(Math.abs(LOOK.yaw)-1.2)/1.6));if(lb>0){tmpV.z-=Math.sign(pl.ck.eye.z||1)*0.5*lb;tmpV.y+=0.14*lb;tmpV.x+=0.12*lb;}}   /* guardando dietro ci si gira sul sedile, verso il centro dell'auto */
    m.localToWorld(tmpV);camera.position.copy(tmpV);
    const look=new THREE.Vector3(pl.ck.eye.x+10,pl.ck.eye.y-1.5,pl.ck.eye.z);m.localToWorld(look);
    const q0=camera.quaternion.clone();camera.lookAt(look);
    camera.rotateZ(-((pl.susp?pl.susp.r:0)+(pl.slopeR||0)));
    {let tg=-0.012;if(NW&&NW.H&&!pl.air){const ch=Math.cos(pl.h),sh=Math.sin(pl.h),d=Math.max(14,Math.min(34,Math.abs(pl.vx)*1.6+12)),hA=NW.H(pl.x+ch*d,pl.z-sh*d);
        if(isFinite(hA))tg+=Math.max(-0.1,Math.min(0.1,(Math.atan2(hA-(pl.terrH||0),d)-(pl.slopeP||0))*0.75));}
      pl.ckPitch=(pl.ckPitch??tg)+(tg-(pl.ckPitch??tg))*Math.min(1,dt*2.5);camera.rotateX(pl.ckPitch);}
    camFov(roadV?66:pl.ck&&pl.ck.model?60:72,7,dt);
    // la testa segue un poco il volante (solo quello che fa chi guida, niente anticipo automatico)
    {const v=Math.abs(pl.vx),st=pl.steerIn||0;let yw=-st*(0.16+0.1*Math.max(0,1-v/25))*Math.min(1,Math.max(0,(v-0.5)/4));   /* da fermi la testa non segue il volante: girando lo sterzo la vista non si muove */
      /* (v225) tolta la rotazione verso la svolta del navigatore: sembrava che l'auto sterzasse da sola prima della curva */
      yw=Math.max(-0.32,Math.min(0.32,yw));pl.ckYaw=(pl.ckYaw??0)+(yw-(pl.ckYaw??0))*Math.min(1,dt*2.2);if(Math.abs(pl.ckYaw)>1e-4)camera.rotateOnWorldAxis(new THREE.Vector3(0,1,0),pl.ckYaw);}
    // guardarsi attorno (levetta destra o tasti): oltre pochi gradi la foto dell'abitacolo lascia il posto all'abitacolo 3D, che si può guardare da ogni lato
    {lookStep(dt);if(Math.abs(LOOK.yaw)>1e-3)camera.rotateOnWorldAxis(_upY,LOOK.yaw);if(Math.abs(LOOK.pitch)>1e-3)camera.rotateX(LOOK.pitch);
      const fr=Math.abs(LOOK.yaw)>0.09||Math.abs(LOOK.pitch)>0.07,bk=Math.abs(LOOK.yaw)<0.04&&Math.abs(LOOK.pitch)<0.03;if(CKIMG[selKey]&&!roadV&&((fr&&!LOOK.free)||(bk&&LOOK.free))){LOOK.free=fr;ckRestore();ckOverlay();}}
    if(pl.camInit)camera.quaternion.copy(q0.slerp(camera.quaternion,1-Math.exp(-dt*18)));pl.camInit=true;
    {const v=Math.abs(pl.vx);if(v>5&&!pl.air){const amp=Math.min(0.0032,v*v*0.0000032)*(pl.surfR==='asphalt'||!pl.surfR?1:2.6),t=simT;camera.rotateZ(amp*(Math.sin(t*37)+Math.sin(t*61+1.3))*0.5);camera.rotateX(amp*0.6*(Math.sin(t*43+0.7)+Math.sin(t*71))*0.5);}}
  } else {
    // in retromarcia la telecamera gira attorno all'auto e la inquadra dal davanti
    pl.camRev=(pl.camRev||0)+((pl.sel==='R'&&!pl.flip?1:0)-(pl.camRev||0))*Math.min(1,dt*2.2);orbUpdate(dt);{const tg=pl.vx>3&&!pl.flip?Math.max(-0.3,Math.min(0.3,(pl.r||0)*0.42)):0;pl.camLead=(pl.camLead||0)+(tg-(pl.camLead||0))*Math.min(1,dt*1.6);}
    lookStep(dt);if(LOOK.free){LOOK.free=false;}
    const ang=pl.h+Math.PI*(pl.camRev<0.5?2*pl.camRev*pl.camRev:1-2*(1-pl.camRev)**2)+ORB.yaw*ORB.w+pl.camLead*(1-ORB.w)*(1-pl.camRev)-LOOK.yaw;   /* levetta destra: la telecamera gira attorno all'auto */
    const ch=Math.cos(ang),sh=Math.sin(ang);
    let cd=((pl.T.camL||pl.T.L)+3.6)*ORB.zoom;   /* telecamera un po' più vicina e più bassa: da lontano e dall'alto tutto sembra più lento */const cd0=cd;if(NWT&&pl.x>6000){// la telecamera non entra nei palazzi: si avvicina all'auto
      for(let d=1.5;d<=cd;d+=0.75){const x=pl.x-ch*d,z=pl.z+sh*d;let hit=false;for(const o of NWT.segQ(x,z)){const ex=o[2]-o[0],ez=o[3]-o[1],l2=ex*ex+ez*ez;if(l2<1)continue;let t=((x-o[0])*ex+(z-o[1])*ez)/l2;t=t<0?0:t>1?1:t;if(Math.hypot(x-o[0]-ex*t,z-o[1]-ez*t)<0.6){hit=true;break;}}if(hit){cd=Math.max(1.5,d-0.8);break;}}}
    const el=ORB.pitch*ORB.w,ce=Math.cos(el),hz=cd*ce,hy=(pl.T.camH||(2.6+pl.T.H*0.5))*0.86*Math.min(1.6,Math.max(0.7,ORB.zoom))*(1-0.6*Math.min(1,Math.abs(el)*2))+cd*Math.sin(el);
    // telecamera "con peso": arretra quando l'auto spinge, si avvicina in frenata, scivola verso l'esterno in curva e molleggia sui colpi
    {const C=CAMS,k=Math.min(1,dt*2.2);C.ax+=((pl.ax||0)-C.ax)*k;C.ay+=((pl.ay||0)-C.ay)*Math.min(1,dt*1.6);C.vy+=(-38*C.y-4.2*C.vy)*dt;C.y+=C.vy*dt;}
    const hz2=hz*(1+Math.max(-0.08,Math.min(0.1,CAMS.ax*0.011))),lat=-Math.max(-0.9,Math.min(0.9,CAMS.ay*0.07))*(1-ORB.w);
    {const cx=pl.x-ch*hz2+sh*lat,cz=pl.z+sh*hz2+ch*lat,gh=NW&&NW.H?NW.H(cx,cz):pl.terrH;pl.camGH=isFinite(gh)?gh:pl.terrH;}   /* il terreno sotto la telecamera: girando attorno all'auto in pendenza non si finisce sotto terra */
    tmpV.set(pl.x-ch*hz2+sh*lat,Math.max(pl.terrH+0.6,pl.camGH+0.8,(pl.yb??pl.terrH)+hy+CAMS.y,pl.wat?pl.wat.lv+1.6:-1e9),pl.z+sh*hz2+ch*lat);camera.position.lerp(tmpV,cd<cd0-0.1||ORB.w>0.05?1-Math.exp(-dt*14):1-Math.exp(-dt*6));
    if(NW&&NW.H){const gh=NW.H(camera.position.x,camera.position.z);if(isFinite(gh)&&camera.position.y<gh+0.5)camera.position.y=gh+0.5;}
    if(window.__camCeil){const cc=__camCeil(camera.position.x,camera.position.z,pl.yb??pl.terrH)??__camCeil(pl.x,pl.z,pl.yb??pl.terrH);if(cc!=null&&camera.position.y>cc)camera.position.y=cc;}   // (v225) sotto terra la telecamera resta sotto il soffitto
    // si guarda più avanti quando si va veloci e verso l'interno della curva: la strada si legge prima
    {const v=Math.abs(pl.vx),fd=5+Math.min(13,Math.max(0,v-6)*0.45)*(1-pl.camRev),la=pl.h+Math.max(-0.35,Math.min(0.35,(pl.r||0)*0.5))*(1-pl.camRev),lx=pl.x+Math.cos(la)*fd,ly=(pl.yb??pl.terrH)+1.1+Math.sin(pl.slopeP)*fd,lz=pl.z-Math.sin(la)*fd,w=ORB.w;
      pl.lookS=pl.lookS||new THREE.Vector3(lx,ly,lz);pl.lookS.lerp(tmpV.set(lx,ly,lz),Math.min(1,dt*4));camLook.set(pl.lookS.x+(pl.x-pl.lookS.x)*w,pl.lookS.y+(pl.terrH+0.9-pl.lookS.y)*w,pl.lookS.z+(pl.z-pl.lookS.z)*w);}camera.lookAt(camLook);
    camFov(58,14,dt);
  }
  speedFx(dt);
  const ud=m.userData;ud.tailM.emissiveIntensity=pl.brkIn>0.08?(pl.lights?3.4:2.6):(pl.lights?1.7:0.12);   /* (v265) posizioni dietro più visibili da fuori */ud.revM.emissiveIntensity=pl.sel==='R'?2.6:0;const HB=(pl.flash||(pl.high&&pl.lights))&&!pl.flip;ud.headM.emissiveIntensity=HB?6:pl.lights?3.4:0.15;if(headSpot){for(const S of[headSpot,headSpot2]){S.intensity=pl.lights||pl.flash?2.4:0;S.distance=48;S.angle=0.46;S.penumbra=0.5;}}
  highSpot.intensity=HB?4.2:0;
  if(headSpot){const ch=Math.cos(pl.h),sh=Math.sin(pl.h);{// faro agganciato all'auto: segue sempre muso, beccheggio e rollio
    // (v194) il faro resta figlio della scena e si sposta a mano: se stava dentro l'auto, quando l'auto viene nascosta (specchietti,
    // abitacolo fotografico) spariva dal conto delle luci, e ogni materiale in vista veniva ricompilato in una seconda versione
    const m=pl.mesh;if(headSpot.parent!==scene)scene.add(headSpot);if(headSpot.target.parent!==scene)scene.add(headSpot.target);headSpot.target.visible=true;   /* (v252) il bersaglio del faro veniva nascosto e tolto dalla scena con la città vecchia: restava fermo all'origine del mondo e il fascio puntava di lato, cambiando con la direzione */const fl=pl.flash?40:16;if(m){m.updateMatrixWorld();{const zz=pl.T.W/2-0.38;   /* (v266) un cono per faro, puntati più in basso: la luce cade sulla strada più vicino all'auto */
        for(const[S,z]of[[headSpot,zz],[headSpot2,-zz]]){if(S.parent!==scene)scene.add(S);if(S.target.parent!==scene)scene.add(S.target);S.target.visible=true;
          S.position.set(pl.T.L/2-0.35,1.15,z).applyMatrix4(m.matrixWorld);S.target.position.set(13,-1.5,z*1.6).applyMatrix4(m.matrixWorld);S.target.updateMatrixWorld();}}
      if(highSpot.intensity>0){if(highSpot.parent!==scene)scene.add(highSpot);if(highSpot.target.parent!==scene)scene.add(highSpot.target);highSpot.target.visible=true;highSpot.position.set(pl.T.L/2-0.3,1.3,0).applyMatrix4(m.matrixWorld);highSpot.target.position.set(60,-1.1,0).applyMatrix4(m.matrixWorld);highSpot.target.updateMatrixWorld();}}}}
  if(CINE.intro)CINE.introCam(dt);else if(POL.sc){POL.cam(dt);CINE.used=true;}else if(BELV.on){BELV.cam(dt);CINE.used=true;}else if(CINE.used){CINE.used=false;if(view!=='cockpit')camera.position.copy(tmpV);}
  if(window.__camFix){const f=window.__camFix;camera.position.set(pl.x+f[0],pl.terrH+f[1],pl.z+f[2]);camera.lookAt(pl.x,pl.terrH+0.7,pl.z);}
  // (v265) alone di fari e fanali visto da fuori: piccoli bagliori sulle lampade, solo dal lato verso cui guardano
  {const G=pl.mesh&&pl.mesh.userData.glowP;if(G){let S=pl.mesh.userData.glowS;if(!S){S=pl.mesh.userData.glowS=[];const tex=GLOWTEX();
      G.head.forEach(p=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color:0xfff2d8,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));s.position.copy(p);s.userData.k='h';pl.mesh.add(s);S.push(s);});
      G.tail.forEach(p=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color:0xff2a14,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));s.position.copy(p);s.userData.k='t';pl.mesh.add(s);S.push(s);});}
    const fx=Math.cos(pl.h),fz=-Math.sin(pl.h),cx=camera.position.x-pl.x,cz=camera.position.z-pl.z,cl=Math.hypot(cx,cz)||1,fd=(cx*fx+cz*fz)/cl,
      lit=pl.lights||pl.flash,HB=pl.flash||pl.high,brk=pl.brkIn>0.08,ud0=pl.mesh.userData;
    S.forEach((s,i)=>{const head=s.userData.k==='h',broken=head?ud0.heads&&ud0.heads.length&&ud0.heads.every(h=>!h.visible):false;
      let a=head?(lit?Math.max(0,fd)*(HB?1:0.7):0):((lit||brk)?Math.max(0,-fd)*(brk?1:0.55):0);if(view==='cockpit'||broken)a=0;
      s.material.opacity=a*(NIGHT>0.3?1:0.35);const sc=head?(HB?1.5:1.0):(brk?0.75:0.55);s.scale.set(sc,sc,1);s.visible=a>0.01;});}}
  if(sun.target.parent!==scene)scene.add(sun.target);sun.target.visible=true;   // (v252) come per il faro: il bersaglio del sole deve restare nella scena
  sun.position.set(pl.x+SUNOFF.x,pl.terrH+SUNOFF.y,pl.z+SUNOFF.z);sun.target.position.set(pl.x,pl.terrH,pl.z);shadowSnap();
}
// (v232) ombre stabili: l'area delle ombre si sposta a passi di un pixel della mappa (i bordi non "nuotano" guidando)
// e bias/normalBias seguono la dimensione reale di un pixel, che cambia con la qualità automatica (righe o ombre staccate)
const _shR=new THREE.Vector3(),_shU=new THREE.Vector3(),_shD=new THREE.Vector3(),_shT=new THREE.Vector3();
function shadowSnap(){if(!sun.castShadow)return;const c=sun.shadow.camera,tx=(c.right-c.left)/sun.shadow.mapSize.x;
  _shD.copy(SUNOFF).normalize();_shR.set(0,1,0).cross(_shD);if(_shR.lengthSq()<1e-6)_shR.set(1,0,0);_shR.normalize();_shU.copy(_shD).cross(_shR).normalize();
  const t=sun.target.position,a=t.dot(_shR),b=t.dot(_shU),da=Math.round(a/tx)*tx-a,db=Math.round(b/tx)*tx-b;
  _shT.copy(_shR).multiplyScalar(da).addScaledVector(_shU,db);t.add(_shT);sun.position.add(_shT);
  if(sun.__tx!==tx){sun.__tx=tx;sun.shadow.normalBias=tx*0.55;sun.shadow.bias=-0.00025;}}


// ================= RIPRESE: sfondo del menu (voli sulle città) e ripresa dall'alto all'inizio della guida =================
const CINE={shot:null,t:0,list:null,i:0,intro:null,used:false,env:false,
  shots(){if(this.list)return this.list;const L=[];if(NW&&NW.cities)NW.cities.forEach(c=>{if(c.wx!=null)L.push({cx:c.wx,cz:c.wz,r:Math.max(220,Math.min(560,(c.r1||300)*0.28)),big:(c.r1||0)>1500,n:c.n});});
    L.sort((a,b)=>b.r-a.r);this.list=L.slice(0,8).sort(()=>Math.random()-0.5);return this.list;},
  next(){const L=this.shots();if(!L.length){this.shot=null;return;}const s=L[this.i++%L.length],types=s.big?['orbit','orbitLow']:['orbit','fly','orbitLow'];this.shot=Object.assign({},s,{type:types[(Math.random()*types.length)|0],a0:Math.random()*6.283,dir:Math.random()<0.5?1:-1,dur:14});this.t=0;},
  // filmato iniziale (e sfondo del menu): Valdorna, la città più grande, con il tempo che corre dal giorno alla notte e tagli rapidi
  mkFilm(){if(!NW||!NW.cities||!NW.cities.length)return null;const C=NW.cities.find(c=>c.n==='Valdorna')||NW.cities.slice().sort((a,b)=>(b.r1||0)-(a.r1||0))[0];if(!C||C.wx==null)return null;
    const R0=Math.min(900,(C.r1||800)*0.55),S=[];for(const R of NW.roads){if(R.t||R.b||R.priv||R.c<4||R.c>7)continue;for(let i=2;i<R.N-3;i+=9){const x=R.X[i],z=R.Z[i];if(Math.hypot(x-C.wx,z-C.wz)>R0)continue;const dx=R.X[i+2]-x,dz=R.Z[i+2]-z,l=Math.hypot(dx,dz)||1;if(NW.nearJ(x,z,25))continue;S.push({x,z,dx:dx/l,dz:dz/l,w:R.w});}}
    for(let i=S.length-1;i>0;i--){const j=(Math.random()*(i+1))|0;[S[i],S[j]]=[S[j],S[i]];}
    return{C,S,i:0,k:0,shot:null,t:0,clk:6.2,envT:0};},
  menu(dt){if(!NW)return;const F=this.film||(this.film=this.mkFilm());if(!F)return;dt=Math.min(dt,0.05);
    // tempo accelerato: un giorno intero in circa 20 secondi
    if(!started){F.clk=(F.clk+dt*(CKINTRO.on?0.05:DRONE.on?0:1.25))%24;if(TIME!=='cycle'||!this.env){this.env=true;TIME='cycle';CLOCK=F.clk;applyEnv();}F.envT-=dt;if(F.envT<=0){F.envT=0.08;CLOCK=F.clk;applyEnv(true);}}
    if(DRONE.on){if(!started){F.clk=(F.clk+dt*0.08)%24;}if(DRONE.frame(dt)){const fe=document.getElementById('cineFade');if(fe)fe.style.opacity='0';return;}}
    if(CKINTRO.on&&F.S.length){if(!F.ck){F.ck=1;F.clk=6.1;F.shot=null;}
      if(!F.shot||F.t>F.shot.dur){F.shot={ty:'ck',r:F.S[F.i++%F.S.length],dur:9};F.t=0;F.dip=false;}const S=F.shot,r=S.r;F.t+=dt;this.used=true;if(!F.dip&&F.t>S.dur-0.5){F.dip=true;CKINTRO.dip();}
      const nx=-r.dz,nz=r.dx,o=Math.min(r.w/4,2.2),x=r.x+nx*o+r.dx*F.t*0.15,z=r.z+nz*o+r.dz*F.t*0.15,y=NW.H(x,z)+1.25,lx=x+r.dx*60,lz=z+r.dz*60;camera.position.set(x,y,z);camera.lookAt(lx,NW.H(lx,lz)+1.0,lz);
      if(Math.abs(camera.fov-62)>0.1){camera.fov=62;camera.updateProjectionMatrix();}sun.position.set(lx+SUNOFF.x,y+SUNOFF.y,lz+SUNOFF.z);sun.target.position.set(lx,y,lz);const fe=document.getElementById('cineFade');if(fe)fe.style.opacity='0';return;}
    if(F.ck){F.ck=0;F.shot=null;}
    if(!F.shot||F.t>F.shot.dur){const T=['track','crane','side','orbit','push','track','flyover','side','orbit'],ty=T[F.k++%T.length],road=F.S.length?F.S[F.i++%F.S.length]:null;
      F.shot={ty:(ty==='track'||ty==='side')&&!road?'orbit':ty,r:road,a0:Math.random()*6.283,dir:Math.random()<0.5?1:-1,dur:ty==='flyover'?3.6:2.6+Math.random()*0.9};F.t=0;}
    const S=F.shot,C=F.C;F.t+=dt;this.used=true;const u=Math.min(1,F.t/S.dur),e=u*u*(3-2*u),H=(x,z)=>NW.H(x,z),cx=C.wx,cz=C.wz,g0=H(cx,cz);let x,y,z,lx,ly,lz,fov=50;
    if(S.ty==='track'){const r=S.r,d=-25+u*100;x=r.x+r.dx*d;z=r.z+r.dz*d;y=H(x,z)+2.6;lx=x+r.dx*40;lz=z+r.dz*40;ly=H(lx,lz)+2.2;fov=58;}
    else if(S.ty==='side'){const r=S.r,nx=-r.dz,nz=r.dx,d=-35+u*70,o=r.w/2-0.8;x=r.x+r.dx*d+nx*o;z=r.z+r.dz*d+nz*o;y=H(x,z)+4;lx=x+r.dx*30+nx*13;lz=z+r.dz*30+nz*13;ly=y+3;fov=60;}
    else if(S.ty==='crane'){const a=S.a0+S.dir*u*0.5,r=140-e*20;x=cx+Math.cos(a)*r;z=cz+Math.sin(a)*r;y=Math.max(H(x,z)+6,g0+6+e*150);lx=cx;lz=cz;ly=g0+20+e*10;}
    else if(S.ty==='orbit'){const a=S.a0+S.dir*u*1.3,r=230;x=cx+Math.cos(a)*r;z=cz+Math.sin(a)*r;y=Math.max(H(x,z),g0)+75;lx=cx;lz=cz;ly=g0+30;}
    else if(S.ty==='push'){const a=S.a0,r=560-e*400;x=cx+Math.cos(a)*r;z=cz+Math.sin(a)*r;y=Math.max(H(x,z)+30,g0+60-e*25);lx=cx;lz=cz;ly=g0+25;fov=46;}
    else{const dx=Math.cos(S.a0),dz=Math.sin(S.a0),d=-380+u*760;x=cx+dx*d;z=cz+dz*d;y=g0+170;lx=x+dx*220;lz=z+dz*220;ly=g0+20;fov=55;}
    y=Math.max(y,H(x,z)+2);camera.position.set(x,y,z);camera.lookAt(lx,ly,lz);if(Math.abs(camera.fov-fov)>0.1){camera.fov=fov;camera.updateProjectionMatrix();}
    sun.position.set(lx+SUNOFF.x,ly+SUNOFF.y,lz+SUNOFF.z);sun.target.position.set(lx,ly,lz);
    const f=Math.max(0,Math.min(1,F.t/0.22,(S.dur-F.t)/0.18));const fe=document.getElementById('cineFade');if(fe)fe.style.opacity=(1-f).toFixed(3);},
  startIntro(){if(CFG.intro!==true||!pl.mesh)return;   // v180: l'intro della corsa è spenta salvo scelta esplicita
const ck=view==='cockpit';if(ck){view='chase';applyView();}
    this.intro={t:0,dur:6.4,ck,side:Math.random()<0.5?1:-1};document.body.classList.add('cine');
    // Guido e Gatto salgono in auto mentre la ripresa scende
    if(DRV&&DRV.board())this.intro.brd=true;
    const tt=document.getElementById('cineTitle');if(tt){const st=document.getElementById('selStart'),wx=document.getElementById('selWx'),tm=document.getElementById('selTime');
      tt.innerHTML='<div class="c1">'+pl.P.label+'</div><div class="c2">'+((NWT&&st&&st.value)?st.value+' · ':'')+'Repubblica di Valdovia</div><div class="c3">'+(tm?tm.selectedOptions[0].textContent:'')+(wx?' · '+wx.selectedOptions[0].textContent:'')+'</div>';}},
  introCam(dt){const I=this.intro;if(I.bt!=null)return this.boardCam(dt);I.t+=dt;const u=Math.min(1,I.t/I.dur),e=u<0.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2,cx=pl.x,cz=pl.z,cy=(pl.yb??pl.terrH);
    const a1=Math.atan2(tmpV.z-cz,tmpV.x-cx),r1=Math.hypot(tmpV.x-cx,tmpV.z-cz),h1=tmpV.y-cy,a0=a1+I.side*2.5,r0=110,h0=88;
    const a=a0+(a1-a0)*e,r=r0+(r1-r0)*e,h=h0+(h1-h0)*Math.pow(e,0.85);camera.position.set(cx+Math.cos(a)*r,cy+h,cz+Math.sin(a)*r);
    _cl.set(cx,cy+1,cz).lerp(camLook,e);camera.lookAt(_cl);if(u>=1){if(I.brd&&DRV&&DRV.go()){I.bt=0;I.cv=0;I.lk=_cl.clone();}else this.endIntro();}},
  // salita a bordo: la telecamera resta alle spalle dell'auto, un po' più alta, e segue Guido da un lato all'altro
  boardCam(dt){const I=this.intro;I.bt+=dt;const m=pl.mesh,G=DRV.g,hl=pl.T.L/2,k=1-Math.exp(-dt*1.8);
    I.cv+=(Math.max(-3.2,Math.min(3.2,G.v*1.1))-I.cv)*Math.min(1,dt*1.2);
    tmpV.set(-hl-4.1,2.35,I.cv);m.localToWorld(tmpV);tmpV.y=Math.max(tmpV.y,NW.H(tmpV.x,tmpV.z)+1.5);camera.position.lerp(tmpV,k);
    const L=new THREE.Vector3((G.u+0.3)*0.5,0.9,G.v*0.55);m.localToWorld(L);I.lk.lerp(L,k);camera.lookAt(I.lk);
    if(DRV.done||I.bt>30){I.hold=(I.hold||0)+dt;if(I.hold>0.3)this.endIntro();}},
  endIntro(){const I=this.intro;this.intro=null;if(DRV)DRV.hideAll();document.body.classList.remove('cine');if(I&&I.ck){view='cockpit';applyView();}}};
const _cl=new THREE.Vector3();
['keydown','pointerdown','touchstart'].forEach(ev=>addEventListener(ev,()=>{if(CINE.intro&&CINE.intro.t>0.5)CINE.endIntro();},{passive:true}));
// ================= ORA DEL GIORNO E METEO =================
let TIME='day',WX='clear',WET=1,RK=0;
const litTex=canvasTex(256,(g,n)=>{g.fillStyle='#000';g.fillRect(0,0,n,n);for(let r=0;r<4;r++)for(let k=0;k<4;k++){if(Math.random()<0.45){g.fillStyle=Math.random()<0.5?'#ffd58a':'#ffe9c0';g.fillRect(k*64+20,r*64+12,24,38);}}});
const poolTex=canvasTex(64,(g,n)=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,214,150,0.55)');gr.addColorStop(1,'rgba(255,214,150,0)');g.fillStyle=gr;g.fillRect(0,0,n,n);});
const poolM=new THREE.MeshBasicMaterial({map:poolTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-4});
let pools=null;
function nightCube(){const f=(top)=>{const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d');g.fillStyle=top?'#0b1426':'#06080c';g.fillRect(0,0,32,32);return c;};
  const t=new THREE.CubeTexture([f(1),f(1),f(1),f(0),f(1),f(1)]);t.needsUpdate=true;return t;}
const dayEnv=scene.environment,nightEnv=nightCube();
// riflessi di vernici e vetri presi dal cielo del momento (colori del cielo, sole, terreno), rifatti quando cambia l'ora
const ENVGEN=(()=>{if(QG.lo)return null;let cur=null,last='';const hex=c=>'#'+c.getHexString();
  const face=(k,sunOn)=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),U=skyMat.uniforms,gc=scene.fog.color.clone().multiplyScalar(0.42);
    if(k==='up'){g.fillStyle=hex(U.top.value);g.fillRect(0,0,64,64);}else if(k==='down'){g.fillStyle=hex(gc);g.fillRect(0,0,64,64);}
    else{const gr=g.createLinearGradient(0,0,0,64);gr.addColorStop(0,hex(U.top.value));gr.addColorStop(0.3,hex(U.mid.value));gr.addColorStop(0.49,hex(U.bot.value));gr.addColorStop(0.51,hex(gc.clone().multiplyScalar(1.3)));gr.addColorStop(1,hex(gc));g.fillStyle=gr;g.fillRect(0,0,64,64);}
    if(sunOn){const y=32-Math.max(-0.2,SUNOFF.clone().normalize().y)*30,sg=g.createRadialGradient(32,y,0,32,y,30),sc=sun.color;sg.addColorStop(0,'rgba('+(sc.r*255|0)+','+(sc.g*255|0)+','+(sc.b*255|0)+',1)');sg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=sg;g.fillRect(0,0,64,64);}
    return c;};
  return{make(force){const key=SUNOFF.x.toFixed(0)+SUNOFF.y.toFixed(0)+WX+TIME;if(!force&&key===last&&cur)return cur;last=key;const d=SUNOFF.clone().normalize(),ax=Math.abs(d.x)>Math.abs(d.z)?(d.x>0?0:1):(d.z>0?4:5);
    const F=['px','nx','up','down','pz','nz'].map((k,i)=>face(k==='px'||k==='nx'||k==='pz'||k==='nz'?'side':k,i===ax));const cb=new THREE.CubeTexture(F);cb.encoding=THREE.sRGBEncoding;cb.needsUpdate=true;
    if(cur&&cur!==dayEnv)setTimeout((o=>()=>o.dispose())(cur),2000);cur=cb;return cb;}};})();
// pioggia
const RN=MOBILE?900:2200,rainPos=new Float32Array(RN*6);for(let i=0;i<RN;i++){const x=(Math.random()-0.5)*50,y=Math.random()*25,z=(Math.random()-0.5)*50;rainPos.set([x,y,z,x,y-0.5,z],i*6);}
const rainGeo=new THREE.BufferGeometry();rainGeo.setAttribute('position',new THREE.BufferAttribute(rainPos,3));
const rain=new THREE.LineSegments(rainGeo,new THREE.LineBasicMaterial({color:0xaab4c0,transparent:true,opacity:0.45}));rain.frustumCulled=false;rain.visible=false;scene.add(rain);
function updateRain(dt){if(!rain.visible)return;const c=camera.position;rain.position.set(c.x,c.y-6,c.z);for(let i=0;i<RN;i++){let y=rainPos[i*6+1]-dt*17;if(y<0)y+=25;rainPos[i*6+1]=y;rainPos[i*6+4]=y-0.5;}rainGeo.attributes.position.needsUpdate=true;}
// (v210) particelle di stagione attorno alla camera: lucciole nelle notti d'estate e di primavera in campagna, foglie che cadono d'autunno, neve d'inverno in montagna quando piove
const PARTS=(()=>{const N=MOBILE?160:320,pos=new Float32Array(N*3),ph=new Float32Array(N);for(let i=0;i<N;i++){pos[i*3]=(_rnd()-0.5)*60;pos[i*3+1]=_rnd()*14;pos[i*3+2]=(_rnd()-0.5)*60;ph[i]=_rnd()*100;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const mk=(col,size,add)=>new THREE.PointsMaterial({color:col,size,sizeAttenuation:true,transparent:true,depthWrite:false,opacity:0.9,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,fog:true});
  // (v252) lucciole: puntini piccoli e morbidi (prima erano dischi pieni da 30 cm che di sera sembravano globi luminosi)
  const dotT=(()=>{const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d'),gr=g.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(0.25,'rgba(255,255,255,0.6)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,32,32);return new THREE.CanvasTexture(c);})();
  const M={fire:Object.assign(mk(0xc8ff50,0.09,true),{map:dotT}),leaf:mk(0xc0702a,0.42,false),snow:mk(0xffffff,0.34,false)};const P=new THREE.Points(g,M.snow);P.frustumCulled=false;P.visible=false;scene.add(P);let kind=null,t=0;
  return{P,get kind(){return kind;},update(dt){t+=dt;const sea=window.__SEASON,c=camera.position,H=TIME==='cycle'?CLOCK:TIME==='night'?23:TIME==='sunset'?19:12,night=NIGHT||H>21||H<5,alt=pl.terrH||0,city=NW&&NW.cityAt&&NW.cityAt(c.x,c.z),inT=TUNL.in;
    let k=null;if(!inT&&started){if(sea==='inverno'&&RK>0.2&&alt>380)k='snow';else if((sea==='estate'||sea==='primavera')&&night&&!city&&RK<0.1&&WX!=='fog')k='fire';else if(sea==='autunno'&&!night&&!city&&alt<900)k='leaf';}
    if(k==='snow')rain.visible=false;if(k!==kind){kind=k;P.visible=!!k;if(k)P.material=M[k];}if(!k)return;
    P.position.set(c.x,c.y-5,c.z);const W=window.__WIND?window.__WIND.u.value:null,wx=W?W.x*W.z:0.5,wz=W?W.y*W.z:0.3;
    for(let i=0;i<N;i++){const o=i*3;let x=pos[o],y=pos[o+1],z=pos[o+2];const p=ph[i];
      if(k==='snow'){y-=dt*(1.1+(p%1)*0.6);x+=(Math.sin(t*0.9+p)*0.4+wx*0.6)*dt;z+=(Math.cos(t*0.7+p)*0.4+wz*0.6)*dt;}
      else if(k==='leaf'){y-=dt*(0.7+(p%1)*0.5);x+=(Math.sin(t*1.7+p)*1.2+wx*1.5)*dt;z+=(Math.cos(t*1.3+p)*1.0+wz*1.5)*dt;}
      else{x+=Math.sin(t*0.6+p)*0.5*dt;z+=Math.cos(t*0.5+p*1.3)*0.5*dt;y=1.2+Math.sin(t*0.4+p)*0.9+(p%3);}
      if(y<0)y+=14;if(x<-30)x+=60;else if(x>30)x-=60;if(z<-30)z+=60;else if(z>30)z-=60;pos[o]=x;pos[o+1]=y;pos[o+2]=z;}
    g.attributes.position.needsUpdate=true;
    if(k==='fire'){M.fire.opacity=0.45+0.4*Math.max(0,Math.sin(t*2.3));M.fire.size=0.075+0.025*Math.sin(t*3.1);}else if(k==='leaf'){M.leaf.opacity=WX==='rain'?0.5:0.85;}else M.snow.opacity=Math.min(1,RK*1.2);}};})();
window.__parts=PARTS;
let rainSnd=null;
const ENVK={night:{top:0x03060f,mid:0x0a1428,bot:0x141d30,sunI:0.11,sunC:0x8fa6d8,hemiI:0.075,fogC:0x0e1524,fogF:900,cl:0x2a3242,exp:1.0,day:0.12},
  dawn:{top:0x2f4a80,mid:0xc59aa6,bot:0xf2c6a0,sunI:1.0,sunC:0xffc79e,hemiI:0.3,fogC:0xdcbcab,fogF:1500,cl:0xffd8cc,exp:0.95,day:0.7},
  day:{top:0x3d6fbf,mid:0x8db4df,bot:HORIZON,sunI:1.9,sunC:0xfff0d6,hemiI:0.5,   /* (v239) cielo più profondo e più contrasto fra lato al sole e lato in ombra */
    fogC:HORIZON,fogF:1500,cl:0xffffff,exp:0.88,day:1},
  sunset:{top:0x2b4a86,mid:0xd9906a,bot:0xf3b47e,sunI:1.25,sunC:0xffa566,hemiI:0.35,fogC:0xe9b48a,fogF:1500,cl:0xffc9a0,exp:0.95,day:0.75}};
const ENVSEQ=[[0,'night'],[5.1,'night'],[6.3,'dawn'],[9.2,'day'],[16.3,'day'],[19.2,'sunset'],[20.5,'night'],[24,'night']];   // (v241) ore dorate più lunghe
let VOLW=0.3,DAYLV=1,CLOCK=7,NIGHT=false,DUSK=false,envAcc=0,lastNight=null;const SUNOFF=new THREE.Vector3(-74,70,48);
function envAt(h){h=((h%24)+24)%24;let i=0;while(i<ENVSEQ.length-2&&ENVSEQ[i+1][0]<=h)i++;const[a0,ka]=ENVSEQ[i],[a1,kb]=ENVSEQ[i+1],A=ENVK[ka],B=ENVK[kb];let t=(h-a0)/(a1-a0);t=t*t*(3-2*t);
  const o={};for(const k in A){o[k]=(k==='top'||k==='mid'||k==='bot'||k==='sunC'||k==='fogC'||k==='cl')?new THREE.Color(A[k]).lerp(new THREE.Color(B[k]),t):A[k]+(B[k]-A[k])*t;}return o;}
function sunFor(h){const ang=Math.PI*(h-5.8)/14.2;if(ang<0.05||ang>Math.PI-0.05){SUNOFF.set(-40,85,-50);return;}SUNOFF.set(115*Math.cos(ang),Math.max(26,8+92*Math.sin(ang)),45);}
// (v207) meteo variabile: lunghi tratti di sereno, ogni tanto il cielo si chiude e piove qualche minuto, poi torna il sole (passaggi di un minuto e mezzo)
const WXV={on:false,rk:0,t:0,ph:'clear',
  start(){this.on=true;this.ph=Math.random()<0.8?'clear':'rain';this.rk=this.ph==='rain'?1:0;this.t=this.ph==='clear'?300+Math.random()*480:150+Math.random()*200;RK=this.rk;WX=this.rk>0.35?'rain':'clear';},
  tick(dt){if(!this.on||!started||paused)return;this.t-=dt;if(this.t<=0){if(this.ph==='clear'){this.ph='rain';this.t=200+Math.random()*280;if(typeof DJ!=='undefined')DJ.say('',true,'Guido Radio, previsioni lampo: nuvole in arrivo, fra poco pioverà. Rallentate e accendete i tergicristalli.');}else{this.ph='clear';this.t=420+Math.random()*720;}}
    const tg=this.ph==='rain'?1:0,sp=dt/90;this.rk+=Math.max(-sp,Math.min(sp,tg-this.rk));RK=this.rk;WX=RK>0.35?'rain':'clear';}};
window.__wxv=WXV;window.__wxs=()=>({WX,RK,on:WXV.on,ph:WXV.ph});
function envTick(dt){WXV.tick(dt);const cl=document.getElementById('clockHud');if(TIME!=='cycle'||!started){if(cl)cl.style.display='none';if(WXV.on&&started){envAcc+=dt;if(envAcc>0.4){envAcc=0;applyEnv(true);}}return;}if(!paused)CLOCK=(CLOCK+dt*(CFG.cycSp||1)/60)%24;envAcc+=dt;
  if(cl){cl.style.display='block';const hh=Math.floor(CLOCK),mm=Math.floor((CLOCK-hh)*60);cl.textContent=(NIGHT?'🌙 ':'☀️ ')+String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0');}
  if(envAcc>0.4){envAcc=0;applyEnv(true);}}
const ENVB={sun:1.75,hemi:0.45,exp:0.88},TUNL={k:0,auto:false,t:0};
// in galleria: il sole non arriva, restano le lampade; i fari si accendono da soli e il motore rimbomba
function tunnelUpdate(dt){if(!NW||!pl.P)return;TUNL.t-=dt;if(TUNL.t<=0){TUNL.t=0.2;let inT=false;for(const q of NW.near(pl.x,pl.z,0.5)){if(q.R.t&&Math.abs(q.h-pl.terrH)<2&&NW.Hg(pl.x,pl.z)-q.h>3.5){inT=true;break;}}TUNL.in=inT;
    if(inT&&!pl.lights){toggleLights();TUNL.auto=true;}else if(!inT&&TUNL.auto&&TUNL.k<0.2){if(pl.lights)toggleLights();TUNL.auto=false;}}
  TUNL.k+=((TUNL.in?1:0)-TUNL.k)*Math.min(1,dt*2.5);const k=TUNL.k;if(k<0.002&&!TUNL.in)return;sun.intensity=ENVB.sun*(1-0.93*k);hemiL.intensity=ENVB.hemi*(1-0.7*k);renderer.toneMappingExposure=ENVB.exp*GRADE.exp*(1+0.35*k);
  if(eng&&eng.rvg)eng.rvg.gain.setTargetAtTime(0.55*k,AC.currentTime,0.1);}
function applyEnv(tick){if(WX==='var')WXV.start();if(!WXV.on)RK=WX==='rain'?1:0;const rk=WX==='fog'?0:RK;
  const H=TIME==='cycle'?CLOCK:TIME==='night'?0:TIME==='sunset'?19:12,K=envAt(H);
  NIGHT=TIME==='night'||(TIME==='cycle'&&(CLOCK<5.8||CLOCK>19.95));DUSK=TIME==='sunset'||(TIME==='cycle'&&((CLOCK>18.4&&CLOCK<20.4)||(CLOCK>5&&CLOCK<6.6)));
  if(TIME==='cycle')sunFor(CLOCK);else if(TIME==='sunset')SUNOFF.set(-110,30,30);else SUNOFF.set(-74,70,48);   // (v239) sole un po' più basso: le facciate si staccano fra loro e le ombre si allungano
  skyMat.uniforms.uCov.value=WX==='fog'?0.35:0.56-0.26*rk;skyMat.uniforms.uDay.value=K.day;DAYLV=K.day;const chg=!tick||lastNight!==NIGHT;if(NWT&&NWT.setNight){const lv=TIME==='night'?1:TIME==='cycle'?Math.max(0,Math.min(1,(0.45-(K.day||0))/0.35)):0;NWT.setNight(NIGHT,lv);}
  const U=skyMat.uniforms,fog=scene.fog;let sunI=K.sunI,sunC=K.sunC,hemiI=K.hemiI,fogC=K.fogC,fogN=260,fogF=K.fogF,exp=K.exp,clouds_c=K.cl;
  U.top.value.copy(K.top);U.mid.value.copy(K.mid);U.bot.value.copy(K.bot);if(NIGHT||!ENVGEN){const en=NIGHT?(window.__nEnv||nightEnv):dayEnv;if(scene.environment!==en)scene.environment=en;}
  // (v207) pioggia dosata da RK (0…1): col meteo variabile il cielo si chiude e si riapre piano, invece di cambiare di colpo
  if(rk>0){const t0=U.top.value.clone().multiplyScalar(0.55).add(new THREE.Color(0x30353c));U.top.value.lerp(t0,rk);U.mid.value.lerp(new THREE.Color(0x6f7782),0.7*rk);U.bot.value.lerp(new THREE.Color(0x8a9199),0.7*rk);sunI*=1-0.6*rk;hemiI*=1+0.1*rk;fogC=new THREE.Color(fogC).lerp(new THREE.Color(0x0c1016).lerp(new THREE.Color(0x8a9199),Math.min(1,K.day*1.15)),rk);fogN+=(60-fogN)*rk;fogF+=(650-fogF)*rk;clouds_c=new THREE.Color(clouds_c).lerp(new THREE.Color(0x222831).lerp(new THREE.Color(0x8f969e),Math.min(1,K.day*1.15)),rk);}
  if(WX==='fog'){U.mid.value.lerp(new THREE.Color(0xc3c8cc),0.8);U.bot.value.lerp(new THREE.Color(0xc3c8cc),0.9);sunI*=0.5;fogC=new THREE.Color(0x10151d).lerp(new THREE.Color(0xc3c8cc),Math.min(1,K.day*1.15));fogN=8;fogF=170;}
  /* prospettiva aerea: in lontananza i monti virano al grigio-azzurro, non al bianco */if(WX!=='fog'&&rk<1){const a=0.25*(K.day||0)*(1-rk);fogC=new THREE.Color(fogC).lerp(new THREE.Color(0x92a9c0),a);U.bot.value.lerp(new THREE.Color(0x92a9c0),a*0.85);}
  if(NW&&WX!=='fog'){const cN=30,dl=K.day||0,cF=fogF*(1.3+0.45*Math.max(0,Math.min(1,(dl-0.75)/0.25)));   /* (v241) più aria fra la camera e le cose: la foschia separa i piani (prima ×3,1, quasi assente); nelle ore dorate è più densa */fogN=cN+(fogN*2.5-cN)*rk;fogF=cF+(fogF*2.5-cF)*rk;}
  // nebbia serale (e del primo mattino) che sale in montagna
  {const eve=(H>17.2&&H<22)?Math.min(1,(H-17.2)/0.9,(22-H)/0.9):(H>4.6&&H<8.2)?Math.min(1,(H-4.6)/0.6,(8.2-H)/0.9)*0.85:0,alt=(NW&&pl.P)?sstep(150,330,pl.terrH||0):0,k=eve*alt*(WX==='fog'?0:1);
   if(k>0.02){fogN=fogN*(1-k)+10*k;fogF=fogF*(1-k)+140*k;fogC=new THREE.Color(fogC).lerp(new THREE.Color(K.bot).lerp(new THREE.Color(0xa4abb3),0.3).multiplyScalar(0.3+0.7*(K.day||0)),0.75*k);sunI*=1-0.5*k;}}
  // foschia del mattino in pianura: non tutti i giorni, si dirada verso le 9:30
  {if(H<3.5)window.__mistP=1;if(window.__mistD==null||(H>=3.5&&window.__mistP)){window.__mistD=Math.random()<({inverno:0.85,autunno:0.7,primavera:0.5,estate:0.3}[window.__SEASON]||0.55)?1:0;window.__mistP=0;}
   const wN=window.__SEASON==='inverno',mw=(H>4.4&&H<(wN?11.5:9.8))?Math.min(1,(H-4.4)/0.7,((wN?11.5:9.8)-H)/1.6):0,low=(NW&&pl.P)?1-sstep(110,240,pl.terrH||0):0,k=mw*low*window.__mistD*(WX==='fog'?0:1-0.6*rk);
   if(k>0.02){fogN=fogN*(1-k)+18*k;fogF=fogF*(1-k)+320*k;fogC=new THREE.Color(fogC).lerp(new THREE.Color(0xd6d9da).multiplyScalar(0.35+0.65*(K.day||0)),0.8*k);sunI*=1-0.35*k;}}
  {if(window.__smogK&&NW){const sk=1-window.__smogK(camera.position.x,camera.position.z);if(sk>0.01){const k=Math.min(1,sk/0.28);fogN*=1-0.7*k;fogF*=1-0.55*k;fogC=new THREE.Color(fogC).lerp(new THREE.Color(0xa49b8c).multiplyScalar(0.35+0.65*(K.day||0)),0.45*k);}}   /* (v244) nelle zone delle ciminiere l'aria è velata e giallo-grigia */
  const wet=WX==='fog'?1:Math.max(rk,(window.__mistD||0)*0.6);VOLW=WX==='fog'?1.3:0.28+0.72*wet;if(NIGHT){const kk=0.15+0.35*wet;fogN*=1-kk;fogF*=1-kk*0.8;}}   /* (v232) di notte, e più con la pioggia, l'aria è densa: nebbia un po' più vicina e fasci di luce visibili */
   sun.intensity=sunI;sun.color.set(sunC);hemiL.intensity=hemiI;U.uSun.value.copy(SUNOFF).normalize();U.uSunC.value.set(sunC).multiplyScalar(WX==='fog'?0.35:1-0.65*rk);if(!NIGHT&&ENVGEN&&(!tick||(frameN%600===0))){const t=ENVGEN.make(!tick);if(t&&scene.environment!==t)scene.environment=t;}ENVB.sun=sunI;ENVB.hemi=hemiI;ENVB.exp=exp;fog.color.set(fogC);fog.near=fogN*QG.fog*(QG.viewK||1);fog.far=fogF*QG.fog*(QG.viewK||1);scene.background.set(fogC);renderer.toneMappingExposure=exp*GRADE.exp;
  HZN.color(fog.color,K.day||0);
  const night=NIGHT;if(chg)facadeMats.forEach(m=>{m.emissive.set(0xffffff);m.emissiveMap=night?litTex:null;m.emissiveIntensity=night?0.85:0;m.needsUpdate=true;});
  headM.emissive.set(0xffd9a0);headM.emissiveIntensity=night?2.5:0;lastNight=NIGHT;
  if(!pools){pools=new THREE.InstancedMesh(new THREE.PlaneGeometry(11,11).rotateX(-Math.PI/2),poolM,lampPos.length);const o=new THREE.Object3D();lampPos.forEach(([x,z],i)=>{o.position.set(x,CURB+0.04,z);o.updateMatrix();pools.setMatrixAt(i,o.matrix);});scene.add(pools);}
  pools.visible=night||(DUSK&&(WX==='fog'||rk>0.3));
  // (v221) asfalto bagnato anche sulle strade del mondo: più lucido e più scuro, riflette cielo e luci
  if(window.__roadMats)window.__roadMats.forEach(m=>{const u=m.userData;if(u.r0===undefined){u.r0=m.roughness;u.c0=m.color.clone();u.e0=m.envMapIntensity;}m.roughness=u.r0*(1-0.45*rk);m.envMapIntensity=u.e0+1.6*rk;m.color.copy(u.c0).multiplyScalar(1-0.22*rk);});PUD.value=rk;
  WET=1-0.3*rk;roadMat.roughness=0.95-0.6*rk;roadMat.color.setRGB(1-0.28*rk,1-0.28*rk,1-0.28*rk);if(!tick)roadMat.needsUpdate=true;
  rain.visible=rk>0.12;rain.material.opacity=0.45*Math.min(1,rk*1.3);
  if(AC&&(tick||WXV.on)){if(rk>0.05&&!rainSnd){const b=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;rainSnd=AC.createBufferSource();rainSnd.buffer=b;rainSnd.loop=true;const f=AC.createBiquadFilter();f.type='highpass';f.frequency.value=1800;const g=AC.createGain();g.gain.value=0;rainSnd.connect(f).connect(g).connect(ACOUT());rainSnd.start();rainSnd.g=g;}
    if(rainSnd&&rainSnd.g)rainSnd.g.gain.setTargetAtTime(0.07*rk,AC.currentTime,0.5);if(rainSnd&&rk<=0.01&&WXV.on){try{rainSnd.stop();}catch(e){}rainSnd=null;}}
  // (v210) a notte fonda molte finestre si spengono
  if(night){const lt=TIME==='cycle'&&CLOCK>0.7&&CLOCK<5.2?0.4:0.85;facadeMats.forEach(m=>{if(m.emissiveIntensity!==lt)m.emissiveIntensity=lt;});}
  if(tick){if(night&&pl.P&&!pl.lights){toggleLights();pl.autoL=1;}else if(!night&&!DUSK&&pl.autoL&&pl.lights){toggleLights();pl.autoL=0;}return;}
  cars.forEach(c=>{c.v0b=c.v0b||c.v0;c.v0=c.v0b*(WX==='clear'?1:0.88);});
  if(AC&&!WXV.on){if(rainSnd){try{rainSnd.stop();}catch(e){}rainSnd=null;}if(WX==='rain'){const b=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    rainSnd=AC.createBufferSource();rainSnd.buffer=b;rainSnd.loop=true;const f=AC.createBiquadFilter();f.type='highpass';f.frequency.value=1800;const g=AC.createGain();g.gain.value=0.07;rainSnd.connect(f).connect(g).connect(ACOUT());rainSnd.start();}}
  if(night&&pl.P&&!pl.lights){toggleLights();pl.autoL=1;}
}



/* ---------- orizzonte a strati: tre catene di colline lontane, sempre più velate ----------
   seguono il giocatore, si abbassano verso il mare e prendono il colore della foschia */
const LANDT=new THREE.Color(0.87,0.89,0.79);   // stessa tinta della foschia sul terreno (fog_fragment)
const HZN={L:[],cx:null,cz:null,N:360,RF:[0,0,0.18,0.34,0.5,0.64,0.76,0.86,0.94,1],
  init(){if(this.L.length||!NW)return;const N=this.N,RN=this.RF.length;
    [[5500,0.24,780,11],[4500,0.13,560,23],[3600,0.05,380,37]].forEach(([R,hz,amp,sd],i)=>{const g=new THREE.BufferGeometry(),pos=new Float32Array((N+1)*RN*3),col=new Float32Array((N+1)*RN*3);g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));
      const idx=[];for(let k=0;k<N;k++)for(let r=0;r<RN-1;r++){const a=k*RN+r,b=(k+1)*RN+r;idx.push(a,b,a+1,a+1,b,b+1);}g.setIndex(idx);
      const me=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,fog:false,side:THREE.DoubleSide,depthWrite:false}));me.frustumCulled=false;me.renderOrder=-0.9+i*0.1;me.visible=false;scene.add(me);
      this.L.push({me,R,hz,amp,sd,top:new Float32Array(N+1),nz:new Float32Array((N+1)*RN)});});},
  ridge(a,sd){let r=0,am=1,f=3,t=0;for(let k=0;k<7;k++){const w=Math.sin(a*f+sd*(k+1)*2.3+Math.sin(a*f*0.5+sd)*1.3);r+=am*(k<2?w:1-2*Math.abs(w));t+=am;am*=0.52;f*=2.2;}r=0.5+0.5*r/t;return Math.max(0,Math.min(1,r))**1.9;},
  build(px,pz){const N=this.N,RF=this.RF,RN=RF.length,gy=(pl.terrH||NW.Hg(px,pz)||0);this.gy=gy;
    for(const Ly of this.L){const P=Ly.me.geometry.attributes.position.array;
      for(let k=0;k<=N;k++){const a=k/N*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a);let land=0,hm=-1e9,n=0;
        for(let d=1200;d<=Ly.R;d+=700){const x=px+ca*d,z=pz+sa*d;n++;let w=null;try{w=waterLv(x,z);}catch(e){}const h=NW.Hg(x,z);if(w==null&&h>2){land++;hm=Math.max(hm,h);}}
        const lf=land/n,base=Math.max(gy-30,hm*0.85),top=Math.max(base+Ly.amp*(0.12+0.88*this.ridge(a,Ly.sd))*(0.12+0.88*lf),gy+25+Ly.amp*0.05),bot=gy-600;Ly.top[k]=top;
        for(let r=0;r<RN;r++){const y=r?gy-20+(top-gy+20)*RF[r]:bot,o=(k*RN+r)*3;P[o]=ca*Ly.R;P[o+1]=y;P[o+2]=sa*Ly.R;Ly.nz[k*RN+r]=Math.sin(k*12.9898+r*78.233+Ly.sd)*43758.5453%1;}}
      Ly.me.geometry.attributes.position.needsUpdate=true;Ly.me.position.set(px,0,pz);}
    this.cx=px;this.cz=pz;this.color();},
  tick(){if(!NW||!started)return;this.init();if(!this.L.length)return;const x=camera.position.x,z=camera.position.z;
    if(this.cx==null||Math.hypot(x-this.cx,z-this.cz)>350)this.build(x,z);else for(const Ly of this.L)Ly.me.position.set(this.cx,0,this.cz);},
  // versanti: boschi scuri in basso, roccia più in alto, neve sulle vette più alte; tutto velato dalla foschia, più fitta a valle
  color(fc,day){if(fc){this.fc=fc.clone();this.day=day;}if(!this.L.length||!this.fc||this.cx==null)return;fc=this.fc;day=this.day||0;const RF=this.RF,RN=RF.length,N=this.N,c=new THREE.Color(),tmp=new THREE.Color();
    const lit=0.35+0.65*day,L=h=>new THREE.Color(h).convertSRGBToLinear(),forest=L(0x2c4632).multiplyScalar(lit),rock=L(0x57564f).multiplyScalar(lit),snow=L(0xeef1f5).multiplyScalar(0.25+0.75*day),dusk=DUSK?L(0x4d4a72):null;const meadow=L(0x5b6e3e).multiplyScalar(lit),field=L(0x8b8452).multiplyScalar(lit),landHz=L(0x7f9160).multiplyScalar(lit);
    for(const Ly of this.L){const C=Ly.me.geometry.attributes.color.array,gy=this.gy||0;
      for(let k=0;k<=N;k++){const rel=(Ly.top[k]-gy)/Ly.amp;
        // versante illuminato o in ombra: pendenza della cresta rispetto alla direzione del sole
        const k0=Math.max(0,k-1),k1=Math.min(N,k+1),slope=(Ly.top[k1]-Ly.top[k0])/(Ly.amp*0.06),az=k/N*Math.PI*2,sa=Math.atan2(sun.position.z-camera.position.z,sun.position.x-camera.position.x),face=Math.max(-1,Math.min(1,slope*Math.sin(az-sa)*0.5));
        const shade=1+face*0.22*day;
        // stile "manifesto" (v178): ogni catena è una sagoma di un colore solo, più chiara e velata quanto più è lontana; il versante al sole appena più chiaro;
        // neve solo sulla catena più lontana, con un bordo netto; i piedi sfumano nella foschia
        const li=this.L.indexOf(Ly),hzL=[0.6,0.4,0.2][li]??0.3,snowT=0.8-0.08*Math.sin(k*0.21+Ly.sd);
        for(let r=0;r<RN;r++){const q=r?RF[r]:0;
          c.copy(forest).lerp(rock,0.25+0.2*li*0).multiplyScalar(shade*(1+0.06*q));
          if(li===0&&rel>0.55&&q>snowT)c.copy(snow);if(dusk)c.lerp(dusk,0.3*day);
          tmp.copy(fc).multiply(LANDT).lerp(landHz,0.12*q*day);c.lerp(tmp,Math.min(1,hzL+(1-hzL)*Math.pow(1-q,2.6)*0.95));const o=(k*RN+r)*3;C[o]=Math.max(0,c.r);C[o+1]=Math.max(0,c.g);C[o+2]=Math.max(0,c.b);}}
      Ly.me.geometry.attributes.color.needsUpdate=true;Ly.me.visible=WX!=='fog';}}};

/* ---------- uccelli: stormi di passeri e rondini in campagna e ai margini delle città, aquile che veleggiano in montagna ----------
   un solo InstancedMesh (una sagoma a V che batte le ali scalando la punta), niente ombre: costo trascurabile */
const BIRDS={im:null,F:[],t:0,
  init(){if(this.im)return;const g=new THREE.BufferGeometry();
    // corpo al centro, ali a V: le punte (y) vengono alzate e abbassate dalla scala verticale dell'istanza
    const P=[0,0,0.18, -1,0.35,-0.05, 0,0,-0.12,  0,0,0.18, 0,0,-0.12, 1,0.35,-0.05,  0,0.02,0.25, -0.06,0,-0.3, 0.06,0,-0.3];
    g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.computeVertexNormals();
    const m=new THREE.MeshBasicMaterial({color:0x1d1f22,side:THREE.DoubleSide,fog:true});this.im=new THREE.InstancedMesh(g,m,64);this.im.frustumCulled=false;this.im.count=0;scene.add(this.im);},
  spawn(kind){const cx=camera.position.x,cz=camera.position.z,a=Math.random()*6.283,d=kind==='eagle'?160+Math.random()*260:90+Math.random()*220,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d,g=NW?NW.Hg(x,z):0;
    const n=kind==='eagle'?1:5+(Math.random()*9|0),B=[];for(let i=0;i<n;i++)B.push({ox:(Math.random()-0.5)*14,oy:(Math.random()-0.5)*5,oz:(Math.random()-0.5)*14,ph:Math.random()*6.28,fq:kind==='eagle'?0:11+Math.random()*4});
    return{kind,x,z,y:g+(kind==='eagle'?110+Math.random()*120:25+Math.random()*45),h:Math.random()*6.283,v:kind==='eagle'?11:13+Math.random()*5,turn:(Math.random()-0.5)*(kind==='eagle'?0.25:0.5),life:kind==='eagle'?90:45+Math.random()*30,B,sc:kind==='eagle'?1.1:0.32};},
  tick(dt){if(!NW||!camera)return;this.init();this.t+=dt;const day=(typeof DAYLV!=='undefined'?DAYLV:1);
    const ok=day>0.35&&WX!=='rain'&&WX!=='fog'&&!(pl&&pl.inTun),cx=camera.position.x,cz=camera.position.z,gh=NW.Hg(cx,cz),city=NW.cityAt&&NW.cityAt(cx,cz),mont=gh>420;
    // quanti gruppi: stormi in campagna (meno in città), aquile solo in montagna
    const want={flock:ok?(city?1:mont?1:3):0,eagle:ok&&mont?2:0};
    this.F=this.F.filter(f=>f.life>0&&Math.hypot(f.x-cx,f.z-cz)<900);
    for(const k of ['flock','eagle']){const n=this.F.filter(f=>f.kind===k).length;if(n<want[k]&&Math.random()<dt*0.4)this.F.push(this.spawn(k));}
    const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),V=new THREE.Vector3(),S=new THREE.Vector3();let i=0;
    for(const f of this.F){f.life-=dt;f.turn+=(Math.random()-0.5)*dt*(f.kind==='eagle'?0.05:0.6);f.turn=Math.max(-0.5,Math.min(0.5,f.turn));f.h+=f.turn*dt;
      f.x+=Math.cos(f.h)*f.v*dt;f.z+=Math.sin(f.h)*f.v*dt;const g=NW.Hg(f.x,f.z),minY=g+(f.kind==='eagle'?80:18);if(f.y<minY)f.y+=(minY-f.y)*dt;
      if(f.kind!=='eagle')f.y+=Math.sin(this.t*0.7+f.ph||0)*dt*1.5;
      const fade=Math.min(1,f.life/4);
      for(const b of f.B){if(i>=64)break;const fl=b.fq?Math.sin(this.t*b.fq+b.ph):0.25+0.08*Math.sin(this.t*0.8+b.ph);   // l'aquila plana: ali quasi ferme
        const ch=Math.cos(f.h),sh=Math.sin(f.h);V.set(f.x+b.ox*ch-b.oz*sh,f.y+b.oy+(b.fq?Math.sin(this.t*2+b.ph)*0.6:0),f.z+b.ox*sh+b.oz*ch);
        E.set(0,-f.h+Math.PI/2,f.kind==='eagle'?f.turn*0.9:0,'YXZ');Q.setFromEuler(E);const sc=f.sc*fade;{const ek=f.kind==='eagle'?1.25:1;S.set(sc*ek,sc*fl*1.6*ek,sc*ek);}
        M.compose(V,Q,S);this.im.setMatrixAt(i++,M);}}
    this.im.count=i;this.im.instanceMatrix.needsUpdate=true;this.im.visible=i>0;}};
