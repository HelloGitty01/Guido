// Guido · 11 navigatore menu — parte del codice del gioco (i file in js/ condividono lo stesso spazio globale e vengono eseguiti in ordine)
// ================= RETE STRADALE, NAVIGATORE, GARA, RIEPILOGO =================
const G2={nodes:{},edges:[]};
function gNode(id,x,z){G2.nodes[id]={id,x,z,out:[]};return G2.nodes[id];}
function gEdge(a,b,pts,both=true){const len=pts.reduce((t,p,i)=>i?t+Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1]):0,0);
  const e={a,b,pts,len};G2.nodes[a].out.push(e);G2.edges.push(e);if(both){const r={a:b,b:a,pts:pts.slice().reverse(),len};G2.nodes[b].out.push(r);G2.edges.push(r);}}
RL.forEach(x=>RL.forEach(z=>gNode('c'+x+'_'+z,x,z)));
RL.forEach(a=>{for(let i=0;i<RL.length-1;i++){gEdge('c'+RL[i]+'_'+a,'c'+RL[i+1]+'_'+a,[[RL[i],a],[RL[i+1],a]]);gEdge('c'+a+'_'+RL[i],'c'+a+'_'+RL[i+1],[[a,RL[i]],[a,RL[i+1]]]);}});
// anello a carreggiate separate: grafo orientato (esterna e interna girano in versi opposti)
function ringCycle(P,pre,keys){const pts={W:[RC.x-RH,0],K:[900,RC.z+RH],D:[RC.x+RH,0],M:[RC.x+RH,200]};
  const ord=keys.map(k=>({k,s:P.proj(...pts[k]).s})).sort((a,b)=>a.s-b.s);ord.forEach(o=>gNode(pre+o.k,...pts[o.k]));
  for(let i=0;i<ord.length;i++){const A=ord[i],B=ord[(i+1)%ord.length];const out=[];let s0=A.s,s1=B.s;if(s1<=s0)s1+=P.len;for(let sv=s0;sv<s1;sv+=10){const q=P.at(sv);out.push([q.x,q.z]);}const qb=P.at(s1);out.push([qb.x,qb.z]);gEdge(pre+A.k,pre+B.k,out,false);}}
ringCycle(ringPathR,'o',['W','K','M']);   // carreggiata esterna: uscite per lago e montagna
ringCycle(ringPath,'i',['W','D']);        // carreggiata interna: uscita per lo sterrato
{const xe=RL[RL.length-1],con=[[xe,0],[L,0],[RC.x-RH,0]];['oW','iW'].forEach(n=>{gEdge('c'+xe+'_0',n,con,false);gEdge(n,'c'+xe+'_0',con.slice().reverse(),false);});}
Object.values(G2.nodes).forEach(n=>{if(isRB(n.x,n.z))n.round=true;});
gNode('mEnd',mPath.endDisc.x,mPath.endDisc.z);gEdge('oM','mEnd',[[RC.x+RH,200],...mPath.pts.filter((p,i)=>i%2===0),[mPath.endDisc.x,mPath.endDisc.z]]);
gNode('lEnd',lPath.endPt.x,lPath.endPt.z);gEdge('oK','lEnd',[[900,RC.z+RH],...lPath.pts.filter((p,i)=>i%2===0)]);
{const dp=[RC.x+dirtR(0),0];gNode('dirt',dp[0],dp[1]);gEdge('iD','dirt',[[RC.x+RH,0],...accessPath.pts]);}
const isRingN=id=>id[0]==='o'||id[0]==='i';
const RLmin=RL[0],RLmax=RL[RL.length-1];const DESTS=[['mEnd','Belvedere in montagna'],['lEnd','Borgo sul lago'],['dirt','Pista sterrata'],['c'+RLmax+'_'+RLmin,'Città: incrocio nord-est'],['c'+RLmin+'_'+RLmax,'Città: incrocio sud-ovest']];if(RB){const id='c'+RB.x+'_'+RB.z,ex=DESTS.find(d=>d[0]===id);if(ex)ex[1]+=' (rotatoria)';else DESTS.push([id,'Città: rotatoria']);}
{const sd=document.getElementById('selDest');DESTS.forEach(([id,n])=>{const o=document.createElement('option');o.value=id;o.textContent=n;sd.appendChild(o);});
 const sm=document.getElementById('selMode');const up=()=>{document.getElementById('lblDest').style.display=['free','deliv','ring'].includes(sm.value)?'none':'';const lb=document.getElementById('lbView');if(lb)lb.innerHTML=lbMenu(sm.value);};sm.onchange=up;up();}

function dijkstra(src,dst,ban){const dist={},prev={},Q=new Set(Object.keys(G2.nodes));Object.keys(G2.nodes).forEach(k=>dist[k]=1e18);dist[src]=0;
  while(Q.size){let u=null,b=1e19;Q.forEach(k=>{if(dist[k]<b){b=dist[k];u=k;}});if(u===null||u===dst)break;Q.delete(u);
    G2.nodes[u].out.forEach(e=>{if(ban&&u===src&&ban(e))return;const d=dist[u]+e.len;if(d<dist[e.b]){dist[e.b]=d;prev[e.b]=e;}});}
  const es=[];let k=dst;while(k!==src){const e=prev[k];if(!e)return null;es.unshift(e);k=e.a;}return es;}
function nearestNode(x,z,hx,hz){let best=null,bd=1e18;Object.values(G2.nodes).forEach(n=>{const dx=n.x-x,dz=n.z-z,d=Math.hypot(dx,dz);const ahead=(dx*hx+dz*hz)>-5?0:120;if(d+ahead<bd){bd=d+ahead;best=n;}});return best;}
let route=null;
function buildRoute(dst,loose){if(NWT)return NWT.buildRoute(dst);const hx=Math.cos(pl.h),hz=-Math.sin(pl.h);let best=null;
  Object.values(G2.nodes).forEach(n=>{const dx=n.x-pl.x,dz=n.z-pl.z,d=Math.hypot(dx,dz);if(d>320||n.id===dst)return;if(!loose&&Math.abs(dx*(-hz)+dz*hx)>10)return;const ux0=d>1?dx/d:hx,uz0=d>1?dz/d:hz;const es=dijkstra(n.id,dst,e=>{const p0=e.pts[0],p1=e.pts[1],l=Math.hypot(p1[0]-p0[0],p1[1]-p0[1])||1;return ((p1[0]-p0[0])*ux0+(p1[1]-p0[1])*uz0)/l<-0.5;});if(!es||!es.length)return;
    const behind=(dx*hx+dz*hz)<-3?600:0,e0=es[0].pts,ex=e0[1][0]-e0[0][0],ez=e0[1][1]-e0[0][1],el=Math.hypot(ex,ez)||1,ux=d>1?dx/d:hx,uz=d>1?dz/d:hz,uturn=(ex*ux+ez*uz)/el<-0.5?150:0,c=d+behind+uturn+es.reduce((t,e)=>t+e.len,0);if(!best||c<best.c)best={c,n,es};});
  if(!best&&!loose)return buildRoute(dst,true);if(!best||!best.es.length)return null;const n0=best.n,es=best.es;
  const pts=[[pl.x,pl.z],[n0.x,n0.z]],man=[];es.forEach((e,i)=>{const startIdx=pts.length-1;e.pts.forEach((p,j)=>{if(j>0)pts.push(p);});
    {const pe=i>0?es[i-1].pts:[[pl.x,pl.z],[n0.x,n0.z]],a=pe[pe.length-2],b=pe[pe.length-1],c=e.pts[1];if(Math.hypot(b[0]-a[0],b[1]-a[1])<1)return;const d1=[b[0]-a[0],b[1]-a[1]],d2=[c[0]-b[0],c[1]-b[1]];
      const ang=Math.atan2(d1[0]*d2[1]-d1[1]*d2[0],d1[0]*d2[0]+d1[1]*d2[1]);if(i===0&&Math.abs(ang)<0.45)return;man.push({idx:startIdx,ang,node:e.a,ring:i>0&&isRingN(e.a)&&!isRingN(es[i-1].a),exit:isRingN(e.a)&&!isRingN(e.b)});}});
  const P=makePath(pts,false);man.forEach(m=>{m.s=P.cum[Math.min(m.idx,P.cum.length-1)];});
  return {P,man,dst,said:{},dest:G2.nodes[dst]};}
function manText(m){if(m.nw)return NWT.manText(m);const a=m.ang*57.3;if(G2.nodes[m.node]&&G2.nodes[m.node].round){const k=Math.abs(a)>150?4:Math.abs(a)<25?2:a>0?1:3;return 'alla rotatoria prendi la '+['','prima','seconda','terza','quarta'][k]+' uscita';}if(m.exit)return a>0?"prendi l'uscita a destra":"prendi l'uscita a sinistra";if(m.ring)return a>0?'immettiti a destra sulla tangenziale':'immettiti a sinistra sulla tangenziale';
  if(Math.abs(a)<25)return 'prosegui dritto';if(Math.abs(a)>150)return 'fai inversione';return a>0?'svolta a destra':'svolta a sinistra';}
// voce del navigatore: frasi registrate con una voce neurale (cartella voce/), unite a pezzi; se manca un pezzo si usa la sintesi del sistema
const VOCE=(()=>{const MAN={},LD={};let cur=[],seq=0;const buf=new Map();
  const norm=t=>t.toLowerCase().normalize('NFC').replace(/’/g,"'").replace(/[^a-z0-9àèéìòóù' ]+/g,' ').replace(/\s+/g,' ').trim();
  // due set registrati: voce femminile (voce/) e maschile (voce/m/); le battute di Guido Radio stanno nel primo
  const load=d=>CFG.voce==='sys'?Promise.resolve():LD[d]||(LD[d]=fetch(d+'voce.json').then(r=>r.json()).then(j=>{MAN[d]=j;}).catch(()=>{MAN[d]={};}));
  const dirOf=dj=>dj||CFG.voce!=='natm'?'voce/':'voce/m/';load('voce/');if(CFG.voce==='natm')load('voce/m/');
  const seg=(t,pre,d)=>{const man=MAN[d];if(!man)return null;const w=norm(t).split(' ').filter(Boolean),out=[];let i=0;
    while(i<w.length){let ok=0;for(let k=Math.min(14,w.length-i);k>0;k--){const f=man[pre+w.slice(i,i+k).join(' ')];if(f){out.push(d+f);i+=k;ok=1;break;}}if(!ok)return null;}return out.length?out:null;};
  const get=f=>{let p=buf.get(f);if(!p){p=fetch(f).then(r=>r.arrayBuffer()).then(a=>new Promise((res,rej)=>AC.decodeAudioData(a,res,rej)));p.catch(()=>buf.delete(f));buf.set(f,p);}return p;};
  // voce del sistema: la migliore voce italiana disponibile (quelle "naturali" di Edge, Google su Chrome, le "Premium" di Apple)
  let sv=null;const pick=()=>{try{const vs=speechSynthesis.getVoices().filter(v=>/^it/i.test(v.lang));const sc=v=>(/natural|neural/i.test(v.name)?50:0)+(/online/i.test(v.name)?20:0)+(/premium|enhanced|siri/i.test(v.name)?30:0)+(/google/i.test(v.name)?15:0)+(/elsa|isabella|diego|federica|alice/i.test(v.name)?5:0);vs.sort((a,b)=>sc(b)-sc(a));sv=vs[0]||null;}catch(e){}};
  try{pick();speechSynthesis.onvoiceschanged=pick;}catch(e){}
  const sys=(t,o)=>{try{const u=new SpeechSynthesisUtterance(t);u.lang='it-IT';if(sv)u.voice=sv;u.rate=o.rate||1.02;if(o.pitch)u.pitch=o.pitch;u.volume=o.vol||1;if(o.duck){RADIO.duck(true);u.onend=u.onerror=()=>RADIO.duck(false);setTimeout(()=>RADIO.duck(false),9000);}if(o.cancel)speechSynthesis.cancel();speechSynthesis.speak(u);}catch(e){}};
  const stop=()=>{seq++;cur.forEach(s=>{try{s.stop();}catch(e){}});cur=[];try{speechSynthesis.cancel();}catch(e){}};
  // (v261) voce spenta: suonava troppo artificiale. I messaggi restano scritti sullo schermo (CFG.voceOn=true la riaccende)
  function speak(t,o={}){if(CFG.voceOn!==true)return;const d=dirOf(o.dj),fs=CFG.voce!=='sys'&&AC?seg(t,o.dj?'dj:':'',d):null;if(o.cancel)stop();
    if(!fs){if(!MAN[d])load(d);sys(t,o);return;}const my=++seq;
    Promise.all(fs.map(get)).then(B=>{if(my!==seq)return;if(AC.state==='suspended')AC.resume();let t0=AC.currentTime+0.02;const g=AC.createGain();g.gain.value=(o.vol||1)*(CFG.voceVol??0.8);g.connect(ACOUT());
      if(o.duck)RADIO.duck(true);B.forEach((b,i)=>{const s=AC.createBufferSource();s.buffer=b;s.connect(g);s.start(t0);cur.push(s);t0+=b.duration+(i<B.length-1?0.04:0);});
      const last=cur[cur.length-1];if(last)last.onended=()=>{if(my===seq){cur=[];if(o.duck)RADIO.duck(false);}};}).catch(()=>{if(my===seq)sys(t,o);});}
  const pre=t=>{const fs=seg(t,'',dirOf());if(fs&&AC)fs.forEach(get);};
  return{speak,stop,pre,load:()=>load(dirOf()),has:t=>!!seg(t,'',dirOf())};})();
function say(t){if(!CFG.navMute)VOCE.speak(t,{cancel:true,duck:true});pl.navMsg=t;pl.navMsgT=4;}
let navT=0,offRouteT=0;
// curva o svolta in arrivo troppo veloce: cartello "Rallenta" con la velocità consigliata (solo col percorso del navigatore, che sa dove si gira)
function routeVt(){if(route.vt)return route.vt;const P=route.P,N=P.pts.length,vt=new Float32Array(N);
  for(let i=0;i<N;i++){const a=P.pts[Math.max(0,i-2)],b=P.pts[i],c=P.pts[Math.min(N-1,i+2)];const d1=[b[0]-a[0],b[1]-a[1]],d2=[c[0]-b[0],c[1]-b[1]],l=(Math.hypot(...d1)+Math.hypot(...d2))/2||1;
    const ang=Math.abs(Math.atan2(d1[0]*d2[1]-d1[1]*d2[0],d1[0]*d2[0]+d1[1]*d2[1]));const R_=ang>1e-4?l/ang:1e4;vt[i]=Math.min(limitAt(b[0],b[1])/3.6,Math.sqrt(3.6*R_));}
  return route.vt=vt;}
function slowWarn(kmh){const el=document.getElementById('slowW');if(!el)return;let show=false,sug=0,side=0;
  if(route&&route.ps!=null&&kmh>25&&!pl.ended){const P=route.P,vt=routeVt(),v=Math.abs(pl.vx);let i=route.wi||0;while(i>0&&P.cum[i]>route.ps)i--;while(i<P.cum.length-1&&P.cum[i+1]<route.ps)i++;route.wi=i;
    for(let j=i;j<P.cum.length&&P.cum[j]-route.ps<220;j++){const d=Math.max(3,P.cum[j]-route.ps);if(v>vt[j]+2.5){const need=(v*v-vt[j]*vt[j])/(2*d);if(need>2.6){show=true;sug=Math.max(10,Math.floor(vt[j]*3.6/5)*5);
      const a=P.pts[Math.max(0,j-3)],b=P.pts[j],c=P.pts[Math.min(P.pts.length-1,j+3)];side=Math.sign((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]));break;}}}}
  if(show!==pl.slowOn){pl.slowOn=show;el.style.display=show?'flex':'none';if(show)dong();}
  if(show){const t=sug+' km/h';if(el.dataset.t!==t){el.dataset.t=t;el.querySelector('em').textContent=t;}el.querySelector('i').textContent=side>0?'↱':'↰';}}
function updateNav(dt){if(!route)return;navT-=dt;if(navT>0)return;navT=0.2;
  const q=route.P.proj(pl.x,pl.z);route.ps=q.s;route.left=route.P.len-q.s;
  if(q.dist>28){offRouteT+=0.2;if(offRouteT>2.5){offRouteT=0;const r=buildRoute(route.dst);if(r){r.started=true;route=r;say('Ricalcolo del percorso');}return;}}else offRouteT=0;
  const nm=route.man.find(m=>m.s>q.s+3);route.next=nm;
  if(nm){const d=nm.s-q.s,k=route.man.indexOf(nm);
    if(!route.said.pre){route.said.pre=1;VOCE.pre('Ora');for(let n=40;n<=90;n+=10)VOCE.pre('Tra '+n+' metri');route.man.forEach(m=>VOCE.pre('Tra 250 metri, '+manText(m)));VOCE.pre('Tra 300 metri');}
    if(d<320&&d>230&&!route.said[k+'a']){route.said[k+'a']=1;say('Tra '+(Math.round(d/50)*50)+' metri, '+manText(nm));}
    if(d<90&&!route.said[k+'b']){route.said[k+'b']=1;say((d<40?'Ora ':'Tra '+Math.round(d/10)*10+' metri, ')+manText(nm));}}
  else if(route.left<300&&!route.said.fin){route.said.fin=1;say('La destinazione è tra '+Math.round(route.left/10)*10+' metri');}
  if(Math.hypot(pl.x-route.dest.x,pl.z-route.dest.z)<25&&!route.arrived){route.arrived=true;if(TAPPE.arrive())return;if(route.free){say('Sei arrivato a destinazione');destMark.visible=false;route=null;return;}if(chArrive())return;if(NW&&NW.places[+String(route.dest.id||'').slice(4)]&&NW.places[+String(route.dest.id).slice(4)].home){say('Sei a casa: parcheggia in garage');pl.navMsg='🏠 Sei a casa: entra in garage e fermati';pl.navMsgT=5;destMark.visible=false;return;}say('Sei arrivato a destinazione');setTimeout(()=>endRun('arrivo'),1500);}}
function drawNavScreen(ck){const g=ck.scv.getContext('2d'),W=512,H=256;g.fillStyle='#0d1a12';g.fillRect(0,0,W,H);
  const sc=0.55,cx=170,cy=170,h=pl.h,ch=Math.cos(h),sh=Math.sin(h);const tp=(x,z)=>{const dx=x-pl.x,dz=z-pl.z;const f=dx*ch-dz*sh,r=dx*sh+dz*ch;return[cx+r*sc,cy-f*sc];};
  g.lineCap='round';g.strokeStyle='#2e4436';g.lineWidth=7;G2.edges.forEach(e=>{if(NWT)return;g.beginPath();e.pts.forEach((p,i)=>{const[a,b]=tp(p[0],p[1]);i?g.lineTo(a,b):g.moveTo(a,b);});g.stroke();});if(NWT)NWT.drawRoads(g,tp,560,1.0);
  g.strokeStyle='#3b9cff';g.lineWidth=7;g.beginPath();const P=route.P;let first=true;for(let i=0;i<P.pts.length;i++){if(P.cum[i]<route.ps-5)continue;const[a,b]=tp(P.pts[i][0],P.pts[i][1]);first?g.moveTo(...tp(pl.x,pl.z)):g.lineTo(a,b);if(first){g.lineTo(a,b);first=false;}}g.stroke();
  const[dx,dz]=tp(route.dest.x,route.dest.z);g.fillStyle='#e23c3c';g.beginPath();g.arc(dx,dz,8,0,7);g.fill();
  g.fillStyle='#fff';g.beginPath();g.moveTo(cx,cy-12);g.lineTo(cx+8,cy+8);g.lineTo(cx,cy+3);g.lineTo(cx-8,cy+8);g.closePath();g.fill();
  g.fillStyle='rgba(0,0,0,.65)';g.fillRect(330,0,182,256);g.fillStyle='#fff';g.textAlign='left';
  const nm=route.next;if(nm){const d=Math.max(0,nm.s-route.ps),a=nm.ang*57.3;g.save();g.translate(420,70);g.rotate(Math.abs(a)<25?0:(a>0?Math.PI/2:-Math.PI/2)*Math.min(1,Math.abs(a)/90));g.fillStyle='#3b9cff';g.beginPath();g.moveTo(0,-36);g.lineTo(22,-8);g.lineTo(8,-8);g.lineTo(8,30);g.lineTo(-8,30);g.lineTo(-8,-8);g.lineTo(-22,-8);g.closePath();g.fill();g.restore();
    g.fillStyle='#fff';g.font='bold 34px system-ui';g.textAlign='center';g.fillText(d>950?(d/1000).toFixed(1)+' km':Math.round(d/10)*10+' m',420,150);g.font='17px system-ui';wrapText(g,manText(nm),420,178,170);}
  else{g.font='bold 22px system-ui';g.textAlign='center';g.fillText('Destinazione',420,80);g.font='bold 34px system-ui';g.fillText(Math.round(route.left)+' m',420,130);}
  g.font='16px system-ui';g.fillStyle='#9fc2a8';g.textAlign='center';g.fillText('Arrivo: '+(route.left/1000).toFixed(1)+' km',420,236);
  // stazione radio anche col navigatore attivo
  g.fillStyle='rgba(8,12,10,.78)';g.fillRect(0,222,330,34);g.fillStyle='#8fb6e0';g.font='19px system-ui';g.textAlign='left';if(window.RADIO_TRK){g.fillText('♪',12,246);trackLine(g,32,246,290,'19px system-ui');}else{let t=window.RADIO_LBL||'Radio spenta';while(t.length>4&&g.measureText(t).width>300)t=t.slice(0,-2)+'…';g.fillText(t,12,246);}
  if(CFG.navMute){g.fillStyle='#ffb020';g.textAlign='right';g.fillText('🔇',322,246);}
  ck.stex.needsUpdate=true;}
function wrapText(g,t,x,y,w){const ws=t.split(' ');let line='',yy=y;ws.forEach(wd=>{const tl=line?line+' '+wd:wd;if(g.measureText(tl).width>w){g.fillText(line,x,yy);line=wd;yy+=20;}else line=tl;});g.fillText(line,x,yy);}
// colonna luminosa sulla destinazione
const destMark=new THREE.Mesh(new THREE.CylinderGeometry(2.5,2.5,60,20,1,true),new THREE.MeshBasicMaterial({color:0x3b9cff,transparent:true,opacity:0.28,depthWrite:false,side:THREE.DoubleSide}));destMark.visible=false;scene.add(destMark);

// (v204) gara contro il computer e auto fantasma tolte
let opp=null,raceT=0;function makeOpponent(){return null;}function updateOpp(){}

// ---- riepilogo a fine corsa ----
let MODE='free',runStart=0;
const miniC=document.getElementById('mini'),miniG=miniC.getContext('2d');let miniT=0;
function drawMini(dt){const show=started&&!paused&&(view==='chase'||roadV&&view==='cockpit');miniC.style.display=show?'block':'none';if(!show)return;miniT-=dt;if(miniT>0)return;miniT=0.15;
  const g=miniG,W=200,c=100,sc=0.32,ch=Math.cos(pl.h),sh=Math.sin(pl.h);const tp=(x,z)=>{const dx=x-pl.x,dz=z-pl.z;return[c+(dx*sh+dz*ch)*sc,c-(dx*ch-dz*sh)*sc];};
  g.save();g.clearRect(0,0,W,W);g.beginPath();g.arc(c,c,c,0,7);g.clip();g.fillStyle='rgba(18,28,22,.85)';g.fillRect(0,0,W,W);
  g.lineCap='round';g.strokeStyle='#5d6b62';g.lineWidth=5;G2.edges.forEach(e=>{if(NWT)return;g.beginPath();e.pts.forEach((p,i)=>{const[a,b]=tp(p[0],p[1]);i?g.lineTo(a,b):g.moveTo(a,b);});g.stroke();});if(NWT)NWT.drawRoads(g,tp,380,0.85);
  if(route){g.strokeStyle='#3b9cff';g.lineWidth=5;g.beginPath();route.P.pts.forEach((p,i)=>{const[a,b]=tp(p[0],p[1]);i?g.lineTo(a,b):g.moveTo(a,b);});g.stroke();const[dx,dz]=tp(route.dest.x,route.dest.z);g.fillStyle='#e23c3c';g.beginPath();g.arc(dx,dz,6,0,7);g.fill();}
  EMS.forEach(e=>{const[a,b]=tp(e.mesh.position.x,e.mesh.position.z);g.fillStyle=(simT*4|0)%2?'#2a5cff':'#ff3030';g.beginPath();g.arc(a,b,3.5,0,7);g.fill();});
  if(opp){const[a,b]=tp(opp.mesh.position.x,opp.mesh.position.z);g.fillStyle='#ffb000';g.beginPath();g.arc(a,b,4.5,0,7);g.fill();}
  g.fillStyle='#fff';g.beginPath();g.moveTo(c,c-9);g.lineTo(c+6,c+6);g.lineTo(c,c+2);g.lineTo(c-6,c+6);g.closePath();g.fill();g.restore();}

let ghost=null;function startGhost(){}function updateGhost(){}
window.endRun=function endRun(reason){if(pl.ended)return;pl.ended=true;paused=true;if(AC)AC.suspend();setHorn(false);
  const t=simT-runStart,km=pl.km,avg=t>0?km/(t/3600):0;
  if(REC.on)recToggle();let esito={arrivo:'Destinazione raggiunta',pedone:'Incidente grave: pedone investito',fine:'Corsa terminata',tempo:'Tempo scaduto',giro:'Giro completato',casa:'Sei tornato a casa: Gatto ti stava aspettando',patente:'Patente ritirata: punti esauriti'}[reason]||reason;
  let recRow=null;if(ITIN.cur&&reason==='arrivo')esito='Viaggio completato: '+ITIN.cur.n;
  const rows=[['Esito',esito],['Mezzo',pl.P.label],['Tempo',Math.floor(t/60)+' min '+String(Math.floor(t%60)).padStart(2,'0')+' s'],['Distanza',km.toFixed(2)+' km'],['Velocità media',avg.toFixed(0)+' km/h'],['Velocità massima',Math.round(pl.vmax*3.6)+' km/h'],
    ['Urti',pl.hits],['Semafori rossi',pl.infr.rosso],['Contromano',pl.infr.contromano],['Superamenti del limite',pl.overN||0],['Ribaltamenti',pl.flips||0],['Pedoni urtati',pl.pedHits||0]];if(recRow)rows.splice(1,0,recRow);
  {const ex=chSummary(reason,rows);if(ex)rows.find(r=>r[0]==='Esito')[1]=ex;}
  document.getElementById('sumT').textContent=ITIN.cur?ITIN.cur.n:({free:'Guida libera',nav:'In viaggio'}[MODE]||'Guida');
  document.getElementById('sumTab').innerHTML=rows.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');try{TRIP.show();}catch(e){}document.getElementById('sum').style.display='flex';};
const endRun=window.endRun;
document.getElementById('sumAgain').onclick=()=>{document.getElementById('sum').style.display='none';startRun();};
document.getElementById('sumMenu').onclick=()=>{document.getElementById('sum').style.display='none';showMenu();};

// ================= MENU / CICLO =================
let started=false,paused=true,simT=0;
const menu=document.getElementById('menu');
// ---- modalità di gioco a riquadri (il select nascosto resta la fonte del valore) ----
function syncModes(){const v=document.getElementById('selMode').value;try{destCards();}catch(e){}{const vl=document.getElementById('vehList');if(vl){let n=document.getElementById('vehMissNote');if(!n){n=document.createElement('p');n.id='vehMissNote';n.className='note';vl.parentNode.insertBefore(n,vl);}const m=v==='taxi'||v==='deliv';vl.style.display=m?'none':'';n.style.display=m?'':'none';n.textContent=v==='taxi'?'Col turno di taxi si parte sul taxi (Canyon \'75).':'Con le consegne si parte sul furgone delle consegne (LCT 3000 \'07).';}}document.querySelectorAll('#modeGrid .mode').forEach(b=>b.classList.toggle('sel',b.dataset.m===v));}
// (v199) in Ultraleggera niente Gara (c'è un avversario) né Taxi (i clienti sono passanti)
if(ULTRA){document.querySelectorAll('#modeGrid .mode').forEach(b=>{if(b.dataset.m==='race'||b.dataset.m==='taxi')b.style.display='none';});const sm=document.getElementById('selMode');if(sm&&(sm.value==='race'||sm.value==='taxi')){sm.value='free';}}
document.querySelectorAll('#modeGrid .mode').forEach(b=>b.onclick=()=>{const sm=document.getElementById('selMode');sm.value=b.dataset.m;if(sm.onchange)sm.onchange();savePrefs&&savePrefs();syncModes();});
setTimeout(syncModes,0);
// ---- menu a schede ----
const MTAB={cur:'gioco'};
function menuTab(t){if(t==='cart'||t==='info')t='altro';if(!document.querySelector('#mTabs button[data-t="'+t+'"]'))t='gioco';MTAB.cur=t;if(t==='gioco')setTimeout(()=>{locCards();destCards();},0);document.querySelectorAll('#mTabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));document.querySelectorAll('#menu .tabp').forEach(p=>p.classList.toggle('on',p.dataset.t===t));if(t==='auto')VP.show(selKey);if(t==='altro'){PCARD.album();FLAGS.album();}try{localStorage.setItem('sim_tab',t);}catch(e){}}
document.querySelectorAll('#mTabs button').forEach(b=>b.onclick=()=>menuTab(b.dataset.t));
// ---- anteprima 3D dell'auto scelta: un piccolo studio fotografico che gira lentamente ----
const VP=(()=>{const cv=document.getElementById('vehCv');let R=null,S,C,car=null,key=null,raf=0,last=0,ang=0.6;
  function init(){R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.0;R.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
    S=new THREE.Scene();C=new THREE.PerspectiveCamera(30,1,0.1,200);
    // ambiente per i riflessi: cupola sfumata e due pannelli luminosi
    const es=new THREE.Scene(),sg=new THREE.SphereGeometry(20,32,16),col=[],P=sg.attributes.position;for(let i=0;i<P.count;i++){const y=P.getY(i)/20,c=new THREE.Color(0x15151a).lerp(new THREE.Color(0xb8bcc4),Math.max(0,y)*0.9);col.push(c.r,c.g,c.b);}sg.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
    es.add(new THREE.Mesh(sg,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide})));[[6,7,4],[-7,5,-3]].forEach(([x,y,z])=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(8,3),new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);es.add(m);});
    const pm=new THREE.PMREMGenerator(R);S.environment=pm.fromScene(es,0.03).texture;
    S.add(new THREE.HemisphereLight(0xffffff,0x303036,0.5));const d=new THREE.DirectionalLight(0xffffff,1.6);d.position.set(5,9,6);S.add(d);const r=new THREE.DirectionalLight(0xffd0c0,0.7);r.position.set(-6,4,-6);S.add(r);
    const fc=document.createElement('canvas');fc.width=fc.height=128;const g=fc.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(0,0,0,.75)');gr.addColorStop(0.55,'rgba(0,0,0,.35)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);
    const fl=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(fc),transparent:true,depthWrite:false}));fl.rotation.x=-Math.PI/2;fl.name='floor';S.add(fl);}
  function fit(){if(!car)return;const b=new THREE.Box3().setFromObject(car),sz=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());car.position.x-=c.x;car.position.z-=c.z;car.position.y-=b.min.y;
    const L=Math.max(sz.x,sz.z),f=S.getObjectByName('floor');f.scale.set(L*1.5,L*1.5,1);C.userData.L=L;C.userData.h=sz.y*0.42;}
  function show(k){if(!cv)return;try{if(!R)init();}catch(e){return;}if(k!==key){if(car){S.remove(car);}key=k;try{car=new THREE.Group();const m=makeCar(k,PCOL(k),false,true);car.add(m);S.add(car);fit();}catch(e){car=null;}
      const n=document.getElementById('vehName');if(n)n.textContent=PHYS[k]?PHYS[k].label:'';}if(!raf){last=performance.now();raf=requestAnimationFrame(loop);}}
  function loop(now){raf=0;const vis=menu.style.display!=='none'&&MTAB.cur==='auto'&&cv.offsetParent;if(!vis)return;const dt=Math.min(0.05,(now-last)/1000);last=now;ang+=dt*0.4;
    const w=cv.clientWidth,h=cv.clientHeight;if(w&&h&&(cv.width!==Math.round(w*R.getPixelRatio())||cv.height!==Math.round(h*R.getPixelRatio()))){R.setSize(w,h,false);C.aspect=w/h;C.updateProjectionMatrix();}
    if(car){const L=C.userData.L||4.5,hf=Math.atan(Math.tan(15*Math.PI/180)*C.aspect),d=L*0.44/Math.tan(hf)+L*0.15;C.position.set(Math.cos(ang)*d,(C.userData.h||0.7)+d*0.22,Math.sin(ang)*d);C.lookAt(0,C.userData.h||0.7,0);}R.render(S,C);raf=requestAnimationFrame(loop);}
  return{show};})();
document.getElementById('vehList').addEventListener('click',()=>setTimeout(()=>VP.show(selKey),0));
function showMenu(){setTimeout(()=>{menuTab(MTAB.cur);RESUME.btn();syncModes();},0);paused=true;RADIO.pause(true);if(window.SIGLA)SIGLA.play();menu.style.display='flex';document.getElementById('go').textContent=started?'Riparti con questo mezzo':"Let's go !";{const rb=document.getElementById('resumeBtn');if(rb)rb.style.display=started&&!pl.ended?'':'none';}if(AC)AC.suspend();setHorn(false);}
// (v220) torna alla guida da dove eri, senza ricominciare
function hideMenu(){if(!started||pl.ended)return;menu.style.display='none';if(window.SIGLA)SIGLA.stop();paused=false;RADIO.pause(false);const po=document.getElementById('pauseOv');if(po)po.style.display='none';if(AC)AC.resume();}
document.getElementById('resumeBtn').onclick=hideMenu;
function togglePause(){if(!started||pl.ended||menu.style.display==='flex'||(NWT&&NWT.loading))return;paused=!paused;RADIO.pause(paused);document.getElementById('pauseOv').style.display=paused?'flex':'none';if(AC){paused?AC.suspend():AC.resume();}setHorn(false);}
// se la finestra perde il focus (altra finestra, altra scheda, telefono bloccato) il gioco va in pausa da solo; per riprendere si usa il comando di pausa
function autoPause(){if(started&&!paused&&!pl.ended&&menu.style.display!=='flex'&&!(PHOTO&&PHOTO.on))togglePause();}
addEventListener('blur',autoPause);document.addEventListener('visibilitychange',()=>{if(document.hidden)autoPause();});
document.getElementById('pauseBtn').onclick=()=>togglePause();
document.getElementById('carBtn').onclick=e=>{cycleCar(1);e.currentTarget.blur();};
document.getElementById('radioBtn').onclick=e=>{const d=e.target&&e.target.dataset&&e.target.dataset.d;if(d==='-1')RADIO.prev();else RADIO.next();e.currentTarget.blur();};
document.getElementById('navMuteBtn').onclick=e=>{navMute();e.currentTarget.blur();};
// voce del navigatore spenta: le indicazioni restano a schermo
function navMute(){if(CFG.voceOn!==true)return;CFG.navMute=!CFG.navMute;savePrefs();if(CFG.navMute)VOCE.stop();const b=document.getElementById('navMuteBtn');if(b)b.textContent=CFG.navMute?'🔇 Voce':'🔊 Voce';pl.navMsg=CFG.navMute?'Voce del navigatore spenta':'Voce del navigatore accesa';pl.navMsgT=2;}
document.getElementById('jobBtn').onclick=e=>{e.currentTarget.blur();const ov=document.getElementById('jobOv');if(ov.style.display==='flex')JOB.close();else JOB.open();};
function radioVol(v){CFG.vol=Math.max(0,Math.min(1,v));RADIO.setVol(CFG.vol);try{localStorage.setItem('sim_cfg',JSON.stringify(CFG));}catch(e){}if(window.SIGLA)SIGLA.vol();const h=document.getElementById('radioVolHud'),c=document.getElementById('cfgVol');if(h)h.value=CFG.vol;if(c)c.value=CFG.vol;try{savePrefs();}catch(e){}pl.navMsg='Volume radio '+Math.round(CFG.vol*100)+'%';pl.navMsgT=1.5;}

function savePrefs(){try{localStorage.setItem('sim_cfg',JSON.stringify(CFG));localStorage.setItem('sim_pref',JSON.stringify({mode:selMode.value,dest:selDest.value,time:selTime.value,wx:selWx.value,sea:(document.getElementById('selSea')||{}).value,veh:selKey}));}catch(e){}}
const selMode=document.getElementById('selMode'),selDest=document.getElementById('selDest'),selTime=document.getElementById('selTime'),selWx=document.getElementById('selWx');
tuneUI();document.getElementById('tuneSave').onclick=()=>{try{localStorage.setItem('sim_tune',JSON.stringify(TUNES));document.getElementById('tuneNote').textContent='Assetto salvato ✓';}catch(e){}};
document.getElementById('tuneReset').onclick=()=>{delete TUNES[selKey];applyTune(selKey);tuneUI();try{localStorage.setItem('sim_tune',JSON.stringify(TUNES));}catch(e){}document.getElementById('tuneNote').textContent='Valori originali ripristinati';};
{const l=document.getElementById('selLim');if(l){l.value=String(CFG.lim?1:0);l.onchange=()=>{CFG.lim=+l.value;savePrefs();};}}
{const a=document.getElementById('selAids');a.value=String(CFG.aids??1);a.onchange=()=>{CFG.aids=+a.value;savePrefs();};}
{CFG.intro=false;document.getElementById('homeSkip').onclick=e=>{e.currentTarget.blur();if(HOME.mode==='return')HOME.finish();else HOME.enter(selKey);};}
{const f=document.getElementById('selFuel');f.value=String(CFG.fuel??1);f.onchange=()=>{CFG.fuel=+f.value;savePrefs();};
 const c=document.getElementById('selCyc');c.value=String(CFG.cycSp??1);c.onchange=()=>{CFG.cycSp=+c.value;savePrefs();};
 const c2=document.getElementById('selCycS');c2.value=String(CFG.cycStart??5.5);if(!c2.value)c2.value='5.5';CFG.cycStart=+c2.value;c2.onchange=()=>{CFG.cycStart=+c2.value;savePrefs();};
 document.getElementById('mapBtn').onclick=e=>{e.currentTarget.blur();mapToggle();};document.getElementById('photoBtn').onclick=e=>{e.currentTarget.blur();SHOT.take();};document.getElementById('recBtn').onclick=e=>{e.currentTarget.blur();recToggle();};
 document.getElementById('photoShot').onclick=()=>photoShot();document.getElementById('photoExit').onclick=()=>photoToggle();}

{const t=document.getElementById('selTraf');t.value=String(CFG.traf??1);if(!t.value)t.value='1';t.onchange=()=>{CFG.traf=+t.value;savePrefs();};}
{const box=document.getElementById('radioList');const save=l=>{try{localStorage.setItem('sim_radio',JSON.stringify(l));}catch(e){}RADIO.reload();};
  const draw=()=>{const l=RADIO.user();box.innerHTML='';l.forEach((st,k)=>{const r=document.createElement('div');r.className='row';const n=document.createElement('input');n.value=st.n||'';n.placeholder='Nome';n.size=14;
    const u=document.createElement('input');u.value=st.u||'';u.placeholder='https://…';u.size=34;const x=document.createElement('button');x.className='sm';x.textContent='Togli';
    const up=()=>{const L=RADIO.user();L[k]={n:n.value.trim(),u:u.value.trim()};save(L);};n.onchange=up;u.onchange=up;x.onclick=()=>{const L=RADIO.user();L.splice(k,1);save(L);draw();};r.append(n,u,x);box.appendChild(r);});};
  draw();document.getElementById('radioAdd').onclick=()=>{const L=RADIO.user();L.push({n:'Nuova stazione',u:''});save(L);draw();};document.getElementById('radioDef').onclick=()=>{save(RADIO.DEF.slice());draw();};}
{const e=document.getElementById('cfgTouch');e.value=CFG.touchCtl||'arco';e.onchange=()=>{CFG.touchCtl=e.value;savePrefs();mobCtl();if(e.value==='tilt')tiltAsk();};}
{const e=document.getElementById('cfgPhotoFac');if(e){e.checked=!!CFG.photoFac;e.onchange=()=>{CFG.photoFac=e.checked;savePrefs();if(confirm('Le facciate cambiano ricaricando la pagina. Ricaricare adesso?'))location.reload();};}}
{const e=document.getElementById('selWeight');if(e){e.value=ULTRA?'ultra':LIGHT?'light':'full';e.onchange=()=>{CFG.light=e.value==='light';CFG.ultra=e.value==='ultra';CFG.weightAsked=1;savePrefs();if(confirm('Si applica ricaricando la pagina. Ricaricare adesso?'))location.reload();};}}
{const e=document.getElementById('cfgPaint');if(e){e.checked=PAINT;e.onchange=()=>{CFG.paint=e.checked;savePrefs();if(confirm('Lo stile si applica ricaricando la pagina. Ricaricare adesso?'))location.reload();};}}
{const e=document.getElementById('cfgHd');if(e){e.checked=!!window.HDON;e.onchange=()=>{CFG.hd=e.checked;savePrefs();if(confirm('I modelli dettagliati si applicano ricaricando la pagina. Ricaricare adesso?'))location.reload();};}}
{const e=document.getElementById('cfgQ');e.value=QG.q;e.onchange=()=>{CFG.q=e.value;savePrefs();if(confirm('La qualità grafica si applica ricaricando la pagina. Ricaricare adesso?'))location.reload();};}
{const e=document.getElementById('cfgEng');e.value=CFG.engVol??1;e.oninput=()=>{CFG.engVol=+e.value;};e.onchange=()=>savePrefs();}
{const v=document.getElementById('cfgMVol');if(v){v.value=CFG.mvol??0.7;v.oninput=()=>{CFG.mvol=+v.value;try{localStorage.setItem('sim_cfg',JSON.stringify(CFG));}catch(e){}if(window.SIGLA)SIGLA.vol();};}}
{if(typeof CFG.vol!=='number'){if(CFG.vol===false&&CFG.volum==null)CFG.volum=false;CFG.vol=0.6;}const v=document.getElementById('cfgVol');v.value=CFG.vol??0.6;   /* (v257) l'interruttore dei fasci di luce usava lo stesso nome del volume della radio */v.oninput=()=>{CFG.vol=+v.value;RADIO.setVol(CFG.vol);const h=document.getElementById('radioVolHud');if(h)h.value=CFG.vol;};v.onchange=()=>savePrefs();
  document.getElementById('radioNote').textContent=RADIO.web?'Tasto M: Guido Radio, Rai Radio 1-2-3, Radio 105, Virgin Radio, R101':'Tasto M: Guido Radio. Le radio vere funzionano nella versione su GitHub.';}
{const a=document.getElementById('cfgBlur'),b=document.getElementById('cfgShake');if(a){a.checked=CFG.blur??!document.body.classList.contains('mob');a.onchange=()=>{CFG.blur=a.checked;savePrefs();};}if(b){b.checked=CFG.shake!==false;b.onchange=()=>{CFG.shake=b.checked;savePrefs();};}}
{const b=document.getElementById('benchBtn');if(b)b.onclick=()=>{BENCH.want=true;document.getElementById('go').click();};}
{const e=document.getElementById('cfgPerf');if(e){e.checked=!!CFG.perf;PERF.set(!!CFG.perf);e.onchange=()=>{CFG.perf=e.checked;savePrefs();PERF.set(e.checked);};}}
{const a=document.getElementById('cfgAutoQ');if(a){a.checked=CFG.autoQ!==false;a.onchange=()=>{CFG.autoQ=a.checked;savePrefs();if(!a.checked){AUTOQ.lvl=0;AUTOQ.apply();}};}const b=document.getElementById('cfgAmb');if(b){b.checked=CFG.amb!==false;b.onchange=()=>{CFG.amb=b.checked;savePrefs();};}}
{const w=null;if(w){w.checked=CFG.wg!==false;w.onchange=()=>{CFG.wg=w.checked?null:false;window.__wgOff=false;savePrefs();try{if(AC)initAudio();}catch(e){}};}}
{const e=null;if(e){e.value=CFG.voce||'nat';e.onchange=()=>{CFG.voce=e.value;savePrefs();VOCE.load();};}const b=document.getElementById('voceTest');if(b)b.onclick=()=>{if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(x){}}VOCE.load().then(()=>VOCE.speak('Tra 300 metri, alla rotatoria prendi la seconda uscita',{cancel:true}));};}
{const el=document.getElementById('cfgMir');el.checked=CFG.mir!==false;el.onchange=()=>{CFG.mir=el.checked;savePrefs();};}
// ---- pagina Comandi: scelta del dispositivo e regolazioni del dispositivo scelto ----
if(!CFG.dev){CFG.dev=matchMedia('(pointer:coarse)').matches&&!matchMedia('(pointer:fine)').matches?'touch':(padList().length?'pad':'kb');}
function devShow(){document.querySelectorAll('#devSel button').forEach(b=>b.classList.toggle('on',b.dataset.d===CFG.dev));document.querySelectorAll('.devPg').forEach(g=>g.classList.toggle('on',g.dataset.d===CFG.dev));ctrlWait=null;ctrlUI();padDevs();}
document.querySelectorAll('#devSel button').forEach(b=>b.onclick=()=>{CFG.dev=b.dataset.d;savePrefs();devShow();});
// gamepad collegati: si sceglie quale usare e se ne vedono levette e pulsanti dal vivo (utile per capire se il browser lo vede)
function padDevs(){const el=document.getElementById('padDevs');if(!el)return;const L=padList();
  if(!L.length){el.innerHTML='<p class="note">Nessun gamepad visto dal browser. Collegalo e <b>premi un pulsante</b>: i browser lo mostrano solo dopo il primo tasto.</p>';el._n=0;return;}
  const cur=padMain();el.innerHTML=L.map(g=>`<div class="padDev${cur&&g.index===cur.index?' on':''}" data-i="${g.index}"><label class="nm"><input type="radio" name="padSel" ${cur&&g.index===cur.index?'checked':''}> ${g.id.replace(/[<>&]/g,'')}</label><span class="padMon"></span></div>`).join('');el._n=L.length;
  el.querySelectorAll('.padDev input').forEach(r=>r.onchange=()=>{const g=padList().find(x=>x.index===+r.closest('.padDev').dataset.i);if(g){CFG.padId=g.id;savePrefs();padDevs();}});}
window.addEventListener('gamepadconnected',()=>padDevs());window.addEventListener('gamepaddisconnected',()=>padDevs());
(function padMonLoop(){const el=document.getElementById('padDevs');if(el&&CFG.dev==='pad'&&menu.style.display!=='none'){const L=padList();if(L.length!==(el._n||0))padDevs();
    el.querySelectorAll('.padDev').forEach(d=>{const g=L.find(x=>x.index===+d.dataset.i);if(!g)return;const m=d.querySelector('.padMon');
      m.innerHTML=g.axes.map((v,i)=>`<i title="asse ${i}"><b style="${v<0?'right:50%;left:auto;':''}width:${Math.min(50,Math.abs(v)*50)}%"></b></i>`).join('')+g.buttons.map((b,i)=>(b.pressed||b.value>0.5)?`<u class="p">${i}</u>`:'').join('');});}
  setTimeout(padMonLoop,80);})();
document.getElementById('ctrlResetKb').onclick=()=>{CTRL.keys=JSON.parse(JSON.stringify(CTRL_DEF.keys));Object.keys(KEYMAP).forEach(k=>delete KEYMAP[k]);Object.assign(KEYMAP,CTRL.keys);CTRL.keys=KEYMAP;saveCtrl();ctrlUI();};
document.getElementById('ctrlResetPad').onclick=()=>{CTRL.pad=JSON.parse(JSON.stringify(CTRL_DEF.pad));CTRL.pad.v2=1;CTRL.pad.v3=1;saveCtrl();ctrlUI();};
devShow();
// prova dal vivo del gamepad: dove sta la levetta e cosa arriva allo sterzo, gas e freno
{const cv=document.getElementById('padTest');if(cv){const g=cv.getContext('2d');const draw=()=>{requestAnimationFrame(draw);if(!cv.offsetParent)return;const gp=padMain&&padMain();g.clearRect(0,0,320,110);
  const C=CTRL.pad,_cs=gp?calStick(gp,C.steer.a):[0,0],sx=_cs[0]*C.steer.s,sy=_cs[1],st=padCurve(sx,sy),bv=i=>gp&&gp.buttons[i]?(gp.buttons[i].value||0):0,[gT,gB]=gp?(p=>[calTrig('T',p[0]),calTrig('B',p[1])])(padPedals(gp)):[0,0],dz=CFG.jdz??0.12;
  g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=1.5;g.beginPath();g.arc(55,55,44,0,7);g.stroke();g.fillStyle='rgba(255,255,255,.12)';g.beginPath();g.arc(55,55,44*dz,0,7);g.fill();g.fillStyle='#8fd3ff';g.beginPath();g.arc(55+sx*44,55+sy*44,6,0,7);g.fill();
  g.fillStyle='rgba(255,255,255,.15)';g.fillRect(115,48,120,14);g.fillStyle='#ffffff';const w=st*60;g.fillRect(175+Math.min(0,w),48,Math.abs(w),14);g.fillStyle='rgba(255,255,255,.6)';g.fillRect(174,44,2,22);g.font='11px Arial';g.fillText('sterzo '+Math.round(st*100)+'%',140,82);
  const gC=gT>0.04?Math.pow((gT-0.04)/0.96,CFG.pgas??2):0;g.fillStyle='rgba(126,224,138,.45)';g.fillRect(279,85-70*gC,4,70*gC);   /* striscia sottile: il gas che arriva davvero al motore */
  [[gT,'#7ee08a','gas',255],[gB,'#ff6a5a','freno',290]].forEach(([v,c,t,x])=>{g.fillStyle='rgba(255,255,255,.15)';g.fillRect(x,15,18,70);g.fillStyle=c;g.fillRect(x,85-70*v,18,70*v);g.fillStyle='rgba(255,255,255,.7)';g.fillText(t,x-2,100);});
  if(!gp){g.fillStyle='rgba(255,255,255,.7)';g.fillText('nessun gamepad: premi un tasto del gamepad',100,20);}
  else{const raw=document.getElementById('padRaw');if(raw){const t='assi: '+gp.axes.map((v,i)=>i+'='+v.toFixed(2)).join('  ')+'   ·   L2='+((gp.buttons[6]||{}).value||0).toFixed(2)+'  R2='+((gp.buttons[7]||{}).value||0).toFixed(2)+'   ·   mappatura: '+(gp.mapping||'non standard');if(raw.textContent!==t)raw.textContent=t;}}};draw();}
 {const cb=document.getElementById('calBtn');if(cb)cb.onclick=()=>calStart();const ab=document.getElementById('abBtn');if(ab)ab.onclick=()=>abStart();const rb=document.getElementById('padRecBtn');if(rb)rb.onclick=()=>padRecArm();}
 {const sw=document.getElementById('cfgPswap');if(sw){sw.checked=!!CFG.pswap;sw.onchange=()=>{CFG.pswap=sw.checked;savePrefs();};}}
 const pc=document.getElementById('cfgPcurve');if(pc){pc.value=CFG.pcurve??0.5;pc.oninput=()=>{CFG.pcurve=+pc.value;savePrefs();};}}

document.getElementById('ctrlClose').onclick=()=>{ctrlWait=null;document.getElementById('ctrlOv').style.display='none';};
document.getElementById('ctrlReset').onclick=()=>{CTRL=JSON.parse(JSON.stringify(CTRL_DEF));Object.keys(KEYMAP).forEach(k=>delete KEYMAP[k]);Object.assign(KEYMAP,CTRL.keys);CTRL.keys=KEYMAP;saveCtrl();ctrlUI();};
[['cfgPslow','pslow',1],['cfgPslowT','pslowT',1],['cfgRap','rap',1],['cfgRit','rit',1],['cfgPrap','prap',0.8],['cfgPdrap','pdrap',1.6],['cfgPret','pret',2.5],['cfgVamb','vAmb',1],['cfgVtraf','vTraf',1],['cfgVhorn','vHorn',0.5],['cfgPprec','pprec',1.2],['cfgJdz','jdz',0.12],['cfgJgain','jgain',1],['cfgMsens','msens',1],['cfgMprec','mprec',1],['cfgMrap','mrap',1],['cfgTrap','trap',CFG.rap??1],['cfgTprec','tprec',CFG.prec??1]].forEach(([id,k,d])=>{const el=document.getElementById(id);if(!el)return;el.value=CFG[k]??d;el.oninput=()=>{CFG[k]=+el.value;savePrefs();};});
if(PREF.mode)selMode.value=PREF.mode;if(PREF.dest&&[...selDest.options].some(o=>o.value===PREF.dest))selDest.value=PREF.dest;if(PREF.time)selTime.value=PREF.time;if(PREF.wx)selWx.value=PREF.wx;{const ss=document.getElementById('selSea');if(ss){if(PREF.sea)ss.value=PREF.sea;const seaOf=v=>{if(v!=='auto')return v;const m=new Date().getMonth();return m<2||m===11?'inverno':m<5?'primavera':m<8?'estate':'autunno';};window.__seaOf=seaOf;const ap=()=>{if(window.__setSeason)__setSeason(seaOf(ss.value));try{savePrefs();}catch(e){}};ss.onchange=ap;setTimeout(()=>{if(window.__setSeason)__setSeason(seaOf(ss.value));},0);}}selMode.onchange&&selMode.onchange();
document.getElementById('seedLbl').textContent=SEED;{if(NW){const ss=document.getElementById('selStart');ss.innerHTML='';NW.cities.filter(c=>!c.v).forEach(c=>{const o=document.createElement('option');o.textContent=c.n;ss.appendChild(o);});(NW.J.alp||[]).forEach(a=>{const o=document.createElement('option');o.textContent=a[2];ss.appendChild(o);});}document.getElementById('seedRow').style.display=WORLD_NW?'none':'';
if(WORLD_NW){document.getElementById('lblStart').style.display='';const ss=document.getElementById('selStart');try{const v=localStorage.getItem('sim_start');if(v)ss.value=v;}catch(e){}ss.onchange=()=>{try{localStorage.setItem('sim_start',ss.value);}catch(e){}fillVia();};
    const sv=document.getElementById('selVia'),vr=document.getElementById('viaRes');sv.value='';
    const norm=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/['’.]/g,' ').replace(/\s+/g,' ').trim();
    const setVia=v=>{sv.value=v;try{localStorage.setItem('sim_via',v);}catch(e){}};
    const showOk=()=>{vr.innerHTML=sv.value?'<span class="note">✓ Partenza da <b>'+sv.value.replace(/</g,'&lt;')+'</b>, '+ss.value+'</span>':'<span class="note">Partenza dal centro di '+ss.value+'</span>';};
    // ricerca su richiesta: scrivi, premi Cerca (o Invio), scegli tra le vie trovate
    const search=()=>{const q=norm(sv.value);if(!q){setVia('');showOk();return;}const all=NWT?NWT.streets(ss.value):[];
      const words=q.split(' ').filter(w=>w.length>1&&!['via','viale','corso','piazza','piazzale','largo','vicolo','della','delle','dei','del','di'].includes(w));
      const hits=all.filter(n=>{const m=norm(n);return m===q||(words.length?words.every(w=>m.includes(w)):m.includes(q));}).slice(0,12);
      if(!hits.length){vr.innerHTML='<span class="note">Nessuna via trovata a '+ss.value+'. Prova con una parte del nome.</span>';return;}
      if(hits.length===1&&norm(hits[0])===q){setVia(hits[0]);showOk();return;}
      vr.innerHTML='';const lab=document.createElement('span');lab.className='note';lab.textContent='Scegli: ';vr.appendChild(lab);
      hits.forEach(n=>{const b=document.createElement('button');b.className='sm';b.textContent=n;b.onclick=()=>{setVia(n);showOk();};vr.appendChild(b);});};
    sv.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();search();}});
    window.fillVia=()=>{if(sv.value&&NWT&&!NWT.streets(ss.value).includes(sv.value))setVia('');showOk();};}}
function goWorld(n){try{localStorage.setItem('sim_seed',n);}catch(e){}location.hash='#w'+n;location.reload();}
document.getElementById('newWorld').onclick=()=>goWorld(1+Math.floor(_rnd()*99999));
document.getElementById('loadWorld').onclick=()=>{const n=parseInt(document.getElementById('seedIn').value,10);if(n>0)goWorld(n);};
// mezzi delle missioni: il taxi per il tassista, il furgone LCT per le consegne; non si scelgono dal garage
const MISSION={prev:null};
function startRun(){if(window.SIGLA)SIGLA.stop();CRU.on=false;endBtn.style.display='block';document.getElementById('sideBtns').style.display='flex';document.getElementById('pauseBtn').style.display='block';document.getElementById('carBtn').style.display='block';document.getElementById('radioBtn').style.display='block';{const nb=document.getElementById('navMuteBtn');nb.style.display='block';nb.textContent=CFG.navMute?'🔇 Voce':'🔊 Voce';};savePrefs();document.getElementById('pauseOv').style.display='none';
  ITIN.cur=ITIN.want;ITIN.want=null;TAPPE.list=[];TAPPE.on=false;MODE=ITIN.cur?'nav':document.getElementById('selMode').value;TIME=ITIN.cur?'cycle':document.getElementById('selTime').value;WX=ITIN.cur?'clear':document.getElementById('selWx').value;WXV.on=false;if(WX==='var')WXV.start();if(window.__setSeason&&window.__seaOf)__setSeason(ITIN.cur?ITIN.cur.sea:__seaOf(document.getElementById('selSea').value));
  document.getElementById('jobBtn').style.display=MODE==='career'?'block':'none';CAR.on=false;JOB.drop(true);if(POL.c)POL.end(false);POL.trail=[];EVT.list.forEach(e=>EVT.remove(e));EVT.list=[];if(MODE==='career'){CAR.load();CAR.on=true;if(!CAR.s.own[selKey])selKey='utilitaria';}
  if(PHYS[selKey]&&PHYS[selKey].mission)selKey=(PREF&&PREF.veh&&PHYS[PREF.veh]&&!PHYS[PREF.veh].mission)?PREF.veh:'utilitaria';
  if(MODE==='deliv'){MISSION.prev=selKey;selKey='zil';}else if(MODE==='taxi'){MISSION.prev=selKey;selKey='taxi';CAR.load();CAR.on=true;}else MISSION.prev=null;
  peds.forEach(p=>{if(p.down){p.down=false;p.m.rotation.z=0;}});
  if(opp){scene.remove(opp.mesh);cars.splice(cars.indexOf(opp),1);opp=null;}
  HOME.reset();RADIO.pause(false);resetPlayer();if(NWT){const cn=document.getElementById('selStart').value;NWT.spawn(cn,document.getElementById('selVia').value);}lastNight=null;if(TIME==='cycle')CLOCK=+(CFG.cycStart??7);applyEnv();applyView();started=true;paused=false;menu.style.display='none';AC&&AC.resume();
  pl.ended=false;pl.vmax=0;pl.overN=0;pl.lic=20;pl.fines=0;pl.cleanKm=0;pl.spT=0;pl.spArm=true;runStart=simT;route=null;destMark.visible=false;
  if(RESUME.now){const R=RESUME.now;pl.x=R.x;pl.z=R.z;pl.h=R.h;if(NW){NW.yh=NaN;pl.terrH=NW.H(pl.x,pl.z);NW.yh=pl.terrH;pl.yb=null;}if(NWT){if(window.__syncLoad)NWT.update(0,true);else NWT.beginLoad();}if(R.time==='cycle'&&R.clk!=null){CLOCK=R.clk;applyEnv();}startDrive();if(R.fuel!=null)pl.fuel=R.fuel;RESUME.now=null;return;}
  if(HOME.wants()){HOME.begin();return;}
  startDrive();}
// ---- continua da dove eri: ogni pochi secondi si salva auto, posizione, ora e meteo della guida libera ----
const RESUME={now:null,t:0,get(){try{return JSON.parse(localStorage.getItem('sim_resume')||'null');}catch(e){return null;}},
  tick(dt){if(!started||pl.ended||paused||HOME.mode||MODE!=='free'||!NW||pl.flip||pl.wat)return;this.t-=dt;if(this.t>0)return;this.t=5;
    try{localStorage.setItem('sim_resume',JSON.stringify({k:selKey,x:+pl.x.toFixed(1),z:+pl.z.toFixed(1),h:+pl.h.toFixed(3),time:TIME,clk:TIME==='cycle'?+CLOCK.toFixed(2):null,wx:WXV.on?'var':WX,fuel:pl.fuel,when:Date.now()}));}catch(e){}},
  btn(){const b=document.getElementById('contBtn');if(!b)return;const r=this.get();b.style.display=r&&PHYS[r.k]?'block':'none';if(r&&PHYS[r.k])b.textContent='↻ Continua da dove eri · '+PHYS[r.k].label;}};
document.getElementById('contBtn').onclick=()=>{const r=RESUME.get();if(!r||!PHYS[r.k])return;selKey=r.k;[...document.getElementById('vehList').children].forEach((x,i)=>x.classList.toggle('sel',Object.keys(PHYS)[i]===r.k));
  document.getElementById('selMode').value='free';document.getElementById('selTime').value=r.time||'day';if(r.wx)document.getElementById('selWx').value=r.wx;RESUME.now=r;document.getElementById('go').click();};
setTimeout(()=>RESUME.btn(),0);
function startDrive(){runStart=simT;try{TRIP.pts=[];}catch(e){}if(MA.reset)MA.reset();
  // prima di darti il controllo: quartieri vicini completi e materiali già preparati (niente calo nei primi secondi)
  // (v188) la preparazione delle zone vicine e dei materiali avviene a tappe con la barra di caricamento; l'intro parte quando è pronta
  {const intro=!RESUME.now;if(NWT&&NWT.loading)NWT.beginLoad(()=>{updateCarLOD();if(intro)CINE.startIntro();});
   else{if(NWT){try{const cp=camera.position.clone();camera.position.set(pl.x,(pl.terrH||0)+2,pl.z);NWT.update(0,true);camera.position.copy(cp);updateCarLOD();renderer.compile(scene,camera);}catch(e){console.warn('preparazione',e);}}if(intro)CINE.startIntro();}}
  if(!FUEL.st.length)fuelInit();pl.fuel=tankOf(pl.P)*(MODE==='free'||MODE==='nav'?0.6:1);pl.fuelFor=selKey;pl.dry=false;FUEL.low=false;ORB.yaw=ORB.pitch=0;ORB.w=0;
  if(ITIN.cur)ITIN.go();
  else if(MODE==='nav'||MODE==='race'){route=buildRoute(document.getElementById('selDest').value);if(route){destMark.position.set(route.dest.x,TH(route.dest.x,route.dest.z)+30,route.dest.z);destMark.visible=true;
    say(MODE==='race'?'Gara verso '+document.getElementById('selDest').selectedOptions[0].textContent+'. Pronti...':'Percorso calcolato verso '+document.getElementById('selDest').selectedOptions[0].textContent);}}
  if(MODE==='race'&&route){opp=makeOpponent();raceT=-3.5;}else raceT=0;
  if(MODE==='deliv'||MODE==='ring')chStart();
  if(MODE==='taxi'){JOB.accept({k:'taxi',t:'Turno di taxi',pay:null,need:'taxi'});}
  if(MODE==='career')setTimeout(()=>say('Carriera: hai '+CAR.fmt(CAR.s.money)+'. Premi K, o il tasto Lavori, per vedere le offerte.'),1500);
  startGhost();if(ghost)setTimeout(()=>{pl.navMsg='Auto fantasma: il tuo record';pl.navMsgT=3;},2500);
}
document.getElementById('go').onclick=()=>{if(TK.kind==='itin'){if(!ITIN.sel){TK.need();return;}ITIN.prep(ITIN.sel);}if(MOB&&CFG.touchCtl==='tilt'){tiltAsk();TL.z=null;}startRun();
  if(isTouch){[['pauseBtn',12],['carBtn',104],['radioBtn',242],['navMuteBtn',392]].forEach(([id,x])=>{const b=document.getElementById(id);b.style.left='calc('+x+'px + var(--sl))';b.style.top='58px';});document.getElementById('tbtn').style.display='flex';const h=document.getElementById('hint');h.style.display='block';setTimeout(()=>h.style.display='none',5000);}};

let last=performance.now(),clusterT=0,physAcc=0,frameN=0,screenT=0;const PH=1/240;
// polvere su sterrato ed erba
const dustTex=canvasTex(64,(g,n)=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(190,165,125,0.8)');gr.addColorStop(1,'rgba(190,165,125,0)');g.fillStyle=gr;g.fillRect(0,0,n,n);});
const dust=[];for(let i=0;i<70;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:dustTex,transparent:true,depthWrite:false,opacity:0}));sp.visible=false;scene.add(sp);dust.push({sp,life:0});}
let dustI=0,dustAcc=0;
function updateDust(dt){const v=Math.abs(pl.vx),sf=pl.surfR;
  if((sf==='dirt'||(sf==='grass'&&v>7))&&v>3){dustAcc+=dt*Math.min(40,v*2.2)*(sf==='dirt'?1:0.5);
    while(dustAcc>1){dustAcc-=1;const d=dust[dustI++%dust.length],ch=Math.cos(pl.h),sh=Math.sin(pl.h),side=(Math.random()<0.5?-1:1)*pl.T.W*0.4;
      d.sp.position.set(pl.x-ch*pl.T.L*0.5+sh*side,pl.terrH+0.4,pl.z+sh*pl.T.L*0.5+ch*side);d.life=1;d.max=1.2+Math.random()*1;d.sz=1+Math.random();d.sp.visible=true;}}
  dust.forEach(d=>{if(d.life<=0)return;d.life-=dt/d.max;const k=1-d.life;d.sp.scale.setScalar(d.sz+k*5);d.sp.position.y+=dt*0.6;d.sp.material.opacity=Math.max(0,d.life)*0.45;if(d.life<=0)d.sp.visible=false;});}
let lodT=0;
const SKN=900,skPos=new Float32Array(SKN*4*3),skIdx=[];for(let i=0;i<SKN;i++){const a=i*4;skIdx.push(a,a+1,a+2,a+1,a+3,a+2);}
const skGeo=new THREE.BufferGeometry();skGeo.setAttribute('position',new THREE.BufferAttribute(skPos,3));skGeo.setIndex(skIdx);
const skMesh=new THREE.Mesh(skGeo,new THREE.MeshBasicMaterial({color:0x111111,transparent:true,opacity:0.55,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}));skMesh.frustumCulled=false;scene.add(skMesh);
let skI=0;const skLast=[null,null,null,null];
function updateSkids(){const T=pl.T;if(!T||pl.flip)return;const ch=Math.cos(pl.h),sh=Math.sin(pl.h),wx=T.L/2-(T.van?0.85:0.75),tw=T.W/2-0.14;
  const wheels=[[wx,-tw],[wx,tw],[-wx,-tw],[-wx,tw]];
  wheels.forEach(([fx,rz],k)=>{const x=pl.x+ch*fx+sh*rz,z=pl.z-sh*fx+ch*rz;
    if(!pl.skid){skLast[k]=null;return;}const L0=skLast[k];if(L0&&Math.hypot(x-L0[0],z-L0[1])<0.35)return;
    if(L0&&Math.hypot(x-L0[0],z-L0[1])<3){const dx=x-L0[0],dz=z-L0[1],l=Math.hypot(dx,dz),nx=-dz/l*0.1,nz=dx/l*0.1,y0=TH(L0[0],L0[1])+0.035,y1=TH(x,z)+0.035,a=skI*12;
      skPos.set([L0[0]+nx,y0,L0[1]+nz,L0[0]-nx,y0,L0[1]-nz,x+nx,y1,z+nz,x-nx,y1,z-nz],a);skI=(skI+1)%SKN;skGeo.attributes.position.needsUpdate=true;}
    skLast[k]=[x,z];});}

// ---- tab Partenza: una scheda per località, con vista dall'alto e descrizione ----
const LOCINFO={
  'Valdorna':['Capitale','≈ 220.000 abitanti · 4 km','La capitale di Valdovia: grattacieli e sedi delle grandi aziende in centro, viali alberati, negozi eleganti, locali e teatri. In periferia quartieri popolari e grandi superfici commerciali. È l\'anello autostradale A1 a collegarla al resto del paese.'],
  'Porto Calvino':['Città di mare · porto','≈ 80.000 abitanti · 2,4 km','Il grande porto di Valdovia, con navi portacontainer, traghetti e il lungomare. Case di mattoni nel quartiere del porto, pescherie e ristoranti di pesce.'],
  'Lido Serena':['Località balneare','≈ 45.000 abitanti · 1,8 km','Spiaggia, stabilimenti e lungomare con gelaterie, bar dei bagni e negozietti di souvenir. D\'estate è la meta preferita dei valdoviani.'],
  'Ravenzo':['Città di pianura','≈ 40.000 abitanti · 1,7 km','Cittadina tranquilla di pianura, con un centro storico raccolto, trattorie e mercato. Buon punto di partenza per le strade provinciali.'],
  'Castellago':['Paese di lago','≈ 17.000 abitanti · 1,1 km','Affacciato sul lago, con il borgo in pietra, la passeggiata sull\'acqua, gelaterie e ristoranti con dehors.'],
  'Montecastro':['Paese di collina','≈ 13.000 abitanti · 1 km · 470 m','Arroccato sulle colline, con belvedere sulla valle, prodotti tipici e strade panoramiche piene di curve.'],
  'Pievalta':['Paese di montagna','≈ 17.000 abitanti · 1,1 km · 970 m','Il paese più alto: case di legno e pietra, il passo poco sopra, aria fresca e strade di montagna con tornanti.'],
  'San Rocco Terme':['Località termale','≈ 23.000 abitanti · 1,3 km','Terme, alberghi e viali eleganti tra le colline. Bar, pasticcerie e qualche negozio di souvenir.'],
  'Ferrandina':['Città industriale','≈ 65.000 abitanti · 2,2 km','Capannoni, fabbriche e magazzini attorno a un centro operaio. Officine, carrozzerie, discount e tanto traffico di camion.'],
  'Collebruna':['Città di collina','≈ 45.000 abitanti · 1,8 km','Città di collina con un bel centro storico, la cattedrale e quartieri residenziali verdi.'],
  'Pradalto':['Borgo di montagna','poche baite · 1235 m','Un pugno di baite di legno sotto la neve, la fontana in piazzetta e le cataste di legna. Si scende a valle per una strada stretta con sei tornanti.'],
  'Vallombra':['Borgo di montagna','poche baite · 1207 m','Borgo innevato in fondo a una lunga strada di tornanti nel bosco. Silenzio, vento e vista sulle valli.']};
// arrivo: le mete come pulsanti; attive solo dove servono (Da A a B e Gara)
function destCards(){const sd=document.getElementById('selDest'),box=document.getElementById('destList'),card=document.getElementById('destCard');if(!sd||!box)return;const m=document.getElementById('selMode').value,on=m==='nav'||m==='race';
  card.style.opacity=on?'':'0.45';document.getElementById('destNote').textContent=on?'Scegli dove arrivare.':'L\'arrivo serve solo nella modalità "In viaggio".';
  box.innerHTML='';[...sd.options].forEach(o=>{const b=document.createElement('button');b.textContent=o.textContent;b.classList.toggle('sel',o.value===sd.value);b.disabled=!on;b.onclick=()=>{sd.value=o.value;try{savePrefs();}catch(e){}destCards();};box.appendChild(b);});}
function locSlug(n){return n.normalize('NFKD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'');}
function locCards(){const ss=document.getElementById('selStart'),box=document.getElementById('locList'),inf=document.getElementById('locInfo');if(!ss||!box)return;box.innerHTML='';
  const show=()=>{const n=ss.value,I=LOCINFO[n];[...box.children].forEach(b=>b.classList.toggle('sel',b.dataset.n===n));inf.innerHTML=I?`<b>${n}</b> · ${I[0]} · ${I[1]}<br>${I[2]}`:'';};
  [...ss.options].forEach(o=>{const n=o.value||o.textContent,I=LOCINFO[n]||['',''],b=document.createElement('button');b.dataset.n=n;b.innerHTML=`<img loading="lazy" src="img/loc/${locSlug(n)}.webp" alt=""><b>${n}</b><span>${I[0]}${I[1]?' · '+I[1].split(' · ')[0]:''}</span>`;
    b.onclick=()=>{ss.value=n;if(ss.onchange)ss.onchange();show();};box.appendChild(b);});show();}
setTimeout(locCards,0);setTimeout(locCards,1500);
// ---------- (v199) proposta del «peso del mondo» in base al computer.
// Tre segnali: nome della scheda video (alcune sono riconoscibilmente deboli), una prova di disegno di ~1 s fatta di nascosto
// (500 oggetti in un riquadro invisibile: misura proprio il costo dei comandi di disegno, che sui computer vecchi è il limite)
// e come è andata la guida nelle sessioni precedenti. Al primo avvio, se serve, Guido propone Leggero o Ultraleggero.
// Durante la guida, se si resta sotto i 12 fps per un minuto, lo propone una volta con un avviso.
const WQ={
  gpu(){try{const gl=renderer.getContext(),x=gl.getExtension('WEBGL_debug_renderer_info');return String(x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER));}catch(e){return '';}},
  weakGpu(n){return /HD Graphics( [2-6]\d{3})?(\s|\)|,|$)|GMA|Mali|Adreno[^0-9]*[1-5]\d\d\b|PowerVR|SwiftShader|llvmpipe|Software|Microsoft Basic/i.test(n)&&!/UHD|Iris|Arc/i.test(n);},
  bench(){const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(60,1,0.1,100);cam.position.set(0,0,32);sc.add(new THREE.AmbientLight(0xffffff,0.6));const dl=new THREE.DirectionalLight(0xffffff,0.8);sc.add(dl);
    const g=new THREE.BoxGeometry(0.8,0.8,0.8),mats=[];for(let i=0;i<500;i++){const m=new THREE.MeshLambertMaterial({color:new THREE.Color().setHSL(i/500,0.5,0.5)});mats.push(m);const o=new THREE.Mesh(g,m);o.position.set((i%25)-12,((i/25)|0)-10,(i%3)-1);sc.add(o);}
    const rt=new THREE.WebGLRenderTarget(160,160),px=new Uint8Array(4),prev=renderer.getRenderTarget();const t=[];
    try{renderer.setRenderTarget(rt);renderer.render(sc,cam);renderer.readRenderTargetPixels(rt,0,0,1,1,px);
      for(let k=0;k<12;k++){sc.children.forEach((o,i)=>{if(o.isMesh)o.rotation.set(k*0.1+i,k*0.07,0);});const t0=performance.now();renderer.render(sc,cam);renderer.readRenderTargetPixels(rt,0,0,1,1,px);t.push(performance.now()-t0);}}
    finally{renderer.setRenderTarget(prev);rt.dispose();g.dispose();mats.forEach(m=>m.dispose());}
    t.sort((a,b)=>a-b);return t[t.length>>1];},
  lastFps(){try{return +localStorage.getItem('sim_fps')||0;}catch(e){return 0;}},
  advice(){const n=this.gpu(),weak=this.weakGpu(n),b=this.bench(),lf=this.lastFps(),cores=navigator.hardwareConcurrency||4,mem=navigator.deviceMemory||8;
    let rec=null;if(b>40||(weak&&b>25)||(lf&&lf<10))rec='ultra';else if(b>20||weak||(lf&&lf<20)||cores<=2||mem<=4)rec='light';
    this.info={gpu:n,weak,bench:+b.toFixed(1),lastFps:lf,cores,mem,rec};window.__wq=this.info;return rec;},
  ask(rec){const cur=ULTRA?'ultra':LIGHT?'light':'full',rank={full:0,light:1,ultra:2};if(!rec||rank[cur]>=rank[rec])return;
    const o=document.createElement('div');o.id='wqOv';const name={light:'Leggero',ultra:'Ultraleggero'};
    o.innerHTML='<div class="wq"><h2>Questo computer sembra poco potente</h2><p>Per guidare in modo più fluido Guido ti consiglia il mondo <b>'+name[rec]+'</b>.</p>'
      +'<p class="note">'+(rec==='ultra'?'Ultraleggero: niente traffico, passanti e auto parcheggiate; alberi ed erba restano.':'Leggero: meno zone caricate attorno (nebbia più vicina), metà delle auto parcheggiate, meno traffico e passanti.')+'</p>'
      +'<div class="wqb"><button data-w="'+rec+'" class="rec">'+name[rec]+' (consigliato)</button>'+(rec==='ultra'?'<button data-w="light">Leggero</button>':'')+'<button data-w="full">Completo</button></div>'
      +'<p class="note">Puoi cambiarlo quando vuoi in Grafica → Peso del mondo.</p></div>';
    document.body.appendChild(o);o.querySelectorAll('button').forEach(b=>b.onclick=()=>{const w=b.dataset.w;CFG.weightAsked=1;CFG.light=w==='light';CFG.ultra=w==='ultra';savePrefs();o.remove();if(w!==cur)location.reload();});},
  // (v204) la prima volta Guido sceglie da solo il peso del mondo (niente domanda): se serve più leggero lo imposta e ricarica subito, durante la schermata iniziale
  start(){if(!CFG.weightAsked){let rec=null;try{rec=this.advice();}catch(e){console.warn('peso del mondo',e);}CFG.weightAsked=1;const cur=ULTRA?'ultra':LIGHT?'light':'full',rank={full:0,light:1,ultra:2};
      if(rec&&rank[rec]>rank[cur]&&!window.__noWQ){CFG.light=rec==='light';CFG.ultra=rec==='ultra';CFG.weightAuto=rec;savePrefs();const t=document.getElementById('ldTxt');if(t)t.textContent='Adatto Guido a questo computer…';setTimeout(()=>location.reload(),300);return;}savePrefs();return;}
    const go=()=>{if(document.getElementById('splash')||menu.style.display==='none'){setTimeout(go,700);return;}
      setTimeout(()=>{let rec=null;try{rec=this.advice();}catch(e){console.warn('peso del mondo',e);}if(!CFG.weightAsked)this.ask(rec);},400);};go();},
  // durante la guida: media degli fps per minuto; si ricorda l'ultima per il prossimo avvio
  t0:0,n:0,nagged:false,
  tick(now){if(!started||paused||menu.style.display!=='none'||(NWT&&NWT.loading)){this.t0=0;return;}if(!this.t0){this.t0=now;this.n=0;return;}this.n++;if(now-this.t0<60000)return;const fps=this.n*1000/(now-this.t0);this.t0=now;this.n=0;try{localStorage.setItem('sim_fps',fps.toFixed(1));}catch(e){}
    if(fps<12&&!ULTRA&&!this.nagged){this.nagged=true;const t=document.createElement('div');t.id='wqNag';t.innerHTML='Guido va a '+fps.toFixed(0)+' fps su questo computer. <button data-w="ultra">Passa a Ultraleggero</button> <button data-w="no">No, grazie</button>';
      document.body.appendChild(t);t.querySelectorAll('button').forEach(b=>b.onclick=()=>{t.remove();if(b.dataset.w==='ultra'){CFG.ultra=true;CFG.light=false;CFG.weightAsked=1;savePrefs();if(confirm('Si applica ricaricando la pagina (il viaggio riparte da dove sei con «Riprendi»). Ricaricare adesso?'))location.reload();}});setTimeout(()=>{if(t.parentNode)t.remove();},20000);}}};
WQ.start();

// ================= STRADE D'AUTORE: viaggi già pronti sulle strade più belle di Valdovia (v206) =================
// Ognuno è una strada con un nome: si parte da un capo con la luce giusta, il navigatore porta all'altro capo.
const ITIN={want:null,cur:null,
  L:[{n:'La Litoranea',road:'Strada Litoranea',from:'Lido Serena',clk:18.3,sea:'estate',i:'🌅',d:'Lungo il mare da Lido Serena verso Porto Calvino, con il sole che scende sull\'acqua'},
     {n:'Strada del Lago',road:'Strada del Lago',from:'Ravenzo',clk:8.1,sea:'primavera',i:'🏞',d:'Sulla riva del Lago di Ravenzo, nella luce chiara del mattino'},
     {n:'Passo del Gallo',road:'Passo del Gallo',up:true,clk:7.2,sea:'autunno',i:'⛰',d:'Tornanti fino a quasi mille metri, con la foschia che resta in valle'},
     {n:'Strada delle Malghe',road:'Strada delle Malghe',up:true,clk:15.8,sea:'estate',i:'🌲',d:'Verso Pievalta fra pascoli e abeti, nel pomeriggio'},
     {n:'Strada dei Colli',road:'Strada dei Colli',from:'San Rocco Terme',clk:17.4,sea:'autunno',i:'🍇',d:'Colline e vigne attorno a San Rocco Terme, luce dorata'},
     {n:'Panoramica Ovest',road:'Strada Panoramica Ovest',clk:19.6,sea:'inverno',i:'🌆',d:'La strada alta sopra la pianura, quando si accendono le luci dei paesi'}],
  // i due capi della strada: estremità non condivise fra i suoi tratti, le più lontane fra loro
  ends(it){if(!NW)return null;const S=NW.roads.filter(R=>R.n===it.road&&R.c<10&&R.N>1);if(!S.length)return null;const E=[];S.forEach(R=>{E.push({x:R.X[0],z:R.Z[0],R,i:0,h:R.Hh[0]});E.push({x:R.X[R.N-1],z:R.Z[R.N-1],R,i:R.N-1,h:R.Hh[R.N-1]});});
    let F=E.filter(e=>!E.some(o=>o!==e&&o.R!==e.R&&Math.abs(o.x-e.x)+Math.abs(o.z-e.z)<4));if(F.length<2)F=E;let a=null,b=null,bd=-1;
    for(let p=0;p<F.length;p++)for(let q=p+1;q<F.length;q++){const d=(F[p].x-F[q].x)**2+(F[p].z-F[q].z)**2;if(d>bd){bd=d;a=F[p];b=F[q];}}
    const C=it.from&&NW.cities.find(c=>c.n===it.from);if(C){if(Math.hypot(b.x-C.wx,b.z-C.wz)<Math.hypot(a.x-C.wx,a.z-C.wz))[a,b]=[b,a];}else if(it.up&&b.h<a.h)[a,b]=[b,a];return{a,b};},
  ok(it){try{return !!this.ends(it);}catch(e){return false;}},
  prep(it){const E=this.ends(it);if(!E)return;const{a}=E,R=a.R,j=a.i===0?1:R.N-2,ux0=R.X[j]-a.x,uz0=R.Z[j]-a.z,l=Math.hypot(ux0,uz0)||1,ux=ux0/l,uz=uz0/l,off=R.o?0:R.w/4;
    const x=a.x+ux*6-uz*off,z=a.z+uz*6+ux*off;this.want=it;this.E=E;document.getElementById('selMode').value='nav';
    RESUME.now={x,z,h:Math.atan2(-uz,ux),time:'cycle',clk:it.clk};},
  go(){const it=this.cur,E=this.E;if(!it||!E)return;CLOCK=it.clk;applyEnv();setTimeout(()=>{try{mapDest(E.b.x,E.b.z);}catch(e){console.warn('itinerario',e);}pl.navMsg=it.n+' · '+it.d;pl.navMsgT=6;},600);},
  // (v219) anteprima: la strada sulla mappa, con partenza (verde) e arrivo (rosso) e la lunghezza
  preview(it){const box=document.getElementById('itinList');if(!box||!NW)return;let cv=document.getElementById('itinPrev');if(!cv){const w=document.createElement('div');w.style.cssText='margin-top:10px;display:flex;gap:14px;align-items:center;flex-wrap:wrap';cv=document.createElement('canvas');cv.id='itinPrev';cv.width=560;cv.height=300;cv.style.cssText='width:min(560px,100%);border-radius:10px;box-shadow:0 2px 8px rgba(0,0,0,.25)';const t=document.createElement('div');t.id='itinPrevT';t.className='note';t.style.maxWidth='260px';w.appendChild(cv);w.appendChild(t);box.parentNode.appendChild(w);}
    const S=NW.roads.filter(R=>R.n===it.road&&R.c<10&&R.N>1),E=this.ends(it);if(!S.length||!E)return;let a=1e9,b=-1e9,c=1e9,d=-1e9,len=0;S.forEach(R=>{for(let i=0;i<R.N;i++){a=Math.min(a,R.X[i]);b=Math.max(b,R.X[i]);c=Math.min(c,R.Z[i]);d=Math.max(d,R.Z[i]);}len+=R.cum[R.N-1];});
    const W=cv.width,H=cv.height,m=Math.max(300,(b-a)*0.12,(d-c)*0.12);a-=m;b+=m;c-=m;d+=m;const sc=Math.min(W/(b-a),H/(d-c)),ox=(W-(b-a)*sc)/2,oz=(H-(d-c)*sc)/2,g=cv.getContext('2d'),tp=(x,z)=>[ox+(x-a)*sc,oz+(z-c)*sc];
    g.fillStyle='#dfe3cf';g.fillRect(0,0,W,H);try{const base=mapBase();if(base){const k=MAP.S/MAP.sz;g.drawImage(base,(a-MAP.x0)*k,(c-MAP.z0)*k,(b-a)*k,(d-c)*k,ox,oz,(b-a)*sc,(d-c)*sc);if(MAP.roadsC)g.drawImage(MAP.roadsC,(a-MAP.x0)*k,(c-MAP.z0)*k,(b-a)*k,(d-c)*k,ox,oz,(b-a)*sc,(d-c)*sc);}}catch(e){}
    g.lineCap='round';g.lineJoin='round';for(const[col,lw]of[['rgba(255,255,255,.95)',9],['#e8794a',5]]){g.strokeStyle=col;g.lineWidth=lw;S.forEach(R=>{g.beginPath();for(let i=0;i<R.N;i++){const[u,v]=tp(R.X[i],R.Z[i]);i?g.lineTo(u,v):g.moveTo(u,v);}g.stroke();});}
    for(const[p,col]of[[E.a,'#2e6b3a'],[E.b,'#a8322b']]){const[u,v]=tp(p.x,p.z);g.fillStyle='#fff';g.beginPath();g.arc(u,v,9,0,7);g.fill();g.fillStyle=col;g.beginPath();g.arc(u,v,6.5,0,7);g.fill();}
    g.font='600 13px sans-serif';g.fillStyle='#3d3328';(NW.cities||[]).forEach(C=>{const[u,v]=tp(C.wx,C.wz);if(u>10&&u<W-60&&v>14&&v<H-6&&!C.v)g.fillText(C.n,u+6,v-6);});
    const from=NW.cityAt(E.a.x,E.a.z),to=NW.cityAt(E.b.x,E.b.z);document.getElementById('itinPrevT').innerHTML='<b>'+it.n+'</b><br>'+(len/1000).toFixed(1).replace('.',',')+' km'+(from?' da '+from.n:'')+(to?' a '+to.n:'')+'<br>'+it.d+'.';},
  cards(){const box=document.getElementById('itinList');if(!box||!NW)return;box.innerHTML='';this.L.forEach(it=>{if(!this.ok(it))return;const b=document.createElement('button');b.className='mode';const hh=Math.floor(it.clk),mm=Math.round((it.clk-hh)*60);b.innerHTML='<i>'+it.i+'</i><b>'+it.n+'</b><span>'+it.d+'</span><span style="opacity:.7;font-size:12px;margin-top:4px">'+it.sea[0].toUpperCase()+it.sea.slice(1)+' · ore '+hh+':'+String(mm).padStart(2,'0')+'</span>';b.onclick=()=>{this.sel=it;CFG.itin=it.n;try{savePrefs();}catch(e){}box.querySelectorAll('.mode').forEach(x=>x.classList.toggle('sel',x===b));this.preview(it);};if(CFG.itin===it.n){this.sel=it;b.classList.add('sel');}box.appendChild(b);});if(this.sel)setTimeout(()=>this.preview(this.sel),0);
    const c=document.getElementById('itinCard');if(c)c.style.display=box.children.length?'':'none';}};
setTimeout(()=>ITIN.cards(),0);window.__itin=ITIN;

// (v216) scheda Viaggio: o una strada d'autore (con ora, stagione e tempo suoi) o «Scegli tu» (modalità, partenza, ora, meteo, stagione)
const TK={kind:CFG.tripK==='itin'?'itin':'free',
  set(k){this.kind=k;CFG.tripK=k;try{savePrefs();}catch(e){}document.querySelectorAll('#tripKind .mode').forEach(b=>b.classList.toggle('sel',b.dataset.k===k));
    const f=document.querySelector('.tkFree'),i=document.querySelector('.tkItin');if(f)f.style.display=k==='free'?'contents':'none';if(i)i.style.display=k==='itin'?'contents':'none';if(k==='free'){try{locCards();destCards();}catch(e){}}},
  need(){const c=document.getElementById('itinCard');if(c){c.scrollIntoView({behavior:'smooth',block:'center'});c.style.outline='3px solid #e8794a';setTimeout(()=>c.style.outline='',1400);}}};
// (v257) una sola scelta a tre: guida libera, in viaggio (navigatore), strada d'autore
const tkSel=()=>{const m=document.getElementById('selMode').value;document.querySelectorAll('#tripKind .mode').forEach(b=>b.classList.toggle('sel',b.dataset.k===TK.kind&&(!b.dataset.m||b.dataset.m===(m==='nav'?'nav':'free'))));};
document.querySelectorAll('#tripKind .mode').forEach(b=>b.onclick=()=>{TK.set(b.dataset.k);if(b.dataset.m){const sm=document.getElementById('selMode');sm.value=b.dataset.m;if(sm.onchange)sm.onchange();try{savePrefs();}catch(e){}syncModes();}tkSel();});setTimeout(()=>{TK.set(TK.kind);tkSel();},0);
// (v257) le opzioni del ciclo giorno-notte si vedono solo col ciclo
{const st=document.getElementById('selTime'),cr=document.getElementById('cycRow');if(st&&cr){const up=()=>{cr.style.display=st.value==='cycle'?'':'none';};const o=st.onchange;st.addEventListener('change',up);setTimeout(up,0);}}
// (v257) danni che restano e riparazione
{const c=document.getElementById('cfgDmg'),b=document.getElementById('dmgFix'),n=document.getElementById('dmgNote');const cnt=()=>{if(n)n.textContent=window.__DMG?(window.__DMG.size()+' oggetti abbattuti o spostati'):'';};
  if(c){c.checked=CFG.dmgKeep!==false;c.onchange=()=>{CFG.dmgKeep=c.checked;savePrefs();};}
  if(b)b.onclick=()=>{if(!window.__DMG)return;if(!confirm('Rimettere a posto tutto quello che hai abbattuto o spostato? Si vede dalla prossima partenza (ricaricando).'))return;window.__DMG.clear();cnt();if(confirm('Ricaricare adesso?'))location.reload();};setTimeout(cnt,1500);document.querySelector('#mTabs button[data-t=mondo]')?.addEventListener('click',cnt);}
// (v257) scelta rapida dell'immagine: regola insieme le voci, che restano ritoccabili una per una
{const P=document.getElementById('cfgPreset');if(P){const set=(id,v)=>{const e=document.getElementById(id);if(!e||e.disabled)return false;const old=e.type==='checkbox'?e.checked:e.value;if(old===v)return false;if(e.type==='checkbox')e.checked=v;else e.value=v;return true;};
  const PR={fluid:{cfgQ:'bassa',cfgAutoQ:true,selWeight:'light',cfgHd:false,cfgSh:false,cfgBloom:false,cfgVolum:false,cfgGlare:false,cfgBlur:false},
    bal:{cfgQ:'media',cfgAutoQ:true,selWeight:'full',cfgHd:true,cfgSh:!MOBILE,cfgBloom:!MOBILE,cfgVolum:true,cfgGlare:true,cfgBlur:false},
    qual:{cfgQ:'alta',cfgAutoQ:false,selWeight:'full',cfgHd:true,cfgSh:true,cfgBloom:true,cfgVolum:true,cfgGlare:true,cfgBlur:true}};
  P.value=CFG.preset||'';P.onchange=()=>{const pr=PR[P.value];CFG.preset=P.value;savePrefs();if(!pr)return;const oc=window.confirm;let reload=false;window.confirm=()=>{reload=true;return false;};
    try{for(const id in pr){if(set(id,pr[id])){const e=document.getElementById(id);if(e.onchange)e.onchange();}}}finally{window.confirm=oc;}CFG.preset=P.value;savePrefs();if(reload&&confirm('Alcune voci si applicano ricaricando la pagina. Ricaricare adesso?'))location.reload();};
  // ritoccare una voce a mano rende la scelta "Personalizzata"
  ['cfgQ','cfgAutoQ','selWeight','cfgHd','cfgSh','cfgBloom','cfgVolum','cfgGlare','cfgBlur'].forEach(id=>{const e=document.getElementById(id);if(e)e.addEventListener('input',()=>{P.value='';CFG.preset='';savePrefs();});e&&e.addEventListener('click',()=>{if(e.type==='checkbox'){P.value='';CFG.preset='';savePrefs();}});});}}

// (v221) casella delle ombre: decise all'avvio, quindi si ricarica
{const e=document.getElementById('cfgSh');if(e){e.checked=SHON;e.onchange=()=>{CFG.shadows=e.checked;savePrefs();if(confirm('Le ombre cambiano ricaricando Guido. Ricarico adesso?'))location.reload();};}
 const b=document.getElementById('cfgBloom');if(b){b.checked=(MOBILE?CFG.bloom===true:CFG.bloom!==false)&&BLOOM.ok;b.disabled=!BLOOM.ok;b.onchange=()=>{CFG.bloom=b.checked;savePrefs();};}}

// (v262) album "Valdovia Vibes": i file della radio (già con titoli e copertina) impacchettati in uno zip, creato nel browser
{const TR=[["music/sigla.mp3", "Miles Under the Sun", 1], ["music/valdovia_morning.mp3", "Valdovia Morning", 2], ["music/across_valdovia_plains.mp3", "Across Valdovia Plains", 3], ["music/radio6.mp3", "Compass on the Dash", 4], ["music/radio5.mp3", "Promessa sull'asfalto", 5], ["music/bajo_un_manto_azul.mp3", "Bajo un manto azul", 6], ["music/confidences_sur_lasphalte.mp3", "Confidences sur l'asphalte", 7], ["music/sin_rumbo_fijo.mp3", "Sin rumbo fijo", 8], ["music/west_of_the_city_line.mp3", "West of the City Line", 9], ["music/valdovia_brucia.mp3", "Valdovia brucia", 10], ["music/fino_allalba.mp3", "Fino all'alba", 11], ["music/valdovia_at_dawn.mp3", "Valdovia at Dawn", 12], ["music/jingle1.mp3", "Valdovia Drive Time", 13], ["music/jingle2.mp3", "Valdovia Calling", 14], ["music/jingle3.mp3", "Valdovia Bound", 15]];
  const crcT=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
  const crc=b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=crcT[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0;};
  function zip(files){const enc=new TextEncoder(),parts=[],cen=[];let off=0;const d=new Date(),dt=((d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1)),dd=(((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate());
    for(const[name,data]of files){const nm=enc.encode(name),c=crc(data),h=new DataView(new ArrayBuffer(30));
      h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,0,true);h.setUint16(10,dt,true);h.setUint16(12,dd,true);h.setUint32(14,c,true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,nm.length,true);h.setUint16(28,0,true);
      parts.push(h.buffer,nm,data);const z=new DataView(new ArrayBuffer(46));z.setUint32(0,0x02014b50,true);z.setUint16(4,20,true);z.setUint16(6,20,true);z.setUint16(8,0x0800,true);z.setUint16(10,0,true);z.setUint16(12,dt,true);z.setUint16(14,dd,true);
      z.setUint32(16,c,true);z.setUint32(20,data.length,true);z.setUint32(24,data.length,true);z.setUint16(28,nm.length,true);z.setUint32(42,off,true);cen.push(z.buffer,nm);off+=30+nm.length+data.length;}
    const cs=cen.reduce((a,b)=>a+(b.byteLength),0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
    return new Blob([...parts,...cen,e.buffer],{type:'application/zip'});}
  const b=document.getElementById('albumDl'),n=document.getElementById('albumNote');
  if(b)b.onclick=async()=>{if(b.disabled)return;b.disabled=true;const files=[];const safe=t=>t.replace(/'/g,' ').replace(/[^\p{L}\p{N} ._-]/gu,'').replace(/\s+/g,' ').trim();
    try{for(let i=0;i<TR.length;i++){const[f,t,k]=TR[i];n.textContent='preparo '+(i+1)+' di '+TR.length+'…';const r=await fetch(f);if(!r.ok)throw new Error(f);files.push(['Valdovia Vibes/'+String(k).padStart(2,'0')+' - '+safe(t)+'.mp3',new Uint8Array(await r.arrayBuffer())]);}
      const c=await fetch('img/album_valdovia_vibes.jpg');files.push(['Valdovia Vibes/cover.jpg',new Uint8Array(await c.arrayBuffer())]);
      const url=URL.createObjectURL(zip(files)),a=document.createElement('a');a.href=url;a.download='Valdovia Vibes - Guido Radio.zip';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);n.textContent='fatto ✓';}
    catch(e){n.textContent='non riesco a scaricarlo adesso: riprova (serve la connessione)';console.warn(e);}b.disabled=false;};}

// (v265) carrozzeria che si accartoccia (09 BDMG): opzione, attiva di base
{const c=document.getElementById('cfgBodyDmg');if(c){c.checked=CFG.bodyDmg!==false;c.onchange=()=>{CFG.bodyDmg=c.checked;savePrefs();};}}
// (v265) profili giocatore: chi guida, e i km percorsi con ogni auto (azzerabili, con conferma)
const PROF=(()=>{let S;try{S=JSON.parse(localStorage.getItem('sim_prof')||'null');}catch(e){}
  if(!S||!Array.isArray(S.list)||!S.list.length)S={cur:'p1',list:[{id:'p1',name:'Giocatore',km:{}}]};
  const cur=()=>S.list.find(p=>p.id===S.cur)||S.list[0];let dirty=false,acc=0;
  const save=()=>{try{localStorage.setItem('sim_prof',JSON.stringify(S));}catch(e){}dirty=false;};
  const fmt=v=>v<10?v.toFixed(1).replace('.',','):Math.round(v).toLocaleString('it-IT');
  function ui(){if(dirty)save();const sel=document.getElementById('profSel');if(!sel)return;sel.innerHTML='';S.list.forEach(p=>{const o=document.createElement('option');o.value=p.id;o.textContent=p.name;sel.appendChild(o);});sel.value=cur().id;
    const P=cur(),box=document.getElementById('profKm');box.innerHTML='';const tot=Object.values(P.km).reduce((a,b)=>a+b,0);
    const t=document.createElement('div');t.innerHTML='<b>'+P.name+'</b> · in tutto <b>'+fmt(tot)+' km</b>';box.appendChild(t);
    const g=document.createElement('div');g.style.cssText='display:grid;grid-template-columns:max-content max-content max-content;gap:4px 18px;margin-top:6px;align-items:center';
    Object.keys(CAR_LABEL).forEach(k=>{const v=P.km[k]||0,a=document.createElement('span');a.textContent=CAR_LABEL[k];const b=document.createElement('b');b.textContent=fmt(v)+' km';const z=document.createElement('button');z.className='sm';z.style.cssText='width:auto;justify-self:start;padding:2px 12px';z.textContent='Azzera';z.disabled=!v;
      z.onclick=()=>{if(confirm('Azzerare i km di '+CAR_LABEL[k]+' per '+P.name+'?')){P.km[k]=0;save();ui();}};g.append(a,b,z);});box.appendChild(g);
    document.getElementById('profDel').disabled=S.list.length<2;}
  function bind(){const sel=document.getElementById('profSel');if(!sel)return;sel.onchange=()=>{S.cur=sel.value;save();ui();};
    document.getElementById('profNew').onclick=()=>{const n=(prompt('Nome del nuovo profilo:','')||'').trim().slice(0,24);if(!n)return;const id='p'+Date.now().toString(36);S.list.push({id,name:n,km:{}});S.cur=id;save();ui();};
    document.getElementById('profRen').onclick=()=>{const P=cur(),n=(prompt('Nuovo nome per «'+P.name+'»:',P.name)||'').trim().slice(0,24);if(!n)return;P.name=n;save();ui();};
    document.getElementById('profDel').onclick=()=>{if(S.list.length<2)return;const P=cur();if(!confirm('Eliminare il profilo «'+P.name+'» e tutti i suoi km?'))return;S.list=S.list.filter(p=>p!==P);S.cur=S.list[0].id;save();ui();};
    document.getElementById('profZero').onclick=()=>{const P=cur();if(!confirm('Azzerare i km di tutte le auto per «'+P.name+'»?'))return;P.km={};save();ui();};
    document.querySelector('#mTabs button[data-t=altro]')?.addEventListener('click',ui);addEventListener('pagehide',()=>{if(dirty)save();});ui();}
  setTimeout(bind,0);
  return{add(dkm){if(!(dkm>0)||dkm>0.2)return;const P=cur(),k=selKey;P.km[k]=(P.km[k]||0)+dkm;dirty=true;acc+=dkm;if(acc>0.05){acc=0;save();}},
    name:()=>cur().name,km:k=>cur().km[k||selKey]||0,ui};})();
window.__profili=PROF;

// (v266) gamepad: mantieni la velocità lasciando il gas (attivo di base)
{const c=document.getElementById('cfgPhold');if(c){c.checked=CFG.phold!==false;c.onchange=()=>{CFG.phold=c.checked;savePrefs();};}}
