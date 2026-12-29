// Guido · 08 comandi — parte del codice del gioco (i file in js/ condividono lo stesso spazio globale e vengono eseguiti in ordine)
// ================= INPUT =================
const keys={};
// ================= COMANDI RIMAPPABILI (tastiera e gamepad) =================
const CTRL_DEF={keys:{thr:['KeyA',''],brk:['KeyZ',''],cruise:['KeyS',''],crUp:['KeyW',''],crDn:['KeyB',''],lim:['KeyI',''],left:['Comma',''],right:['Period',''],hb:['Space',''],horn:['KeyH',''],
    gD:['KeyD',''],gR:['KeyR',''],lights:['Digit2','KeyL'],view:['KeyC',''],blL:['KeyQ',''],blR:['KeyE',''],haz:['Digit3','KeyX'],pause:['KeyP',''],end:['KeyF',''],unflip:['Enter',''],car:['KeyV',''],radio:['ArrowRight','KeyM'],radioP:['ArrowLeft','KeyN'],navMute:['KeyU',''],flash:['KeyG',''],volUp:['ArrowUp','NumpadAdd'],volDn:['ArrowDown','NumpadSubtract'],map:['Tab','KeyT'],photo:['KeyO',''],rec:['KeyJ',''],lookL:['Numpad4',''],lookB:['Numpad2',''],lookR:['Numpad6',''],ign:['KeyK',''],park:['Digit1','KeyY'],wip:['Digit4',''],high:['Digit5',''],radioPw:['Digit6','']},
  pad:{steer:{a:0,s:1},pedal:{mode:'trig',a:'auto',s:-1},look:{a:-1,auto:1},thrA:{a:-1,rest:0,full:1},brkA:{a:-1,rest:0,full:1},
    btn:{cruise:-1,crUp:12,crDn:13,lim:-1,gD:-1,gR:-1,radioP:-1,navMute:-1,gear:5,horn:4,view:0,lights:3,haz:2,blL:14,blR:15,hb:1,unflip:1,car:-1,radio:-1,flash:-1,volUp:-1,volDn:-1,map:-1,photo:-1,rec:-1,lookL:-1,lookB:-1,lookR:-1,ign:8,park:10,wip:-1,high:-1,radioPw:-1}}};
const CTRL_LBL={thr:'Acceleratore',brk:'Freno',cruise:'Regolatore di velocità sì/no',crUp:'Regolatore +5 km/h (lo inserisce se è spento)',crDn:'Regolatore −5 km/h',lim:'Limitatore ai limiti della strada sì/no',left:'Sterzo a sinistra',right:'Sterzo a destra',hb:'Freno a mano',horn:'Clacson',gD:'Marcia D',gR:'Retromarcia R',
  lights:'Fari',view:'Cambia vista',blL:'Freccia sinistra',blR:'Freccia destra',haz:'Quattro frecce',pause:'Pausa',end:'Fine corsa',unflip:'Raddrizza auto',gear:'Cambio D↔R',car:'Cambia auto',radio:'Autoradio (stazione successiva)',radioP:'Autoradio (stazione precedente)',navMute:'Voce del navigatore sì/no',flash:'Lampeggio abbaglianti',volUp:'Volume radio +',volDn:'Volume radio −',map:'Mappa grande',photo:'Scatta una foto (va nell\'Album)',rec:'Registra clip, avvia/ferma (va nell\'Album)',lookL:'Guarda a sinistra (tenere premuto)',lookB:'Guarda dietro (tenere premuto)',lookR:'Guarda a destra (tenere premuto)',ign:'Avviamento / spegnimento del motore',park:'Freno di stazionamento (P) inserito / tolto',wip:'Tergicristalli (automatici / accesi / spenti)',high:'Abbaglianti accesi / spenti',radioPw:'Autoradio accesa / spenta'};
// ordine in cui i comandi compaiono nelle pagine di assegnazione, raggruppati
const CTRL_ORD=[['Guida',['ign','park','thr','brk','left','right','hb','gD','gR','gear']],['Regolatore e limitatore',['cruise','crUp','crDn','lim']],['Luci e segnali',['lights','high','flash','haz','blL','blR','wip','horn']],
  ['Visuale',['view','lookL','lookB','lookR','map']],['Autoradio',['radioPw','radio','radioP','volUp','volDn']],['Altro',['photo','rec','unflip','car','pause','end']]];
let CTRL=JSON.parse(JSON.stringify(CTRL_DEF));
try{const sv=JSON.parse(localStorage.getItem('sim_ctrl')||'null');if(sv){
  if(sv.keys&&!sv.k265){const OLD={thr:['KeyA','ArrowUp'],brk:['KeyZ','ArrowDown'],left:['Comma','ArrowLeft'],right:['Period','ArrowRight'],lights:['KeyL',''],haz:['KeyX',''],radio:['KeyM',''],radioP:['KeyN',''],
      volUp:['Equal','NumpadAdd'],volDn:['Minus','NumpadSubtract'],lookL:['Digit1','Numpad4'],lookB:['Digit2','Numpad2'],lookR:['Digit3','Numpad6'],park:['KeyY','']};
    // (v265) funzioni dell'auto sui tasti numerici e autoradio sulle frecce: si aggiornano le scelte rimaste come in origine, quelle personalizzate restano
    for(const k in OLD)if(JSON.stringify(sv.keys[k])===JSON.stringify(OLD[k]))delete sv.keys[k];
    const NEWC=['Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
    for(const k in sv.keys){const v=sv.keys[k];if(Array.isArray(v))sv.keys[k]=v.map(c=>NEWC.includes(c)&&!(CTRL_DEF.keys[k]||[]).includes(c)?'':c);}}
  Object.assign(CTRL.keys,sv.keys||{});if(sv.pad){Object.assign(CTRL.pad,sv.pad);CTRL.pad.btn=Object.assign({},CTRL_DEF.pad.btn,sv.pad.btn||{});}}}catch(e){}
// gamepad v147+: gas e freno sui grilletti (non più sulla levetta), clacson e cambio passano ai dorsali; la levetta destra serve per guardarsi attorno
if(!CFG.padV4){CFG.pdrap=1.6;CFG.pret=2.5;CFG.pcurve=0.5;CFG.pgas=2;CFG.padV4=1;try{localStorage.setItem('sim_cfg',JSON.stringify(CFG));}catch(e){}}   // v163: regolazioni dello sterzo riportate a valori medi (la rapidità al minimo rendeva lo sterzo in ritardo)
if(!CFG.padV5){CFG.pcurve=0.5;CFG.padV5=1;if(CFG.aids===2)CFG.aids=1;try{localStorage.setItem('sim_cfg',JSON.stringify(CFG));}catch(e){}}   // v169: la levetta chiede una curva a ogni velocità (la sensibilità al centro cambia significato); tolto il profilo "Con aiuti alla guida"
if(!CTRL.pad.v3){CTRL.pad=JSON.parse(JSON.stringify(CTRL_DEF.pad));CTRL.pad.v2=1;CTRL.pad.v3=1;['jdz','pcurve','pdrap','pret','jgain','psteer','pthr','pvmax','prap','pprec'].forEach(k=>delete CFG[k]);CFG.padV2=1;
  try{localStorage.setItem('sim_ctrl',JSON.stringify(CTRL));localStorage.setItem('sim_cfg',JSON.stringify(CFG));}catch(e){}}   // v149: impostazioni del gamepad riportate ai valori consigliati
{const P=CTRL.pad;if(!CTRL.pad.v2){if(P.pedal.mode==='one')P.pedal.mode='trig';if(P.btn.horn===6)P.btn.horn=4;if(P.btn.gear===7)P.btn.gear=5;P.look=P.look||{a:2};CTRL.pad.v2=1;try{localStorage.setItem('sim_ctrl',JSON.stringify(CTRL));}catch(e){}}
  Object.keys(CTRL_DEF.keys).forEach(k=>{if(!CTRL.keys[k])CTRL.keys[k]=CTRL_DEF.keys[k].slice();});if(!CFG.padV2){CFG.jdz=Math.max(CFG.jdz??0.12,0.12);CFG.padV2=1;try{localStorage.setItem('sim_cfg',JSON.stringify(CFG));}catch(e){}}}
{const K=CTRL.keys,BT=CTRL.pad.btn;if(!CTRL.pad.cruV1){delete K.hold;['cruise','crUp','crDn','lim'].forEach(a=>{K[a]=(K[a]||CTRL_DEF.keys[a]).map(c=>c&&Object.keys(K).some(o=>o!==a&&K[o].includes(c))?'':c);
  if(BT[a]>=0&&Object.keys(BT).some(o=>o!==a&&BT[o]===BT[a]))BT[a]=-1;});CTRL.pad.cruV1=1;try{localStorage.setItem('sim_ctrl',JSON.stringify(CTRL));}catch(e){}}}   // v169: regolatore e limitatore al posto di "mantieni velocità"
function saveCtrl(){try{localStorage.setItem('sim_ctrl',JSON.stringify(CTRL));}catch(e){}}
if(!CTRL.k265){CTRL.k265=1;saveCtrl();}
// niente più volante e pedaliera: una vecchia calibrazione faceva trattare anche il gamepad come un volante (levetta = angolo delle ruote, sterzo istantaneo)
if(CTRL.pad&&CTRL.pad.cal){delete CTRL.pad.cal;saveCtrl();}
const actOf=code=>{for(const k in CTRL.keys)if(CTRL.keys[k].includes(code)&&code)return k;return null;};
const keyName=c=>!c?'—':({ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→'}[c])||c.replace(/^Key/,'').replace(/^Digit/,'').replace('Arrow','Freccia ').replace('Comma',',').replace('Period','.').replace('Space','Spazio').replace('Enter','Invio').replace('Shift','Maiusc ').replace('Control','Ctrl ');
let ctrlWait=null;   // {kind:'key',act,slot} | {kind:'btn',act} | {kind:'axis',what}
function ctrlUI(){const kb=document.getElementById('kbBody'),bx=document.getElementById('padBody');if(!kb||!bx)return;
  const P=CTRL.pad,ax=a=>a==='auto'?'auto':(a<0?'—':'asse '+a);
  let h='<h3>Tasti</h3><table>';
  CTRL_ORD.forEach(([g,L])=>{const ks=L.filter(k=>k in CTRL.keys);if(!ks.length)return;h+=`<tr><td colspan=3 class="cgrp">${g}</td></tr>`;ks.forEach(k=>{h+=`<tr><td>${CTRL_LBL[k]}</td>`+[0,1].map(i=>`<td><button class="sm cb" data-k="${k}" data-i="${i}">${ctrlWait&&ctrlWait.act===k&&ctrlWait.slot===i?'premi…':keyName(CTRL.keys[k][i])}</button></td>`).join('')+'</tr>';});});
  h+='</table><p class="note">Clicca un comando e premi il tasto. Canc toglie il tasto, Esc annulla.</p>';kb.innerHTML=h;
  h='<h3>Comandi del gamepad</h3><table>';
  h+=`<tr><td>Sterzo</td><td colspan=2><button class="sm ca" data-w="steer">${ctrlWait&&ctrlWait.what==='steer'?'gira a destra…':ax(P.steer.a)+(P.steer.s<0?' (invertito)':'')}</button></td></tr>`;
  h+=`<tr><td>Gas e freno</td><td colspan=2><select id="pedMode"><option value="trig"${P.pedal.mode!=='two'?' selected':''}>grilletti (destro gas, sinistro freno)</option><option value="two"${P.pedal.mode==='two'?' selected':''}>due assi da assegnare</option></select></td></tr>`;
  if(P.pedal.mode==='two'){h+=`<tr><td>Asse acceleratore</td><td colspan=2><button class="sm ca" data-w="thrA">${ctrlWait&&ctrlWait.what==='thrA'?'premi a fondo…':(P.thrA.b>=0?'grilletto (pulsante '+P.thrA.b+')':ax(P.thrA.a))}</button></td></tr>`;
    h+=`<tr><td>Asse freno</td><td colspan=2><button class="sm ca" data-w="brkA">${ctrlWait&&ctrlWait.what==='brkA'?'premi a fondo…':(P.brkA.b>=0?'grilletto (pulsante '+P.brkA.b+')':ax(P.brkA.a))}</button></td></tr>`;}
  {const L=P.look||{},m=L.none?'none':(L.a>=0&&!L.auto?'ax':'auto');h+=`<tr><td>Guardarsi attorno (levetta)</td><td><select id="lookMode"><option value="auto"${m==='auto'?' selected':''}>levetta destra</option><option value="ax"${m==='ax'?' selected':''}>levetta da assegnare</option><option value="none"${m==='none'?' selected':''}>nessuna levetta</option></select></td><td>${m==='ax'?`<button class="sm ca" data-w="look">${ctrlWait&&ctrlWait.what==='look'?'muovi la levetta a destra…':'asse '+L.a}</button>`:''}</td></tr>`;}
  {const L=P.lever||(P.lever={mode:'one'}),nm=q=>!q?'—':q.t==='b'?'pulsante '+q.i:'asse '+q.i+(q.s>0?' +':' −'),w=x=>ctrlWait&&ctrlWait.kind==='lever'&&ctrlWait.which===x;
   h+=`<tr><td>Leva del cambio</td><td colspan=2><select id="levMode"><option value="one"${L.mode!=='two'?' selected':''}>un comando: alterna D e R</option><option value="two"${L.mode==='two'?' selected':''}>indietro = D, avanti = R</option></select></td></tr>`;
   if(L.mode==='two'){h+=`<tr><td>Leva indietro → D</td><td colspan=2><button class="sm cl" data-w="D">${w('D')?'tira la leva indietro…':nm(L.D)}</button></td></tr>`;h+=`<tr><td>Leva avanti → R</td><td colspan=2><button class="sm cl" data-w="R">${w('R')?'spingi la leva avanti…':nm(L.R)}</button></td></tr>`;}}
  CTRL_ORD.forEach(([g,L])=>{const ks=L.filter(k=>k in P.btn&&!(P.lever&&P.lever.mode==='two'&&(k==='gear'||k==='gD'||k==='gR')));if(!ks.length)return;h+=`<tr><td colspan=3 class="cgrp">${g}</td></tr>`;ks.forEach(k=>{h+=`<tr><td>${CTRL_LBL[k]}</td><td colspan=2><button class="sm cp" data-k="${k}">${ctrlWait&&ctrlWait.kind==='btn'&&ctrlWait.act===k?'premi un pulsante…':(P.btn[k]<0?'—':'pulsante '+P.btn[k])}</button></td></tr>`;});});
  h+='</table><p class="note">Clicca un comando, poi muovi la levetta o premi il pulsante sul gamepad. Esc annulla.</p>';
  bx.innerHTML=h;if(typeof padDevs==='function')padDevs();
  kb.querySelectorAll('.cb').forEach(b=>b.onclick=()=>{ctrlWait={kind:'key',act:b.dataset.k,slot:+b.dataset.i};ctrlUI();});
  bx.querySelectorAll('.cp').forEach(b=>b.onclick=()=>{ctrlWait={kind:'btn',act:b.dataset.k,base:padSnap()};ctrlUI();});
  bx.querySelectorAll('.cl').forEach(b=>b.onclick=()=>{ctrlWait={kind:'lever',which:b.dataset.w,base:padSnap()};ctrlUI();});
  {const lm=document.getElementById('levMode');if(lm)lm.onchange=()=>{P.lever.mode=lm.value;saveCtrl();ctrlUI();};}
  bx.querySelectorAll('.ca').forEach(b=>b.onclick=()=>{ctrlWait={kind:'axis',what:b.dataset.w,base:padSnap()};ctrlUI();});
  const pm=document.getElementById('pedMode');if(pm)pm.onchange=()=>{P.pedal.mode=pm.value;saveCtrl();ctrlUI();};
  const lm=document.getElementById('lookMode');if(lm)lm.onchange=()=>{const v=lm.value;P.look=v==='none'?{a:-1,none:1}:v==='auto'?{a:-1,auto:1}:{a:(P.look&&P.look.a>=0?P.look.a:2)};saveCtrl();ctrlUI();};
}
// volante/pedaliera: tra i dispositivi collegati sceglie quello vero (con assi), preferendo quello calibrato; ignora cuffie, tastiere e dispositivi virtuali senza assi
function padList(){return(navigator.getGamepads?[...navigator.getGamepads()]:[]).filter(g=>g&&g.connected!==false);}
// il gamepad scelto nella pagina Comandi (CFG.padId); se non c'è, quello con più assi
function padMain(){const L=padList();if(!L.length)return null;const id=CFG.padId;
  if(id){const m=L.find(g=>g.id===id&&g.axes.length);if(m)return m;}
  const A=L.filter(g=>g.axes.length>=1);if(!A.length)return L[0];const sc=g=>(g.mapping==='standard'?100:0)+Math.min(g.buttons.length,20)*3+Math.min(g.axes.length,8);   // un gamepad vero: mappatura standard e tanti pulsanti (i dispositivi virtuali hanno tanti assi ma niente pulsanti)
  return A.sort((a,b)=>(sc(b)-sc(a))||(b.timestamp-a.timestamp))[0];}
function padSnap(){const m={};for(const g of padList())m[g.index]={ax:[...g.axes],bt:g.buttons.map(b=>b.pressed||b.value>0.5)};return m;}
// cattura dei tasti prima del gioco
addEventListener('keydown',e=>{if(ctrlWait&&ctrlWait.kind!=='key'&&e.code==='Escape'){ctrlWait=null;ctrlUI();return;}if(!ctrlWait||ctrlWait.kind!=='key')return;e.preventDefault();e.stopImmediatePropagation();
  if(e.code==='Escape'){ctrlWait=null;ctrlUI();return;}
  const {act,slot}=ctrlWait;if(e.code==='Delete'||e.code==='Backspace')CTRL.keys[act][slot]='';
  else{for(const k in CTRL.keys)CTRL.keys[k]=CTRL.keys[k].map(c=>c===e.code?'':c);CTRL.keys[act][slot]=e.code;}
  ctrlWait=null;saveCtrl();ctrlUI();},true);
// cattura di assi e pulsanti del gamepad
// si ascoltano tutti i gamepad collegati: quello che si muove diventa il gamepad scelto
(function padPoll(){if(ctrlWait&&ctrlWait.kind!=='key'){for(const gp of padList()){if(!ctrlWait)break;
    if(!ctrlWait.base[gp.index]){ctrlWait.base[gp.index]={ax:[...gp.axes],bt:gp.buttons.map(b=>b.pressed||b.value>0.5)};continue;}
    {const B=ctrlWait.base[gp.index],pick=()=>{if(CFG.padId!==gp.id){CFG.padId=gp.id;try{localStorage.setItem('sim_cfg',JSON.stringify(CFG));}catch(e){}}};
      if(ctrlWait.kind==='lever'){const P=CTRL.pad,L=P.lever||(P.lever={mode:'two'});let q=null;const i=gp.buttons.findIndex((b,j)=>(b.pressed||b.value>0.5)&&!B.bt[j]);
        if(i>=0){q={t:'b',i};Object.keys(P.btn).forEach(k=>{if(P.btn[k]===i)P.btn[k]=-1;});}
        else{let bi=-1,bd=0;gp.axes.forEach((v,j)=>{const d=v-(B.ax[j]||0);if(Math.abs(d)>Math.abs(bd)){bd=d;bi=j;}});if(bi>=0&&Math.abs(bd)>0.5&&bi!==P.steer.a)q={t:'a',i:bi,s:bd>0?1:-1,rest:B.ax[bi]||0};}
        if(q){pick();L[ctrlWait.which]=q;ctrlWait=null;saveCtrl();ctrlUI();}}
      else if(ctrlWait.kind==='btn'){const i=gp.buttons.findIndex((b,j)=>(b.pressed||b.value>0.5)&&!B.bt[j]);if(i>=0){pick();CTRL.pad.btn[ctrlWait.act]=i;ctrlWait=null;saveCtrl();ctrlUI();}}
      else{const w0=ctrlWait.what;
        // gas e freno: i grilletti analogici di quasi tutti i gamepad sono "pulsanti" con un valore da 0 a 1, non assi
        if(w0==='thrA'||w0==='brkA'){const axMoved=gp.axes.some((v,j)=>j!==CTRL.pad.steer.a&&Math.abs(v-(B.ax[j]||0))>0.6);const i=gp.buttons.findIndex((b,j)=>(b.value||0)>0.5&&!B.bt[j]);
          if(!axMoved&&i>=0){CTRL.pad[w0]={a:-1,b:i};pick();ctrlWait=null;saveCtrl();ctrlUI();continue;}}   /* se il grilletto muove anche un asse, si preferisce l'asse (è quello analogico) */
        let bi=-1,bd=0;gp.axes.forEach((v,j)=>{const d=v-(B.ax[j]||0);if(Math.abs(d)>Math.abs(bd)){bd=d;bi=j;}});
        if(bi>=0&&Math.abs(bd)>0.6){const w=ctrlWait.what,P=CTRL.pad;
          if(w==='steer')P.steer={a:bi,s:bd>0?1:-1};
          else if(w==='pedal')P.pedal={mode:'one',a:bi,s:bd>0?1:-1};
          else{const r=B.ax[bi]||0;P[w]={a:bi,rest:r,full:r<-0.6&&bd>0?1:r>0.6&&bd<0?-1:Math.sign(bd)};}
          pick();ctrlWait=null;saveCtrl();ctrlUI();}}}}}
  requestAnimationFrame(padPoll);})();
const KEYMAP=CTRL.keys;
const kd=list=>list.some(k=>keys[k]);
addEventListener('keydown',e=>{const tg=e.target&&e.target.tagName;if(tg==='INPUT'||tg==='TEXTAREA'||tg==='SELECT')return;if(e.repeat){keys[e.code]=true;return;}keys[e.code]=true;
  if(e.code==='Escape'&&menu.style.display==='flex'&&started&&!pl.ended&&typeof hideMenu==='function'){hideMenu();e.preventDefault();return;}
  const A=actOf(e.code);
  if(PHOTO.on){if(e.code==='Escape'||A==='photo')photoToggle();else if(e.code==='Space'||e.code==='Enter')photoShot();e.preventDefault();return;}
  if(MAP.on){if(e.code==='Escape'||A==='map')mapToggle();e.preventDefault();return;}
  if(started&&!HOME.mode&&HOME.swapK&&(e.code==='Enter'||e.code==='NumpadEnter')&&menu.style.display!=='flex'){HOME.swap(HOME.swapK);e.preventDefault();return;}
  if(started&&HOME.mode&&menu.style.display!=='flex'){if(e.code==='Escape'){showMenu();return;}if(A==='map'){mapToggle();e.preventDefault();return;}if(A==='photo'){SHOT.take();e.preventDefault();return;}if(A==='rec'){recToggle();return;}
    if(HOME.mode==='walk'&&(e.code==='Enter'||e.code==='NumpadEnter'||e.code==='KeyE')&&HOME.near)HOME.enter(HOME.near);if(HOME.mode==='return'&&(e.code==='Enter'||e.code==='NumpadEnter'))HOME.finish();if(e.code.startsWith('Arrow')||e.code==='Space'||e.code==='Tab')e.preventDefault();return;}
  if(e.code==='Escape')showMenu();
  if(A==='map'&&started&&!pl.ended&&menu.style.display!=='flex'){mapToggle();e.preventDefault();return;}
  if(A==='photo'&&started&&!pl.ended&&menu.style.display!=='flex'){SHOT.take();e.preventDefault();return;}
  if(A==='rec'&&started)recToggle();
  if(false&&e.code==='KeyK'&&started&&!pl.ended&&menu.style.display!=='flex'){const ov=document.getElementById('jobOv');if(ov.style.display==='flex')JOB.close();else JOB.open();e.preventDefault();return;}
  if(A==='pause'&&started)togglePause();
  if(started&&!paused&&!(HOME&&HOME.mode&&/^Arrow/.test(e.code))){   /* a piedi le frecce servono per camminare */
    if(A==='ign')IGN.press();
    if(A==='park')togglePark();
    if(A==='wip')wiperMode();if(A==='high')highBeam();if(A==='radioPw')RADIO.power();
    if(A==='view')toggleView();
    if(A==='horn')setHorn(true);
    if(A==='gR')selectGear('R');if(A==='gD')selectGear('D');
    if(A==='lights')toggleLights();
    if(A==='unflip'){if(pl.wat)unflip();else if(pl.flip||pl.stuckT>1.5)unflip();else fuelRescue();}
    if(A==='car')cycleCar(1);
    if(A==='radio')RADIO.step(1);if(A==='radioP')RADIO.step(-1);if(A==='navMute')navMute();
    if(A==='cruise')CRU.toggle();if(A==='crUp')CRU.step(1);if(A==='crDn')CRU.step(-1);if(A==='lim')CRU.limToggle();
    if(A==='volDn')radioVol((CFG.vol??0.6)-0.1);if(A==='volUp')radioVol((CFG.vol??0.6)+0.1);
    if(A==='end')endRun('fine');
    if(A==='blL')manualBlink(-1);if(A==='blR')manualBlink(1);if(A==='haz')pl.hazard=!pl.hazard;
  }
  if(A||['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();});
addEventListener('keyup',e=>{keys[e.code]=false;if(actOf(e.code)==='horn')setHorn(false);});
// cambiando scheda il browser perde i "tasto rilasciato" e, al ritorno, il volante può riportare assi fermi a 0 (pedali letti come premuti a metà):
// si azzerano i tasti e si ignorano i pedali finché non si muove davvero qualcosa
let PADSTALE=null;const clrKeys=()=>{for(const k in keys)keys[k]=false;try{setHorn(false);}catch(e){}};
addEventListener('blur',clrKeys);
document.addEventListener('visibilitychange',()=>{clrKeys();if(!document.hidden){const gp=padMain();PADSTALE=gp?{ax:[...gp.axes],t:performance.now()}:{ax:null,t:performance.now()};}});
// ---- comandi touch: trascinamento a partire dal punto in cui si appoggia il dito ----
const touch={on:false,id:null,x0:0,y0:0,steer:0,thr:0,brk:0};
const isTouch=('ontouchstart' in window)||navigator.maxTouchPoints>0;
const stickEl=document.getElementById('stick'),knobEl=document.getElementById('knob');
const cl1=v=>Math.max(-1,Math.min(1,v));
renderer.domElement.addEventListener('touchstart',e=>{if(touch.on||paused||MOB)return;const t=e.changedTouches[0];
  Object.assign(touch,{on:true,id:t.identifier,x0:t.clientX,y0:t.clientY,steer:0,thr:0,brk:0});
  stickEl.style.left=t.clientX+'px';stickEl.style.top=t.clientY+'px';stickEl.style.display='block';knobEl.style.transform='';
  document.getElementById('hint').style.display='none';AC&&AC.resume();e.preventDefault();},{passive:false});
renderer.domElement.addEventListener('touchmove',e=>{for(const t of e.changedTouches){if(t.identifier!==touch.id)continue;
  const dx=t.clientX-touch.x0,dy=t.clientY-touch.y0,R=Math.min(innerWidth,innerHeight)*0.3;
  const sx=cl1(dx/R),sy=cl1(dy/R);
  touch.steer=Math.sign(sx)*Math.max(0,Math.abs(sx)-0.06)/0.94;
  touch.thr=Math.max(0,-sy-0.08)/0.92;touch.brk=Math.max(0,sy-0.08)/0.92;
  knobEl.style.transform=`translate(${sx*48}px,${sy*48}px)`;}e.preventDefault();},{passive:false});
// smartphone: pollice sinistro = gas (su) e freno (giù), pollice destro = sterzo; ogni cursore parte da dove appoggi il dito e torna al centro quando lo alzi
const MOB=isTouch&&matchMedia('(pointer:coarse)').matches;if(MOB)document.body.classList.add('mob');
// smartphone: il tachimetro digitale entra nella fila di icone in basso, a metà
if(MOB){const bar=document.getElementById('mobTop'),ex=document.getElementById('ext'),bs=bar.querySelectorAll('button');if(bar&&ex&&bs.length>4)bar.insertBefore(ex,bs[4]);}
const MZ={L:{id:null,v:0},R:{id:null,v:0}};
function mzSync(){touch.on=MZ.L.id!=null||MZ.R.id!=null;touch.thr=Math.max(0,MZ.L.v);touch.brk=Math.max(0,-MZ.L.v);touch.steer=MZ.R.v;}
[['L','mobL',0],['R','mobR',1]].forEach(([k,id,hor])=>{const el=document.getElementById(id),trk=el.querySelector('.trk'),kn=el.querySelector('.kn'),Z=MZ[k];
  const set=(t)=>{const r=trk.getBoundingClientRect();let v;if(hor){const R0=r.width*0.42;v=cl1((t.clientX-Z.a)/R0);kn.style.transform=`translateX(${v*R0}px)`;}else{const R0=r.height*0.42;v=cl1(-(t.clientY-Z.a)/R0);kn.style.transform=`translateY(${-v*R0}px)`;}
    Z.v=Math.sign(v)*Math.max(0,Math.abs(v)-0.05)/0.95;mzSync();};
  el.addEventListener('touchstart',e=>{if(paused)return;for(const t of e.changedTouches){if(t.target.closest('button'))continue;if(Z.id!=null)continue;Z.id=t.identifier;Z.a=hor?t.clientX:t.clientY;trk.classList.add('act');set(t);AC&&AC.resume();}e.preventDefault();},{passive:false});
  el.addEventListener('touchmove',e=>{for(const t of e.changedTouches)if(t.identifier===Z.id)set(t);e.preventDefault();},{passive:false});
  const end=e=>{for(const t of e.changedTouches)if(t.identifier===Z.id){Z.id=null;Z.v=0;kn.style.transform='';trk.classList.remove('act');mzSync();}};
  el.addEventListener('touchend',end);el.addEventListener('touchcancel',end);});
// ---- volante a schermo: si gira col pollice attorno al centro (mezzo giro = tutto sterzo), lasciato torna dritto; al centro il clacson ----
const MW={ang:0,id:null,last:0},MP={gas:{id:null,v:0},brk:{id:null,v:0}},TL={z:null,v:0};
function mobCtl(){const c=CFG.touchCtl||'arco';document.body.classList.remove('c-volante','c-tilt','c-cursori','c-arco');document.body.classList.add('c-'+c);}
if(MOB)mobCtl();
function mobSync(){const c=CFG.touchCtl||'arco';if(c==='cursori')return;if(c==='arco'){MA.sync();return;}
  touch.on=true;touch.thr=MP.gas.v;touch.brk=MP.brk.v;touch.steer=c==='tilt'?TL.v:Math.max(-1,Math.min(1,MW.ang/180));}
{const el=document.getElementById('mobW'),g=document.getElementById('mwG');
  const ctr=()=>{const r=el.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2,r.width/2];};
  el.addEventListener('touchstart',e=>{if(paused)return;for(const t of e.changedTouches){const[cx,cy,R0]=ctr(),dx=t.clientX-cx,dy=t.clientY-cy;
      if(Math.hypot(dx,dy)<R0*0.3){MW.hornId=t.identifier;setHorn(true);continue;}if(MW.id!=null)continue;MW.id=t.identifier;MW.last=Math.atan2(dy,dx);}AC&&AC.resume();e.preventDefault();},{passive:false});
  el.addEventListener('touchmove',e=>{for(const t of e.changedTouches){if(t.identifier!==MW.id)continue;const[cx,cy]=ctr(),a=Math.atan2(t.clientY-cy,t.clientX-cx);let d=a-MW.last;if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;MW.last=a;
      MW.ang=Math.max(-200,Math.min(200,MW.ang+d*57.3));}e.preventDefault();},{passive:false});
  const end=e=>{for(const t of e.changedTouches){if(t.identifier===MW.id)MW.id=null;if(t.identifier===MW.hornId){MW.hornId=null;setHorn(false);}}};
  el.addEventListener('touchend',end);el.addEventListener('touchcancel',end);
  let tp=performance.now();(()=>{const mwLoop=()=>{const now=performance.now(),dt=Math.min(0.05,(now-tp)/1000);tp=now;
    if(MW.id==null&&MW.ang!==0){const k=Math.min(Math.abs(MW.ang),dt*(260+Math.abs(pl.vx||0)*12));MW.ang-=Math.sign(MW.ang)*k;}   // lasciato, il volante torna dritto da solo (più in fretta in velocità)
    g.setAttribute('transform','rotate('+MW.ang.toFixed(1)+')');try{if(MOB&&started&&!paused)mobSync();}catch(e){}requestAnimationFrame(mwLoop);};requestAnimationFrame(mwLoop);})();}
// ---- pedali: più in alto appoggi il dito, più premi ----
[['gas','mpGas'],['brk','mpBrk']].forEach(([k,id])=>{const el=document.getElementById(id),bar=el.querySelector('b'),Z=MP[k];
  const set=t=>{const r=el.getBoundingClientRect(),f=Math.max(0,Math.min(1,(r.bottom-t.clientY)/r.height));Z.v=0.25+0.75*Math.min(1,f*1.15);bar.style.height=(Z.v*100).toFixed(0)+'%';};
  el.addEventListener('touchstart',e=>{if(paused)return;for(const t of e.changedTouches){if(Z.id!=null)continue;Z.id=t.identifier;el.classList.add('act');set(t);}AC&&AC.resume();e.preventDefault();e.stopPropagation();},{passive:false});
  el.addEventListener('touchmove',e=>{for(const t of e.changedTouches)if(t.identifier===Z.id)set(t);e.preventDefault();},{passive:false});
  const end=e=>{for(const t of e.changedTouches)if(t.identifier===Z.id){Z.id=null;Z.v=0;bar.style.height='0';el.classList.remove('act');}};el.addEventListener('touchend',end);el.addEventListener('touchcancel',end);});
document.querySelectorAll('#mpGear button').forEach(b=>b.addEventListener('touchstart',e=>{if(b.dataset.g==='P')togglePark();else selectGear(b.dataset.g);e.preventDefault();e.stopPropagation();},{passive:false}));
// ---- inclinazione: il telefono in orizzontale si gira come un volante (30° = tutto sterzo); "centra" azzera la posizione di guida ----
function tiltAsk(){try{if(window.DeviceOrientationEvent&&DeviceOrientationEvent.requestPermission)DeviceOrientationEvent.requestPermission().catch(()=>{});}catch(e){}}
addEventListener('deviceorientation',e=>{if(e.beta==null)return;const ang=(screen.orientation&&screen.orientation.angle)||window.orientation||0,raw=ang===90?e.beta:(ang===270||ang===-90)?-e.beta:e.gamma;
  if(TL.z==null)TL.z=raw;let d=raw-TL.z;if(d>180)d-=360;if(d<-180)d+=360;TL.raw=raw;const a=Math.max(0,Math.abs(d)-1.5);TL.v=Math.max(-1,Math.min(1,Math.sign(d)*a/30));});
document.getElementById('mtZero').onclick=()=>{if(TL.raw!=null)TL.z=TL.raw;};
{const h=document.getElementById('mtHorn');h.addEventListener('touchstart',e=>{setHorn(true);e.preventDefault();},{passive:false});h.addEventListener('touchend',()=>setHorn(false));}
document.querySelectorAll('#mGear button').forEach(b=>b.addEventListener('touchstart',e=>{if(b.dataset.g==='P')togglePark();else selectGear(b.dataset.g);e.preventDefault();e.stopPropagation();},{passive:false}));
{const h=document.getElementById('mHorn');h.addEventListener('touchstart',e=>{setHorn(true);e.preventDefault();e.stopPropagation();},{passive:false});h.addEventListener('touchend',()=>setHorn(false));h.addEventListener('touchcancel',()=>setHorn(false));}
document.querySelectorAll('#mobTop button').forEach(b=>b.onclick=e=>{e.currentTarget.blur();const t=document.getElementById(b.dataset.p);if(t)t.click();});
setInterval(()=>{if(!MOB)return;const run=started&&!pl.ended&&menu.style.display!=='flex';document.body.classList.toggle('run',run);if(!run)return;
  document.querySelectorAll('#mGear button,#mpGear button').forEach(b=>b.classList.toggle('on',pl.sel===b.dataset.g));document.getElementById('mJob').classList.toggle('off',MODE!=='career');
  const pb=document.querySelector('#mobTop [data-p="pauseBtn"]');{const k=paused?'p':'s';if(pb.dataset.ic!==k){pb.dataset.ic=k;pb.innerHTML=paused?'<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>':'<svg viewBox="0 0 24 24"><path d="M9 6v12M15 6v12"/></svg>';}}},250);
function touchEnd(e){for(const t of e.changedTouches){if(t.identifier===touch.id){touch.on=false;touch.id=null;touch.steer=touch.thr=touch.brk=0;stickEl.style.display='none';}}}
renderer.domElement.addEventListener('touchend',touchEnd);renderer.domElement.addEventListener('touchcancel',touchEnd);
document.getElementById('tView').onclick=()=>toggleView();
// selettore del cambio automatico: R e D solo da fermo o quasi (come nelle auto vere), N sempre
function selectGear(g){if(!pl.P)return;// D, N e R si inseriscono anche in movimento, sotto i 15 km/h (in folle sempre)
  if(g!=='N'&&pl.sel!==g&&Math.abs(pl.vx)>15/3.6&&!(g==='D'&&pl.sel==='N'&&pl.vx>-0.5)){pl.navMsg='Rallenta sotto i 15 km/h per cambiare';pl.navMsgT=1.6;return;}
  if(pl.park){pl.park=false;}   /* (v264) scegliere D o R toglie il freno di parcheggio */
  if(pl.sel!==g&&g!=='N'&&Math.abs(pl.vx)>0.8&&AC)clunk(0.5);pl.sel=g;if(g==='D')pl.gear=1;}
// (v264) freno di parcheggio: da fermi mette il cambio in P, togliendolo torna in D
// (v265) tergicristalli: automatici (con la pioggia) → accesi → spenti
function wiperMode(){const M=['auto','on','off'],L={auto:'Tergicristalli automatici',on:'Tergicristalli accesi',off:'Tergicristalli spenti'};pl.wipM=M[(M.indexOf(pl.wipM||'auto')+1)%3];pl.navMsg=L[pl.wipM];pl.navMsgT=1.4;}
// (v265) abbaglianti: si accendono solo con i fari accesi (se spenti, li accendono)
function highBeam(){if(!started||paused)return;pl.high=!pl.high;if(pl.high&&!pl.lights)toggleLights();pl.navMsg=pl.high?'Abbaglianti accesi':'Anabbaglianti';pl.navMsgT=1.2;}
function togglePark(){if(!started||paused||pl.ended)return;
  if(pl.park){pl.park=false;pl.sel='D';pl.gear=1;if(AC)clunk(0.35);pl.navMsg='Freno di parcheggio tolto · D';pl.navMsgT=1.4;return;}
  if(Math.hypot(pl.vx,pl.vy)>0.8){pl.navMsg='Fermati per inserire il freno di parcheggio';pl.navMsgT=1.6;return;}
  pl.park=true;pl.sel='P';try{if(CRU.on)CRU.toggle();}catch(e){}if(AC)clunk(0.45);pl.navMsg='Freno di parcheggio inserito · P';pl.navMsgT=1.4;}
document.getElementById('tFix').onclick=()=>unflip();document.getElementById('tIgn').onclick=()=>IGN.press();document.getElementById('tPark').onclick=()=>togglePark();
document.getElementById('tGear').onclick=()=>selectGear(pl.sel==='R'?'D':'R');
document.getElementById('tMenu').onclick=()=>showMenu();
const th=document.getElementById('tHorn');
th.addEventListener('touchstart',e=>{setHorn(true);e.preventDefault();},{passive:false});th.addEventListener('touchend',()=>setHorn(false));
th.addEventListener('mousedown',()=>setHorn(true));th.addEventListener('mouseup',()=>setHorn(false));
// ---- sensazione del limite: vibrazione del gamepad (e del telefono) e bande rumorose sul bordo dell'autostrada ----
const HAPT=(()=>{let tN=0,rb=null,rbg=null,abP=false;
  function pad(strong,weak,ms){try{const g=padMain(),va=g&&g.vibrationActuator;if(va&&va.playEffect)va.playEffect('dual-rumble',{duration:ms,strongMagnitude:Math.min(1,strong),weakMagnitude:Math.min(1,weak)});}catch(e){}}
  function phone(ms){try{if(CFG.dev==='touch'&&CFG.vib!==false&&navigator.vibrate)navigator.vibrate(ms);}catch(e){}}
  function hit(vn){if(vn<1.6)return;pad(vn/12,vn/8,Math.min(400,90+vn*25));if(vn>4)phone(Math.min(120,30+vn*8));}
  // suono delle bande rumorose: un brontolio a impulsi che segue la velocità
  function rumbleAudio(on,v){if(!AC)return;if(!rb){try{rb=AC.createOscillator();rb.type='square';rbg=AC.createGain();rbg.gain.value=0;const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=180;rb.connect(lp).connect(rbg).connect(AC.destination);rb.start();}catch(e){rb=null;return;}}
    const t=AC.currentTime;rb.frequency.setTargetAtTime(Math.max(18,v*2.6),t,0.05);rbg.gain.setTargetAtTime(on?Math.min(0.22,0.06+v*0.004):0,t,0.04);}
  function tick(dt){if(!started||paused){rumbleAudio(false,0);return;}tN-=dt;const v=Math.abs(pl.vx);
    let strip=false;if(NW&&v>10&&!pl.air&&pl.x>6000){const q=NW.roadAt(pl.x,pl.z,1.2);if(q&&q.R.c===0&&!q.R.b){const R=q.R,i=Math.min(q.i,R.N-2),tx=R.X[i+1]-R.X[i],tz=R.Z[i+1]-R.Z[i],l=Math.hypot(tx,tz)||1,lat=Math.abs((pl.x-R.X[i])*(-tz/l)+(pl.z-R.Z[i])*(tx/l));if(lat>R.w/2-0.7&&lat<R.w/2+0.5)strip=true;}}
    rumbleAudio(strip,v);
    if(tN>0)return;tN=0.1;
    // il gamepad racconta le gomme, senza correggere nulla: davanti al limite (sottosterzo) vibra il motorino leggero, dietro (coda che parte) quello pesante;
    // comincia piano verso il 60% dell'aderenza e cresce fino allo stridio. ABS a impulsi, ruote che pattinano, controllo di stabilità, sterrato ed erba
    let S=0,W=0;const pk=pl.alPk||0.2,on=v>5&&!pl.air;
    if(strip){S=0.35;W=0.55;}
    if(on){const f=Math.max(0,(pl.slipF||0)/pk-0.6),r=Math.max(0,(pl.slipR||0)/pk-0.6);W=Math.max(W,Math.min(0.7,f*1.1));S=Math.max(S,Math.min(0.7,r*1.3));
      if(pl.absOn){abP=!abP;if(abP)S=Math.max(S,0.5);}if(pl.spinW>0)S=Math.max(S,0.3),W=Math.max(W,0.25);if(pl.espOn)W=Math.max(W,0.25);
      const am=pl.sfAmp||0;if(am>0.01)W=Math.max(W,Math.min(0.3,am*2.5*Math.min(1,v/15)));}
    if(S>0.02||W>0.02)pad(S,W,130);}
  return{hit,tick,pad};})();
// ---- dispositivo di guida: ognuno ha le sue regolazioni (pagina Comandi) ----
// devRap: rapidità con cui il volante segue il comando; devExp: quanto è dolce il comando vicino al centro
const LOOK={px:0,py:0,yaw:0,pitch:0};
// gamepad senza mappatura standard (alcuni browser su Linux): i grilletti sono assi che a riposo valgono -1; si riconoscono al primo sguardo
function padPedals(gp){const CP=CTRL.pad,bv=i=>gp.buttons[i]?(gp.buttons[i].value||(gp.buttons[i].pressed?1:0)):0;
  if(CP.pedal.mode==='two'){const nv=A=>{if(A.b>=0)return bv(A.b);if(A.a<0)return 0;const r=gp.axes[A.a]||0,d=(A.full-A.rest)||1;return Math.max(0,Math.min(1,(r-A.rest)/d));};return[nv(CP.thrA),nv(CP.brkA)];}
  let t=bv(7),b=bv(6);const TA=padTrigAx(gp);if(TA){b=Math.max(b,((gp.axes[TA[0]]??-1)+1)/2);t=Math.max(t,((gp.axes[TA[1]]??-1)+1)/2);}return CFG.pswap?[b,t]:[t,b];}
const TRIGAX={};function padTrigAx(gp){if(gp.mapping==='standard')return null;if(!(gp.id in TRIGAX)){const L=[];gp.axes.forEach((v,i)=>{if(i>=2&&v<-0.9)L.push(i);});TRIGAX[gp.id]=L.length>=2?L.slice(0,2):null;}return TRIGAX[gp.id];}
function padCurve(x,y,ex){const dz=CFG.jdz??0.12,sat=0.06,m=Math.hypot(x,y);if(m<=dz||Math.abs(x)<1e-3)return 0;const r=Math.min(1,(m-dz)/(1-dz-sat)),u=Math.min(1,Math.abs(x)/m*r*1.08);
  const e=ex||1.2+0.6*(CFG.pcurve??0.5);return Math.sign(x)*Math.pow(u,e);}
function devRap(d){d=d||pl.inDev;return d==='pad'?(CFG.pdrap??1.6):d==='touch'?(CFG.trap??CFG.rap??1):d==='mouse'?(CFG.mrap??1):(CFG.rap??1);}
// ritorno al centro del gamepad: quando il comando torna verso il centro il volante si raddrizza più in fretta di quanto gira (come in un'auto vera)
function devRet(tgt,cur){return pl.inDev==='pad'&&Math.abs(tgt)<Math.abs(cur)-1e-3?(CFG.pret??2.5):1;}
function devExp(d){d=d||pl.inDev;return d==='pad'?1:d==='touch'?1.2+0.5*(CFG.tprec??CFG.prec??1):d==='mouse'?1.2+0.5*(CFG.mprec??1):1.6+0.5*(CFG.prec??1);}
// mouse: posizione orizzontale rispetto al centro = sterzo, tasto sinistro gas, tasto destro freno (solo se il dispositivo scelto è il mouse)
const MOUSE={x:null,l:false,r:false};
addEventListener('mousemove',e=>{MOUSE.x=e.clientX;});
renderer.domElement.addEventListener('mousedown',e=>{if(CFG.dev!=='mouse')return;if(e.button===0)MOUSE.l=true;if(e.button===2)MOUSE.r=true;});
addEventListener('mouseup',e=>{if(e.button===0)MOUSE.l=false;if(e.button===2)MOUSE.r=false;});
renderer.domElement.addEventListener('contextmenu',e=>{if(CFG.dev==='mouse')e.preventDefault();});
addEventListener('blur',()=>{MOUSE.l=MOUSE.r=false;});
// ---- regolatore di velocità e limitatore, come su un'auto vera ----
// Regolatore: si inserisce sopra i 30 km/h alla velocità del momento (arrotondata ai 5 km/h); + e − la cambiano di 5 km/h. Il gas lo scavalca finché lo si tiene
// (poi l'auto torna alla velocità impostata); il freno, la folle o la retromarcia, o scendere sotto i 25 km/h lo disinseriscono.
// Limitatore: l'auto non supera da sola il limite della strada (taglia il gas, non frena); gas a fondo per superarlo qualche secondo, per esempio in sorpasso
// (v266) gamepad: lasciando il gas l'auto mantiene la velocità che aveva (non rallenta); la frenata o il gas di nuovo la riprendono in mano
const PHOLD={v:0,on:false,I:0,wasT:false,
  tick(t,b,dt){if(CFG.phold===false||pl.sel!=='D'||pl.park||pl.eng!=='on'){this.on=false;this.wasT=t;return;}
    if(b||t||Math.abs(pl.vx)<1.5){if(b)this.on=false;if(t)this.on=false;}
    if(this.wasT&&!t&&!b&&pl.vx>2&&!CRU.on){this.on=true;this.v=pl.vx;this.I=0.05;}
    this.wasT=t;},
  apply(thr,brk,dt){if(!this.on||CRU.on||pl.inDev!=='pad')return[thr,brk];if(brk>0.05||pl.vx<1.5){this.on=false;return[thr,brk];}
    const e=this.v-pl.vx;this.I=Math.max(-0.2,Math.min(0.5,this.I+e*0.3*dt));const tc=Math.max(0,Math.min(0.8,0.08+e*0.35+this.I+pl.vx/((pl.P.vmax||160)/3.6)*0.2));
    if(tc>thr)thr=tc;if(e<-1.2&&thr<0.05)brk=Math.max(brk,Math.min(0.3,(-e-1.2)*0.1));return[thr,brk];}};
const CRU={on:false,v:0,I:0,kick:0,
  say(t){pl.navMsg=t;pl.navMsgT=1.6;},
  toggle(){if(this.on){this.off('Regolatore spento');return;}
    if(!started||pl.ended||pl.sel!=='D'||pl.vx*3.6<30){this.say('Il regolatore si inserisce sopra i 30 km/h');return;}
    this.v=Math.max(30,Math.round(pl.vx*3.6/5)*5);this.on=true;this.I=0;this.say('Regolatore a '+this.v+' km/h');},
  step(d){if(!this.on){if(d>0)this.toggle();return;}const vm=Math.min(180,(pl.P&&pl.P.vmax)||150);this.v=Math.max(30,Math.min(vm,this.v+5*d));this.say('Regolatore a '+this.v+' km/h');},
  off(t){if(!this.on)return;this.on=false;this.I=0;if(t)this.say(t);},
  limToggle(){CFG.lim=CFG.lim?0:1;try{savePrefs();}catch(e){}const sl=document.getElementById('selLim');if(sl)sl.value=String(CFG.lim);this.say(CFG.lim?'Limitatore ai limiti della strada':'Limitatore spento');},
  apply(thr,brk,dt){const kmh=pl.vx*3.6;
    if(this.on&&(brk>0.06||pl.sel!=='D'||kmh<25||pl.flip||pl.wat||pl.ended))this.off(brk>0.06?'Regolatore disinserito':'Regolatore spento');
    const lim=CFG.lim?(pl.lastLimit||limitAt(pl.x,pl.z)):999;if(thr>0.95)this.kick=3;else this.kick=Math.max(0,this.kick-dt);
    if(this.on){const tgt=Math.min(this.v,this.kick>0?999:lim)/3.6,e=tgt-pl.vx;this.I=Math.max(-0.2,Math.min(0.5,this.I+e*0.25*dt));
      const tc=Math.max(0,Math.min(0.75,0.15+e*0.35+this.I));if(tc>thr)thr=tc;else this.I=Math.min(this.I,0.2);
      if(e<-0.9&&thr<0.05)brk=Math.max(brk,Math.min(0.3,(-e-0.9)*0.1));}   // in discesa frena appena, come i regolatori moderni
    if(CFG.lim&&this.kick<=0&&lim<900){const e=lim/3.6-pl.vx;if(e<1.5)thr=Math.min(thr,Math.max(0,0.12+e*0.3));}
    this.ui();return[thr,brk];},
  ui(){const hi=document.getElementById('holdInd');if(!hi)return;const t=(this.on?'▶ '+this.v:PHOLD.on&&pl.inDev==='pad'?'▶ '+Math.round(PHOLD.v*3.6)+' (gas lasciato)':'')+(this.on&&CFG.lim?' · ':'')+(CFG.lim?'LIM '+(pl.lastLimit||''):'');
    const on=!!t&&started&&!pl.ended;if(on!==hi._on){hi._on=on;hi.style.display=on?'block':'none';}if(on&&hi.textContent!==t)hi.textContent=t;}};
function readInput(dt){try{padRecTick(dt);abTick(dt);}catch(e){}
  if(CINE.intro){pl.thrIn=0;pl.brkIn=1;pl.steerIn*=0.9;return;}
  pl.hb=kd(KEYMAP.hb);pl.flash=kd(KEYMAP.flash||[]);let thr=kd(KEYMAP.thr)?1:0,brk=kd(KEYMAP.brk)?1:0,steerT=(kd(KEYMAP.right)?1:0)-(kd(KEYMAP.left)?1:0),analog=false;
  // tastiera progressiva: un tocco dà poco gas o poco freno, tenendo premuto si arriva al massimo (più in fretta nel profilo Facile)
  {const ramp=[0.8,0.6,0.45][CFG.aids??1]||0.6;pl.kbT=thr?Math.min(1,(pl.kbT||0)+dt/ramp):0;pl.kbB=brk?Math.min(1,(pl.kbB||0)+dt/(ramp*0.85)):0;if(thr)thr=0.3+0.7*pl.kbT;if(brk)brk=0.25+0.75*pl.kbB;}
  // guardarsi attorno da tastiera (tenendo premuto); il gamepad lo sovrascrive con la levetta destra
  {const L=kd(KEYMAP.lookL||[]),R=kd(KEYMAP.lookR||[]),Bk=kd(KEYMAP.lookB||[]);LOOK.px=Bk?(LOOK.bs||1):R?0.82:L?-0.82:0;if(Bk&&!LOOK.bs)LOOK.bs=1;if(!Bk)LOOK.bs=0;LOOK.py=0;LOOK.back=Bk;}
  const v=Math.abs(pl.vx||0);
  const gps=[padMain()].filter(Boolean);
  // gamepad: levetta sinistra = sterzo, grilletti = gas e freno, levetta destra = guardarsi attorno, dorsali = cambio e clacson
  if(PADSTALE){const gp0=[...gps].find(g=>g);if(gp0&&PADSTALE.ax==null)PADSTALE.ax=[...gp0.axes];if(gp0&&PADSTALE.ax&&gp0.axes.some((v,i)=>Math.abs(v-(PADSTALE.ax[i]||0))>0.03))PADSTALE=null;}
  for(const gp of gps){if(!gp||ctrlWait||PADSTALE)continue;const CP=CTRL.pad,BT=CP.btn,ax=(gp.axes[CP.steer.a]||0)*CP.steer.s;
    const PB=CP.cal&&CP.cal.ok?[CP.cal.thr,CP.cal.brk].filter(q=>q&&q.t==='b').map(q=>q.i):[],B=i=>i>=0&&!PB.includes(i)&&gp.buttons[i]&&(gp.buttons[i].pressed||gp.buttons[i].value>0.5),prev=pl.gpPrev||{};if(B(BT.hb))pl.hb=true;if(B(BT.flash))pl.flash=true;const now={};Object.keys(BT).forEach(k=>now[k]=B(BT[k]));
    const ed=k=>now[k]&&!prev[k];
    {const L=CP.lever;if(L&&L.mode==='two'){const on=q=>!!q&&(q.t==='b'?B(q.i):((gp.axes[q.i]||0)-(q.rest||0))*q.s>0.5),lp=pl.lvPrev||{},nD=on(L.D),nR=on(L.R);if(nD&&!lp.D)selectGear('D');if(nR&&!lp.R)selectGear('R');pl.lvPrev={D:nD,R:nR};}
      else if(ed('gear')){selectGear(pl.sel==='R'?'D':'R');}}
    if(ed('gD'))selectGear('D');if(ed('gR'))selectGear('R');
    if(ed('cruise'))CRU.toggle();if(ed('crUp'))CRU.step(1);if(ed('crDn'))CRU.step(-1);if(ed('lim'))CRU.limToggle();
    if(now.horn!==!!prev.horn)setHorn(now.horn);
    if(ed('view'))toggleView();if(ed('lights'))toggleLights();if(ed('haz'))pl.hazard=!pl.hazard;
    if(ed('blL'))manualBlink(-1);if(ed('blR'))manualBlink(1);if(ed('ign'))IGN.press();if(ed('park'))togglePark();if(ed('wip'))wiperMode();if(ed('high'))highBeam();if(ed('radioPw'))RADIO.power();if(ed('unflip')&&(pl.wat||pl.flip||pl.stuckT>1.5))unflip();if(ed('car'))cycleCar(1);if(ed('radio'))RADIO.next();if(ed('radioP'))RADIO.prev();if(ed('navMute'))navMute();if(ed('volUp'))radioVol((CFG.vol??0.6)+0.1);if(ed('volDn'))radioVol((CFG.vol??0.6)-0.1);
    pl.gpPrev=now;
    let gT=0,gB=0;
    if(CP.cal&&CP.cal.ok){const R=CAL.read(gp);analog=true;pl.wheelIn=true;pl.steerTgt=R.s;thr=Math.max(thr,R.t);brk=Math.max(brk,R.b);break;}
    pl.wheelIn=false;
    if(CP.pedal.mode==='two'){const nv=(A)=>{if(A.b>=0)return gp.buttons[A.b]?(gp.buttons[A.b].value||(gp.buttons[A.b].pressed?1:0)):0;if(A.a<0)return 0;const r=gp.axes[A.a]||0,d=(A.full-A.rest)||1;return Math.max(0,Math.min(1,(r-A.rest)/d));};gT=nv(CP.thrA);gB=nv(CP.brkA);}
    else{const bv=i=>gp.buttons[i]?(gp.buttons[i].value||(gp.buttons[i].pressed?1:0)):0;gT=bv(7);gB=bv(6);
      const TA=padTrigAx(gp);if(TA){gB=Math.max(gB,((gp.axes[TA[0]]??-1)+1)/2);gT=Math.max(gT,((gp.axes[TA[1]]??-1)+1)/2);}}
    // levetta sinistra: zona morta rotonda, ultimi millimetri già al 100%, curva morbida al centro, sterzo che si riduce con la velocità
    let[sx,sy]=calStick(gp,CP.steer.a);sx*=CP.steer.s;if(CP.pedal.mode==='two'&&(CP.thrA.a===CP.steer.a+1||CP.brkA.a===CP.steer.a+1))sy=0;
    gT=calTrig('T',gT);gB=calTrig('B',gB);
    if(CFG.pswap)[gT,gB]=[gB,gT];   /* gas a sinistra e freno a destra, se scelto */
    PHOLD.tick(gT>0.04,gB>0.04,dt);
    const st=padCurve(sx,sy),tdz=0.04;   /* la levetta chiede una curva già proporzionata alla velocità: basta una curva leggera al centro, sempre uguale */pl.padRaw=[sx,sy,st,gT,gB];
    PADREC.raw=[gp.axes.slice(0,6),[(gp.buttons[6]||{}).value||0,(gp.buttons[7]||{}).value||0]];
    if(st!==0||gT>tdz||gB>tdz){analog=true;pl.inDev='pad';
      const v=Math.abs(pl.vx);
      // (v252) a bassa velocità lo sterzo dipende anche da QUANTO IN FRETTA si muove la levetta: un movimento lento (le piccole correzioni in città)
      // sposta le ruote poco, un colpo deciso le sposta come prima. Le ruote si spostano della variazione della levetta moltiplicata per un guadagno
      // che va da 0,45 (movimento lento) a 1 (movimento rapido); restano sempre fra le due mappe (levetta×0,45 e levetta×1), quindi levetta al centro =
      // ruote dritte e levetta a fondo corsa = sterzo tutto. Oltre i 60 km/h non cambia nulla (lì andava già bene).
      // (v266) ancora più dolce nei primi millimetri a bassa velocità: guadagno minimo ×0,06 per i movimenti lenti, pieno solo con un colpo deciso (≥10 al secondo);
      // in più la risposta si fa "morbida" (ritardo fino a 0,3 s) quando la levetta si muove piano, e attorno al centro (fino al 15% della corsa) cresce gradualmente
      {const sp=Math.max(0,Math.min(1.25,CFG.pslow??1)),lowV=(1-Math.max(0,Math.min(1,(v-7)/13)))*Math.min(1,sp),gMin=1-0.94*lowV,dst=st-(pl.pSt??st),rawR=Math.abs(dst)/Math.max(dt,1e-3);
        pl.pRate=(pl.pRate??0)+(rawR-(pl.pRate??0))*Math.min(1,dt*18);const rate=Math.max(rawR,pl.pRate),fast=Math.pow(Math.max(0,Math.min(1,(rate-1.5)/8.5)),1.3),g=gMin+(1-gMin)*fast;
        let tg=(pl.pTg??st)+dst*g;const lo=Math.min(st*gMin,st),hi=Math.max(st*gMin,st);tg=Math.max(lo,Math.min(hi,tg));{const wC=lowV>0?Math.max(0,Math.min(1,(Math.abs(st)-0.5)/0.5)):1;tg+=(st-tg)*Math.min(1,dt/(0.15+0.85*lowV))*wC;}   /* (v267) levetta tenuta ferma: fino a metà corsa il volante resta dov'è; oltre, le ruote la raggiungono progressivamente */
        if(Math.abs(st)>0.97)tg=st;pl.pSt=st;pl.pTg=tg;
        const c=0.15,a=Math.abs(tg);let out=a<c?tg*(1-lowV*0.65*(1-a/c)):tg;
        const tau=0.02+0.28*lowV*(1-fast);pl.pOut=(pl.pOut??out)+(out-(pl.pOut??out))*Math.min(1,dt/tau);if(Math.abs(st)>0.97)pl.pOut=out;pl.steerTgt=pl.pOut;}
      // grilletto del gas come in un'auto a variatore (CVT): il grilletto sceglie i giri del motore, che salgono con calma e tanto più in fretta quanto più si preme;
      // il variatore adatta il rapporto e l'auto accelera di conseguenza. Grilletto fermo = giri fermi = l'auto si assesta su un'andatura
      // (v253) anche il grilletto del gas, a bassa velocità, conta per quanto in fretta lo si preme: premuto piano spinge poco (×0,4), premuto di colpo come prima;
      // la corsa effettiva resta fra grilletto×0,4 e grilletto×1, rilasciato = zero, a fondo = tutto
      let gU=gT;{const lowT=1-Math.max(0,Math.min(1,(v-7)/13)),gm=1-0.7*lowT*(CFG.pslowT??1),d=gT-(pl.pGt??gT),rt=Math.abs(d)/Math.max(dt,1e-3),gg=d<0?1:gm+(1-gm)*Math.max(0,Math.min(1,(rt-1.0)/5.0));
        let e=(pl.pGe??gT)+d*gg;e=Math.max(gT*gm,Math.min(gT,e));if(gT>0.97)e=gT;pl.pGt=gT;pl.pGe=e;gU=e;}
      if(gT>tdz){const u=Math.max(0,(gU-tdz)/(1-tdz)),rev=pl.sel==='R',vs=rev?-pl.vx:pl.vx,vtop=rev?6:(pl.P.vmax?pl.P.vmax/3.6:45);
        // il grilletto è la velocità: la corsa vale da 0 alla velocità massima dell'auto, con un rapporto basso all'inizio (¼ ≈ 6%, ½ ≈ 25%, ¾ ≈ 56% della massima).
        // L'auto ci arriva con un'accelerazione tranquilla e la tiene; se in discesa la supera frena appena
        const vt=vtop*Math.pow(u,CFG.pgas??2),e=vt-vs;pl.padU=Math.min(1,0.25+u);
        if(u>0.97){thr=Math.max(thr,1);pl.pvI=0.6;}
        else{pl.pvI=Math.max(-0.15,Math.min(0.5,(pl.pvI||0)+e*0.45*dt));const ff=0.04+Math.max(0,vs)/vtop*0.3,aMx=0.4+3.6*Math.pow(u,2.5),ax0=(rev?-1:1)*(pl.ax||0);pl.pvC=Math.max(0.03,Math.min(0.1+u*0.75,(pl.pvC??0.15)+(aMx-ax0)*0.5*dt));   /* spinta massima legata alla corsa: a metà grilletto si accelera con calma (≈1,5 m/s²), a fondo tutta la potenza */
          const want=Math.max(0,Math.min(pl.pvC,ff+e*0.3+pl.pvI));thr=Math.max(thr,want);if(e<-1.8&&vs>3&&!CRU.on)brk=Math.max(brk,Math.min(0.25,(-e-1.8)*0.08));}}
      else{pl.pvI=0;pl.padU=0;pl.pvC=0.15;}
      if(gB>tdz)brk=Math.max(brk,Math.pow((gB-tdz)/(1-tdz),1.25));

      {const tg=thr;pl.padThr=tg>(pl.padThr||0)?Math.min(tg,(pl.padThr||0)+dt*2):tg;thr=pl.padThr;}}   /* il gas del gamepad sale al massimo di 1.4 al secondo: anche un grilletto "a scatto" diventa progressivo */
    // levetta destra: guardarsi attorno
    {const TA2=padTrigAx(gp),la=CP.look&&CP.look.none?-1:CP.look&&CP.look.a>=0&&!CP.look.auto?CP.look.a:(TA2&&TA2[0]===2?3:2),used=la===CP.steer.a||la+1===CP.steer.a||CP.pedal.mode==='two'&&(CP.thrA.a===la||CP.brkA.a===la||CP.thrA.a===la+1||CP.brkA.a===la+1);if(la>=0&&!used){const x=gp.axes[la]||0,y=gp.axes[la+1]||0,m=Math.hypot(x,y);if(m>0.18){const k=Math.min(1,(m-0.18)/0.72)/m;LOOK.px=x*k;LOOK.py=y*k;LOOK.back=false;}}}
    {const pb=i=>i>=0&&gp.buttons[i]&&gp.buttons[i].pressed,B=CP.btn;if(pb(B.lookB)){LOOK.back=true;LOOK.px=0;LOOK.py=0;}else if(pb(B.lookL)){LOOK.px=-0.82;LOOK.py=0;LOOK.back=false;}else if(pb(B.lookR)){LOOK.px=0.82;LOOK.py=0;LOOK.back=false;}}   /* guardarsi attorno anche con pulsanti (tenendoli premuti) */
    break;}
  if(touch.on){analog=true;thr=Math.max(thr,touch.thr);brk=Math.max(brk,touch.brk);pl.steerTgt=touch.steer;}
  if(touch.on)pl.inDev='touch';
  else if(CFG.dev==='mouse'&&MOUSE.x!=null&&!paused){const W=innerWidth||1,dx=(MOUSE.x-W/2)/(W*0.42)*(CFG.msens??1);analog=true;pl.inDev='mouse';pl.steerTgt=Math.max(-1,Math.min(1,dx));
    {const ramp=[0.8,0.6,0.45][CFG.aids??1]||0.6;pl.mT=MOUSE.l?Math.min(1,(pl.mT||0)+dt/ramp):0;pl.mB=MOUSE.r?Math.min(1,(pl.mB||0)+dt/(ramp*0.85)):0;if(MOUSE.l)thr=Math.max(thr,0.3+0.7*pl.mT);if(MOUSE.r)brk=Math.max(brk,0.25+0.75*pl.mB);}}
  if(!analog)pl.inDev='kb';
  if(analog){const d=pl.steerTgt-pl.steerIn;pl.steerIn+=Math.sign(d)*Math.min(Math.abs(d),1.8*devRap()*devRet(pl.steerTgt,pl.steerIn)*dt);pl.steerAnalog=true;}
  else{
    pl.steerAnalog=false;
    if(steerT!==0){
      // tasto premuto: si arriva in circa due decimi di secondo alla "curva giusta" per la velocità (vedi stepPhysics), controsterzo ancora più rapido
      const opp=pl.steerIn!==0&&Math.sign(steerT)!==Math.sign(pl.steerIn);
      const rate=(opp?9:5)*devRap('kb');
      pl.steerIn=Math.max(-1,Math.min(1,pl.steerIn+steerT*rate*dt));
      // tenendo premuto oltre mezzo secondo la curva si stringe gradualmente (come girare di più il volante)
      pl.kbHold=opp?0:Math.abs(pl.steerIn)>0.99?Math.min(1.4,(pl.kbHold||0)+dt):0;
    } else {
      // tasti rilasciati: il volante torna al centro da solo, in modo progressivo (più deciso in velocità)
      // autoallineamento: da fermo nessun ritorno, piano lento, veloce rapido (come la coppia di autoallineamento reale)
      const rate=v<0.4?0:Math.min(6,1.5+v*0.5)*CFG.rit;const k=Math.min(Math.abs(pl.steerIn),rate*dt);
      pl.steerIn-=Math.sign(pl.steerIn)*k;if(Math.abs(pl.steerIn)<0.004)pl.steerIn=0;pl.kbHold=0;
    }
  }
  {const r0=PHOLD.apply(thr,brk,dt);thr=r0[0];brk=r0[1];const r=CRU.apply(thr,brk,dt);thr=r[0];brk=r[1];}
  pl.thrIn+=((pl.fuel!=null&&pl.fuel<=0&&(CFG.fuel??1))?0-pl.thrIn:(pl.P.gov&&Math.abs(pl.vx)*3.6>pl.P.gov?0:thr)-pl.thrIn)*Math.min(1,dt*(thr>pl.thrIn?3:8));pl.brkIn+=(brk-pl.brkIn)*Math.min(1,dt*(brk>pl.brkIn?4:10));
}


// ---- comandi "velocità e arco": a sinistra il pallino fissa la velocità voluta e resta lì (l'auto ci arriva e la tiene),
//      il freno è un pulsante; a destra lo sterzo si trascina lungo un arco e lasciato torna dritto ----
const MA={tgt:0,thrId:null,brkId:null,arcId:null,steer:0,vmax:130,
  sync(){const P=pl.P||{};this.vmax=Math.min(170,P.vmax||150);const v=Math.abs(pl.vx||0)*3.6,t=this.tgt*this.vmax;let thr=0,brk=0;
    if(this.brkId!=null)brk=1;else if(t>1){const e=t-v;thr=e>0?Math.min(1,0.25+e/14):Math.max(0,0.15+e/20);if(e<-12)brk=Math.min(0.5,(-e-12)/30);}
    else if(v>2)brk=0.35;
    touch.on=true;touch.thr=thr;touch.brk=brk;touch.steer=this.steer;
    const sp=document.getElementById('maSpd');if(sp){const s=Math.round(t);if(sp.textContent!==String(s))sp.textContent=s;}}};
{const el=document.getElementById('maThr'),kn=el&&el.querySelector('.kn');
  if(el){const set=t=>{const r=el.getBoundingClientRect();MA.tgt=Math.max(0,Math.min(1,(r.bottom-t.clientY)/r.height));if(MA.tgt<0.03)MA.tgt=0;kn.style.bottom=(MA.tgt*100).toFixed(1)+'%';};
    el.addEventListener('touchstart',e=>{if(paused)return;for(const t of e.changedTouches){if(MA.thrId!=null)continue;MA.thrId=t.identifier;el.classList.add('act');set(t);}AC&&AC.resume();e.preventDefault();e.stopPropagation();},{passive:false});
    el.addEventListener('touchmove',e=>{for(const t of e.changedTouches)if(t.identifier===MA.thrId)set(t);e.preventDefault();},{passive:false});
    const end=e=>{for(const t of e.changedTouches)if(t.identifier===MA.thrId){MA.thrId=null;el.classList.remove('act');}};el.addEventListener('touchend',end);el.addEventListener('touchcancel',end);
    MA.reset=()=>{MA.tgt=0;kn.style.bottom='0%';};}}
{const el=document.getElementById('maBrk');if(el){
  el.addEventListener('touchstart',e=>{if(paused)return;for(const t of e.changedTouches)if(MA.brkId==null)MA.brkId=t.identifier;el.classList.add('act');AC&&AC.resume();e.preventDefault();e.stopPropagation();},{passive:false});
  const end=e=>{for(const t of e.changedTouches)if(t.identifier===MA.brkId){MA.brkId=null;el.classList.remove('act');}};el.addEventListener('touchend',end);el.addEventListener('touchcancel',end);}}
document.querySelectorAll('#maGear button').forEach(b=>b.addEventListener('touchstart',e=>{if(b.dataset.g==='P')togglePark();else selectGear(b.dataset.g);e.preventDefault();e.stopPropagation();},{passive:false}));
{const el=document.getElementById('maArc'),kn=document.getElementById('maKn');
  if(el){const R=110,CY=100;   // arco di raggio 110 con centro in (0,100) nelle coordinate dell'svg
    const svgPt=t=>{const r=el.getBoundingClientRect(),k=Math.min(r.width,r.height)/200,cx=r.left+r.width/2,cy=r.top+r.height/2;return[(t.clientX-cx)/k,(t.clientY-cy)/k];};
    const MAXA=0.73;   // circa 42° per parte = tutto sterzo
    const put=a=>{kn.setAttribute('cx',(Math.sin(a)*R).toFixed(1));kn.setAttribute('cy',(CY-Math.cos(a)*R).toFixed(1));};
    const set=t=>{const[x,y]=svgPt(t),aa=Math.max(-MAXA,Math.min(MAXA,Math.atan2(x,CY-y)));MA.steer=aa/MAXA;put(aa);};
    el.addEventListener('touchstart',e=>{if(paused)return;for(const t of e.changedTouches){if(MA.arcId!=null)continue;MA.arcId=t.identifier;set(t);}AC&&AC.resume();e.preventDefault();e.stopPropagation();},{passive:false});
    el.addEventListener('touchmove',e=>{for(const t of e.changedTouches)if(t.identifier===MA.arcId)set(t);e.preventDefault();},{passive:false});
    const end=e=>{for(const t of e.changedTouches)if(t.identifier===MA.arcId)MA.arcId=null;};el.addEventListener('touchend',end);el.addEventListener('touchcancel',end);
    let tp=performance.now();const loop=()=>{const now=performance.now(),dt=Math.min(0.25,(now-tp)/1000);tp=now;
      if(MA.arcId==null&&MA.steer!==0){const k=Math.min(Math.abs(MA.steer),dt*(3.2+Math.abs(pl.vx||0)*0.05));MA.steer-=Math.sign(MA.steer)*k;put(MA.steer*MAXA);}
      document.querySelectorAll('#maGear button').forEach(b=>b.classList.toggle('on',b.dataset.g===(pl.sel||'D')));
      requestAnimationFrame(loop);};requestAnimationFrame(loop);}}

// ---- calibrazione guidata di volante e pedaliera: riposo, sterzo a fondo corsa, pedali a fondo; ogni pedale può essere un asse o un pulsante analogico (i grilletti in X-Input) ----
const CAL={st:-1,base:null,cand:null,
  gp(){return padMain();},
  snap(g){return{a:[...g.axes],b:g.buttons.map(b=>b.value||0)};},
  val(g,q){return q.t==='a'?(g.axes[q.i]||0):((g.buttons[q.i]&&g.buttons[q.i].value)||0);},
  read(g){const C=CTRL.pad.cal,dz=C.dz||0;let s=0;{const v=g.axes[C.steer.i]||0,c=C.steer.c;const dl=(C.steer.l-c)||-1,dr=(C.steer.r-c)||1;let n=Math.sign(v-c)===Math.sign(dl)?-(v-c)/dl:(v-c)/dr;   // lato sinistro = dalla parte del valore registrato a sinistra, qualunque sia il verso dell'asse
      n=Math.max(-1,Math.min(1,n));const m=Math.max(0,Math.abs(n)-dz)/(1-dz);s=Math.sign(n)*Math.pow(m,C.gs||1);}
    const ped=(q,gm)=>{if(!q)return 0;const v=this.val(g,q),n=Math.max(0,Math.min(1,(v-q.rest)/((q.full-q.rest)||1)));return Math.pow(Math.max(0,n-dz)/(1-dz),gm||1);};
    return{s,t:ped(C.thr,1),b:ped(C.brk,C.gb||1.5)};},
  msg:['Lascia volante e pedali a riposo, poi premi Avanti.','Gira il volante <b>tutto a sinistra</b> e tienilo lì, poi Avanti.','Ora <b>tutto a destra</b> e tienilo lì, poi Avanti.','Premi <b>a fondo l\'acceleratore</b> e tienilo, poi Avanti.','Premi <b>a fondo il freno</b> e tienilo, poi Avanti.','Spingi la leva del cambio <b>giù</b> (Drive) e tienila, poi Avanti. Se non hai il cambio, Salta.','Spingi la leva del cambio <b>su</b> (Retromarcia) e tienila, poi Avanti. Se non hai il cambio, Salta.','Prova: gira e premi i pedali, le barre devono seguirti. Se va bene, Salva.'],
  start(){if(!this.gp()){alert('Collega il volante e muovilo un attimo, poi riprova.');return;}this.st=0;this.tmp={gs:1.5,gb:1.5,dz:0.02,ok:true,id:this.gp().id};
    let o=document.getElementById('calOv');if(!o){o=document.createElement('div');o.id='calOv';o.style.cssText='position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.82);display:flex;align-items:center;justify-content:center;font:15px Inter,system-ui;color:#eee';
      o.innerHTML='<div style="background:#1b1d22;border:1px solid #444;border-radius:14px;padding:22px;width:min(520px,92vw)"><h3 style="margin:0 0 6px">Calibrazione volante e pedali</h3><div id="calStep" style="color:#aaa;font-size:13px"></div><p id="calMsg" style="min-height:44px"></p><div id="calBars"></div><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px"><button class="sm" id="calNo">Annulla</button><button class="sm" id="calSk">Salta</button><button class="sm" id="calOk" style="background:#b3242b;color:#fff">Avanti</button></div></div>';document.body.appendChild(o);
      document.getElementById('calNo').onclick=()=>this.stop();document.getElementById('calSk').onclick=()=>{this.st++;this.show();};document.getElementById('calOk').onclick=()=>this.next();}
    o.style.display='flex';this.show();this.loop();},
  stop(){this.st=-1;const o=document.getElementById('calOv');if(o)o.style.display='none';},
  show(){document.getElementById('calStep').textContent='Passo '+(this.st+1)+' di 8';document.getElementById('calMsg').innerHTML=this.msg[this.st];document.getElementById('calOk').textContent=this.st===7?'Salva':'Avanti';document.getElementById('calSk').style.display=(this.st===5||this.st===6)?'':'none';},
  best(g,skip){const S=this.snap(g),B=this.base;let bi=null,bd=0.25;S.a.forEach((v,i)=>{if(skip.some(q=>q.t==='a'&&q.i===i))return;const d=Math.abs(v-B.a[i]);if(d>bd){bd=d;bi={t:'a',i,rest:B.a[i],full:v};}});
    S.b.forEach((v,i)=>{if(skip.some(q=>q.t==='b'&&q.i===i))return;const d=Math.abs(v-B.b[i]);if(d>bd){bd=d;bi={t:'b',i,rest:B.b[i],full:v};}});return bi;},
  next(){const g=this.gp();if(!g)return;const T=this.tmp;
    if(this.st===0){this.base=this.snap(g);}
    else if(this.st===1){let bi=-1,bd=0.3;g.axes.forEach((v,i)=>{const d=Math.abs(v-this.base.a[i]);if(d>bd){bd=d;bi=i;}});if(bi<0){document.getElementById('calMsg').innerHTML='Non ho visto muoversi il volante: giralo tutto a sinistra e riprova.';return;}T.steer={i:bi,c:this.base.a[bi],l:g.axes[bi]};}
    else if(this.st===2){T.steer.r=g.axes[T.steer.i];if(Math.sign(T.steer.r-T.steer.c)===Math.sign(T.steer.l-T.steer.c)){document.getElementById('calMsg').innerHTML='Sembra lo stesso lato: gira tutto a <b>destra</b> e riprova.';return;}}
    else if(this.st===3){const q=this.best(g,[{t:'a',i:T.steer.i}]);if(!q){document.getElementById('calMsg').innerHTML='Non ho visto muoversi l\'acceleratore: premilo a fondo e riprova.';return;}T.thr=q;}
    else if(this.st===4){const q=this.best(g,[{t:'a',i:T.steer.i},T.thr]);if(!q){document.getElementById('calMsg').innerHTML='Non ho visto muoversi il freno: premilo a fondo e riprova.';return;}T.brk=q;}
    else if(this.st===5||this.st===6){const ped=[T.thr,T.brk].filter(q=>q.t==='b').map(q=>q.i),i=g.buttons.findIndex((b,j)=>!ped.includes(j)&&(b.pressed||b.value>0.5)&&!(this.base.b[j]>0.5));if(i<0){document.getElementById('calMsg').innerHTML='Non ho visto la leva: spingila e tienila mentre premi Avanti (o Salta).';return;}if(this.st===5)T.gD=i;else T.gR=i;}
    else if(this.st===7){const BT=CTRL.pad.btn;if(T.gD!=null){BT.gD=T.gD;}if(T.gR!=null){BT.gR=T.gR;}Object.keys(BT).forEach(k=>{if(k!=='gD'&&k!=='gR'&&(BT[k]===T.gD||BT[k]===T.gR))BT[k]=-1;});delete T.gD;delete T.gR;CTRL.pad.cal=T;saveCtrl();this.stop();ctrlUI();return;}
    this.st++;this.show();},
  loop(){if(this.st<0)return;requestAnimationFrame(()=>this.loop());const g=this.gp(),el=document.getElementById('calBars');if(!g||!el)return;
    const bar=(lbl,v,c)=>`<div style="display:flex;align-items:center;gap:8px;margin:5px 0"><span style="width:90px">${lbl}</span><div style="flex:1;height:12px;background:#333;border-radius:6px;position:relative;overflow:hidden">${c?`<div style="position:absolute;left:50%;top:0;bottom:0;width:1px;background:#888"></div><div style="position:absolute;top:0;bottom:0;background:#e0565d;left:${50+Math.min(0,v)*50}%;width:${Math.abs(v)*50}%"></div>`:`<div style="height:100%;width:${v*100}%;background:#e0565d"></div>`}</div><span style="width:44px;text-align:right">${Math.round(v*100)}</span></div>`;
    if(this.st===7){const sv=CTRL.pad.cal;CTRL.pad.cal=this.tmp;const R=this.read(g);CTRL.pad.cal=sv;el.innerHTML=bar('Sterzo',R.s,true)+bar('Gas',R.t)+bar('Freno',R.b)+'<div style="font:12px monospace;color:#9aa">asse '+this.tmp.steer.i+': ora '+(g.axes[this.tmp.steer.i]||0).toFixed(2)+' · sx '+this.tmp.steer.l.toFixed(2)+' · centro '+this.tmp.steer.c.toFixed(2)+' · dx '+this.tmp.steer.r.toFixed(2)+'</div>';}
    else el.innerHTML='<div style="font:12px monospace;color:#9aa;word-break:break-all">dispositivo: '+g.id.replace(/[<>&]/g,'')+' ('+(navigator.getGamepads?[...navigator.getGamepads()].filter(Boolean).length:0)+' collegati)<br>assi: '+g.axes.map(v=>v.toFixed(2)).join(' ')+'<br>pulsanti analogici: '+g.buttons.map((b,i)=>b.value>0.02?i+':'+b.value.toFixed(2):'').filter(Boolean).join(' ')+'</div>';}};
addEventListener('keydown',e=>{if(CAL.st>=0&&(e.code==='Enter'||e.code==='NumpadEnter')){e.preventDefault();e.stopImmediatePropagation();CAL.next();}},true);

// ================= gamepad: calibrazione, registrazione di prova, taratura A/B =================
// calibrazione: centro e tremolio di ogni asse, corsa reale della levetta in 16 direzioni, inizio e fine utili dei grilletti
function calGet(){const C=CTRL.pad.cal2;return C&&C.ok?C:null;}
function calStick(gp,a){let x=gp.axes[a]||0,y=gp.axes[a+1]||0;const C=calGet();if(!C||!C.st||C.st.a!==a)return[x,y];
  x-=C.ax[a]?C.ax[a].c:0;y-=C.ax[a+1]?C.ax[a+1].c:0;const m=Math.hypot(x,y);if(m<1e-4)return[0,0];
  const R=C.st.r,k=((Math.atan2(y,x)/(2*Math.PI))*16+16)%16,i=Math.floor(k),f=k-i,rm=Math.max(0.35,R[i%16]*(1-f)+R[(i+1)%16]*f)*0.97;const q=Math.min(1,m/rm)/m;return[x*q,y*q];}
function calTrig(w,v){const C=calGet();if(!C||!C.tr||!C.tr[w])return v;const T=C.tr[w];if(v<=T.lo)return 0;return Math.max(0,Math.min(1,(v-T.lo)/Math.max(0.05,T.hi-T.lo)));}
const CALW={on:false};window.__calStop=()=>{CALW.on=false;};
function calStart(){const gp=padMain();const box=document.getElementById('calOv');if(!gp){alert('Collega il gamepad e premi un tasto, poi riprova.');return;}
  const steps=[{t:'Lascia levette e grilletti fermi',d:3,k:'rest'},{t:'Gira la levetta dello sterzo ('+(CTRL.pad.steer.a<2?'sinistra':'destra')+') lungo il bordo, qualche giro completo',d:6,k:'stick'},{t:'Premi il grilletto destro lentamente fino in fondo, poi rilascia. Due volte',d:7,k:'T'},{t:'Ora il grilletto sinistro, lentamente fino in fondo e rilascia. Due volte',d:7,k:'B'}];
  const A=CTRL.pad.steer.a,res={ok:1,id:gp.id,ax:{},st:{a:A,r:new Array(16).fill(0)},tr:{}},S={};let si=0,t0=performance.now();CALW.on=true;box.style.display='flex';
  const cv=document.getElementById('calCv'),g=cv.getContext('2d'),tx=document.getElementById('calTx'),pr=document.getElementById('calPr');
  const bv=(gp,i)=>gp.buttons[i]?(gp.buttons[i].value||0):0;
  const loop=()=>{if(!CALW.on)return;requestAnimationFrame(loop);const gp=padMain();if(!gp)return;const st=steps[si],el=(performance.now()-t0)/1000;tx.textContent=(si+1)+'/'+steps.length+' · '+st.t;pr.style.width=Math.min(100,el/st.d*100)+'%';
    g.clearRect(0,0,240,240);g.strokeStyle='rgba(255,255,255,.3)';g.beginPath();g.arc(120,120,100,0,7);g.stroke();
    if(st.k==='rest'){gp.axes.forEach((v,i)=>{const q=S[i]||(S[i]={s:0,n:0,mn:9,mx:-9});q.s+=v;q.n++;q.mn=Math.min(q.mn,v);q.mx=Math.max(q.mx,v);});}
    if(st.k==='stick'){const c0=res.ax[A]?res.ax[A].c:0,c1=res.ax[A+1]?res.ax[A+1].c:0,x=(gp.axes[A]||0)-c0,y=(gp.axes[A+1]||0)-c1,m=Math.hypot(x,y),k=Math.round(((Math.atan2(y,x)/(2*Math.PI))*16+16))%16;if(m>res.st.r[k])res.st.r[k]=m;
      g.strokeStyle='#8fd3ff';g.lineWidth=2;g.beginPath();res.st.r.forEach((r,i)=>{const a=i/16*2*Math.PI;i?g.lineTo(120+Math.cos(a)*r*100,120+Math.sin(a)*r*100):g.moveTo(120+Math.cos(a)*r*100,120+Math.sin(a)*r*100);});g.closePath();g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(120+x*100,120+y*100,5,0,7);g.fill();}
    if(st.k==='T'||st.k==='B'){const bi=st.k==='T'?7:6,TA=padTrigAx(gp);let v=bv(gp,bi);if(TA)v=Math.max(v,((gp.axes[TA[st.k==='T'?1:0]]??-1)+1)/2);const q=S[st.k]||(S[st.k]={lo:9,hi:0,set:new Set()});if(v>0.005){q.lo=Math.min(q.lo,v);}q.hi=Math.max(q.hi,v);q.set.add(Math.round(v*1000));
      g.fillStyle='rgba(255,255,255,.15)';g.fillRect(100,20,40,200);g.fillStyle='#7ee08a';g.fillRect(100,220-200*v,40,200*v);}
    if(el>=st.d){if(st.k==='rest')Object.keys(S).forEach(i=>{if(i==='T'||i==='B')return;const q=S[i];res.ax[i]={c:Math.abs(q.s/q.n)<0.25?q.s/q.n:0,n:(q.mx-q.mn)/2};});
      if(st.k==='stick'){const R=res.st.r;for(let i=0;i<16;i++)if(R[i]<0.3)R[i]=Math.max(R[(i+15)%16],R[(i+1)%16],0.9);}
      if(st.k==='T'||st.k==='B'){const q=S[st.k];if(q&&q.hi>0.3)res.tr[st.k]={lo:Math.min(0.3,q.lo===9?0:q.lo)+0.01,hi:Math.max(0.5,q.hi-0.02),steps:q.set.size,dig:q.set.size<6};}
      si++;t0=performance.now();if(si>=steps.length)return calEnd(res);}};loop();}
function calEnd(res){CALW.on=false;const A=res.st.a,nz=Math.max(res.ax[A]?res.ax[A].n:0,res.ax[A+1]?res.ax[A+1].n:0);
  CFG.jdz=Math.max(0.04,Math.min(0.2,nz*3+0.03));CTRL.pad.cal2=res;saveCtrl();try{localStorage.setItem('sim_cfg',JSON.stringify(CFG));}catch(e){}
  const D=['Zona morta: '+Math.round(CFG.jdz*100)+'%'];['T','B'].forEach(k=>{const T=res.tr[k];D.push((k==='T'?'Grilletto destro':'Grilletto sinistro')+': '+(T?(T.dig?'a scatto ('+T.steps+' valori): non si può dosare':'risponde dal '+Math.round(T.lo*100)+'% al '+Math.round(T.hi*100)+'% della corsa, '+T.steps+' valori'):'non rilevato'));});
  document.getElementById('calTx').textContent='Fatto. '+D.join(' · ');document.getElementById('calPr').style.width='100%';
  const jd=document.getElementById('cfgJdz');if(jd)jd.value=CFG.jdz;setTimeout(()=>{document.getElementById('calOv').style.display='none';},6000);if(typeof ctrlUI==='function')ctrlUI();}
// registrazione di 30 secondi di guida col gamepad, da mandare per capire cosa non va
const PADREC={on:false,armed:false,rows:[],raw:null};
function padRecArm(){PADREC.armed=true;PADREC.rows=[];const b=document.getElementById('padRecBtn');if(b)b.textContent='Pronto: torna a guidare, registro 30 secondi';}
function padRecTick(dt){if(PADREC.armed&&started&&!paused&&pl.inDev==='pad'){PADREC.armed=false;PADREC.on=true;PADREC.t=0;PADREC.rows=[];abMsg('● Registrazione dei comandi: 30 s',2);}
  if(!PADREC.on)return;PADREC.t+=dt;const p=pl,r=p.padRaw||[0,0,0,0,0];PADREC.rows.push([+PADREC.t.toFixed(3),...r.map(v=>+(+v).toFixed(3)),+(p.steerIn||0).toFixed(3),+(p.delta||0).toFixed(4),+(p.thrIn||0).toFixed(3),+(p.brkIn||0).toFixed(3),+(p.vx||0).toFixed(2),+(p.vy||0).toFixed(2),+(p.r||0).toFixed(3),p.gear,Math.round(p.rpm||0),PADREC.raw?JSON.stringify(PADREC.raw):'']);
  if(PADREC.t>=30){PADREC.on=false;const out={v:document.title,car:selKey,aids:CFG.aids,cfg:{jdz:CFG.jdz,pcurve:CFG.pcurve,pdrap:CFG.pdrap,pret:CFG.pret,pgas:CFG.pgas,pswap:CFG.pswap},pad:CTRL.pad,ua:navigator.userAgent,
      cols:['t','levX','levY','sterzoChiesto','gasGrill','frenoGrill','sterzoIn','angoloRuote','gas','freno','vx','vy','imbardata','marcia','giri','grezzi'],rows:PADREC.rows};
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(out)],{type:'application/json'}));a.download='guido-gamepad-'+Date.now()+'.json';document.body.appendChild(a);a.click();a.remove();
    abMsg('Registrazione salvata nei download: mandamela',5);const b=document.getElementById('padRecBtn');if(b)b.textContent='Registra 30 s di guida';}}
// taratura A/B: mentre guidi il gioco alterna due regolazioni; scegli quella che ti piace (croce ◀ A, B ▶ oppure tasti 1 e 3). Sei confronti
const AB={on:false};
function abMsg(t,d){const m=document.getElementById('abMsg');if(!m)return;m.textContent=t;m.style.display=t?'block':'none';AB.mT=d||0;}
function abStart(){AB.on=true;AB.armed=true;AB.k=0;AB.base={pcurve:CFG.pcurve??0.5,pdrap:Math.max(1.6,CFG.pdrap??1.6),pgas:CFG.pgas??2};
  AB.plan=[['pcurve',0.3,0,1,'sensibilità al centro dello sterzo'],['pcurve',0.15,0,1,'sensibilità al centro dello sterzo'],['pdrap',0.8,1.1,4,'rapidità dello sterzo'],['pdrap',0.4,1.1,4,'rapidità dello sterzo'],['pgas',0.5,1.2,3,'risposta del gas'],['pgas',0.25,1.2,3,'risposta del gas']];
  const b=document.getElementById('abBtn');if(b)b.textContent='Pronto: torna a guidare';}
function abApply(v){const P=AB.plan[AB.k];CFG[P[0]]=v;}
function abTick(dt){if(!AB.on)return;if(AB.mT>0){AB.mT-=dt;if(AB.mT<=0&&!AB.wait)abMsg('');}
  if(AB.armed){if(!started||paused||pl.inDev!=='pad')return;AB.armed=false;AB.ph=0;AB.t=0;}
  if(AB.k>=AB.plan.length){AB.on=false;Object.assign(AB.base,{});try{localStorage.setItem('sim_cfg',JSON.stringify(CFG));}catch(e){}abMsg('Taratura finita e salvata',4);const b=document.getElementById('abBtn');if(b)b.textContent='Taratura A/B guidando';return;}
  const P=AB.plan[AB.k],cur=AB.base[P[0]],A=Math.max(P[2],cur-P[1]),B=Math.min(P[3],cur+P[1]);
  if(AB.ph===0){abApply(A);abMsg('Prova A · '+P[4]+' ('+(AB.k+1)+'/'+AB.plan.length+')',2);AB.ph=1;AB.t=0;}
  else if(AB.ph===1){AB.t+=dt;if(AB.t>12){abApply(B);abMsg('Prova B · '+P[4],2);AB.ph=2;AB.t=0;}}
  else if(AB.ph===2){AB.t+=dt;if(AB.t>12){AB.ph=3;AB.wait=true;abMsg('Quale preferisci?  ◀ A   ·   B ▶   (croce o tasti 1 / 3)',0);}}
  else if(AB.ph===3){const gp=padMain(),L=(gp&&gp.buttons[14]&&gp.buttons[14].pressed)||keys['Digit1'],R=(gp&&gp.buttons[15]&&gp.buttons[15].pressed)||keys['Digit3'];
    if(L||R){const v=L?A:B;AB.base[P[0]]=v;CFG[P[0]]=v;AB.k++;AB.ph=0;AB.wait=false;abMsg('Scelta '+(L?'A':'B'),1.2);}}
}
