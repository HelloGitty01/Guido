// Guido · 07 audio — parte del codice del gioco (i file in js/ condividono lo stesso spazio globale e vengono eseguiti in ordine)
// ================= AUDIO =================
let AC=null,eng=null;
// parametri acustici di ogni motore: lunghezze dei tubi (in campioni), marmitta, durata dello scoppio (diesel = più secco)
function engineParams(k,P){const base={cylinders:P.cyl||4,intakeWaveguideLength:90,exhaustWaveguideLength:100,extractorWaveguideLength:100,intakeOpenReflectionFactor:0.01,intakeClosedReflectionFactor:0.95,
  exhaustOpenReflectionFactor:0.01,exhaustClosedReflectionFactor:0.95,ignitionTime:P.diesel?0.009:0.016,straightPipeWaveguideLength:128,straightPipeReflectionFactor:0.01,mufflerElementsLength:[10,15,20,25],action:0.1,outletWaveguideLength:5,outletReflectionFactor:0.01};
  const T={utilitaria:{intakeWaveguideLength:55,exhaustWaveguideLength:42,extractorWaveguideLength:48,straightPipeWaveguideLength:58,mufflerElementsLength:[5,7,9,12],action:0.16,ignitionTime:0.011,outletWaveguideLength:3},
    volvo:{exhaustWaveguideLength:110,straightPipeWaveguideLength:160,mufflerElementsLength:[12,18,24,30],action:0.15},
    wagoneer:{exhaustWaveguideLength:140,extractorWaveguideLength:120,straightPipeWaveguideLength:200,mufflerElementsLength:[14,20,28,36],action:0.08,ignitionTime:0.02,offsets:[0,0,0.03,-0.03,0,0,0.03,-0.03]},
    hellcat:{exhaustWaveguideLength:100,extractorWaveguideLength:90,straightPipeWaveguideLength:150,mufflerElementsLength:[10,15,20,25],action:0.05,ignitionTime:0.013,offsets:[0,0,0.035,-0.035,0,0,0.035,-0.035]},
    zil:{exhaustWaveguideLength:150,extractorWaveguideLength:125,straightPipeWaveguideLength:210,mufflerElementsLength:[14,20,28,36],action:0.07,ignitionTime:0.02,offsets:[0,0,0.025,-0.025,0,0,0.025,-0.025]},
    taxi:{exhaustWaveguideLength:125,extractorWaveguideLength:110,straightPipeWaveguideLength:180,mufflerElementsLength:[12,18,26,34],action:0.06,offsets:[0,0,0.02,-0.02,0,0,0.02,-0.02]},
    daily:{exhaustWaveguideLength:100,straightPipeWaveguideLength:150,mufflerElementsLength:[12,18,24,30],action:0.15}};
  return Object.assign(base,T[k]||{});}
// livello di ogni motore a guide d'onda, misurato perché al massimo dei giri il picco resti sotto 0,7 (prima i V8 e la Volvo saturavano e gracchiavano)
const WKN={utilitaria:0.8,volvo:0.38,wagoneer:0.5,hellcat:0.42,zil:0.37,daily:1.05,taxi:0.85};
// ---- (v259) suoni registrati dei motori: avviamento, minimo in loop, spegnimento ----
// ogni auto ha la sua registrazione (con un'intonazione propria quando due auto la condividono)
const SNDK={utilitaria:['mini',1],volvo:['berlina',1],wagoneer:['station',1],hellcat:['sportiva',1],daily:['camion',1.05],zil:['camion',0.96],taxi:['station',0.92]};
const SMETA={mini:{st:2.15},berlina:{st:2.85,stop:1},station:{st:2.45},sportiva:{st:2.85,stop:1},camion:{st:1.55}},SLOOP=[0.4,3.4];
const SBUF={},SLOAD={};
// (v260) motore a scoppi (js/scoppi_worklet.js): profilo, avviamento registrato/composto (durata, guadagno), intonazione
const PCAR={utilitaria:{prof:'l4',start:'lasley',st:2.86,sg:1,pf:1},hellcat:{prof:'mc',start:'phoenix',st:2.91,sg:2.453,pf:1},wagoneer:{prof:'fh',start:'fairheaven',st:2.44,sg:1,pf:1},
  volvo:{prof:'v6',start:'v6',st:2.71,sg:1.035,pf:1},taxi:{prof:'v6',start:'v6',st:2.71,sg:1.035,pf:0.92},
  daily:{prof:'d4',start:'diesel',st:2.72,sg:1.57,pf:1},zil:{prof:'d4',start:'diesel',st:2.72,sg:1.57,pf:0.97}};
const PCONST={"l4": {"gy": 0.085106, "pul": 0.073895, "asp": 0.122286, "mec": 0.357307, "out": 4.509814}, "v8": {"rms": 0.164026, "asp": 0.226407, "popK": 0.096615, "out": 4.288539}, "v6": {"rms": 0.114896, "asp": 0.25268, "out": 2.896087}, "d4": {"rms": 0.052261, "asp": 0.287891, "sw": 0.436062, "swe": 1.00047, "out": 9.029932}, "b6": {"rms": 0.062874, "asp": 0.206029, "out": 7.422165}, "mc": {"rms": 0.152357, "asp": 0.150701, "popK": 0.06176, "out": 4.392258}, "fh": {"rms": 0.221165, "asp": 0.150449, "out": 2.703867}},PIDLE={"l4": 0.0825, "v8": 0.2419, "v6": 0.1447, "d4": 0.242, "b6": 0.349, "mc": 0.2801, "fh": 0.1601};
const pcar=()=>(AC&&AC.audioWorklet&&CFG.pulse!==false)?PCAR[selKey]:null;
let GRAINS=null,GRAINP=null;
function loadGrains(){if(GRAINS)return Promise.resolve(GRAINS);if(GRAINP)return GRAINP;GRAINP=fetch('snd/scoppi.bin').then(r=>r.arrayBuffer()).then(b=>{const a=new Int16Array(b),n=96,L=a.length/n|0,k=0.1992861/32767,G=[];
  for(let i=0;i<n;i++){const g=new Float32Array(L);for(let j=0;j<L;j++)g[j]=a[i*L+j]*k;G.push(g);}GRAINS=G;return G;}).catch(e=>{console.warn('scoppi',e);GRAINP=null;});return GRAINP;}
function sbuf(n,k){const key=n+'_'+k;if(SBUF[key])return SBUF[key];if(!SLOAD[key]&&AC){SLOAD[key]=fetch('snd/'+key+'.mp3').then(r=>{if(!r.ok)throw r.status;return r.arrayBuffer();})
  .then(a=>new Promise((res,rej)=>AC.decodeAudioData(a,res,rej))).then(b=>{SBUF[key]=b;return b;}).catch(e=>console.warn('suono del motore',key,e));}return null;}
// accensione: motore spento a ogni partenza; il tasto avvia (sequenza registrata, al massimo 3 s) e, a vettura ferma, spegne
const IGN={dur(){const pc=pcar();if(pc)return Math.min(3,pc.st);const m=SMETA[(SNDK[selKey]||[])[0]];return Math.min(3,m?m.st:1.2);},
  press(){if(!started||paused||pl.ended)return;if(pl.eng==='start')return;if(pl.eng==='on'){if(Math.hypot(pl.vx,pl.vy)<0.8)this.off();else{pl.navMsg='Fermati prima di spegnere il motore';pl.navMsgT=2;}return;}this.start();},
  start(){pl.eng='start';pl.engT=0;this.t0=AC?AC.currentTime:null;const pc=pcar(),n=pc?pc.start:(SNDK[selKey]||[])[0],b=n&&sbuf(n,'start');
    if(b&&AC&&eng){const src=AC.createBufferSource(),g=AC.createGain();src.buffer=b;src.playbackRate.value=pc?pc.pf:(SNDK[selKey]||[0,1])[1];g.gain.value=0.22*(pc?pc.sg:1)*(CFG.engVol??1);src.connect(g).connect(eng.bus);src.start();eng.stSrc=src;}},
  off(){pl.eng='off';pl.engT=0;try{if(CRU.on)CRU.toggle();}catch(e){}const n=pcar()?null:(SNDK[selKey]||[])[0],m=n&&SMETA[n],b=m&&m.stop&&sbuf(n,'stop');
    if(b&&AC&&eng){const src=AC.createBufferSource(),g=AC.createGain();src.buffer=b;src.playbackRate.value=(SNDK[selKey]||[0,1])[1];g.gain.value=0.22*(CFG.engVol??1);src.connect(g).connect(eng.bus);src.start();}
    pl.navMsg='Motore spento';pl.navMsgT=1.5;},
  tick(dt){if(!started)return;if(pl.eng==='start'){pl.engT=(AC&&this.t0!=null&&AC.state==='running')?AC.currentTime-this.t0:pl.engT+dt;   /* il tempo del suono, così motore e registrazione finiscono insieme */if(pl.engT>=this.dur()){pl.eng='on';pl.engT=0;pl.rpm=Math.max(pl.rpm,pl.P.idle*1.15);}}
    // promemoria: all'inizio e se si preme il gas a motore spento
    if(pl.eng==='off'){pl.engHint=(pl.engHint||0)-dt;if(pl.engHint<=0&&(pl.engHint<-50||(pl.thrIn||0)>0.2||pl.engHint>-0.1)){pl.engHint=6;pl.navMsg='Motore spento: '+(isTouch?'tocca «Avvia il motore»':'premi '+keyName((CTRL.keys.ign||[])[0])+' per avviarlo');pl.navMsgT=3;}}}};
function initAudio(){
  if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)({latencyHint:0.06});}catch(e){AC=new (window.AudioContext||window.webkitAudioContext)();}}
  if(eng){eng.stopAll();}
  // bus del motore: tutto il motore passa da qui, così se un filtro impazzisce si stacca solo questo e si ricostruisce
  const EB=AC.createGain();EB.connect(ACOUT());const EAN=AC.createAnalyser();EAN.fftSize=512;EB.connect(EAN);
  const P=PHYS[selKey],nodes=[];
  const buf=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),dd=buf.getChannelData(0);{let b=0;for(let i=0;i<dd.length;i++){const w=Math.random()*2-1;b=0.97*b+0.03*w;dd[i]=w*0.6+b*3;}}
  const nz=AC.createBufferSource();nz.buffer=buf;nz.loop=true;nodes.push(nz);
  const master=AC.createGain();master.gain.value=0;master.connect(EB);
  // filtro "abitacolo": i suoni del motore arrivano smorzati, con il corpo sui bassi
  const cab=AC.createBiquadFilter();cab.type='lowpass';cab.frequency.value=900;cab.Q.value=0.5;
  const body=AC.createBiquadFilter();body.type='lowshelf';body.frequency.value=160;body.gain.value=(P.snd&&P.snd.small)?-3:6;
  cab.connect(body).connect(master);
  // ordini armonici del motore (rispetto alla frequenza di scoppio)
  const SN=P.snd||{};
  // V8 con albero a croce: scoppi irregolari fra le due bancate → mezzi ordini forti (il "borbottio"); 4 cilindri: secondo ordine ruvido
  const orders=P.cyl===3?[[0.5,0.55],[1,0.7],[1.5,0.35],[2,0.25],[3,0.1]]:P.cyl===8?(P.diesel?[[0.25,0.2],[0.5,0.5],[1,0.8],[2,0.3],[3,0.14]]:[[0.25,0.16*(SN.lope||1)],[0.5,0.55],[1,0.75],[1.5,0.2],[2,0.35],[3,0.1]]):(P.diesel?[[0.5,0.35],[1,0.8],[2,0.35],[3,0.18],[4,0.08]]:[[0.5,0.25],[1,0.75],[2,0.4],[3,0.15],[4,0.1]]);
  // motore piccolo (Panda 1000 a carburatore): niente borbottio, armoniche alte, timbro ronzante
  if(SN.small)orders.splice(0,orders.length,[1,0.6],[2,0.6],[3,0.3],[4,0.22],[6,0.08]);
  const osc=orders.map(([o,a])=>{const os=AC.createOscillator();os.type=o===1?'triangle':'sine';const g=AC.createGain();g.gain.value=a*0.5;os.connect(g).connect(cab);os.start();nodes.push(os);return{os,o,g,a};});
  // combustione: rumore filtrato modulato in ampiezza alla frequenza di scoppio (dà la "grana" reale)
  const cbp=AC.createBiquadFilter();cbp.type='bandpass';cbp.Q.value=0.9;const am=AC.createGain();am.gain.value=0;const cg=AC.createGain();cg.gain.value=P.diesel?0.5:0.3;
  nz.connect(cbp).connect(am).connect(cg).connect(cab);
  const mod=AC.createOscillator();mod.type='sine';const modG=AC.createGain();modG.gain.value=0.5;mod.connect(modG).connect(am.gain);mod.start();nodes.push(mod);
  const amBase=AC.createConstantSource?AC.createConstantSource():null;if(amBase){amBase.offset.value=0.5;amBase.connect(am.gain);amBase.start();nodes.push(amBase);}
  // ticchettio diesel (iniettori)
  const dbp=AC.createBiquadFilter();dbp.type='bandpass';dbp.frequency.value=2100;dbp.Q.value=2.5;const dam=AC.createGain();dam.gain.value=0;const dg=AC.createGain();dg.gain.value=P.diesel?0.10:0;
  nz.connect(dbp).connect(dam).connect(dg).connect(master);const dmod=AC.createOscillator();dmod.type='square';const dmg=AC.createGain();dmg.gain.value=0.5;dmod.connect(dmg).connect(dam.gain);dmod.start();nodes.push(dmod);
  // irregolarità di giri (nessun motore è perfettamente regolare)
  const lfo=AC.createOscillator();lfo.frequency.value=P.cyl===8?2.1:3.3;const lfoG=AC.createGain();lfoG.gain.value=6+(SN.lope||0)*14+(SN.rough?(SN.rough-1)*20:0);lfo.connect(lfoG);osc.forEach(x=>lfoG.connect(x.os.detune));lfo.start();nodes.push(lfo);
  // gomme che stridono, vento, rotolamento
  const tb=AC.createBiquadFilter();tb.type='bandpass';tb.frequency.value=500;tb.Q.value=1.5;const tg=AC.createGain();tg.gain.value=0;nz.connect(tb).connect(tg).connect(EB);
  // stridio delle gomme: toni stretti su rumore, con un tremolio irregolare (come la gomma che vibra sull'asfalto)
  const sqg=AC.createGain();sqg.gain.value=0;const sqhs=AC.createBiquadFilter();sqhs.type='highshelf';sqhs.frequency.value=2500;sqhs.gain.value=-6;sqg.connect(sqhs).connect(EB);
  const sq=AC.createOscillator();sq.type='triangle';sq.frequency.value=900;const sq2=AC.createOscillator();sq2.type='sine';sq2.frequency.value=1780;
  const v1=AC.createOscillator();v1.frequency.value=6.3;const v1g=AC.createGain();v1g.gain.value=26;v1.connect(v1g);v1g.connect(sq.frequency);
  const v2=AC.createOscillator();v2.frequency.value=13.7;const v2g=AC.createGain();v2g.gain.value=12;v2.connect(v2g);v2g.connect(sq.frequency);const v3g=AC.createGain();v3g.gain.value=44;v1.connect(v3g);v3g.connect(sq2.frequency);
  const sqf=AC.createBiquadFilter();sqf.type='bandpass';sqf.Q.value=5;sqf.frequency.value=900;const sqt=AC.createGain();sqt.gain.value=0.07;sq.connect(sqf).connect(sqt).connect(sqg);const sq2g=AC.createGain();sq2g.gain.value=0.025;sq2.connect(sq2g).connect(sqg);
  const sqb1=AC.createBiquadFilter();sqb1.type='bandpass';sqb1.Q.value=9;sqb1.frequency.value=900;const sqb1g=AC.createGain();sqb1g.gain.value=2.6;nz.connect(sqb1).connect(sqb1g).connect(sqg);
  const sqb2=AC.createBiquadFilter();sqb2.type='bandpass';sqb2.Q.value=7;sqb2.frequency.value=1850;const sqb2g=AC.createGain();sqb2g.gain.value=1.0;nz.connect(sqb2).connect(sqb2g).connect(sqg);
  // corpo largo dello stridio: rumore filtrato, meno "fischio" e più gomma che graffia
  {const b3=AC.createBiquadFilter();b3.type='bandpass';b3.Q.value=2.2;b3.frequency.value=1300;const g3=AC.createGain();g3.gain.value=0.9;nz.connect(b3).connect(g3).connect(sqg);}
  sq.start();sq2.start();v1.start();v2.start();nodes.push(sq,sq2,v1,v2);
  const wf=AC.createBiquadFilter();wf.type='bandpass';wf.frequency.value=700;wf.Q.value=0.4;const wg=AC.createGain();wg.gain.value=0;nz.connect(wf).connect(wg).connect(EB);
  const rf=AC.createBiquadFilter();rf.type='lowpass';rf.frequency.value=380;const rg=AC.createGain();rg.gain.value=0;nz.connect(rf).connect(rg).connect(EB);
  // fruscio d'aria quando si incrocia o si sorpassa un'auto (o si sfiora un muro)
  const pbf=AC.createBiquadFilter();pbf.type='bandpass';pbf.frequency.value=900;pbf.Q.value=0.8;const pbg=AC.createGain();pbg.gain.value=0;const pbp=AC.createStereoPanner?AC.createStereoPanner():null;nz.connect(pbf).connect(pbg);if(pbp)pbg.connect(pbp).connect(EB);else pbg.connect(EB);
  // fischio dell'aria sui montanti ad alta velocità
  const whf=AC.createBiquadFilter();whf.type='bandpass';whf.frequency.value=2200;whf.Q.value=3;const whg=AC.createGain();whg.gain.value=0;nz.connect(whf).connect(whg).connect(EB);
  // gomme al limite: prima dello stridio si sente lo "strisciare" sordo del battistrada
  const scf=AC.createBiquadFilter();scf.type='bandpass';scf.frequency.value=320;scf.Q.value=0.8;const scg=AC.createGain();scg.gain.value=0;nz.connect(scf).connect(scg).connect(EB);
  // compressore volumetrico (Hellcat): fischio acuto che sale coi giri e col carico
  let bl=null;if(SN.blower){const o1=AC.createOscillator(),o2=AC.createOscillator();o1.type='sine';o2.type='triangle';const g=AC.createGain();g.gain.value=0;const hp=AC.createBiquadFilter();hp.type='highpass';hp.frequency.value=500;
    const g2=AC.createGain();g2.gain.value=0.35;o1.connect(g);o2.connect(g2).connect(g);g.connect(hp).connect(EB);o1.start();o2.start();nodes.push(o1,o2);bl={o1,o2,g};}
  // riverbero della galleria: risposta all'impulso sintetica (2 s), dosata da tunnelUpdate
  const cv=AC.createConvolver();{const n=AC.sampleRate*2,b=AC.createBuffer(2,n,AC.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3.2)*(i<200?i/200:1);}cv.buffer=b;}
  const rvg=AC.createGain();rvg.gain.value=0;master.connect(cv).connect(rvg).connect(EB);
  // motore a guide d'onda (AudioWorklet): il suono nasce da cilindri, collettori e marmitta; gli oscillatori restano sotto come corpo
  if(AC.audioWorklet&&CFG.wg!==false&&!window.__wgOff){const KP=P,mk=()=>{if(!eng||eng.P!==KP)return;try{const n=new AudioWorkletNode(AC,'engine-sound-processor',{numberOfInputs:0,numberOfOutputs:3,processorOptions:engineParams(selKey,P)});
      const gI=AC.createGain(),gB=AC.createGain(),gO=AC.createGain();gI.gain.value=0.3;gB.gain.value=0.55;gO.gain.value=1;const hp=AC.createBiquadFilter();hp.type='highpass';hp.frequency.value=30;
      const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2200;lp.Q.value=0.4;const g=AC.createGain();g.gain.value=0;n.connect(gI,0);n.connect(gB,1);n.connect(gO,2);[gI,gB,gO].forEach(x=>x.connect(hp));hp.connect(lp).connect(g).connect(master);
      eng.wk={n,g,lp,rpm:n.parameters.get('rpm'),thr:n.parameters.get('throttle')};n.port.onmessage=()=>{console.warn('motore a guide d\'onda instabile: si riavvia');setTimeout(()=>{if(eng&&eng.wk&&eng.wk.n===n)initAudio();},250);};nodes.push({stop(){try{n.disconnect();g.disconnect();}catch(e){}}});}catch(e){console.warn('motore a guide d\'onda',e);}};
    if(window.__wkReady)setTimeout(mk,0);else AC.audioWorklet.addModule('js/motore_worklet.js').then(()=>{window.__wkReady=1;mk();}).catch(e=>console.warn(e));}
  nz.start();
  // (v259) strato registrato: il minimo vero, accelerato coi giri fino a circa 2,5 volte; oltre sfuma nel motore sintetico
  const SK=SNDK[selKey]||null,PCr=pcar(),sp={name:PCr?null:SK&&SK[0],pf:PCr?PCr.pf:SK?SK[1]:1,pc:PCr,pulse:null,src:null,g:AC.createGain(),lp:AC.createBiquadFilter(),hs:AC.createBiquadFilter()};
  sp.g.gain.value=0;sp.lp.type='lowpass';sp.lp.frequency.value=5000;sp.lp.Q.value=0.5;sp.hs.type='highshelf';sp.hs.frequency.value=900;sp.hs.gain.value=0;sp.lp.connect(sp.hs).connect(sp.g).connect(EB);sp.g.connect(cv);
  if(sp.name){sbuf(sp.name,'idle');sbuf(sp.name,'start');if(SMETA[sp.name].stop)sbuf(sp.name,'stop');}
  // (v260) motore a scoppi: worklet + scoppi registrati, l'avviamento resta un file
  if(PCr){sbuf(PCr.start,'start');const KP2=P,mod=window.__pwReady?Promise.resolve():AC.audioWorklet.addModule('js/scoppi_worklet.js').then(()=>{window.__pwReady=1;});
    Promise.all([mod,loadGrains()]).then(([_,G])=>{if(!eng||eng.P!==KP2||!G)return;try{const nd=new AudioWorkletNode(AC,'pulse-engine',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[1],
      processorOptions:{prof:PCr.prof,idle:P.idle,seed:(Math.random()*1e9)|0,C:PCONST[PCr.prof]}});nd.port.postMessage({grains:G,gsr:22050});nd.connect(sp.lp);sp.pulse=nd;}catch(e){console.warn('motore a scoppi',e);}}).catch(e=>console.warn(e));}
  Object.keys(SMETA).forEach(n=>sbuf(n,'idle'));   // per il traffico
  nodes.push({stop(){try{sp.src&&sp.src.stop();}catch(e){}try{if(sp.pulse){sp.pulse.port.postMessage({kill:1});sp.pulse.disconnect();}}catch(e){}}});
  eng={P,SN,bl,sp,rvg,scf,scg,osc,cab,master,cbp,mod,cg,dmod,tg,sqg,sq,sq2,sqf,sqb1,sqb2,wg,wf,rg,rf,pbf,pbg,pbp,whf,whg,bus:EB,an:EAN,stopAll:()=>{nodes.forEach(n=>{try{n.stop();}catch(e){}});try{EB.disconnect();}catch(e){}}};
  initTrafficVoices();initSirens();
}
function updateAudio(st){if(!eng||!AC)return;const P=eng.P,t=AC.currentTime;
  const f=Math.max(10,st.rpm/60*P.cyl/2),load=st.load,r=st.rpm/P.red;
  if(!isFinite(f)||!isFinite(load)||!isFinite(r))return;
  // (v259) motore spento / in avviamento / acceso, e quanto pesa la registrazione rispetto al sintetico
  const ef=pl.eng==='off'?0:pl.eng==='start'?Math.max(0,Math.min(1,(pl.engT-(IGN.dur()-0.35))/0.35)):1,q=Math.max(0,st.rpm)/(P.idle||800),sp=eng.sp;
  let wS=0;if(sp&&sp.name){const b=SBUF[sp.name+'_idle'];if(b&&!sp.src){const s2=AC.createBufferSource();s2.buffer=b;s2.loop=true;s2.loopStart=SLOOP[0];s2.loopEnd=SLOOP[1];s2.connect(sp.lp);s2.start(t,SLOOP[0]+Math.random()*2.5);sp.src=s2;}
    if(sp.src){wS=q<=1.8?1:q>=3.2?0.1:1-(q-1.8)/1.4*0.9;sp.src.playbackRate.setTargetAtTime(Math.max(0.45,Math.min(3.2,q))*sp.pf,t,0.03);
      sp.g.gain.setTargetAtTime(ef*wS*(CFG.engVol??1)*0.22*(0.72+0.55*load)*(1+0.3*Math.min(1.5,Math.max(0,q-1))),t,0.04);
      sp.lp.frequency.setTargetAtTime((view==='cockpit'?1500:4200)+load*3200+Math.min(2,q)*600,t,0.06);sp.hs.gain.setTargetAtTime(-3+load*7,t,0.06);}}
  if(sp&&sp.pc){wS=1;if(sp.pulse)sp.pulse.port.postMessage({rpm:Math.max(0,st.rpm)*sp.pf,load,on:ef});
    sp.g.gain.setTargetAtTime((sp.pulse?1:0)*0.22*(CFG.engVol??1),t,0.05);sp.lp.frequency.setTargetAtTime(view==='cockpit'?2000+load*2600:16000,t,0.08);sp.hs.gain.setTargetAtTime(view==='cockpit'?-2:0,t,0.1);}
  const ks=sp&&sp.pc?0:ef*(1-0.88*wS);
  const wk=eng.wk,ok=wk?0.45:1;
  if(wk){wk.rpm.setTargetAtTime(Math.max(300,st.rpm),t,0.02);wk.thr.setTargetAtTime(Math.max(0.06,load),t,0.05);wk.g.gain.setTargetAtTime(0.62*Math.pow(4/(P.cyl||4),0.6)*(WKN[selKey]??0.6)*(0.55+load*0.65+r*0.25),t,0.05);wk.lp.frequency.setTargetAtTime((view==='cockpit'?850:1500)+load*1600+r*1400,t,0.06);}
  eng.osc.forEach(x=>{x.os.frequency.setTargetAtTime(f*x.o,t,0.025);x.g.gain.setTargetAtTime(ok*x.a*(x.o<=1?0.55:0.25+load*0.55+r*0.3),t,0.05);});
  eng.mod.frequency.setTargetAtTime(f,t,0.025);eng.dmod.frequency.setTargetAtTime(f*0.5,t,0.03);
  eng.cbp.frequency.setTargetAtTime(150+f*2.5+load*300,t,0.05);eng.cg.gain.setTargetAtTime((P.diesel?0.45:0.22)*(0.4+load*0.9)*(wk?0.6:1),t,0.05);
  eng.cab.frequency.setTargetAtTime((P.diesel?420:eng.SN.small?900:520)+load*(P.diesel?500:900)+r*600,t,0.06);
  eng.master.gain.setTargetAtTime((0.10+load*0.10+r*0.07)*(eng.SN.exh||1)*(CFG.engVol??1)*ks,t,0.06);
  if(eng.bl){const bf=st.rpm/60*11.5;eng.bl.o1.frequency.setTargetAtTime(bf,t,0.03);eng.bl.o2.frequency.setTargetAtTime(bf*2.02,t,0.03);eng.bl.g.gain.setTargetAtTime(Math.min(0.06,(0.004+load*0.05)*r*r*1.6)*(CFG.engVol??1)*ef,t,0.05);}
  if(eng.SN.rough)eng.cg.gain.setTargetAtTime((P.diesel?0.45:0.22)*(0.4+load*0.9)*eng.SN.rough,t,0.05);
  {const sf0=pl.surfR||'asphalt',v=Math.abs(pl.vx),lat=v>6?Math.max(0,st.slip/(pl.alPk||0.2)-0.95)*0.8:0,brake=(pl.absOn&&v>8)?0.05*(0.6+0.4*Math.abs(Math.sin(t*2*Math.PI*13))):((pl.lockF||pl.lockR)&&v>3?0.22:0),spin=(pl.spinW>0.15&&v<(pl.surfR==='asphalt'?22:15))?(pl.surfR==='asphalt'?Math.min(0.14,Math.max(0,pl.spinW-0.5)*0.35)*(v<12?1:Math.max(0,1-(v-12)/10)):0.1):0;
   const amt=Math.min(0.3,lat+brake+spin);
   if(sf0==='asphalt'&&!pl.flip){{const up=amt>(eng.sqA||0);eng.sqA=amt;eng.sqg.gain.setTargetAtTime(amt*(WX==='rain'?0.4:1),t,up?0.09:0.16);}eng.sqW=Math.max(-1,Math.min(1,(eng.sqW||0)+(Math.random()-0.5)*0.25));{const f0=(720+v*3.2+lat*220+(pl.lockF||pl.lockR?100:0))*(1+eng.sqW*0.035);eng.sq.frequency.setTargetAtTime(f0,t,0.12);eng.sq2.frequency.setTargetAtTime(f0*1.98,t,0.12);eng.sqf.frequency.setTargetAtTime(f0,t,0.12);eng.sqb1.frequency.setTargetAtTime(f0,t,0.12);eng.sqb2.frequency.setTargetAtTime(f0*2.05,t,0.12);}eng.tg.gain.setTargetAtTime(0,t,0.05);}
   else{eng.sqg.gain.setTargetAtTime(0,t,0.05);eng.tg.gain.setTargetAtTime(Math.min(0.25,(lat+spin+brake)*1.4)*(sf0==='asphalt'?0:1),t,0.05);}}
  const v=st.kmh/3.6,sf=pl.surfR||'asphalt';
  {const sc=(sf==='asphalt'&&!pl.air)?Math.max(0,Math.min(0.12,((pl.slip||0)/(pl.alPk||0.2)-0.65)*0.5))*Math.min(1,v/9):0;eng.scg.gain.setTargetAtTime(sc,t,0.06);eng.scf.frequency.setTargetAtTime(240+v*5,t,0.1);}
  eng.wg.gain.setTargetAtTime(0,t,0.15);/* fruscio d'aria crescente con la velocità: tolto */eng.wf.frequency.setTargetAtTime(380+v*18,t,0.15);
  eng.whg.gain.setTargetAtTime(0,t,0.3);eng.whf.frequency.setTargetAtTime(1600+v*22,t,0.3);
  passBy(t,v);
  eng.rg.gain.setTargetAtTime(sf==='asphalt'?Math.min(0.055,v*0.0017):Math.min(0.3,v*0.014),t,0.08);eng.rf.frequency.setTargetAtTime(sf==='asphalt'?170+v*4:900,t,0.1);
  updateTrafficVoices(t);}
// ---- voci dei veicoli vicini: motore + rotolamento, con distanza ed effetto Doppler ----
let tVoices=[],tvT=0;
function initTrafficVoices(){for(const k in PPOOL){PPOOL[k].forEach(n=>{try{n.port.postMessage({kill:1});}catch(e){}});PPOOL[k].length=0;}tVoices.forEach(v=>{try{if(v.pn2){v.pn2.port.postMessage({kill:1});v.pn2.disconnect();}}catch(e){}v.pn2=null;try{v.o.stop();v.n.stop();v.o2.stop();v.am.stop();v.ss&&v.ss.stop();}catch(e){}});tVoices=[];if(tHum){try{tHum.n.stop();tHum.g.disconnect();}catch(e){}tHum=null;}
  const b=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=b.getChannelData(0);let q=0;for(let k=0;k<d.length;k++){q=0.97*q+0.03*(Math.random()*2-1);d[k]=q*6;}   /* rumore cupo per il rotolamento */
  const NV=(typeof MOBILE!=='undefined'&&MOBILE)?4:6;   // (v251) sei voci (quattro sul telefono)
  for(let i=0;i<NV;i++){const g=AC.createGain();g.gain.value=0;const pn=AC.createStereoPanner?AC.createStereoPanner():null;if(pn)g.connect(pn).connect(ACOUT());else g.connect(ACOUT());
    // motore: scoppi (dente di sega) + rombo basso (quadra a metà frequenza), modulati in ampiezza dal ciclo dei cilindri, filtrati come dietro una marmitta
    const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=600;lp.Q.value=1.4;const eg=AC.createGain();eg.gain.value=0;lp.connect(eg).connect(g);
    const mod=AC.createGain();mod.gain.value=0.7;mod.connect(lp);
    const o=AC.createOscillator();o.type='sawtooth';const og=AC.createGain();og.gain.value=0.35;o.connect(og).connect(mod);o.start();
    const o2=AC.createOscillator();o2.type='square';const og2=AC.createGain();og2.gain.value=0.22;o2.connect(og2).connect(mod);o2.start();
    const am=AC.createOscillator();am.type='sine';const amg=AC.createGain();amg.gain.value=0.3;am.connect(amg).connect(mod.gain);am.start();
    // gomme sull'asfalto: fruscio passa-banda che sale con la velocità
    const n=AC.createBufferSource();n.buffer=b;n.loop=true;n.loopStart=Math.random();const bp=AC.createBiquadFilter();bp.type='bandpass';bp.Q.value=0.8;bp.frequency.value=500;const ng=AC.createGain();ng.gain.value=0;n.connect(bp).connect(ng).connect(g);n.start();
    // (v259) strato registrato della voce: minimo vero del tipo di veicolo, accelerato coi giri
    const slp=AC.createBiquadFilter();slp.type='lowpass';slp.frequency.value=1800;slp.Q.value=0.5;const sg=AC.createGain();sg.gain.value=0;slp.connect(sg).connect(g);
    tVoices.push({g,pn,lp,eg,o,o2,am,n,bp,ng,slp,sg,ss:null,sn:null,car:null,ph:Math.random()});}
  // (v251) brusio della città: il traffico che non si vede, un rumore cupo che cresce col numero di veicoli attorno e con la loro velocità
  {const n=AC.createBufferSource();n.buffer=b;n.loop=true;const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=260;lp.Q.value=0.5;const lp2=AC.createBiquadFilter();lp2.type='peaking';lp2.frequency.value=120;lp2.gain.value=5;const g=AC.createGain();g.gain.value=0;n.connect(lp).connect(lp2).connect(g).connect(ACOUT());n.start();tHum={g,lp,n};}}
let tHum=null;
// (v251) stridio dei freni di un'auto vicina che frena forte: tono acuto che vibra e sfuma
function aiSqueal(c){if(!AC||!c||(c.sqT||0)>AC.currentTime)return;c.sqT=AC.currentTime+5;const p=c.mesh.position,d=Math.hypot(p.x-pl.x,p.z-pl.z);if(d>45)return;const t=AC.currentTime,vol=0.12/(1+d/9)*(CFG.vTraf??1);if(vol<0.003)return;
  const o=AC.createOscillator(),lfo=AC.createOscillator(),lg=AC.createGain(),bp=AC.createBiquadFilter(),g=AC.createGain();o.type='sawtooth';o.frequency.value=2100+Math.random()*900;lfo.frequency.value=17+Math.random()*9;lg.gain.value=70;lfo.connect(lg).connect(o.frequency);
  bp.type='bandpass';bp.frequency.value=o.frequency.value;bp.Q.value=6;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+0.06);g.gain.setTargetAtTime(0,t+0.5,0.25);o.connect(bp).connect(g).connect(extSrc(p.x,p.z,vol));o.start(t);lfo.start(t);o.stop(t+1.6);lfo.stop(t+1.6);}
let sirens=[];
function initSirens(){sirens.forEach(sv=>{try{sv.o.stop();}catch(e){}});sirens=EMS.map(c=>{const o=AC.createOscillator();o.type=c.em.kind==='fire'?'sawtooth':'square';const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=2200;
  const g=AC.createGain();g.gain.value=0;const pn=AC.createStereoPanner?AC.createStereoPanner():null;o.connect(f).connect(g);if(pn){g.connect(pn).connect(ACOUT());}else g.connect(ACOUT());o.start();return{c,o,g,pn};});}
function updateSirens(t){if(NWT){sirens.forEach(sv=>sv.g.gain.setTargetAtTime(0,t,0.1));return;}sirens.forEach(sv=>{const c=sv.c,p=c.mesh.position,dx=p.x-pl.x,dz=p.z-pl.z,d=Math.hypot(dx,dz)||1;
  const [pwx,pwz]=getWorldVel(),vr=((c.dx*c.v-pwx)*dx+(c.dz*c.v-pwz)*dz)/d,dop=343/(343+vr);
  const pat={police:[650,870,0.33],amb:[590,790,0.5],fire:[440,590,0.62]}[c.em.kind],hi=((simT/pat[2])|0)%2;
  sv.o.frequency.setTargetAtTime((hi?pat[1]:pat[0])*dop,t,0.01);sv.g.gain.setTargetAtTime(d>500?0:0.22/(1+(d/14)**2),t,0.08);
  if(sv.pn){const ch=Math.cos(pl.h),sh=Math.sin(pl.h);sv.pn.pan.setTargetAtTime(Math.max(-1,Math.min(1,(dx*sh+dz*ch)/d)),t,0.1);}});}
// fruscio al passaggio: cerca l'auto più vicina e ne pesa velocità relativa e distanza laterale
let pbCar=null,pbT=0;function passBy(t,v){if(!eng.pbg)return;pbT-=1/60;
  if(pbT<=0){pbT=0.12;let best=null,bd=40;for(const c of cars){if(!c.mesh.visible)continue;const d=Math.hypot(c.mesh.position.x-pl.x,c.mesh.position.z-pl.z);if(d<bd){bd=d;best=c;}}pbCar=best;}
  let g=0,pan=0;if(pbCar){const c=pbCar,dx=c.mesh.position.x-pl.x,dz=c.mesh.position.z-pl.z,d=Math.hypot(dx,dz)||1,[pwx,pwz]=getWorldVel();
    const rvx=(c.dx||0)*(c.v||0)-pwx,rvz=(c.dz||0)*(c.v||0)-pwz,rel=Math.hypot(rvx,rvz);
    g=Math.min(0.32,Math.pow(Math.min(1,rel/35),2)*0.42/(1+d*d/10));
    pan=Math.max(-0.9,Math.min(0.9,(dx*Math.sin(pl.h)+dz*Math.cos(pl.h))/d));
    if(!isFinite(g))g=0;}
  eng.pbg.gain.setTargetAtTime(g*(view==='cockpit'?0.8:1)*(CFG.vTraf??1),t,0.05);eng.pbf.frequency.setTargetAtTime(700+Math.min(900,v*12),t,0.1);if(eng.pbp)eng.pbp.pan.setTargetAtTime(pan,t,0.05);}
const ENGK=c=>{const T=c.T||{};if(T.bus||T.truck||/zil|bus|camion|tir/.test(c.kt||''))return{cyl:6,idle:650,red:2300,gb:[0,2.5,5,8,12,16,21],eg:1.5,lp:380,ro:0.9};
  if(/van|daily|furgon/.test(c.kt||''))return{cyl:4,idle:800,red:3800,gb:[0,4,8.5,13,19,26],eg:1.1,lp:520,ro:0.8};
  if(/hellcat|sport|v8/.test(c.kt||''))return{cyl:8,idle:750,red:5200,gb:[0,6,12,19,27,36],eg:1.3,lp:700,ro:0.7};return{cyl:4,idle:850,red:5000,gb:[0,4.5,9,14.5,21,29],eg:1,lp:650,ro:0.6};};
// (v260) motore a scoppi anche per il traffico: [profilo, intonazione]; null = minimo registrato (TSND)
const TPROF=c=>{const T=c.T||{},k=c.kt||'';if(T.bus||k==='bus'||T.truck||k==='camion')return['b6',k==='camion'?1.08:1];if(T.van||/daily|zil|furgone|shvan|amb/.test(k))return['d4',k==='zil'?0.97:1];
  if(k==='hellcat')return['mc',1];if(k==='utilitaria'||k==='miner')return['l4',k==='miner'?1.04:1];if(k==='wagoneer')return['fh',1];return['v6',k==='taxi'?0.92:k==='suv'?0.95:1];};
const PPOOL={};
function pulseNode(prof){const L=PPOOL[prof]||(PPOOL[prof]=[]);const n=L.pop();if(n)return n;if(!GRAINS||!window.__pwReady)return null;
  try{const nd=new AudioWorkletNode(AC,'pulse-engine',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[1],processorOptions:{prof,idle:prof==='b6'?650:prof==='v8'||prof==='mc'?700:prof==='fh'?620:780,seed:(Math.random()*1e9)|0,C:PCONST[prof]}});
    nd.port.postMessage({grains:GRAINS,gsr:22050});nd._p=prof;return nd;}catch(e){return null;}}
function pulseFree(v){if(!v.pn2)return;try{v.pn2.port.postMessage({rpm:0,load:0,on:0});v.pn2.disconnect();}catch(e){}(PPOOL[v.pn2._p]||(PPOOL[v.pn2._p]=[])).push(v.pn2);v.pn2=null;}
function pulsePrep(){if(!AC||!AC.audioWorklet||CFG.pulse===false)return;loadGrains();if(!window.__pwReady&&!window.__pwLoading){window.__pwLoading=1;AC.audioWorklet.addModule('js/scoppi_worklet.js').then(()=>{window.__pwReady=1;}).catch(()=>{});}}
const TSND=c=>{const T=c.T||{},k=c.kt||'';if(T.bus||T.truck||/zil|bus|camion|tir|van|daily|furgon/.test(k))return['camion',T.bus||T.truck?0.82:1];if(/hellcat|sport/.test(k))return['sportiva',1];if(/v8|wagon|taxi/.test(k))return['station',0.95];
  const h=((c.id??c.seed??(c.mesh&&c.mesh.id)??0)*2654435761>>>0)%3;return[['mini','berlina','station'][h],0.95+(h*0.04)];};
function updateTrafficVoices(t){updateSirens(t);if(EXTB.cab&&(updateTrafficVoices.v!==view)){updateTrafficVoices.v=view;extCabin();}if(!tVoices.length)return;tvT-=1/60;
  if(tvT<=0&&tHum){let k=0;for(const c of cars){if(!c.mesh.visible)continue;const d=Math.abs(c.mesh.position.x-pl.x)+Math.abs(c.mesh.position.z-pl.z);if(d<320)k+=Math.min(1,(c.v||0)/8)*(d<120?1:0.5);}const vol=CFG.vTraf??1;tHum.g.gain.setTargetAtTime(Math.min(0.07,k*0.0028)*vol*(view==='cockpit'?0.7:1),t,0.8);tHum.lp.frequency.setTargetAtTime(view==='cockpit'?180:280,t,0.5);}
  if(tvT<=0){tvT=0.25;const near=cars.filter(c=>c.mesh.visible).map(c=>[c,Math.hypot(c.mesh.position.x-pl.x,c.mesh.position.z-pl.z)]).filter(a=>a[1]<130).sort((a,b)=>a[1]-b[1]).slice(0,tVoices.length);
    const keep=new Set(near.map(a=>a[0]));tVoices.forEach(v=>{if(v.car&&!keep.has(v.car))v.car=null;});near.forEach(([c])=>{if(tVoices.some(v=>v.car===c))return;const f=tVoices.find(v=>!v.car);if(f){f.car=c;f.E=ENGK(c);f.S=TSND(c);f.PP=(AC.audioWorklet&&CFG.pulse!==false)?TPROF(c):null;if(f.pn2&&(!f.PP||f.pn2._p!==f.PP[0]))pulseFree(f);
      if(f.sn!==f.S[0]){try{f.ss&&f.ss.stop();}catch(e){}f.ss=null;f.sn=null;}}});}
  const vol=CFG.vTraf??1,ch=Math.cos(pl.h),sh=Math.sin(pl.h);
  tVoices.forEach(v=>{const c=v.car;if(!c||!vol){v.g.gain.setTargetAtTime(0,t,0.2);if(v.pn2&&!c)v.pn2.port.postMessage({rpm:0,load:0,on:0});return;}
    const p=c.mesh.position,dx=p.x-pl.x,dz=p.z-pl.z,d=Math.hypot(dx,dz)||1,[pwx,pwz]=getWorldVel(),cv=Math.abs(c.v||0),cdx=c.dx??Math.cos(c.mesh.rotation.y),cdz=c.dz??-Math.sin(c.mesh.rotation.y);
    const vr=((cdx*cv-pwx)*dx+(cdz*cv-pwz)*dz)/d,dop=Math.max(0.7,Math.min(1.4,343/(343+vr))),E=v.E||(v.E=ENGK(c));
    // marce: i giri salgono dentro ogni marcia e calano al cambio
    let gi=1;while(gi<E.gb.length-1&&cv>E.gb[gi])gi++;const lo=E.gb[gi-1],hi=E.gb[gi],thr=Math.max(0,Math.min(1,(c.a||0)/2+0.25));
    const rpm=cv<0.5?E.idle:E.idle+(E.red*0.75-E.idle)*Math.min(1,(cv-lo)/Math.max(1,hi-lo)*0.8+0.25)+thr*250,fire=rpm/60*E.cyl/2*dop;
    if(!isFinite(fire)||!isFinite(d)){v.g.gain.setTargetAtTime(0,t,0.2);return;}
    v.o.frequency.setTargetAtTime(fire,t,0.06);v.o2.frequency.setTargetAtTime(fire*0.5,t,0.06);v.am.frequency.setTargetAtTime(rpm/60/2*dop,t,0.06);
    // motore a scoppi della voce (se il tipo ne ha uno); il minimo registrato resta per gli altri e finché il motore non è pronto
    if(v.PP&&!v.pn2){pulsePrep();const nd=pulseNode(v.PP[0]);if(nd){nd.connect(v.slp);v.pn2=nd;try{v.ss&&v.ss.stop();}catch(e){}v.ss=null;v.sn=null;}}
    if(v.pn2){v.pn2.port.postMessage({rpm:rpm*v.PP[1]*dop,load:thr,on:1});v.sg.gain.setTargetAtTime(0.9*0.13/(PIDLE[v.PP[0]]||0.15)*(0.75+0.35*thr),t,0.12);v.slp.frequency.setTargetAtTime(d<25?6000:2600,t,0.1);
      v.eg.gain.setTargetAtTime(0,t,0.1);}
    else if(!v.ss&&v.S){const b=SBUF[v.S[0]+'_idle'];if(b){const s2=AC.createBufferSource();s2.buffer=b;s2.loop=true;s2.loopStart=SLOOP[0];s2.loopEnd=SLOOP[1];s2.connect(v.slp);s2.start(t,SLOOP[0]+Math.random()*2.8);v.ss=s2;v.sn=v.S[0];}}
    let wS=0;if(v.ss&&v.S){const q=rpm/E.idle;wS=q<=1.8?1:q>=3.2?0.1:1-(q-1.8)/1.4*0.9;v.ss.playbackRate.setTargetAtTime(Math.max(0.5,Math.min(3.2,q))*v.S[1]*dop,t,0.06);
      v.sg.gain.setTargetAtTime(wS*1.6*(0.6+0.5*thr),t,0.12);v.slp.frequency.setTargetAtTime((d<25?2600:1500)*(0.8+0.4*thr),t,0.1);}
    if(!v.pn2){v.lp.frequency.setTargetAtTime(E.lp*(0.7+0.6*thr)*(d<25?1:0.75),t,0.1);v.eg.gain.setTargetAtTime(E.eg*(0.45+0.55*thr)*(1-0.8*wS),t,0.12);}
    v.bp.frequency.setTargetAtTime(280+cv*22,t,0.15);v.ng.gain.setTargetAtTime(E.ro*Math.min(1.2,cv/16),t,0.15);   /* rotolamento: si somma al motore */
    const att=1/(1+(d/11)**2);v.g.gain.setTargetAtTime(Math.min(0.3,0.22*att)*vol*(view==='cockpit'?0.75:1),t,0.12);
    if(v.pn)v.pn.pan.setTargetAtTime(Math.max(-0.9,Math.min(0.9,(dx*sh+dz*ch)/d)),t,0.1);});}
// avviso morbido "dong" (superamento del limite): due note calde e basse che sfumano, a volume contenuto
function dong(){if(!AC)return;const t0=AC.currentTime,out=ACOUT();[[587,0],[440,0.36]].forEach(([f,dt])=>{const t=t0+dt;
  [[1,0.085],[2.01,0.02],[2.98,0.008]].forEach(([k,a])=>{const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.value=f*k;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a,t+0.012);g.gain.exponentialRampToValueAtTime(0.0008,t+(k===1?1.3:0.6));o.connect(g).connect(out);o.start(t);o.stop(t+1.4);});});}
// suoni dell'esterno (campane, clacson degli altri): vengono da un punto preciso, si sentono attutiti e con l'eco della strada,
// e dall'abitacolo passano attraverso lamiere e vetri (meno acuti, più bassi)
const EXTB={};
function extBus(){if(EXTB.in)return EXTB.in;const i=AC.createGain(),dry=AC.createGain(),wet=AC.createGain(),cv=AC.createConvolver(),cab=AC.createBiquadFilter(),cg=AC.createGain();
  {const n=(AC.sampleRate*2.2)|0,b=AC.createBuffer(2,n,AC.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let k=0;k<n;k++){const t=k/AC.sampleRate;d[k]=(Math.random()*2-1)*Math.exp(-t*2.6)*(t<0.012?t/0.012:1);}}cv.buffer=b;}
  dry.gain.value=0.75;wet.gain.value=0.32;cab.type='lowpass';cab.frequency.value=16000;cab.Q.value=0.5;i.connect(dry).connect(cab);i.connect(cv).connect(wet).connect(cab);cab.connect(cg).connect(ACOUT());Object.assign(EXTB,{in:i,cab,cg});return i;}
function extCabin(){if(!EXTB.cab)return;const ck=view==='cockpit',t=AC.currentTime;EXTB.cab.frequency.setTargetAtTime(ck?1400:16000,t,0.15);EXTB.cg.gain.setTargetAtTime(ck?0.62:1,t,0.15);}
function extSrc(x,z,vol){const d=Math.max(1,Math.hypot(x-pl.x,z-pl.z)),g=AC.createGain(),lp=AC.createBiquadFilter(),pn=AC.createStereoPanner?AC.createStereoPanner():null;
  g.gain.value=vol;lp.type='lowpass';lp.frequency.value=Math.max(700,14000/(1+d/40));lp.Q.value=0.4;   /* da lontano arrivano solo i toni bassi */
  if(pn){const ch=Math.cos(pl.h),sh=Math.sin(pl.h),dx=x-pl.x,dz=z-pl.z;pn.pan.value=Math.max(-0.85,Math.min(0.85,(dx*sh+dz*ch)/d));g.connect(lp).connect(pn).connect(extBus());}else g.connect(lp).connect(extBus());extCabin();return g;}
// campana: parziali non armoniche (tono di "hum", fondamentale, terza minore, quinta, ottava...) che si spengono a velocità diverse
function bellStrike(f,t,a,dst){if(!AC)return;const out=dst||ACOUT();[[0.5,0.5,4.5],[1,1,3.2],[1.19,0.45,2.2],[1.5,0.3,1.8],[2,0.35,1.5],[2.5,0.16,1.0],[3.01,0.12,0.8],[4.17,0.06,0.5]].forEach(([k,w,d])=>{
  const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.value=f*k*(1+(Math.random()-0.5)*0.002);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a*w,t+0.006);g.gain.exponentialRampToValueAtTime(0.00005,t+d*1.6);o.connect(g).connect(out);o.start(t);o.stop(t+d*1.7);});}
// le campane della piazza più vicina battono le ore vere (l'orologio del computer), ogni ora, quante sono le ore (1–12); a mezzogiorno suonano a festa.
// Si sentono da dove sta il campanile, fino a un chilometro e mezzo, attutite dalla distanza e dall'abitacolo
function bellsTick(){if(!AC||!started||paused)return;const now=new Date(),key=now.getDate()*100+now.getHours();if(bellsTick.k==null){bellsTick.k=key;return;}if(bellsTick.k===key)return;bellsTick.k=key;if(now.getMinutes()>1)return;
  const P=(window.__PIAZ||[]).reduce((b,q)=>{const d=Math.hypot(q.x-pl.x,q.z-pl.z);return !b||d<b.d?{d,q}:b;},null);if(!P||P.d>1500)return;
  const vol=0.5*Math.max(0,1-P.d/1500)**1.3/(1+P.d/250);if(vol<0.003)return;const dst=extSrc(P.q.x,P.q.z,vol),t0=AC.currentTime+0.1+P.d/343,f0=P.q.S>36?196:P.q.S>30?262:330,h=now.getHours();   /* il suono arriva in ritardo, come da lontano */
  if(h===12){for(let i=0;i<28;i++){const k=i%3;bellStrike(f0*[1,1.26,1.5][k],t0+i*0.62+(k?0.05:0),k?0.7:1,dst);}}
  else{const n=h%12||12;for(let i=0;i<n;i++)bellStrike(f0,t0+i*2.1,1,dst);}}
function ding(n=3){if(!AC)return;for(let i=0;i<n;i++){const t=AC.currentTime+i*0.32;const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.value=1480;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(0.25,t+0.01);g.gain.exponentialRampToValueAtTime(0.001,t+0.28);o.connect(g).connect(ACOUT());o.start(t);o.stop(t+0.3);}}
let horn=null;
// clacson a due trombe: onde ricche, saturazione e risonanza della membrana; tono diverso per ogni auto
const HORNF={utilitaria:[440,554],berlina:[392,494],sw:[370,466],suv:[330,415],furgone:[294,370],volvo:[392,494],wagoneer:[330,415],hellcat:[370,466],zil:[196,247],daily:[294,370],taxi:[349,440]};
function setHorn(on){if(on&&!horn)hornPush();if(!AC)return;const t=AC.currentTime;
  if(on&&!horn){const g=AC.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(0.16,t+0.018);
    const sh=AC.createWaveShaper(),cu=new Float32Array(256);for(let i=0;i<256;i++){const x=i/128-1;cu[i]=Math.tanh(3*x);}sh.curve=cu;
    const pk=AC.createBiquadFilter();pk.type='peaking';pk.frequency.value=1900;pk.Q.value=1.3;pk.gain.value=9;const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=4200;
    const mix=AC.createGain();mix.gain.value=0.45;mix.connect(sh).connect(pk).connect(lp).connect(g).connect(ACOUT());
    const os=(HORNF[selKey]||[420,520]).map((f,k)=>{const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=k?4:-3;o.connect(mix);o.start();return o;});horn={os,g};}
  else if(!on&&horn){const h=horn;horn=null;h.g.gain.cancelScheduledValues(t);h.g.gain.setTargetAtTime(0,t,0.025);setTimeout(()=>h.os.forEach(o=>{try{o.stop();}catch(e){}}),200);}}

// ================= SIRENE dei mezzi di soccorso nel traffico (ambulanza, polizia, pompieri): bitonali, si sentono da lontano =================
const SIREN={L:[],add(c){if(!AC)return;try{const o=AC.createOscillator(),f=AC.createBiquadFilter(),g=AC.createGain(),pn=AC.createStereoPanner?AC.createStereoPanner():null;o.type=c.em.kind==='fire'?'sawtooth':'triangle';f.type='lowpass';f.frequency.value=2200;g.gain.value=0;
    o.connect(f).connect(g);if(pn){g.connect(pn).connect(ACOUT());}else g.connect(ACOUT());o.start();this.L.push({c,o,g,f,pn});}catch(e){}},
  rem(c){const i=this.L.findIndex(q=>q.c===c);if(i<0)return;const q=this.L[i];try{q.o.stop();}catch(e){}this.L.splice(i,1);},
  tick(){if(!AC||!this.L.length)return;const t=AC.currentTime,fx=Math.cos(pl.h),fz=-Math.sin(pl.h);for(const q of this.L){const c=q.c,p=c.mesh.position,dx=p.x-pl.x,dz=p.z-pl.z,d=Math.hypot(dx,dz);
    const pat={cop:[650,870,0.33],amb:[590,790,0.5],fire:[440,590,0.62]}[c.em.kind]||[600,800,0.5],hi=((simT/pat[2])|0)%2;q.o.frequency.setTargetAtTime(hi?pat[1]:pat[0],t,0.01);
    const v=(paused||pl.ended?0:1)*Math.min(0.09,6/(d+30))*(view==='cockpit'?0.6:1);q.g.gain.setTargetAtTime(v,t,0.1);q.f.frequency.setTargetAtTime(d>200?900:2200,t,0.3);if(q.pn){const side=(dx*fz-dz*fx)/(d||1);q.pn.pan.setTargetAtTime(Math.max(-1,Math.min(1,-side)),t,0.1);}}}};
window.SIREN=SIREN;
// ================= SUONI D'AMBIENTE =================
// città (brusio, clacson, motorini, sirene lontane), zone industriali (rombo, colpi metallici, sfiati, cicalini di retromarcia),
// campagna e montagna (uccelli di giorno, cicale col sole d'estate, grilli la notte), vento in quota, onde al mare e risacca al lago.
// Tutto sintetizzato, dosato secondo luogo e ora: di notte il mondo si abbassa. Si attenua con la velocità e in abitacolo.
const AMB={on:false,t:0,g:null,
  init(){if(!AC||this.g)return;const out=AC.createGain();out.gain.value=0;out.connect(ACOUT());this.g=out;
    const nb=AC.createBuffer(1,AC.sampleRate*4,AC.sampleRate),d=nb.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b=0.985*b+0.015*w;d[i]=w*0.35+b*4;}
    const wb=AC.createBuffer(1,AC.sampleRate*3,AC.sampleRate),wd=wb.getChannelData(0);for(let i=0;i<wd.length;i++)wd[i]=Math.random()*2-1;this.wb=wb;
    const src=(buf)=>{const s=AC.createBufferSource();s.buffer=buf||nb;s.loop=true;s.start(0,Math.random()*2.5);return s;};
    const layer=(type,f,q,buf)=>{const s=src(buf),fl=AC.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q||0.7;const g=AC.createGain();g.gain.value=0;s.connect(fl).connect(g).connect(out);return{g,fl};};
    const lfo=(f,depth,target,off)=>{const o=AC.createOscillator();o.frequency.value=f;const g=AC.createGain();g.gain.value=depth;o.connect(g).connect(target);o.start();if(off!=null)target.value=off;return o;};
    // brusio di città: traffico lontano (grave) + un velo più chiaro
    this.city=layer('lowpass',380);this.city2=layer('bandpass',1100,0.5,wb);
    // zona industriale: rombo cupo e ronzio di macchinari
    this.ind=layer('lowpass',140,1.2);{const o=AC.createOscillator(),g=AC.createGain();o.type='sawtooth';o.frequency.value=98;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=260;g.gain.value=0;o.connect(f).connect(g).connect(out);o.start();this.hum={g};}
    // acqua: onde lunghe al mare (risacca lenta), sciabordio corto al lago
    this.sea=layer('lowpass',700);this.seaM=AC.createGain();this.sea.g.disconnect();this.sea.g.connect(this.seaM).connect(out);lfo(0.085,0.9,this.seaM.gain,0.55);
    this.lake=layer('bandpass',900,0.8,wb);this.lakeM=AC.createGain();this.lake.g.disconnect();this.lake.g.connect(this.lakeM).connect(out);lfo(0.42,0.6,this.lakeM.gain,0.6);
    // vento: fruscio che cambia tono, più forte e a raffiche in quota
    this.wind=layer('bandpass',520,0.6);lfo(0.07,180,this.wind.fl.frequency);this.windM=AC.createGain();this.wind.g.disconnect();this.wind.g.connect(this.windM).connect(out);lfo(0.045,0.7,this.windM.gain,0.75);
    // cicale: rumore stretto sui 5 kHz, pulsato e con il crescendo tipico
    this.cic=layer('bandpass',5200,7,wb);this.cicM=AC.createGain();this.cic.g.disconnect();this.cic.g.connect(this.cicM).connect(out);{const o=AC.createOscillator();o.type='square';o.frequency.value=42;const g=AC.createGain();g.gain.value=0.45;o.connect(g).connect(this.cicM.gain);o.start();this.cicM.gain.value=0.55;}lfo(0.12,0.25,this.cic.fl.Q);
    this.lv={};this.nb=0;this.nc=0;this.ne=0;},
  chirp(v,kind){const t=AC.currentTime,mt=kind==='m',n=mt?1+(Math.random()*2|0):2+(Math.random()*5|0),f0=mt?1800+Math.random()*900:2400+Math.random()*2200,sp=0.05+Math.random()*0.08,dn=Math.random()<0.4;
    for(let i=0;i<n;i++){const o=AC.createOscillator(),g=AC.createGain(),t0=t+i*(sp+0.025+Math.random()*0.03);o.type='sine';o.frequency.setValueAtTime(f0*(1+Math.random()*0.12)*(dn?1.3:1),t0);o.frequency.exponentialRampToValueAtTime(f0*(dn?0.85:1.35+Math.random()*0.4),t0+sp*0.8);
      g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(v,t0+0.008);g.gain.exponentialRampToValueAtTime(0.0005,t0+sp);o.connect(g).connect(this.g);o.start(t0);o.stop(t0+sp+0.02);}
    if(mt&&Math.random()<0.25)this.call(v*1.2);},
  call(v){const t=AC.currentTime+0.3;[0,0.42].forEach((d2,i)=>{const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.setValueAtTime(i?1250:1560,t+d2);g.gain.setValueAtTime(0,t+d2);g.gain.linearRampToValueAtTime(v,t+d2+0.03);g.gain.exponentialRampToValueAtTime(0.0005,t+d2+0.35);o.connect(g).connect(this.g);o.start(t+d2);o.stop(t+d2+0.4);});},   /* il cuculo o la cincia lontana */
  cricket(v){const t=AC.currentTime,o=AC.createOscillator(),am=AC.createGain(),g=AC.createGain(),p=AC.createOscillator(),pg=AC.createGain();o.frequency.value=4200+Math.random()*600;p.type='square';p.frequency.value=28+Math.random()*8;pg.gain.value=0.5;am.gain.value=0.5;p.connect(pg).connect(am.gain);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+0.05);g.gain.setValueAtTime(v,t+0.35);g.gain.linearRampToValueAtTime(0,t+0.45);o.connect(am).connect(g).connect(this.g);o.start(t);p.start(t);o.stop(t+0.5);p.stop(t+0.5);},
  horn(v){const t=AC.currentTime,o=AC.createOscillator(),f=AC.createBiquadFilter(),g=AC.createGain();o.type='sawtooth';o.frequency.value=330+Math.random()*120;f.type='lowpass';f.frequency.value=700;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+0.02);g.gain.setValueAtTime(v,t+0.25+Math.random()*0.3);g.gain.linearRampToValueAtTime(0,t+0.65);o.connect(f).connect(g).connect(this.g);o.start(t);o.stop(t+0.7);},
  noiseHit(v,f,q,dur,att){const t=AC.currentTime,s=AC.createBufferSource();s.buffer=this.wb;const fl=AC.createBiquadFilter();fl.type='bandpass';fl.frequency.value=f;fl.Q.value=q;const g=AC.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+(att||0.004));g.gain.exponentialRampToValueAtTime(0.0003,t+dur);s.connect(fl).connect(g).connect(this.g);s.start(t,Math.random()*2);s.stop(t+dur+0.05);},
  clank(v){this.noiseHit(v,600+Math.random()*1800,9,0.5+Math.random()*0.6);const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();o.type='triangle';o.frequency.value=180+Math.random()*500;g.gain.setValueAtTime(v*0.6,t);g.gain.exponentialRampToValueAtTime(0.0003,t+0.9);o.connect(g).connect(this.g);o.start(t);o.stop(t+1);},
  beep(v){const t=AC.currentTime;for(let i=0;i<6;i++){const o=AC.createOscillator(),g=AC.createGain(),t0=t+i*0.9;o.type='square';o.frequency.value=1150;g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(v,t0+0.01);g.gain.setValueAtTime(v,t0+0.42);g.gain.linearRampToValueAtTime(0,t0+0.45);const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=1800;o.connect(f).connect(g).connect(this.g);o.start(t0);o.stop(t0+0.5);}},
  siren(v){const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain(),f=AC.createBiquadFilter();o.type='triangle';f.type='lowpass';f.frequency.value=1400;for(let i=0;i<8;i++){o.frequency.setValueAtTime(660,t+i*0.65);o.frequency.setValueAtTime(880,t+i*0.65+0.32);}
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+1.5);g.gain.linearRampToValueAtTime(v,t+3.5);g.gain.linearRampToValueAtTime(0,t+5.2);o.connect(f).connect(g).connect(this.g);o.start(t);o.stop(t+5.3);},
  scooter(v){const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain(),f=AC.createBiquadFilter();o.type='sawtooth';f.type='bandpass';f.frequency.value=900;f.Q.value=2;o.frequency.setValueAtTime(70,t);o.frequency.linearRampToValueAtTime(140,t+1.6);o.frequency.linearRampToValueAtTime(95,t+3);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+1);g.gain.linearRampToValueAtTime(0,t+3.2);o.connect(f).connect(g).connect(this.g);o.start(t);o.stop(t+3.3);},
  // (v220) voci e risate da un locale: brevi raffiche nel registro della voce, a ritmo di conversazione
  chatter(v){const t=AC.currentTime,n=4+(Math.random()*6|0);for(let i=0;i<n;i++){const t0=t+i*(0.18+Math.random()*0.35),s=AC.createBufferSource();s.buffer=this.wb;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=380+Math.random()*900;f.Q.value=4+Math.random()*4;const g=AC.createGain();const d=0.12+Math.random()*0.25;
      g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(v*(0.5+Math.random()*0.7),t0+0.03);g.gain.linearRampToValueAtTime(0,t0+d);s.connect(f).connect(g).connect(this.g);s.start(t0,Math.random()*2);s.stop(t0+d+0.05);}
    if(Math.random()<0.3){const t1=t+0.4+Math.random(),o=AC.createOscillator(),g=AC.createGain();o.type='triangle';o.frequency.value=260+Math.random()*120;g.gain.setValueAtTime(0,t1);for(let k=0;k<4;k++){g.gain.linearRampToValueAtTime(v*0.35,t1+k*0.11+0.03);g.gain.linearRampToValueAtTime(0,t1+k*0.11+0.09);}o.connect(g).connect(this.g);o.start(t1);o.stop(t1+0.5);}},
  // musica attutita che esce da un bar: cassa e basso per qualche secondo
  barMusic(v){const t=AC.currentTime,bpm=96+Math.random()*30,b=60/bpm,notes=[55,55,65.4,49];for(let i=0;i<16;i++){const t0=t+i*b/2;if(i%2===0){const o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(110,t0);o.frequency.exponentialRampToValueAtTime(45,t0+0.12);g.gain.setValueAtTime(v,t0);g.gain.exponentialRampToValueAtTime(0.0005,t0+0.18);o.connect(g).connect(this.g);o.start(t0);o.stop(t0+0.2);}
      const o2=AC.createOscillator(),g2=AC.createGain(),f=AC.createBiquadFilter();o2.type='sawtooth';o2.frequency.value=notes[(i>>2)%4];f.type='lowpass';f.frequency.value=260;g2.gain.setValueAtTime(v*0.45,t0);g2.gain.exponentialRampToValueAtTime(0.0005,t0+b/2*0.9);o2.connect(f).connect(g2).connect(this.g);o2.start(t0);o2.stop(t0+b/2);}},
  // saracinesca che si abbassa
  shutter(v){const t=AC.currentTime,s=AC.createBufferSource();s.buffer=this.wb;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=1500;f.Q.value=0.9;const g=AC.createGain(),d=1.2+Math.random()*0.8;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+0.1);
    for(let k=0;k<d*14;k++)g.gain.setValueAtTime(v*(0.5+0.5*((k%2))),t+0.1+k/14);g.gain.linearRampToValueAtTime(0,t+d);s.connect(f).connect(g).connect(this.g);s.start(t,Math.random()*2);s.stop(t+d+0.1);setTimeout(()=>{try{this.noiseHit(v*1.4,400,1,0.35);}catch(e){}},d*1000);},
  dog(v){const t=AC.currentTime,n=1+(Math.random()*3|0);for(let i=0;i<n;i++){const t0=t+i*(0.35+Math.random()*0.2),o=AC.createOscillator(),g=AC.createGain(),f=AC.createBiquadFilter();o.type='sawtooth';o.frequency.setValueAtTime(420,t0);o.frequency.exponentialRampToValueAtTime(260,t0+0.14);f.type='bandpass';f.frequency.value=800;f.Q.value=1.5;
    g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(v,t0+0.01);g.gain.exponentialRampToValueAtTime(0.0003,t0+0.18);o.connect(f).connect(g).connect(this.g);o.start(t0);o.stop(t0+0.2);}},
  tick(dt){SIREN.tick();if(!AC||!started||!NW)return;const on=CFG.amb!==false&&!paused&&!pl.ended&&AC.state==='running';if(!this.g){if(!on)return;this.init();}
    const t=AC.currentTime;this.g.gain.setTargetAtTime(on?(view==='cockpit'?0.55:1)*Math.max(0.25,1-Math.abs(pl.vx)/38)*(CFG.vAmb??1):0,t,0.4);if(!on)return;
    const day=Math.max(0,Math.min(1,DAYLV)),act=0.35+0.65*day,L=this.lv;
    // (v216) uccelli, grilli, cicale e cani si sentono solo da fermi o andando pianissimo: pieni sotto i 5 km/h, spariti sopra i 25
    const natK=Math.max(0,Math.min(1,1-(Math.abs(pl.vx||0)-1.4)/5.6));   // di notte tutto più quieto
    this.t-=dt;if(this.t<=0){bellsTick();this.t=0.5;const x=pl.x,z=pl.z,C=NW.cityAt(x,z),ind=NWT&&NWT.indAt&&NWT.indAt(x,z),city=!!C&&!ind,h=pl.terrH||0,rain=WX==='rain';
      let sea=0,lake=0;for(const[a,b]of[[90,0],[-90,0],[0,90],[0,-90],[0,0],[60,60],[-60,-60]]){const w=waterLv(x+a,z+b);if(w){if(w.lv<1)sea++;else lake++;}}
      const big=C&&C.r1>800,cact=0.6+0.4*day;L.city=city?(big?0.07:0.042)*cact:0;L.city2=city?(big?0.022:0.012)*cact:0;   /* (v220) la città non tace col buio */L.ind=ind?0.07*(0.55+0.45*day):0;L.hum=ind?0.012*(0.5+0.5*day):0;
      L.sea=sea?Math.min(0.09,0.025+sea*0.012):0;L.lake=lake?Math.min(0.03,0.008+lake*0.004):0;
      const mt=h>650;L.mt=mt;L.wind=!C&&h>260?Math.min(0.075,0.012+(h-260)/3600)*(rain?1.4:1):(rain?0.012:0.005);
      L.birds=(!C||!big)&&!rain&&day>0.25?(C?0.25:mt?0.6:1)*day:0;L.crick=!C&&day<0.2&&!rain&&h<1100?1:0;
      const warm=WX==='clear'&&day>0.7&&!C&&h<550&&!sea;L.cic=warm?0.016*(day-0.7)/0.3:0;
      this.city.g.gain.setTargetAtTime(L.city,t,1.5);this.city2.g.gain.setTargetAtTime(L.city2,t,1.5);this.ind.g.gain.setTargetAtTime(L.ind,t,1.5);this.hum.g.gain.setTargetAtTime(L.hum,t,2);
      this.sea.g.gain.setTargetAtTime(L.sea,t,2);this.lake.g.gain.setTargetAtTime(L.lake,t,2);this.wind.g.gain.setTargetAtTime(L.wind,t,2);this.cic.g.gain.setTargetAtTime(L.cic*natK,t,3);this.ind_=ind;this.city_=city;this.big_=big;}
    this.nb-=dt;if(L.birds&&natK>0.05&&this.nb<=0){this.nb=0.6+Math.random()*3.2/L.birds;this.chirp((0.01+Math.random()*0.014)*(0.5+0.5*day)*natK,L.mt?'m':'');}
    this.nc-=dt;if(L.crick&&natK>0.05&&this.nc<=0){this.nc=0.35+Math.random()*1.0;this.cricket((0.006+Math.random()*0.006)*natK);}
    this.ne-=dt;if(this.ne<=0){this.ne=(this.city_?0.7:1)+Math.random()*(this.city_?2.2:3);const r=Math.random(),natK2=Math.max(0.35,natK);   /* voci e musica si sentono meglio andando piano */
      if(this.city_){const nt=day<0.4;if(r<0.22)this.horn(0.006+Math.random()*0.008);else if(r<0.4)this.scooter(0.006+Math.random()*0.005);else if(this.big_&&r<0.45)this.siren(0.004+Math.random()*0.004);else if(r<(nt?0.68:0.55))this.chatter((nt?0.012:0.007)*natK2);else if(nt&&r<0.8)this.barMusic(0.01*natK2);else if(nt&&r<0.85)this.shutter(0.006);else if(nt&&r<0.92)this.dog(0.006);}
      else if(this.ind_){if(r<0.45*(0.4+0.6*day))this.clank(0.012+Math.random()*0.02);else if(r<0.6*(0.4+0.6*day))this.noiseHit(0.02,3000,0.8,1.6,0.3);else if(r<0.68*day)this.beep(0.006);}
      else if(day<0.3&&r<0.12&&natK>0.3)this.dog(0.004*natK);}}};
window.__audio=()=>({eng,AC,tVoices,SBUF,IGN});
