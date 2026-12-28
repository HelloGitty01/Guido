// Guido · 01 base — parte del codice del gioco (i file in js/ condividono lo stesso spazio globale e vengono eseguiti in ordine)
// ciuffo d'erba alta condiviso (giardini, parchi, sottobosco): sette fili sottili aperti a ventaglio, punta più chiara
const TUFTG=(()=>{const P=[],N=[],C=[];for(let k=0;k<7;k++){const a=k/7*6.283,t=0.18+((k*37)%10)/40;let b=new THREE.ConeGeometry(0.06,1,3,1,true).translate(0,0.5,0);b.rotateZ(Math.cos(a)*t);b.rotateX(Math.sin(a)*t);b.translate(Math.cos(a)*0.12,0,Math.sin(a)*0.12);b=b.toNonIndexed();
    const p=b.attributes.position,n=b.attributes.normal;for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));const c=0.75+0.35*p.getY(i);C.push(c,c,c);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));return g;})();
const TUFTM=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});window.__TUFTG=TUFTG;
// bordura d'erba alta lungo un segmento (al posto delle siepi): due file sfalsate di ciuffi, altezze e verdi leggermente diversi
function grassBorder(list,ax,az,bx,bz,seed){const L=Math.hypot(bx-ax,bz-az),n=Math.max(2,Math.round(L/0.42)),nx=-(bz-az)/(L||1),nz=(bx-ax)/(L||1),G=[0x7c9a52,0x86a457,0x91a75c,0x6f8f4a,0x9aa865];
  for(let i=0;i<=n;i++)for(const r of[-1,1]){const t=(i+(r>0?0.5:0))/n;if(t>1)continue;const h=Math.abs(Math.sin((i*12.9898+r*78.233+seed)*43758.5453))%1,x=ax+(bx-ax)*t+nx*r*0.16,z=az+(bz-az)*t+nz*r*0.16;list.push([x,z,0.55+h*0.45,0.9+h*0.5,h*6.28,G[(i*7+(r>0?3:0)+(seed|0))%G.length]]);}}
// ---- mondo generato da un seme: stesso numero = stesso mondo ----
const WORLD_IT=false;let WORLD_NW=!!window.NWDATA;
let NW=null,NWT=null;
let SEED=null;try{const h=/^#w(\d+)$/.exec(location.hash);if(h)SEED=+h[1];else{const v=localStorage.getItem('sim_seed');if(v)SEED=+v;}}catch(e){}
if(!SEED){SEED=1+Math.floor(Math.random()*99999);try{localStorage.setItem('sim_seed',SEED);}catch(e){}}
const CFG={rap:1,prec:1,rit:1};try{Object.assign(CFG,JSON.parse(localStorage.getItem('sim_cfg')||'{}'));}catch(e){}
/* sempre: voce del navigatore di sistema, motore audio semplice */
CFG.voce='sys';CFG.wg=false;
if(!CFG.tc2){CFG.tc2=1;CFG.touchCtl='arco';}
/* v48: nuove impostazioni predefinite (una volta sola): tutti i dettagli, qualità media, automatica */
if(CFG.dv!==48){CFG.dv=48;CFG.q='media';CFG.autoQ=true;CFG.hd=true;CFG.blur=true;CFG.shake=true;CFG.mir=true;try{localStorage.setItem('sim_cfg',JSON.stringify(CFG));}catch(e){}}
if(!CFG.weakV1){CFG.weakV1=1;if(window.WEAKDEV){CFG.q='bassa';CFG.hd=false;CFG.autoQ=true;}try{localStorage.setItem('sim_cfg',JSON.stringify(CFG));}catch(e){}}
// stile dipinto (v182): cieli saturi con cumuli morbidi, ombre blu e luce calda sul paesaggio, terreno a pennellate, facciate dipinte.
// Auto e alberi restano come sono. Si spegne dal menu Grafica (CFG.paint=false)
// (v213) lo stile dipinto è l'unico: la scelta nel menu è stata tolta
const PAINT=true,PAINTU={value:PAINT?1:0};
const PAINT_GLSL=`{vec3 c_=gl_FragColor.rgb;float l_=dot(c_,vec3(0.299,0.587,0.114));
  vec3 t_=mix(c_*vec3(0.85,0.89,1.13),c_*vec3(1.06,1.02,0.94),smoothstep(0.05,0.42,l_));
  t_=mix(vec3(dot(t_,vec3(0.299,0.587,0.114))),t_,1.18);gl_FragColor.rgb=mix(c_,t_,uPaint);}`;
// pennellate su una texture disegnata (facciate): tanti tratti corti e quasi trasparenti, più chiari e più scuri, leggermente inclinati
function paintStrokes(cv){if(!PAINT||!cv||!cv.getContext||cv.__pt)return;cv.__pt=1;const g=cv.getContext('2d'),W=cv.width,H=cv.height,n=Math.round(W*H/90);g.save();g.lineCap='round';
  for(let i=0;i<n;i++){const x=Math.random()*W,y=Math.random()*H,l=W*(0.015+Math.random()*0.03),a=-0.35+Math.random()*0.2,lt=Math.random()<0.55;g.strokeStyle=lt?`rgba(255,250,240,${0.05+Math.random()*0.07})`:`rgba(90,70,60,${0.04+Math.random()*0.05})`;
    g.lineWidth=W*(0.004+Math.random()*0.006);g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke();}g.restore();}
// aggiunge il "colore da film d'animazione" a un materiale del paesaggio (mai ai veicoli): ombre fredde, luci calde, colori più pieni
function paintHook(m){if(!m||m.userData.painted)return m;m.userData.painted=1;const ob=m.onBeforeCompile,ck=m.customProgramCacheKey;
  m.onBeforeCompile=function(sh,r){ob.call(this,sh,r);sh.uniforms.uPaint=PAINTU;if(sh.fragmentShader.indexOf('uniform float uPaint;')<0)sh.fragmentShader='uniform float uPaint;\n'+sh.fragmentShader;
    sh.fragmentShader=sh.fragmentShader.replace('#include <fog_fragment>',PAINT_GLSL+'\n#include <fog_fragment>');};
  m.customProgramCacheKey=function(){return ck.call(this)+'|pt';};m.needsUpdate=true;return m;}
const PREF=(()=>{try{return JSON.parse(localStorage.getItem('sim_pref')||'{}');}catch(e){return{};}})();
const RNG=(a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;})(SEED);
const _rnd=Math.random;Math.random=RNG;
const rr=(a,b)=>a+Math.random()*(b-a);
// ================= RENDERER / SCENA =================
// qualità grafica scelta nel menu (bassa/media/alta): risoluzione, ombre, distanza di visibilità, dettagli
// (v197) «Modalità leggera» per computer lenti: meno zone attorno (nebbia un po' più vicina), metà auto parcheggiate, meno traffico e passanti.
// Risoluzione e materiali restano quelli della qualità scelta: sui computer lenti il limite è il processore, non i pixel.
// (v199) «Ultraleggera»: in più niente traffico, passanti, auto parcheggiate o abbandonate, polizia, incidenti e missioni con altre auto,
// niente arredo minuto (panchine, cestini, tavolini, panni stesi, pali). Alberi ed erba restano dettagliati.
const ULTRA=CFG.ultra===true,LIGHT=CFG.light===true||ULTRA,LIGK=ULTRA?0:LIGHT?0.5:1;
const QG=(()=>{const mob=navigator.maxTouchPoints>0&&Math.min(screen.width,screen.height)<900,q=CFG.q||'media';return{q,lo:q==='bassa',mid:q==='media',hi:q==='alta',pr:q==='bassa'?Math.min(devicePixelRatio,1)*0.8:q==='media'?Math.min(devicePixelRatio,mob?1.1:2):Math.min(devicePixelRatio,mob?1.25:2),fog:Math.min(LIGHT?0.66:1,q==='bassa'?0.6:q==='media'?0.82:1),mir:q==='bassa'?4:q==='media'?2:1};})();
// scheda video: le integrate (Intel, ecc.) soffrono la profondità logaritmica e l'alta risoluzione, quindi lì si alleggerisce
const GPUI=(()=>{try{const c=document.createElement('canvas').getContext('webgl'),x=c&&c.getExtension('WEBGL_debug_renderer_info'),n=x?c.getParameter(x.UNMASKED_RENDERER_WEBGL):'';const r={name:n,igpu:/intel|iris|uhd|mali|adreno|powervr/i.test(n)&&!/nvidia|geforce|radeon rx/i.test(n)};const l=c&&c.getExtension('WEBGL_lose_context');if(l)l.loseContext();return r;}catch(e){return{name:'',igpu:false};}})();
if(GPUI.igpu&&!QG.lo)QG.pr=Math.min(QG.pr,QG.hi?1.1:1);
const LOGZ=QG.hi&&!GPUI.igpu;
const renderer = new THREE.WebGLRenderer({antialias:true,logarithmicDepthBuffer:LOGZ});
// (v197) gruppi senza elementi (count 0: specie d'albero assenti nella zona, scorte vuote…) partivano comunque come comandi di disegno;
// nello specchietto non si disegnano i gruppi marcati mirOff (prato, passanti lontani, auto parcheggiate oltre ~90 m): in 640×192 non si vedono
{const _rbd=renderer.renderBufferDirect.bind(renderer);renderer.renderBufferDirect=function(cam,sc,g,m,ob,gr){if(ob.isInstancedMesh){if(ob.count===0)return;if(ob.userData.mirOff&&typeof rearCam!=='undefined'&&cam===rearCam)return;}return _rbd(cam,sc,g,m,ob,gr);};}
renderer.setPixelRatio(QG.pr);
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = !QG.lo;
renderer.shadowMap.type = GPUI.igpu?THREE.PCFShadowMap:THREE.PCFSoftShadowMap;
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=0.88;renderer.localClippingEnabled=true;
document.body.appendChild(renderer.domElement);
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();const d=document.createElement('div');d.style.cssText='position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.8);font-size:18px;z-index:9;text-align:center;padding:20px';d.textContent='La grafica si è interrotta (memoria del dispositivo esaurita). Ricarica la pagina.';document.body.appendChild(d);});
const scene = new THREE.Scene();
const HORIZON=0xd3e0e8;
scene.background = new THREE.Color(HORIZON);
scene.fog = new THREE.Fog(HORIZON, 260, 1500);
/* foschia atmosferica: cresce in fretta nei primi chilometri e poi si stabilizza (prospettiva aerea),
   più un ritocco colore leggero applicato prima della nebbia, così l'orizzonte resta identico al cielo */
// colori "naturali": dopo la conversione della luce, meno saturazione, verdi verso l'oliva, bianchi meno sparati (nessun costo: è nello stesso calcolo)
{const nat=CFG.col!=='viv';THREE.ShaderChunk.tonemapping_pars_fragment+=`
vec3 guidoGrade(vec3 c){
${nat?`float l=dot(c,vec3(0.2126,0.7152,0.0722));
  float gx=max(0.0,c.g-max(c.r,c.b));c.g-=gx*0.35;c.r+=gx*0.12;
  c=mix(vec3(l),c,0.76);
  float sh=1.0-smoothstep(0.0,0.45,l),hi=smoothstep(0.35,0.95,l);
  c*=mix(vec3(1.0),vec3(0.93,1.0,1.04),sh*0.9);c*=mix(vec3(1.0),vec3(1.045,1.0,0.93),hi*0.85);   /* come nei film: ombre verso l'azzurro, luci verso l'oro */
  c=c*0.94+0.018;c=c/(1.0+max(0.0,l-0.72)*0.3);`:''}
  return c;}`;
document.body.classList.toggle('natcol',nat);THREE.ShaderChunk.tonemapping_fragment=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = guidoGrade(toneMapping( gl_FragColor.rgb ));
#endif`;}
// ---- atmosfera (v170): la foschia prende il colore del cielo che ha dietro ----
// verso il sole è più calda e luminosa (al tramonto un grande alone dorato sull'orizzonte), dalla parte opposta al tramonto si tinge di rosa-lilla
// come la "cintura di Venere"; è più fitta nelle valli e più leggera sulle cime che stanno sopra la telecamera. Le ombre delle nuvole scorrono sul paesaggio.
// I dati arrivano a tutti i materiali da quattro oggetti condivisi (ATM), aggiornati una volta per fotogramma: nessun passaggio di disegno in più
THREE.ShaderChunk.fog_pars_vertex=`#ifdef USE_FOG
varying float fogDepth;varying vec3 vFogV;
#endif`;
THREE.ShaderChunk.fog_vertex=`#ifdef USE_FOG
fogDepth=-mvPosition.z;vFogV=mvPosition.xyz;
#endif`;
THREE.ShaderChunk.fog_pars_fragment=`#ifdef USE_FOG
uniform vec3 fogColor;varying float fogDepth;varying vec3 vFogV;uniform vec4 gSunV;uniform vec3 gSunC;uniform vec4 gUpV;uniform vec4 gCld;
#ifdef FOG_EXP2
uniform float fogDensity;
#else
uniform float fogNear;uniform float fogFar;
#endif
float gHs(vec2 p){vec3 q=fract(vec3(p.xyx)*0.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}   /* (v252) hash senza seno: col seno, sui telefoni, il cielo diventava a quadretti */
float gVn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(gHs(i),gHs(i+vec2(1,0)),f.x),mix(gHs(i+vec2(0,1)),gHs(i+vec2(1,1)),f.x),f.y);}
float gCloud(){if(gCld.z<=0.0)return 1.0;vec3 wp=cameraPosition+(vec4(vFogV,0.0)*viewMatrix).xyz;vec2 p=wp.xz/900.0+vec2(gCld.y,gCld.y*0.45);
  float n=gVn(p)*0.62+gVn(p*2.37+vec2(5.1,1.7))*0.38;return 1.0-gCld.z*smoothstep(gCld.x,gCld.x+0.16,n);}
#endif`;
THREE.ShaderChunk.lights_fragment_begin=THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight );','getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight );\n#ifdef USE_FOG\ndirectLight.color*=gCl;\n#endif');
THREE.ShaderChunk.lights_fragment_begin='#ifdef USE_FOG\nfloat gCl=gCloud();\n#endif\n'+THREE.ShaderChunk.lights_fragment_begin;
THREE.ShaderChunk.fog_fragment=`#ifdef USE_FOG
{vec3 gq=gl_FragColor.rgb;float lq=dot(gq,vec3(0.299,0.587,0.114));gq=mix(vec3(lq),gq,0.84);gq=gq*vec3(1.025,1.0,0.965)+vec3(0.004,0.008,0.02)*(1.0-clamp(lq*2.0,0.0,1.0));gl_FragColor.rgb=gq;}
#ifdef FOG_EXP2
float fogFactor=1.0-exp(-fogDensity*fogDensity*fogDepth*fogDepth);
#else
float fT=clamp((fogDepth-fogNear)/(fogFar-fogNear),0.0,1.0);float fogFactor=(1.0-exp(-2.6*fT))/0.92573;
#endif
float hRel=dot(vFogV,gUpV.xyz);fogFactor*=hRel>0.0?mix(1.0,0.6,smoothstep(0.0,550.0,hRel)):mix(1.0,1.2,smoothstep(0.0,200.0,-hRel));
vec3 fc=fogColor*vec3(0.9,0.91,0.86);
if(gSunV.w>0.0){vec3 vd=normalize(vFogV);float mu=dot(vd,gSunV.xyz),mp=max(mu,0.0),el=dot(gSunV.xyz,gUpV.xyz),low=1.0-smoothstep(0.0,0.45,max(el,0.0)),
  set=gCld.w,day=gSunV.w,fl=dot(fogColor,vec3(0.333));low=max(low,set*0.8);
  fc=mix(fc,fogColor,0.5*day);   /* di giorno la foschia lontana è più chiara e lattiginosa, come l'aria vera */
  fc=mix(fc,vec3(0.97,0.72,0.66)*(fl*1.1+0.08),set*0.5);   /* ora dorata: la foschia diventa pesca-rosata, come il cielo basso */
  fc+=gSunC*(pow(mp,6.0)*0.22+pow(mp,2.0)*0.07+pow(mp,1.5)*set*0.16)*(0.5+low)*day;
  fc=mix(fc,gSunC*1.02,pow(mp,3.0)*0.45*low*day);
  fc=mix(fc,vec3(0.80,0.66,0.80)*(fl*1.1+0.1),max(-mu,0.0)*set*day*0.5);}
if(gCld.w>0.0){vec3 c0=gl_FragColor.rgb;float l0=dot(c0,vec3(0.299,0.587,0.114));   /* ora dorata su tutta la scena: ombre verso il lilla, luci verso la pesca */
  gl_FragColor.rgb=mix(c0,c0*mix(vec3(0.94,0.9,1.1),vec3(1.1,0.97,0.88),smoothstep(0.08,0.6,l0)),gCld.w*0.85);}
gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,clamp(fogFactor,0.0,1.0));
#endif`;   // la foschia sulla terra è un filo più scura e verde del cielo all'orizzonte: la pianura lontana resta terra e le montagne ci poggiano sopra invece di galleggiare su una striscia celeste
const camera = new THREE.PerspectiveCamera(62, innerWidth/innerHeight, LOGZ?0.08:0.4, 6000);
// volta celeste a gradiente
const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false,
  uniforms:{top:{value:new THREE.Color(0x3f73c4)},mid:{value:new THREE.Color(0x8db6e3)},bot:{value:new THREE.Color(HORIZON)},uT:{value:0},uCov:{value:0.56},uDay:{value:1},uSun:{value:new THREE.Vector3(-0.5,0.7,0.4).normalize()},uSunC:{value:new THREE.Color(0xfff2dc)},uSet:{value:0},uPaint:PAINTU},
  vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:`uniform vec3 top,mid,bot,uSun,uSunC;uniform float uT,uCov,uDay,uSet,uPaint;varying vec3 vP;
    float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*0.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
    float fb(vec2 p){float s=0.0,a=0.5;for(int k=0;k<5;k++){s+=a*ns(p);p=p*2.03+vec2(1.7,9.2);a*=0.5;}return s;}
    void main(){float h=max(vP.y,0.0);vec3 c=mix(bot,mid,smoothstep(0.0,0.12,h));c=mix(c,top,smoothstep(0.12,0.65,h));c*=mix(1.0,0.86,smoothstep(0.5,1.0,h)*uDay);c=mix(c,mix(bot,vec3(1.0),0.3),(1.0-smoothstep(0.0,0.05,h))*0.35*uDay);   /* zenit più profondo, velo chiaro proprio sull'orizzonte */
      float sd=max(dot(normalize(vP),normalize(uSun)),0.0),low=max(1.0-smoothstep(0.0,0.45,max(uSun.y,0.0)),uSet*0.8);
      float set=uSet,anti=max(-dot(normalize(vP),normalize(uSun)),0.0);
      c=mix(c,vec3(0.84,0.64,0.72)*(dot(bot,vec3(0.333))*1.15+0.08),anti*set*uDay*0.42*(1.0-smoothstep(0.02,0.28,h)));   /* cintura di Venere: al tramonto, dalla parte opposta al sole, una fascia rosa-lilla sopra l'orizzonte */
      c+=uSunC*(pow(sd,6.0)*0.22+pow(sd,2.0)*0.07+pow(sd,1.5)*set*0.16*(1.0-smoothstep(0.0,0.4,h)))*(0.5+low)*uDay;   /* alone del sole: al tramonto si allarga su un lungo tratto d'orizzonte */c=mix(c,uSunC*1.05,pow(sd,3.0)*(1.0-smoothstep(0.0,0.22,h))*0.55*low*uDay);float cl=0.0;
      if(vP.y>0.0){vec2 p=vP.xz/(vP.y+0.18)*1.4+vec2(uT*0.006,uT*0.0025);float n=fb(p),sh=fb(p*1.7+vec2(0.4,0.1));
        cl=smoothstep(uCov,uCov+mix(0.22,0.1,uPaint),n)*smoothstep(0.0,0.14,vP.y);float lt=clamp(0.55+(n-fb(p+normalize(uSun.xz+vec2(1e-4))*0.22))*3.0,0.0,1.0);vec3 cc=mix(vec3(0.58,0.62,0.69),vec3(1.0,0.99,0.97),clamp(sh*0.8+lt*0.8-0.35,0.0,1.0));
        if(uPaint>0.5){float k=smoothstep(0.28,0.66,sh*0.6+lt*0.7-0.1);vec3 belly=mix(vec3(0.76,0.79,0.84),top*0.55+vec3(0.45,0.46,0.47),0.3);cc=mix(belly,vec3(1.0,0.985,0.96),k);}   /* (v215) cumuli dipinti: ventre grigio-azzurro morbido che sfuma nella luce, niente più chiazze lilla */cc=mix(cc,cc*uSunC*1.08,pow(sd,4.0)*0.5);   /* nuvole illuminate dal lato del sole, ventre più grigio */
        cc=mix(top*1.35+vec3(0.03),cc,uDay);c=mix(c,cc,cl*0.92);
        float ci=smoothstep(0.62,0.9,fb(vec2(p.x*0.35,p.y*2.2)+3.0))*smoothstep(0.1,0.5,vP.y)*0.35*uDay;c=mix(c,vec3(1.0),ci*(1.0-cl));
        c+=uSunC*pow(sd,24.0)*cl*0.35*uDay;}
      c+=uSunC*(smoothstep(0.9993,0.9997,sd)*6.0+pow(sd,350.0)*1.2)*(1.0-cl)*uDay;
      /* (v210) di notte: stelle che tremolano e la luna, dalla parte opposta al sole */
      {float nk=(1.0-smoothstep(0.08,0.45,uDay))*(1.0-cl)*smoothstep(0.02,0.25,h);if(nk>0.001){vec3 d=normalize(vP),q=floor(d*340.0),f=fract(d*340.0)-0.5;float r=hs(q.xy+q.z*7.13),r2=hs(q.zy+3.7);
        float st=step(0.993,r)*(1.0-smoothstep(0.08,0.38,length(f)))*(0.55+0.45*sin(uT*(1.5+r2*3.0)+r2*40.0));c+=vec3(0.9,0.93,1.0)*st*nk*(0.9+r2*1.4);
        vec3 mo=normalize(vec3(-uSun.x,abs(uSun.y)*0.5+0.32,-uSun.z));float md=max(dot(d,mo),0.0);c+=vec3(0.95,0.94,0.86)*smoothstep(0.99955,0.9997,md)*nk*1.6+vec3(0.35,0.4,0.55)*pow(md,90.0)*nk*0.35;}}
      if(uPaint>0.5){float g=dot(c,vec3(0.299,0.587,0.114));c=mix(vec3(g),c,1.0+0.32*uDay*(1.0-cl));}   /* cielo più saturo, azzurro da acquerello */
      gl_FragColor=vec4(c,1.0);}`});
const sky=new THREE.Mesh(new THREE.SphereGeometry(4000,32,16),skyMat);sky.renderOrder=-1;scene.add(sky);
// dati dell'atmosfera condivisi da tutti i materiali con la nebbia (vedi fog_pars_fragment): oggetti semplici, che Three copia per riferimento
// in ogni materiale, così un solo aggiornamento per fotogramma vale per tutti. Direzioni "viste dalla telecamera"; per gli specchietti si ricalcola
const ATM={sun:{x:0,y:0,z:0,w:0},sunC:{x:1,y:1,z:1},up:{x:0,y:1,z:0,w:0},cld:{x:0.6,y:0,z:0,w:0},_v:new THREE.Vector3(),_m:new THREE.Matrix4(),
  frame(cam){const U=skyMat.uniforms,v=this._v,m=this._m;cam.updateMatrixWorld();m.copy(cam.matrixWorld).invert();
    v.copy(U.uSun.value).normalize().transformDirection(m);this.sun.x=v.x;this.sun.y=v.y;this.sun.z=v.z;this.sun.w=U.uDay.value;
    v.set(0,1,0).transformDirection(m);this.up.x=v.x;this.up.y=v.y;this.up.z=v.z;this.up.w=cam.matrixWorld.elements[13];
    const c=U.uSunC.value;this.sunC.x=c.r;this.sunC.y=c.g;this.sunC.z=c.b;
    const gold=Math.max(0,Math.min(1,(0.85-c.b/Math.max(c.r,0.01))/0.4))*Math.min(1,U.uDay.value*1.5);this.cld.w=gold;U.uSet.value=gold;   // ora dorata: dal colore del sole, perché in Guido il tramonto è un colore e il sole resta alto
    // ombre delle nuvole: stessa copertura del cielo, scorrono col vento; solo di giorno e col sole alto abbastanza da fare ombra
    const el=U.uSun.value.y/(U.uSun.value.length()||1);this.cld.x=U.uCov.value-0.04;this.cld.y=U.uT.value*0.009;this.cld.z=(CFG.cloudSh??1)?0.42*U.uDay.value*Math.min(1,Math.max(0,(el-0.08)/0.2)):0;}};
{const add=u=>{if(u&&u.fogColor){u.gSunV={value:ATM.sun};u.gSunC={value:ATM.sunC};u.gUpV={value:ATM.up};u.gCld={value:ATM.cld};}};
 for(const k in THREE.ShaderLib)add(THREE.ShaderLib[k].uniforms);add(THREE.UniformsLib.fog);}
// mappa d'ambiente per i riflessi (vernici, vetri, cromature): cubemap disegnata su canvas
{const face=(kind)=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
   if(kind==='up'){const gr=g.createRadialGradient(64,64,0,64,64,90);gr.addColorStop(0,'#4f80c8');gr.addColorStop(1,'#8db6e3');g.fillStyle=gr;g.fillRect(0,0,128,128);}
   else if(kind==='down'){g.fillStyle='#5d6152';g.fillRect(0,0,128,128);}
   else{const gr=g.createLinearGradient(0,0,0,128);gr.addColorStop(0,'#6e9bd6');gr.addColorStop(0.45,'#c9dbe8');gr.addColorStop(0.5,'#8e9483');gr.addColorStop(1,'#565a4c');g.fillStyle=gr;g.fillRect(0,0,128,128);
     g.fillStyle='rgba(255,255,255,0.8)';for(let i=0;i<5;i++){g.beginPath();g.ellipse(Math.random()*128,15+Math.random()*35,14+Math.random()*16,5+Math.random()*4,0,0,7);g.fill();}
     if(kind==='sun'){const sg=g.createRadialGradient(80,30,0,80,30,26);sg.addColorStop(0,'rgba(255,250,235,1)');sg.addColorStop(1,'rgba(255,250,235,0)');g.fillStyle=sg;g.fillRect(40,0,80,70);}}
   return c;};
 const cube=new THREE.CubeTexture([face('side'),face('sun'),face('up'),face('down'),face('side'),face('side')]);cube.encoding=THREE.sRGBEncoding;cube.needsUpdate=true;scene.environment=cube;}
// nuvole: sprite morbidi disegnati su canvas
function cloudTex(seed){const W=512,H=256,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
  // cumulo: un corpo di grandi sbuffi, bordi sfrangiati da sbuffi piccoli, base piatta; poi luce dall'alto e ventre grigio-azzurro
  const base=H*0.72,cx=W/2,span=W*(0.3+Math.random()*0.12),puff=(x,y,r,a)=>{const gr=g.createRadialGradient(x,y,0,x,y,r);if(PAINT){gr.addColorStop(0,`rgba(255,255,253,${a})`);gr.addColorStop(0.82,`rgba(255,253,250,${a})`);gr.addColorStop(1,'rgba(250,248,252,0)');}else{gr.addColorStop(0,`rgba(255,255,255,${a})`);gr.addColorStop(0.55,`rgba(252,253,255,${a*0.7})`);gr.addColorStop(1,'rgba(245,248,252,0)');}g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill();};
  const tops=3+(Math.random()*3|0);for(let k=0;k<tops;k++){const x=cx+(k/(tops-1||1)-0.5)*span*1.4+(Math.random()-0.5)*40,r=46+Math.random()*44;puff(x,base-r*0.75-Math.random()*30,r,0.95);}
  for(let i=0;i<34;i++){const t=Math.random()*2-1,x=cx+t*span,r=22+Math.random()*34*(1-Math.abs(t)*0.6);puff(x,base-r*0.5-Math.random()*28*(1-Math.abs(t)),r,0.85);}
  for(let i=0;i<70;i++){const t=Math.random()*2-1,x=cx+t*span*1.12,r=7+Math.random()*14;puff(x,base-Math.random()*90*(1-Math.abs(t)*0.7),r,0.5);}   // bordi sfrangiati
  g.globalCompositeOperation='destination-out';const cut=g.createLinearGradient(0,base-6,0,base+18);cut.addColorStop(0,'rgba(0,0,0,0)');cut.addColorStop(1,'rgba(0,0,0,1)');g.fillStyle=cut;g.fillRect(0,base-6,W,H);   // base piatta
  g.globalCompositeOperation='source-atop';const lg=g.createLinearGradient(0,base-150,0,base);if(PAINT){lg.addColorStop(0,'rgba(255,253,248,0)');lg.addColorStop(0.4,'rgba(255,253,248,0)');lg.addColorStop(0.7,'rgba(206,212,222,0.4)');lg.addColorStop(1,'rgba(176,186,202,0.62)');   /* (v215) ventre grigio-azzurro, non più lilla */}else{lg.addColorStop(0,'rgba(255,253,248,0)');lg.addColorStop(0.55,'rgba(205,212,224,0.25)');lg.addColorStop(1,'rgba(150,160,178,0.6)');}g.fillStyle=lg;g.fillRect(0,0,W,H);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t;}
const cloudTexs=[cloudTex(),cloudTex(),cloudTex(),cloudTex(),cloudTex(),cloudTex()];
const clouds=[];
// (v248) le nuvolette disegnate non ci sono più (nascoste dalla v245): si consumano solo i numeri casuali che usavano, perché il resto del mondo resti identico
for(let i=0;i<70*6;i++)Math.random();
// Alpi a nord, colline a sud: catene con creste frattali, roccia e neve (fuori dalla nebbia)
function ridgeMesh(x0,x1,z0,z1,nx,nz,hf,colf){const g=new THREE.PlaneGeometry(x1-x0,z1-z0,nx,nz);g.rotateX(-Math.PI/2);g.translate((x0+x1)/2,0,(z0+z1)/2);
  const p=g.attributes.position,c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=hf(x,z);p.setY(i,h);}
  g.computeVertexNormals();const n=g.attributes.normal;for(let i=0;i<p.count;i++){const cc=colf(p.getY(i),n.getY(i),p.getX(i),p.getZ(i));c.set(cc,i*3);}
  g.setAttribute('color',new THREE.BufferAttribute(c,3));const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true,fog:false}));scene.add(m);return m;}
const fbm=(x,z,oct)=>{let a=0,f=1,am=1;for(let i=0;i<oct;i++){a+=am*(1-Math.abs(Math.sin(x*f*0.0021+i*1.7)*Math.cos(z*f*0.0027+i*2.3)));f*=2.03;am*=0.5;}return a;};
if(!WORLD_IT)ridgeMesh(-4500,6000,-5600,-3300,210,46,(x,z)=>{const t=Math.min(1,(-3300-z)/700);return Math.max(-30,t*(fbm(x,z,5)*520-180)*(0.75+0.25*Math.sin(x*0.0007)));},
  (h,ny,x,z)=>{const rock=[0.36,0.37,0.4],snow=[0.9,0.92,0.96],forest=[0.2,0.3,0.2];const sn=Math.max(0,Math.min(1,(h-600+50*Math.sin(x*0.01))/90))*Math.min(1,ny*1.4);
    const fo=Math.max(0,Math.min(1,(330-h)/140));let c=rock.map((v,i)=>v*(1-fo)+forest[i]*fo);c=c.map((v,i)=>v*(1-sn)+snow[i]*sn);return c.map(v=>v*(0.55+0.3*ny));});
if(!WORLD_IT)ridgeMesh(-4000,5500,2500,4200,160,30,(x,z)=>{const t=Math.min(1,(z-2500)/500);return t*(fbm(x+900,z,4)*160-40);},
  (h,ny)=>{const g=[0.35,0.47,0.3],d=[0.42,0.48,0.34];const k=Math.min(1,h/150);return g.map((v,i)=>(v*(1-k)+d[i]*k)*(0.7+0.3*ny));});
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});

const hemiL=new THREE.HemisphereLight(0xc9ddff, 0x6a5c45, 0.45);scene.add(hemiL);   // (v239) cielo più azzurro, rimbalzo dal suolo più caldo: le ombre prendono colore
const sun = new THREE.DirectionalLight(0xfff0d8, 1.75);
const MOBILE=navigator.maxTouchPoints>0&&Math.min(screen.width,screen.height)<900;
// prestazioni: gli oggetti nascosti (auto del traffico in attesa, abitacoli, pedoni fuori vista) non ricalcolano le matrici a ogni fotogramma
{const _umw=THREE.Object3D.prototype.updateMatrixWorld;THREE.Object3D.prototype.updateMatrixWorld=function(force){if(!this.visible&&!this.isCamera&&!this.isLight&&this.parent){this._stale=true;return;}if(this._stale){this._stale=false;force=true;}_umw.call(this,force);};}
// (v248) GRUPPI DI COPIE (InstancedMesh): un'unica regola per tutto il gioco.
// - Si tagliano come gli oggetti normali, ma con la sfera che contiene tutte le copie (calcolata dalle matrici, rifatta solo quando cambiano):
//   prima molti gruppi avevano il taglio spento e si disegnavano anche dietro la camera e in ogni passaggio delle ombre.
// - Le cose piccole (raggio < 0,9 m: vasi, cornici, condizionatori, lampade dei semafori…) spariscono oltre IST.far metri dalla camera
//   e non fanno ombra (raggio < 0,6 m); chi vuole altro lo dice in userData.far / userData.shadow.
// - Restano senza taglio solo i materiali con shader propri (coni di luce, scie) e chi ha userData.noCull.
const IST={far:170,on:true};
{const _bs=new THREE.Sphere(),_mx=new THREE.Vector3(),_mn=new THREE.Vector3(),_c=new THREE.Vector3();
  function instSphere(o){const im=o.instanceMatrix,n=o.count;if(o._isV===im.version&&o._isN===n&&o._isG===o.geometry)return o._isS;const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();const gs=g.boundingSphere,a=im.array;
    _mn.set(1e12,1e12,1e12);_mx.set(-1e12,-1e12,-1e12);let sc=0,any=false;
    for(let k=0;k<n;k++){const j=k*16;if(a[j+15]===0)continue;const s2=Math.max(a[j]*a[j]+a[j+1]*a[j+1]+a[j+2]*a[j+2],a[j+4]*a[j+4]+a[j+5]*a[j+5]+a[j+6]*a[j+6],a[j+8]*a[j+8]+a[j+9]*a[j+9]+a[j+10]*a[j+10]);if(s2>sc)sc=s2;
      const x=a[j+12],y=a[j+13],z=a[j+14];if(x<_mn.x)_mn.x=x;if(y<_mn.y)_mn.y=y;if(z<_mn.z)_mn.z=z;if(x>_mx.x)_mx.x=x;if(y>_mx.y)_mx.y=y;if(z>_mx.z)_mx.z=z;any=true;}
    const S=o._isS||(o._isS=new THREE.Sphere());sc=Math.sqrt(sc);
    if(!any){S.center.set(0,-1e7,0);S.radius=0;}else{S.center.copy(_mn).add(_mx).multiplyScalar(0.5);S.radius=_mn.distanceTo(_mx)/2+(gs.radius+gs.center.length())*sc+1.5;}
    o._isR=gs.radius*sc;o._isV=im.version;o._isN=n;o._isG=g;return S;}
  window.__instSphere=instSphere;
  const FI=THREE.Frustum.prototype.intersectsObject;
  THREE.Frustum.prototype.intersectsObject=function(o){if(!o.isInstancedMesh||!IST.on){if(IST.on&&o.userData.far){const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();_bs.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);if(_bs.center.distanceTo(camera.position)-_bs.radius>o.userData.far)return false;return this.intersectsSphere(_bs);}return FI.call(this,o);}if(o.count===0)return false;const S=instSphere(o);_bs.copy(S).applyMatrix4(o.matrixWorld);if(_bs.radius===0)return false;
    const far=o.userData.far!==undefined?o.userData.far:(o._isR<0.9?IST.far:0);if(far>0&&_bs.center.distanceTo(camera.position)-_bs.radius>far)return false;return this.intersectsSphere(_bs);};
  const noCull=o=>o.userData.noCull||!o.material||o.material.isShaderMaterial||o.material.isPointsMaterial;
  Object.defineProperty(THREE.InstancedMesh.prototype,'frustumCulled',{configurable:true,get(){return this._fc===false&&(!IST.on||noCull(this))?false:true;},set(v){this._fc=v;}});
  Object.defineProperty(THREE.InstancedMesh.prototype,'castShadow',{configurable:true,get(){if(!this._cs)return false;if(!IST.on||this.userData.shadow)return true;if(this.count===0)return false;instSphere(this);return this._isR>=0.6;},set(v){this._cs=v;}});}
// ================= MODELLI glTF: utilità comuni =================
// legge un attributo anche se quantizzato (interi normalizzati) o interlacciato
function gRd(a,i,c){const il=a.isInterleavedBufferAttribute,arr=il?a.data.array:a.array,st=il?a.data.stride:a.itemSize,off=il?a.offset:0;let v=arr[i*st+off+c];
  if(a.normalized){if(arr instanceof Int16Array)v=Math.max(v/32767,-1);else if(arr instanceof Uint16Array)v/=65535;else if(arr instanceof Int8Array)v=Math.max(v/127,-1);else if(arr instanceof Uint8Array)v/=255;}return v;}
const _gv=new THREE.Vector3(),_gn=new THREE.Vector3(),_gm3=new THREE.Matrix3();
// trasforma la geometria di una mesh in float, nello spazio della matrice M
function gBake(mesh,M){const g=mesh.geometry,P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,n=P.count;
  const pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2);_gm3.getNormalMatrix(M);
  for(let i=0;i<n;i++){_gv.set(gRd(P,i,0),gRd(P,i,1),gRd(P,i,2)).applyMatrix4(M);pos[i*3]=_gv.x;pos[i*3+1]=_gv.y;pos[i*3+2]=_gv.z;
    if(N){_gn.set(gRd(N,i,0),gRd(N,i,1),gRd(N,i,2)).applyMatrix3(_gm3).normalize();nor[i*3]=_gn.x;nor[i*3+1]=_gn.y;nor[i*3+2]=_gn.z;}
    if(U){uv[i*2]=gRd(U,i,0);uv[i*2+1]=gRd(U,i,1);}}
  let idx;if(g.index){idx=new Uint32Array(g.index.count);for(let i=0;i<g.index.count;i++)idx[i]=g.index.getX(i);}else{idx=new Uint32Array(n);for(let i=0;i<n;i++)idx[i]=i;}
  if(M.determinant()<0)for(let t=0;t<idx.length;t+=3){const a=idx[t+1];idx[t+1]=idx[t+2];idx[t+2]=a;}
  return{pos,nor,uv,idx,n,hasN:!!N};}
function gMerge(list){let nv=0,ni=0;list.forEach(b=>{nv+=b.n;ni+=b.idx.length;});const pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),uv=new Float32Array(nv*2),idx=new Uint32Array(ni);
  let ov=0,oi=0,anyN=true;list.forEach(b=>{pos.set(b.pos,ov*3);nor.set(b.nor,ov*3);uv.set(b.uv,ov*2);for(let i=0;i<b.idx.length;i++)idx[oi+i]=b.idx[i]+ov;ov+=b.n;oi+=b.idx.length;if(!b.hasN)anyN=false;});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(new THREE.BufferAttribute(idx,1));
  if(!anyN)g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;}
// unisce le mesh ferme di un gruppo per materiale e per riquadro di 400 m: molte meno chiamate grafiche, stesso aspetto
const matSig=m=>{if(m.map||m.normalMap||m.alphaMap||m.emissiveMap||m.roughnessMap||m.onBeforeCompile.toString().length>40||m.userData&&Object.keys(m.userData).length)return m.uuid;
  return [m.type,m.color&&m.color.getHex(),m.emissive&&m.emissive.getHex(),m.emissiveIntensity,m.roughness,m.metalness,m.side,m.transparent,m.opacity,m.alphaTest,m.depthWrite,m.polygonOffset,m.polygonOffsetFactor,m.flatShading,m.toneMapped,m.fog,m.envMapIntensity,m.blending].join(',');};
function mergeStatic(root,skip,addFn,byUuid){if(root.updateMatrixWorld)root.updateMatrixWorld(true);const B=new Map(),rm=[],keyOf=o=>{const e=o.matrixWorld.elements;return (byUuid?o.material.uuid:o.userData.msig||(o.userData.msig=matSig(o.material)))+'|'+Math.floor(e[12]/400)+'|'+Math.floor(e[14]/400)+'|'+(o.castShadow?1:0)+(o.receiveShadow?1:0)+'|'+o.renderOrder;};
  const walk=o=>{if(skip&&skip.has(o)||o.userData.glb||o.userData.mixer||o.userData.mov||o.userData.nomerge)return;if(o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&o.visible&&!o.userData.mov&&!Array.isArray(o.material)&&!o.material.vertexColors&&!o.morphTargetInfluences&&o.geometry.attributes.position&&!o.geometry.attributes.color&&!o.onBeforeRender.length){
      const key=keyOf(o);
      let b=B.get(key);if(!b)B.set(key,b={mat:o.material,cs:o.castShadow,rs:o.receiveShadow,ro:o.renderOrder,list:[],n:0});b.list.push(gBake(o,o.matrixWorld));b.n++;rm.push(o);}
    for(const c of [...o.children])walk(c);};
  root.children.slice().forEach(walk);
  let saved=0;B.forEach(b=>{if(b.n<2){b.skip=true;return;}saved+=b.n-1;});
  rm.forEach(o=>{if(!B.get(keyOf(o)).skip&&o.parent)o.parent.remove(o);});
  B.forEach(b=>{if(b.skip)return;const m=new THREE.Mesh(gMerge(b.list),b.mat);m.castShadow=b.cs;m.receiveShadow=b.rs;m.renderOrder=b.ro;m.updateMatrix();m.matrixAutoUpdate=false;(addFn||(x=>root.add(x)))(m);});
  return saved;}
// (v192) oggetti piccoli fermi fuori dalle zone (cartelli, pubblicità, dettagli dei monumenti con una texture tutta loro, che non si
// possono fondere): si disegnano solo entro ~110 volte il loro raggio, ricontrollati ogni 40 m di spostamento della telecamera
const FARC={list:[],q:'',reg(root,skip){const v=new THREE.Vector3();root.updateMatrixWorld(true);const w=(o,sk)=>{if(skip&&skip.has(o))return;if(o.isMesh&&o.visible&&!o.isInstancedMesh&&!o.isSkinnedMesh&&o.geometry&&o.material&&o.material.map){const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();const s=g.boundingSphere;if(s&&isFinite(s.radius)){const r=s.radius*o.matrixWorld.getMaxScaleOnAxis();if(r<6){v.copy(s.center).applyMatrix4(o.matrixWorld);this.list.push([o,v.x,v.z,r]);}}}for(const c of o.children)w(c);};w(root);this.q='';},
  update(cx,cz,K){const q=((cx/40)|0)+','+((cz/40)|0)+','+K;if(q===this.q)return;this.q=q;for(const e of this.list){const d=Math.max(0,Math.hypot(e[1]-cx,e[2]-cz)-e[3]);e[0].visible=d<Math.max(40,e[3]*K);}}};
function gBox(list){const b=new THREE.Box3();list.forEach(x=>{for(let i=0;i<x.n;i++)b.expandByPoint(_gv.set(x.pos[i*3],x.pos[i*3+1],x.pos[i*3+2]));});return b;}
function gShift(list,dx,dy,dz,s=1){list.forEach(x=>{for(let i=0;i<x.n;i++){x.pos[i*3]=(x.pos[i*3]+dx)*s;x.pos[i*3+1]=(x.pos[i*3+1]+dy)*s;x.pos[i*3+2]=(x.pos[i*3+2]+dz)*s;}});}
// fa sì che i materiali dei modelli ricevano il cielo come riflesso e non siano troppo lucidi in assenza di mappe
function gFixMat(m){if(!m||m.userData.fixed)return m;m.userData.fixed=true;m.aoMap=null;m.lightMap=null;if(m.vertexTangents){m.vertexTangents=false;if(m.normalScale)m.normalScale.y*=-1;}if(m.map)m.map.anisotropy=4;if(m.transparent&&m.opacity>0.95&&!m.alphaTest)m.transparent=false;return m;}

// (v194) niente ombre del sole, in modo stabile. Dalla v174 il «via le ombre dal paesaggio» (SHSWEEP) le spegneva anche al sole
// dopo un secondo, e il gioco si è visto così da allora; dalla v188 la qualità automatica le riaccendeva a ogni regolazione:
// accendi/spegni continuo, ogni materiale compilato due volte (con e senza ombre) e blocchi lunghi sulle schede lente.
// (v221) ombre del sole vicine (auto, persone, alberi entro ~45 m): decise una volta all'avvio, mai accese e spente durante il gioco.
// Di base solo sui computer non leggeri; la casella «Ombre del sole» in Grafica le cambia (serve ricaricare).
const SHON=CFG.shadows===true||(CFG.shadows!==false&&!LIGHT&&!MOBILE&&!QG.lo);
sun.castShadow = SHON; renderer.shadowMap.enabled = SHON; renderer.shadowMap.type=THREE.PCFSoftShadowMap; sun.shadow.mapSize.set(MOBILE||QG.mid?1024:2048,MOBILE||QG.mid?1024:2048);
Object.assign(sun.shadow.camera,{left:-45,right:45,top:45,bottom:-45,near:10,far:260});sun.shadow.normalBias=0.02;
sun.shadow.bias=-0.0005; scene.add(sun); scene.add(sun.target);

function mat(c,o={}){return new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:0.85,metalness:0},o));}
// pannello prestazioni (Grafica → Mostra prestazioni): fps, tempi, chiamate grafiche e cosa ha causato gli scatti
// (v198) tempi per parte del ciclo di gioco, misurati sul computer di chi gioca (li usa la prova prestazioni)
const PT={on:false,t:0,n:0,acc:{},s(){if(this.on){this.t=performance.now();this.skip=0;}},m(k){if(!this.on||this.skip)return;const t=performance.now();this.acc[k]=(this.acc[k]||0)+t-this.t;this.t=t;},start(){this.acc={};this.n=0;this.on=true;this.t=performance.now();this.skip=1;},stop(){this.on=false;const o=[];for(const k in this.acc)o.push([k,this.acc[k]/Math.max(1,this.n)]);return o.sort((a,b)=>b[1]-a[1]);}};
const PERF={on:false,el:null,t:[],last:0,acc:0,tags:[],hitch:[],calls:0,tris:0,cpu:[],t0:0,
  // lavoro del processore in un fotogramma (dall'inizio del ciclo alla fine dei comandi di disegno): se il fotogramma dura molto di più, aspetta la scheda video
  begin(){this.t0=performance.now();},end(){if(this.t0){this.cpu.push(performance.now()-this.t0);if(this.cpu.length>120)this.cpu.shift();}},
  set(on){this.on=on;window.__prof=on?{}:null;if(on&&!this.el){const e=document.createElement('div');e.id='perfBox';e.style.cssText='position:fixed;left:8px;top:8px;z-index:60;font:11px/1.35 monospace;color:#dfe;background:rgba(0,0,0,.55);padding:6px 8px;border-radius:6px;pointer-events:none;white-space:pre';document.body.appendChild(e);this.el=e;}if(this.el)this.el.style.display=on?'block':'none';},
  tag(n,ms){if(this.on)this.tags.push(n+' '+ms.toFixed(0));},
  frame(now){if(!this.on)return;const i=renderer.info.render;this.calls=i.calls;this.tris=i.triangles;const d=this.last?now-this.last:16;this.last=now;this.t.push(d);if(this.t.length>120)this.t.shift();
    if(d>45){this.hitch.unshift(d.toFixed(0)+' ms '+(this.tags.join(', ')||'?'));this.hitch.length=Math.min(this.hitch.length,4);}this.tags.length=0;
    this.acc+=d;if(this.acc<500)return;this.acc=0;const T=this.t.slice().sort((a,b)=>a-b),avg=this.t.reduce((a,b)=>a+b,0)/this.t.length;
    if(!this.gpu){try{const gl=renderer.getContext(),x=gl.getExtension('WEBGL_debug_renderer_info');this.gpu=(x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)).replace(/ANGLE \(|\)$/g,'').slice(0,70);}catch(e){this.gpu='?';}}
    const cv=renderer.domElement;this.el.textContent=this.gpu+'\n'+cv.width+'×'+cv.height+' (×'+renderer.getPixelRatio().toFixed(2)+')\n'+'fps '+(1000/avg).toFixed(0)+'   livello auto '+(CFG.autoQ===false?'SPENTO (Grafica → Qualità automatica)':typeof AUTOQ!=='undefined'?AUTOQ.lvl+' (ris. ×'+AUTOQ.sc+')':'-')+'   qualità '+QG.q+'   media '+avg.toFixed(1)+' ms   peggiore '+T[T.length-1].toFixed(0)+' ms\nchiamate '+this.calls+'   triangoli '+(this.tris/1e6).toFixed(2)+' M\n'+(()=>{if(!this.cpu.length)return '';const c=this.cpu.reduce((a,b)=>a+b,0)/this.cpu.length;return 'processore '+c.toFixed(1)+' ms su '+avg.toFixed(1)+' → '+(avg>22&&c<avg*0.6?'aspetta la scheda video':avg>22?'limite: processore':'ok')+'\n';})()+(this.hitch.length?'scatti:\n'+this.hitch.join('\n'):'nessuno scatto');}};

// ================= (v221) BAGLIORE DELLE LUCI: la scena si disegna in una texture, le parti più luminose si sfocano a 1/4 della risoluzione e si sommano =================
// Solo WebGL2 (serve l'antialiasing nella texture) e non sui telefoni; la qualità automatica lo spegne ai primi gradini. La texture ha la stessa codifica dello schermo,
// così i materiali non vengono compilati una seconda volta.
// (v232) aspetto da film, regolabile dal pannello «Regola immagine» (F7): valori salvati nel browser.
// L'esposizione vale sempre; viraggio (ombre petrolio, luci arancio), contrasto a S, vignettatura e grana si applicano nell'ultimo passaggio del bagliore.
// Senza bagliore (computer lenti) vignettatura e grana sono un livello sopra lo schermo e il viraggio resta quello fisso dei materiali.
const GRADE_DEF={exp:1,sh:0.45,hi:0.4,con:0.18,vig:0.3,grain:0.03,sat:1},GRADE_FILM={exp:1.02,sh:0.85,hi:0.75,con:0.34,vig:0.42,grain:0.045,sat:0.78};
const GRADE=(()=>{let v={};try{v=JSON.parse(localStorage.getItem('sim_grade')||'{}');}catch(e){}return Object.assign({},GRADE_DEF,v);})();
const GRU={g1:{value:new THREE.Vector4()},g2:{value:new THREE.Vector4()}};
function gradeSync(){GRU.g1.value.set(GRADE.sh,GRADE.hi,GRADE.con,GRADE.vig);GRU.g2.value.set(GRADE.grain,0,GRADE.sat??1,0);}gradeSync();
const BLOOM=(()=>{const ok=!!renderer.capabilities.isWebGL2&&!LIGHT;   /* (v235) anche sui telefoni, ma solo se lo si accende nel menu */let W=0,H=0,rtM=null,rtA=null,rtB=null;const V2=new THREE.Vector2();
  const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),qs=new THREE.Scene(),q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));q.frustumCulled=false;qs.add(q);
  const VS='varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.0,1.0);}';
  const mk=(u,fs)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:fs,depthTest:false,depthWrite:false,toneMapped:false});
  const mBr=mk({t:{value:null},th:{value:0.75}},'uniform sampler2D t;uniform float th;varying vec2 vU;void main(){vec3 c=texture2D(t,vU).rgb;float l=max(c.r,max(c.g,c.b));float k=smoothstep(th,th+0.22,l);gl_FragColor=vec4(c*k,1.0);}');
  const mBl=mk({t:{value:null},d:{value:new THREE.Vector2()}},'uniform sampler2D t;uniform vec2 d;varying vec2 vU;void main(){vec3 s=texture2D(t,vU).rgb*0.227;s+=(texture2D(t,vU+d*1.385).rgb+texture2D(t,vU-d*1.385).rgb)*0.316;s+=(texture2D(t,vU+d*3.231).rgb+texture2D(t,vU-d*3.231).rgb)*0.07;gl_FragColor=vec4(s,1.0);}');
  const mCo=mk({t:{value:null},b:{value:null},k:{value:0.5},g1:GRU.g1,g2:GRU.g2,asp:{value:1}},`uniform sampler2D t;uniform sampler2D b;uniform float k,asp;uniform vec4 g1,g2;varying vec2 vU;
    float gh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){vec3 c=texture2D(t,vU).rgb,g=texture2D(b,vU).rgb;c=c+g*k*(1.0-c*0.5);
      float l=dot(c,vec3(0.2126,0.7152,0.0722)),sh=1.0-smoothstep(0.0,0.5,l),hi=smoothstep(0.45,1.0,l);c=mix(vec3(l),c,g2.z);
      c*=mix(vec3(1.0),vec3(0.86,1.0,1.04),g1.x*sh);c*=mix(vec3(1.0),vec3(1.08,1.0,0.88),g1.y*hi);
      vec3 cc=clamp(c,0.0,1.0);c=mix(c,cc*cc*(3.0-2.0*cc),g1.z);
      vec2 d=vU-0.5;d.x*=asp;c*=1.0-g1.w*smoothstep(0.3,0.85,length(d));
      c+=(gh(gl_FragCoord.xy+fract(g2.y)*97.0)-0.5)*g2.x*(1.0-0.6*l);
      gl_FragColor=vec4(c,1.0);}`);
  const pass=(m,to)=>{q.material=m;renderer.setRenderTarget(to);renderer.render(qs,cam);};
  function size(){renderer.getDrawingBufferSize(V2);if(V2.x===W&&V2.y===H&&rtM)return;W=V2.x;H=V2.y;[rtM,rtA,rtB].forEach(r=>r&&r.dispose());
    rtM=new THREE.WebGLMultisampleRenderTarget(W,H,{format:THREE.RGBAFormat});rtM.samples=4;rtM.texture.encoding=THREE.sRGBEncoding;
    const w=Math.max(2,W>>2),h=Math.max(2,H>>2),o={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,depthBuffer:false};rtA=new THREE.WebGLRenderTarget(w,h,o);rtB=new THREE.WebGLRenderTarget(w,h,o);}
  return{ok,use(){return ok&&(MOBILE?CFG.bloom===true:CFG.bloom!==false)&&!(typeof AUTOQ!=='undefined'&&AUTOQ.lvl>=3)&&!(typeof BENCH!=='undefined'&&BENCH.on&&QG.noBloom);},
    render(scene,camera){size();renderer.setRenderTarget(rtM);renderer.render(scene,camera);const IR=renderer.info.render,c0=IR.calls,t0=IR.triangles,p0=IR.points,l0=IR.lines;const night=typeof NIGHT!=='undefined'&&(NIGHT||DAYLV<0.35);
      mBr.uniforms.t.value=rtM.texture;mBr.uniforms.th.value=night?0.74:0.88;pass(mBr,rtA);
      const w=rtA.width,h=rtA.height;for(const s of[1,2.2]){mBl.uniforms.t.value=rtA.texture;mBl.uniforms.d.value.set(s/w,0);pass(mBl,rtB);mBl.uniforms.t.value=rtB.texture;mBl.uniforms.d.value.set(0,s/h);pass(mBl,rtA);}
      mCo.uniforms.t.value=rtM.texture;mCo.uniforms.b.value=rtA.texture;mCo.uniforms.k.value=night?0.6:0.32;mCo.uniforms.asp.value=W/H;GRU.g2.value.y+=0.618;pass(mCo,null);IR.calls=c0;IR.triangles=t0;IR.points=p0;IR.lines=l0;}};})();
window.__bloom=BLOOM;window.__shon=SHON;
