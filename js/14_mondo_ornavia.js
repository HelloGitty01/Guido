// Guido · 14 mondo ornavia — parte del codice del gioco (i file in js/ condividono lo stesso spazio globale e vengono eseguiti in ordine)
// ================= NORD-OVEST: costruzione a mattonelle, laghi, navigatore =================
const BASE0=scene.children.slice();
NWT=(()=>{if(!NW)return null;const HIDE=false;
  const TS=400,RAD=QG.lo||LIGHT?2:(MOBILE||QG.mid)?3:4,DET=(MOBILE||!QG.hi)?1:2,FS=2000,FR=MOBILE?2:3,tiles=new Map(),far=new Map(),anims=[];
  const tk=(i,j)=>i*100003+j;
  const hsh=(i,j)=>{let h=(i*374761393+j*668265263)|0;h=(h^(h>>>13))*1274126177|0;return ((h^(h>>>16))>>>0)/4294967295;};
  const vn=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,su=u*u*(3-2*u),sv=v*v*(3-2*v);return (hsh(i,j)*(1-su)+hsh(i+1,j)*su)*(1-sv)+(hsh(i,j+1)*(1-su)+hsh(i+1,j+1)*su)*sv;};
  const fbm=(x,z,o)=>{let a=0,f=1,am=0.5;for(let k=0;k<o;k++){a+=am*vn(x*f,z*f);f*=2.03;am*=0.5;}return a;};
  // boschetti: macchie d'alberi raggruppate invece di alberi sparsi uniformi
  const CLUMP=(x,z,h)=>h<6?0:sstep(0.6,0.74,fbm(x/120+5.3,z/120-2.1,2)/0.75);
  // ---------- stagioni: tinte globali per terreno, erba, foglie (scelte nel menu, cambiano senza ricostruire il mondo) ----------
  const SEA={g:{value:new THREE.Vector4(1,1,1,0)},g2:{value:new THREE.Vector4(0,0,0,0)},gr:{value:new THREE.Vector4(1,1,1,0)},lf:{value:new THREE.Vector4(0,0,0,0)},cur:'estate'};
  window.__SEASON='estate';const SNOWR={value:0};window.__SNOWR=SNOWR;
  SEA.set=(k)=>{SEA.cur=k;window.__SEASON=k;const P={
      primavera:{g:[0.84,1.1,0.78,0],g2:[0,0,0,0],gr:[0.82,1.12,0.78,1],lf:[0,0,0,0]},
      estate:{g:[1.04,1.0,0.84,0],g2:[0,0,0,0],gr:[1.1,1.06,0.84,0],lf:[0,0,0,0]},
      autunno:{g:[1.08,0.9,0.72,0],g2:[0.9,0,0,0],gr:[1.18,0.92,0.62,0],lf:[0.92,0,0,0]},
      inverno:{g:[0.88,0.9,0.86,0],g2:[0,0.3,0,0],gr:[1.1,0.98,0.8,0],lf:[0.35,0.72,0,0]}}[k]||null;if(!P)return;
    SNOWR.value=k==='inverno'?1:0;SEA.g.value.fromArray(P.g);SEA.g2.value.fromArray(P.g2);SEA.gr.value.fromArray(P.gr);SEA.lf.value.fromArray(P.lf);};
  // brina: d'inverno al mattino presto il prato si imbianca
  SEA.tick=()=>{if(SEA.cur!=='inverno'){SEA.g.value.w=0;return;}const H=typeof CLOCK==='number'?CLOCK:12,k=(TIME==='cycle'?(H<6?1:H<10.5?1-(H-6)/4.5:H>19?Math.min(1,(H-19)/3):0):TIME==='night'?0.8:TIME==='day'?0.25:0.4);SEA.g.value.w=0.3*k;};
  window.__setSeason=SEA.set;
  const forestF=(x,z,h,sl)=>{if(h<85)return 0;const n=fbm(x/700+11,z/700,3);return sstep(0.42,0.6,n+sstep(110,260,h)*0.22+sl*0.5)*(1-sstep(950,1150,h));};
  const forestHalo=(x,z,h,sl)=>{if(h<85)return 0;const n=fbm(x/700+11,z/700,3);return sstep(0.26,0.5,n+sstep(110,260,h)*0.22+sl*0.5)*(1-sstep(950,1150,h));};
  // ---------- materiali ----------
  const ROCK=(()=>{const I=window.HDON&&window.HDIMG;if(!I||!I.roccia)return null;const t=new THREE.Texture(I.roccia);t.wrapS=t.wrapT=THREE.MirroredRepeatWrapping;t.encoding=THREE.sRGBEncoding;t.anisotropy=4;t.needsUpdate=true;return t;})();
  const terrM=addRelief(new THREE.MeshStandardMaterial({map:grassTex,vertexColors:true,roughness:1,envMapIntensity:0.35}),3,0.6);terrM.color.setRGB(1.1,0.95,0.84);
  // prato "pulito": colore medio dell'erba modulato dalla tavolozza di zona; il dettaglio della texture (solo luminosità) si vede da vicino e sparisce entro un centinaio di metri, niente mosaico in lontananza
  {let avg=new THREE.Vector3(0.15,0.24,0.06);try{const c=grassTex.image,d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let r=0,g=0,b=0,n=0;for(let i=0;i<d.length;i+=16){r+=d[i];g+=d[i+1];b+=d[i+2];n++;}const L=v=>Math.pow(v/n/255,2.2);avg.set(L(r),L(g),L(b));}catch(e){}
   if(terrM.normalScale)terrM.normalScale.set(0.3,0.3);var GAVG=avg;}
  const farM=terrM.clone();const nearBox={value:new THREE.Vector4(1,1,0,0)};
  farM.onBeforeCompile=sh=>{sh.uniforms.nearBox=nearBox;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWP=(modelMatrix*vec4(transformed,1.0)).xyz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;uniform vec4 nearBox;\nfloat fhs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float fvn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(fhs(i),fhs(i+vec2(1,0)),f.x),mix(fhs(i+vec2(0,1)),fhs(i+vec2(1,1)),f.x),f.y);}').replace('void main() {','void main() {\nif(vWP.x>nearBox.x&&vWP.x<nearBox.z&&vWP.z>nearBox.y&&vWP.z<nearBox.w)discard;').replace('#include <map_fragment>','diffuseColor.rgb*=gAvg*vec3(1.22,1.16,0.86)*mix(1.0,dot(mapTexelToLinear(texture2D(map,vUv*0.0137+vec2(0.21,0.43))).rgb/gAvg,vec3(0.3333)),0.3);{float m2=dot(mapTexelToLinear(texture2D(map,vUv*0.0041+vec2(0.63,0.17))).rgb/gAvg,vec3(0.3333));diffuseColor.rgb*=mix(vec3(1.04,0.98,0.86),vec3(0.84,0.96,0.88),smoothstep(0.86,1.14,m2));}{vec2 w=vWP.xz;float n1=fvn(w/700.0),n2=fvn(w/340.0+7.3),fr=smoothstep(350.0,1400.0,length(vViewPosition));vec2 ce=floor((w+vec2(n2*90.0,n1*70.0))/vec2(190.0,140.0));float f=fhs(ce),low=1.0-smoothstep(520.0,760.0,vWP.y);vec3 fld=f<0.2?vec3(0.78,1.08,0.74):f<0.38?vec3(1.26,1.02,0.6):f<0.5?vec3(0.9,0.74,0.62):f<0.6?vec3(0.68,0.86,0.66):f<0.66?vec3(1.12,1.08,0.84):vec3(1.0);vec3 tn=mix(vec3(1.12,1.0,0.8),vec3(0.8,0.98,0.82),n1)*(0.84+0.32*n2);diffuseColor.rgb*=mix(vec3(1.0),tn*mix(vec3(1.0),fld,0.7*low),0.3+0.6*fr);}').replace('uniform vec4 nearBox;','uniform vec4 nearBox;uniform vec3 gAvg;');sh.uniforms.gAvg={value:GAVG};};
  farM.customProgramCacheKey=()=>'nwfar9';
  // erba a più scale: niente ripetizione visibile, chiazze più chiare e più scure
  const grassFrag=sh=>{sh.uniforms.gAvg={value:GAVG};if(sh.fragmentShader.indexOf('uniform vec3 gAvg')>=0)return;   /* mai due volte sullo stesso shader */sh.fragmentShader='uniform vec3 gAvg;\n'+sh.fragmentShader.replace('#include <map_fragment>',`#ifdef USE_MAP
    vec4 texelColor=mapTexelToLinear(texture2D(map,vUv));vec4 t2=mapTexelToLinear(texture2D(map,vUv*0.173+vec2(0.31,0.57)));
    float fdT=1.0-smoothstep(8.0,70.0,length(vViewPosition));float lmT=dot(texelColor.rgb/gAvg,vec3(0.3333))*0.6+dot(t2.rgb/gAvg,vec3(0.3333))*0.4;
    float mcT=dot(mapTexelToLinear(texture2D(map,vUv*0.0137+vec2(0.21,0.43))).rgb/gAvg,vec3(0.3333));
    diffuseColor.rgb*=gAvg*vec3(1.22,1.16,0.86)*mix(1.0,mcT,0.3)*mix(1.0,lmT,0.45*fdT);
    {float m2=dot(mapTexelToLinear(texture2D(map,vUv*0.0041+vec2(0.63,0.17))).rgb/gAvg,vec3(0.3333));diffuseColor.rgb*=mix(vec3(1.04,0.98,0.86),vec3(0.84,0.96,0.88),smoothstep(0.86,1.14,m2));}   // grandi macchie di colore: prati più caldi e più freschi, visibili anche da lontano   // colore pulito; il dettaglio dell'erba si vede solo da vicino
    #endif`);
    // pacchetto HD: roccia vera sui pendii ripidi e in alta quota
    if(ROCK){sh.uniforms.rockMap={value:ROCK};sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float rk;varying float vRk;varying vec3 vRw;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvRk=rk;vRw=(modelMatrix*vec4(transformed,1.0)).xyz;');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D rockMap;varying float vRk;varying vec3 vRw;').replace('#include <color_fragment>',`#include <color_fragment>
      if(vRk>0.01){vec3 r1=texture2D(rockMap,vRw.xz/23.0).rgb,r2=texture2D(rockMap,vRw.zx/61.0+0.37).rgb;vec3 rc=mapTexelToLinear(vec4(r1*0.6+r2*0.4,1.0)).rgb;rc=mix(vec3(dot(rc,vec3(0.3,0.5,0.2))),rc,0.45)*vec3(0.95,0.97,1.04);
        #ifdef USE_COLOR
        vec3 vc=vColor.rgb;
        #else
        vec3 vc=vec3(0.62);
        #endif
        diffuseColor.rgb=mix(diffuseColor.rgb,rc*vc*1.55,smoothstep(0.2,0.9,vRk));}`);}};
  {const gf0=grassFrag;var grassFrag2=sh=>{const twice=sh.fragmentShader.indexOf('snW')>=0;gf0(sh);sh.uniforms.uSea=SEA.g;sh.uniforms.uSea2=SEA.g2;if(!twice)sh.fragmentShader='uniform vec4 uSea;uniform vec4 uSea2;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n#ifdef USE_COLOR\nfloat snW=smoothstep(1.25,1.9,(vColor.r+vColor.g+vColor.b)/3.0);float lmV=dot(vColor.rgb,vec3(0.33));vec3 dc0=diffuseColor.rgb;diffuseColor.rgb*=uSea.rgb;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.58,0.3,0.1)*lmV*1.2,uSea2.x*0.55*smoothstep(0.78,0.55,lmV));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.86,0.88,0.9)*(0.8+0.25*lmV),(uSea.w+uSea2.y*0.25)*(1.0-snW));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.86,0.89,0.93),snW);\n#endif');};}
  // stesse pezze di campi e macchie di colore del terreno lontano, sempre più evidenti con la distanza: niente stacco dove finisce il terreno vicino
  terrM.onBeforeCompile=sh=>{grassFrag2(sh);sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vFW;varying vec2 vPt;float pHs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float pVn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(pHs(i),pHs(i+vec2(1,0)),f.x),mix(pHs(i+vec2(0,1)),pHs(i+vec2(1,1)),f.x),f.y);}').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvFW=(modelMatrix*vec4(transformed,1.0)).xyz;vPt=vec2(pVn(vFW.xz/70.0+1.3)*0.7+pVn(vFW.xz/31.0)*0.3,pVn(vFW.xz/160.0+8.7));');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vFW;varying vec2 vPt;float fhs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float fvn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(fhs(i),fhs(i+vec2(1,0)),f.x),mix(fhs(i+vec2(0,1)),fhs(i+vec2(1,1)),f.x),f.y);}')
      .replace('#include <emissivemap_fragment>','{vec2 w=vFW.xz;float n1=fvn(w/700.0),n2=fvn(w/340.0+7.3),fr=smoothstep(350.0,1400.0,length(vViewPosition));vec2 ce=floor((w+vec2(n2*90.0,n1*70.0))/vec2(190.0,140.0));float f=fhs(ce),low=1.0-smoothstep(520.0,760.0,vFW.y);vec3 fld=f<0.2?vec3(0.78,1.08,0.74):f<0.38?vec3(1.26,1.02,0.6):f<0.5?vec3(0.9,0.74,0.62):f<0.6?vec3(0.68,0.86,0.66):f<0.66?vec3(1.12,1.08,0.84):vec3(1.0);vec3 tn=mix(vec3(1.12,1.0,0.8),vec3(0.8,0.98,0.82),n1)*(0.84+0.32*n2);diffuseColor.rgb*=mix(vec3(1.0),tn*mix(vec3(1.0),fld,0.7*low),0.3+0.6*fr);\n#ifdef USE_COLOR\n{float a=vPt.x,b=vPt.y;vec3 t=mix(vec3(0.8,1.03,0.8),vec3(1.18,1.04,0.72),smoothstep(0.3,0.72,a));t=mix(t,vec3(0.95,0.82,0.7),smoothstep(0.6,0.85,b)*0.6*smoothstep(0.45,0.7,a));diffuseColor.rgb*=mix(vec3(1.0),t,(1.0-0.6*fr)*(1.0-snW));}\n#endif\n}\n#include <emissivemap_fragment>');};
  terrM.customProgramCacheKey=()=>ROCK?'grass9r':'grass9';
  {const fb=farM.onBeforeCompile;farM.onBeforeCompile=sh=>{fb(sh);grassFrag2(sh);};}
  // ---------- campi a mosaico (v178): appezzamenti rettangolari orientati a blocchi di 1,5 km, siepi scure ai bordi, solchi da vicino;
  // prato, grano, arato, erba medica, colza. Solo in piano, in pianura e collina, dove il terreno è verde. Tutto nel colore: nessun oggetto in più ----------
  const FIELD_GLSL=`float fdH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec4 fieldAt(vec2 w){float an=.4+1.1*fdH(floor(w/1500.));float ca=cos(an),sa=sin(an);vec2 q=vec2(ca*w.x-sa*w.y,sa*w.x+ca*w.y);vec2 cs=vec2(150.,95.);vec2 cl=floor(q/cs);float id=fdH(cl+3.1);
  vec2 e2=(.5-abs(fract(q/cs)-.5))*cs;float e=min(e2.x,e2.y);return vec4(id,e,q.x,q.y);}
vec3 fieldTint(vec4 f,float dist){float id=f.x;vec3 t=id<.28?vec3(1.):id<.50?vec3(2.5,1.65,.42):id<.64?vec3(2.,1.05,.8):id<.78?vec3(.82,1.22,.66):id<.86?vec3(3.,2.3,.3):vec3(.75,.98,.8);
  float st=(id>=.30&&id<.64)?1.+.09*sin(f.z*.9)*(1.-smoothstep(60.,260.,dist)):1.;float hd=1.-smoothstep(1.8,3.6+dist*.005,f.y);return mix(t*st,vec3(.42,.62,.4),hd*.9);}`;
  window.FIELD_GLSL=FIELD_GLSL;
  const fieldHook=(m,wp)=>{const ob=m.onBeforeCompile;m.onBeforeCompile=sh=>{ob(sh);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying float vFSl;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvFSl=1.0-normalize(objectNormal).y;');
    sh.uniforms.uPaint=PAINTU;sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vFSl;\nuniform float uPaint;\n'+FIELD_GLSL).replace('#include <emissivemap_fragment>',`
#ifdef USE_COLOR
{float dist=length(vViewPosition);float gr=smoothstep(0.005,0.05,vColor.g-vColor.r)*smoothstep(0.12,0.2,dot(vColor.rgb,vec3(.333)));
 float k=gr*(1.0-smoothstep(0.1,0.2,vFSl))*(1.0-smoothstep(480.0,620.0,${wp}.y));
 if(k>0.01){vec3 ft=fieldTint(fieldAt(${wp}.xz),dist);diffuseColor.rgb*=mix(vec3(1.0),ft,k);}
 if(uPaint>0.5){vec2 w_=${wp}.xz;float a_=fdH(floor(w_/37.0))*3.1416;vec2 d_=vec2(cos(a_),sin(a_));vec2 q_=vec2(dot(w_,d_),dot(w_,vec2(-d_.y,d_.x)));
  float st_=fdH(floor(vec2(q_.x/1.7+fdH(vec2(floor(q_.y/0.55),3.0))*5.0,q_.y/0.55)));float f_=1.0-smoothstep(35.0,170.0,dist);
  diffuseColor.rgb*=1.0+(st_-0.5)*0.2*f_*gr;}}   /* stile dipinto: pennellate corte e orientate a chiazze, solo da vicino */
#endif
#include <emissivemap_fragment>`);};const ck=m.customProgramCacheKey;m.customProgramCacheKey=()=>ck()+'f1';};
  fieldHook(terrM,'vFW');fieldHook(farM,'vWP');
  const ASF=window.HDON&&window.HDIMG&&HDIMG.asfalto;
  const roadTex=(kind,lanes)=>{const t=canvasTex(ASF?512:256,(g,n)=>{const pav=kind==='pv';g.fillStyle=pav?'#8e8c88':'#4a4947';g.fillRect(0,0,n,n);
      if(ASF&&!pav){g.globalAlpha=0.9;g.drawImage(ASF,0,0,n,n);g.globalAlpha=1;g.fillStyle='rgba(80,82,86,.25)';g.fillRect(0,0,n,n);}
      else for(let i=0;i<(pav?2600:4200);i++){const v=pav?120+Math.random()*50|0:55+Math.random()*30|0;g.fillStyle=`rgba(${v},${v-2},${v-6},.35)`;g.fillRect(Math.random()*n,Math.random()*n,2,2);}
      if(pav){g.fillStyle='#b7b2a9';g.fillRect(0,0,n,n);for(let y=0;y<n;y+=32)for(let x=-(y/32%2)*32;x<n;x+=64){const v=168+Math.random()*26|0;g.fillStyle=`rgb(${v},${v-3},${v-9})`;g.fillRect(x+1,y+1,62,30);}for(let i=0;i<2000;i++){g.fillStyle='rgba(60,60,60,.1)';g.fillRect(Math.random()*n,Math.random()*n,1.5,1.5);}return;}
      if(pav){g.strokeStyle='rgba(70,64,58,.35)';g.lineWidth=1.5;for(let y=0;y<n;y+=16){g.beginPath();g.moveTo(0,y);g.lineTo(n,y);g.stroke();}return;}
      g.fillStyle='#e8e8e2';const E=kind==='pl'?0:1;
      if(E){g.fillRect(n*0.07,0,n*0.028,n);g.fillRect(n*0.902,0,n*0.028,n);}   // linee di margine rientrate: resta asfalto oltre la linea
      const dash=(u,a=0,b=0.375)=>{g.fillRect(u*n-n*0.012,a*n,n*0.024,(b-a)*n);};
      // mezzeria secondo il Regolamento del Codice della Strada, art. 138 (v180): in città tipo c, tratto 3 m e intervallo 3 m;
      // fuori città tipo b, 3 m e 4,5 m (texture ripetuta ogni 7,5 m); autostrada tipo a, 4,5 m e 7,5 m (la ripetizione di 12 m)
      if(kind==='r2u'){dash(0.5,0,0.25);dash(0.5,0.5,0.75);}
      if(kind==='r2x')dash(0.5,0,0.4);
      if(kind==='r2')dash(0.5);
      if(kind==='m'){for(let k=1;k<lanes;k++)dash(0.098+(0.804*k/lanes));}});
    t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t;};
  const TEX={pl:roadTex('pl'),r2:roadTex('r2'),r2u:roadTex('r2u'),r2x:(()=>{const t=roadTex('r2x');t.repeat.set(1,12/7.5);return t;})(),r0:roadTex('r0'),pv:roadTex('pv'),m1:roadTex('m',1),m2:roadTex('m',2),m3:roadTex('m',3),m4:roadTex('m',4),r1:roadTex('m',1)};
  const RANK=[9,7,8,7,6,5,4,3,2,1,0];
  const mcache=new Map();window.__roadMats=mcache;
  // (v250) chiavi con strisce dipinte; il loro materiale nasconde le strisce dove il nastro lo chiede (aMk), rimettendo l'asfalto preso fra margine e corsia
  const MARKK=new Set(['r2','r2u','r2x','m1','m2','m3','m4','r1']);
  const markHook=m=>{m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aMk;varying vec3 vMk;').replace('#include <begin_vertex>','#include <begin_vertex>\nvMk=aMk;');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vMk;').replace('#include <map_fragment>',`#include <map_fragment>
      {float k_=vUv.x<0.2?vMk.x:(vUv.x>0.8?vMk.z:vMk.y);if(k_>0.001){vec4 a_=mapTexelToLinear(texture2D(map,vec2(0.165+fract(vUv.x*2.7)*0.05,vUv.y)));float w_=smoothstep(0.06,0.2,dot(texelColor.rgb-a_.rgb,vec3(0.333)));
       diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb/max(texelColor.rgb,vec3(0.001))*a_.rgb,w_*clamp(k_,0.0,1.0));}}`);};m.customProgramCacheKey=()=>'mark1';};
  function roadMat(key,rank){const k=key+rank;if(mcache.has(k))return mcache.get(k);const m=new THREE.MeshStandardMaterial({map:TEX[key],color:key==='pv'?0xc4bfb6:0xffffff,roughness:key==='pv'?0.85:0.92,polygonOffset:true,polygonOffsetFactor:-1-rank*0.5,polygonOffsetUnits:-2-rank*2});if(MARKK.has(key))markHook(m);addRelief(m,key==='pv'?5:3.5,0.55);if(key!=='pv')puddleHook(m);mcache.set(k,m);return m;}
  const FUELP=()=>NW.__fuelP||(NW.__fuelP=(NW.J.lms||[]).filter(l=>l[0]==='fuel').map(l=>[l[1],l[2]]));
  // (v217) imbocchi di aree di servizio, distributori e piazzole: lì il guard rail si apre, così ci si entra in auto
  const ACCR=R=>/^(Area di servizio|Distributore|Piazzola)/.test(R.n||'');
  const ACCP=()=>NW.__accP||(NW.__accP=(()=>{const o=[];NW.roads.forEach(R=>{if(!ACCR(R))return;o.push([R.X[0],R.Z[0]],[R.X[R.N-1],R.Z[R.N-1]]);});FUELP().forEach(f=>o.push(f));return o;})());
  const nearAcc=(x,z,m)=>{for(const p of ACCP())if(Math.abs(p[0]-x)<m&&Math.abs(p[1]-z)<m&&Math.hypot(p[0]-x,p[1]-z)<m)return true;return false;};
  function texKey(R){if(R.c>=9)return 'pv';if(R.c===8)return 'pl';
    const urb=R.__urb??(R.__urb=!!NW.cityAt(R.X[R.N>>1],R.Z[R.N>>1])),two=urb?'r2u':'r2x';
    if(R.c===7)return R.w<6?'r0':two;   // vicoli e strade locali strette: senza mezzeria
    if(R.ref==='CV')return 'm1';if(R.o){const l=R.c===0?Math.max(2,Math.round((R.w-3)/3.6)):R.c===1||R.c===3?1:Math.max(1,Math.round((R.w-1.5)/3.5));return 'm'+Math.min(4,l);}return two;}
  const waterM=new THREE.MeshStandardMaterial({color:0x2e6677,roughness:0.12,metalness:0.05,envMapIntensity:0.55,transparent:true,opacity:0.9});
  // onde: la superficie resta piatta, si muovono le normali (riflessi che corrono); ampiezza per specchio d'acqua: poche nei laghi, tante nel mare
  // ---------- vento: direzione e forza che cambiano lentamente; lieve in città, più forte in campagna e in montagna, forte col temporale ----------
  const WIND=(()=>{const u={value:new THREE.Vector4(1,0,0.4,0)},CA=[];for(let i=0;i<8;i++)CA.push(new THREE.Vector4(0,0,0,0));const uC={value:CA};
    let dir=Math.random()*6.283,tdir=dir,base=0.45,tbase=0.5,nt=0,st=0.4,z=1;
    function update(dt,x,y,zz){nt-=dt;if(nt<=0){nt=50+Math.random()*100;tdir=dir+(Math.random()-0.5)*1.6;tbase=0.25+Math.random()*0.7;}
      dir+=(tdir-dir)*Math.min(1,dt*0.02);base+=(tbase-base)*Math.min(1,dt*0.03);
      const C=NW.cityAt(x,zz),alt=gH(x,zz),zn=(C?0.38:1)*(alt>900?1.5:alt>450?1.2:1)*(WX==='storm'?1.9:WX==='rain'?1.35:1);z+=(zn-z)*Math.min(1,dt*0.3);
      const gust=0.75+0.25*Math.sin(simT*0.21)+0.15*Math.sin(simT*0.53+1.3);st=base*z*gust;u.value.set(Math.cos(dir),Math.sin(dir),st,0);
      // spostamento d'aria: l'auto del giocatore e le 7 auto più vicine che si muovono
      let n=0;const sp=Math.abs(pl.vx||0);CA[n++].set(pl.x,pl.z,sp,2.4);
      if(typeof CARLOD!=='undefined'&&CARLOD.list&&dt>0){const L=[];for(const e of CARLOD.list){if(e.stat||!e.g.parent)continue;const gp=e.g.position,d=Math.hypot(gp.x-x,gp.z-zz);if(d>70)continue;
          const v=e.__px!=null?Math.hypot(gp.x-e.__px,gp.z-e.__pz)/dt:0;e.__px=gp.x;e.__pz=gp.z;if(v>2&&v<60)L.push([d,gp.x,gp.z,v,/bus|truck|camion|tir|van/i.test(e.k||'')?3.4:2.3]);}
        L.sort((a,b)=>a[0]-b[0]);for(const q of L){if(n>=8)break;CA[n++].set(q[1],q[2],q[3],q[4]);}}
      for(;n<8;n++)CA[n].set(1e9,1e9,0,0);}
    const flags=[];
    return {u,uC,flags,update:(dt,x,y,zz)=>{update(dt,x,y,zz);for(let i=flags.length-1;i>=0;i--){const f=flags[i];if(!f.parent){flags.splice(i,1);continue;}let d=-dir-f.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));f.rotation.y+=d*Math.min(1,dt*0.8)+Math.sin(simT*1.7+i)*0.004;}},get s(){return st;},get dir(){return dir;}};})();
  window.__WIND=WIND;
  const WAVT={value:0},WNIGHT={value:0},waveMat=(amp)=>{const m=waterM.clone();m.onBeforeCompile=sh=>{sh.uniforms.uT=WAVT;sh.uniforms.uAmp={value:amp};const SU=skyMat.uniforms;sh.uniforms.wSky=SU.mid;sh.uniforms.wSun=SU.uSun;sh.uniforms.wSunC=SU.uSunC;sh.uniforms.wNight=WNIGHT;
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWp=(modelMatrix*vec4(transformed,1.0)).xyz;');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uT;uniform float uAmp;varying vec3 vWp;uniform vec3 wSky;uniform vec3 wSun;uniform vec3 wSunC;uniform float wNight;\nvec2 wv(vec2 p,vec2 d,float f,float sp){float ph=dot(p,d)*f+uT*sp;return d*cos(ph)*f;}').replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
      {vec2 p=vWp.xz;vec2 g=wv(p,normalize(vec2(1.0,0.35)),0.21,1.7)*0.55+wv(p,normalize(vec2(-0.4,1.0)),0.37,2.3)*0.35+wv(p,normalize(vec2(0.8,-0.7)),0.83,3.1)*0.18+wv(p,normalize(vec2(-0.9,-0.2)),1.9,4.6)*0.07;
       vec3 wn=normalize(vec3(-g.x*uAmp,1.0,-g.y*uAmp));normal=normalize((viewMatrix*vec4(wn,0.0)).xyz);}`).replace('#include <tonemapping_fragment>',`
      /* (v222) riflessi: verso l'orizzonte l'acqua specchia il cielo (Fresnel), e sotto il sole una scia di luce che tremola con le onde */
      {vec3 Vw=normalize(cameraPosition-vWp);vec3 Nw=normalize(inverseTransformDirection(normal,viewMatrix));float fr=pow(1.0-clamp(dot(Nw,Vw),0.0,1.0),4.0);
       gl_FragColor.rgb=mix(gl_FragColor.rgb,wSky*(1.0-0.75*wNight),fr*0.6);vec3 Rw=reflect(-Vw,Nw);float sp=pow(max(dot(Rw,normalize(wSun)),0.0),220.0)+0.25*pow(max(dot(Rw,normalize(wSun)),0.0),40.0);
       gl_FragColor.rgb+=wSunC*sp*1.4*(1.0-wNight);}
      #include <tonemapping_fragment>`);};m.customProgramCacheKey=()=>'wave';return m;};
  NW.waveAmp=L=>/mare/i.test(L.n||'')||L.lv<=0.5?1.0:0.28;
  const riverM=new THREE.MeshStandardMaterial({color:0x3a6170,roughness:0.15,metalness:0.1,envMapIntensity:1,polygonOffset:true,polygonOffsetFactor:-0.5,polygonOffsetUnits:-1});
  const portM=mat(0xb5b0a4,{roughness:0.85}),concM=mat(0x9a968e,{roughness:0.9,side:THREE.DoubleSide}),deckM=mat(0x77756f,{roughness:0.92,side:THREE.DoubleSide}),tunM=new THREE.MeshStandardMaterial({color:0x4a4846,roughness:0.95,side:THREE.DoubleSide}),lampM=new THREE.MeshBasicMaterial({color:0xffe2a0});
  const railM=new THREE.MeshStandardMaterial({color:0xaeb3b8,metalness:0.6,roughness:0.4,side:THREE.DoubleSide});
  const cortM=new THREE.MeshStandardMaterial({color:0x6e4630,metalness:0.35,roughness:0.75,side:THREE.DoubleSide});   // guard rail in acciaio corten (bruno ruggine), tipico delle strade di montagna
  // banchina (terra che sfuma nel prato) e ciuffo d'erba alta: due quadrati incrociati con fili disegnati, che spariscono dolcemente oltre i 200 m
  const VERGE=(()=>{const m=new THREE.MeshStandardMaterial({vertexColors:true,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
    m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float va;varying float vA;').replace('#include <begin_vertex>','#include <begin_vertex>\nvA=va;');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vA;').replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.a*=vA;');};m.customProgramCacheKey=()=>'verge1';
    const tex=canvasTex(256,(g,n)=>{g.clearRect(0,0,n,n);for(let i=0;i<150;i++){const x=n*0.5+(Math.random()-0.5)*n*0.7*Math.random(),h=n*(0.3+Math.random()*0.66),bend=(x-n/2)*0.8+(Math.random()-0.5)*n*0.2,w=1.2+Math.random()*2.2;
        const c=[[120,148,62],[146,166,74],[176,176,96],[104,134,56],[190,182,110]][i%5];g.strokeStyle=`rgb(${c[0]},${c[1]},${c[2]})`;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(x,n);g.quadraticCurveTo(x+bend*0.3,n-h*0.6,x+bend,n-h);g.stroke();}});
    tex.wrapS=tex.wrapT=THREE.ClampToEdgeWrapping;
    const tm=new THREE.MeshStandardMaterial({map:tex,alphaTest:0.4,side:THREE.DoubleSide,roughness:1});tm.alphaToCoverage=true;
    tm.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <project_vertex>',`vec4 wpT=modelMatrix*instanceMatrix*vec4(transformed,1.0);float dT=distance(wpT.xz,cameraPosition.xz);transformed*=1.0-smoothstep(150.0,210.0,dT);
      #include <project_vertex>`);};tm.customProgramCacheKey=()=>'tuft1';
    const q=(r)=>{const g=new THREE.PlaneGeometry(1.1,0.9);g.translate(0,0.45,0);g.rotateY(r);return g;};
    const A=q(0),B=q(Math.PI/2),g=new THREE.BufferGeometry();['position','normal','uv'].forEach(k=>{const a=A.attributes[k],b=B.attributes[k],arr=new Float32Array(a.array.length+b.array.length);arr.set(a.array);arr.set(b.array,a.array.length);g.setAttribute(k,new THREE.BufferAttribute(arr,a.itemSize));});
    const ia=[...A.index.array],nA=A.attributes.position.count;g.setIndex(ia.concat([...B.index.array].map(v=>v+nA)));
    // pietre del muretto: file irregolari di sassi grigio-bruni, muschio in basso
    const wt=canvasTex(512,(g,n)=>{g.fillStyle='#5b574c';g.fillRect(0,0,n,n);let y=0;while(y<n){const rh=18+Math.random()*22;let x=-Math.random()*30;while(x<n){const w=24+Math.random()*46,c=90+Math.random()*60|0,t=Math.random()*14;
        g.fillStyle=`rgb(${c+t|0},${c+t*0.6|0},${c-8|0})`;g.beginPath();g.ellipse(x+w/2,y+rh/2,w/2-1.5,rh/2-1.5,(Math.random()-0.5)*0.25,0,7);g.fill();g.fillStyle='rgba(255,255,255,.08)';g.beginPath();g.ellipse(x+w/2-2,y+rh/2-3,w/3,rh/5,0,0,7);g.fill();x+=w;}y+=rh;}
      const gr=g.createLinearGradient(0,0,0,n);gr.addColorStop(0,'rgba(60,80,30,0)');gr.addColorStop(0.75,'rgba(60,80,30,0)');gr.addColorStop(1,'rgba(70,95,35,.55)');g.fillStyle=gr;g.fillRect(0,0,n,n);});
    const wm=new THREE.MeshStandardMaterial({map:wt,roughness:0.95});
    // cartello di curva: pannello bianco con frecce nere (una versione per lato) su paletto grigio
    const chev=dir=>{const t=canvasTex(256,(g,n)=>{g.fillStyle='#f4f4f0';g.fillRect(0,0,n,n);g.fillStyle='#111';for(let k=0;k<2;k++){const x0=n*(0.12+k*0.38);g.beginPath();
        if(dir>0){g.moveTo(x0,n*0.12);g.lineTo(x0+n*0.22,n*0.5);g.lineTo(x0,n*0.88);g.lineTo(x0+n*0.13,n*0.88);g.lineTo(x0+n*0.35,n*0.5);g.lineTo(x0+n*0.13,n*0.12);}
        else{const xr=n-x0;g.moveTo(xr,n*0.12);g.lineTo(xr-n*0.22,n*0.5);g.lineTo(xr,n*0.88);g.lineTo(xr-n*0.13,n*0.88);g.lineTo(xr-n*0.35,n*0.5);g.lineTo(xr-n*0.13,n*0.12);}g.fill();}
        g.strokeStyle='#999';g.lineWidth=6;g.strokeRect(3,3,n-6,n-6);});return new THREE.MeshStandardMaterial({map:t,roughness:0.6,side:THREE.FrontSide,emissive:0xffffff,emissiveMap:t,emissiveIntensity:0.12});};
    const cg=(()=>{const P=new THREE.PlaneGeometry(0.62,0.5);P.translate(0,1.15,0);const S=new THREE.BoxGeometry(0.06,1.4,0.06);S.translate(0,0.7,-0.04);
      const out=new THREE.BufferGeometry(),pa=[P,S].map(x=>x.toNonIndexed());['position','normal','uv'].forEach(k=>{const arr=new Float32Array(pa[0].attributes[k].array.length+pa[1].attributes[k].array.length);arr.set(pa[0].attributes[k].array);arr.set(pa[1].attributes[k].array,pa[0].attributes[k].array.length);out.setAttribute(k,new THREE.BufferAttribute(arr,pa[0].attributes[k].itemSize));});
      out.addGroup(0,pa[0].attributes.position.count,0);out.addGroup(pa[0].attributes.position.count,pa[1].attributes.position.count,1);return out;})();
    const postM=new THREE.MeshStandardMaterial({color:0x8a8d90,roughness:0.6});
    const ch={g:cg,m:[[chev(1),postM],[chev(-1),postM]]};
    return{m,tm,g,wm,ch};})();
  // delineatore: paletto bianco con fascia nera e catadiottro (arancio a destra, bianco a sinistra); montante del guardrail
  const DELG=(()=>{const box=(w,h,d,y,c,x=0)=>{const g=new THREE.BoxGeometry(w,h,d).toNonIndexed();g.translate(x,y,0);const n=g.attributes.position.count,C=new Float32Array(n*3),col=new THREE.Color(c);for(let i=0;i<n;i++){C[i*3]=col.r;C[i*3+1]=col.g;C[i*3+2]=col.b;}g.setAttribute('color',new THREE.BufferAttribute(C,3));return g;};
    const merge=L=>{const P=[],N=[],C=[];L.forEach(g=>{P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);C.push(...g.attributes.color.array);});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));return g;};
    const O=0xff6a10,Wt=0xf4f4f4,mk=(a,b)=>merge([box(0.1,1.05,0.12,0.52,0xeeeeea),box(0.105,0.2,0.125,0.86,0x161616),box(0.012,0.1,0.08,0.86,a,-0.056),box(0.012,0.1,0.08,0.86,b,0.056)]);
    return{r:mk(O,Wt),l:mk(Wt,O),p:(()=>{const g=new THREE.BoxGeometry(0.12,0.85,0.08);g.translate(0,0.42,0);return g;})(),m:new THREE.MeshLambertMaterial({vertexColors:true})};})();
  const facTex=canvasTex(128,(g,n)=>{g.fillStyle='#fff';g.fillRect(0,0,n,n);for(let y=0;y<2;y++)for(let x=0;x<2;x++){g.fillStyle='rgba(60,50,40,.18)';g.fillRect(x*64+14,y*64+12,36,44);g.fillStyle='#3d4650';g.fillRect(x*64+18,y*64+16,28,36);g.fillStyle='rgba(120,90,60,.55)';g.fillRect(x*64+12,y*64+14,5,40);g.fillRect(x*64+47,y*64+14,5,40);}
    g.fillStyle='rgba(0,0,0,.07)';g.fillRect(0,60,n,4);g.fillRect(0,124,n,4);});
  facTex.wrapS=facTex.wrapT=THREE.RepeatWrapping;facTex.anisotropy=4;
  const bldM=addRelief(new THREE.MeshStandardMaterial({map:facTex,vertexColors:true,roughness:0.88,side:THREE.DoubleSide}),4,0.8);
  // facciate per tipo di edificio: ogni tessera = 2 finestre (7 m) x 2 piani (6,4 m); il piano terra dei palazzi ha i negozi
  const FAC=(()=>{const N=256,C=128;const win=(g,x,y,w,h,frame)=>{if(frame){g.fillStyle=frame;g.fillRect(x-5,y-5,w+10,h+9);}glassWin(g,x,y,w,h);};
    const T=(draw,size)=>{const sz=size||N,k=CFG.facX===false?1:2;const t=canvasTex(sz*k,(g,n)=>{g.scale(k,k);draw(g,sz);});paintStrokes(t.image);t.needsUpdate=true;t.anisotropy=8;return t;};
    if(PAINT)[fTex,fTexB,fTexC].forEach(t=>{if(t&&t.image){paintStrokes(t.image);t.needsUpdate=true;}});   // disegnate al doppio della risoluzione: finestre e cornici nitide
    const dirt=(g,n,a)=>{for(let i=0;i<900;i++){g.fillStyle=`rgba(70,60,50,${Math.random()*a})`;g.fillRect(Math.random()*n,Math.random()*n,2,3);}};
    const hist=T((g,n)=>{g.fillStyle='#fff';g.fillRect(0,0,n,n);dirt(g,n,0.05);for(let r=0;r<2;r++)for(let c=0;c<2;c++){const x=c*C,y=r*C;
        g.fillStyle='rgba(0,0,0,.10)';g.fillRect(x,y+C-10,C,6);g.fillStyle='rgba(255,255,255,.35)';g.fillRect(x,y+C-14,C,4);
        win(g,x+44,y+30,40,64,'#f2ede2');g.fillStyle='#ece6da';g.fillRect(x+38,y+96,52,7);g.fillRect(x+38,y+18,52,8);
        const sh=['#3f5a3c','#4b6345','#6b4a32'][(r+c)%3==0?2:0];g.fillStyle=sh;g.fillRect(x+22,y+30,18,64);g.fillRect(x+88,y+30,18,64);g.fillStyle='rgba(0,0,0,.22)';for(let k=0;k<64;k+=5){g.fillRect(x+22,y+30+k,18,1.5);g.fillRect(x+88,y+30+k,18,1.5);}}});
    const mod=T((g,n)=>{g.fillStyle='#fff';g.fillRect(0,0,n,n);dirt(g,n,0.03);for(let r=0;r<2;r++)for(let c=0;c<2;c++){const x=c*C,y=r*C;
        win(g,x+18,y+22,92,70,null);g.fillStyle='#d9d6cf';g.fillRect(x,y+96,C,12);g.fillStyle='rgba(60,64,70,.75)';g.fillRect(x,y+76,C,3);for(let k=4;k<C;k+=9)g.fillRect(x+k,y+76,2,20);
        g.fillStyle='rgba(0,0,0,.12)';g.fillRect(x,y+108,C,5);g.fillStyle='rgba(190,120,70,.55)';if((r+c)%2)g.fillRect(x+18,y+22,92,30);}});
    const off=T((g,n)=>{const gr=g.createLinearGradient(0,0,n,n);gr.addColorStop(0,'#5d7180');gr.addColorStop(0.5,'#8aa0ae');gr.addColorStop(1,'#4f6270');g.fillStyle=gr;g.fillRect(0,0,n,n);
        g.fillStyle='rgba(255,255,255,.12)';for(let i=0;i<6;i++)g.fillRect(Math.random()*n,0,30,n);g.fillStyle='#c9ced2';for(let x=0;x<n;x+=32)g.fillRect(x,0,3,n);for(let y=0;y<n;y+=C/2)g.fillRect(0,y,n,4);g.fillStyle='rgba(30,40,50,.35)';for(let y=0;y<n;y+=C/2)g.fillRect(0,y+4,n,10);});
    const ind=T((g,n)=>{g.fillStyle='#fff';g.fillRect(0,0,n,n);for(let x=0;x<n;x+=8){g.fillStyle='rgba(0,0,0,.10)';g.fillRect(x,0,3,n);g.fillStyle='rgba(255,255,255,.4)';g.fillRect(x+4,0,2,n);}
        g.fillStyle='rgba(60,70,80,.85)';g.fillRect(0,18,n,22);g.fillStyle='rgba(220,225,230,.6)';for(let x=0;x<n;x+=32)g.fillRect(x,18,3,22);g.fillStyle='rgba(0,0,0,.08)';g.fillRect(0,n-12,n,12);});
    const low=T((g,n)=>{g.fillStyle='#fff';g.fillRect(0,0,n,n);dirt(g,n,0.06);for(let c=0;c<2;c++){const x=c*C;g.fillStyle='#8d8f91';g.fillRect(x+20,n-110,88,110);g.fillStyle='rgba(0,0,0,.25)';for(let k=0;k<110;k+=7)g.fillRect(x+20,n-110+k,88,2);}g.fillStyle='rgba(0,0,0,.1)';g.fillRect(0,0,n,10);});
    const shop=T((g,n)=>{g.fillStyle='#fff';g.fillRect(0,0,n,n);dirt(g,n,0.08);g.fillStyle='#8a8378';g.fillRect(0,n-14,n,14);
        for(let c=0;c<2;c++){const x=c*C;const sg=['#7a2a22','#1f3c5a','#2f4b2f','#5b4a2a','#333'][(Math.random()*5)|0];g.fillStyle=sg;g.fillRect(x+10,n-212,108,26);g.fillStyle='rgba(255,255,255,.75)';g.fillRect(x+24,n-203,60,7);
          win(g,x+14,n-176,100,150,'#4a4540');g.fillStyle='rgba(255,235,190,.18)';g.fillRect(x+16,n-120,96,90);}});
    // invecchiamento dei muri, uguale per tutte le facciate ma mai ripetuto: macchie di sporco, colature sotto i cornicioni, intonaco scrostato, ruggine sulle lamiere
    // (calcolato sulla posizione nel mondo, così due palazzi vicini non hanno le stesse macchie)
    const GRIME=(()=>{const t=canvasTex(512,(g,n)=>{const W=(fn)=>{for(const ox of[-n,0,n])for(const oy of[-n,0,n])fn(ox,oy);};g.fillStyle='#000';g.fillRect(0,0,n,n);
        g.globalCompositeOperation='lighter';
        for(let i=0;i<70;i++){const x=Math.random()*n,y=Math.random()*n,r=20+Math.random()*90,a=0.05+Math.random()*0.16;W((ox,oy)=>{const gr=g.createRadialGradient(x+ox,y+oy,1,x+ox,y+oy,r);gr.addColorStop(0,`rgba(255,0,0,${a})`);gr.addColorStop(1,'rgba(255,0,0,0)');g.fillStyle=gr;g.fillRect(x+ox-r,y+oy-r,2*r,2*r);});}
        for(let i=0;i<160;i++){const x=Math.random()*n,y=Math.random()*n,l=30+Math.random()*200,w=1+Math.random()*5,a=0.12+Math.random()*0.4;W((ox,oy)=>{const gr=g.createLinearGradient(0,y+oy,0,y+oy+l);gr.addColorStop(0,`rgba(0,255,0,${a})`);gr.addColorStop(1,'rgba(0,255,0,0)');g.fillStyle=gr;g.fillRect(x+ox,y+oy,w,l);});}
        for(let i=0;i<26;i++){const cx=Math.random()*n,cy=Math.random()*n,R=6+Math.random()*26;const P=[];for(let k=0;k<14;k++){const a=k/14*6.283,rr=R*(0.45+Math.random()*0.75);P.push([Math.cos(a)*rr*1.4,Math.sin(a)*rr]);}
          W((ox,oy)=>{g.fillStyle='rgba(0,0,255,1)';g.beginPath();P.forEach(([px,py],k)=>k?g.lineTo(cx+ox+px,cy+oy+py):g.moveTo(cx+ox+px,cy+oy+py));g.closePath();g.fill();});}
        g.globalCompositeOperation='source-over';});t.encoding=THREE.LinearEncoding;t.anisotropy=4;return t;})();
    const weather=(m,o)=>{if(PAINT)o=Object.assign({},o,{dirt:(o.dirt||0)*0.35,rust:0,peel:(o.peel||0)*0.35});   // stile dipinto: muri vissuti ma puliti, niente ruggine
      m.onBeforeCompile=sh=>{sh.uniforms.grimeMap={value:GRIME};
        sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vGWP;varying vec3 vGWN;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvGWP=(modelMatrix*vec4(transformed,1.0)).xyz;vGWN=normalize(mat3(modelMatrix)*objectNormal);');
        sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D grimeMap;varying vec3 vGWP;varying vec3 vGWN;')
          /* (v239) finestre incassate: dove la texture ha un vano scuro (vetro, persiane, portoni) il muro sopra e a sinistra fa ombra dentro il vano,
             e la spalla sotto prende luce; tutto ricavato dalla texture stessa, per ogni tipo di facciata */
          .replace('#include <map_pars_fragment>','#include <map_pars_fragment>\nfloat wRc(vec2 q){float l=dot(mapTexelToLinear(texture2D(map,q)).rgb,vec3(0.3,0.59,0.11));return 1.0-smoothstep(0.05,0.13,l);}')
          .replace('#include <map_fragment>',`#include <map_fragment>
          {float al=abs(vGWN.x)>abs(vGWN.z)?vGWP.z:vGWP.x;if(abs(vGWN.y)<0.6){
            {float w0=wRc(vUv),wt=wRc(vUv+vec2(0.0,0.024)),wt2=wRc(vUv+vec2(0.0,0.012)),ws=wRc(vUv+vec2(-0.016,0.0)),wb=wRc(vUv+vec2(0.0,-0.018));
             float sh=w0*((1.0-wt)*0.32+(1.0-wt2)*0.3+(1.0-ws)*0.3);diffuseColor.rgb*=1.0-min(sh,0.62);diffuseColor.rgb*=1.0+(1.0-w0)*wb*0.16;}
            float lum=dot(texelColor.rgb,vec3(0.3,0.59,0.11)),wall=smoothstep(0.25,0.55,lum);
            vec4 g1=texture2D(grimeMap,vec2(al*0.031,vGWP.y*0.031)),g2=texture2D(grimeMap,vec2(al*0.083+0.31,vGWP.y*0.011+0.57)),g3=texture2D(grimeMap,vec2(al*0.11+0.71,vGWP.y*0.11+0.13));
            float d=clamp(g1.r*0.75+g2.g*0.7,0.0,1.0)*${o.dirt.toFixed(2)}*(0.45+0.55*wall);
            diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(0.62,0.58,0.52),d);
            ${o.rust?`diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.36,0.2,0.1),g2.g*${o.rust.toFixed(2)});`:''}
            ${o.peel?`float pm=smoothstep(0.5,0.56,g3.b)*smoothstep(0.5,0.75,lum)*smoothstep(0.12,0.3,texture2D(grimeMap,vec2(al*0.009+0.2,vGWP.y*0.009+0.4)).r)*0.65*${o.peel.toFixed(2)};diffuseColor.rgb=mix(diffuseColor.rgb,${o.brickU?'vec3(0.62,0.44,0.36)':'vec3(0.74,0.72,0.68)'}*(0.8+0.3*g1.r),pm);`:''}}}`);};
      m.customProgramCacheKey=()=>'weather'+JSON.stringify(o);return m;};
    const mk=(t,ex,wo)=>weather(addRelief(new THREE.MeshStandardMaterial(Object.assign({map:t,vertexColors:true,roughness:0.85,side:THREE.DoubleSide},ex||{})),4,0.8),wo||{dirt:0.4,peel:0.6});
    // chalet di legno: assi orizzontali, finestre piccole con persiane e balcone
    const chal=T((g,n)=>{g.fillStyle='#a87a4f';g.fillRect(0,0,n,n);for(let y=0;y<n;y+=10){g.fillStyle=`rgb(${150+Math.random()*30|0},${100+Math.random()*24|0},${60+Math.random()*14|0})`;g.fillRect(0,y,n,8);g.fillStyle='rgba(40,25,10,.45)';g.fillRect(0,y+8,n,2);}
        for(let r=0;r<2;r++)for(let c=0;c<2;c++){const x=c*C,y=r*C;win(g,x+46,y+34,36,44,'#f3eee4');g.fillStyle='#5a3a22';g.fillRect(x+28,y+34,16,44);g.fillRect(x+84,y+34,16,44);
          if(r===0){g.fillStyle='#6b4527';g.fillRect(x,y+96,C,8);for(let k=2;k<C;k+=8)g.fillRect(x+k,y+80,3,18);g.fillRect(x,y+78,C,4);}
          g.fillStyle='#d24a3a';for(let k=0;k<4;k++){g.beginPath();g.arc(x+50+k*8,y+80,4,0,7);g.fill();}}});
    // pietra del borgo medievale
    const stn=T((g,n)=>{g.fillStyle='#b9ad98';g.fillRect(0,0,n,n);for(let y=0;y<n;y+=14)for(let x=-(y/14%2)*14;x<n;x+=28){const v=150+Math.random()*50|0;g.fillStyle=`rgb(${v},${v-8},${v-20})`;g.fillRect(x+1,y+1,26,12);}
        for(let r=0;r<2;r++)for(let c=0;c<2;c++){const x=c*C,y=r*C;g.fillStyle='#d9cfbd';g.beginPath();g.moveTo(x+46,y+92);g.lineTo(x+46,y+46);g.quadraticCurveTo(x+64,y+24,x+82,y+46);g.lineTo(x+82,y+92);g.fill();
          g.fillStyle='#2c3238';g.beginPath();g.moveTo(x+50,y+90);g.lineTo(x+50,y+48);g.quadraticCurveTo(x+64,y+30,x+78,y+48);g.lineTo(x+78,y+90);g.fill();g.fillStyle='#6a4a30';g.fillRect(x+36,y+48,12,42);g.fillRect(x+80,y+48,12,42);}});
    const mkB=(t,wo)=>weather(addRelief(new THREE.MeshStandardMaterial({map:t,vertexColors:true,roughness:0.85,side:THREE.DoubleSide}),4,0.8),wo||{dirt:0.4,peel:0.5});
    // [materiale, metri per ripetizione in larghezza, in altezza]
    const base=[[mkB(fTex),12,12],[mkB(fTexB),12,12],[mk(off,{roughness:0.25,metalness:0.35,envMapIntensity:1.3},{dirt:0.12}),7,6.4],[mk(ind,{roughness:0.7},{dirt:0.5,rust:0.35}),7,0],[mkB(fTexC,{dirt:0.4,peel:0.6,brickU:1}),12,12],[mk(low,null,{dirt:0.55,rust:0.2,peel:0.4}),7,0],[mk(shop,null,{dirt:0.45,peel:0.6}),7,6.4],
      [mk(chal,null,{dirt:0.3}),7,6.4],[mk(hist,null,{dirt:0.45,peel:0.8,brickU:1}),7,6.4],[mk(mod,null,{dirt:0.35,peel:0.35}),7,6.4],[mk(stn,null,{dirt:0.4}),7,6.4]];
    // pacchetto HD: facciate fotografiche (palazzoni, condomini, case di mattoni) e finestre dipinte su pietra, intonaco e mattoni veri
    const I=window.HDON&&window.HDIMG||{};if(false&&CFG.photoFac&&I.blocchi1&&I.pietra&&I.intonaco&&I.mattoni){
      const ph=(img)=>T((g,n)=>g.drawImage(img,0,0,n,n),512),mul=(img,over)=>T((g,n)=>{g.drawImage(img,0,0,n,n);g.globalCompositeOperation='multiply';g.drawImage(over.image,0,0,n,n);g.globalCompositeOperation='source-over';},512);
      base.push([mk(ph(I.blocchi1)),24,30],[mk(ph(I.condominio)),20,24],[mk(ph(I.facciate)),16,13],[mk(mul(I.pietra,hist)),7,6.4],[mk(mul(I.intonaco,hist)),7,6.4],[mk(mul(I.mattoni,mod)),7,6.4],
        [mk(ph(I.blocchi2)),24,30],[mk(ph(I.blocchi3)),24,30],[mk(mul(I.pietra,stn)),7,6.4],
        [mk(mul(I.mattoni,ind),{roughness:0.8}),7,0],[mk(mul(I.intonaco,mod)),7,6.4],[mk(mul(I.intonaco,shop)),7,6.4]);}
    // palazzo abbandonato: intonaco scrostato e colato, finestre murate, assi inchiodate, vetri rotti, scritte in basso
    const der=T((g,n)=>{g.fillStyle='#fff';g.fillRect(0,0,n,n);dirt(g,n,0.16);
        for(let i=0;i<14;i++){const x=Math.random()*n,y=Math.random()*n,r=10+Math.random()*30,gr=g.createRadialGradient(x,y,1,x,y,r);gr.addColorStop(0,`rgba(${110+Math.random()*30|0},${100+Math.random()*20|0},88,${0.12+Math.random()*0.12})`);gr.addColorStop(1,'rgba(110,100,88,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);}
        for(let i=0;i<40;i++){const x=Math.random()*n,y=Math.random()*n;g.fillStyle=`rgba(40,35,30,${0.06+Math.random()*0.1})`;g.fillRect(x,y,1.5+Math.random()*2,20+Math.random()*60);}
        for(let r=0;r<2;r++)for(let c=0;c<2;c++){const x=c*C,y=r*C,v=(r*2+c+((Math.random()*4)|0))%4,wx=x+42,wy=y+28,ww=44,wh=66;
          g.fillStyle='#d8d2c6';g.fillRect(wx-6,wy+wh,ww+12,6);
          if(v===0){g.fillStyle='#8f877a';g.fillRect(wx,wy,ww,wh);for(let yy=0;yy<wh;yy+=8)for(let xx=-((yy/8)%2)*7;xx<ww;xx+=14){g.fillStyle=`rgb(${125+Math.random()*30|0},${118+Math.random()*25|0},${108+Math.random()*20|0})`;g.fillRect(wx+Math.max(0,xx)+1,wy+yy+1,Math.min(12,ww-Math.max(0,xx)-1),6);}}
          else if(v===1){g.fillStyle='#1d1f22';g.fillRect(wx,wy,ww,wh);for(let k=0;k<5;k++){g.save();g.translate(wx+ww/2,wy+8+k*13);g.rotate((Math.random()-0.5)*0.25);g.fillStyle=`rgb(${120+Math.random()*30|0},${88+Math.random()*20|0},${55+Math.random()*15|0})`;g.fillRect(-ww/2-4,-5,ww+8,10);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(-ww/2-4,4,ww+8,1.5);g.restore();}}
          else if(v===2){g.fillStyle='#16181b';g.fillRect(wx,wy,ww,wh);g.fillStyle='rgba(170,190,200,.55)';for(let k=0;k<4;k++){g.beginPath();g.moveTo(wx+Math.random()*ww,wy);g.lineTo(wx+Math.random()*ww,wy+Math.random()*wh*0.6);g.lineTo(wx+Math.random()*ww,wy);g.fill();}g.fillStyle='#e6e0d4';g.fillRect(wx+ww/2-1.5,wy,3,wh);g.fillRect(wx,wy+wh*0.45,ww,3);}
          else{g.fillStyle='#202224';g.fillRect(wx,wy,ww,wh);g.fillStyle='#6b5a44';g.save();g.translate(wx+ww,wy+4);g.rotate(0.22);g.fillRect(0,0,16,wh-6);g.restore();g.fillRect(wx-16,wy,16,wh);g.fillStyle='rgba(0,0,0,.3)';for(let k=0;k<wh;k+=5)g.fillRect(wx-16,wy+k,16,1.5);}}
        for(let r=0;r<2;r++)for(let c=0;c<2;c++){const x=c*C+42,y=r*C+100;for(let k=0;k<6;k++){g.fillStyle=`rgba(50,42,34,${0.08+Math.random()*0.1})`;g.fillRect(x+Math.random()*44,y,1.5+Math.random()*2,10+Math.random()*24);}}
        g.canvas.__w=[[-9,-9,1,1]];});
    base.push([mkB(der),7,6.4]);
    return base;})();
  const FAC_DER=FAC.length-1,FAC_N=11,FAC_HD=FAC.length-1>FAC_N;
   // (v240) dove stanno le finestre in ogni texture di facciata (glassWin le registra mentre le disegna): servono per le cornici in rilievo (14e)
   window.__facWin=FAC.map(f=>{const im=f&&f[0]&&f[0].map&&f[0].map.image;if(!im||!im.__w||!im.width)return null;const W=im.width,H=im.height;
     // i vetri a più ante si fondono in una finestra sola; i doppioni (texture ridisegnate) si scartano
     const R=[];for(const[x,y,w,h]of im.__w){let r=[x,y,x+w,y+h],hit=true;while(hit){hit=false;for(let i=R.length-1;i>=0;i--){const q=R[i];if(r[0]<q[2]+3&&r[2]>q[0]-3&&r[1]<q[3]+3&&r[3]>q[1]-3){r=[Math.min(r[0],q[0]),Math.min(r[1],q[1]),Math.max(r[2],q[2]),Math.max(r[3],q[3])];R.splice(i,1);hit=true;}}}R.push(r);}
     return R.filter(r=>r[2]-r[0]>W*0.06&&r[3]-r[1]>H*0.08&&r[2]-r[0]<W*0.48).map(r=>[(r[0]+r[2])/2/W,1-(r[1]+r[3])/2/H,(r[2]-r[0])/W,(r[3]-r[1])/H]);});
  // (v213) tavolozza per città: ogni posto si riconosce dai colori (pastelli liguri al mare, pietra al borgo, ocra e rosso a Collebruna, bianchi e legno in montagna)
  const CPAL={porto:[0xf2c6a0,0xe8a07a,0xf3d98c,0xd9877a,0xa8c8c0,0xb8cfe0,0xf2e6d0,0xe0b070,0xe8b0a8,0xc9dcc0],lido:[0xf3d98c,0xf2c6a0,0xb8cfe0,0xf2e6d0,0xa8c8c0,0xe8b0a8,0xfae8b8,0xd9e6ea],
    borgo:[0xd8c7a6,0xc9b18a,0xb89a74,0xc98a6a,0xe2d4b8,0xa88a6a,0xd2b48c],arte:[0xd9a05a,0xc4703e,0xe0b46c,0xb8543c,0xe8c890,0xd08850,0xa85c38,0xe6c9a0],
    alpino:[0xf0ece2,0xe6dcc8,0xd8c8aa,0xc8b89a,0xe8e0d0,0xd6cbb6],alp:[0xf0ece2,0xe6dcc8,0xd8c8aa,0xe8e0d0],capitale:[0xe8dcc4,0xd8c4a0,0xcfc8bc,0xe3c590,0xd59a78,0xbfcad0,0xc98a6a,0xefe3c8],
    industria:[0xb8b2a6,0x9c4c34,0xa85c38,0xcfcac2,0xb9a48a,0xc7b07a],lago:[0xf0dc9c,0xefe3c8,0xe8b49a,0xc9d3b0,0xf2efe8,0xe4a8a0,0xdcc8a8],lago2:[0xf0dc9c,0xefe3c8,0xe8b49a,0xc9d3b0,0xf2efe8,0xe4a8a0],
    terme:[0xf2efe8,0xefe3c8,0xe4a8a0,0xc9d3b0,0xf0dc9c,0xd8e0e4]};
  // quale facciata dare a un palazzo, secondo il carattere della città (solo col pacchetto HD)
  // 11 palazzoni · 12 condomini · 13 case di mattoni (porto) · 14 pietra · 15 intonaco storico · 16 mattoni · 17-18 palazzoni · 19 pietra antica
  // 20 capannoni in mattoni · 21 intonaco moderno · 22 negozi su intonaco. Restano come prima solo uffici di vetro, tettoie basse e baite di legno.
  const hdKind=(k,st,h,bi)=>{const r=hsh(bi,13),gen=k<2||k===4||k===9;if(k===2||k===5||k===7)return k;if(k===6)return 22;if(k===3)return 20;
    if(st==='industria'){if(gen)return h>14?(r<0.4?11:r<0.7?17:18):(r<0.6?16:21);if(k===8)return 16;return 19;}
    if(st==='capitale'){if(gen)return h>20?(r<0.55?12:r<0.8?17:11):(r<0.7?21:16);if(k===8)return 15;return 19;}
    if(st==='porto'){if(gen||k===8)return h<22?(r<0.6?13:r<0.8?16:21):(r<0.5?11:12);return 19;}
    if(st==='arte'||st==='borgo'||st==='terme'){if(k===10)return 19;if(k===8)return r<0.5?14:15;return r<0.35?14:r<0.85?15:21;}
    if(st==='alpino'){if(k===10||k===8)return r<0.6?19:14;return r<0.5?14:21;}
    if(st==='lido'||st==='lago'||st==='lago2'||st==='paese'){if(k===8)return 15;if(k===10)return 19;return r<0.65?21:r<0.85?15:16;}
    if(k===8)return 15;if(k===10)return 19;return h>24?(r<0.5?12:17):(r<0.7?21:16);};
  // loghi di grandi aziende inventate per i grattacieli (atlante 2×4)
  const LOGO=(()=>{const B=[['VALCOM','#0a4fa8','#fff',0],['NORDIA','#0d5c3f','#fff',1,'BANCA'],['ORBIS','#111','#ffb400',2],['AltaEnergia','#e8f3ff','#e2421b',3],['KRONO','#5b1d8c','#fff',4],['VELIA','#b0122b','#fff',5,'ASSICURAZIONI'],['lumina','#0b0f1a','#4de0ff',6],['FERRO & CO','#2a2a2a','#e8e2d4',7]];
    const t=canvasTex(1024,(g,n)=>{const W=512,H=256;B.forEach(([nm,bg,fg,ic,sub],i)=>{const x0=(i%2)*W,y0=((i/2)|0)*H;g.fillStyle=bg;g.fillRect(x0+6,y0+6,W-12,H-12);g.fillStyle=fg;g.strokeStyle=fg;g.lineWidth=10;const cx=x0+110,cy=y0+H/2;
      if(ic===0){g.beginPath();g.moveTo(cx-50,cy-45);g.lineTo(cx,cy+50);g.lineTo(cx+50,cy-45);g.stroke();}else if(ic===1){g.beginPath();g.moveTo(cx-55,cy+45);g.lineTo(cx,cy-50);g.lineTo(cx+55,cy+45);g.closePath();g.fill();}
      else if(ic===2){g.beginPath();g.arc(cx,cy,48,0,7);g.stroke();g.beginPath();g.ellipse(cx,cy,70,18,-0.4,0,7);g.stroke();}else if(ic===3){for(let k=0;k<3;k++){g.beginPath();g.arc(cx,cy+30,20+k*22,Math.PI,2*Math.PI);g.stroke();}}
      else if(ic===4){g.beginPath();g.arc(cx,cy,50,0,7);g.stroke();g.beginPath();g.moveTo(cx,cy);g.lineTo(cx,cy-36);g.moveTo(cx,cy);g.lineTo(cx+26,cy+10);g.stroke();}else if(ic===5){g.beginPath();g.moveTo(cx,cy-55);g.bezierCurveTo(cx+60,cy-40,cx+50,cy+30,cx,cy+55);g.bezierCurveTo(cx-50,cy+30,cx-60,cy-40,cx,cy-55);g.fill();}
      else if(ic===6){g.beginPath();for(let k=0;k<5;k++){const a=k/5*Math.PI*2-Math.PI/2;g.moveTo(cx,cy);g.lineTo(cx+Math.cos(a)*55,cy+Math.sin(a)*55);}g.stroke();}else{g.fillRect(cx-45,cy-45,35,90);g.fillRect(cx+10,cy-45,35,90);}
      g.textAlign='left';g.textBaseline='middle';let s=92;const f=i%3===0?"bold {s}px 'Bebas Neue',Impact,Arial":i%3===1?"bold {s}px 'Oswald',Arial":"{s}px 'Playfair Display',Georgia,serif";g.font=f.replace('{s}',s);while(g.measureText(nm).width>300&&s>30){s-=2;g.font=f.replace('{s}',s);}
      g.fillText(nm,x0+190,cy-(sub?14:0));if(sub){g.font="bold 26px 'Oswald',Arial";g.fillText(sub,x0+194,cy+46);}});});
    const m=new THREE.MeshStandardMaterial({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:0,roughness:0.5,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});return m;})();
  // gallerie: tre stili di rivestimento (righe dell'atlante): piastrelle bianche con fascia blu, piastrelle gialle, cemento grezzo
  const TUNW=(()=>{const t=canvasTex(512,(g,n)=>{const H=n/3;for(let r=0;r<3;r++){const y0=r*H,band=H*0.8;
      if(r<2){g.fillStyle=r?'#d8c98a':'#dcdcd6';g.fillRect(0,y0,n,band);for(let y=y0;y<y0+band;y+=12)for(let x=(y/12)%2*16;x<n;x+=32){g.fillStyle=`rgba(0,0,0,${0.04+Math.random()*0.05})`;g.fillRect(x,y,31,11);}
        g.fillStyle=r?'#c26a1a':'#2a5aa8';g.fillRect(0,y0+band*0.62,n,band*0.07);}else{g.fillStyle='#8a8780';g.fillRect(0,y0,n,band);for(let i=0;i<900;i++){const v=110+Math.random()*60|0;g.fillStyle=`rgba(${v},${v},${v-6},.25)`;g.fillRect(Math.random()*n,y0+Math.random()*band,3,3);}}
      g.fillStyle='rgba(20,20,20,.55)';g.fillRect(0,y0,6,band);g.fillStyle='#3e3c3a';g.fillRect(0,y0+band,n,H-band);
      g.fillStyle='rgba(0,0,0,.25)';g.fillRect(0,y0,n,band*0.12);}});t.wrapS=THREE.RepeatWrapping;
    const m=new THREE.MeshStandardMaterial({map:t,roughness:0.85,side:THREE.DoubleSide});
    const lg=new THREE.BoxGeometry(1.4,0.12,0.4).translate(0,-0.06,0),dg=new THREE.PlaneGeometry(0.22,0.12),sg=new THREE.PlaneGeometry(1.0,0.6);
    const dm=new THREE.MeshBasicMaterial({color:0xffa020});
    const sm=new THREE.MeshBasicMaterial({map:canvasTex(128,(g,n)=>{g.fillStyle='#1d8a3c';g.fillRect(0,0,n,n*0.6);g.fillStyle='#fff';g.font='bold 34px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('SOS',n/2,n*0.3);g.fillStyle='#000';g.fillRect(0,n*0.6,n,n*0.4);}),side:THREE.DoubleSide});
    sg.attributes.uv.array.set([0,1,1,1,0,0.4,1,0.4]);
    return{m,lg,dg,dm,sg,sm};})();
  // cartelli prima delle gallerie e dei viadotti lunghi: nome e lunghezza
  const TUNNAMES=['del Monte Orso','di Valfredda','dei Castagni','della Rocca','San Martino','delle Fonti','del Passo','di Cima Nera','Belvedere','della Volpe','Roccabianca','dei Mulini'];
  // punto a distanza s lungo una strada (oltre gli estremi prosegue in linea retta)
  const posAt=(R,s)=>{const C=R.cum,N=R.N;let i=0;if(s<=0)i=0;else if(s>=C[N-1])i=N-2;else{let lo=0,hi=N-1;while(hi-lo>1){const m=(lo+hi)>>1;if(C[m]<=s)lo=m;else hi=m;}i=lo;}
    const L=(C[i+1]-C[i])||1,tx=(R.X[i+1]-R.X[i])/L,tz=(R.Z[i+1]-R.Z[i])/L,f=s-C[i];return[R.X[i]+tx*f,R.Z[i]+tz*f,R.Hh[i]+(R.Hh[i+1]-R.Hh[i])*Math.max(0,Math.min(1,f/L)),tx,tz];};
  const APPSIGN=(T,R,s,dir,kind,name,len)=>{const[x,z,h0,tx0,tz0]=posAt(R,s),tx=tx0*dir,tz=tz0*dir,rx=-tz,rz=tx,o=R.w/2+1.6,px=x+rx*o,pz=z+rz*o,gy=gH(px,pz);
    const G=new THREE.Group();G.position.set(px,Math.max(gy,h0-1),pz);G.rotation.y=Math.atan2(-tx,-tz);const pm=new THREE.MeshStandardMaterial({map:tunSign(kind,name,len),roughness:0.5,emissive:0xffffff,emissiveIntensity:0.08,transparent:true,alphaTest:0.5,side:THREE.DoubleSide});
    pm.emissiveMap=pm.map;const pn=new THREE.Mesh(new THREE.PlaneGeometry(3.6,3.6),pm);pn.position.y=2.6;G.add(pn);const bk=new THREE.Mesh(new THREE.PlaneGeometry(3.6,2.16),new THREE.MeshStandardMaterial({color:0x8a8d90}));bk.position.set(0,2.6,-0.02);bk.rotation.y=Math.PI;G.add(bk);
    for(const sx of [-1.4,1.4]){const p=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,2.6,6),new THREE.MeshStandardMaterial({color:0x8a8d90,metalness:0.5}));p.position.set(sx,1.3,-0.05);G.add(p);}
    scene.add(G);T.objs.push(G);};
  const tunSign=(kind,name,len)=>canvasTex(512,(g,n)=>{g.fillStyle=kind==='hw'?'#0f6e3b':'#1f4f9c';g.fillRect(0,n*0.2,n,n*0.6);g.strokeStyle='#fff';g.lineWidth=8;g.strokeRect(10,n*0.2+10,n-20,n*0.6-20);g.fillStyle='#fff';g.textAlign='left';g.textBaseline='middle';
    g.font="bold 46px Arial";g.fillText(kind==='br'?'VIADOTTO':'GALLERIA',40,n*0.36);let s=52;g.font=`bold ${s}px Arial`;while(g.measureText(name).width>n-80&&s>24){s-=2;g.font=`bold ${s}px Arial`;}g.fillText(name,40,n*0.5);g.font="bold 50px Arial";g.textAlign='right';g.fillText('m '+len,n-40,n*0.66);
    if(kind!=='br'){g.fillStyle='#fff';g.beginPath();g.arc(n-120,n*0.38,34,Math.PI,0);g.lineTo(n-86,n*0.44);g.lineTo(n-154,n*0.44);g.fill();g.fillStyle=kind==='hw'?'#0f6e3b':'#1f4f9c';g.beginPath();g.arc(n-120,n*0.42,20,Math.PI,0);g.fill();}});
  // corone luminose e guglie dei grattacieli
  const TOWERX=(()=>{const crM=new THREE.MeshStandardMaterial({color:0xdfe6ee,emissive:0xbfe0ff,emissiveIntensity:0,roughness:0.4,side:THREE.DoubleSide}),spM=new THREE.MeshStandardMaterial({color:0xb8bec6,metalness:0.8,roughness:0.3}),tipM=new THREE.MeshBasicMaterial({color:0xff2a1a});
    const cyl=new THREE.CylinderGeometry(0.25,0.9,1,8).translate(0,0.5,0),cone=new THREE.ConeGeometry(3.2,1,4).translate(0,0.5,0),tip=new THREE.SphereGeometry(0.45,8,6);
    return Object.assign((T,CR,SP,x0,z0)=>{if(CR.length){const P=[],I=[];CR.forEach(([ax,az,bx,bz,ya,yb])=>{const s=P.length/3;P.push(ax-x0,ya,az-z0,bx-x0,ya,bz-z0,ax-x0,yb,az-z0,bx-x0,yb,bz-z0);I.push(s,s+1,s+2,s+1,s+3,s+2);});
        const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();const m=new THREE.Mesh(g,crM);m.position.set(x0,0,z0);scene.add(m);T.objs.push(m);}
      SP.forEach(([x,z,y,hh,pyr])=>{const G=new THREE.Group();G.position.set(x,y,z);if(pyr){const c=new THREE.Mesh(cone,spM);c.scale.set(1,hh*0.35,1);G.add(c);}const s=new THREE.Mesh(cyl,spM);s.scale.set(1,hh,1);s.position.y=pyr?hh*0.3:0;G.add(s);const t=new THREE.Mesh(tip,tipM);t.position.y=(pyr?hh*0.3:0)+hh;G.add(t);scene.add(G);T.objs.push(G);});},{crM});})();
  // passeggeri: alla fermata chi aspetta va verso la porta e sale, qualcuno scende e se ne va a piedi
  const BUSPAX=(()=>{const M=[];
    const walk=(m,tx,tz,sp,dt)=>{const dx=tx-m.position.x,dz=tz-m.position.z,d=Math.hypot(dx,dz);if(d<0.2)return true;const k=Math.min(1,sp*dt/d);m.position.x+=dx*k;m.position.z+=dz*k;m.rotation.y=Math.atan2(dx,dz);if(m.userData.mixer)m.userData.mixer.update(dt*1.2);return false;};
    return{stop(st,c){const bp=c.mesh.position,L=c.T.L,hx=c.dx||1,hz=c.dz||0,hl=Math.hypot(hx,hz)||1,fx=hx/hl,fz=hz/hl;let sx=st.x-bp.x,sz=st.z-bp.z;const sl=Math.hypot(sx,sz)||1;sx/=sl;sz/=sl;
        const door={x:bp.x+fx*L*0.32+sx*(c.T.W/2+0.35),z:bp.z+fz*L*0.32+sz*(c.T.W/2+0.35)};
        const P=(st.peds||[]).filter(m=>m.visible&&m.parent);const nb=Math.min(P.length,1+((Math.random()*P.length)|0));
        for(let i=0;i<nb;i++)M.push({m:P[i],ph:'in',door,t:i*1.1});
        if(HDX&&HDX.person&&!ULTRA){const no=(Math.random()*3)|0;for(let i=0;i<no;i++){const m=HDX.person((Math.random()*8)|0);m.position.set(door.x,st.h||bp.y,door.z);m.visible=false;scene.add(m);
          const ax=fx*(i%2?1:-1),az=fz*(i%2?1:-1);M.push({m,ph:'out',t:0.8+i*1.3,to:{x:door.x+sx*1.5+ax*14,z:door.z+sz*1.5+az*14},tmp:true});}}},
      tick(dt){for(let i=M.length-1;i>=0;i--){const q=M[i];if(q.t>0){q.t-=dt;continue;}q.m.visible=true;
        if(q.ph==='in'){if(walk(q.m,q.door.x,q.door.z,1.3,dt)){q.m.visible=false;const m=q.m;M.splice(i,1);setTimeout(()=>{if(m.parent)m.visible=true;},45000);}}
        else if(walk(q.m,q.to.x,q.to.z,1.25,dt)){scene.remove(q.m);M.splice(i,1);}}}};})();
  // manifesti pubblicitari (inventati) incollati ai muri
  const POSTER=(()=>{const A=[['CONCERTO','in Piazza Grande','sabato ore 21','#1b2a6b','#ffd23f'],['BIRRA ORSA','fresca come la montagna','','#0f5132','#f4e9c8'],['CIRCO STELLATO','dal 12 al 20','Porto Calvino','#7a0f2e','#ffe08a'],['SALDI','fino al -50%','Ipermercato Orna','#e8222b','#ffffff'],
      ['VALCOM 5G','la rete di Valdovia','','#0a4fa8','#ffffff'],['MOSTRA','Pittori di Valdovia','Museo Civico','#f2ead8','#2b2b2b'],['IL RITORNO','al Cinema Odeon','','#101010','#ff6a3d'],['SAGRA','della castagna','Pievalta','#7a4a1e','#ffe9b0']];
    const t=canvasTex(1024,(g,n)=>{const W=n/4,H=n/2;A.forEach(([a,b,c,bg,fg],i)=>{const x=(i%4)*W,y=((i/4)|0)*H;g.fillStyle='#e6e0d2';g.fillRect(x,y,W,H);g.fillStyle=bg;g.fillRect(x+10,y+10,W-20,H-20);g.fillStyle=fg;g.textAlign='center';
      g.font="bold 54px 'Bebas Neue',Impact,Arial";let sz=54;while(g.measureText(a).width>W-40&&sz>20){sz-=2;g.font=`bold ${sz}px 'Bebas Neue',Impact,Arial`;}g.fillText(a,x+W/2,y+H*0.3);
      g.font="28px 'Oswald',Arial";g.fillText(b,x+W/2,y+H*0.55);g.font="bold 24px 'Oswald',Arial";g.fillText(c,x+W/2,y+H*0.8);g.globalAlpha=0.25;g.fillStyle='#fff';g.fillRect(x+10,y+H*0.6+((i*37)%60),W-20,3);g.globalAlpha=1;});});
    return new THREE.MeshStandardMaterial({map:t,roughness:0.9,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});})();
  // località turistiche: negozietti, souvenir, gelaterie, dehors
  const TOURIST=new Set(['Lido Serena','Porto Calvino','Castellago','Montecastro','San Rocco Terme','Pievalta']);
  // insegne al neon: stesso atlante, solo la fascia alta, che lampeggia (di sera molto evidente)
  // (v220) tre famiglie di insegne con ritmi diversi (fissa che a volte sfarfalla, che respira piano, che lampeggia) e tinte diverse: di notte le vie non lampeggiano più tutte insieme
  const NEON=(()=>{const mk=c=>new THREE.MeshBasicMaterial({map:shopTex,color:c,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,toneMapped:false});
    // (v232) quarta famiglia: il neon che si sta guastando (sfarfallii irregolari, colpi di buio, ripartenze a scatti)
    const ms=[mk(0xffffff),mk(0xff8fd0),mk(0x8fe8ff),mk(0xffc890)],m=ms[0];let t=0,fl=0,bk={st:0,t:2,v:1};
    const tick=(dt,night)=>{t+=dt;const k=0.25+1.05*night;fl-=dt;if(fl<-4-((t*13)%5))fl=0.35;ms[0].opacity=k*(fl>0&&((t*23)%1)<0.5?0.2:1);
      ms[1].opacity=k*(0.55+0.45*Math.sin(t*1.6));
      bk.t-=dt;if(bk.t<=0){const r=_rnd();if(bk.st===0){bk.st=r<0.55?1:2;bk.t=bk.st===1?0.25+_rnd()*0.9:0.15+_rnd()*1.4;}else{bk.st=0;bk.t=1+_rnd()*5;}}
      bk.v=bk.st===0?0.9+0.1*_rnd():bk.st===1?(_rnd()<0.5?0.08:0.55+_rnd()*0.45):0.04;ms[3].opacity=k*bk.v;ms[2].opacity=k*(((t*1.25)%1)<0.62?1:((t*1.25)%2)<1.0?0.1:0.35);};return{m,ms,tick};})();
  // tavolini con ombrellone davanti a bar, ristoranti e gelaterie
  const DEHORS=(()=>{const tg=new THREE.CylinderGeometry(0.4,0.4,0.05,12).translate(0,0.74,0),lg=new THREE.CylinderGeometry(0.04,0.06,0.74,6).translate(0,0.37,0),pg=new THREE.CylinderGeometry(0.03,0.03,2.3,6).translate(0,1.15,0),ug=new THREE.ConeGeometry(1.25,0.5,8,1,true).translate(0,2.25,0),cg=new THREE.BoxGeometry(0.42,0.45,0.42).translate(0,0.22,0);
    const tm=new THREE.MeshStandardMaterial({color:0xf0ece4,roughness:0.5}),mm=new THREE.MeshStandardMaterial({color:0x3a3d40,metalness:0.5,roughness:0.5}),um=new THREE.MeshStandardMaterial({vertexColors:false,color:0xffffff,roughness:0.8,side:THREE.DoubleSide}),cm=new THREE.MeshStandardMaterial({color:0x6b4a30,roughness:0.8});
    const UC=[0xc8312e,0xf2f0e8,0x1f6e5a,0xe8b23a,0x2c4f8a];
    return(T,D,x0,z0)=>{const n=D.length/4;if(!n)return;const M=new THREE.Matrix4(),V=new THREE.Vector3(),Q=new THREE.Quaternion(),S=new THREE.Vector3(1,1,1),Y=new THREE.Vector3(0,1,0),c=new THREE.Color();
      const mk=(g,m,cnt)=>{const im=new THREE.InstancedMesh(g,m,cnt);im.position.set(x0,0,z0);im.castShadow=true;scene.add(im);T.objs.push(im);return im;};
      const it=mk(tg,tm,n),il=mk(lg,mm,n),ip=mk(pg,mm,n),iu=mk(ug,um,n),ic=mk(cg,cm,n*2);
      for(let k=0;k<n;k++){const x=D[k*4]-x0,y=D[k*4+1],z=D[k*4+2]-z0,r=D[k*4+3];V.set(x,y,z);Q.setFromAxisAngle(Y,r*6);M.compose(V,Q,S);[it,il,ip,iu].forEach(im=>im.setMatrixAt(k,M));iu.setColorAt(k,c.setHex(UC[(r*UC.length)|0]));
        for(let j=0;j<2;j++){V.set(x+Math.cos(r*6+j*Math.PI)*0.75,y,z+Math.sin(r*6+j*Math.PI)*0.75);M.compose(V,Q,S);ic.setMatrixAt(k*2+j,M);}}
      [it,il,ip,iu,ic].forEach(im=>{im.instanceMatrix.needsUpdate=true;});if(iu.instanceColor)iu.instanceColor.needsUpdate=true;};})();
  const shopM=new THREE.MeshStandardMaterial({map:shopTex,roughness:0.6,emissiveMap:shopTex,emissive:0xffffff,emissiveIntensity:0}),awnM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.9,side:THREE.DoubleSide});
  // tetti innevati delle baite di montagna
  const snowRoofM=new THREE.MeshStandardMaterial({roughness:0.75,side:THREE.DoubleSide,map:canvasTex(256,(g,n)=>{g.fillStyle='#f4f6f9';g.fillRect(0,0,n,n);for(let i=0;i<900;i++){const v=225+Math.random()*30|0;g.fillStyle=`rgba(${v-12},${v-6},${v},.35)`;g.fillRect(Math.random()*n,Math.random()*n,3+Math.random()*10,2+Math.random()*4);}
    g.fillStyle='rgba(110,80,55,.85)';for(let x=0;x<n;x+=37){if(Math.random()<0.5)g.fillRect(x,n-10-Math.random()*20,4,30);}})});
  const tileRoofM=addRelief(new THREE.MeshStandardMaterial({map:tileTex,roughness:0.9,side:THREE.DoubleSide}),6,0.9),darkRoofM=new THREE.MeshStandardMaterial({map:plankTex,color:0x7a6a60,roughness:0.9,side:THREE.DoubleSide});
  const roofM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.9,side:THREE.DoubleSide});const GRM={rail:new THREE.MeshStandardMaterial({color:0xb4b9bd,metalness:0.75,roughness:0.38,side:THREE.DoubleSide,envMapIntensity:1.2}),post:new THREE.MeshStandardMaterial({color:0x7d8287,metalness:0.6,roughness:0.5})};const ENTM={glass:new THREE.MeshStandardMaterial({color:0x1a2632,metalness:0.7,roughness:0.12,envMapIntensity:1.4}),steel:new THREE.MeshStandardMaterial({color:0x9aa0a6,metalness:0.8,roughness:0.35}),stone:new THREE.MeshStandardMaterial({color:0xd6d1c7,roughness:0.75}),
    // (v245) pietra dei balconi con venature e sporco che cola, tinta come la casa; piante dei balconi e delle terrazze; arredi delle terrazze
    stoneV:new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.8,map:canvasTex(128,(g,n)=>{g.fillStyle='#e6e0d4';g.fillRect(0,0,n,n);for(let i=0;i<900;i++){const v=200+Math.random()*50|0;g.fillStyle=`rgba(${v},${v-6},${v-14},.35)`;g.fillRect(Math.random()*n,Math.random()*n,2,2);}
      for(let i=0;i<14;i++){const x=Math.random()*n,gr=g.createLinearGradient(0,n*0.5,0,n);gr.addColorStop(0,'rgba(70,60,50,0)');gr.addColorStop(1,'rgba(70,60,50,.35)');g.fillStyle=gr;g.fillRect(x,n*0.5,2+Math.random()*4,n*0.5);}g.fillStyle='rgba(255,255,255,.35)';g.fillRect(0,0,n,6);})}),
    plant:Object.assign(new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.95,flatShading:true}),{userData:{keep:1}}),
    roofkit:Object.assign(new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.7,metalness:0.15}),{userData:{keep:1}}),
    iron:new THREE.MeshStandardMaterial({color:0x2b2a28,metalness:0.5,roughness:0.55}),
    // (v248) ringhiera disegnata: le sbarre sono una trama con trasparenza su una lastra sottile (prima ogni sbarra era un cubo: mezzo milione di triangoli per zona)
    rail:(()=>{const cv=document.createElement('canvas');cv.width=256;cv.height=128;const g=cv.getContext('2d');g.fillStyle='#fff';const nb=18;for(let j=0;j<nb;j++){const x=(j+0.5)*256/nb;g.fillRect(x-2,0,4,128);}
      g.fillRect(0,14,256,4);g.fillRect(0,104,256,4);for(let j=0;j<nb;j+=2){const x=(j+1)*256/nb;g.beginPath();g.ellipse(x,60,7,22,0,0,6.283);g.lineWidth=3;g.strokeStyle='#fff';g.stroke();}
      const t=new THREE.CanvasTexture(cv);t.anisotropy=4;return Object.assign(new THREE.MeshStandardMaterial({color:0x2b2a28,metalness:0.5,roughness:0.55,map:t,alphaTest:0.5,side:THREE.DoubleSide}),{userData:{keep:1}});})()};const tileRoofVM=tileRoofM.clone();tileRoofVM.vertexColors=true;tileRoofVM.onBeforeCompile=tileRoofM.onBeforeCompile;tileRoofVM.customProgramCacheKey=()=>'tileRoofV';
  const stoneTex=canvasTex(128,(g,n)=>{g.fillStyle='#fff';g.fillRect(0,0,n,n);for(let x=0;x<n;x+=16){g.fillStyle='rgba(90,80,70,.25)';g.fillRect(x,0,3,n);g.fillStyle='rgba(255,255,255,.5)';g.fillRect(x+3,0,2,n);}
    g.fillStyle='rgba(60,60,70,.35)';for(let x=6;x<n;x+=32){g.beginPath();g.moveTo(x,n*0.95);g.lineTo(x,n*0.35);g.quadraticCurveTo(x+6,n*0.15,x+12,n*0.35);g.lineTo(x+12,n*0.95);g.fill();}});
  stoneTex.wrapS=stoneTex.wrapT=THREE.RepeatWrapping;const stoneM=addRelief(new THREE.MeshStandardMaterial({map:stoneTex,vertexColors:true,roughness:0.8,side:THREE.DoubleSide}),5,0.9);
  // piano terra dei palazzi: zoccolo con bugnato, portoni e finestrelle alte con inferriata (le finestre "vere" partono dal primo piano). Una tessera = 8 m × 3.6 m
  const baseFloorM=(()=>{const t=canvasTex(512,(g,n)=>{const W=n,H=n/2;g.clearRect(0,0,n,n);g.fillStyle='#efebe4';g.fillRect(0,0,W,n);
      for(let y=0;y<n;y+=n/9){g.fillStyle='rgba(70,60,50,.18)';g.fillRect(0,y,W,3);}                       // bugnato orizzontale
      g.fillStyle='#b9b2a7';g.fillRect(0,n*0.86,W,n*0.14);g.fillStyle='rgba(0,0,0,.12)';g.fillRect(0,n*0.86,W,4);   // zoccolo in pietra
      g.fillStyle='#d9d3c9';g.fillRect(0,0,W,n*0.05);                                                        // cornice marcapiano
      // portone ad arco al centro
      const dx=W*0.41,dw=W*0.18,dy=n*0.24,dh=n*0.62;g.fillStyle='#cfc8bc';g.fillRect(dx-10,dy-6,dw+20,dh+6);
      g.fillStyle='#4a2e1c';g.beginPath();g.moveTo(dx,dy+dh);g.lineTo(dx,dy+dw/2);g.arc(dx+dw/2,dy+dw/2,dw/2,Math.PI,0);g.lineTo(dx+dw,dy+dh);g.closePath();g.fill();
      g.fillStyle='rgba(0,0,0,.25)';g.fillRect(dx+dw/2-1.5,dy+dw/2,3,dh-dw/2);for(let k=1;k<5;k++)g.fillRect(dx+4,dy+dw/2+k*(dh-dw/2)/5,dw-8,2);
      g.fillStyle='#c8a44a';g.fillRect(dx+dw/2+6,dy+dh*0.6,5,10);
      // finestrelle alte con inferriata ai lati
      for(const fx of [W*0.1,W*0.74]){const fw=W*0.16,fy=n*0.2,fh=n*0.36;g.fillStyle='#cfc8bc';g.fillRect(fx-8,fy-8,fw+16,fh+16);g.fillStyle='#1e2226';g.fillRect(fx,fy,fw,fh);
        g.fillStyle='rgba(150,170,185,.35)';g.fillRect(fx+4,fy+4,fw*0.4,fh*0.5);g.fillStyle='#2b2b2b';for(let k=1;k<5;k++)g.fillRect(fx+k*fw/5-2,fy,4,fh);g.fillRect(fx,fy+fh*0.5-2,fw,4);}});
    t.wrapS=THREE.RepeatWrapping;t.wrapT=THREE.ClampToEdgeWrapping;return addRelief(new THREE.MeshStandardMaterial({map:t,vertexColors:true,roughness:0.88,side:THREE.DoubleSide}),4,0.6);})();   // a doppia faccia come le facciate: i contorni degli edifici girano in tutti e due i versi
  const parkM=new THREE.MeshStandardMaterial({map:grassTex,color:0x8fb36b,roughness:1,polygonOffset:true,polygonOffsetFactor:-0.6,polygonOffsetUnits:-1.5});parkM.onBeforeCompile=sh=>grassFrag(sh);parkM.customProgramCacheKey=()=>'park2';
  const houseG=new THREE.BoxGeometry(1,1,1).translate(0,0.5,0);
  const roofG=(()=>{const g=new THREE.BufferGeometry();const p=[-.5,0,-.5,.5,0,-.5,0,1,-.5, -.5,0,.5,0,1,.5,.5,0,.5, -.5,0,-.5,0,1,-.5,0,1,.5, -.5,0,-.5,0,1,.5,-.5,0,.5, .5,0,-.5,.5,0,.5,0,1,.5, .5,0,-.5,0,1,.5,0,1,-.5];
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.computeVertexNormals();return g;})();
  // (v242) comignolo: canna in muratura intonacata con il cappello in coppi
  // (v244) comignolo vero: canna con fasce di mattoni e intonaco scrostato, annerita in cima dal fumo, cappello in coppi su due mattoni; tinta per istanza
  const chimTex=canvasTex(64,(g,n)=>{g.fillStyle='#e8e2d8';g.fillRect(0,0,n,n);for(let y=0;y<n;y+=5)for(let x=(y/5)%2*5;x<n;x+=10){const v=200+Math.random()*40|0;g.fillStyle=`rgb(${v},${v-8},${v-16})`;g.fillRect(x,y,9,4);}
      for(let i=0;i<7;i++){g.fillStyle='rgba(255,250,240,.55)';g.beginPath();g.arc(Math.random()*n,n*0.3+Math.random()*n*0.6,4+Math.random()*9,0,7);g.fill();}
      const gr=g.createLinearGradient(0,0,0,n*0.5);gr.addColorStop(0,'rgba(20,18,16,.75)');gr.addColorStop(1,'rgba(20,18,16,0)');g.fillStyle=gr;g.fillRect(0,0,n,n*0.5);});
  const chimG=(()=>{const a=new THREE.BoxGeometry(0.55,1.9,0.55).translate(0,0.95,0),b=new THREE.BoxGeometry(0.82,0.1,0.82).translate(0,1.95,0),c=new THREE.BoxGeometry(0.9,0.08,0.9).translate(0,2.2,0),d=new THREE.BoxGeometry(0.12,0.2,0.12).translate(0.3,2.07,0.3),e=new THREE.BoxGeometry(0.12,0.2,0.12).translate(-0.3,2.07,-0.3),P=[],N=[],U=[],I=[];
    [a,b,c,d,e].forEach((g,gi)=>{const o=P.length/3;P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);const uv=[...g.attributes.uv.array];if(gi===0)for(let q=1;q<uv.length;q+=2)uv[q]=1-uv[q];else for(let q=0;q<uv.length;q++)uv[q]=uv[q]*0.1+0.02;U.push(...uv);I.push(...[...g.index.array].map(v=>v+o));});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);return g;})(),chimM=new THREE.MeshStandardMaterial({map:chimTex,color:0xffffff,roughness:0.92});
  // (v243) abbaino: corpo intonacato che esce dalla falda, finestrella scura davanti, tettuccio a due falde in coppi
  const dormTex=canvasTex(64,(g,n)=>{g.fillStyle='#ece6da';g.fillRect(0,0,n,n);for(let i=0;i<400;i++){const v=210+Math.random()*40|0;g.fillStyle=`rgba(${v},${v-6},${v-14},.5)`;g.fillRect(Math.random()*n,Math.random()*n,2,2);}
      g.fillStyle='rgba(60,50,40,.18)';g.fillRect(0,n*0.82,n,n*0.18);g.fillStyle='#f6f2ea';g.fillRect(n*0.18,n*0.14,n*0.64,n*0.06);g.fillRect(n*0.18,n*0.14,n*0.06,n*0.62);g.fillRect(n*0.76,n*0.14,n*0.06,n*0.62);});
  const dormMat=new THREE.MeshStandardMaterial({map:dormTex,color:0xffffff,roughness:0.9});
  const dormG=new THREE.BoxGeometry(1.5,1.5,2.2).translate(0,0.45,-0.75),dormWG=new THREE.PlaneGeometry(0.85,0.85).translate(0,0.5,0.36),
    dormRG=(()=>{const P=[-0.95,1.2,0.5, 0.95,1.2,0.5, 0,1.85,0.5, -0.95,1.2,-1.9, 0.95,1.2,-1.9, 0,1.85,-1.9],I=[0,2,1, 3,4,5, 0,3,5, 0,5,2, 1,2,5, 1,5,4];const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();const U=[];for(let q=0;q<P.length;q+=3)U.push(P[q]*0.6+P[q+2]*0.6,P[q+1]*0.9);g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));return g;})(),
    dormRM=new THREE.MeshStandardMaterial({map:tileTex,color:0xd0a090,roughness:0.9,side:THREE.DoubleSide}),dormWM=new THREE.MeshStandardMaterial({color:0x1c2430,roughness:0.25,metalness:0.2});
  const houseM=new THREE.MeshStandardMaterial({map:facTex,roughness:0.9}),hroofM=mat(0xffffff,{roughness:0.85,side:THREE.DoubleSide});
  // (v221) d'inverno in montagna i tetti si imbiancano: la neve si posa sulle falde (normale verso l'alto) sopra i 450 m circa
  // (v242) coppi a chiazze: rifatti a pezzi, licheni, sporco che cola (in coordinate del mondo, così due tetti vicini non sono uguali)
  const roofMottle=m=>{const ob=m.onBeforeCompile,ck=m.customProgramCacheKey?m.customProgramCacheKey.bind(m):()=>'';m.onBeforeCompile=function(sh,r){if(ob)ob.call(this,sh,r);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRW;').replace('#include <project_vertex>','#include <project_vertex>\n#ifdef USE_INSTANCING\nvRW=(modelMatrix*instanceMatrix*vec4(transformed,1.0)).xyz;\n#else\nvRW=(modelMatrix*vec4(transformed,1.0)).xyz;\n#endif');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vRW;float rH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float rN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(rH(i),rH(i+vec2(1,0)),f.x),mix(rH(i+vec2(0,1)),rH(i+vec2(1,1)),f.x),f.y);}')
      .replace('#include <color_fragment>',`#include <color_fragment>
      {vec2 w=vRW.xz;float n1=rN(w*0.31),n2=rN(w*1.3+5.1),n3=rN(w*0.07+2.3);
       diffuseColor.rgb*=0.8+0.3*n1+0.12*(n2-0.5);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(0.62,0.64,0.58),smoothstep(0.62,0.85,n3)*0.6);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.36,0.34,0.3)*dot(diffuseColor.rgb,vec3(0.4)),smoothstep(0.78,0.95,rN(w*0.55+9.0))*0.35);}`);};
    m.customProgramCacheKey=()=>ck()+'m2';};
  roofMottle(tileRoofVM);roofMottle(hroofM);
  {const ob=roofM.onBeforeCompile,ck=roofM.customProgramCacheKey?roofM.customProgramCacheKey.bind(roofM):()=>'';roofM.onBeforeCompile=function(sh,r){if(ob)ob.call(this,sh,r);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRW2;').replace('#include <project_vertex>','#include <project_vertex>\nvRW2=(modelMatrix*vec4(transformed,1.0)).xyz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vRW2;float tH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float tN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(tH(i),tH(i+vec2(1,0)),f.x),mix(tH(i+vec2(0,1)),tH(i+vec2(1,1)),f.x),f.y);}')
      .replace('#include <color_fragment>',`#include <color_fragment>
      {vec2 w=vRW2.xz;vec2 g=abs(fract(w/0.6)-0.5);float line=smoothstep(0.47,0.5,max(g.x,g.y));float n1=tN(w*0.25),n2=tN(w*1.7);float tile=tH(floor(w/0.6));
       diffuseColor.rgb*=(0.86+0.2*n1)*(0.94+0.1*tile)*(1.0-0.22*line);   /* (v245) terrazza: piastrelle col giunto, chiazze, rappezzi di guaina scura, aloni d'acqua */
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.16,0.16,0.17),smoothstep(0.72,0.8,tN(w*0.11+3.0))*0.75);diffuseColor.rgb*=1.0-0.18*smoothstep(0.6,0.9,n2*tN(w*0.05));}`);};
    roofM.customProgramCacheKey=()=>ck()+'t2';}
  [roofM,hroofM,tileRoofVM,darkRoofM].forEach(m=>{const ck=m.customProgramCacheKey.bind(m),ob=m.onBeforeCompile;m.customProgramCacheKey=()=>'snowroof'+ck();m.onBeforeCompile=sh=>{if(ob)ob(sh);sh.uniforms.uSnw=SNOWR;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying float vSWY;varying float vSNY;').replace('#include <project_vertex>','#include <project_vertex>\nvSWY=(modelMatrix*vec4(transformed,1.)).y;vSNY=abs(normalize(mat3(modelMatrix)*objectNormal).y);');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uSnw;varying float vSWY;varying float vSNY;').replace('#include <color_fragment>','#include <color_fragment>\n{float sn=uSnw*smoothstep(430.,620.,vSWY)*smoothstep(0.45,0.75,vSNY);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.92,0.94,0.97),sn*0.88);}');};});
  const crownG=new THREE.IcosahedronGeometry(1,1),trunkG=new THREE.CylinderGeometry(0.12,0.18,1,6).translate(0,0.5,0),firG=new THREE.ConeGeometry(1,1,7).translate(0,0.5,0);
  const crownM=mat(0xffffff,{roughness:1}),firM=mat(0xffffff,{roughness:1}),trkM=mat(0x5b4633);
  // un albero non nasce mai sulla carreggiata (v179): controllo unico per censimento, boschi, filari, piazze e viali (le gallerie non contano)
  const onRoadW=(x,z,m)=>!NW.free(x,z,m,{sw:true,bld:false,rail:m+7.5});   // (v248) controllo unico
  // ... e la chioma non entra nelle case (v180): distanza dal bordo dell'edificio più vicino, su una griglia di 50 m costruita alla prima richiesta
  let BGR=null;const nearBld=(x,z,r)=>{if(!BGR){BGR=new Map();NW.J.blds.forEach((b,bi)=>{const g=b[3];if(!g||g.length<6)return;let a=1e9,c=-1e9,d=1e9,e=-1e9;for(let q=0;q<g.length;q+=2){a=Math.min(a,g[q]);c=Math.max(c,g[q]);d=Math.min(d,g[q+1]);e=Math.max(e,g[q+1]);}
      for(let i=Math.floor(a/50);i<=Math.floor(c/50);i++)for(let j=Math.floor(d/50);j<=Math.floor(e/50);j++){const k=i*100003+j;let l=BGR.get(k);if(!l)BGR.set(k,l=[]);l.push(bi);}});}
    const seen=new Set();for(let i=Math.floor((x-r)/50);i<=Math.floor((x+r)/50);i++)for(let j=Math.floor((z-r)/50);j<=Math.floor((z+r)/50);j++){const l=BGR.get(i*100003+j);if(!l)continue;
      for(const bi of l){if(seen.has(bi))continue;seen.add(bi);const g=NW.J.blds[bi][3],n=g.length/2;let ins=false,dm=1e9;
        for(let q=0,p=n-1;q<n;p=q++){const ax=g[p*2],az=g[p*2+1],bx=g[q*2],bz=g[q*2+1];if(((az>z)!==(bz>z))&&(x<(bx-ax)*(z-az)/(bz-az)+ax))ins=!ins;
          const ex=bx-ax,ez=bz-az,l2=ex*ex+ez*ez||1e-9,t=Math.max(0,Math.min(1,((x-ax)*ex+(z-az)*ez)/l2));dm=Math.min(dm,Math.hypot(x-ax-ex*t,z-az-ez*t));}
        if(ins||dm<r)return true;}}return false;};
  const treeOK=(x,z,r)=>!onRoadW(x,z,1.2)&&!nearBld(x,z,r);
  const TREEV=(()=>{let sd=11;const rn=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
    const lump=(r,det,sx,sy,sz)=>{const g=new THREE.IcosahedronGeometry(r,det).toNonIndexed(),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+0.22*Math.sin(x*17.1+y*9.3)*Math.sin(z*13.7+x*5.1);p.setXYZ(i,x*k*sx,y*k*sy,z*k*sz);}return g;};
    const merge=parts=>{let n=0;parts.forEach(q=>n+=q.g.attributes.position.count);const P=new Float32Array(n*3),C=new Float32Array(n*3);let o=0;
      parts.forEach(({g,c,dx,dy,dz,shade})=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){P[(o+i)*3]=p.getX(i)+(dx||0);P[(o+i)*3+1]=p.getY(i)+(dy||0);P[(o+i)*3+2]=p.getZ(i)+(dz||0);
        const f=(shade?0.72+0.5*Math.max(0,Math.min(1,(p.getY(i)+0.25)/0.5)):1)*(0.9+0.2*rn());C[(o+i)*3]=c[0]*f;C[(o+i)*3+1]=c[1]*f;C[(o+i)*3+2]=c[2]*f;}o+=p.count;});
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.computeVertexNormals();return g;};
    const bark=[0.36,0.27,0.19],leaf=[[0.27,0.42,0.17],[0.33,0.48,0.2],[0.22,0.36,0.15],[0.4,0.5,0.2]];
    const trunk=(h,r0,r1)=>new THREE.CylinderGeometry(r1,r0,h,7).translate(0,h/2,0).toNonIndexed();
    const br=(len,ang,rot)=>{const g=new THREE.CylinderGeometry(0.008,0.016,len,5).translate(0,len/2,0);g.rotateZ(ang);g.rotateY(rot);return g.toNonIndexed();};
    const V=[];
    // 0: latifoglia tonda (città, parchi)
    {const parts=[{g:trunk(0.42,0.04,0.024),c:bark},{g:br(0.25,0.7,0.5),c:bark,dy:0.3},{g:br(0.22,-0.8,2.1),c:bark,dy:0.34}];
     [[0,0.66,0,0.3],[0.17,0.56,0.05,0.22],[-0.16,0.58,-0.06,0.23],[0.03,0.82,0.12,0.2],[-0.06,0.78,-0.15,0.21],[0.12,0.74,-0.14,0.19],[-0.12,0.5,0.14,0.18]].forEach(([x,y,z,r],k)=>parts.push({g:lump(r,1,1,0.85,1),c:leaf[k%4],dx:x,dy:y,dz:z,shade:1}));V.push(merge(parts));}
    // 1: pioppo / cipresso
    {const parts=[{g:trunk(0.25,0.03,0.02),c:bark}];[0.35,0.52,0.68,0.82,0.94].forEach((y,k)=>parts.push({g:lump(0.13-k*0.012,1,1,1.4,1),c:leaf[(k+1)%4],dy:y,shade:1}));V.push(merge(parts));}
    // 2: pino
    {const parts=[{g:trunk(0.35,0.03,0.015),c:bark}];[[0.25,0.3,0.32],[0.45,0.25,0.27],[0.62,0.19,0.24],[0.78,0.12,0.22]].forEach(([y,r,h],k)=>parts.push({g:new THREE.ConeGeometry(r,h,8).translate(0,h/2,0).toNonIndexed(),c:[0.12,0.26+k*0.02,0.14],dy:y,shade:1}));V.push(merge(parts));}
    // 3: latifoglia semplice (boschi lontani)
    {const parts=[{g:trunk(0.32,0.04,0.024),c:bark}];[[0,0.6,0,0.32],[0.16,0.5,0.06,0.22],[-0.14,0.72,-0.05,0.24],[0.05,0.48,-0.17,0.2]].forEach(([x,y,z,r],k)=>parts.push({g:lump(r,0,1,0.9,1),c:leaf[k%4],dx:x,dy:y,dz:z,shade:1}));V.push(merge(parts));}
    // 4: palma (lidi e porti)
    {const parts=[];for(let i=0;i<6;i++)parts.push({g:new THREE.CylinderGeometry(0.018-i*0.0015,0.022-i*0.0015,0.13,6).translate(0,0.065,0).toNonIndexed(),c:[0.48,0.38,0.26],dx:i*i*0.004,dy:i*0.125});
     for(let k=0;k<8;k++){const a=k/8*Math.PI*2,g=new THREE.ConeGeometry(0.05,0.42,4).rotateZ(-Math.PI/2).translate(0.2,0,0).toNonIndexed();g.scale(1,0.25,1);g.rotateZ(-0.35);g.rotateY(a);parts.push({g,c:leaf[k%4].map(v=>v*1.1),dx:0.1,dy:0.76});}
     parts.push({g:lump(0.05,0,1,1,1),c:[0.4,0.3,0.18],dx:0.1,dy:0.74});V.push(merge(parts));}
    // 5: cipresso slanciato (città d'arte e terme)
    {const parts=[{g:trunk(0.12,0.025,0.018),c:bark}];[0.18,0.34,0.5,0.66,0.8,0.92].forEach((y,k)=>parts.push({g:lump(0.085-k*0.009,1,1,2.0,1),c:[0.13,0.3,0.16],dy:y,shade:1}));V.push(merge(parts));}
    return V;})();
  const treeVM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.95});if(QG.lo)treeVM.color.setRGB(0.7,0.76,0.68);   // senza ombre le chiome prendono tutto il sole e sembrano scolorite
  // ---------- alberi dettagliati (pacchetto HD): vicino alla camera i modelli veri, lontano le sagome di sempre ----------
  const HDT=(()=>{if(!window.HDON)return null;try{const V={};
    // passaggio graduale tra albero vero e albero lontano, in una fascia stretta: la retinatura è attaccata all'albero (prima era fissa sullo schermo e sembrava una griglia su cui scorrevano le chiome)
    const FADE={uR:{value:210},uB:{value:16}},fadeHook=(far)=>m=>{m.onBeforeCompile=sh=>{sh.uniforms.uFR=FADE.uR;sh.uniforms.uFB=FADE.uB;
        sh.uniforms.uWind=WIND.u;sh.uniforms.uT=WAVT;sh.vertexShader='varying float vFd;varying vec3 vWq;uniform vec4 uWind;uniform float uT;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{vec4 _ic=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);vFd=distance(_ic.xz,cameraPosition.xz);'+(far?'':'float _sy=length(instanceMatrix[1].xyz);float _hn=max(transformed.y,0.)*_sy/12.;float _ph=_ic.x*0.07+_ic.z*0.05;float _g=0.6+0.4*sin(uT*0.8-dot(_ic.xz,uWind.xy)*0.02);float _a=uWind.z*(0.32*_g+0.1*sin(uT*2.1+_ph))*_hn*_hn;vec3 _lw=(transpose(mat3(instanceMatrix))*vec3(uWind.x,0.,uWind.y))/(_sy*_sy);transformed+=_lw*_a+vec3(0.,0.,0.);')+'vWq=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;}');
        sh.fragmentShader='uniform float uFR;uniform float uFB;varying float vFd;varying vec3 vWq;\n'+sh.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n{vec3 _c=floor(vWq*5.);float ign=fract(sin(dot(_c.xz+_c.y*3.7,vec2(12.9898,78.233)))*43758.5453);float w=clamp((uFR-vFd)/uFB,0.,1.);'+(far?'if(ign<w)discard;':'if(ign>=w)discard;')+'}');};
      m.customProgramCacheKey=()=>far?'treeFar':'treeNear';return m;};
    // alberi lontani: immagine del modello vero (renderizzata una volta) su un pannello che guarda sempre la telecamera
    const bbMake=(parts)=>{const box=new THREE.Box3();parts.forEach(p=>{p.geo.computeBoundingBox();box.union(p.geo.boundingBox);});const hw=Math.max(Math.abs(box.min.x),Math.abs(box.max.x),Math.abs(box.min.z),Math.abs(box.max.z))*1.02,top=box.max.y*1.01,bot=Math.min(0,box.min.y);
      const rt=new THREE.WebGLRenderTarget(256,512,{format:THREE.RGBAFormat});rt.texture.generateMipmaps=true;rt.texture.minFilter=THREE.LinearMipmapLinearFilter;rt.texture.anisotropy=4;
      const sc=new THREE.Scene();sc.add(new THREE.AmbientLight(0xffffff,0.8));const dl=new THREE.DirectionalLight(0xffffff,0.45);dl.position.set(0.4,1,1);sc.add(dl);
      parts.forEach(p=>{const mm=p.mat.clone();mm.onBeforeCompile=()=>{};mm.customProgramCacheKey=()=>'bbsrc';mm.alphaToCoverage=false;sc.add(new THREE.Mesh(p.geo,mm));});
      const cam=new THREE.OrthographicCamera(-hw,hw,top,bot,-10,10);cam.position.set(0,0,5);cam.lookAt(0,0,0);
      const pc=new THREE.Color(),pa=renderer.getClearAlpha(),pt=renderer.getRenderTarget(),tm0=renderer.toneMapping;renderer.getClearColor(pc);renderer.toneMapping=THREE.NoToneMapping;renderer.setRenderTarget(rt);renderer.setClearColor(0x33452a,0);renderer.clear();renderer.render(sc,cam);renderer.setRenderTarget(pt);renderer.setClearColor(pc,pa);renderer.toneMapping=tm0;
      const g=new THREE.PlaneGeometry(2*hw,top-bot);g.translate(0,(top+bot)/2,0);
      const mat=new THREE.MeshStandardMaterial({map:rt.texture,alphaTest:0.4,roughness:0.95,metalness:0,side:THREE.DoubleSide});
      const fh=fadeHook(true);fh(mat);const ob=mat.onBeforeCompile;mat.onBeforeCompile=sh=>{ob(sh);
        sh.vertexShader=sh.vertexShader.replace('#include <defaultnormal_vertex>','#include <defaultnormal_vertex>\n{vec4 _c=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);vec2 _d=normalize(cameraPosition.xz-_c.xz+1e-4);transformedNormal=normalize((viewMatrix*vec4(normalize(vec3(_d.x,0.9,_d.y)),0.)).xyz);}')
          .replace('#include <project_vertex>','vec4 _c2=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);vec2 _d2=normalize(cameraPosition.xz-_c2.xz+1e-4);float _sx=length(instanceMatrix[0].xyz),_sy=length(instanceMatrix[1].xyz);vec3 _w=_c2.xyz+vec3(-_d2.y,0.,_d2.x)*transformed.x*_sx+vec3(0.,1.,0.)*transformed.y*_sy;{float _h=transformed.y*_sy/12.;_w.xz+=uWind.xy*uWind.z*0.28*_h*_h*(0.65+0.35*sin(uT*0.8-dot(_c2.xz,uWind.xy)*0.02));}vec4 mvPosition=viewMatrix*vec4(_w,1.);gl_Position=projectionMatrix*mvPosition;');};
      mat.customProgramCacheKey=()=>'treeBB';return[{geo:g,mat}];};
    // la versione lontana non ha coordinate di texture: materiale pieno col colore medio della texture (altrimenti le foglie spariscono e restano i tronchi)
    const avgC=new Map();const farMat=(mm,by,nm)=>{let src=null;for(const m of by.keys())if(m.name===nm){src=m;break;}const map=src&&src.map;let col=new THREE.Color(0.25,0.33,0.18);
      if(map&&map.image){let a=avgC.get(map);if(!a){try{const cv=document.createElement('canvas');cv.width=cv.height=24;const g=cv.getContext('2d');g.drawImage(map.image,0,0,24,24);const d=g.getImageData(0,0,24,24).data;let r=0,gg=0,b=0,n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>140){r+=d[i];gg+=d[i+1];b+=d[i+2];n++;}if(n)a=new THREE.Color(r/n/255,gg/n/255,b/n/255).convertSRGBToLinear();}catch(e){}avgC.set(map,a||null);}if(a)col=a.clone();}
      const f=new THREE.MeshStandardMaterial({color:col.multiply(mm.color),roughness:0.95,metalness:0,side:mm.side});f.name=mm.name+'_far';return f;};
    // stagione sulle chiome: in autunno ogni albero prende il suo colore (giallo, arancio, rosso ruggine), d'inverno le chiome si diradano
    const LEAFGLSL=`{vec3 _c=diffuseColor.rgb;float _gr=_c.g-max(_c.r,_c.b)*0.92;float _h=fract(sin(dot(vSeed,vec2(12.9898,78.233)))*43758.5453);
      vec3 _ac=mix(vec3(0.95,0.55,0.1),vec3(0.95,0.82,0.18),_h);_ac=mix(_ac,vec3(0.7,0.2,0.06),step(0.78,_h));_ac=mix(_ac,_c,step(0.93,_h)*0.6);
      diffuseColor.rgb=mix(_c,_ac*dot(_c,vec3(0.45,0.8,0.25))*1.5,uLf.x*smoothstep(-0.03,0.04,_gr));
      if(uLf.y>0.0){vec3 _q=floor(vLp*4.0);float _n=fract(sin(dot(_q.xy+_q.z*7.13+vSeed,vec2(12.99,78.23)))*43758.55);if(_n<uLf.y)discard;}}`;   // chiome diradate a ciuffi attaccati ai rami (prima il disegno era fisso sullo schermo e scorreva sugli alberi)
    const leafSeason=(mm,bb)=>{const ob=mm.onBeforeCompile;mm.onBeforeCompile=sh=>{ob(sh);sh.uniforms.uLf=SEA.lf;
      sh.vertexShader='varying vec2 vSeed;varying vec3 vLp;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSeed=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xz;vLp=position;');
      sh.fragmentShader='uniform vec4 uLf;varying vec2 vSeed;varying vec3 vLp;\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+LEAFGLSL);};const ck=mm.customProgramCacheKey;mm.customProgramCacheKey=()=>ck()+'_ls';};
    const prep=(key,G,leafRe,sink=0,tint=1)=>{if(!G)return;const sc=G.scene;sc.updateMatrixWorld(true);const by=new Map();sc.traverse(m=>{if(!m.isMesh)return;if(!by.has(m.material))by.set(m.material,[]);by.get(m.material).push(gBake(m,m.matrixWorld));});
      const all=[...by.values()].flat(),bb=gBox(all),h=bb.max.y-bb.min.y;
      // il tronco: centro della base
      const low=new THREE.Box3();all.forEach(x=>{for(let i=0;i<x.n;i++)if(x.pos[i*3+1]<bb.min.y+0.04*h)low.expandByPoint(_gv.set(x.pos[i*3],0,x.pos[i*3+2]));});const c=low.isEmpty()?bb.getCenter(new THREE.Vector3()):low.getCenter(new THREE.Vector3());
      gShift(all,-c.x,-bb.min.y-sink*h,-c.z,1/(h*(1-sink)));
      const parts=[...by.entries()].map(([m,l])=>{const mm=gFixMat(m.clone());const leaf=leafRe.test(m.name)||m.transparent||m.alphaTest>0;
        if(leaf){mm.transparent=false;mm.alphaTest=0.45;mm.alphaToCoverage=true;mm.side=THREE.DoubleSide;if(mm.map){mm.map=coverageMips(mm.map,0.45);}mm.roughness=0.9;mm.metalness=0;if(tint!==1)mm.color.multiplyScalar(tint);}else{mm.roughness=Math.max(0.8,mm.roughness);mm.metalness=0;}
        fadeHook(false)(mm);if(leaf&&(key==='lin'||key==='pop'))leafSeason(mm);return{geo:gMerge(l),mat:mm,name:m.name};});
      // versione leggera per la distanza (stesso modello, poche foglie e niente rami fini): stessi materiali
      let far=null;const FG=MODELS['hd_'+key2file[key]+'_far'];if(FG){const fs=FG.scene;fs.updateMatrixWorld(true);const fb=new Map();fs.traverse(m=>{if(!m.isMesh)return;const nm=m.material.name;if(!fb.has(nm))fb.set(nm,[]);fb.get(nm).push(gBake(m,m.matrixWorld));});
        const fa=[...fb.values()].flat();gShift(fa,-c.x,-bb.min.y-sink*h,-c.z,1/(h*(1-sink)));far=[...fb.entries()].map(([nm,l])=>{const P=parts.find(p=>p.name===nm)||parts[0];return{geo:gMerge(l),mat:farMat(P.mat,by,P.name)};});}
      try{far=bbMake(parts);if(far&&(key==='lin'||key==='pop'))far.forEach(f=>leafSeason(f.mat));}catch(e){console.warn('pannello albero',key,e);}
      V[key]={parts,far,items:new Set(),im:null};};
    const key2file={lin:'linden',fir:'fir',palm:'palm',cyp:'cypress',pop:'poplar'};
    prep('lin',MODELS.hd_linden,/001/);prep('fir',MODELS.hd_fir,/branch/i,0.28,1.45);prep('palm',MODELS.hd_palm,/leaves/i);prep('cyp',MODELS.hd_cypress,/2_sided/i,0,1.1);prep('pop',MODELS.hd_poplar,/branch/i,0,1.1);
    const CAP=MOBILE||QG.mid?50:110,TOT=MOBILE||QG.mid?60:130,RAD0=MOBILE?140:210,Z=new THREE.Matrix4().makeScale(0,0,0),M4=new THREE.Matrix4(),shown=new Set();let tm=0,HRAD=RAD0;window.HDTQ=l=>{HRAD=RAD0*[1,0.65,0.4][l];};
    // le ombre: solo gli alberi vicini (dove l'ombra si vede); queste copie esistono solo mentre si disegna la mappa delle ombre
    const SHR=80,SHC=[];if(!renderer.shadowMap.__hook){const sm=renderer.shadowMap,o=sm.render.bind(sm);sm.__hook=SHC;sm.render=function(...a){for(const c of sm.__hook)c.visible=true;o(...a);for(const c of sm.__hook)c.visible=false;};}
    Object.values(V).forEach(v=>{v.sh=v.parts.map(p=>{const im=new THREE.InstancedMesh(p.geo,p.mat,CAP);im.count=0;im.castShadow=true;im.userData.shKeep=1;im.receiveShadow=false;im.frustumCulled=false;im.visible=false;im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(im);renderer.shadowMap.__hook.push(im);return im;});});
    Object.values(V).forEach(v=>{v.im=v.parts.map(p=>{const im=new THREE.InstancedMesh(p.geo,p.mat,CAP);im.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(CAP*3).fill(1),3);im.instanceColor.setUsage(THREE.DynamicDrawUsage);im.count=0;im.castShadow=false;im.receiveShadow=true;im.frustumCulled=false;im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(im);return im;});});
    // it: {v,x,z,m(Matrix4),c(Color),im,q,T}
    const add=(T,it)=>{if(!V[it.v]||onRoadW(it.x,it.z,1.0)||nearBld(it.x,it.z,(it.v==='cyp'||it.v==='pop'?0.13:0.27)*Math.max(4,new THREE.Vector3().setFromMatrixColumn(it.m,1).length())))return false;(T.hdt||(T.hdt=[])).push(it);it.T=T;return true;};
    const drop=T=>{if(T.hdt)T.hdt.forEach(it=>shown.delete(it));T.hdt=null;};
    // a fine costruzione della zona: gli alberi di quella zona diventano modelli 3D leggeri (e le sagome poligonali spariscono)
    const buildFar=T=>{if(!T.hdt)return;const by={};T.hdt.forEach(it=>{if(!it.far&&V[it.v]&&V[it.v].far)(by[it.v]||(by[it.v]=[])).push(it);});
      Object.entries(by).forEach(([k,L])=>{const ims=V[k].far.map(p=>{const im=new THREE.InstancedMesh(p.geo,p.mat,L.length);im.frustumCulled=false;im.receiveShadow=true;
          L.forEach((it,q)=>{im.setMatrixAt(q,it.m);im.setColorAt(q,it.c);});scene.add(im);T.dobj.push(im);return im;});
        L.forEach((it,q)=>{it.far=ims;it.fq=q;if(it.im){it.im.visible=false;}});});};
    const update=(dt,force)=>{tm-=dt;if(tm>0&&!force)return;tm=0.4;const RAD=HRAD,cx=camera.position.x,cz=camera.position.z,R2=RAD*RAD,cand={};Object.keys(V).forEach(k=>cand[k]=[]);
      tiles.forEach(T=>{if(!T.det||!T.hdt)return;const x0=T.i*TS,z0=T.j*TS;if(cx<x0-RAD||cx>x0+TS+RAD||cz<z0-RAD||cz>z0+TS+RAD)return;
        for(const it of T.hdt){const d=(it.x-cx)**2+(it.z-cz)**2;if(d<R2)cand[it.v].push([d,it]);}});
      const now=new Set(),dirty=new Set();
      // tetto complessivo: i più vicini, di qualunque specie
      {const all=[];Object.keys(V).forEach(k=>cand[k].forEach(c=>all.push(c)));if(all.length>TOT){all.sort((a,b)=>a[0]-b[0]);const lim=all[TOT-1][0];Object.keys(V).forEach(k=>cand[k]=cand[k].filter(c=>c[0]<=lim));}}
      let eR2=R2;Object.keys(V).forEach(k=>{const L=cand[k];if(L.length>CAP){L.sort((a,b)=>a[0]-b[0]);eR2=Math.min(eR2,L[CAP-1][0]);}});{const all=[];Object.keys(V).forEach(k=>cand[k].forEach(c=>all.push(c[0])));if(all.length>=TOT){all.sort((a,b)=>a-b);eR2=Math.min(eR2,all[TOT-1]);}}FADE.uR.value=Math.sqrt(eR2);
      Object.keys(V).forEach(k=>{const L=cand[k];L.sort((a,b)=>a[0]-b[0]);const v=V[k],n=Math.min(CAP,L.length);
        let ns=0;for(let q=0;q<n;q++){const it=L[q][1];now.add(it);v.im.forEach(im=>{im.setMatrixAt(q,it.m);im.setColorAt(q,it.c);});if(L[q][0]<SHR*SHR){v.sh.forEach(im=>im.setMatrixAt(ns,it.m));ns++;}}
        v.sh.forEach(im=>{im.count=ns;im.instanceMatrix.needsUpdate=true;});
        v.im.forEach(im=>{im.count=n;im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;});});
      shown.forEach(it=>{if(!now.has(it)&&it.T.det){if(it.far||!it.im){}else if(it.im.parent){it.im.setMatrixAt(it.q,it.m0);dirty.add(it.im);}}});
      now.forEach(it=>{if(!shown.has(it)){if(it.far||!it.im){}else{if(!it.m0){it.m0=new THREE.Matrix4();it.im.getMatrixAt(it.q,it.m0);}it.im.setMatrixAt(it.q,Z);dirty.add(it.im);}}});
      dirty.forEach(im=>im.instanceMatrix.needsUpdate=true);shown.clear();now.forEach(it=>shown.add(it));};
    return Object.keys(V).length?{V,add,drop,update,buildFar}:null;}catch(e){console.warn('alberi HD non preparati',e);return null;}})();
  const PROF=(name,f)=>function(...a){if(!window.__prof)return f.apply(this,a);const t=performance.now(),r=f.apply(this,a),d=performance.now()-t,P=window.__prof,q=P[name]||(P[name]={n:0,tot:0,max:0,list:[]});q.n++;q.tot+=d;q.max=Math.max(q.max,d);if(q.list.length<200)q.list.push(+d.toFixed(1));if(d>3&&typeof PERF!=='undefined')PERF.tag(name,d);return r;};
  // ---------- laghi: costruiti una volta sola ----------
  // laghi e mare: un piano che copre tutto lo specchio d'acqua; il bordo e il colore li decide la distanza dalla riva (texture calcolata al caricamento)
  if(!HIDE)NW.lakes.forEach(L=>{try{const S=L.sdf;if(!S){console.warn('lago senza riva',L.n);return;}
    const N=S.nx*S.nz,b=new Uint8Array(N);for(let k=0;k<N;k++){const v=S.D[k];b[k]=Math.max(0,Math.min(255,Math.round((v+60)/80*255)));}
    const tx=new THREE.DataTexture(b,S.nx,S.nz,THREE.LuminanceFormat,THREE.UnsignedByteType);tx.magFilter=THREE.LinearFilter;tx.minFilter=THREE.LinearFilter;tx.unpackAlignment=1;tx.needsUpdate=true;
    const W=(S.nx-1)*S.res,H=(S.nz-1)*S.res,g=new THREE.PlaneGeometry(W,H,1,1);g.rotateX(-Math.PI/2);g.translate(S.x0+W/2,L.lv,S.z0+H/2);
    const m=waveMat(NW.waveAmp(L)),ob=m.onBeforeCompile,sea=NW.waveAmp(L)>0.5;m.onBeforeCompile=sh=>{ob(sh);sh.uniforms.uSd={value:tx};sh.uniforms.uBox={value:new THREE.Vector4(S.x0,S.z0,W+S.res,H+S.res)};
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uSd;uniform vec4 uBox;').replace('#include <color_fragment>',`#include <color_fragment>
      {float sd=texture2D(uSd,(vWp.xz-uBox.xy)/uBox.zw+0.5/vec2(${S.nx}.0,${S.nz}.0)).r*80.0-60.0;if(sd>1.2)discard;
       float dp=smoothstep(-1.0,${sea?'-70.0':'-45.0'},sd);vec3 sh0=${sea?'vec3(0.16,0.46,0.48)':'vec3(0.2,0.42,0.36)'},dp0=${sea?'vec3(0.04,0.17,0.3)':'vec3(0.05,0.17,0.24)'};
       float var=0.92+0.08*sin(vWp.x*0.011+vWp.z*0.007)*sin(vWp.z*0.013-vWp.x*0.005);diffuseColor.rgb=mix(sh0,dp0,dp)*var;diffuseColor.a=mix(0.5,0.93,dp);
       float fo=smoothstep(-2.6,-0.2,sd)*(0.55+0.45*sin(uT*1.7+vWp.x*0.35+vWp.z*0.21));
       /* (v237) onde che arrivano a riva: strisce di schiuma che avanzano verso la spiaggia e si sfrangiano (più larghe e frequenti al mare) */
       float nz=sin(vWp.x*0.21+vWp.z*0.13)*0.8+sin(vWp.x*0.07-vWp.z*0.19+uT*0.3)*1.2;float ph=sd*${sea?'0.75':'1.3'}-uT*${sea?'1.15':'0.9'}+nz;
       float br=smoothstep(0.82,0.97,sin(ph))*smoothstep(${sea?'-11.0':'-5.0'},-1.5,sd)*(0.6+0.4*sin(vWp.x*1.7+vWp.z*1.3+uT));fo=max(fo,br*${sea?'0.9':'0.55'});
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.92,0.95,0.96),fo*0.6);diffuseColor.a=max(diffuseColor.a,fo*0.85);}`);};
    m.customProgramCacheKey=()=>'wave_'+L.n;m.color.set(0xffffff);
    const mesh=new THREE.Mesh(g,m);mesh.receiveShadow=true;mesh.renderOrder=1;scene.add(mesh);}catch(e){console.warn('lago',L.n,e);}});
  // ---------- monumenti: il Duomo, costruito dalla sua pianta vera ----------
  const LMS={segs:[]};
  (NW.J.lms||[]).forEach(([kind,rg,g0])=>{if(kind!=='duomo'||HIDE)return;try{
    const n=rg.length/2;let cx=0,cz=0;for(let i=0;i<n;i++){cx+=rg[i*2];cz+=rg[i*2+1];}cx/=n;cz/=n;
    let sxx=0,szz=0,sxz=0;for(let i=0;i<n;i++){const dx=rg[i*2]-cx,dz=rg[i*2+1]-cz;sxx+=dx*dx;szz+=dz*dz;sxz+=dx*dz;}
    const th=0.5*Math.atan2(2*sxz,sxx-szz);let ax=Math.cos(th),az=Math.sin(th);if(ax>0){ax=-ax;az=-az;}// asse verso la facciata (ovest)
    const bx=-az,bz=ax;let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(let i=0;i<n;i++){const dx=rg[i*2]-cx,dz=rg[i*2+1]-cz,a=dx*ax+dz*az,b=dx*bx+dz*bz;a0=Math.min(a0,a);a1=Math.max(a1,a);b0=Math.min(b0,b);b1=Math.max(b1,b);}
    const W=(a,b)=>[cx+ax*a+bx*b,cz+az*a+bz*b],Hw=30,Hn=46,nw=(b1-b0)*0.3,bm=(b0+b1)/2;
    const stM=new THREE.MeshStandardMaterial({map:stoneTex,color:0xf3e9dd,roughness:0.7}),spM=new THREE.MeshStandardMaterial({color:0xf2e8dc,roughness:0.6}),roofDM=new THREE.MeshStandardMaterial({color:0xd8d0c5,roughness:0.8,side:THREE.DoubleSide});
    const grp=new THREE.Group();scene.add(grp);
    // muri perimetrali e tetto delle navate laterali
    {const P=[],U=[],I=[];let per=0;for(let i=0;i<n;i++){const x1=rg[i*2],z1=rg[i*2+1],x2=rg[(i+1)%n*2],z2=rg[(i+1)%n*2+1],L=Math.hypot(x2-x1,z2-z1),s=P.length/3;
        P.push(x1,g0-1,z1,x2,g0-1,z2,x1,g0+Hw,z1,x2,g0+Hw,z2);U.push(per/6,0,(per+L)/6,0,per/6,Hw/12,(per+L)/6,Hw/12);per+=L;I.push(s,s+1,s+2,s+1,s+3,s+2);LMS.segs.push([x1,z1,x2,z2]);}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:stoneTex,color:0xf3e9dd,roughness:0.7,side:THREE.DoubleSide}));m.castShadow=m.receiveShadow=true;grp.add(m);
      const ct=[];for(let i=0;i<n;i++)ct.push(new THREE.Vector2(rg[i*2],rg[i*2+1]));const tri=THREE.ShapeUtils.triangulateShape(ct,[]);const RP=[];ct.forEach(v=>RP.push(v.x,g0+Hw,v.y));
      const gr=new THREE.BufferGeometry();gr.setAttribute('position',new THREE.Float32BufferAttribute(RP,3));gr.setIndex(tri.flat());gr.computeVertexNormals();const mr=new THREE.Mesh(gr,roofDM);mr.castShadow=true;grp.add(mr);}
    // navata centrale con tetto a capanna
    const box=(a,b,y,la,lb,h,M)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(la,h,lb),M);const [x,z]=W(a,b);m.position.set(x,y+h/2,z);m.rotation.y=-Math.atan2(az,ax);m.castShadow=m.receiveShadow=true;grp.add(m);return m;};
    const nA0=a0+2,nA1=a1-12;box((nA0+nA1)/2,bm,g0+Hw-1,nA1-nA0,nw,Hn-Hw+1,stM);
    {const L=nA1-nA0,g=new THREE.BufferGeometry(),hw=nw/2+0.5,hr=7;g.setAttribute('position',new THREE.Float32BufferAttribute([-L/2,0,-hw,L/2,0,-hw,-L/2,hr,0,L/2,hr,0,-L/2,0,hw,L/2,0,hw],3));g.setIndex([0,2,1,1,2,3,4,5,2,5,3,2,0,4,2,1,3,5]);g.computeVertexNormals();
      const m=new THREE.Mesh(g,roofDM);const [x,z]=W((nA0+nA1)/2,bm);m.position.set(x,g0+Hn,z);m.rotation.y=-Math.atan2(az,ax);m.castShadow=true;grp.add(m);}
    // tiburio e guglia maggiore con la Madonnina
    const ta=a0+(a1-a0)*0.6,[tx,tz]=W(ta,bm);
    {const c1=new THREE.Mesh(new THREE.CylinderGeometry(8,9,22,8),stM);c1.position.set(tx,g0+Hn+11,tz);grp.add(c1);const c2=new THREE.Mesh(new THREE.CylinderGeometry(1.2,6.5,34,8),spM);c2.position.set(tx,g0+Hn+22+17,tz);grp.add(c2);
     const c3=new THREE.Mesh(new THREE.CylinderGeometry(0.25,1.2,10,8),spM);c3.position.set(tx,g0+Hn+56+5,tz);grp.add(c3);
     const md=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.9,4.2,8),new THREE.MeshStandardMaterial({color:0xe0b040,metalness:0.9,roughness:0.25,envMapIntensity:1.6}));md.position.set(tx,g0+Hn+66+2.1,tz);grp.add(md);[c1,c2,c3].forEach(c=>c.castShadow=true);}
    // guglie: lungo il perimetro, sui fianchi della navata e sulla facciata
    const SP=[];let acc=0;for(let i=0;i<n;i++){const x1=rg[i*2],z1=rg[i*2+1],x2=rg[(i+1)%n*2],z2=rg[(i+1)%n*2+1],L=Math.hypot(x2-x1,z2-z1);acc+=L;while(acc>7.5){acc-=7.5;const t=1-acc/L;SP.push([x1+(x2-x1)*t,g0+Hw,z1+(z2-z1)*t,1]);}}
    for(let a=nA0+4;a<nA1;a+=8)[-1,1].forEach(sd=>{const [x,z]=W(a,bm+sd*(nw/2+0.3));SP.push([x,g0+Hn,z,0.9]);});
    for(let k=0;k<6;k++){const b=bm+(k-2.5)*(b1-b0)*0.85/5,[x,z]=W(a0+1,b);SP.push([x,g0+Hw,z,1.9]);}
    {const base=new THREE.BoxGeometry(1.4,1,1.4).translate(0,0.5,0),cone=new THREE.ConeGeometry(0.75,1,6).translate(0,0.5,0);
     const i1=new THREE.InstancedMesh(base,spM,SP.length),i2=new THREE.InstancedMesh(cone,spM,SP.length),M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),S3=new THREE.Vector3();
     SP.forEach(([x,y,z,k],q)=>{i1.setMatrixAt(q,M4.compose(V.set(x,y,z),Q,S3.set(k,6*k,k)));i2.setMatrixAt(q,M4.compose(V.set(x,y+6*k,z),Q,S3.set(k,9*k,k)));});[i1,i2].forEach(im=>{im.castShadow=true;grp.add(im);});}
    // facciata a capanna verso la piazza
    {const [x,z]=W(a0+0.6,bm),g=new THREE.BufferGeometry(),hw=(b1-b0)*0.42;g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,-hw,0,0,hw,0,16,0],3));g.setIndex([0,1,2]);g.computeVertexNormals();
     const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:stoneTex,color:0xf3e9dd,roughness:0.7,side:THREE.DoubleSide}));m.position.set(x,g0+Hw,z);m.rotation.y=-Math.atan2(az,ax);grp.add(m);}
  }catch(e){console.warn('Duomo',e);}});
  // ---------- Valdovia: chiese, torri, monumenti, ciminiere, porto, spiaggia, barche, mucche ----------
  const nightMats=[[LOGO,1.1],[TOWERX.crM,1.4]],lampPoleMX=new THREE.MeshStandardMaterial({color:0x6a6f75,metalness:0.6,roughness:0.45});
  function signTex(kind,lines){return canvasTex(512,(g,n)=>{const hw=kind!=='st',bg=hw?'#1f6e3d':'#1d4f9c';const H2=kind==='hwd'?272:kind.startsWith('hw')?240:280;g.canvas.height=H2;
    g.fillStyle=bg;g.fillRect(0,0,512,H2);g.strokeStyle='#fff';g.lineWidth=8;g.strokeRect(10,10,492,H2-20);g.fillStyle='#fff';g.textAlign='left';
    if(kind==='hw1'||kind==='hw2'){g.font='bold 38px Arial';g.fillText(lines[0],40,70);g.font='bold 60px Arial';g.fillText(lines[1],40,145);g.font='bold 40px Arial';if(lines[2])g.fillText(lines[2],40,205);
      g.save();g.translate(440,140);g.rotate(kind==='hw2'?0.7:0);g.beginPath();g.moveTo(0,-60);g.lineTo(32,-18);g.lineTo(12,-18);g.lineTo(12,60);g.lineTo(-12,60);g.lineTo(-12,-18);g.lineTo(-32,-18);g.closePath();g.fill();g.restore();}
    else if(kind==='hwd'){g.font='bold 50px Arial';lines.forEach((l,i)=>g.fillText(l,40,80+i*74));}
    else if(kind==='a1'){g.fillStyle='#fff';g.beginPath();g.ellipse(120,140,80,62,0,0,7);g.fill();g.fillStyle=bg;g.font='bold 70px Arial';g.textAlign='center';g.fillText('A1',120,165);g.fillStyle='#fff';g.textAlign='left';g.font='bold 52px Arial';g.fillText('Autostrada',220,160);}
    else{g.font='bold 62px Arial';g.fillText(lines[0],40,120);g.font='bold 48px Arial';g.fillText(lines[1],40,210);g.save();g.translate(450,140);g.beginPath();g.moveTo(0,-70);g.lineTo(36,-20);g.lineTo(13,-20);g.lineTo(13,70);g.lineTo(-13,70);g.lineTo(-13,-20);g.lineTo(-36,-20);g.closePath();g.fill();g.restore();}});}
  const ADS=[['Caffè Ornello','Il risveglio di Valdovia','#5a3420','#f3e2c4','#c98a3c'],['Gelati Polare','Freschi di montagna','#bfe6f5','#0f4c75','#ffffff'],['Birra Valdorna','Bionda dal 1921','#14432b','#f2c84b','#f2c84b'],['Pasta Calvina','Al dente, sempre','#1d4fa0','#ffd23f','#ffffff'],
    ['Assicurazioni Fenice','Viaggia sereno','#8c1c1c','#ffffff','#f5a623'],['Moto Rondine','Libertà su due ruote','#111111','#ff7a1a','#ffffff'],['Acqua Pievalta','Sorgente alpina','#ffffff','#1565c0','#7fb8e6'],['Banca Serena','Il tuo futuro, in buone mani','#13284f','#ffffff','#5ec4b6'],
    ['Pneumatici Grippa','Tenuta su ogni strada','#ffd400','#111111','#111111'],['Supermercati Sole','Aperti 7 giorni su 7','#ff8a00','#ffffff','#ffe066'],['Guido Radio','Musica che fa strada','#d7261e','#ffffff','#5e1511'],['Terme di San Rocco','Relax a un passo','#0f6e6e','#ffffff','#9fe0d8'],
    ['Mobilificio Ferrandina','Arreda la tua vita','#5b3a1e','#ffe9c7','#d9a066'],['Formaggi Pievalta','Stagionati in alta quota','#f6e27a','#5a3a10','#c0392b'],['Pizzeria Da Gino','Forno a legna dal 1968','#1e7a3a','#ffffff','#e53935'],['Concessionaria Vroom','Usato garantito','#0d47a1','#ffeb3b','#ffffff'],
    ['Ornapetrol','Il pieno di Valdovia','#c8202a','#ffffff','#ffd23f'],['Cantine Collebruna','Rosso di collina','#5a0f1e','#f4d9a8','#d9a066'],['Lido Serena','Il mare più bello','#4fc3f7','#ffffff','#ffeb3b'],['Gatto Crocchette','Il gatto ringrazia','#ff7f2a','#ffffff','#4a2600'],['Autoscuola Guido','Patente in 30 giorni','#ffffff','#c8202a','#1d4fa0'],['Salumificio Montecastro','Tradizione di borgo','#7a1f1a','#ffe0b2','#ffb74d']];
  function adTex(i){const [b,sl,bg,fg,ac]=ADS[i%ADS.length];return canvasTex(512,(g,n)=>{g.canvas.height=256;g.fillStyle=bg;g.fillRect(0,0,512,256);g.fillStyle=ac;g.globalAlpha=0.35;
      for(let k=0;k<5;k++){g.beginPath();g.arc(420+k*8,40+k*30,60-k*8,0,7);g.fill();}g.globalAlpha=1;g.fillRect(0,214,512,10);g.fillStyle=fg;g.textAlign='left';
      g.font='bold '+(b.length>16?52:64)+'px Arial';g.fillText(b,32,110);g.font='italic 34px Arial';g.fillText(sl,34,170);g.strokeStyle=fg;g.lineWidth=6;g.strokeRect(8,8,496,240);});}
  // finestre accese di notte: maschera ricavata dalle zone scure delle facciate (una finestra su tre circa)
  // (v232) finestre diverse fra loro: lampadine calde, luce neutra, LED freddi, il blu della TV, tende tirate; ognuna con la sua intensità
  function winCol(){const r=Math.random(),k=0.45+Math.random()*0.55;let c;
    if(r<0.5)c=[255,190+Math.random()*45,110+Math.random()*50];else if(r<0.68)c=[255,236,205];else if(r<0.8)c=[215,232,255];else if(r<0.9)c=[110,150,255];else c=[255,150,80];
    return `rgb(${c[0]*k|0},${c[1]*k|0},${c[2]*k|0})`;}
  function nightMask(tex){const img=tex.image;if(!img||!img.getContext)return null;
    if(img.__w&&img.__w.length){const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,c.width,c.height);
      for(const[x,y,w,h]of img.__w){if(Math.random()>0.4)continue;g.fillStyle=winCol();g.fillRect(x,y,w,h);}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;return t;}const w=img.width,h=img.height,d=img.getContext('2d').getImageData(0,0,w,h).data,L=new Float32Array(w*h);
    for(let i=0;i<w*h;i++)L[i]=0.3*d[i*4]+0.59*d[i*4+1]+0.11*d[i*4+2];const sorted=Array.from(L).sort((a,b)=>a-b),th=Math.min(80,sorted[(w*h*0.18)|0]+4);
    const lab=new Int32Array(w*h).fill(-1),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),out=g.createImageData(w,h);let id=0;
    for(let i=0;i<w*h;i++){if(L[i]>=th||lab[i]>=0)continue;const lit=Math.random()<0.38,col=lit?winCol().slice(4,-1).split(',').map(Number):0,st=[i];lab[i]=id;
      while(st.length){const p=st.pop(),x=p%w,y=(p/w)|0;if(lit){out.data[p*4]=col[0];out.data[p*4+1]=col[1];out.data[p*4+2]=col[2];}out.data[p*4+3]=255;
        for(const q of [x>0?p-1:-1,x<w-1?p+1:-1,y>0?p-w:-1,y<h-1?p+w:-1])if(q>=0&&lab[q]<0&&L[q]<th){lab[q]=id;st.push(q);}}id++;}
    for(let i=0;i<w*h;i++)if(out.data[i*4+3]===0)out.data[i*4+3]=255;g.putImageData(out,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;return t;}
  let nightOn=null;
  // luci della città che si accendono gradualmente col buio (lv 0..1), non tutte di colpo
  let nightLv=-1;function setNight(on,lv){const t=lv==null?(on?1:0):lv;if(Math.abs(t-nightLv)<0.01)return;nightLv=t;nightOn=t>0.5;
    if(t>0)FAC.forEach(([m])=>{if(!m.userData.nm&&m.map){m.userData.nm=1;const tx=nightMask(m.map);if(tx){m.emissiveMap=tx;m.emissive=new THREE.Color(0xffffff);m.needsUpdate=true;}}});
    FAC.forEach(([m])=>{m.emissiveIntensity=0.9*t;});shopM.emissiveIntensity=0.75*t;lampHeadM.emissiveIntensity=2.2*t;HDLAMPM.forEach(m=>{m.emissiveIntensity=2.4*t;});poolM.visible=t>0.05;lampGlowM.opacity=0.85*t;if(poolM.userData.op0==null)poolM.userData.op0=poolM.opacity;poolM.opacity=poolM.userData.op0*t;nightMats.forEach(([m,k])=>m.emissiveIntensity=k*t);}
  // ---------- piazze: in ogni centro abitato una piazza con municipio, bandiere e chiesa ----------
  // Si cerca uno spazio libero (niente case, niente strade, terreno quasi piano) vicino al centro, affacciato su una strada.
  // (v205) la ricerca delle piazze (oltre un secondo all'avvio, molto di più sui computer lenti) dà sempre lo stesso risultato per lo stesso mondo:
  // la prima volta si calcola e si salva nel browser, poi si rilegge. Le chiese aggiunte vanno rimesse fra i landmark.
  const PIAZK='sim_piaz_'+[SEED,NW.J.blds.length,NW.roads.length,(NW.J.lms||[]).length,(NW.J.piaz||[]).length,NW.cities.length,'v2'].join('_');
  const PIAZ=(()=>{try{const c=JSON.parse(localStorage.getItem(PIAZK)||'null');if(c&&c.out){c.ch.forEach(e=>(NW.J.lms||(NW.J.lms=[])).push(e));window.__PIAZ=c.out;return c.out;}}catch(e){}
    const lm0=(NW.J.lms||[]).length;const out=[];try{
    const BH=new Map(),bk=(i,j)=>i*100003+j;NW.J.blds.forEach((b,bi)=>{const r=b[3];if(!r||r.length<6)return;let mx=1e9,Mx=-1e9,mz=1e9,Mz=-1e9;for(let q=0;q<r.length;q+=2){mx=Math.min(mx,r[q]);Mx=Math.max(Mx,r[q]);mz=Math.min(mz,r[q+1]);Mz=Math.max(Mz,r[q+1]);}
      const e=[mx,Mx,mz,Mz,r,bi];for(let i=Math.floor(mx/50);i<=Math.floor(Mx/50);i++)for(let j=Math.floor(mz/50);j<=Math.floor(Mz/50);j++){const k=bk(i,j);let l=BH.get(k);if(!l)BH.set(k,l=[]);l.push(e);}});
    const inB=(x,z,m)=>{const l=BH.get(bk(Math.floor(x/50),Math.floor(z/50)));if(!l)return false;for(const[mx,Mx,mz,Mz,r]of l){if(x<mx-m||x>Mx+m||z<mz-m||z>Mz+m)continue;let ins=false;const n=r.length/2;for(let i=0,j=n-1;i<n;j=i++){const xi=r[i*2],zi=r[i*2+1],xj=r[j*2],zj=r[j*2+1];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)ins=!ins;}if(ins||m>0)return true;}return false;};
    // ingombro dei landmark (chiese, torri, ciminiere): la piazza non ci passa sopra; i monumenti sì, ci stanno nel mezzo
    const LMB=(NW.J.lms||[]).filter(l=>typeof l[1]==='number'&&(l[0]==='church'||l[0]==='tower'||l[0]==='chim'||l[0]==='monu')).map(l=>l[0]==='church'?[l[1],l[2],Math.max(l[4],l[5])*0.62+3]:l[0]==='monu'?[l[1],l[2],l[4]*0.6+4]:[l[1],l[2],l[0]==='tower'?l[4]+3:4]);
    const inLm=(x,z)=>LMB.some(([a,b,r])=>Math.abs(a-x)<r&&Math.abs(b-z)<r&&Math.hypot(a-x,b-z)<r);
    const onRd=(x,z,m)=>{const yh0=NW.yh;NW.yh=NaN;const r=NW.roadAt(x,z,m);NW.yh=yh0;return !!r;};
    // (v214) la piazza non si sovrappone ai parcheggi (a Porto Calvino le auto in sosta finivano sul selciato davanti al monumento)
    const LOTS=NW.J.areas.filter(a=>a[0]===3).map(([k,r])=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let q=0;q<r.length;q+=2){a=Math.min(a,r[q]);b=Math.max(b,r[q]);c=Math.min(c,r[q+1]);d=Math.max(d,r[q+1]);}return[a-6,b+6,c-6,d+6,r];});
    const inLot=(x,z)=>{for(const[a,b,c,d,r]of LOTS){if(x<a||x>b||z<c||z>d)continue;const n=r.length/2;let ins=false;for(let i=0,j=n-1;i<n;j=i++){const xi=r[i*2],zi=r[i*2+1],xj=r[j*2],zj=r[j*2+1];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)ins=!ins;}if(ins)return true;
      for(let i=0,j=n-1;i<n;j=i++){const xi=r[i*2],zi=r[i*2+1],ex=r[j*2]-xi,ez=r[j*2+1]-zi,l2=ex*ex+ez*ez||1;let t=((x-xi)*ex+(z-zi)*ez)/l2;t=t<0?0:t>1?1:t;if(Math.hypot(x-xi-t*ex,z-zi-t*ez)<5)return true;}}return false;};
    // rettangolo libero: centro, direzione u, semilati A (lungo u) e B (lungo n)
    const free=(cx,cz,ux,uz,A,B,slope)=>{let hmin=1e9,hmax=-1e9;for(let a=-A;a<=A+0.01;a+=Math.max(2.5,A/6))for(let b=-B;b<=B+0.01;b+=Math.max(2.5,B/6)){const x=cx+ux*a-uz*b,z=cz+uz*a+ux*b;
        if(inB(x,z,0)||onRd(x,z,0.4)||NW.lakeAt(x,z)||inLm(x,z)||inLot(x,z))return null;const h=gH(x,z);hmin=Math.min(hmin,h);hmax=Math.max(hmax,h);if(hmax-hmin>slope)return null;}return[hmin,hmax];};
    const LM=(NW.J.lms||[]).filter(l=>(l[0]==='church'||l[0]==='duomo')&&typeof l[1]==='number');
    const hasCh=(x,z,r)=>NW.J.blds.some(b=>b[4]===1&&b[3]&&Math.abs(b[3][0]-x)<r&&Math.abs(b[3][1]-z)<r&&Math.hypot(b[3][0]-x,b[3][1]-z)<r)||LM.some(l=>Math.hypot(l[1]-x,l[2]-z)<r)||(NW.J.lms||[]).some(l=>l[0]==='duomo'&&l[1]&&l[1].length&&Math.hypot(l[1][0]-x,l[1][1]-z)<r*1.5);
    const EMB={capitale:'torre',arte:'torre',borgo:'torre',porto:'onde',lido:'onde',lago:'onde',lago2:'onde',terme:'onde',alpino:'vetta',alp:'vetta',industria:'ruota',paese:'spighe'};
    const SITES=NW.cities.map(C=>({n:C.n,x:C.wx,z:C.wz,R:C.R,st:C.st})).concat((NW.J.piaz||[]).map(p=>({n:p[4],x:p[0],z:p[1],R:200,st:'alp',fix:p})));
    for(const C of SITES){let P=null;
      if(C.fix){const[x,z,rot,S]=C.fix;P={x,z,ux:Math.cos(rot),uz:Math.sin(rot),S,g:gH(x,z)+0.12,h0:gH(x,z)-0.8};}
      else{const S0=C.R>1500?46:C.R>800?40:C.R>450?34:28,Rs=Math.min(280,Math.max(120,C.R*0.4));
        for(let S=S0;S>=22&&!P;S-=6){let best=null;
          for(let r=0;r<=Rs;r+=9)for(let a=0,na=Math.max(1,Math.round(r*6.283/9));a<na;a++){const x=C.x+Math.cos(a/na*6.283)*r,z=C.z+Math.sin(a/na*6.283)*r;
            // dev'essere affacciata su una strada (non autostrade): la strada corre lungo un lato
            let rd=null;for(const q of NW.near(x,z,S/2+16)){if(q.R.c<3||q.R.c>=10||q.R.b||q.R.t)continue;const e=q.d-q.R.w/2-S/2;if(e<1||e>9)continue;if(!rd||e<rd.e)rd={e,q};}
            if(!rd)continue;const R=rd.q.R,i=rd.q.i,ex=R.X[i+1]-R.X[i],ez=R.Z[i+1]-R.Z[i],l=Math.hypot(ex,ez)||1,ux=ex/l,uz=ez/l;
            const f=free(x,z,ux,uz,S/2,S/2,S>30?3.2:2.6);if(!f)continue;const sc=r+(f[1]-f[0])*12;if(!best||sc<best.sc)best={sc,x,z,ux,uz,S,f};}
          if(best)P={x:best.x,z:best.z,ux:best.ux,uz:best.uz,S:best.S,g:best.f[1]+0.12,h0:best.f[0]-0.8};}}
      if(!P)continue;P.n=C.n;P.st=C.st;P.monu=false;P.emb=EMB[C.st]||'spighe';const S=P.S,nx=-P.uz,nz=P.ux;
      // la strada sta dal lato in cui il centro della piazza "guarda": n punta lontano dalla strada
      {const q=NW.near(P.x,P.z,S/2+18).filter(q=>q.R.c<10)[0];if(q){const rx=q.R.X[q.i]-P.x,rz=q.R.Z[q.i]-P.z;P.away=(rx*nx+rz*nz)>0?-1:1;}else P.away=1;}
      // chiesa: chiesetta nei paesi, chiesa nei centri medi, cattedrale con cupola nelle città
      if(!C.fix&&!hasCh(P.x,P.z,220)){const big=C.R>800,mid=C.R>400,w=big?18:mid?12:9,l=big?36:mid?24:17,h=big?16:mid?11:8;
        const tries=[[0,P.away],[1,0],[-1,0]];for(const[a,b]of tries){const ax=b?nx*b:P.ux*a,az=b?nz*b:P.uz*a,d=S/2+l/2+2,cx=P.x+ax*d,cz=P.z+az*d;
          const f=free(cx,cz,ax,az,l/2+1,w/2+1.5,4);if(!f)continue;const rot=Math.atan2(az,ax);(NW.J.lms||(NW.J.lms=[])).push(['church',cx,cz,rot,w,l,h,f[0]-0.2,big?1:0]);P.church=[cx,cz];break;}}
      // municipio: il palazzo che si affaccia sulla piazza dal lato opposto alla strada (o il più vicino)
      {let best=null;const cand=new Set();for(let i=Math.floor((P.x-S)/50);i<=Math.floor((P.x+S)/50);i++)for(let j=Math.floor((P.z-S)/50);j<=Math.floor((P.z+S)/50);j++)for(const e of BH.get(bk(i,j))||[])cand.add(e);
        for(const[,, ,,r,bi]of cand){const b=NW.J.blds[bi];if(b[0]<7||b[4]===1)continue;const n=r.length/2;for(let q=0;q<n;q++){const ax=r[q*2],az=r[q*2+1],bx=r[(q+1)%n*2],bz=r[(q+1)%n*2+1],L=Math.hypot(bx-ax,bz-az);if(L<8)continue;
            const mx=(ax+bx)/2,mz=(az+bz)/2,d=Math.hypot(mx-P.x,mz-P.z);if(d>S/2+16)continue;let fx=-(bz-az)/L,fz=(bx-ax)/L;if(fx*(P.x-mx)+fz*(P.z-mz)<0){fx=-fx;fz=-fz;}
            const sc=d-(fx*(P.x-mx)+fz*(P.z-mz))/d*6;if(!best||sc<best.sc)best={sc,mx,mz,fx,fz,L,h:b[0],g:b[2],bi};}}
        if(best)P.mun=best;}
      out.push(P);}
    console.log('piazze',out.length,out.filter(p=>p.church).length,'chiese nuove',out.filter(p=>p.mun).length,'municipi');}catch(e){console.warn('piazze',e);}
    try{for(let k=0;k<localStorage.length;k++){const kk=localStorage.key(k);if(kk&&kk.startsWith('sim_piaz_')&&kk!==PIAZK)localStorage.removeItem(kk);}localStorage.setItem(PIAZK,JSON.stringify({out,ch:(NW.J.lms||[]).slice(lm0)}));}catch(e){}
    window.__PIAZ=out;return out;})();
  const inPiaz=(x,z,m=0)=>{for(const P of PIAZ){const dx=x-P.x,dz=z-P.z;if(Math.abs(dx)>P.S||Math.abs(dz)>P.S)continue;const a=dx*P.ux+dz*P.uz,b=-dx*P.uz+dz*P.ux;if(Math.abs(a)<P.S/2+m&&Math.abs(b)<P.S/2+m)return P;}return null;};
  let LMX_TR=null;
  const LMX=(()=>{const L=NW.J.lms||[],M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),S3=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0),co=new THREE.Color();
    const box4=(x,z,rot,w,l)=>{const c=Math.cos(rot),s=Math.sin(rot),P=[[-l/2,-w/2],[l/2,-w/2],[l/2,w/2],[-l/2,w/2]].map(([a,b])=>[x+a*c-b*s,z+a*s+b*c]);for(let q=0;q<4;q++)LMS.segs.push([P[q][0],P[q][1],P[(q+1)%4][0],P[(q+1)%4][1]]);};
    // ---- aree di servizio autostradali: parcheggio con auto e camion in sosta e, dove le due aree si fronteggiano, un ristoro a ponte sopra l'autostrada ----
    const SAM={};const SAPAIR=new Set();
    const saExtra=(x,z,rot,nm,yr,W2)=>{const c=Math.cos(rot),s2=Math.sin(rot);
      // parcheggio a valle delle pompe, fra la corsia dell'area e la campagna: stalli a spina, auto, furgoni e camion
      {const P0=new THREE.Group();P0.position.set(x,yr,z);P0.rotation.y=-rot;
        const asp=new THREE.Mesh(new THREE.PlaneGeometry(58,26).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x3c3d3f,roughness:0.95,polygonOffset:true,polygonOffsetFactor:-1}));asp.position.set(44,0.035,17);asp.receiveShadow=true;P0.add(asp);
        const lnM=new THREE.MeshBasicMaterial({color:0xe8e8e2});for(let k=0;k<12;k++){const ln=new THREE.Mesh(new THREE.PlaneGeometry(0.12,5).rotateX(-Math.PI/2),lnM);ln.position.set(18+k*2.6,0.05,9);P0.add(ln);}
        for(let k=0;k<4;k++){const ln=new THREE.Mesh(new THREE.PlaneGeometry(0.15,16).rotateX(-Math.PI/2),lnM);ln.position.set(50+k*4.4,0.05,20);P0.add(ln);}
        grp.add(P0);
        // lampioni del parcheggio
        const lpM=new THREE.MeshStandardMaterial({color:0x6d7277,metalness:0.5,roughness:0.4}),lgM=new THREE.MeshStandardMaterial({color:0xfff2d0,emissive:0xffe0a0,emissiveIntensity:0});nightMats.push([lgM,1.6]);
        for(const lx of [22,44,66]){const po=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.12,8,6),lpM);po.position.set(lx,4,28.5);P0.add(po);const hd=new THREE.Mesh(new THREE.BoxGeometry(1.4,0.18,0.5),lgM);hd.position.set(lx,8,27.9);P0.add(hd);}
        const rnd=(k)=>hsh(Math.round(x)+k*17,Math.round(z)+k*31);
        for(let k=0;k<(ULTRA?0:11);k++){if(rnd(k)<0.32)continue;const lx=19.3+k*2.6,lz=9,[wx,wz]=W2(lx,lz),kk=rnd(k+40)<0.15?'daily':randType(),car=makeCar(kk,randColor(),false);car.position.set(wx,NW.H(wx,wz),wz);car.rotation.y=-rot+Math.PI/2+(rnd(k+70)<0.5?0:Math.PI);grp.add(car);box4(wx,wz,rot+Math.PI/2,TYPES[kk].W,TYPES[kk].L);}
        for(let k=0;k<(ULTRA?0:3);k++){if(rnd(k+90)<0.25)continue;const lx=52.2+k*4.4,lz=20,[wx,wz]=W2(lx,lz),tk=makeCar('camion',[0xd8d8d4,0x2a5aa0,0xc8402a,0xf0f0ea][(rnd(k+91)*4)|0],false);tk.position.set(wx,NW.H(wx,wz),wz);tk.rotation.y=-rot+Math.PI/2;grp.add(tk);box4(wx,wz,rot+Math.PI/2,TYPES.camion.W,TYPES.camion.L);}}
      // ristoro a ponte: solo se c'è l'area gemella sull'altra carreggiata
      const o=SAM[nm];if(!o){SAM[nm]={x,z,yr,rot};return;}if(SAPAIR.has(nm))return;SAPAIR.add(nm);
      const ax=o.x,az=o.z,dx=x-ax,dz=z-az,D=Math.hypot(dx,dz);if(D<40||D>110)return;const ux=dx/D,uz=dz/D;
      // torri ai due lati, 14 m verso l'autostrada dalla corsia dell'area (fra il guard rail e la corsia)
      const tA=[ax+ux*14,az+uz*14],tB=[x-ux*14,z-uz*14],mx=(ax+x)/2,mz=(az+z)/2;
      let hw0=-1e9;for(let t=0.25;t<=0.75;t+=0.05)hw0=Math.max(hw0,NW.H(ax+dx*t,az+dz*t));const yb=hw0+7.4,span=Math.hypot(tB[0]-tA[0],tB[1]-tA[1]);
      const G=new THREE.Group();G.position.set(mx,yb,mz);G.rotation.y=Math.atan2(-uz,ux);   // asse locale x: da una torre all'altra
      const M=(c,o2)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:0.6},o2||{}));
      const conc=M(0xd9d5cc,{roughness:0.85}),dark=M(0x30343a,{metalness:0.3}),win=M(0x3b5566,{roughness:0.12,metalness:0.5,emissive:0xffd9a0,emissiveIntensity:0}),red=M(0xb8242c,{emissive:0xb8242c,emissiveIntensity:0}),lightB=M(0xffffff,{emissive:0xfff0d8,emissiveIntensity:0});
      nightMats.push([win,0.9]);nightMats.push([red,0.45]);nightMats.push([lightB,1.4]);
      const W=24,Lb=span+6;const bx=(w,h,d,px,py,pz,m)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(px,py,pz);G.add(b);return b;};
      bx(Lb,1.3,W,0,0.65,0,conc);                 // impalcato
      bx(Lb-2,0.4,W-2,0,1.5,0,dark);               // pavimento
      bx(Lb-2,3.4,W-2.4,0,3.4,0,win);              // fascia vetrata continua
      for(let k=-Math.floor(Lb/2/4);k<=Math.floor(Lb/2/4);k++){bx(0.22,3.4,W-2.3,k*4,3.4,0,dark);}   // montanti delle vetrate
      bx(Lb+0.6,1.1,W+0.6,0,5.65,0,conc);          // cornicione del tetto
      bx(Lb,0.12,W+0.7,0,0.2,0,lightB).position.y=-0.02;   // luci sotto l'impalcato, accese di notte sull'autostrada
      bx(Lb+0.3,0.35,W+0.65,0,5.0,0,red);          // fascia rossa
      // insegne su entrambe le facce, verso chi arriva da tutte e due le direzioni
      const sT=canvasTex(1024,(g,n)=>{g.canvas.height=n/8;g.fillStyle='#b8242c';g.fillRect(0,0,n,n/8);g.fillStyle='#fff';g.textAlign='center';g.font='bold 66px sans-serif';g.fillText('RISTORO DEL PONTE',n/2,72);g.font='bold 28px sans-serif';g.fillText('BAR  ·  RISTORANTE  ·  MARKET  ·  APERTO 24 ORE',n/2,114);});
      [1,-1].forEach(sd=>{const sg=new THREE.Mesh(new THREE.PlaneGeometry(26,3.2),M(0xffffff,{map:sT,emissiveMap:sT,emissive:0xffffff,emissiveIntensity:0}));sg.position.set(0,7.9,sd*(W/2+0.2));sg.rotation.y=sd>0?0:Math.PI;G.add(sg);nightMats.push([sg.material,0.95]);
        bx(26.4,0.25,0.25,0,6.25,sd*(W/2+0.2),dark);});
      // torri (scale e ascensori) e pile nello spartitraffico
      [-1,1].forEach(sd=>{const tx=sd*span/2,th=yb-Math.min(NW.H(...(sd<0?tA:tB)),yb)+6.2;const t=bx(7,th,9,tx,6.2-th/2,0,conc);bx(1.2,th-2,9.1,tx+sd*2.9,6.2-th/2,0,win);
        const [wx,wz]=sd<0?tA:tB;box4(wx,wz,Math.atan2(uz,ux),9,7);});
      {let med=true;for(const q of NW.near(mx,mz,2.2)){med=false;break;}if(med)[-6,6].forEach(pz=>{const ph=yb-NW.H(mx,mz);bx(1.2,ph,1.2,0,-ph/2,pz,conc);});}
      G.traverse(q=>{if(q.isMesh){q.castShadow=true;q.receiveShadow=true;}});grp.add(G);};
    const plasterM=new THREE.MeshStandardMaterial({map:stoneTex,color:0xeee4d2,roughness:0.85}),towerM=new THREE.MeshStandardMaterial({map:stoneTex,color:0xc9b79a,roughness:0.9});
    const gable=(w,l,rh)=>{const g=new THREE.BufferGeometry(),hw=w/2+0.4,hl=l/2+0.4;g.setAttribute('position',new THREE.Float32BufferAttribute([-hl,0,-hw,hl,0,-hw,-hl,rh,0,hl,rh,0,-hl,0,hw,hl,0,hw],3));
      g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,l/3,0,0,w/5,l/3,w/5,0,0,l/3,0],2));g.setIndex([0,2,1,1,2,3,4,5,2,5,3,2,0,4,2,1,3,5]);g.computeVertexNormals();return g;};
    const grp=new THREE.Group();scene.add(grp);const add=(m,sh)=>{m.castShadow=sh!==false;m.receiveShadow=true;grp.add(m);return m;};
    const anim={boats:[],smoke:[],herds:[]};
    // (v255) la ferrovia non attraversa più edifici: autogrill, distributori, chiese, torri, ciminiere, gru e cartelloni troppo vicini ai binari non si costruiscono
    const RAILR={fuel:e=>e[5]==='hw'?70:30,church:()=>26,monu:()=>16,tower:()=>12,chim:()=>12,crane:()=>16,bill:()=>7,sign:()=>4,umbr:()=>4,one:()=>10};
    L.forEach(e=>{const k=e[0];if(RAILR[k]&&typeof e[1]==='number'&&NW.railNear&&NW.railNear(e[1],e[2],RAILR[k](e)+5))return;try{
      if(k==='church'){const [,x,z,rot,w,l,h,g]=e,G=new THREE.Group();G.position.set(x,g,z);G.rotation.y=-rot;
        const nave=new THREE.Mesh(new THREE.BoxGeometry(l,h,w),plasterM);nave.position.y=h/2;G.add(nave);const rf=new THREE.Mesh(gable(w,l,w*0.4),tileRoofM);rf.position.y=h;G.add(rf);
        const tw=w*0.42,th=h*2.3,tow=new THREE.Mesh(new THREE.BoxGeometry(tw,th,tw),plasterM);tow.position.set(l/2-tw/2,th/2,w/2+tw/2);G.add(tow);
        const bel=new THREE.Mesh(new THREE.BoxGeometry(tw*0.7,2.2,tw*1.02),new THREE.MeshStandardMaterial({color:0x2a2a2a}));bel.position.set(l/2-tw/2,th-2.2,w/2+tw/2);G.add(bel);
        const sp=new THREE.Mesh(new THREE.ConeGeometry(tw*0.75,tw*1.4,4),tileRoofM);sp.rotation.y=Math.PI/4;sp.position.set(l/2-tw/2,th+tw*0.7,w/2+tw/2);G.add(sp);
        const ros=new THREE.Mesh(new THREE.CircleGeometry(w*0.16,16),new THREE.MeshStandardMaterial({color:0x5a6a7a,roughness:0.3,metalness:0.4}));ros.position.set(-l/2-0.05,h*0.7,0);ros.rotation.y=-Math.PI/2;G.add(ros);
        if(e[8]){// cattedrale: tamburo e cupola all'incrocio della navata
          const dr=new THREE.Mesh(new THREE.CylinderGeometry(w*0.3,w*0.3,w*0.28,16),plasterM);dr.position.set(l*0.18,h+w*0.38,0);G.add(dr);
          const cu=new THREE.Mesh(new THREE.SphereGeometry(w*0.31,18,10,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0x8a9a8a,roughness:0.55,metalness:0.35}));cu.position.set(l*0.18,h+w*0.52,0);G.add(cu);
          const lt=new THREE.Mesh(new THREE.CylinderGeometry(w*0.05,w*0.06,w*0.16,8),plasterM);lt.position.set(l*0.18,h+w*0.9,0);G.add(lt);}
        G.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});grp.add(G);box4(x,z,rot,w,l);}
      else if(k==='tower'){const [,x,z,h,w,g]=e,t=add(new THREE.Mesh(new THREE.BoxGeometry(w,h,w),towerM));t.position.set(x,g+h/2,z);
        for(let q=0;q<12;q++){const a=q%3,sd=(q/3)|0,m=add(new THREE.Mesh(new THREE.BoxGeometry(1.1,1.4,1.1),towerM)),o=(a-1)*w*0.36,p=w/2-0.55;const [dx,dz]=[[o,p],[p,o],[o,-p],[-p,o]][sd];m.position.set(x+dx,g+h+0.7,z+dz);}
        box4(x,z,0,w,w);}
      else if(k==='monu'){const [,x,z,rot,size,g]=e;if(!MONU)return;const t=MONU[(Math.abs(Math.round(x*7+z*3))%MONU.length)],bw=t.box.max.x-t.box.min.x,bd=t.box.max.z-t.box.min.z,sc=Math.min(size/Math.max(bw,bd),26/t.box.max.y);
        const G=gInstance(t,sc);G.position.set(x,g,z);G.rotation.y=-rot;grp.add(G);const f=t.foot;box4(x,z,rot,(f.max.z-f.min.z)*sc,(f.max.x-f.min.x)*sc);}
      else if(k==='chim'){const [,x,z,h,g]=e,m=add(new THREE.Mesh(new THREE.CylinderGeometry(1.3,2.2,h,10),new THREE.MeshStandardMaterial({color:0x8a5a48,roughness:0.9})));m.position.set(x,g+h/2,z);
        for(const yy of [0.55,0.85]){const r=add(new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.6,1.6,10),new THREE.MeshStandardMaterial({color:0xe8e4dc})));r.position.set(x,g+h*yy,z);}
        anim.smoke.push({x,z,y:g+h,p:[]});LMS.segs.push([x-1.6,z,x+1.6,z],[x,z-1.6,x,z+1.6]);}
      else if(k==='crane'){const [,x,z,rot,g]=e,yel=new THREE.MeshStandardMaterial({color:0xd8a020,roughness:0.6}),G=new THREE.Group();G.position.set(x,g,z);G.rotation.y=rot;
        [[-6,-5],[6,-5],[-6,5],[6,5]].forEach(([a,b])=>{const l=new THREE.Mesh(new THREE.BoxGeometry(0.9,26,0.9),yel);l.position.set(a,13,b);G.add(l);});
        const top=new THREE.Mesh(new THREE.BoxGeometry(14,4,12),yel);top.position.y=27;G.add(top);const boom=new THREE.Mesh(new THREE.BoxGeometry(1.4,1.6,46),yel);boom.position.set(0,29,14);G.add(boom);
        const cab=new THREE.Mesh(new THREE.BoxGeometry(4,3,4),new THREE.MeshStandardMaterial({color:0xeeeeee}));cab.position.set(0,24,6);G.add(cab);G.traverse(o=>{if(o.isMesh)o.castShadow=true;});grp.add(G);}
      else if(k==='quay'){const P=e[1],top=e[2],A=[],I=[];for(let q=0;q<P.length/2;q++){const s0=A.length/3;A.push(P[q*2],-5,P[q*2+1],P[q*2],top,P[q*2+1]);if(q){I.push(s0-2,s0,s0-1,s0-1,s0,s0+1);LMS.segs.push([P[q*2-2],P[q*2-1],P[q*2],P[q*2+1]]);}}
        const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(A,3));g.setIndex(I);g.computeVertexNormals();add(new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0x9a968e,roughness:0.9,side:THREE.DoubleSide})),false);}
      else if(k==='ship'){const [,x,z,rot,len,ty]=e,G=new THREE.Group(),B=len*0.15,hull=new THREE.Shape();hull.moveTo(-len/2,-B/2);hull.lineTo(len*0.32,-B/2);hull.quadraticCurveTo(len/2,-B*0.2,len/2,0);hull.quadraticCurveTo(len/2,B*0.2,len*0.32,B/2);hull.lineTo(-len/2,B/2);hull.lineTo(-len/2,-B/2);
        const hg=new THREE.ExtrudeGeometry(hull,{depth:len*0.09,bevelEnabled:false});hg.rotateX(-Math.PI/2);hg.translate(0,-len*0.03,0);
        const hc=[0x223a5e,0xf2f2f2,0x8a2a22][ty%3];G.add(new THREE.Mesh(hg,new THREE.MeshStandardMaterial({color:hc,roughness:0.6})));const dk=len*0.06;
        const sup=new THREE.Mesh(new THREE.BoxGeometry(len*(ty===1?0.6:0.14),len*(ty===1?0.1:0.12),B*0.9),new THREE.MeshStandardMaterial({color:0xf4f4f0,roughness:0.5}));sup.position.set(ty===1?-len*0.05:-len*0.38,dk+len*(ty===1?0.05:0.06),0);G.add(sup);
        const fun=new THREE.Mesh(new THREE.CylinderGeometry(B*0.12,B*0.14,len*0.08,10),new THREE.MeshStandardMaterial({color:0xc23a2a}));fun.position.set(-len*0.4,dk+len*0.16,0);G.add(fun);
        if(ty===0){const cols=[0xb03a2e,0x2e6db0,0xe0a020,0x2e8a4a,0x777777,0xd06a20];for(let a=0;a<7;a++)for(let b=0;b<3;b++)for(let c=0;c<2;c++){const m=new THREE.Mesh(new THREE.BoxGeometry(len*0.075,2.5,B*0.28),new THREE.MeshStandardMaterial({color:cols[(a*3+b*5+c)%6],roughness:0.7}));m.position.set(-len*0.22+a*len*0.08,dk+1.25+c*2.5,(b-1)*B*0.3);G.add(m);}}
        if(ty===1)for(let q=0;q<2;q++){const w=new THREE.Mesh(new THREE.BoxGeometry(len*0.55,0.8,B*0.92),new THREE.MeshStandardMaterial({color:0x2b3640}));w.position.set(-len*0.05,dk+2+q*3,0);G.add(w);}
        G.position.set(x,0,z);G.rotation.y=-rot;G.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});grp.add(G);}
      else if(k==='umbr'){const P=e[1],n=P.length/2;if(!n)return;const pole=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.04,0.04,2.4,5).translate(0,1.2,0),new THREE.MeshStandardMaterial({color:0xdddddd}),n),
        can=new THREE.InstancedMesh(new THREE.ConeGeometry(1.25,0.55,8).translate(0,2.45,0),new THREE.MeshStandardMaterial({roughness:0.8}),n),bed=new THREE.InstancedMesh(new THREE.BoxGeometry(0.7,0.25,1.9).translate(0.9,0.3,0),new THREE.MeshStandardMaterial({color:0xf2f0ea}),n);
        const cols=[0xd8322a,0x2c6fb8,0xf0c020,0x2a9a5a,0xf07a20,0xffffff];for(let q=0;q<n;q++){const x=P[q*2],z=P[q*2+1],g=NW.Hg(x,z);M4.compose(V.set(x,g,z),Q.identity(),S3.set(1,1,1));pole.setMatrixAt(q,M4);can.setMatrixAt(q,M4);bed.setMatrixAt(q,M4);co.setHex(cols[q*7%6]).convertSRGBToLinear();can.setColorAt(q,co);}
        [pole,can,bed].forEach(m=>{m.castShadow=true;grp.add(m);});}
      else if(k==='boat'){const [,cx,cz,rx,rz,ph,sp,ty,lv]=e,G=new THREE.Group(),L=ty?9:7.5,hs=new THREE.Shape();hs.moveTo(-L/2,-1.2);hs.lineTo(L*0.25,-1.2);hs.quadraticCurveTo(L/2,-0.4,L/2,0);hs.quadraticCurveTo(L/2,0.4,L*0.25,1.2);hs.lineTo(-L/2,1.2);hs.lineTo(-L/2,-1.2);
        const hg=new THREE.ExtrudeGeometry(hs,{depth:1.1,bevelEnabled:false});hg.rotateX(-Math.PI/2);hg.translate(0,-0.4,0);G.add(new THREE.Mesh(hg,new THREE.MeshStandardMaterial({color:ty?0xffffff:[0xf2f2f2,0x1e3d6b,0xb02a22][Math.abs(Math.round(cx))%3],roughness:0.4})));
        if(ty){const mast=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.08,10,6),new THREE.MeshStandardMaterial({color:0xcccccc}));mast.position.set(0.3,5.6,0);G.add(mast);const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute([0.3,1.2,0,0.3,10.3,0,-3.6,1.3,0],3));sg.computeVertexNormals();
          G.add(new THREE.Mesh(sg,new THREE.MeshStandardMaterial({color:0xfafaf5,side:THREE.DoubleSide,roughness:0.7})));}
        else{const cb=new THREE.Mesh(new THREE.BoxGeometry(2.4,1.1,1.8),new THREE.MeshStandardMaterial({color:0xe8e8e8}));cb.position.set(-0.4,1.2,0);G.add(cb);const gl=new THREE.Mesh(new THREE.BoxGeometry(0.1,0.7,1.6),new THREE.MeshStandardMaterial({color:0x334455,roughness:0.2}));gl.position.set(0.85,1.3,0);gl.rotation.z=0.5;G.add(gl);}
        G.traverse(o=>{if(o.isMesh)o.castShadow=true;});grp.add(G);anim.boats.push({G,cx,cz,rx,rz,ph,sp,lv});}
      else if(k==='sign'){const [,x,z,ang,kind,lines]=e,dx=Math.cos(ang),dz=Math.sin(ang),hw=kind.startsWith('hw'),W=hw?6.4:2.6,Hh=hw?(kind==='hwd'?3.4:3.0):1.4,y0=NW.Hg(x,z),yr=Math.max(y0,NW.H(x,z)),y=yr+(hw?4.2:2.0);
        const tex=signTex(kind,lines),G=new THREE.Group();G.position.set(x,yr,z);G.rotation.y=Math.atan2(-dx,-dz);
        const pn=new THREE.Mesh(new THREE.PlaneGeometry(W,Hh),new THREE.MeshStandardMaterial({map:tex,roughness:0.5,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:0}));pn.position.y=y-yr;G.add(pn);nightMats.push([pn.material,0.35]);
        const bk=new THREE.Mesh(new THREE.BoxGeometry(W,Hh,0.08),new THREE.MeshStandardMaterial({color:0x8a8e92,metalness:0.5,roughness:0.5}));bk.position.set(0,y-yr,-0.06);G.add(bk);
        (hw?[-W/2+0.4,W/2-0.4]:[0]).forEach(o=>{const p=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.09,y-yr+Hh/2,8),lampPoleMX);p.position.set(o,(y-yr+Hh/2)/2-0.3,-0.12);G.add(p);});
        G.traverse(o=>{if(o.isMesh)o.castShadow=true;});grp.add(G);}
      else if(k==='bill'){const [,x,z,ang,ad,g]=e,dx=Math.cos(ang),dz=Math.sin(ang),G=new THREE.Group(),tex=adTex(ad);G.position.set(x,g,z);G.rotation.y=Math.atan2(-dx,-dz);
        const pn=new THREE.Mesh(new THREE.PlaneGeometry(8,4),new THREE.MeshStandardMaterial({map:tex,roughness:0.6,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:0}));pn.position.y=5.2;G.add(pn);nightMats.push([pn.material,0.55]);
        const bk=new THREE.Mesh(new THREE.BoxGeometry(8.3,4.3,0.25),new THREE.MeshStandardMaterial({color:0x5a5e62,roughness:0.7}));bk.position.set(0,5.2,-0.15);G.add(bk);
        [-2.6,2.6].forEach(o=>{const p=new THREE.Mesh(new THREE.CylinderGeometry(0.14,0.16,4.6,8),lampPoleMX);p.position.set(o,2.3,-0.2);G.add(p);});
        G.traverse(o=>{if(o.isMesh)o.castShadow=true;});grp.add(G);box4(x,z,0,1,1);}
      else if(k==='layby'){// piazzola di sosta: cestini (alcuni stracolmi), sacchetti e un po' di sporcizia per terra, colonnina SOS
        const [,x,z,ang,off,id]=e,dx=Math.cos(ang),dz=Math.sin(ang),rx=-dz,rz=dx,r1=hsh(id,3),dirt=0.25+r1*0.75,G=new THREE.Group();
        const M=LMX_TR||(LMX_TR={pole:new THREE.MeshStandardMaterial({color:0x5a5f63,metalness:0.6,roughness:0.5}),bin:new THREE.MeshStandardMaterial({color:0x2f5a36,metalness:0.3,roughness:0.6}),bag:new THREE.MeshStandardMaterial({color:0x151617,roughness:0.35}),
          lit:[0xe9e6df,0xd23a2a,0x2f6fb5,0xf0d040,0x9bc4d8,0x8a6a48].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:0.8})),sos:new THREE.MeshStandardMaterial({color:0xe8e4da,roughness:0.6}),sosR:new THREE.MeshStandardMaterial({color:0xd8282a,roughness:0.5}),
          gC:new THREE.CylinderGeometry(0.32,0.28,0.8,12,1,true),gL:new THREE.CylinderGeometry(0.34,0.34,0.05,12),gP:new THREE.CylinderGeometry(0.035,0.035,1.1,6),gI:new THREE.IcosahedronGeometry(0.3,0),gB:new THREE.BoxGeometry(1,1,1),gCan:new THREE.CylinderGeometry(0.033,0.033,0.12,8)});
        const put=(geo,mat,px,py,pz,sx,sy,sz,ry,rxx)=>{const m=new THREE.Mesh(geo,mat);m.position.set(px,py,pz);m.scale.set(sx,sy,sz);m.rotation.set(rxx||0,ry||0,0);m.castShadow=true;G.add(m);return m;};
        const nb=1+(r1>0.55?1:0);for(let b=0;b<nb;b++){const u=(b-(nb-1)/2)*7+(hsh(id,b+9)-0.5)*3,bx=x+dx*u+rx*(off+1.4),bz=z+dz*u+rz*(off+1.4),y=Math.max(NW.Hg(bx,bz),NW.H(bx,bz));
          put(M.gP,M.pole,bx,y+0.55,bz,1,1,1);put(M.gC,M.bin,bx,y+0.75,bz,1,1,1);put(M.gL,M.pole,bx,y+1.16,bz,1,1,1);
          const full=dirt>0.45&&hsh(id,b+20)<dirt;if(full){put(M.gI,M.bag,bx,y+1.3,bz,1.15,0.8,1.1,b);if(dirt>0.75)put(M.gI,M.bag,bx+0.35,y+0.22,bz+0.2,0.9,0.7,0.8,b+1);}
          const nl=Math.round(dirt*dirt*14);for(let q=0;q<nl;q++){const a2=hsh(id*31+q,b)*6.283,rr=0.4+hsh(q,id+b)*2.2,lx=bx+Math.cos(a2)*rr,lz=bz+Math.sin(a2)*rr,ly=Math.max(NW.Hg(lx,lz),NW.H(lx,lz));
            if(q%3===0)put(M.gCan,M.lit[(q+id)%6],lx,ly+0.03,lz,1,1,1,a2,Math.PI/2);else put(M.gB,M.lit[(q*7+id)%6],lx,ly+0.012,lz,0.12+hsh(q,3)*0.2,0.012,0.09+hsh(q,5)*0.16,a2);}}
        // colonnina SOS arancio-bianca accanto al guard rail
        {const sx=x+dx*12+rx*(off+1.45),sz=z+dz*12+rz*(off+1.45),y=Math.max(NW.Hg(sx,sz),NW.H(sx,sz));put(M.gB,M.sos,sx,y+0.7,sz,0.45,1.4,0.35,Math.atan2(-dz,dx));put(M.gB,M.sosR,sx,y+1.25,sz,0.47,0.22,0.37,Math.atan2(-dz,dx));}
        add(G,false);}
      else if(k==='fuel'){const [,x,z,rot,nm,kd]=e,yr=NW.H(x,z),G=new THREE.Group();G.position.set(x,yr,z);G.rotation.y=-rot;const hw=kd==='hw';
        const wh=new THREE.MeshStandardMaterial({color:0xf4f4f2,roughness:0.5}),rd=new THREE.MeshStandardMaterial({color:0xc8202a,roughness:0.45,emissive:0xc8202a,emissiveIntensity:0}),gy=new THREE.MeshStandardMaterial({color:0x6d7277,metalness:0.5,roughness:0.4});
        nightMats.push([rd,0.5]);const L=hw?26:16,Wc=hw?13:11;
        const ap=new THREE.Mesh(new THREE.PlaneGeometry(L+14,22).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x9a9a96,roughness:0.95,polygonOffset:true,polygonOffsetFactor:-1}));ap.position.set(0,0.03,14.5);ap.receiveShadow=true;G.add(ap);
        const cn=new THREE.Mesh(new THREE.BoxGeometry(L,0.7,Wc),wh);cn.position.set(0,5.6,2.4);G.add(cn);const band=new THREE.Mesh(new THREE.BoxGeometry(L+0.1,0.32,Wc+0.1),rd);band.position.set(0,5.4,2.4);G.add(band);
        const lt=new THREE.Mesh(new THREE.PlaneGeometry(L-1,Wc-1).rotateX(Math.PI/2),new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xfff4e0,emissiveIntensity:0}));lt.position.set(0,5.24,2.4);G.add(lt);nightMats.push([lt.material,1.2]);
        const isl=new THREE.Mesh(new THREE.BoxGeometry(L-4,0.2,1.4),new THREE.MeshStandardMaterial({color:0xd8d5cc,roughness:0.8}));isl.position.set(0,0.1,4.8);G.add(isl);
        for(let q=-1;q<=1;q++){const px=q*(L/2-4);const pil=new THREE.Mesh(new THREE.BoxGeometry(0.45,5.3,0.45),wh);pil.position.set(px,2.65,4.8);G.add(pil);
          [-1.6,1.6].forEach(o=>{if(q===0&&!hw)return;const pu=new THREE.Mesh(new THREE.BoxGeometry(0.9,1.7,0.55),wh);pu.position.set(px+o,1.05,4.8);G.add(pu);const tp=new THREE.Mesh(new THREE.BoxGeometry(0.95,0.25,0.6),rd);tp.position.set(px+o,1.9,4.8);G.add(tp);
            const sc=new THREE.Mesh(new THREE.PlaneGeometry(0.5,0.32),new THREE.MeshStandardMaterial({color:0x223344,emissive:0x66ccff,emissiveIntensity:0.6}));sc.position.set(px+o,1.45,4.51);sc.rotation.y=Math.PI;G.add(sc);});}
        const sh=new THREE.Mesh(new THREE.BoxGeometry(hw?18:10,4.2,hw?9:7),new THREE.MeshStandardMaterial({color:hw?0xe9e2d4:0xf1efea,roughness:0.8}));sh.position.set(0,2.1,hw?17.5:14.5);G.add(sh);
        const gl=new THREE.Mesh(new THREE.PlaneGeometry(hw?14:7,2.2),new THREE.MeshStandardMaterial({color:0x2e4a5e,roughness:0.15,metalness:0.4,emissive:0xffe2a8,emissiveIntensity:0}));gl.position.set(0,1.6,(hw?17.5-4.51:14.5-3.51));gl.rotation.y=Math.PI;G.add(gl);nightMats.push([gl.material,0.6]);
        const sgT=canvasTex(256,(g,n)=>{g.fillStyle='#c8202a';g.fillRect(0,0,n,n/2);g.fillStyle='#fff';g.font='bold 44px sans-serif';g.textAlign='center';g.fillText(hw?'RISTORO':'BAR',n/2,58);g.font='bold 30px sans-serif';g.fillText('ORNAPETROL',n/2,104);});
        const sg=new THREE.Mesh(new THREE.PlaneGeometry(hw?8:6,hw?1.6:1.2),new THREE.MeshStandardMaterial({map:sgT,emissiveMap:sgT,emissive:0xffffff,emissiveIntensity:0}));sgT.repeat.set(1,0.5);sgT.offset.set(0,0.5);sg.position.set(0,3.6,(hw?17.5-4.52:14.5-3.52));sg.rotation.y=Math.PI;G.add(sg);nightMats.push([sg.material,0.9]);
        const tot=new THREE.Mesh(new THREE.BoxGeometry(0.5,hw?9:6,2.2),rd);tot.position.set(-(L/2+4),(hw?9:6)/2,7);G.add(tot);
        const prT=canvasTex(128,(g,n)=>{g.fillStyle='#fff';g.fillRect(0,0,n,n*2);g.fillStyle='#c8202a';g.font='bold 22px sans-serif';g.textAlign='center';g.fillText('ORNAPETROL',64,26);g.fillStyle='#111';g.font='bold 20px monospace';g.fillText('Benzina 1,79',64,62);g.fillText('Diesel  1,69',64,92);});
        [1,-1].forEach(sd=>{const pp=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshStandardMaterial({map:prT,emissiveMap:prT,emissive:0xffffff,emissiveIntensity:0}));pp.position.set(-(L/2+4)+sd*0.26,(hw?9:6)-1.6,7);pp.rotation.y=sd*Math.PI/2;G.add(pp);nightMats.push([pp.material,0.8]);});
        G.traverse(o=>{if(o.isMesh){o.castShadow=o!==ap&&o!==lt;o.receiveShadow=true;}});grp.add(G);
        const c=Math.cos(rot),s2=Math.sin(rot),W2=(lx,lz)=>[x+lx*c-lz*s2,z+lx*s2+lz*c];
        {const[a1,b1]=W2(0,4.8);box4(a1,b1,rot,1.4,L-4);}{const[a1,b1]=W2(0,hw?17.5:14.5);box4(a1,b1,rot,hw?9:7,hw?18:10);}{const[a1,b1]=W2(-(L/2+4),7);box4(a1,b1,rot,2.2,0.5);}
        if(hw)saExtra(x,z,rot,nm,yr,W2);}
      else if(k==='cows')anim.herds.push({x:e[1],z:e[2],n:e[3],g:e[4],cows:null});
      else if(k==='island'){const [,x,z,r,g]=e;let hy=-1e9;for(let q=0;q<12;q++){const a=q/12*6.28;hy=Math.max(hy,gH(x+Math.cos(a)*(r+2),z+Math.sin(a)*(r+2)),gH(x+Math.cos(a)*r*0.5,z+Math.sin(a)*r*0.5));}hy+=0.3;
        // aiuola rialzata: cordolo, prato, anello di fiori, cespugli potati e un tiglio vero al centro
        const base=add(new THREE.Mesh(new THREE.CylinderGeometry(r+0.25,r+0.35,2.2,40),new THREE.MeshStandardMaterial({color:0xd9d6cf,roughness:0.8})),false);base.position.set(x,hy-1.1,z);
        const gr=new THREE.Mesh(new THREE.CircleGeometry(r,40),parkM);gr.rotation.x=-Math.PI/2;gr.position.set(x,hy+0.02,z);grp.add(gr);gr.receiveShadow=true;
        {const nF=Math.round(r*7),fl=new THREE.InstancedMesh(new THREE.SphereGeometry(0.22,6,4),new THREE.MeshStandardMaterial({roughness:0.9}),nF),M=new THREE.Matrix4(),C=new THREE.Color(),P=[0xd8304a,0xf2c230,0xffffff,0xe86a9a,0x8a5ad0];
          for(let q=0;q<nF;q++){const a=q/nF*6.28,rr=r*0.82+(hsh(q,x|0)-0.5)*0.9;M.makeTranslation(x+Math.cos(a)*rr,hy+0.2,z+Math.sin(a)*rr);fl.setMatrixAt(q,M);fl.setColorAt(q,C.setHex(P[(q>>2)%5]));}grp.add(fl);}
        for(let q=0;q<7;q++){const a=q/7*6.28+0.4,rr=r*0.5,bu=add(new THREE.Mesh(leafG,new THREE.MeshStandardMaterial({color:0x3f6b30,roughness:1})));bu.scale.set(0.45,0.32,0.45);bu.position.set(x+Math.cos(a)*rr,hy+0.4,z+Math.sin(a)*rr);}
        /* l'albero vero (tiglio) lo mette la tessera del terreno insieme agli altri alberi */
        for(let q=0;q<16;q++){const a=q/16*Math.PI*2,b=(q+1)/16*Math.PI*2;LMS.segs.push([x+Math.cos(a)*r,z+Math.sin(a)*r,x+Math.cos(b)*r,z+Math.sin(b)*r]);}}
    }catch(err){console.warn('ornavia',k,err);}});
    try{const sk=new Set();anim.boats.forEach(b=>sk.add(b.G));const n=mergeStatic(grp,sk);console.log('monumenti uniti:',n);FARC.reg(grp,sk);}catch(e){console.warn('unione monumenti',e);}
    // fumo delle ciminiere: un'unica mesh di pannelli rivolti alla telecamera (prima era una chiamata grafica per ogni sbuffo)
    // (v244) sbuffi a nuvola (tanti cerchi morbidi), grigio chiaro: il fumo si gonfia salendo, si piega col vento e si dissolve nella foschia
    const smT=canvasTex(128,(g,n)=>{g.clearRect(0,0,n,n);for(let i=0;i<26;i++){const a=Math.random()*6.28,r=Math.random()*n*0.26,x=n/2+Math.cos(a)*r,y=n/2+Math.sin(a)*r,R=n*(0.12+Math.random()*0.16),v=150+Math.random()*50|0,gr=g.createRadialGradient(x,y,0,x,y,R);
        gr.addColorStop(0,`rgba(${v},${v-4},${v-8},.32)`);gr.addColorStop(1,`rgba(${v},${v-4},${v-8},0)`);g.fillStyle=gr;g.fillRect(x-R,y-R,R*2,R*2);}});
    const SMP=30,SMN=anim.smoke.length*SMP,smA=new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1,SMN)),1);smA.setUsage(THREE.DynamicDrawUsage);
    const smG=new THREE.PlaneGeometry(1,1);smG.setAttribute('aA',smA);
    const smM=new THREE.MeshBasicMaterial({map:smT,transparent:true,depthWrite:false,fog:true});
    smM.onBeforeCompile=sh=>{sh.vertexShader='attribute float aA;varying float vA;\n'+sh.vertexShader.replace('#include <project_vertex>','vA=aA;vec4 _c=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float _s=length(instanceMatrix[0].xyz);vec4 mvPosition=viewMatrix*_c;mvPosition.xy+=position.xy*_s;gl_Position=projectionMatrix*mvPosition;');
      sh.fragmentShader='varying float vA;\n'+sh.fragmentShader.replace('#include <alphatest_fragment>','diffuseColor.a*=vA;\n#include <alphatest_fragment>');};smM.customProgramCacheKey=()=>'smokeIM';
    const smI=SMN?new THREE.InstancedMesh(smG,smM,SMN):null;if(smI){smI.frustumCulled=false;smI.renderOrder=2;grp.add(smI);}
    anim.smoke.forEach((S,si)=>{for(let q=0;q<SMP;q++)S.p.push({t:q/SMP,j:hsh(si,q)*6.28,k:0.8+0.4*hsh(q,si+3)});});
    const smMx=new THREE.Matrix4(),smQ=new THREE.Quaternion(),smV=new THREE.Vector3(),smS=new THREE.Vector3();
    let T0=0;
    function update(dt){T0+=dt;const cx=camera.position.x,cz=camera.position.z;
      anim.boats.forEach(b=>{if(Math.abs(b.cx-cx)+Math.abs(b.cz-cz)>4000){b.G.visible=false;return;}b.G.visible=true;const a=b.ph+T0*b.sp,x=b.cx+Math.cos(a)*b.rx,z=b.cz+Math.sin(a)*b.rz;
        b.G.position.set(x,b.lv+0.05*Math.sin(T0*1.7+b.ph),z);b.G.rotation.y=Math.atan2(Math.cos(a)*b.rz,Math.sin(a)*b.rx)+(b.sp>0?0:Math.PI);b.G.rotation.z=0.03*Math.sin(T0*1.3+b.ph);});
      if(smI){let q=0;const wd=WIND.dir,ws=0.4+0.6*Math.min(1,(WIND.s||0.4)),wx=Math.cos(wd),wz=Math.sin(wd);
        anim.smoke.forEach(S=>{const near=Math.abs(S.x-cx)+Math.abs(S.z-cz)<3000;S.p.forEach(P=>{P.t=(P.t+dt*0.045)%1;const t=P.t,bend=Math.pow(t,1.5)*120*ws,tw=Math.sin(T0*0.4+P.j)*t*6;
          smV.set(S.x+wx*bend+Math.cos(P.j)*tw,S.y+1.5+t*90*(1-0.35*ws),S.z+wz*bend+Math.sin(P.j)*tw);smS.setScalar(near?(3+t*t*70+t*14)*P.k:0);smMx.compose(smV,smQ,smS);smI.setMatrixAt(q,smMx);
          smA.array[q]=near?0.75*Math.min(1,t*14)*Math.pow(1-t,1.3):0;q++;});});smI.instanceMatrix.needsUpdate=true;smA.needsUpdate=true;}
      anim.herds.forEach(H=>{const d=Math.abs(H.x-cx)+Math.abs(H.z-cz);if(d<450&&!H.cows){H.cows=[];for(let q=0;q<H.n;q++){const a=makeAnimal('cow'),x=H.x+(hsh(q,H.x|0)-0.5)*26,z=H.z+(hsh(q+9,H.z|0)-0.5)*26;a.position.set(x,gH(x,z),z);a.rotation.y=hsh(q,3)*6.28;scene.add(a);H.cows.push(a);}}
        else if(d>650&&H.cows){H.cows.forEach(a=>scene.remove(a));H.cows=null;}
        if(H.cows&&d<200)H.cows.forEach(a=>{if(a.userData.mixer)a.userData.mixer.update(dt);});});}
    const smog=L.filter(e=>e[0]==='smog').map(e=>({x:e[1],z:e[2],r:e[3]}));
    return {update,smog};})();
  // quartieri malfamati: alcune zone industriali (non tutte) e qualche periferia delle città grandi
  // quartieri disegnati dal generatore (per ora solo Valdorna): cerchi che ricoprono le zone malfamate, eleganti, direzionali e popolari
  const ZONES=(NW.J.lms||[]).filter(l=>l[0]==='zone').map(l=>({t:l[1],x:l[2],z:l[3],r:l[4]})),ZT=new Map();
  ZONES.forEach(Z=>{const k=tk(Math.floor(Z.x/TS),Math.floor(Z.z/TS));let l=ZT.get(k);if(!l)ZT.set(k,l=[]);l.push(Z);});
  function zoneAt(x,z){const i=Math.floor(x/TS),j=Math.floor(z/TS);let best=null,bd=1e9;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const l=ZT.get(tk(i+a,j+b));if(l)for(const Z of l){const d=Math.hypot(x-Z.x,z-Z.z);if(d<Z.r&&d<bd){bd=d;best=Z.t;}}}return best;}
  window.__zoneAt=zoneAt;
  let RZ=null;function rough(){if(RZ)return RZ;RZ=LMX.smog.filter((S,i)=>hsh(i+5,(S.x|0)+3)<0.65);
    ZONES.forEach(Z=>{if(Z.t==='malf')RZ.push({x:Z.x,z:Z.z,r:Z.r*1.05,sub:1});});
    NW.cities.forEach((c,ci)=>{if(c.r1<1000)return;if(ZONES.some(Z=>Math.hypot(Z.x-c.wx,Z.z-c.wz)<c.r1))return;const n=c.r1>1500?3:c.st==='industria'?1:2;let got=0;
      for(let k=0;k<12&&got<n;k++){const a=hsh(ci+1,k+3)*6.28+k*2.1,d=c.r1*(0.6+0.15*hsh(k,ci+9)),x=c.wx+Math.cos(a)*d,z=c.wz+Math.sin(a)*d;if(NW.Hg(x,z)<3||NW.lakeAt(x,z))continue;
        if(RZ.some(S=>Math.hypot(S.x-x,S.z-z)<S.r+c.r1*0.2))continue;RZ.push({x,z,r:c.r1*0.17,sub:1});got++;}});return RZ;}
  const inRough=(x,z)=>rough().some(S=>Math.hypot(x-S.x,z-S.z)<S.r);
  // ---------- indici per mattonella ----------
  const segT=new Map();NW.roads.forEach((R,ri)=>{for(let i=0;i<R.N-1;i++){const k=tk(Math.floor((R.X[i]+R.X[i+1])/2/TS),Math.floor((R.Z[i]+R.Z[i+1])/2/TS));let l=segT.get(k);if(!l)segT.set(k,l=[]);l.push(ri,i);}});
  const rivers=NW.J.rivers.map(([w,n,p])=>({w,n,p}));const rivT=new Map();rivers.forEach((R,ri)=>{for(let i=0;i<R.p.length/2-1;i++){const k=tk(Math.floor((R.p[i*2]+R.p[i*2+2])/2/TS),Math.floor((R.p[i*2+1]+R.p[i*2+3])/2/TS));let l=rivT.get(k);if(!l)rivT.set(k,l=[]);l.push(ri,i);}});
  const bldT=new Map();NW.J.blds.forEach((b,bi)=>{const k=tk(Math.floor(b[3][0]/TS),Math.floor(b[3][1]/TS));let l=bldT.get(k);if(!l)bldT.set(k,l=[]);l.push(bi);});
  // (v239) cordolo in pietra più scura (granito) lungo il bordo del marciapiede verso la strada: faccia verticale e una fascia di 20 cm sopra
  const curbTex=canvasTex(256,(g,n)=>{g.fillStyle='#77746f';g.fillRect(0,0,n,n);for(let i=0;i<2600;i++){const v=90+Math.random()*60|0;g.fillStyle=`rgba(${v},${v-2},${v-6},0.5)`;g.fillRect(Math.random()*n,Math.random()*n,2,2);}
      g.fillStyle='rgba(30,30,30,0.55)';for(let x=0;x<n;x+=n/2)g.fillRect(x,0,2,n);});curbTex.wrapS=curbTex.wrapT=THREE.RepeatWrapping;
  const curbM=new THREE.MeshStandardMaterial({map:curbTex,color:0x858079,roughness:0.75,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
  // (v246) trama del marciapiede composta dalle lastre in pietra del modello allegato (img/marciapiede.jpg); finché non arriva resta quella disegnata
  {const im=new Image();im.onload=()=>{const cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;cv.getContext('2d').drawImage(im,0,0);const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
      swM.map=t;swM.normalMap=null;addRelief(swM,5,0.7);swM.color.set(0xc4c4c2);swM.needsUpdate=true;window.__swTex=t;};im.src='img/marciapiede.jpg';}
  const swM=addRelief(new THREE.MeshStandardMaterial({map:paverTex,color:0xa4a4a2,roughness:0.9,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),6,0.8);
  const manTex=canvasTex(64,(g,n)=>{g.fillStyle='#3a3a3a';g.beginPath();g.arc(32,32,31,0,7);g.fill();g.strokeStyle='#6a6a68';g.lineWidth=3;g.beginPath();g.arc(32,32,28,0,7);g.stroke();g.strokeStyle='#555';g.lineWidth=2;for(let k=-20;k<=20;k+=8){g.beginPath();g.moveTo(32+k,8);g.lineTo(32+k,56);g.stroke();g.beginPath();g.moveTo(8,32+k);g.lineTo(56,32+k);g.stroke();}});
  const manM=new THREE.MeshStandardMaterial({map:manTex,transparent:true,alphaTest:0.5,roughness:0.6,metalness:0.4,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-16}),manG=new THREE.CircleGeometry(0.38,14).rotateX(-Math.PI/2);
  const lampPoleG=(()=>{const a=new THREE.CylinderGeometry(0.06,0.09,7.6,7).translate(0,3.8,0).toNonIndexed(),b=new THREE.BoxGeometry(1.7,0.08,0.08).translate(0.85,7.5,0).toNonIndexed(),g=new THREE.BufferGeometry(),pa=a.attributes.position.array,pb=b.attributes.position.array,P=new Float32Array(pa.length+pb.length);P.set(pa);P.set(pb,pa.length);g.setAttribute('position',new THREE.BufferAttribute(P,3));g.computeVertexNormals();return g;})();
  const lampHeadG=new THREE.BoxGeometry(0.7,0.16,0.32).translate(1.6,7.42,0),lampPoleM=new THREE.MeshStandardMaterial({color:0x4a4f55,metalness:0.6,roughness:0.45}),lampHeadM=new THREE.MeshStandardMaterial({color:0xdddddd,emissive:0xffd28a,emissiveIntensity:0});
  // (v246) lampioni veri dal pacchetto di modelli (palo in metallo con sbraccio e armatura; lanterna su palo basso per i centri storici)
  // Le parti si fondono in una geometria per materiale, con il piede del palo nell'origine e lo sbraccio verso +x (verso la strada).
  const HDLAMPM=new Set();
  // (v255) un edificio tocca la ferrovia? (cerchio che lo contiene più 6 m: massicciata, pali della linea aerea)
  const railHit=ring=>{if(!NW.railNear)return false;const n=ring.length/2;let cx=0,cz=0;for(let q=0;q<n;q++){cx+=ring[q*2];cz+=ring[q*2+1];}cx/=n;cz/=n;let r=0;for(let q=0;q<n;q++)r=Math.max(r,Math.hypot(ring[q*2]-cx,ring[q*2+1]-cz));return !!NW.railNear(cx,cz,r+6);};
  // (v248) materiale dell'ombra negli angoli: nero con trasparenza sfumata (forte contro il muro, nulla a 1,1-1,5 m)
  const AOM=(()=>{const cv=document.createElement('canvas');cv.width=4;cv.height=64;const g=cv.getContext('2d'),gr=g.createLinearGradient(0,0,0,64);gr.addColorStop(0,'rgba(0,0,0,0.7)');gr.addColorStop(0.2,'rgba(0,0,0,0.42)');gr.addColorStop(0.55,'rgba(0,0,0,0.12)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,4,64);
    const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.flipY=false;return new THREE.MeshBasicMaterial({color:0x000000,map:t,transparent:true,side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});})();
  // (v246) cuoce una lista di [nodo, matrice] in una geometria per materiale; con matrice specchiata gira l'ordine dei vertici
  function hdBake(list,mk){const out={};for(const[node,M]of list){if(!node)continue;node.updateMatrixWorld(true);node.traverse(o=>{if(!o.isMesh)return;const b=gBake(o,M.clone().multiply(o.matrixWorld));const k=o.material.name||'m';(out[k]||(out[k]={mat:o.material,bs:[]})).bs.push(b);});}
    return Object.values(out).map(({mat,bs})=>{let nv=0,ni=0;bs.forEach(b=>{nv+=b.n;ni+=b.idx.length;});const P=new Float32Array(nv*3),N=new Float32Array(nv*3),U=new Float32Array(nv*2),I=new Uint32Array(ni);let o=0,q=0;
      bs.forEach(b=>{P.set(b.pos,o*3);N.set(b.nor,o*3);U.set(b.uv,o*2);for(let t=0;t<b.idx.length;t++)I[q+t]=b.idx[t]+o;o+=b.n;q+=b.idx.length;});
      const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(P,3));G.setAttribute('normal',new THREE.BufferAttribute(N,3));G.setAttribute('uv',new THREE.BufferAttribute(U,2));G.setIndex(new THREE.BufferAttribute(I,1));if(!bs.every(b=>b.hasN))G.computeVertexNormals();G.computeBoundingSphere();
      return{G,m:mk(mat)};});}
  const HDL=(()=>{try{const Mo=typeof MODELS!=='undefined'&&MODELS.hd_lamp;if(!Mo)return null;const sc=Mo.scene;sc.updateMatrixWorld(true);const nn=n=>String(n||'').replace(/[\s.]/g,''),by=n=>{let r=null;sc.traverse(o=>{if(!r&&nn(o.name)===nn(n))r=o;});return r;};
    const take=(node,M,out)=>{out.push([node,M]);},fin=out=>hdBake(out,mat=>{const m=new THREE.MeshStandardMaterial({map:mat.map||null,color:mat.map?0xffffff:0x80868c,roughness:0.6,metalness:0.3});if(/_ON$|OZPR/.test(mat.name)){m.emissive=new THREE.Color(0xffd9a0);m.emissiveIntensity=0;m.emissiveMap=mat.map||null;m.userData.lamp=1;}return m;});
    const bbox=n=>{const b=new THREE.Box3();n.updateMatrixWorld(true);n.traverse(o=>{if(!o.isMesh)return;const k=gBake(o,o.matrixWorld);for(let i=0;i<k.n;i++)b.expandByPoint(_gv.set(k.pos[i*3],k.pos[i*3+1],k.pos[i*3+2]));});return b;};
    // lampione stradale
    const pole=by('Slup_metal_Szary'),arm=by('Wysiegnik'),head=by('Oprawa_ORZ7_ON');let street=null,hx=1.4,hy=8.9;
    if(pole&&arm&&head){const out=[],bp=bbox(pole),ba=bbox(arm),bh=bbox(head),px=(bp.min.x+bp.max.x)/2,pz=(bp.min.z+bp.max.z)/2,top=bp.max.y-0.25;
      take(pole,new THREE.Matrix4().makeTranslation(-px,-0.02,-pz),out);
      take(arm,new THREE.Matrix4().makeTranslation(-ba.min.x,top-ba.min.y,-(ba.min.z+ba.max.z)/2),out);
      const ax=ba.max.x-ba.min.x,ay=top+(ba.max.y-ba.min.y),hc=bh.getCenter(new THREE.Vector3()),hl=bh.max.z-bh.min.z;
      const MH=new THREE.Matrix4().makeTranslation(ax+hl*0.38,ay-0.1,0).multiply(new THREE.Matrix4().makeRotationY(Math.PI/2)).multiply(new THREE.Matrix4().makeTranslation(-hc.x,-bh.max.y,-hc.z));take(head,MH,out);street=fin(out);hx=ax+hl*0.38;hy=ay-0.25;}
    // lanterna su palo basso (centri storici, vie strette)
    let park=null;const pk=by('Slup_metal_Szary_park.001');if(pk){const out=[],b=bbox(pk),c=b.getCenter(new THREE.Vector3());take(pk,new THREE.Matrix4().makeTranslation(-c.x,-b.min.y-0.02,-c.z),out);park=fin(out);park.h=b.max.y-b.min.y;}
    // palo in cemento per le linee elettriche di campagna
    let wz=null;const pw=by('SlupWZ_10m');if(pw){const out=[],b=bbox(pw),c=b.getCenter(new THREE.Vector3());take(pw,new THREE.Matrix4().makeTranslation(-c.x,-b.min.y-1.0,-c.z),out);wz=fin(out);wz.top=b.max.y-b.min.y-1.0;}
    window.__HDL={street,park,wz,hx,hy};return{street,park,wz,hx,hy};}catch(e){console.warn('lampioni',e);return null;}})();
  const poolTex=canvasTex(64,(g,n)=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,214,150,1)');gr.addColorStop(0.35,'rgba(255,200,130,0.55)');gr.addColorStop(0.7,'rgba(255,190,120,0.15)');gr.addColorStop(1,'rgba(255,190,120,0)');g.fillStyle=gr;g.fillRect(0,0,n,n);});
  const poolM=new THREE.MeshBasicMaterial({map:poolTex,transparent:true,opacity:0.5,blending:THREE.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-10,polygonOffsetUnits:-20,toneMapped:false}),poolG=new THREE.CircleGeometry(7.2,24).rotateX(-Math.PI/2);poolM.visible=false;   /* (v220) chiazze più larghe e luminose: la notte non è più uniforme */
  const lampVolM=volMat(0xffd6a0,75);window.__lampVolM=lampVolM;
  // (v233) riflesso del lampione sull'asfalto bagnato: una striscia di luce che dal piede del lampione si allunga verso chi guarda
  // (la direzione si calcola nello shader, nessun lavoro per fotogramma); si vede solo di notte con la pioggia (STREAKK)
  const streakG=new THREE.PlaneGeometry(1,1).translate(0,0.5,0);
  const streakM=new THREE.ShaderMaterial({uniforms:{uK:STREAKK,uC:{value:new THREE.Color(0xffc887)}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,fog:false,polygonOffset:true,polygonOffsetFactor:-12,polygonOffsetUnits:-24,
    vertexShader:`varying vec2 vU;varying float vD;void main(){vec3 o=(instanceMatrix*vec4(0.0,0.0,0.0,1.0)).xyz;vec2 dv=cameraPosition.xz-o.xz;float L=length(dv);vec2 f=dv/max(L,0.001),r=vec2(-f.y,f.x);
      float len=min(L*0.8,4.0+L*0.35);vec2 p=o.xz+r*position.x*(0.7+0.03*L)+f*position.y*len;vec4 mv=viewMatrix*vec4(p.x,o.y,p.y,1.0);vU=uv;vD=L;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform float uK;uniform vec3 uC;varying vec2 vU;varying float vD;void main(){float a=uK*(1.0-abs(vU.x*2.0-1.0));a*=a;a*=smoothstep(0.0,0.08,vU.y)*pow(1.0-vU.y,1.4)*(1.0-smoothstep(45.0,70.0,vD))*smoothstep(3.0,8.0,vD);
      a*=0.75+0.25*sin(vU.y*40.0+vD);gl_FragColor=vec4(uC*a,1.0);}`});   /* (v232) cono di luce sotto ogni lampione */
  const lampGlowM=new THREE.PointsMaterial({map:poolTex,size:3.2,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,sizeAttenuation:true,toneMapped:false});
  function furniture(T){const x0=T.i*TS,z0=T.j*TS,l=segT.get(T.key);if(!l)return;const LP=[],MH=[],LPS=[];if(T.snap)T.snap=T.snap.filter(e=>!e.dt);
    for(let q=0;q<l.length;q+=2){const R=NW.roads[l[q]],i=l[q+1];if(!NW.swRoad(R)||!NW.cityAt(R.X[i],R.Z[i]))continue;const a=R.cum[i],b=R.cum[i+1],L=b-a;if(L<0.5)continue;
      const tx=(R.X[i+1]-R.X[i])/L,tz=(R.Z[i+1]-R.Z[i])/L,nx=-tz,nz=tx;
      for(let s=Math.ceil(a/29)*29;s<b;s+=29){const t=(s-a)/L,x=R.X[i]+tx*(s-a),z=R.Z[i]+tz*(s-a),h=R.Hh[i]+(R.Hh[i+1]-R.Hh[i])*t,sd=((s/29)|0)%2?1:-1;if(NW.nearJ(x,z,13))continue;
        const lo=R.w/2+Math.min(1.5,(NW.SWW||2.5)*0.55),px=x+nx*sd*lo,pz=z+nz*sd*lo;if(NW.near(px,pz,0.5).some(q=>q.R!==R&&!q.R.t&&q.d<q.R.w/2+0.5)||nearBld(px,pz,0.3))continue;LP.push([px,h+NW.SWH,pz,Math.atan2(nz*sd,-nx*sd),x+nx*sd*(R.w/2-1.0),z+nz*sd*(R.w/2-1.0),h]);addSeg(T,px-0.1,pz,px+0.1,pz);LPS.push(T.segs[T.segs.length-1]);}
      for(let s=Math.ceil((a+17)/43)*43-17;s<b;s+=43){const t=(s-a)/L,x=R.X[i]+tx*(s-a),z=R.Z[i]+tz*(s-a),h=R.Hh[i]+(R.Hh[i+1]-R.Hh[i])*t,sd=((s/43)|0)%2?1:-1;MH.push([x+nx*sd*R.w/4,h+0.06,z+nz*sd*R.w/4]);}}
    const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),V2=new THREE.Vector3(),S1=new THREE.Vector3(1,1,1),UPV=new THREE.Vector3(0,1,0);
    if(LP.length){const io=new THREE.InstancedMesh(poolG,poolM,LP.length),LPP=LP.map(()=>[]);
      // (v246) nei centri storici lanterne su palo basso, altrove lampioni con lo sbraccio sulla strada (modelli veri, se caricati)
      const KD=LP.map(([x,,z])=>{if(!HDL||!HDL.park)return 0;const C=NW.cityAt(x,z);return C&&Math.hypot(x-C.wx,z-C.wz)<C.r1*0.45?1:0;});
      const HX=k=>KD[k]?0:(HDL&&HDL.street?HDL.hx:1.6),HY=k=>KD[k]?(HDL.park.h-0.35):(HDL&&HDL.street?HDL.hy:7.3);
      if(HDL&&HDL.street){for(const[kind,parts]of[[0,HDL.street],[1,HDL.park]]){if(!parts)continue;const ids=[];KD.forEach((v,k)=>{if(v===kind)ids.push(k);});if(!ids.length)continue;
          for(const{G,m}of parts){const im=new THREE.InstancedMesh(G,m,ids.length);ids.forEach((k,j)=>{const[x,y,z,rot]=LP[k];Q.setFromAxisAngle(UPV,rot);im.setMatrixAt(j,M4.compose(V.set(x,y,z),Q,S1));LPP[k].push([im,j]);});im.castShadow=true;im.receiveShadow=true;im.frustumCulled=false;scene.add(im);T.dobj.push(im);if(m.userData.lamp)HDLAMPM.add(m);}}}
      else{const ip=new THREE.InstancedMesh(lampPoleG,lampPoleM,LP.length),ih=new THREE.InstancedMesh(lampHeadG,lampHeadM,LP.length);LP.forEach(([x,y,z,rot],k)=>{Q.setFromAxisAngle(UPV,rot);M4.compose(V.set(x,y,z),Q,S1);ip.setMatrixAt(k,M4);ih.setMatrixAt(k,M4);LPP[k].push([ip,k],[ih,k]);});ip.castShadow=true;[ip,ih].forEach(m=>{scene.add(m);T.dobj.push(m);});}
      LP.forEach(([x,y,z,rot,gx,gz,gh],k)=>{Q.identity();io.setMatrixAt(k,M4.compose(V.set(gx,gh+0.08,gz),Q,S1));});scene.add(io);T.dobj.push(io);
      {const P=new Float32Array(LP.length*3);LP.forEach(([x,y,z,rot],k)=>{const c=Math.cos(rot),sn=Math.sin(rot);P[k*3]=x+c*HX(k);P[k*3+1]=y+HY(k);P[k*3+2]=z-sn*HX(k);});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));const pt=new THREE.Points(g,lampGlowM);scene.add(pt);T.dobj.push(pt);
        const iv=new THREE.InstancedMesh(VOLGEO,lampVolM,LP.length);iv.renderOrder=4;LP.forEach(([x,y,z,rot,gx,gz,gh],k)=>{const hh=Math.max(3,P[k*3+1]-gh-0.9);M4.compose(V.set(P[k*3],P[k*3+1]-0.05,P[k*3+2]),Q.identity(),V2.set(3.3,hh,3.3));iv.setMatrixAt(k,M4);});iv.computeBoundingSphere&&0;iv.frustumCulled=false;scene.add(iv);T.dobj.push(iv);
        const isr=new THREE.InstancedMesh(streakG,streakM,LP.length);LP.forEach(([x,y,z,rot,gx,gz,gh],k)=>{M4.makeTranslation(P[k*3],gh+0.09,P[k*3+2]);isr.setMatrixAt(k,M4);});isr.frustumCulled=false;isr.renderOrder=3;scene.add(isr);T.dobj.push(isr);
        // (v255) lampioni che si spezzano a velocità molto alta (oltre ~80 km/h): via il palo, la luce, la chiazza, il cono e il riflesso
        LP.forEach(([x,y,z],k)=>SNAP.add(T,{dt:1,x,y,z,r:0.25,v0:22,v1:22,heavy:true,parts:[...LPP[k],[io,k,false],[iv,k,false],[isr,k,false]],pts:[[g.attributes.position,k]],seg:LPS[k]}));
        T.lampP=P;T.lampLP=LP;}}
    if(MH.length){const im=new THREE.InstancedMesh(manG,manM,MH.length);MH.forEach(([x,y,z],k)=>im.setMatrixAt(k,M4.compose(V.set(x,y,z),Q.identity(),S1)));scene.add(im);T.dobj.push(im);}}
  const RLS=(NW.J.rails||[]).map(([k,p])=>({k,p})),railT=new Map();RLS.forEach((R,ri)=>{for(let i=0;i<R.p.length/2-1;i++){const k=tk(Math.floor((R.p[i*2]+R.p[i*2+2])/2/TS),Math.floor((R.p[i*2+1]+R.p[i*2+3])/2/TS));let l=railT.get(k);if(!l)railT.set(k,l=[]);l.push(ri,i);}});
  const trackM=new THREE.MeshStandardMaterial({color:0x9a9ea3,metalness:0.7,roughness:0.35,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-12});
  // ---- sotto gli alberi: ombra di contatto (sempre) e sottobosco (solo vicino) ----
  const TUND=(()=>{const cv=document.createElement('canvas');cv.width=cv.height=128;const g=cv.getContext('2d');
      // macchia d'ombra morbida e irregolare: più scura vicino al tronco, bordo sfrangiato
      for(let k=0;k<26;k++){const a=Math.random()*6.283,r=Math.random()*22,x=64+Math.cos(a)*r,y=64+Math.sin(a)*r,R=18+Math.random()*(60-r-18),gr=g.createRadialGradient(x,y,0,x,y,R);gr.addColorStop(0,'rgba(0,0,0,0.16)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);}
      {const gr=g.createRadialGradient(64,64,0,64,64,34);gr.addColorStop(0,'rgba(0,0,0,0.45)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);}
      const tex=new THREE.CanvasTexture(cv);
      const sm=new THREE.MeshBasicMaterial({map:tex,color:0x10140a,transparent:true,depthWrite:false,opacity:0.8,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
      sm.onBeforeCompile=()=>{};
      const plane=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
      // ciuffo d'erba: sette fili sottili aperti a ventaglio (non un cono pieno), con la punta più chiara
      const wc=(g,f)=>{g=g.index?g.toNonIndexed():g;const p=g.attributes.position,c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const k=f(p.getY(i));c[i*3]=c[i*3+1]=c[i*3+2]=k;}g.setAttribute('color',new THREE.BufferAttribute(c,3));return g;};
      const blades=[];for(let k=0;k<7;k++){const a=k/7*6.283,t=0.18+((k*37)%10)/40;const b=new THREE.ConeGeometry(0.06,1,3,1,true).translate(0,0.5,0);b.rotateZ(Math.cos(a)*t);b.rotateX(Math.sin(a)*t);b.translate(Math.cos(a)*0.12,0,Math.sin(a)*0.12);blades.push(wc(b,y=>0.75+0.35*y));}
      const tuft=(()=>{const P=[],N=[],C=[];blades.forEach(g=>{P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);C.push(...g.attributes.color.array);});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));return g;})();
      const bush=wc(new THREE.IcosahedronGeometry(0.5,1).translate(0,0.3,0),y=>0.7+0.4*(y+0.2)),flat=wc(new THREE.BoxGeometry(1,0.02,1),()=>1),stone=wc(new THREE.DodecahedronGeometry(0.5,0),y=>0.8+0.3*(y+0.5));
      const ugM=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
      const list=[],_M=new THREE.Matrix4(),_Q=new THREE.Quaternion(),_V=new THREE.Vector3(),_S=new THREE.Vector3(),_E=new THREE.Euler(),_C=new THREE.Color(),_U=new THREE.Vector3(0,1,0);
      // it: [x, y base, z, scala dell'albero, conifera 0/1]
      function build(T,it){try{if(!it.length)return;const HG=NW.Hg,SH=new THREE.InstancedMesh(plane,sm,it.length),U={tuft:[],bush:[],flat:[],stone:[]},cap=it.length>500?500/it.length:1;
        it.forEach(([x,g,z,sc,con],q)=>{const r=sc*(con?0.3:0.42),id=((x*7)|0)^((z*13)|0),gx=HG(x+1.5,z)-HG(x-1.5,z),gz=HG(x,z+1.5)-HG(x,z-1.5);
          _V.set(-gx/3,1,-gz/3).normalize();_Q.setFromUnitVectors(_U,_V);SH.setMatrixAt(q,_M.compose(_V.set(x+0.3,g+0.1,z-0.2),_Q,_S.set(r*2.2,1,r*2.2)));   // adagiata sul pendio
          if(NW.cityAt(x,z)||hsh(id,21)>cap)return;const g0=HG(x,z),mont=g>480||con,coll=!mont&&g>230,n=mont?7:coll?9:13;
          for(let k=0;k<n;k++){const a2=hsh(id+k*13,2)*6.283,rr=0.5+hsh(id+k,8)*r*0.85,px=x+Math.cos(a2)*rr,pz=z+Math.sin(a2)*rr,py=g+(HG(px,pz)-g0)-0.04,w=hsh(k,id);
            if((mont&&k%2)||(!mont&&coll&&k%3===0)){const yh0=NW.yh;NW.yh=NaN;const onR=NW.roadAt(px,pz,1.6);NW.yh=yh0;if(onR)continue;}if(NW.railNear(px,pz,7.5)||NW.pgIn(px,pz))continue;   // (v217) niente sassi né cespugli sulla carreggiata o sul suo bordo
            if(mont){if(k%2)U.stone.push([px,py-0.08,pz,0.25+w*0.5,0.18+w*0.3,a2,[0x8a8780,0x7a776f,0x96928a][k%3]]);else U.tuft.push([px,py,pz,0.35+w*0.3,0.45+w*0.45,a2,w<0.5?0x4f6a34:0x6b7a3c]);}   // sassi e felci
            else if(coll&&k%3===0)U.bush.push([px,py,pz,0.9+w*0.9,0.7+w*0.7,a2,w<0.5?0x34472a:0x4a4f2c]);   // rovi e cespugli
            else U.tuft.push([px,py,pz,0.25+w*0.35,0.55+w*0.75,a2,w<0.45?0xb5a46a:w<0.75?0x8f8f55:0x5f7a3a]);}   // erba alta secca e qualche ortica
          for(let k=0;k<4;k++){const a2=hsh(id+k*7,5)*6.283,rr=0.4+hsh(id+k,6)*r*0.7,px=x+Math.cos(a2)*rr,pz=z+Math.sin(a2)*rr;U.flat.push([px,g+(HG(px,pz)-g0)+0.03,pz,0.5+hsh(k,id+1)*0.9,1,a2,mont?0x6b5a3e:[0x7a5c34,0x8d7444,0x5e4b2e][k%3]]);}});   // foglie, rametti, aghi
        SH.frustumCulled=false;SH.renderOrder=1;scene.add(SH);T.dobj.push(SH);
        for(const key of ['bush','stone']){const A=U[key];   // v174: erba e foglie ora le fa WGRASS, un solo disegno attorno alla telecamera
if(!A.length)continue;const geo={tuft,bush,flat,stone}[key],im=new THREE.InstancedMesh(geo,ugM,A.length);
          A.forEach(([px,py,pz,w,h,a2,col],q)=>{_Q.setFromAxisAngle(_U,a2);im.setMatrixAt(q,_M.compose(_V.set(px,py,pz),_Q,_S.set(w,key==='flat'?1:h,key==='flat'?w*0.6:w)));_C.setHex(col).convertSRGBToLinear();im.setColorAt(q,_C);});
          im.receiveShadow=true;im.userData.cx=(T.i+0.5)*TS;im.userData.cz=(T.j+0.5)*TS;scene.add(im);T.dobj.push(im);list.push(im);}}catch(e){console.warn('sottobosco',e);}}
      return{sm,plane,tuft,bush,flat,stone,ugM,list,build,
        // di notte niente sole: l'ombra di contatto resta appena accennata
        tick(){const d=Math.max(0,Math.min(1,typeof DAYLV!=='undefined'?DAYLV:1));sm.opacity=0.35+0.5*d;
          const cx=camera.position.x,cz=camera.position.z;for(let i=list.length-1;i>=0;i--){const u=list[i];if(!u.parent){list.splice(i,1);continue;}u.visible=Math.abs(u.userData.cx-cx)+Math.abs(u.userData.cz-cz)<520;}}};})();
  const TVARY=(()=>{const EL=new THREE.Euler(),QL=new THREE.Quaternion();return (x,z,y,s)=>{const r1=hsh(x|0,(z|0)+3),r2=hsh((z|0)+5,x|0),lean=r1<0.18?0.04+r2*0.06:r2*0.025,la=hsh((x|0)+9,z|0)*6.283,HG=NW.Hg,h0=HG(x,z),dn=h0-Math.min(HG(x+1.2,z),HG(x-1.2,z),HG(x,z+1.2),HG(x,z-1.2));
      EL.set(Math.cos(la)*lean,r2*6.283,Math.sin(la)*lean,'YXZ');QL.setFromEuler(EL);return{y:y-Math.max(0,dn)-0.12,k:0.78+r1*0.5,q:QL};};})();
  setInterval(()=>{try{TUND.tick();}catch(e){}},400);window.__tund=TUND;
  const TR=NW.J.trees||[],treeT=new Map(),FZ=(NW.J.lms||[]).filter(l=>l[0]==='fuel').map(l=>[l[1]+Math.cos(l[3])*30,l[2]+Math.sin(l[3])*30,l[5]==='hw'?62:28]);   // niente alberi dentro bar, pompe e parcheggi
  for(let i=0;i<TR.length/2;i++){if(FZ.some(f=>Math.hypot(TR[i*2]-f[0],TR[i*2+1]-f[1])<f[2]))continue;const k=tk(Math.floor(TR[i*2]/TS),Math.floor(TR[i*2+1]/TS));let l=treeT.get(k);if(!l)treeT.set(k,l=[]);l.push(i);}
  // stalli di un parcheggio a raso: file parallele al lato più lungo, due file per corsia; fx,fz = verso del muso (verso la corsia)
  function lotStalls(ring,lamps){const n=ring.length/2;let bl=0,tx=1,tz=0;for(let q=0;q<n;q++){const ax=ring[q*2],az=ring[q*2+1],bx=ring[(q+1)%n*2],bz=ring[(q+1)%n*2+1],L=Math.hypot(bx-ax,bz-az);if(L>bl){bl=L;tx=(bx-ax)/L;tz=(bz-az)/L;}}
    const nx=-tz,nz=tx;let mu=1e9,Mu=-1e9,mv=1e9,Mv=-1e9;for(let q=0;q<n;q++){const u=ring[q*2]*tx+ring[q*2+1]*tz,v=ring[q*2]*nx+ring[q*2+1]*nz;mu=Math.min(mu,u);Mu=Math.max(Mu,u);mv=Math.min(mv,v);Mv=Math.max(Mv,v);}
    const inP=(x,z)=>{let ins=false;for(let i=0,j=n-1;i<n;j=i++){const xi=ring[i*2],zi=ring[i*2+1],xj=ring[j*2],zj=ring[j*2+1];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)ins=!ins;}return ins;};
    const ry=Math.atan2(-tz,tx),out=[];
    for(let v=mv+2;v<Mv-2;v+=16.4){if(lamps){const vv=v+8.2;for(const u of[mu-0.9,Mu+0.9]){const x=u*tx+vv*nx,z=u*tz+vv*nz,xi=(u<mu?u+2:u-2)*tx+vv*nx,zi=(u<mu?u+2:u-2)*tz+vv*nz;if(inP(xi,zi))out.push({x,z,ry});}continue;}
      for(const[dv,fl]of[[2.5,1],[13.9,-1]]){const vv=v+dv;for(let u=mu+1.5;u<Mu-1.5;u+=2.6){const x=u*tx+vv*nx,z=u*tz+vv*nz;
        if(!inP(x+nx*2.4,z+nz*2.4)||!inP(x-nx*2.4,z-nz*2.4)||!inP(x+tx*1.3,z+tz*1.3)||!inP(x-tx*1.3,z-tz*1.3))continue;out.push({x,z,tx,tz,ry,fx:nx*fl,fz:nz*fl});}}}
    return out;}
  const areaT=new Map();NW.J.areas.forEach((a,ai)=>{const k=tk(Math.floor(a[1][0]/TS),Math.floor(a[1][1]/TS));let l=areaT.get(k);if(!l)areaT.set(k,l=[]);l.push(ai);});
  // ---------- colore del terreno ----------
  let TCR=0;
  function tcol(x,z,h,sl){const n=0.86+0.14*fbm(x/80,z/80,2);let c;
    const fld=hsh(Math.floor(x/140+fbm(x/300,z/300,1)*2),Math.floor(z/110));
    // tavolozza per zona: costa calda e asciutta, colline verdi morbide, montagna più fredda; macchie grandi di prato più giallo o più verde
    const mz=fbm(x/1100+3,z/1100-7,2)/0.75,coast=1-sstep(25,140,h),mont=sstep(380,800,h);
    // prato più verde e vario: zone più fresche (verde), più asciutte (giallo paglia) e chiazze di terra bruna, tutto sfumato
    const wet=fbm(x/260-4,z/260+9,3)/0.75,brn=sstep(0.25,0.85,fbm(x/90+2,z/90-6,2)/0.75);
    let base=[0.86+0.1*mz-0.05*wet,0.93-0.02*mz+0.03*wet,0.6-0.05*mz];base=base.map((v,q)=>v*(1-0.35*brn)+[0.92,0.8,0.58][q]*0.35*brn);base=base.map((v,q)=>v*(1-coast)+[1.05,0.9,0.66][q]*coast);base=base.map((v,q)=>v*(1-mont)+[0.8,0.82,0.7][q]*mont);
    if(h<230&&sl<0.1&&fld>0.42)c=[[1.08,0.9,0.58],[0.86,0.86,0.58],[1.0,0.82,0.6],[0.82,0.82,0.54]][(fld*40|0)%4].map((v,q)=>v*0.75+base[q]*0.25);else c=base;
    const gk=CLUMP(x,z,h);c=c.map(v=>v*(1-0.22*gk));
    // sotto e attorno ai boschi il prato scurisce a poco a poco verso il colore delle chiome: niente stacco netto fra erba chiara e alberi scuri
    const ff=forestF(x,z,h,sl),fh=forestHalo(x,z,h,sl);c=c.map((v,q)=>v*(1-fh*0.55)+[0.6,0.7,0.46][q]*fh*0.55);c=c.map((v,q)=>v*(1-ff)+[0.4,0.47,0.34][q]*ff);
    const rock=sstep(0.55,0.95,sl)+sstep(900,1100,h)*0.6;c=c.map((v,q)=>v*(1-Math.min(1,rock))+[0.62,0.6,0.57][q]*Math.min(1,rock));
    let snow=sstep(1250,1400,h+60*n);if(NW.J.alp)for(const a of NW.J.alp){const d=Math.hypot(x-a[0],z-a[1]);if(d<400)snow=Math.max(snow,(1-sstep(110,400,d+90*fbm(x/60,z/60,2)))*Math.min(1,0.35+0.9*fbm(x/22,z/22,3)));}TCR=Math.min(1,rock)*(1-snow);c=c.map((v,q)=>v*(1-snow)+2.3*snow);
    const ci=NW.cityAt(x,z),pa=ci?null:NW.placeAt(x,z);const urb=ci?1:pa?(1-sstep(0.55,1,pa.f))*(pa.p.t===2?0.4:0.75):0;
    c=c.map((v,q)=>v*(1-urb)+[0.66,0.64,0.6][q]*urb);
    const lk=NW.lakeAt(x,z);if(lk){const lv=NW.lakes[lk-1].lv;if(h<lv)c=[0.55,0.52,0.42];else if(h<lv+1.6){const t=(h-lv)/1.6;c=c.map((v,q)=>v*t+[0.88,0.82,0.64][q]*(1-t));}else if(h<lv+6){const t=(h-lv-1.6)/4.4;c=c.map((v,q)=>v*(0.85+0.15*t)+[0.62,0.78,0.46][q]*0.15*(1-t));}}   // riva: ghiaia chiara, poi erba più verde
    if(h<3.4)c=[0.95,0.86,0.62];
    return c.map(v=>v*n*smogK(x,z)*0.78);}
  window.__smogK=(x,z)=>smogK(x,z);
  function smogK(x,z){let k=1;for(const S of LMX.smog){const d=Math.hypot(x-S.x,z-S.z);if(d<S.r)k=Math.min(k,0.72+0.28*sstep(0.3,1,d/S.r));}return k;}
  // distanza dagli edifici (celle da 25 m): il selciato c'è solo fra le case, ai margini sfuma in prato o sterrato
  const UC=25;let URB=null,UNX=0,UNZ=0;
  function urbD(x,z){if(!URB){UNX=Math.ceil((NW.GX1-NW.GX0)/UC)+1;UNZ=Math.ceil((NW.GZ1-NW.GZ0)/UC)+1;URB=new Uint8Array(UNX*UNZ).fill(60);
      NW.J.blds.forEach(b=>{const r=b[3];let a=1e9,c=-1e9,d=1e9,e=-1e9;for(let q=0;q<r.length;q+=2){a=Math.min(a,r[q]);c=Math.max(c,r[q]);d=Math.min(d,r[q+1]);e=Math.max(e,r[q+1]);}
        for(let i=Math.floor((a-NW.GX0)/UC);i<=Math.floor((c-NW.GX0)/UC);i++)for(let j=Math.floor((d-NW.GZ0)/UC);j<=Math.floor((e-NW.GZ0)/UC);j++)if(i>=0&&j>=0&&i<UNX&&j<UNZ)URB[j*UNX+i]=0;});
      for(let j=0;j<UNZ;j++)for(let i=0;i<UNX;i++){const k=j*UNX+i;let v=URB[k];if(i)v=Math.min(v,URB[k-1]+2);if(j)v=Math.min(v,URB[k-UNX]+2);if(i&&j)v=Math.min(v,URB[k-UNX-1]+3);if(j&&i<UNX-1)v=Math.min(v,URB[k-UNX+1]+3);URB[k]=v;}
      for(let j=UNZ-1;j>=0;j--)for(let i=UNX-1;i>=0;i--){const k=j*UNX+i;let v=URB[k];if(i<UNX-1)v=Math.min(v,URB[k+1]+2);if(j<UNZ-1)v=Math.min(v,URB[k+UNX]+2);if(i<UNX-1&&j<UNZ-1)v=Math.min(v,URB[k+UNX+1]+3);if(j<UNZ-1&&i)v=Math.min(v,URB[k+UNX-1]+3);URB[k]=v;}}
    const fx=(x-NW.GX0)/UC-0.5,fz=(z-NW.GZ0)/UC-0.5,i=Math.max(0,Math.min(UNX-2,Math.floor(fx))),j=Math.max(0,Math.min(UNZ-2,Math.floor(fz))),u=Math.min(1,Math.max(0,fx-i)),v=Math.min(1,Math.max(0,fz-j)),k=j*UNX+i;
    return ((URB[k]*(1-u)+URB[k+1]*u)*(1-v)+(URB[k+UNX]*(1-u)+URB[k+UNX+1]*u)*v)*UC/2;}   // metri, circa
  // ---------- griglia di terreno ----------
  function terrain(x0,z0,size,n,hf,material,skipNear,paved){const N=n+1,pvA=paved?new Float32Array((n+1)*(n+1)):null,rkA=ROCK?new Float32Array(N*N):null,pos=new Float32Array(N*N*3),col=new Float32Array(N*N*3),uv=new Float32Array(N*N*2),Hs=new Float32Array(N*N),st=size/n;
    for(let b=0;b<N;b++)for(let a=0;a<N;a++){const x=x0+a*st,z=z0+b*st,k=b*N+a,h=hf(x,z);Hs[k]=h;pos[k*3]=a*st;pos[k*3+1]=h-(paved?0.3:0.04);pos[k*3+2]=b*st;uv[k*2]=x/9;uv[k*2+1]=z/9;}
    // la griglia del terreno è larga (10-20 m): fra un vertice sul ciglio della strada e uno a monte il prato può salire sopra l'asfalto.
    // Si abbassano i vertici delle celle attraversate dalla strada sotto la quota della carreggiata (mai alzati: i rilevati restano)
    const HOLE=new Set();if(skipNear==='carve'){const ti=Math.round(x0/TS),tj=Math.round(z0/TS),LO=new Map(),CAND=[];
      // in galleria il terreno deve restare sopra la volta; fuori (e davanti agli imbocchi) sotto la carreggiata
      const portals=R=>{if(R._pt)return R._pt;let f=-1,l=-1;for(let i=0;i<R.N-1;i++){if(NW.Hg((R.X[i]+R.X[i+1])/2,(R.Z[i]+R.Z[i+1])/2)-(R.Hh[i]+R.Hh[i+1])/2>3){if(f<0)f=i;l=i+1;}}return R._pt=[f,l];};
      const inTunP=(R,x,z)=>{const[f,l]=portals(R);if(f<0)return false;const dfx=R.X[f+1]-R.X[f],dfz=R.Z[f+1]-R.Z[f],dlx=R.X[l-1]-R.X[l],dlz=R.Z[l-1]-R.Z[l];
        return (x-R.X[f])*dfx+(z-R.Z[f])*dfz>0&&(x-R.X[l])*dlx+(z-R.Z[l])*dlz>0;};
      // quota sotto cui abbassare il vertice: quella della strada nel punto più vicino al vertice (non la più bassa del tratto: farebbe gradini nelle discese)
      const mark=(R,a,b,i,ax,az,bx,bz,L)=>{if(a<0||b<0||a>n||b>n)return;const k=b*N+a,vx=x0+a*st,vz=z0+b*st;let t=((vx-ax)*(bx-ax)+(vz-az)*(bz-az))/(L*L);t=t<0?0:t>1?1:t;const h=R.Hh[i]+(R.Hh[i+1]-R.Hh[i])*t-0.14;if(!(LO.get(k)<=h))LO.set(k,h);};
      for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){const l=segT.get(tk(ti+di,tj+dj));if(!l)continue;
        for(let q=0;q<l.length;q+=2){const R=NW.roads[l[q]],i=l[q+1];if(R.b||R.c>=9)continue;const ax=R.X[i],az=R.Z[i],bx=R.X[i+1],bz=R.Z[i+1],L=Math.hypot(bx-ax,bz-az);if(L<0.01)continue;
          const hw=R.w/2+(R.t?1.6:0.8);if(Math.max(ax,bx)<x0-hw-st||Math.min(ax,bx)>x0+size+hw+st||Math.max(az,bz)<z0-hw-st||Math.min(az,bz)>z0+size+hw+st)continue;
          const nx=-(bz-az)/L,nz=(bx-ax)/L,M=Math.ceil(L/(st*0.35));
          for(let u=0;u<=M;u++){const f=u/M,x=ax+(bx-ax)*f,z=az+(bz-az)*f,h=R.Hh[i]+(R.Hh[i+1]-R.Hh[i])*f-0.14;
            const tin=R.t&&inTunP(R,x,z);for(const o of [-hw,-hw/2,0,hw/2,hw]){const a=Math.floor((x+nx*o-x0)/st),b=Math.floor((z+nz*o-z0)/st);if(tin){if(a>=0&&b>=0&&a<n&&b<n)CAND.push(a,b,h);continue;}mark(R,a,b,i,ax,az,bx,bz,L);mark(R,a+1,b,i,ax,az,bx,bz,L);mark(R,a,b+1,i,ax,az,bx,bz,L);mark(R,a+1,b+1,i,ax,az,bx,bz,L);}}}}
      LO.forEach((v,k)=>{if(Hs[k]>v){Hs[k]=v;pos[k*3+1]=v-0.04;}});
      // sopra la galleria, dove il terreno passerebbe dentro la volta (vicino agli imbocchi), si apre un buco: si vede la galleria in trincea
      for(let c=0;c<CAND.length;c+=3){const a=CAND[c],b=CAND[c+1],h=CAND[c+2],m=Math.min(Hs[b*N+a],Hs[b*N+a+1],Hs[(b+1)*N+a],Hs[(b+1)*N+a+1]);if(m<h+6.6)HOLE.add(b*n+a);}}
    for(let b=0;b<N;b++)for(let a=0;a<N;a++){const k=b*N+a,hx=(Hs[b*N+Math.min(n,a+1)]-Hs[b*N+Math.max(0,a-1)])/(st*((a>0&&a<n)?2:1)),hz=(Hs[Math.min(n,b+1)*N+a]-Hs[Math.max(0,b-1)*N+a])/(st*((b>0&&b<n)?2:1));
      {const xx=x0+a*st,zz=z0+b*st;if(paved){const sk=smogK(xx,zz),pc=Hs[k]<3.2?[1.15,1.02,0.78]:[1.05*sk,1.03*sk*0.97,1*sk*0.92],ud=urbD(xx,zz),ind=sk<0.985||(NW.cityAt(xx,zz)||{}).st==='industria',f=ind?1-sstep(14,40,ud):1-sstep(12,34,ud);   /* (v213) selciato solo vicino alle case: gli spazi larghi tornano prato, niente distese di pietra vuote */if(ind&&Hs[k]>=3.2){const dk=0.62+0.1*fbm(xx/30,zz/30,2);pc[0]=dk*sk;pc[1]=dk*sk;pc[2]=dk*sk*0.97;}pvA[k]=f+(ind?2:0);if(f>0.995)col.set(pc,k*3);else{const tc=sk<0.97?[0.62*sk,0.58*sk,0.5*sk]:tcol(xx,zz,Hs[k],Math.hypot(hx,hz));col.set(tc.map((v,q)=>v*(1-f)+pc[q]*f),k*3);}}else{col.set(tcol(xx,zz,Hs[k],Math.hypot(hx,hz)),k*3);if(rkA)rkA[k]=TCR;}}}
    if(NW.holes&&NW.holes.length)for(const Q of NW.holes){if(Q.x1<x0||Q.x0>x0+size||Q.z1<z0||Q.z0>z0+size)continue;for(let b=0;b<n;b++)for(let a=0;a<n;a++){if(Q.in(x0+(a+0.5)*st,z0+(b+0.5)*st))HOLE.add(b*n+a);}}
    const idx=[];for(let b=0;b<n;b++)for(let a=0;a<n;a++){if(HOLE.has(b*n+a))continue;const p=b*N+a,q=p+1,r=p+N,s=r+1;idx.push(p,r,q,q,r,s);}
    const g0=new THREE.BufferGeometry();g0.setAttribute('position',new THREE.BufferAttribute(pos,3));g0.setIndex(idx);g0.computeVertexNormals();
    // (v252) GONNA lungo i quattro bordi: una fascia che scende di 30 m sotto il bordo. Due zone vicine con griglie diverse (città 10 m, campagna 12,5 m),
    // abbassate in modo diverso o scavate dalle strade, lasciavano fessure sui pendii ripidi: si vedeva il cielo sotto le case, che sembravano volare
    const E=[];for(let a=0;a<=n;a++)E.push(a);const edges=[E.map(a=>a),E.map(a=>n*N+a),E.map(b=>b*N),E.map(b=>b*N+n)],NE=edges.length*N,TV=N*N+NE;
    const P2=new Float32Array(TV*3),C2=new Float32Array(TV*3),U2=new Float32Array(TV*2),N2=new Float32Array(TV*3),R2=rkA?new Float32Array(TV):null,V2=pvA?new Float32Array(TV):null,nrm0=g0.attributes.normal.array;
    P2.set(pos);C2.set(col);U2.set(uv);N2.set(nrm0);if(R2)R2.set(rkA);if(V2)V2.set(pvA);let o=N*N;const idx2=idx.slice();
    for(const ed of edges){for(let q=0;q<ed.length;q++){const k=ed[q],w=o+q;P2[w*3]=pos[k*3];P2[w*3+1]=pos[k*3+1]-30;P2[w*3+2]=pos[k*3+2];C2.set(col.subarray(k*3,k*3+3),w*3);U2[w*2]=uv[k*2];U2[w*2+1]=uv[k*2+1];N2.set(nrm0.subarray(k*3,k*3+3),w*3);if(R2)R2[w]=rkA[k];if(V2)V2[w]=pvA[k];
        if(q>0){const a0=ed[q-1],a1=k,b0=w-1,b1=w;idx2.push(a0,b0,a1,a1,b0,b1,a0,a1,b0,a1,b1,b0);}}o+=ed.length;}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P2,3));g.setAttribute('normal',new THREE.BufferAttribute(N2,3));g.setAttribute('color',new THREE.BufferAttribute(C2,3));g.setAttribute('uv',new THREE.BufferAttribute(U2,2));if(R2)g.setAttribute('rk',new THREE.BufferAttribute(R2,1));if(V2)g.setAttribute('pv',new THREE.BufferAttribute(V2,1));g.setIndex(idx2);
    const m=new THREE.Mesh(g,material);m.position.set(x0,0,z0);m.receiveShadow=true;scene.add(m);return m;}
  // ---------- nastri stradali ----------
  // le strade di una mattonella si costruiscono a pezzi (v186): ogni yield è una pausa possibile; in movimento i pezzi si fanno
  // un po' per fotogramma (RQ, a tempo), all'avvio e dopo un salto tutto subito
  function buildRoads(T){const g=buildRoadsG(T);while(!g.next().done);}
  function* buildRoadsG(T){const x0=T.i*TS,z0=T.j*TS,l=segT.get(T.key);if(!l)return;const groups=new Map(),tun=[],brg=[],rails=[],lays=[];
    // raggruppa i segmenti consecutivi della stessa strada
    const runs=new Map();for(let q=0;q<l.length;q+=2){const ri=l[q],i=l[q+1];let r=runs.get(ri);if(!r)runs.set(ri,r=[]);r.push(i);}
    // dove una rampa o la corsia di un'area di servizio si sovrappone alla carreggiata principale (immissioni e uscite) il suo asfalto è senza strisce: restano solo quelle della strada principale, niente linee che si incrociano
    const ovl=(R,i)=>{if(R.c===0||R.c>=8||R.b||R.t)return false;const mx=(R.X[i]+R.X[i+1])/2,mz=(R.Z[i]+R.Z[i+1])/2,h=(R.Hh[i]+R.Hh[i+1])/2;for(const q of NW.near(mx,mz,R.w/2))if(q.R!==R&&RANK[q.R.c]>RANK[R.c]&&q.R.c<=1&&q.d<q.R.w/2+R.w/2+(R.c===1?0.6:-0.4)&&Math.abs(q.h-h)<2)return true;return false;};   // rampe: senza linee dove si affiancano all'autostrada (le disegnano i segni dello svincolo)
    runs.forEach((list,ri)=>{const R=NW.roads[ri];list.sort((a,b)=>a-b);let s=list[0],p=list[0];const emit=(a,b)=>{const key=ovl(R,a)?'pl':texKey(R),rank=RANK[R.c],k=key+'|'+rank;let G=groups.get(k);if(!G)groups.set(k,G={key,rank,P:[],U:[],I:[],M:MARKK.has(key)?[]:null});ribbon(R,a,b+2,G,x0,z0);
        if(R.t)tun.push([R,a,b+2]);if(R.b)brg.push([R,a,b+2]);if(R.c===0&&!R.b&&!R.t&&!NW.cityAt(R.X[a],R.Z[a]))rails.push([R,a,b+2]);if(R.n==='Piazzola di sosta')lays.push([R,a,b+2]);};
      if(R.t){list=list.filter(i=>NW.Hg((R.X[i]+R.X[i+1])/2,(R.Z[i]+R.Z[i+1])/2)-(R.Hh[i]+R.Hh[i+1])/2>3);if(!list.length)return;s=p=list[0];}
      for(let k=1;k<list.length;k++){if(list[k]!==p+1||ovl(R,list[k])!==ovl(R,s)){emit(s,p);s=list[k];}p=list[k];}emit(s,p);});
    yield;
    // banchina e scarpata ai lati delle strade di campagna: una fascia di terreno fitta che segue il raccordo fra strada e pendio
    // (la griglia del terreno è larga 10-20 m e non sa disegnarlo: l'auto che usciva di strada sprofondava sotto l'asfalto)
    {const P=[],C=[],U=[],K=[],I=[],OF=[0,0.6,1.4,2.6,4.2,6.5,9.5,13.5,18];let __t0=performance.now();
      for(const [ri,list] of runs){const R=NW.roads[ri];if(R.b||R.t||R.c>=8)continue;for(const i of list){if(i>=R.N-1)continue;if(NW.cityAt(R.X[i],R.Z[i])&&NW.cityAt(R.X[i+1],R.Z[i+1]))continue;
        const L=Math.hypot(R.X[i+1]-R.X[i],R.Z[i+1]-R.Z[i]);if(L<0.05)continue;const M=Math.max(1,Math.ceil(L/4));
        for(const sd of [-1,1]){let prev=-1;for(let u=0;u<=M;u++){const f=u/M,j=f<1?i:i+1,ff=f<1?f:0;
          // normale a mitra ai vertici, come il nastro
          const nr=(k)=>{let nx=0,nz=0;for(const kk of [k-1,k]){if(kk<0||kk>=R.N-1)continue;const dx=R.X[kk+1]-R.X[kk],dz=R.Z[kk+1]-R.Z[kk],l=Math.hypot(dx,dz)||1;nx+=-dz/l;nz+=dx/l;}const l=Math.hypot(nx,nz)||1;return[nx/l,nz/l];};
          const n0=nr(i),n1=nr(i+1),nx0=n0[0]*(1-f)+n1[0]*f,nz0=n0[1]*(1-f)+n1[1]*f,nl=Math.hypot(nx0,nz0)||1,nx=nx0/nl*sd,nz=nz0/nl*sd;
          const cx=R.X[i]+(R.X[i+1]-R.X[i])*f,cz=R.Z[i]+(R.Z[i+1]-R.Z[i])*f,hr=R.Hh[i]+(R.Hh[i+1]-R.Hh[i])*f,base=P.length/3;
          OF.forEach((o,k)=>{const d=R.w/2+o,x=cx+nx*d,z=cz+nz*d;let h=k===0?hr+0.02:k===1?hr-0.06:NW.Hground(x,z);if(k===OF.length-1)h-=0.4;
            P.push(x-x0,h,z-z0);U.push(x/9,z/9);
            if(k<=1){const v=0.42+0.05*hsh(x|0,z|0);C.push(v*1.05,v,v*0.9);K.push(0);}else{const tc=tcol(x,z,h,Math.abs(h-hr)/Math.max(1,o));C.push(tc[0],tc[1],tc[2]);K.push(TCR);}});
          if(prev>=0){for(let k=0;k<OF.length-1;k++){const a=prev+k,b=base+k;if(sd>0)I.push(a,b,a+1,a+1,b,b+1);else I.push(a,a+1,b,a+1,b+1,b);}}prev=base;}}if(performance.now()-__t0>4){yield;__t0=performance.now();}}}
      if(I.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));if(ROCK)g.setAttribute('rk',new THREE.Float32BufferAttribute(K,1));g.setIndex(I);g.computeVertexNormals();
        const m=new THREE.Mesh(g,terrM);m.position.set(x0,0,z0);m.receiveShadow=true;scene.add(m);T.objs.push(m);}}
    groups.forEach(G=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(G.P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(G.U,2));if(G.M)g.setAttribute('aMk',new THREE.Float32BufferAttribute(G.M,3));g.setIndex(G.I);g.computeVertexNormals();
      const m=new THREE.Mesh(g,roadMat(G.key,G.rank));m.position.set(x0,0,z0);m.receiveShadow=true;scene.add(m);T.objs.push(m);});
    yield;
    // gallerie: pareti e volta con lampade
    // gallerie: pareti rivestite (piastrelle chiare in basso, giunti ogni 4 m), lampade a intervalli, catarifrangenti e nicchie SOS: il ritmo dà la sensazione di velocità
    if(tun.length){const P=[],U=[],I=[],LM=[],DL=[],SO=[];tun.forEach(([R,a,b])=>{const st=(hsh(Math.floor(R.cum[0]),R.N)*3)|0;
      for(let i=a;i<b&&i<R.N;i++){const n=nrm(R,i),hw=R.w/2+0.6;const base=P.length/3,h=R.Hh[i],u=R.cum[i]/4;
        P.push(R.X[i]-n[0]*hw-x0,h-0.2,R.Z[i]-n[1]*hw-z0,R.X[i]-n[0]*hw-x0,h+4.2,R.Z[i]-n[1]*hw-z0,R.X[i]-n[0]*hw*0.55-x0,h+6.2,R.Z[i]-n[1]*hw*0.55-z0,R.X[i]+n[0]*hw*0.55-x0,h+6.2,R.Z[i]+n[1]*hw*0.55-z0,R.X[i]+n[0]*hw-x0,h+4.2,R.Z[i]+n[1]*hw-z0,R.X[i]+n[0]*hw-x0,h-0.2,R.Z[i]+n[1]*hw-z0);
        U.push(u,st/3,u,st/3+0.24,u,st/3+0.3,u,st/3+0.3,u,st/3+0.24,u,st/3);
        if(i>a){const pb=base-6;for(let s2=0;s2<5;s2++)I.push(pb+s2,base+s2,pb+s2+1,pb+s2+1,base+s2,base+s2+1);}
        if(i+1<R.N){const L=R.cum[i+1]-R.cum[i],tx=(R.X[i+1]-R.X[i])/(L||1),tz=(R.Z[i+1]-R.Z[i])/(L||1);
          for(let s2=Math.ceil(R.cum[i]/9)*9;s2<R.cum[i+1];s2+=9){const f=(s2-R.cum[i]),x=R.X[i]+tx*f,z=R.Z[i]+tz*f,hh=h+(R.Hh[i+1]-h)*(f/(L||1));for(const sd of [-1,1])LM.push(x+n[0]*sd*hw*0.62,hh+5.85,z+n[1]*sd*hw*0.62,Math.atan2(-tz,tx));}
          for(let s2=Math.ceil(R.cum[i]/25)*25;s2<R.cum[i+1];s2+=25){const f=(s2-R.cum[i]),x=R.X[i]+tx*f,z=R.Z[i]+tz*f,hh=h+(R.Hh[i+1]-h)*(f/(L||1));for(const sd of [-1,1])DL.push(x+n[0]*sd*(hw-0.03),hh+1.0,z+n[1]*sd*(hw-0.03),Math.atan2(n[0]*sd,n[1]*sd)+Math.PI);}
          for(let s2=Math.ceil(R.cum[i]/150)*150;s2<R.cum[i+1];s2+=150){const f=(s2-R.cum[i]),x=R.X[i]+tx*f,z=R.Z[i]+tz*f,hh=h+(R.Hh[i+1]-h)*(f/(L||1));SO.push(x+n[0]*(hw-0.03),hh+2.2,z+n[1]*(hw-0.03),Math.atan2(n[0],n[1])+Math.PI);}}}});
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();const m=new THREE.Mesh(g,TUNW.m);m.position.set(x0,0,z0);scene.add(m);T.objs.push(m);
      const inst=(A,geo,mt)=>{const n=A.length/4;if(!n)return;const im=new THREE.InstancedMesh(geo,mt,n),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),V=new THREE.Vector3(),S1=new THREE.Vector3(1,1,1);
        for(let k=0;k<n;k++){Q.setFromAxisAngle(Y,A[k*4+3]);V.set(A[k*4]-x0,A[k*4+1],A[k*4+2]-z0);M.compose(V,Q,S1);im.setMatrixAt(k,M);}im.position.set(x0,0,z0);im.updateMatrix();im.matrixAutoUpdate=false;scene.add(im);T.objs.push(im);};
      inst(LM,TUNW.lg,lampM);inst(DL,TUNW.dg,TUNW.dm);inst(SO,TUNW.sg,TUNW.sm);}
    // imbocchi delle gallerie: portale in cemento con fascia
    tun.forEach(([R,a,b])=>{if(!R._pt){let f=-1,l=-1;for(let i=0;i<R.N-1;i++){if(NW.Hg((R.X[i]+R.X[i+1])/2,(R.Z[i]+R.Z[i+1])/2)-(R.Hh[i]+R.Hh[i+1])/2>3){if(f<0)f=i;l=i+1;}}R._pt=[f,l];}
      R._pt.forEach((pi,e)=>{if(pi<0||pi<a||pi>=b)return;const n=nrm(R,pi),hw=R.w/2+0.6,h=R.Hh[pi],tx=n[1],tz=-n[0],ang=Math.atan2(-n[1],n[0]);
        const add=(w,hh,d,lo,y)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,hh,d),portM);m.position.set(R.X[pi]+n[0]*lo,h+y,R.Z[pi]+n[1]*lo);m.rotation.y=ang;m.castShadow=true;scene.add(m);T.objs.push(m);};
        add(3.2,9,1.4,-(hw+1.6),4.3);add(3.2,9,1.4,hw+1.6,4.3);add(2*hw+6.4,3.1,1.4,0,7.25);add(2*hw+6.8,0.5,1.6,0,8.9);
        {const f=R._pt[0],l=R._pt[1],len=Math.max(10,Math.round((R.cum[l]-R.cum[f])/10)*10),nm=TUNNAMES[(hsh(f,R.N)*TUNNAMES.length)|0];APPSIGN(T,R,e===0?R.cum[pi]-110:R.cum[pi]+110,e===0?1:-1,R.c<=1?'hw':'st',nm,len);}});});
    // viadotti lunghi: cartello prima di ciascun capo
    brg.forEach(([R])=>{if(R._bs===T.key)return;R._bs=T.key;const len=R.cum[R.N-1];if(len<220)return;const nm=TUNNAMES[(hsh(R.N,7)*TUNNAMES.length)|0];
      for(const[s0,dir]of [[-90,1],[len+90,-1]]){const q=posAt(R,s0);if(q[0]<x0||q[0]>=x0+TS||q[1]<z0||q[1]>=z0+TS)continue;APPSIGN(T,R,s0,dir,'br',nm,Math.round(len/10)*10);}});
    yield;
    // ---- guard rail: lama a W (profilo in tre spigoli), montanti ogni 4 m; si interrompe dove la posizione cade sulla carreggiata di un'altra strada (imbocchi delle rampe, incroci sui ponti) ----
    const RAILS={L:{railM:{P:[],I:[]},cortM:{P:[],I:[]}},PO:{railM:[],cortM:[]},
      free(R,x,z,h){for(const q of NW.near(x,z,0.9))if(q.R!==R&&q.d<q.R.w/2+0.9&&Math.abs(q.h-h)<2.6)return false;return true;},
      add(R,a,b,sd,off,style,dy,ground){const M=style==='cort'?'cortM':'railM',G=this.L[M],beams=style==='double'?[[0.47,0.78],[0.98,1.24]]:[[0.47,0.78]];const pts=[];
        for(let i=a;i<b&&i<R.N;i++){const n=nrm(R,i),x=R.X[i]+n[0]*sd*off,z=R.Z[i]+n[1]*sd*off,h=R.Hh[i]+(dy||0);pts.push({x,z,h,nx:n[0]*sd,nz:n[1]*sd,ok:this.free(R,x,z,h)&&!(ground&&NW.cityAt(x,z))&&!(ground&&!ACCR(R)&&R.n!=='Piazzola di sosta'&&nearAcc(x,z,32))});}
        // si accorcia di un passo attorno a ogni interruzione, così la lama non sporge sulla bocca della rampa
        const ok=pts.map((p,k)=>p.ok&&(k===0||pts[k-1].ok)&&(k===pts.length-1||pts[k+1].ok));
        for(const[b0,b1]of beams){let prev=-1;for(let k=0;k<pts.length;k++){if(!ok[k]){prev=-1;continue;}const p=pts[k],base=G.P.length/3;
          G.P.push(p.x-x0,p.h+b0,p.z-z0, p.x+p.nx*0.08-x0,p.h+(b0+b1)/2,p.z+p.nz*0.08-z0, p.x-x0,p.h+b1,p.z-z0);
          if(prev>=0)for(let e=0;e<2;e++)G.I.push(prev+e,base+e,prev+e+1,prev+e+1,base+e,base+e+1);prev=base;}}
        for(let k=0;k<pts.length-1;k++){if(!ok[k]||!ok[k+1])continue;const p=pts[k],q=pts[k+1],L=Math.hypot(q.x-p.x,q.z-p.z);const ry=Math.atan2(-(q.z-p.z),q.x-p.x);
          // (v252) i montanti arrivano fino al terreno: sulla scarpata di un rilevato prima restavano sospesi (si allungano fino a 2,5 m; sui ponti no)
          for(let u=((4-((k*7)%4))%4);u<L;u+=4){const f=u/L,px=p.x+(q.x-p.x)*f-p.nx*0.12,pz=p.z+(q.z-p.z)*f-p.nz*0.12,ph=p.h+(q.h-p.h)*f,sc=style==='double'?1.45:1;let y=ph,sy=sc;
            if(ground){const gh=NW.Hg(px,pz);if(gh<ph-0.04){const g2=Math.max(gh-0.15,ph-2.5);sy=(ph+0.85*sc-g2)/0.85;y=g2;}}this.PO[M].push(px-x0,y,pz-z0,ry,sy);}}},
      build(){for(const M of ['railM','cortM']){const G=this.L[M],mat=M==='cortM'?cortM:railM;
          if(G.I.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(G.P,3));g.setIndex(G.I);g.computeVertexNormals();const m=new THREE.Mesh(g,mat);m.position.set(x0,0,z0);m.castShadow=true;scene.add(m);T.objs.push(m);}
          const A=this.PO[M],n=A.length/5;if(n){const im=new THREE.InstancedMesh(DELG.p,mat,n),Mx=new THREE.Matrix4(),Q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),V=new THREE.Vector3(),S=new THREE.Vector3();
            for(let k=0;k<n;k++){Q.setFromAxisAngle(Y,A[k*5+3]);V.set(A[k*5],A[k*5+1],A[k*5+2]);S.set(1,A[k*5+4],1);Mx.compose(V,Q,S);im.setMatrixAt(k,Mx);}im.position.set(x0,0,z0);im.frustumCulled=false;im.matrixAutoUpdate=false;im.updateMatrix();scene.add(im);T.objs.push(im);}}}};
    yield;
    // ponti e viadotti: impalcato a cassone, banchine larghe, parapetti in cemento, pile (più grosse quando sono alte), archi sui viadotti più alti
    if(brg.length){const P=[],I=[],PP=[],SP=[],SI=[],AP=[],AI=[],BX=NW.BRX;
      const strip=(A,Ix,pts)=>{const b=A.length/3;pts.forEach(p=>A.push(p[0]-x0,p[1],p[2]-z0));return b;};
      brg.forEach(([R,a,b])=>{
        // banchine ai lati della carreggiata e cassone sotto l'impalcato
        for(const sd of [-1,1]){for(let i=a;i<b;i++){const n=nrm(R,i),h=R.Hh[i]+0.05,o0=sd*R.w/2,o1=sd*(R.w/2+BX),o2=sd*(R.w/2+BX+0.45),base=SP.length/3;
            SP.push(R.X[i]+n[0]*o0-x0,h,R.Z[i]+n[1]*o0-z0, R.X[i]+n[0]*o1-x0,h,R.Z[i]+n[1]*o1-z0, R.X[i]+n[0]*o2-x0,h-1.7,R.Z[i]+n[1]*o2-z0);
            if(i>a){const p=base-3;SI.push(p,p+1,p+3,p+1,p+4,p+3);SI.push(p+1,p+2,p+4,p+2,p+5,p+4);}}}
        for(let i=a;i<b;i++){const n=nrm(R,i),h=R.Hh[i]-1.65,o=R.w/2+BX+0.45,base=SP.length/3;SP.push(R.X[i]-n[0]*o-x0,h,R.Z[i]-n[1]*o-z0,R.X[i]+n[0]*o-x0,h,R.Z[i]+n[1]*o-z0);if(i>a){const p=base-2;SI.push(p,p+2,p+1,p+1,p+2,p+3);}}
        // guard rail sui ponti (niente più parapetti in cemento): doppia lama sulle autostrade, corten sulle strade di montagna; si interrompe dove arriva un'altra strada
        [-1,1].forEach(sd=>RAILS.add(R,a,b,sd,R.w/2+BX-0.1,R.c<=1?'double':(NW.Hg(R.X[a],R.Z[a])>260&&hsh(R.N,a)<0.7?'cort':'single'),0.05));
        // pile: interasse e spessore crescono con l'altezza
        let maxC=0;for(let i=a;i<b-1;i++){const L=R.cum[i+1]-R.cum[i];const gh0=NW.Hg(R.X[i],R.Z[i]);maxC=Math.max(maxC,R.Hh[i]-gh0);const ns=Math.max(1,Math.floor(L/(maxC>14?40:28)));for(let s2=0;s2<ns;s2++){const t=(s2+0.5)/ns,x=R.X[i]+(R.X[i+1]-R.X[i])*t,z=R.Z[i]+(R.Z[i+1]-R.Z[i])*t,h=R.Hh[i]+(R.Hh[i+1]-R.Hh[i])*t,gh=NW.Hg(x,z);
          if(h-gh<3.2)continue;let blocked=false;for(const q of NW.near(x,z,4))if(q.R!==R&&q.h<h-2)blocked=true;const n=nrm(R,i);if(!blocked)PP.push([x-x0,gh-1,z-z0,h-gh-1.0,Math.min(3.4,1.6+(h-gh)*0.06),Math.atan2(-n[1],n[0])]);}}
        // arco: solo sui viadotti lunghi e molto alti
        const L=R.cum[b-1]-R.cum[a];if(L>110&&maxC>20&&((R.X[a]*7+R.Z[a]*3)|0)%3!==1){let i0=-1,i1=-1;for(let i=a;i<b;i++){const c=R.Hh[i]-NW.Hg(R.X[i],R.Z[i]);if(c>7){if(i0<0)i0=i;i1=i;}}
          if(i0>=0&&i1-i0>=2){const s0=R.cum[i0],s1=R.cum[i1],g0=NW.Hg(R.X[i0],R.Z[i0]),g1=NW.Hg(R.X[i1],R.Z[i1]);
            for(const sd of [-1,1]){let prev=-1;for(let i=i0;i<=i1;i++){const t=(R.cum[i]-s0)/Math.max(1,s1-s0),deck=R.Hh[i]-1.7,base0=g0+(g1-g0)*t,y=Math.min(deck,base0+(deck-base0+2)*4*t*(1-t)*1.0),n=nrm(R,i),o=sd*(R.w/2*0.55),cx=R.X[i]+n[0]*o,cz=R.Z[i]+n[1]*o,tx=n[1],tz=-n[0];
                const base=AP.length/3;for(const[dx,dy] of [[-0.6,-0.9],[0.6,-0.9],[0.6,0.9],[-0.6,0.9]])AP.push(cx+n[0]*dx-x0,y+dy,cz+n[1]*dx-z0);
                if(prev>=0)for(let k=0;k<4;k++){const k2=(k+1)%4;AI.push(prev+k,base+k,prev+k2,prev+k2,base+k,base+k2);}prev=base;
                if(deck-y>1.2&&i%2===0)PP.push([cx-x0,y,cz-z0,deck-y+0.1,0.55,Math.atan2(-n[1],n[0])]);}}}}});
      if(SI.length){const g2=new THREE.BufferGeometry();g2.setAttribute('position',new THREE.Float32BufferAttribute(SP,3));g2.setIndex(SI);g2.computeVertexNormals();const m2=new THREE.Mesh(g2,deckM);m2.position.set(x0,0,z0);m2.receiveShadow=true;m2.castShadow=true;scene.add(m2);T.objs.push(m2);}
      if(AI.length){const g3=new THREE.BufferGeometry();g3.setAttribute('position',new THREE.Float32BufferAttribute(AP,3));g3.setIndex(AI);g3.computeVertexNormals();const m3=new THREE.Mesh(g3,concM);m3.position.set(x0,0,z0);m3.castShadow=true;scene.add(m3);T.objs.push(m3);}
      if(PP.length){const im=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1).translate(0,0.5,0),concM,PP.length);const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0);PP.forEach(([x,y,z,hh,w,a],q)=>im.setMatrixAt(q,M4.compose(new THREE.Vector3(x+x0,y,z+z0),Q.setFromAxisAngle(Y,a),new THREE.Vector3(w*1.9,hh,w))));im.castShadow=true;scene.add(im);T.objs.push(im);}}
    // guardrail lungo le autostrade
    rails.forEach(([R,a,b])=>[-1,1].forEach(sd=>RAILS.add(R,a,b,sd,R.w/2+0.4,'single',0,true)));
    lays.forEach(([R,a,b])=>RAILS.add(R,a,b,1,R.w/2+0.5,'single',0,true));   // guard rail dietro la piazzola
    RAILS.build();
    yield;
    // paletti delineatori ogni 25 m sulle strade extraurbane e montanti del guardrail in autostrada: riferimenti che scorrono ai lati e danno la velocità
    {const D=[],Dl=[],Pst=[],SP=25;
      for(let q=0;q<l.length;q+=2){const R=NW.roads[l[q]],i=l[q+1];if(R.priv||R.t||R.b||R.c>7||ACCR(R))continue;if(nearAcc((R.X[i]+R.X[i+1])/2,(R.Z[i]+R.Z[i+1])/2,40))continue;const a=R.cum[i],b=R.cum[i+1],L=b-a;if(L<0.5)continue;
        const tx=(R.X[i+1]-R.X[i])/L,tz=(R.Z[i+1]-R.Z[i])/L,nx=-tz,nz=tx;
        if(R.c===0)continue;   // montanti del guard rail autostradale: ora li fa RAILS
        for(let u=Math.ceil(a/SP)*SP;u<b;u+=SP){const f=(u-a)/L,x=R.X[i]+(R.X[i+1]-R.X[i])*f,z=R.Z[i]+(R.Z[i+1]-R.Z[i])*f;if(NW.cityAt(x,z)||NW.nearJ(x,z,16))continue;const h=R.Hh[i]+(R.Hh[i+1]-R.Hh[i])*f,ry=Math.atan2(-tz,tx);
          [1,-1].forEach(sd=>{const px=x+nx*sd*(R.w/2+0.75),pz=z+nz*sd*(R.w/2+0.75),gh=NW.Hg(px,pz);if(gh<h-0.9)return;(sd>0?D:Dl).push(px-x0,Math.max(h-0.9,Math.min(gh,h+0.35))-0.05,pz-z0,ry);});}}   // (v252) il paletto sta sul terreno, non all'altezza della strada
      const put=(arr,geo,mat)=>{const n=arr.length/4;if(!n)return;const im=new THREE.InstancedMesh(geo,mat,n),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),V=new THREE.Vector3(),S1=new THREE.Vector3(1,1,1);
        for(let k=0;k<n;k++){Q.setFromAxisAngle(Y,arr[k*4+3]);V.set(arr[k*4],arr[k*4+1],arr[k*4+2]);M.compose(V,Q,S1);im.setMatrixAt(k,M);}im.position.set(x0,0,z0);im.frustumCulled=false;im.matrixAutoUpdate=false;im.updateMatrix();scene.add(im);T.objs.push(im);};
      put(D,DELG.r,DELG.m);put(Dl,DELG.l,DELG.m);put(Pst,DELG.p,railM);
      // (v255) i paletti si possono abbattere: piano si piegano, forte volano via
      {const ims=T.objs.slice(-3);[[D,DELG.r],[Dl,DELG.l]].forEach(([arr,geo])=>{const im=ims.find(o=>o.isInstancedMesh&&o.geometry===geo);if(!im)return;for(let k=0;k<arr.length/4;k++)SNAP.add(T,{x:arr[k*4]+x0,y:arr[k*4+1],z:arr[k*4+2]+z0,r:0.15,v0:1.5,v1:8.5,parts:[[im,k]]});});}}
    yield;
    // bordi strada di campagna: banchina di terra sfumata verso il prato e ciuffi d'erba alta che scorrono ai lati
    if(!QG.lo){const VP=[],VC=[],VA=[],VI=[],TF=[],dens=MOBILE?0.3:1;let __t1=performance.now();
      for(let q=0;q<l.length;q+=2){if(performance.now()-__t1>4){yield;__t1=performance.now();}const R=NW.roads[l[q]],i=l[q+1];if(R.priv||R.t||R.b||R.c>7||R.c===0)continue;const a=R.cum[i],b=R.cum[i+1],L=b-a;if(L<0.5)continue;
        if(NW.cityAt(R.X[i],R.Z[i])||NW.cityAt(R.X[i+1],R.Z[i+1]))continue;
        const tx=(R.X[i+1]-R.X[i])/L,tz=(R.Z[i+1]-R.Z[i])/L,nx=-tz,nz=tx,hw=R.w/2;   // (v241) banchina di larghezza irregolare, con la polvere che sale sul bordo dell'asfalto
        [1,-1].forEach(sd=>{const base=VP.length/3;
          for(let k=0;k<2;k++){const x=k?R.X[i+1]:R.X[i],z=k?R.Z[i+1]:R.Z[i],h=k?R.Hh[i+1]:R.Hh[i];
            const VW=0.8+1.6*hsh(l[q]*7+i+k,sd>0?3:11),IW=0.15+0.35*hsh(l[q]*5+i+k,sd>0?29:41),ix=x+nx*sd*(hw-IW),iz=z+nz*sd*(hw-IW),ox=x+nx*sd*(hw+VW),oz=z+nz*sd*(hw+VW),ho=Math.max(h-0.6,Math.min(h+0.6,gH(ox,oz)))+0.04;
            const ex=x+nx*sd*(hw+0.05),ez=z+nz*sd*(hw+0.05);VP.push(ix-x0,h+0.03,iz-z0,ex-x0,h+0.035,ez-z0,ox-x0,ho,oz-z0);VC.push(0.21,0.18,0.12,0.18,0.15,0.09,0.2,0.2,0.09);VA.push(0.0,0.95,0);}
          {const a0=base,a1=base+1,a2=base+2,b0=base+3,b1=base+4,b2=base+5;VI.push(...(sd>0?[a0,a1,b0,a1,b1,b0,a1,a2,b1,a2,b2,b1]:[a0,b0,a1,a1,b0,b1,a1,b1,a2,a2,b1,b2]));}
          if(NW.nearJ(R.X[i],R.Z[i],10))return;
          for(let u=Math.ceil(a/0.4)*0.4;u<b;u+=0.4){const rr=hsh(Math.floor(u*7.3)+l[q]*131,sd>0?17:977);if(rr>dens)continue;const f=(u-a)/L,off=hw+0.7+Math.pow(hsh(Math.floor(u*3.1)+l[q],sd+5),1.6)*3.2,
              x=R.X[i]+(R.X[i+1]-R.X[i])*f+nx*sd*off,z=R.Z[i]+(R.Z[i+1]-R.Z[i])*f+nz*sd*off,h=gH(x,z);if(waterLv(x,z)!=null)continue;{const yh0=NW.yh;NW.yh=NaN;const rq=NW.roadAt(x,z,0.6);NW.yh=yh0;if(rq)continue;}TF.push(x-x0,h,z-z0,rr*40,0.45+hsh(Math.floor(u*5.7)+3,l[q])*0.55);}});}
      // guard rail a doppia onda sulle strade attorno alle città (fuori dall'abitato, entro ~700 m), con le sterpaglie dietro
      {const GP=[],GN=[],GI=[],POST=[];const PM=new THREE.Mesh(new THREE.BoxGeometry(0.1,1,0.14));const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0);
        // profilo della lama (distanza dal palo, quota): la classica "W"
        const PR=[[0,0.44],[0.06,0.52],[0.0,0.6],[0.06,0.68],[0,0.76]];
        for(let q=0;q<l.length;q+=2){const R=NW.roads[l[q]],i=l[q+1];if(R.priv||R.t||R.b||R.c>7||ACCR(R))continue;if(nearAcc((R.X[i]+R.X[i+1])/2,(R.Z[i]+R.Z[i+1])/2,40))continue;const a=R.cum[i],b=R.cum[i+1],L=b-a;if(L<0.5)continue;
          const xm=(R.X[i]+R.X[i+1])/2,zm=(R.Z[i]+R.Z[i+1])/2;if(NW.cityAt(xm,zm)||NW.nearJ(R.X[i],R.Z[i],16)||NW.nearJ(R.X[i+1],R.Z[i+1],16))continue;if((NW.J.alp||[]).some(a=>Math.hypot(a[0]-xm,a[1]-zm)<160))continue;if(FUELP().some(f=>Math.hypot(f[0]-xm,f[1]-zm)<70))continue;   /* niente guard rail davanti ai distributori: le pompe devono essere raggiungibili */const nearC=urbD(xm,zm)<700;if(!nearC&&(R.c<5||R.c>6))continue;
          const tx=(R.X[i+1]-R.X[i])/L,tz=(R.Z[i+1]-R.Z[i])/L,nx=-tz,nz=tx;
          [1,-1].forEach(sd=>{if(!nearC){const hm=(R.Hh[i]+R.Hh[i+1])/2,gx=xm+nx*sd*(R.w/2+5),gz=zm+nz*sd*(R.w/2+5);if(hm-gH(gx,gz)<2.2)return;}   // in montagna e in collina: solo sul lato a valle
            const off=R.w/2+1.1,pts=[0,1].map(k=>{const x=(k?R.X[i+1]:R.X[i])+nx*sd*off,z=(k?R.Z[i+1]:R.Z[i])+nz*sd*off;return[x,z,(k?R.Hh[i+1]:R.Hh[i])];});
            if(waterLv(pts[0][0],pts[0][1])!=null)return;
            {const yh0=NW.yh;NW.yh=NaN;let hit=false;for(let f=0;f<=1.001&&!hit;f+=Math.min(1,3/L)){const x=pts[0][0]+(pts[1][0]-pts[0][0])*f,z=pts[0][1]+(pts[1][1]-pts[0][1])*f;if(NW.roadAt(x,z,0.8)||(window.HOMEZ&&HOMEZ(x,z)))hit=true;}NW.yh=yh0;if(hit)return;}
            // lama: strisce lungo il profilo, con la faccia verso la strada
            for(let k=0;k<PR.length-1;k++){const s0=GP.length/3;for(const[x,z,h]of pts)for(const kk of[k,k+1]){const o=-PR[kk][0]*sd;GP.push(x+nx*o-x0,h+PR[kk][1],z+nz*o-z0);}
              GI.push(s0,s0+1,s0+2,s0+1,s0+3,s0+2);}
            for(let u=Math.ceil(a/2)*2;u<b;u+=2){const f=(u-a)/L,x=pts[0][0]+(pts[1][0]-pts[0][0])*f+nx*sd*0.12,z=pts[0][1]+(pts[1][1]-pts[0][1])*f+nz*sd*0.12,h=pts[0][2]+(pts[1][2]-pts[0][2])*f;
              M4.compose(new THREE.Vector3(x,h+0.38,z),Q.setFromAxisAngle(Y,Math.atan2(-tz,tx)),new THREE.Vector3(1,0.86,1));POST.push(gBake(PM,M4));}
            addSeg(T.rb||(T.rb={segs:[]}),pts[0][0],pts[0][1],pts[1][0],pts[1][1]);});}
        if(GP.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(GP,3));g.setIndex(GI);g.computeVertexNormals();
          const m=new THREE.Mesh(g,GRM.rail);m.position.set(x0,0,z0);m.castShadow=m.receiveShadow=true;scene.add(m);T.objs.push(m);}
        if(POST.length){const m=new THREE.Mesh(gMerge(POST),GRM.post);m.castShadow=m.receiveShadow=true;scene.add(m);T.objs.push(m);}}
      // muretti a secco lungo alcuni tratti di strada di campagna (a tratti, non agli incroci)
      {const WP=[],WU=[],WI=[];for(let q=0;q<l.length;q+=2){const R=NW.roads[l[q]],i=l[q+1];if(R.priv||R.t||R.b||R.c>7||R.c<3)continue;const a=R.cum[i],b=R.cum[i+1],L=b-a;if(L<0.5)continue;
          const mid=(a+b)/2;if(hsh(Math.floor(mid/180),l[q])>0.45)continue;if(NW.cityAt(R.X[i],R.Z[i])||urbD(R.X[i],R.Z[i])<700||NW.nearJ(R.X[i],R.Z[i],14)||NW.nearJ(R.X[i+1],R.Z[i+1],14))continue;
          const tx=(R.X[i+1]-R.X[i])/L,tz=(R.Z[i+1]-R.Z[i])/L,nx=-tz,nz=tx;
          [1,-1].forEach(sd=>{if(hsh(Math.floor(mid/240)+7,l[q]*3+sd)>0.6)return;const off=R.w/2+3.6,th=0.32,H=0.85;
            const pts=[0,1].map(k=>{const x=(k?R.X[i+1]:R.X[i])+nx*sd*off,z=(k?R.Z[i+1]:R.Z[i])+nz*sd*off;return[x,z,gH(x,z)-0.1];});
            if(waterLv(pts[0][0],pts[0][1])!=null)return;
            {const yh0=NW.yh;NW.yh=NaN;let hit=false;for(let f=0;f<=1.001&&!hit;f+=Math.min(1,3.5/L)){const x=pts[0][0]+(pts[1][0]-pts[0][0])*f,z=pts[0][1]+(pts[1][1]-pts[0][1])*f;if(NW.roadAt(x,z,1.2)||(window.HOMEZ&&HOMEZ(x,z)))hit=true;}NW.yh=yh0;if(hit)return;}   // mai muretti su un'altra strada, svincolo o cavalcavia
            const v0=a/3,v1=b/3,ox=nx*th,oz=nz*th,base=WP.length/3;
            pts.forEach(([x,z,h],k)=>{const v=k?v1:v0;WP.push(x-ox-x0,h,z-oz-z0, x-ox*0.6-x0,h+H,z-oz*0.6-z0, x+ox*0.6-x0,h+H,z+oz*0.6-z0, x+ox-x0,h,z+oz-z0);WU.push(v,0,v,0.47,v,0.53,v,1);});
            WI.push(base,base+4,base+1,base+1,base+4,base+5, base+1,base+5,base+2,base+2,base+5,base+6, base+2,base+6,base+3,base+3,base+6,base+7);});}
        if(WP.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(WP,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(WU,2));g.setIndex(WI);g.computeVertexNormals();
          const m=new THREE.Mesh(g,VERGE.wm);m.position.set(x0,0,z0);m.castShadow=m.receiveShadow=true;scene.add(m);T.objs.push(m);T.segs&&0;}}
      // curve strette fuori città: cartelli a frecce (bianche e nere) sul lato esterno, lungo tutta la curva
      {const CH=[[],[]];const kOf=R=>{if(R._k)return R._k;const k=new Float32Array(R.N);for(let j=1;j<R.N-1;j++){const ax=R.X[j]-R.X[j-1],az=R.Z[j]-R.Z[j-1],bx=R.X[j+1]-R.X[j],bz=R.Z[j+1]-R.Z[j],la=Math.hypot(ax,az),lb=Math.hypot(bx,bz);if(la<0.1||lb<0.1)continue;
          const ang=Math.atan2(ax*bz-az*bx,ax*bx+az*bz);k[j]=ang/((la+lb)/2);}const sm=new Float32Array(R.N);for(let j=0;j<R.N;j++){let a=0,n=0;for(let q=j-2;q<=j+2;q++)if(q>=0&&q<R.N){a+=k[q];n++;}sm[j]=a/n;}return R._k=sm;};
        for(let q=0;q<l.length;q+=2){const R=NW.roads[l[q]],i=l[q+1];if(R.priv||R.t||R.b||R.c>7||R.c===0)continue;const a=R.cum[i],b=R.cum[i+1],L=b-a;if(L<0.5)continue;
          const K=kOf(R),kk=(K[i]+K[i+1])/2;if(Math.abs(kk)<1/95)continue;if(NW.cityAt(R.X[i],R.Z[i]))continue;if(R.c===7&&R.n.startsWith('Distributore'))continue;if(FUELP().some(f=>Math.hypot(f[0]-R.X[i],f[1]-R.Z[i])<45))continue;   // niente cartelli di curva davanti alle pompe
          const tx=(R.X[i+1]-R.X[i])/L,tz=(R.Z[i+1]-R.Z[i])/L,nx=-tz,nz=tx,out=kk>0?-1:1;   // lato esterno della curva
          const tight=Math.abs(kk)>1/40,stp=tight?7:12,sc=tight?1.85:1.4,ix=-nx*out,iz=-nz*out;
          for(let u=Math.ceil(a/stp)*stp;u<b;u+=stp){const f=(u-a)/L,x=R.X[i]+tx*(u-a)+nx*out*(R.w/2+1.3),z=R.Z[i]+tz*(u-a)+nz*out*(R.w/2+1.3);
            {const yh0=NW.yh;NW.yh=NaN;const rq=NW.roadAt(x,z,0.4);NW.yh=yh0;if(rq&&rq.R!==R)continue;}
            // pannello doppio: una faccia guarda chi arriva in un senso, l'altra chi arriva nell'altro (frecce opposte), entrambe rivolte verso chi guida
            const g=gH(x,z),f1x=-tx+ix*0.45,f1z=-tz+iz*0.45,f2x=tx+ix*0.45,f2z=tz+iz*0.45;CH[kk>0?0:1].push(x-x0,g,z-z0,Math.atan2(f1x,f1z),sc);CH[kk>0?1:0].push(x-x0,g,z-z0,Math.atan2(f2x,f2z),sc);}}
        // curve a gomito dove due strade si congiungono (angolo forte, nessun incrocio): cartelli a frecce grandi sul lato esterno
        for(let q=0;q<l.length;q+=2){const R=NW.roads[l[q]],i=l[q+1];if(R.priv||R.t||R.b||R.c>7||R.c===0)continue;if(i!==R.N-2)continue;const ex=R.X[R.N-1],ez=R.Z[R.N-1];if(NW.cityAt(ex,ez))continue;
          const others=NW.near(ex,ez,2.5).filter(o=>o.R!==R).map(o=>o.R);const uniq=[...new Set(others)];if(uniq.length!==1)continue;const S=uniq[0];if(S.priv||S.c>7)continue;
          const da=[R.X[R.N-1]-R.X[R.N-2],R.Z[R.N-1]-R.Z[R.N-2]],la=Math.hypot(...da)||1;const s0=Math.hypot(S.X[0]-ex,S.Z[0]-ez)<Math.hypot(S.X[S.N-1]-ex,S.Z[S.N-1]-ez);
          const db=s0?[S.X[1]-S.X[0],S.Z[1]-S.Z[0]]:[S.X[S.N-2]-S.X[S.N-1],S.Z[S.N-2]-S.Z[S.N-1]],lb=Math.hypot(...db)||1;const ux=da[0]/la,uz=da[1]/la,vx=db[0]/lb,vz=db[1]/lb;
          const turn=Math.atan2(ux*vz-uz*vx,ux*vx+uz*vz);if(Math.abs(turn)<0.9)continue;const out=turn>0?-1:1;
          // tre cartelli: prima, sul vertice e dopo, lungo il bordo esterno
          const nRx=-uz,nRz=ux,nSx=-vz,nSz=vx,pts=[[ex-ux*4+nRx*out*(R.w/2+1.4),ez-uz*4+nRz*out*(R.w/2+1.4),Math.atan2(nRx*out,nRz*out)+Math.PI],[ex+ux*(R.w/2+1.6)+nRx*out*(R.w/2+1.6),ez+uz*(R.w/2+1.6)+nRz*out*(R.w/2+1.6),Math.atan2(ux,uz)+Math.PI],[ex+vx*4+nSx*out*(S.w/2+1.4),ez+vz*4+nSz*out*(S.w/2+1.4),Math.atan2(nSx*out,nSz*out)+Math.PI]];
          for(const[x,z]of pts){if(x<x0||x>=x0+TS||z<z0||z>=z0+TS)continue;{const yh0=NW.yh;NW.yh=NaN;const rq=NW.roadAt(x,z,0.3);NW.yh=yh0;if(rq)continue;}const g=gH(x,z),ix=-nRx*out,iz=-nRz*out;
            CH[out>0?1:0].push(x-x0,g,z-z0,Math.atan2(-ux+ix*0.45,-uz+iz*0.45),2.0);CH[out>0?0:1].push(x-x0,g,z-z0,Math.atan2(vx+ix*0.45,vz+iz*0.45),2.0);}}
        CH.forEach((A,j)=>{if(!A.length)return;const n=A.length/5,im=new THREE.InstancedMesh(VERGE.ch.g,VERGE.ch.m[j],n),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),V=new THREE.Vector3(),S1=new THREE.Vector3(1,1,1);
          for(let k=0;k<n;k++){Q.setFromAxisAngle(Y,A[k*5+3]);V.set(A[k*5],A[k*5+1],A[k*5+2]);S1.setScalar(A[k*5+4]);M.compose(V,Q,S1);im.setMatrixAt(k,M);}im.position.set(x0,0,z0);im.castShadow=true;im.updateMatrix();im.matrixAutoUpdate=false;scene.add(im);T.objs.push(im);});}
      if(VP.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(VP,3));g.setAttribute('color',new THREE.Float32BufferAttribute(VC,3));g.setAttribute('va',new THREE.Float32BufferAttribute(VA,1));g.setIndex(VI);g.computeVertexNormals();
        const m=new THREE.Mesh(g,VERGE.m);m.position.set(x0,0,z0);m.renderOrder=1;scene.add(m);T.objs.push(m);}
      if(TF.length){const n=TF.length/5,im=new THREE.InstancedMesh(VERGE.g,VERGE.tm,n),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),V=new THREE.Vector3(),S=new THREE.Vector3();
        for(let k=0;k<n;k++){Q.setFromAxisAngle(Y,TF[k*5+3]);V.set(TF[k*5],TF[k*5+1],TF[k*5+2]);const sc=TF[k*5+4];S.set(sc,sc*(0.8+0.4*((k*37)%10)/10),sc);M.compose(V,Q,S);im.setMatrixAt(k,M);}
        im.position.set(x0,0,z0);im.frustumCulled=false;im.matrixAutoUpdate=false;im.updateMatrix();scene.add(im);T.objs.push(im);}}
    yield;
    // marciapiedi rialzati con cordolo (interrotti agli incroci)
    const swOver=(R,x,z,h)=>{const L=NW.near(x,z,0);for(const q of L)if(q.R!==R&&!q.R.t&&q.d<q.R.w/2-0.15&&Math.abs(q.h-h)<2.5)return true;return false;};
    {const A=[],Uv=[],I=[],CA=[],CU=[],CI=[];const q4=(p,uv,cb)=>{const AA=cb?CA:A,UU=cb?CU:Uv,II=cb?CI:I;const s0=AA.length/3;p.forEach(v=>AA.push(v[0]-x0,v[1],v[2]-z0));uv.forEach(u=>UU.push(u[0],u[1]));II.push(s0,s0+1,s0+2,s0+1,s0+3,s0+2);};
      let __t2=performance.now();for(const [ri,list] of runs){if(performance.now()-__t2>4){yield;__t2=performance.now();}const R=NW.roads[ri];if(!NW.swRoad(R)||!NW.cityAt(R.X[list[0]],R.Z[list[0]]))continue;const hw=R.w/2,W=NW.SWW,Hs=NW.SWH;
        list.forEach(i=>{const ax=R.X[i],az=R.Z[i],bx=R.X[i+1],bz=R.Z[i+1],L=Math.hypot(bx-ax,bz-az);if(L<0.5)return;if(!NW.cityAt((ax+bx)/2,(az+bz)/2))return;   // marciapiedi solo dentro l'abitato, tratto per tratto
          const tx=(bx-ax)/L,tz=(bz-az)/L,nx=-tz,nz=tx,n=Math.max(1,Math.round(L/3));
          for(let k=0;k<n;k++){const t0=k/n,t1=(k+1)/n,mx=ax+(bx-ax)*(t0+t1)/2,mz=az+(bz-az)*(t0+t1)/2;if(NW.nearJ(mx,mz,11))continue;
            const p0x=ax+(bx-ax)*t0,p0z=az+(bz-az)*t0,p1x=ax+(bx-ax)*t1,p1z=az+(bz-az)*t1,h0=R.Hh[i]+(R.Hh[i+1]-R.Hh[i])*t0,h1=R.Hh[i]+(R.Hh[i+1]-R.Hh[i])*t1;
            for(const sd of [1,-1]){const ix=nx*sd*hw,iz=nz*sd*hw,ox=nx*sd*(hw+W),oz=nz*sd*(hw+W);
              if(swOver(R,(p0x+p1x)/2+nx*sd*(hw+W/2),(p0z+p1z)/2+nz*sd*(hw+W/2),(h0+h1)/2)||swOver(R,p0x+ox,p0z+oz,h0)||swOver(R,p1x+ox,p1z+oz,h1)||swOver(R,p0x+ix*1.02,p0z+iz*1.02,h0))continue;   // dove un'altra strada passa di qui (incroci ad angolo stretto) il marciapiede si interrompe
              const a=[p0x+ix,h0+Hs,p0z+iz],b=[p1x+ix,h1+Hs,p1z+iz],c=[p0x+ox,h0+Hs,p0z+oz],d=[p1x+ox,h1+Hs,p1z+oz];
              // (v239) cordolo scuro: fascia di 20 cm in testa e faccia verso la strada; il resto del marciapiede in lastre chiare
              const cw=0.2,a2=[a[0]+nx*sd*cw,a[1],a[2]+nz*sd*cw],b2=[b[0]+nx*sd*cw,b[1],b[2]+nz*sd*cw],sl=L/n;
              // (v246) lastre in pietra vere: coordinate lungo la strada, così le file di lastre seguono il marciapiede (2,4 m di trama)
              const s0=(R.cum[i]+t0*L)/2.4,s1=(R.cum[i]+t1*L)/2.4,uw=W/2.4,uq=cw/2.4,ue=(W+1.8)/2.4;
              q4([a2,b2,c,d],[[uq,s0],[uq,s1],[uw,s0],[uw,s1]]);
              q4([a,b,a2,b2],[[0,0],[sl/1.2,0],[0,0.18],[sl/1.2,0.18]],1);
              q4([[a[0],h0+0.03,a[2]],[b[0],h1+0.03,b[2]],a,b],[[0,0.2],[sl/1.2,0.2],[0,0.33],[sl/1.2,0.33]],1);
              // (v239) verso le case niente gradino: il marciapiede scende dolcemente al livello del terreno (sotto i muri dove le case sono vicine)
              const e=[c[0]+nx*sd*1.8,gH(c[0]+nx*sd*1.8,c[2]+nz*sd*1.8)-0.02,c[2]+nz*sd*1.8],f=[d[0]+nx*sd*1.8,gH(d[0]+nx*sd*1.8,d[2]+nz*sd*1.8)-0.02,d[2]+nz*sd*1.8];
              e[1]=Math.min(e[1],h0+Hs-0.01);f[1]=Math.min(f[1],h1+Hs-0.01);
              q4([c,d,e,f],[[uw,s0],[uw,s1],[ue,s0],[ue,s1]]);
              q4([e,f,[e[0],e[1]-1.3,e[2]],[f[0],f[1]-1.3,f[2]]],[[0,0],[sl/2,0],[0,0.2],[sl/2,0.2]]);}}});}
      if(I.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(A,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(Uv,2));g.setIndex(I);g.computeVertexNormals();
        const m=new THREE.Mesh(g,swM);m.position.set(x0,0,z0);m.receiveShadow=true;scene.add(m);T.objs.push(m);}
      if(CI.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(CA,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(CU,2));g.setIndex(CI);g.computeVertexNormals();
        const m=new THREE.Mesh(g,curbM);m.position.set(x0,0,z0);m.receiveShadow=true;scene.add(m);T.objs.push(m);}}
    yield;
    if(window.__poli&&!QG.lo)try{for(const o of __poli(T)){scene.add(o);T.objs.push(o);}}catch(e){console.warn('pali',e);}   // (v241) pali della luce e cavi
    yield;
    // binari del tram e dei treni
    const lt=railT.get(T.key);if(lt){const P=[],I=[];for(let q=0;q<lt.length;q+=2){const R=RLS[lt[q]],i=lt[q+1],p=R.p,ax=p[i*2],az=p[i*2+1],bx=p[i*2+2],bz=p[i*2+3],dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz)||1,nx=-dz/L,nz=dx/L;
        const ns=Math.max(1,Math.ceil(L/6));for(let s=0;s<ns;s++){const t0=s/ns,t1=(s+1)/ns,x0a=ax+dx*t0,z0a=az+dz*t0,x1a=ax+dx*t1,z1a=az+dz*t1,h0=NW.H(x0a,z0a)+0.08,h1=NW.H(x1a,z1a)+0.08;
          for(const o of [-0.72,0.72]){const b=P.length/3,w=0.05;P.push(x0a+nx*(o-w)-x0,h0,z0a+nz*(o-w)-z0,x0a+nx*(o+w)-x0,h0,z0a+nz*(o+w)-z0,x1a+nx*(o-w)-x0,h1,z1a+nz*(o-w)-z0,x1a+nx*(o+w)-x0,h1,z1a+nz*(o+w)-z0);I.push(b,b+2,b+1,b+1,b+2,b+3);}}}
      if(I.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();const m=new THREE.Mesh(g,trackM);m.position.set(x0,0,z0);m.receiveShadow=true;scene.add(m);T.objs.push(m);}}
    yield;
    // fiumi
    const lr=rivT.get(T.key);if(lr){const P=[],I=[];for(let q=0;q<lr.length;q+=2){const R=rivers[lr[q]],i=lr[q+1],p=R.p;const ax=p[i*2],az=p[i*2+1],bx=p[i*2+2],bz=p[i*2+3],dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz)||1,nx=-dz/L*R.w/2,nz=dx/L*R.w/2;
        if(NW.lakeAt((ax+bx)/2,(az+bz)/2))continue;const ha=NW.Hg(ax,az)+0.08,hb=NW.Hg(bx,bz)+0.08,base=P.length/3;
        P.push(ax-nx-x0,ha,az-nz-z0,ax+nx-x0,ha,az+nz-z0,bx-nx-x0,hb,bz-nz-z0,bx+nx-x0,hb,bz+nz-z0);I.push(base,base+1,base+2,base+1,base+3,base+2);}
      if(I.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();const m=new THREE.Mesh(g,riverM);m.position.set(x0,0,z0);scene.add(m);T.objs.push(m);}}}
  function nrm(R,i){const a=Math.max(0,i-1),b=Math.min(R.N-1,i+1);let dx=R.X[b]-R.X[a],dz=R.Z[b]-R.Z[a];const l=Math.hypot(dx,dz)||1;return[-dz/l,dx/l];}
  // (v250) LE STRISCE NON SI INCROCIANO MAI. Il nastro si suddivide in passi di ~2 m e ogni passo dice (attributo aMk, 1 = nascondi) se la riga di sinistra,
  // quelle centrali e quella di destra cadono sulla carreggiata di un'altra strada: le righe di margine si interrompono su qualunque altra strada
  // (imbocchi delle laterali, incroci, svincoli, distributori), quelle centrali sulle strade di pari o maggiore importanza (nell'incrocio fra pari resta asfalto).
  // Le gallerie e le strade a quote molto diverse (ponti, sottopassi) non contano.
  const markCov=(x,z,R,h,lane)=>{const rk=RANK[R.c];for(const q of NW.near(x,z,0)){if(q.R===R||q.R.t||q.R.c>=10)continue;if(Math.abs(q.h-h)>3)continue;if(q.d>q.R.w/2-0.15)continue;if(!lane||RANK[q.R.c]>=rk)return 1;}return 0;};
  function ribbon(R,a,b,G,x0,z0){const hw=R.w/2,lift=0.05+(R.c>=9?0.02:0),mk=!!G.M,ST=[];
    for(let i=a;i<b;i++){// normale a mitra: media delle direzioni dei due segmenti, con larghezza compensata
      let n1=null,n2=null;if(i>0){const dx=R.X[i]-R.X[i-1],dz=R.Z[i]-R.Z[i-1],l=Math.hypot(dx,dz)||1;n1=[-dz/l,dx/l];}if(i<R.N-1){const dx=R.X[i+1]-R.X[i],dz=R.Z[i+1]-R.Z[i],l=Math.hypot(dx,dz)||1;n2=[-dz/l,dx/l];}
      let nx=(n1?n1[0]:0)+(n2?n2[0]:0),nz=(n1?n1[1]:0)+(n2?n2[1]:0);const nl=Math.hypot(nx,nz)||1;nx/=nl;nz/=nl;const ref=n2||n1,cs=Math.max(0.5,nx*ref[0]+nz*ref[1]),w=hw/cs;
      ST.push([R.X[i]-nx*w,R.Z[i]-nz*w,R.X[i]+nx*w,R.Z[i]+nz*w,R.Hh[i]+lift,R.cum[i]/12]);}
    let base=G.P.length/3,n=0;
    const put=(A,B,f)=>{const lx=A[0]+(B[0]-A[0])*f,lz=A[1]+(B[1]-A[1])*f,rx=A[2]+(B[2]-A[2])*f,rz=A[3]+(B[3]-A[3])*f,h=A[4]+(B[4]-A[4])*f,v=A[5]+(B[5]-A[5])*f;
      G.P.push(lx-x0,h,lz-z0,rx-x0,h,rz-z0);G.U.push(0,v,1,v);
      if(mk){const at=u=>[lx+(rx-lx)*u,lz+(rz-lz)*u],hr=h-lift,L=at(0.084),Rr=at(0.916),c1=at(0.3),c2=at(0.5),c3=at(0.7);
        const mL=markCov(L[0],L[1],R,hr,false),mR=markCov(Rr[0],Rr[1],R,hr,false),mC=Math.max(markCov(c1[0],c1[1],R,hr,true),markCov(c2[0],c2[1],R,hr,true),markCov(c3[0],c3[1],R,hr,true));G.M.push(mL,mC,mR,mL,mC,mR);}
      if(n>0){const p=base+(n-1)*2;G.I.push(p,p+1,p+2,p+1,p+3,p+2);}n++;};
    for(let k=0;k<ST.length;k++){if(k===0){put(ST[0],ST[0],0);continue;}const A=ST[k-1],B=ST[k];const L=Math.hypot((A[0]+A[2]-B[0]-B[2])/2,(A[1]+A[3]-B[1]-B[3])/2),M=mk?Math.max(1,Math.ceil(L/2)):1;for(let u=1;u<=M;u++)put(A,B,u/M);}}
  // ---------- dettagli: edifici veri, paesi, alberi, mucche ----------
  const bseg=new Map(),BC=24;
  function addSeg(T,x1,z1,x2,z2,y0,y1){const s=y0!=null?[x1,z1,x2,z2,y0,y1]:[x1,z1,x2,z2];T.segs.push(s);for(let a=Math.floor(Math.min(x1,x2)/BC);a<=Math.floor(Math.max(x1,x2)/BC);a++)for(let b=Math.floor(Math.min(z1,z2)/BC);b<=Math.floor(Math.max(z1,z2)/BC);b++){const k=tk(a,b);let l=bseg.get(k);if(!l)bseg.set(k,l=[]);l.push(s);}}
  {const T0={segs:[]};LMS.segs.forEach(q=>addSeg(T0,...q));}
  // ================= VARIETÀ: animali, cartelli, cassonetti, arredo, zone industriali degradate, imprevisti =================
  const VX=(()=>{const SESS=Math.random()*1000|0,LC=c=>new THREE.Color(c).convertSRGBToLinear();
    const propVM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.85,flatShading:true});
    const _V=new THREE.Vector3(),_Q=new THREE.Quaternion(),_E=new THREE.Euler(),_S=new THREE.Vector3(),_M=new THREE.Matrix4();
    const GB=new THREE.BoxGeometry(1,1,1).toNonIndexed(),GC=new THREE.CylinderGeometry(0.5,0.5,1,10).toNonIndexed(),GC6=new THREE.CylinderGeometry(0.5,0.5,1,6).toNonIndexed(),GS=new THREE.SphereGeometry(0.5,8,6).toNonIndexed(),GI=new THREE.IcosahedronGeometry(0.5,0).toNonIndexed(),GCo=new THREE.ConeGeometry(0.5,1,8).toNonIndexed(),GT=new THREE.TorusGeometry(0.4,0.15,6,12).toNonIndexed();
    // tutto l'arredo statico di una mattonella finisce in un'unica mesh a colori per vertice
    // (v188) l'arredo di una zona si raccoglie in 9 riquadri di ~133 m invece che in un pezzo unico: ogni riquadro si disegna
    // (e fa ombra) solo se è vicino, invece di mandare alla scheda video l'arredo di tutta la zona anche quando è a 800 m
    function PB(x0,z0){const NC=3,CS=TS/NC,PP=[],CC=[],SEG=[];let N=0;for(let k=0;k<NC*NC;k++){PP.push([]);CC.push([]);}
      const o={x0,z0,SEG,mc:null,get n(){return N},add(geo,col,x,y,z,ry=0,sx=1,sy=1,sz=1,rx=0,rz=0){_M.compose(_V.set(x-x0,y,z-z0),_Q.setFromEuler(_E.set(rx,ry,rz,'YXZ')),_S.set(sx,sy,sz));const p=geo.attributes.position,c=LC(col);
        const ci=Math.max(0,Math.min(NC-1,Math.floor((x-x0)/CS))),cj=Math.max(0,Math.min(NC-1,Math.floor((z-z0)/CS))),P=PP[cj*NC+ci],C=CC[cj*NC+ci];SEG.push(N,cj*NC+ci,P.length/3,p.count);N+=p.count;
        for(let i=0;i<p.count;i++){_V.set(p.getX(i),p.getY(i),p.getZ(i)).applyMatrix4(_M);P.push(_V.x,_V.y,_V.z);C.push(c.r,c.g,c.b);}},
      meshes(){const out=[];o.mc=[];for(let k=0;k<PP.length;k++){const P=PP[k],C=CC[k];if(!P.length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.computeVertexNormals();g.computeBoundingSphere();
        const m=new THREE.Mesh(g,propVM);m.position.set(x0,0,z0);m.castShadow=true;m.receiveShadow=true;out.push(m);o.mc[k]=m;}o.m=out[0]||null;return out;},
      mesh(){return o.meshes()[0]||null;}};return o;}
    LOOSE.mat=propVM;
    const rx=(T,a)=>hsh(T.i*131+a+SESS,T.j*977+a*7+SESS*3);
    // ---------- animali ----------
    const AP={sheep:{bl:0.8,bh:0.42,bw:0.42,leg:0.36,col:0xeeeae0,hd:0x2a2522,lc:0x2a2522,nk:0.18,hs:0.13,sp:0.5,fl:4},
      goat:{bl:0.72,bh:0.34,bw:0.3,leg:0.46,col:0xd9cfbf,hd:0xcfc3b0,lc:0x6b5b4b,nk:0.28,hs:0.11,sp:0.6,fl:5,horn:1},
      horse:{bl:1.6,bh:0.62,bw:0.5,leg:0.92,col:0x7a4a2a,hd:0x7a4a2a,lc:0x3a2414,nk:0.62,hs:0.2,sp:1.2,fl:7,mane:0x2a1a10},
      horse2:{bl:1.6,bh:0.62,bw:0.5,leg:0.92,col:0xd9d4ca,hd:0xd9d4ca,lc:0x8a8478,nk:0.62,hs:0.2,sp:1.2,fl:7,mane:0xb8b2a6},
      deer:{bl:1.05,bh:0.42,bw:0.33,leg:0.78,col:0x9a6a3e,hd:0x9a6a3e,lc:0x5e3f22,nk:0.5,hs:0.13,sp:1.0,fl:9,ant:1},
      chick:{bl:0.26,bh:0.16,bw:0.16,leg:0.12,col:0xf4efe4,hd:0xf4efe4,lc:0xe0a020,nk:0.08,hs:0.06,sp:0.35,fl:2.5,comb:1}};
    const AM={};const am=c=>AM[c]||(AM[c]=new THREE.MeshStandardMaterial({color:LC(c),roughness:0.9,flatShading:true}));
    function mkAnimal(kind){const P=AP[kind],G=new THREE.Group(),B=new THREE.Group(),add=(geo,c,x,y,z,sx,sy,sz,p)=>{const m=new THREE.Mesh(geo,am(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;(p||B).add(m);return m;};
      B.position.y=P.leg+P.bh/2;G.add(B);
      if(kind==='sheep')for(let i=0;i<5;i++)add(GI,P.col,(i%2?0.08:-0.08),0.02*(i%3),(i-2)*0.15,P.bw*1.5,P.bh*1.6,P.bl*0.5);else add(GS,P.col,0,0,0,P.bw*2,P.bh*2,P.bl);
      const N=new THREE.Group();N.position.set(0,P.bh*0.25,P.bl*0.42);B.add(N);
      if(kind!=='sheep'&&kind!=='chick')add(GC6,P.col,0,P.nk*0.45,P.nk*0.25,P.bw*0.55,P.nk,P.bw*0.6,N).rotation.x=0.55;
      const Hd=new THREE.Group();Hd.position.set(0,P.nk*0.9,P.nk*0.5);N.add(Hd);add(GS,P.hd,0,0,P.hs*0.6,P.hs*1.3,P.hs*1.3,P.hs*(kind==='horse'||kind==='horse2'?3:2.2),Hd);
      if(kind==='sheep')add(GI,P.col,0,P.hs*0.7,0,P.hs*1.6,P.hs*1.1,P.hs*1.6,Hd);
      if(P.mane)add(GB,P.mane,0,P.nk*0.6,P.nk*0.15,0.08,P.nk*0.9,0.2,N).rotation.x=0.55;
      if(P.horn)[-1,1].forEach(s=>add(GCo,0x5a4a3a,s*0.04,P.hs*1.1,-0.02,0.04,0.16,0.04,Hd).rotation.x=-0.6);
      if(P.ant)[-1,1].forEach(s=>{const a=add(GC6,0x6a5440,s*0.05,P.hs*1.5,0,0.02,0.3,0.02,Hd);a.rotation.z=s*0.4;const b=add(GC6,0x6a5440,s*0.12,P.hs*2.3,0.04,0.015,0.16,0.015,Hd);b.rotation.set(0.5,0,s*-0.3);});
      if(P.comb)add(GB,0xd02020,0,P.hs*0.9,P.hs*0.3,0.02,0.05,0.08,Hd);
      if(kind==='chick')add(GCo,0xe0a020,0,0,P.hs*1.6,0.03,0.06,0.03,Hd).rotation.x=Math.PI/2;
      [-1,1].forEach(s=>add(GCo,P.hd,s*P.hs*0.7,P.hs*0.7,0,P.hs*0.5,P.hs*0.8,P.hs*0.3,Hd).rotation.z=-s*0.9);
      const legs=[];[[-1,1],[1,1],[-1,-1],[1,-1]].forEach(([sx,sz],q)=>{if(kind==='chick'&&q>1)return;const L=new THREE.Group();L.position.set(sx*P.bw*0.55,P.leg,sz*P.bl*0.36*(kind==='chick'?0:1));G.add(L);
        add(GC6,P.lc,0,-P.leg/2,0,Math.max(0.025,P.bw*0.22),P.leg,Math.max(0.025,P.bw*0.22),L);legs.push(L);});
      const tl=add(GC6,P.mane||P.lc,0,0.05,-P.bl*0.5,0.04,kind==='horse'||kind==='horse2'?0.5:0.15,0.04);tl.rotation.x=0.5;
      G.userData={B,N,Hd,legs,ph:Math.random()*6,P,kind};return G;}
    const FA=[];
    // una figura fatta di tanti pezzi diventa un'unica mesh a colori per vertice (una sola chiamata di disegno)
    function mergeGroup(G){G.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(G.matrixWorld).invert(),P=[],C=[],m=new THREE.Matrix4();
      G.traverse(o=>{if(!o.isMesh)return;let vis=true;for(let q=o;q&&q!==G;q=q.parent)if(!q.visible)vis=false;if(!vis)return;const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry,p=geo.attributes.position,mat=Array.isArray(o.material)?o.material[0]:o.material,c=mat&&mat.color?mat.color:new THREE.Color(1,1,1);
        m.multiplyMatrices(inv,o.matrixWorld);for(let k=0;k<p.count;k++){_V.set(p.getX(k),p.getY(k),p.getZ(k)).applyMatrix4(m);P.push(_V.x,_V.y,_V.z);C.push(c.r,c.g,c.b);}});
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.computeVertexNormals();return g;}
    const LOG={};const loGeo=k=>LOG[k]||(LOG[k]=mergeGroup(mkAnimal(k)));
    function flat(T,G,x,y,z,ry){const m=new THREE.Mesh(mergeGroup(G),propVM);m.position.set(x,y,z);m.rotation.y=ry;m.castShadow=true;m.updateMatrix();m.matrixAutoUpdate=false;scene.add(m);T.dobj.push(m);return m;}
    // vicino: animale articolato che pascola e cammina; lontano: un solo pezzo che si sposta; molto lontano: nascosto
    function animUpd(A,dt,t,cx,cz){const P=AP[A.kind],dc=Math.abs(A.x-cx)+Math.abs(A.z-cz);if(dc>200){if(A.lo.visible)A.lo.visible=false;if(A.g&&A.g.visible)A.g.visible=false;return;}
      const dp=Math.hypot(pl.x-A.x,pl.z-A.z),car=Math.abs(pl.vx)>2&&!HOME.mode;
      if(car&&dp<(A.kind==='deer'?40:14)){A.st='flee';A.stT=A.kind==='deer'?6:2.5;const a=Math.atan2(A.x-pl.x,A.z-pl.z);A.tx=A.x+Math.sin(a)*30;A.tz=A.z+Math.cos(a)*30;}
      A.stT-=dt;if(A.stT<=0){if(A.st==='flee'||A.st==='walk'||Math.random()<0.5){A.st='graze';A.stT=4+Math.random()*8;}else{A.st='walk';A.stT=3+Math.random()*4;const a=Math.random()*6.28,r=Math.random()*A.r;A.tx=A.hx+Math.cos(a)*r;A.tz=A.hz+Math.sin(a)*r;}}
      let sp=0;if(A.st!=='graze'){const dx=A.tx-A.x,dz=A.tz-A.z,d=Math.hypot(dx,dz);if(d>0.3){const th=Math.atan2(dx,dz);let dh=Math.atan2(Math.sin(th-A.h),Math.cos(th-A.h));A.h+=Math.sign(dh)*Math.min(Math.abs(dh),dt*(A.st==='flee'?5:1.5));
          sp=(A.st==='flee'?P.sp*P.fl:P.sp)*Math.max(0,Math.cos(dh));A.x+=Math.sin(A.h)*sp*dt;A.z+=Math.cos(A.h)*sp*dt;}else if(A.st==='walk')A.stT=0;}
      A.sp+=(sp-A.sp)*Math.min(1,dt*4);A.ph+=dt*(2+A.sp*5/Math.max(0.3,P.leg*2));const k=Math.min(1,A.sp/P.sp),y=gH(A.x,A.z);
      if(dc<50){if(!A.g){A.g=mkAnimal(A.kind);scene.add(A.g);A.T.dobj.push(A.g);}const g=A.g,u=g.userData;g.visible=true;A.lo.visible=false;
        u.legs.forEach((L,i)=>{L.rotation.x=Math.sin(A.ph+(i===0||i===3?0:Math.PI))*0.5*k;});
        const graze=A.st==='graze'?(A.kind==='chick'?0.9+Math.sin(t*9+A.ph)*0.5:0.9+Math.sin(t*0.8+A.ph)*0.12):-0.1;u.N.rotation.x+=(graze-u.N.rotation.x)*Math.min(1,dt*3);
        u.B.position.y=P.leg+P.bh/2+Math.abs(Math.sin(A.ph))*0.03*k*(A.st==='flee'?3:1);g.position.set(A.x,y,A.z);g.rotation.y=A.h;}
      else{if(A.g&&A.g.visible)A.g.visible=false;const m=A.lo;m.visible=true;m.position.set(A.x,y+Math.abs(Math.sin(A.ph))*0.04*k,A.z);m.rotation.y=A.h;m.updateMatrix();}}
    function herd(T,kind,x,z,n,r){for(let q=0;q<n;q++){const a=q/n*6.28+rx(T,q)*2,d=Math.sqrt(rx(T,q+50))*r,ax=x+Math.cos(a)*d,az=z+Math.sin(a)*d,h=rx(T,q+9)*6.28;
        const lo=new THREE.Mesh(loGeo(kind),propVM);lo.userData.shared=1;lo.position.set(ax,gH(ax,az),az);lo.rotation.y=h;lo.castShadow=true;lo.matrixAutoUpdate=false;lo.updateMatrix();scene.add(lo);T.dobj.push(lo);
        FA.push({g:null,lo,T,kind,x:ax,z:az,hx:x,hz:z,r,h,st:'graze',stT:rx(T,q+70)*6,sp:0,ph:rx(T,q+3)*6});}}
    // ---------- testi dipinti: cartelli, graffiti, insegne ----------
    const TX={};function tex(key,draw,w=256,h=256){if(TX[key])return TX[key];const t=canvasTex(w,(g)=>{g.canvas.width=w;g.canvas.height=h;draw(g,w,h);});t.needsUpdate=true;return TX[key]=t;}
    const MT={};function tm(key,draw,w,h,tr){return MT[key]||(MT[key]=new THREE.MeshStandardMaterial({map:tex(key,draw,w,h),transparent:!!tr,alphaTest:tr?0.4:0,roughness:0.6,side:THREE.DoubleSide}));}
    const warn=(sym)=>(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#d01818';g.beginPath();g.moveTo(w/2,8);g.lineTo(w-8,h-22);g.lineTo(8,h-22);g.closePath();g.fill();g.fillStyle='#fff';g.beginPath();g.moveTo(w/2,42);g.lineTo(w-38,h-40);g.lineTo(38,h-40);g.closePath();g.fill();
      g.fillStyle='#111';g.strokeStyle='#111';g.lineWidth=12;g.lineCap='round';g.lineJoin='round';const cx=w/2,cy=h*0.6;
      if(sym==='cdx'||sym==='csx'){const s=sym==='cdx'?1:-1;g.beginPath();g.moveTo(cx-s*14,cy+44);g.lineTo(cx-s*14,cy);g.quadraticCurveTo(cx-s*14,cy-24,cx+s*14,cy-30);g.stroke();g.beginPath();g.moveTo(cx+s*30,cy-30);g.lineTo(cx+s*8,cy-46);g.lineTo(cx+s*10,cy-14);g.closePath();g.fill();}
      if(sym==='deer'){g.beginPath();g.ellipse(cx+4,cy+6,34,16,0,0,7);g.fill();g.lineWidth=7;[[-22,0],[-12,6],[18,6],[28,0]].forEach(([dx,a])=>{g.beginPath();g.moveTo(cx+dx,cy+14);g.lineTo(cx+dx+a*0.3,cy+46);g.stroke();});g.beginPath();g.moveTo(cx+30,cy);g.lineTo(cx+44,cy-26);g.stroke();g.beginPath();g.ellipse(cx+48,cy-30,10,7,0.4,0,7);g.fill();g.lineWidth=4;g.beginPath();g.moveTo(cx+44,cy-36);g.lineTo(cx+38,cy-56);g.moveTo(cx+40,cy-48);g.lineTo(cx+30,cy-54);g.moveTo(cx+50,cy-36);g.lineTo(cx+56,cy-56);g.stroke();}
      if(sym==='cow'){g.beginPath();g.rect(cx-36,cy-14,62,30);g.fill();g.lineWidth=8;[-30,-18,12,22].forEach(dx=>{g.beginPath();g.moveTo(cx+dx,cy+14);g.lineTo(cx+dx,cy+44);g.stroke();});g.beginPath();g.rect(cx+24,cy-24,22,18);g.fill();}
      if(sym==='slope'){g.beginPath();g.moveTo(cx-50,cy+40);g.lineTo(cx+50,cy+40);g.lineTo(cx+50,cy+6);g.closePath();g.fill();g.font='bold 30px Arial';g.textAlign='center';g.fillText('10%',cx-8,cy-10);}
      if(sym==='rock'){g.beginPath();g.moveTo(cx-40,cy+44);g.lineTo(cx-40,cy-40);g.lineTo(cx-22,cy-40);g.lineTo(cx-22,cy+44);g.fill();[[0,-20,10],[14,0,8],[8,26,11],[30,30,7]].forEach(([dx,dy,r])=>{g.beginPath();g.arc(cx+dx,cy+dy,r,0,7);g.fill();});}
      if(sym==='work'){g.beginPath();g.arc(cx-8,cy-26,9,0,7);g.fill();g.lineWidth=9;g.beginPath();g.moveTo(cx-10,cy-14);g.lineTo(cx,cy+12);g.lineTo(cx-18,cy+42);g.moveTo(cx,cy+12);g.lineTo(cx+12,cy+42);g.moveTo(cx-6,cy-6);g.lineTo(cx+22,cy+2);g.stroke();g.beginPath();g.moveTo(cx+18,cy+42);g.lineTo(cx+44,cy+42);g.lineTo(cx+34,cy+22);g.fill();}
      if(sym==='kids'){g.beginPath();g.arc(cx-16,cy-24,9,0,7);g.arc(cx+18,cy-16,7,0,7);g.fill();g.lineWidth=9;g.beginPath();g.moveTo(cx-16,cy-12);g.lineTo(cx-14,cy+14);g.lineTo(cx-28,cy+42);g.moveTo(cx-14,cy+14);g.lineTo(cx-2,cy+42);g.moveTo(cx+18,cy-6);g.lineTo(cx+18,cy+16);g.lineTo(cx+8,cy+40);g.moveTo(cx+18,cy+16);g.lineTo(cx+28,cy+40);g.moveTo(cx-4,cy-6);g.lineTo(cx+12,cy);g.stroke();}};
    const town=(n,exit)=>(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.strokeStyle='#111';g.lineWidth=10;g.strokeRect(10,10,w-20,h-20);g.fillStyle='#111';g.textAlign='center';g.textBaseline='middle';
      let fs=70;g.font='bold '+fs+'px Arial';while(g.measureText(n.toUpperCase()).width>w-60&&fs>30){fs-=4;g.font='bold '+fs+'px Arial';}g.fillText(n.toUpperCase(),w/2,h/2);
      if(exit){g.strokeStyle='#c81818';g.lineWidth=18;g.beginPath();g.moveTo(30,h-24);g.lineTo(w-30,24);g.stroke();}};
    const GRAF=['VALDOVIA LIBERA','ZONA 47','GATTO','NO FUTURE','SKRT','VALDORNA CREW','BRUNO + ALE','RESPECT','WOW','KAOS','2026','FERRO'];
    const grafTex=i=>tex('graf'+i,(g,w,h)=>{g.clearRect(0,0,w,h);const word=GRAF[i%GRAF.length],cols=[['#ff3b8d','#2b1055'],['#35e0a1','#103a2b'],['#ffd23f','#7a2e00'],['#4dc3ff','#0c2b52'],['#ff6b35','#2a0f00'],['#c77dff','#22004a']][i%6];
      g.save();g.translate(w/2,h/2);g.rotate((i%3-1)*0.08);let fs=150;g.font='900 '+fs+'px Impact, Arial Black, sans-serif';while(g.measureText(word).width>w*0.9&&fs>40){fs-=6;g.font='900 '+fs+'px Impact, Arial Black, sans-serif';}
      g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=fs*0.22;g.strokeStyle='#111';g.strokeText(word,0,0);g.lineWidth=fs*0.1;g.strokeStyle='#fff';g.strokeText(word,0,0);g.fillStyle=cols[0];g.fillText(word,0,0);
      g.fillStyle=cols[1];g.globalAlpha=0.5;g.fillText(word,4,6);g.globalAlpha=1;g.fillStyle=cols[0];for(let k=0;k<7;k++){const x=-w*0.4+k*w*0.13+((k*37)%11),y=fs*0.35;g.fillRect(x,y,4,10+((k*53)%40));}g.restore();},512,256);
    const grafM=i=>MT['gm'+i]||(MT['gm'+i]=new THREE.MeshStandardMaterial({map:grafTex(i),transparent:true,alphaTest:0.3,roughness:0.9,polygonOffset:true,polygonOffsetFactor:-2,side:THREE.DoubleSide}));
    // murales di quartiere (disegni originali): sole sul mare, fiore gigante, mosaico, balena, occhio arcobaleno, scritta
    const MUR=6,muralM=i=>MT['mu'+i]||(MT['mu'+i]=new THREE.MeshStandardMaterial({roughness:0.95,polygonOffset:true,polygonOffsetFactor:-2,side:THREE.DoubleSide,map:tex('mural'+i,(g,w,h)=>{
      const P=[['#f4d35e','#ee964b','#f95738','#0d3b66','#faf0ca'],['#2ec4b6','#ff9f1c','#e71d36','#011627','#fdfffc'],['#8338ec','#ff006e','#fb5607','#3a86ff','#ffbe0b'],['#264653','#2a9d8f','#e9c46a','#f4a261','#e76f51'],['#06d6a0','#118ab2','#ef476f','#ffd166','#073b4c'],['#f72585','#7209b7','#4361ee','#4cc9f0','#f1faee']][i],r=()=>Math.random();
      g.fillStyle=P[3];g.fillRect(0,0,w,h);
      if(i===0){const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,P[2]);gr.addColorStop(0.55,P[0]);gr.addColorStop(1,P[1]);g.fillStyle=gr;g.fillRect(0,0,w,h*0.62);g.fillStyle=P[4];g.beginPath();g.arc(w/2,h*0.5,w*0.24,0,7);g.fill();
        for(let k=0;k<7;k++){g.fillStyle=k%2?P[3]:'#1b5d8f';g.beginPath();g.moveTo(0,h*0.58+k*h*0.06);for(let x=0;x<=w;x+=16)g.lineTo(x,h*0.58+k*h*0.06+Math.sin(x*0.04+k)*10);g.lineTo(w,h);g.lineTo(0,h);g.fill();}}
      else if(i===1){g.fillStyle=P[0];g.fillRect(0,0,w,h);g.strokeStyle=P[3];g.lineWidth=18;g.beginPath();g.moveTo(w/2,h);g.quadraticCurveTo(w*0.4,h*0.7,w/2,h*0.42);g.stroke();g.fillStyle='#2a9d4f';g.beginPath();g.ellipse(w*0.36,h*0.78,60,22,-0.6,0,7);g.fill();
        for(let k=0;k<10;k++){g.save();g.translate(w/2,h*0.38);g.rotate(k*0.628);g.fillStyle=k%2?P[1]:P[2];g.beginPath();g.ellipse(0,-95,46,100,0,0,7);g.fill();g.restore();}g.fillStyle=P[4];g.beginPath();g.arc(w/2,h*0.38,58,0,7);g.fill();g.fillStyle=P[1];for(let k=0;k<30;k++){g.beginPath();g.arc(w/2+(r()-0.5)*80,h*0.38+(r()-0.5)*80,5,0,7);g.fill();}}
      else if(i===2){const S=64;for(let y=0;y<h;y+=S)for(let x=0;x<w;x+=S){g.fillStyle=P[(r()*5)|0];g.beginPath();if(r()<0.5){g.moveTo(x,y);g.lineTo(x+S,y);g.lineTo(x,y+S);}else{g.moveTo(x+S,y);g.lineTo(x+S,y+S);g.lineTo(x,y+S);}g.fill();g.fillStyle=P[(r()*5)|0];g.beginPath();g.arc(x+S/2,y+S/2,r()*14,0,7);g.fill();}}
      else if(i===3){const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,P[1]);gr.addColorStop(1,P[0]);g.fillStyle=gr;g.fillRect(0,0,w,h);g.fillStyle='rgba(255,255,255,.25)';for(let k=0;k<40;k++){g.beginPath();g.arc(r()*w,r()*h,3+r()*9,0,7);g.fill();}
        g.fillStyle=P[3];g.beginPath();g.ellipse(w*0.47,h*0.5,w*0.36,h*0.17,-0.15,0,7);g.fill();g.beginPath();g.moveTo(w*0.8,h*0.45);g.lineTo(w*0.98,h*0.32);g.lineTo(w*0.93,h*0.5);g.lineTo(w*0.99,h*0.62);g.fill();
        g.fillStyle=P[2];g.beginPath();g.ellipse(w*0.43,h*0.57,w*0.3,h*0.07,-0.15,0,3.2);g.fill();g.fillStyle=P[4];g.beginPath();g.arc(w*0.24,h*0.47,8,0,7);g.fill();}
      else if(i===4){for(let k=0;k<5;k++){g.fillStyle=P[k];g.fillRect(0,k*h/5,w,h/5+1);}g.fillStyle='#fdfdfd';g.beginPath();g.ellipse(w/2,h/2,w*0.42,h*0.2,0,0,7);g.fill();g.fillStyle=P[1];g.beginPath();g.arc(w/2,h/2,h*0.15,0,7);g.fill();g.fillStyle='#111';g.beginPath();g.arc(w/2,h/2,h*0.07,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(w/2+18,h/2-18,12,0,7);g.fill();}
      else{g.fillStyle=P[1];g.fillRect(0,0,w,h);for(let k=0;k<60;k++){g.fillStyle=P[(r()*5)|0];g.save();g.translate(r()*w,r()*h);g.rotate(r()*6);g.fillRect(-4,-14,8,28);g.fillRect(-14,-4,28,8);g.restore();}
        g.save();g.translate(w/2,h/2);g.rotate(-0.12);g.font='900 110px Impact, Arial Black, sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';['VAL','DONIA'].forEach((t,k)=>{const y=(k-0.5)*120;g.lineWidth=26;g.strokeStyle='#111';g.strokeText(t,0,y);g.lineWidth=12;g.strokeStyle=P[4];g.strokeText(t,0,y);g.fillStyle=P[k?2:3];g.fillText(t,0,y);});g.restore();}
      for(let k=0;k<1400;k++){g.fillStyle=`rgba(${r()<0.5?255:30},${r()<0.5?255:30},${r()<0.5?255:30},${r()*0.07})`;g.fillRect(r()*w,r()*h,2,2);}},512,640)}));
    const tornM=i=>MT['torn'+i]||(MT['torn'+i]=new THREE.MeshStandardMaterial({roughness:0.95,transparent:true,alphaTest:0.2,polygonOffset:true,polygonOffsetFactor:-3,side:THREE.DoubleSide,map:tex('torn'+i,(g,w,h)=>{g.clearRect(0,0,w,h);const r=()=>Math.random();
      const rip=(x,y,ww,hh,col,tx)=>{g.save();g.beginPath();g.moveTo(x,y);for(let k=0;k<=12;k++)g.lineTo(x+ww*k/12,y+(r()-0.5)*10);for(let k=0;k<=8;k++)g.lineTo(x+ww+(r()-0.5)*10,y+hh*k/8);for(let k=12;k>=0;k--)g.lineTo(x+ww*k/12,y+hh-r()*hh*(r()<0.3?0.6:0.08));g.closePath();g.clip();
        g.fillStyle=col;g.fillRect(x-10,y-10,ww+20,hh+20);if(tx){g.fillStyle='rgba(0,0,0,.75)';g.font='900 '+(hh*0.22|0)+'px Oswald, Impact, sans-serif';g.textAlign='center';g.fillText(tx,x+ww/2,y+hh*0.45);g.font=(hh*0.1|0)+'px Arial';g.fillText(['SABATO 21','INGRESSO LIBERO','ORE 22.00','TOUR 2026'][(r()*4)|0],x+ww/2,y+hh*0.7);}
        for(let k=0;k<30;k++){g.fillStyle=`rgba(255,255,250,${r()*0.5})`;g.fillRect(x+r()*ww,y+r()*hh,3+r()*30,2+r()*8);}g.restore();};
      for(let k=0;k<7;k++){const pw=w*(0.22+r()*0.3),ph=h*(0.45+r()*0.5);rip(r()*(w-pw),r()*(h-ph),pw,ph,['#e8e2d0','#d43a2a','#f2c230','#2a5aa0','#efe8da','#1a1a1a','#3aa06a'][(k+i)%7],r()<0.6?['CONCERTO','SAGRA','RAVE','CIRCO','ELEZIONI','MOSTRA','DISCO'][(k+i*2)%7]:null);}},512,280)}));
    const plane=(T,mat,x,y,z,ry,w,h)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);m.position.set(x,y,z);m.rotation.y=ry;scene.add(m);T.dobj.push(m);return m;};
    // ---------- elenco cartelli calcolato una volta sola su tutta la rete ----------
    const SIG=new Map();const sigAdd=(x,z,o)=>{const k=tk(Math.floor(x/TS),Math.floor(z/TS));let l=SIG.get(k);if(!l)SIG.set(k,l=[]);l.push(Object.assign({x,z},o));};
    {const PL=NW.places.filter(p=>p.t===0||p.t===2);
      NW.roads.forEach((R,ri)=>{if(R.c<3||R.c>8||R.priv||R.t||R.b)return;
        // cartelli d'inizio e fine centro abitato dove la strada attraversa il confine del paese
        for(const p of PL){const Rr=(p.t===0?(NW.cities.find(c=>c.n===p.n)||{}).r1||p.R:p.R)*0.95;let prev=null;
          for(let i=0;i<R.N;i++){const d=Math.hypot(R.X[i]-p.x,R.Z[i]-p.z)<Rr;if(prev!==null&&d!==prev&&i>0){const tx=R.X[i]-R.X[i-1],tz=R.Z[i]-R.Z[i-1],L=Math.hypot(tx,tz)||1;let ux=tx/L,uz=tz/L;if(prev===false&&d===true){}else{ux=-ux;uz=-uz;}
              const mx=(R.X[i]+R.X[i-1])/2,mz=(R.Z[i]+R.Z[i-1])/2,off=R.w/2+1.4;sigAdd(mx-uz*off,mz+ux*off,{k:'town',n:p.n,ry:Math.atan2(-ux,-uz),h:(R.Hh[i]+R.Hh[i-1])/2});
              if(!R.o)sigAdd(mx+uz*off,mz-ux*off,{k:'townx',n:p.n,ry:Math.atan2(ux,uz),h:(R.Hh[i]+R.Hh[i-1])/2});}prev=d;}}
        if(R.c>7)return;
        // curve pericolose, animali, pendenze, caduta massi, cartelloni pubblicitari
        let lastS=-1e9,lastA=-1e9,lastB=-1e9;const ang=i=>Math.atan2(R.Z[i+1]-R.Z[i],R.X[i+1]-R.X[i]);
        for(let i=2;i<R.N-3;i++){const s=R.cum[i];if(NW.cityAt(R.X[i],R.Z[i]))continue;
          let j=i;while(j<R.N-2&&R.cum[j]-s<45)j++;let d=ang(j)-ang(i);d=Math.atan2(Math.sin(d),Math.cos(d));
          if(Math.abs(d)>0.55&&s-lastS>320){lastS=s;[[1,i],[-1,j]].forEach(([dir,k])=>{let q=k;const tgt=dir>0?R.cum[k]-75:R.cum[k]+75;while(q>1&&q<R.N-2&&(dir>0?R.cum[q]>tgt:R.cum[q]<tgt))q-=dir;
              const tx=(R.X[q+1]-R.X[q])*dir,tz=(R.Z[q+1]-R.Z[q])*dir,L=Math.hypot(tx,tz)||1,ux=tx/L,uz=tz/L,off=R.w/2+1.2;if(R.o&&dir<0)return;
              sigAdd(R.X[q]-uz*off,R.Z[q]+ux*off,{k:'warn',sym:(d*dir>0)===true?'cdx':'csx',ry:Math.atan2(-ux,-uz),h:R.Hh[q]});});}
          if(s-lastA>1600&&i%7===0){const ff=forestF(R.X[i],R.Z[i],R.Hh[i],0.1),hh=R.Hh[i],slope=i+8<R.N?(R.Hh[i+8]-R.Hh[i])/Math.max(1,R.cum[i+8]-s):0;
            const sym=hh>780&&hsh(ri,i)<0.6?'rock':Math.abs(slope)>0.075?'slope':ff>0.4?'deer':hh<420&&hsh(ri,i+3)<0.35?'cow':null;
            if(sym){lastA=s;const dir=sym==='slope'?(slope<0?1:-1):1,tx=(R.X[i+1]-R.X[i])*dir,tz=(R.Z[i+1]-R.Z[i])*dir,L=Math.hypot(tx,tz)||1,ux=tx/L,uz=tz/L,off=R.w/2+1.2;if(!(R.o&&dir<0))sigAdd(R.X[i]-uz*off,R.Z[i]+ux*off,{k:'warn',sym,ry:Math.atan2(-ux,-uz),h:R.Hh[i]});}}
          if(R.c<=6&&s-lastB>1100&&hsh(ri*3,i)<0.06){lastB=s;const tx=R.X[i+1]-R.X[i],tz=R.Z[i+1]-R.Z[i],L=Math.hypot(tx,tz)||1,ux=tx/L,uz=tz/L,sd=hsh(ri,i*5)<0.5?1:-1,off=R.w/2+7;
            const bx=R.X[i]-uz*off*sd,bz=R.Z[i]+ux*off*sd;if(Math.abs(NW.Hg(bx,bz)-R.Hh[i])<3)sigAdd(bx,bz,{k:'bill',ad:(ri*7+i)%ADS.length,ad2:(ri*3+i+5)%ADS.length,ry:Math.atan2(ux,uz),h:NW.Hg(bx,bz)});}}});}
    const postG=new THREE.CylinderGeometry(0.045,0.045,1,6);
    function buildSigns(T,pb){const l=SIG.get(T.key);if(!l)return;for(const s of l){const g=gH(s.x,s.z);
        if(s.k==='town'||s.k==='townx'){const front=tm('t_'+s.n,town(s.n,false),512,192),back=tm('tx_'+s.n,town(s.n,true),512,192);pb.add(GC6,0x8a8f94,s.x,g+1.1,s.z,0,0.09,2.2,0.09);
          const m1=new THREE.Mesh(new THREE.PlaneGeometry(1.9,0.72),s.k==='town'?front:back);m1.material=m1.material.clone();m1.material.side=THREE.FrontSide;m1.position.set(s.x,g+2.05,s.z);m1.rotation.y=s.ry;scene.add(m1);T.dobj.push(m1);
          const m2=new THREE.Mesh(new THREE.PlaneGeometry(1.9,0.72),new THREE.MeshStandardMaterial({color:0x9aa0a6,roughness:0.6}));m2.position.copy(m1.position);m2.position.x-=Math.sin(s.ry)*0.03;m2.position.z-=Math.cos(s.ry)*0.03;m2.rotation.y=s.ry+Math.PI;scene.add(m2);T.dobj.push(m2);}
        else if(s.k==='warn'){pb.add(GC6,0x8a8f94,s.x,g+1.05,s.z,0,0.08,2.1,0.08);const m=new THREE.Mesh(new THREE.PlaneGeometry(0.95,0.95),tm('w_'+s.sym,warn(s.sym),256,256,true));m.position.set(s.x,g+2.25,s.z);m.rotation.y=s.ry;scene.add(m);T.dobj.push(m);
          const b=new THREE.Mesh(new THREE.CircleGeometry(0.5,3),new THREE.MeshStandardMaterial({color:0x9aa0a6}));b.position.set(s.x-Math.sin(s.ry)*0.01,g+2.2,s.z-Math.cos(s.ry)*0.01);b.rotation.set(0,s.ry+Math.PI,Math.PI/2);scene.add(b);T.dobj.push(b);}
        else if(s.k==='bill'){const c=Math.cos(s.ry),sn=Math.sin(s.ry);[-1.8,1.8].forEach(o=>pb.add(GB,0x5c5f63,s.x+c*o,g+1.6,s.z-sn*o,s.ry,0.18,3.2,0.18));pb.add(GB,0x3a3c3f,s.x,g+4.3,s.z,s.ry,5.4,2.7,0.18);
          [[s.ad,0.1],[s.ad2,-0.1]].forEach(([ad,o],q)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(5.2,2.5),MT['ad'+ad]||(MT['ad'+ad]=new THREE.MeshStandardMaterial({map:adTex(ad),roughness:0.7})));m.position.set(s.x+sn*o,g+4.3,s.z+c*o);m.rotation.y=s.ry+(q?Math.PI:0);scene.add(m);T.dobj.push(m);});
          addSeg(T,s.x+c*-1.9,s.z-sn*-1.9,s.x+c*1.9,s.z-sn*1.9);}}}
    // ---------- città: cassonetti della differenziata, fermate del bus, panchine, fioriere, motorini ----------
    const BIN=[0x2f7d32,0x1f5fae,0xe5c021,0x6d6f72,0x6b4a2b],VESPA=[0x9fd3c7,0xd8342c,0xf2efe6,0x2a2d31,0xf0c419];
    NW.BST=NW.BST||new Map();const BST=NW.BST;
    function* city(T,pb){const l=segT.get(T.key);if(!l)return;let nb=0,nbus=0,__t=performance.now();
      for(let q=0;q<l.length;q+=2){if(performance.now()-__t>3){yield;__t=performance.now();}const R=NW.roads[l[q]],i=l[q+1];if(!NW.swRoad(R))continue;const C=NW.cityAt(R.X[i],R.Z[i]);if(!C)continue;const a=R.cum[i],b=R.cum[i+1],L=b-a;if(L<2)continue;
        const tx=(R.X[i+1]-R.X[i])/L,tz=(R.Z[i+1]-R.Z[i])/L,nx=-tz,nz=tx,ry=Math.atan2(-tz,tx);
        for(let s=Math.ceil((a+14.5)/87)*87-14.5;s<b&&nb<26;s+=87){const t=(s-a)/L,x=R.X[i]+tx*(s-a),z=R.Z[i]+tz*(s-a),h=R.Hh[i]+(R.Hh[i+1]-R.Hh[i])*t+NW.SWH;if(NW.nearJ(x,z,14))continue;
          const sd=hsh(l[q],(s|0))<0.5?1:-1,off=R.w/2+0.75,n=3+((hsh(s|0,l[q])*3)|0);nb++;
          for(let k=0;k<n;k++){const o=(k-(n-1)/2)*1.55,bx=x+nx*sd*off+tx*o,bz=z+nz*sd*off+tz*o,col=BIN[(k+(s|0))%5],big=col===0x6d6f72||col===0x6b4a2b;
            // cassonetti: oggetti leggeri che l'auto sposta (campana del vetro ~120 kg, cassonetti 50-90 kg pieni a metà)
            if(col===0x2f7d32)loose(T,pb,bx,bz,h,0.55,120,()=>{pb.add(GC,col,bx,h+0.65,bz,0,1.1,1.3,1.1);pb.add(GS,col,bx,h+1.3,bz,0,1.1,0.6,1.1);});
            else loose(T,pb,bx,bz,h,0.6,big?90:55,()=>{pb.add(GB,col,bx,h+0.62,bz,ry,1.4,1.24,big?1.05:0.9);pb.add(GB,0x2a2b2d,bx,h+1.28,bz,ry,1.45,0.08,big?1.1:0.95);[-0.5,0.5].forEach(w=>pb.add(GC6,0x111111,bx+tx*w,h+0.08,bz+tz*w,0,0.16,0.16,0.16,Math.PI/2));},true);}
          if(hsh(s|0,7)<0.3)for(let k=0;k<2+((hsh(s|0,9)*3)|0);k++){const gx=x+nx*sd*(off+0.9)+tx*(k*0.5-1),gz=z+nz*sd*(off+0.9)+tz*(k*0.4);loose(T,pb,gx,gz,h,0.3,6,()=>pb.add(GI,0x1b1c1e,gx,h+0.28,gz,k,0.6,0.55,0.55));}}
        // cestini dei rifiuti sul bordo del marciapiede: puliti e curati in centro, sempre più pieni e con sporcizia per terra in periferia e nelle zone industriali
        for(let s=Math.ceil((a+30)/61)*61-30;s<b;s+=61){{const d=((s+14.5)%87+87)%87;if(d<7||d>80)continue;}const t=(s-a)/L,x=R.X[i]+tx*(s-a),z=R.Z[i]+tz*(s-a);if(NW.nearJ(x,z,12))continue;
          const sd=hsh(l[q],(s|0)+5)<0.5?1:-1,bx=x+nx*sd*(R.w/2+0.4),bz=z+nz*sd*(R.w/2+0.4),h=R.Hh[i]+(R.Hh[i+1]-R.Hh[i])*t+NW.SWH,fr=Math.hypot(x-C.wx,z-C.wz)/(C.r1||800),ind=C.st==='industria'||smogK(x,z)<0.97;
          const dirt=Math.max(0,Math.min(1,Math.max(0,fr-0.3)*1.3+(ind?0.45:0)+(hsh(s|0,l[q]+3)-0.5)*0.3)),ctr=fr<0.3,col=ctr?0x26282a:dirt>0.5?0x5b6a4f:0x2f5a36,sd2=s|0;
          // (v255) il cestino si può urtare e far volare (prima era fisso)
          loose(T,pb,bx,bz,h,0.35,18,()=>{pb.add(GC,0x55595d,bx,h+0.5,bz,0,0.07,1.0,0.07);pb.add(GC,col,bx,h+0.72,bz,0,0.56,0.7,0.56);pb.add(GC,ctr?0x8a7a52:0x4a4e52,bx,h+1.09,bz,0,0.6,0.05,0.6);
          if(dirt>0.4&&hsh(sd2,11)<dirt)pb.add(GI,dirt>0.75?0x3a3c3e:0x18191a,bx,h+1.22,bz,sd2,0.62,0.42,0.6);});
          const nl=Math.round(dirt*dirt*9);for(let k=0;k<nl;k++){const a2=hsh(sd2+k,17)*6.283,rr=0.35+hsh(k,sd2)*1.6,lx=bx+Math.cos(a2)*rr,lz=bz+Math.sin(a2)*rr,lc=[0xe9e6df,0xd23a2a,0x2f6fb5,0xf0d040,0x9bc4d8,0x8a6a48][(k+sd2)%6];
            if(k%3===0)pb.add(GC,lc,lx,h+0.035,lz,a2,0.07,0.12,0.07,Math.PI/2);else pb.add(GB,lc,lx,h+0.008,lz,a2,0.12+hsh(k,3)*0.2,0.012,0.09+hsh(k,5)*0.15);}
          if(dirt>0.8&&hsh(sd2,23)<0.5)pb.add(GI,0x161718,bx+nx*sd*0.5+tx*0.6,h+0.22,bz+nz*sd*0.5+tz*0.6,sd2+1,0.7,0.5,0.6);}
        // cantiere stradale (pacchetto HD): transenne sul marciapiede, coni lungo il bordo, cartello di lavori in corso prima
        if(HDX&&HDX.roadProp&&L>8&&R.c>=2&&R.c<=7&&!R.t&&!R.b&&hsh(l[q],i+77)<0.007){const s0=a+L*0.5,x=R.X[i]+tx*(s0-a),z=R.Z[i]+tz*(s0-a),h=R.Hh[i]+(R.Hh[i+1]-R.Hh[i])*((s0-a)/L);
          if(!NW.nearJ(x,z,22)){(window.__rw=window.__rw||[]).push([x,z,tx,tz]);const sd=hsh(l[q],i+78)<0.5?1:-1,ed=R.w/2,put=(k,j,px,pz,py,r)=>{const g=HDX.roadProp(k,j);if(!g)return null;g.position.set(px,py,pz);g.rotation.y=r;scene.add(g);T.dobj.push(g);return g;};
            for(let k=0;k<5;k++){const o=k*2.1-4.2,px=x+tx*o+nx*sd*(ed+0.9),pz=z+tz*o+nz*sd*(ed+0.9);put(k%2?'barrB':'barrA',k,px,pz,h+NW.SWH,ry);addSeg(T,px-tx,pz-tz,px+tx,pz+tz);}
            for(let k=0;k<7;k++){const o=k*1.8-6,px=x+tx*o+nx*sd*(ed-0.45),pz=z+tz*o+nz*sd*(ed-0.45);put('cone',k%3,px,pz,h+0.02,k);}
            const dir=sd>0?-1:1,wx=x+tx*dir*14+nx*sd*(ed+0.7),wz=z+tz*dir*14+nz*sd*(ed+0.7);put('works',0,wx,wz,h+NW.SWH,Math.atan2(-tz*dir,tx*dir)-Math.PI/2);}}
        // fermata del bus sulle strade principali
        const SL=(()=>{const r=[];for(let s0=Math.ceil((a+40)/330)*330-40;s0<b;s0+=330)r.push(s0);if(L>=45&&NW.cityAt(R.X[i],R.Z[i])&&hsh(l[q],i+311)<0.4)r.push(a+L/2);return r;})();   /* in città anche a metà isolato */
        if(R.c<=5||(R.c<=7&&SL.length&&NW.cityAt(R.X[i],R.Z[i])))for(const s of SL){if(nbus>=6)break;const t=(s-a)/L,x=R.X[i]+tx*(s-a),z=R.Z[i]+tz*(s-a),h=R.Hh[i]+(R.Hh[i+1]-R.Hh[i])*t+NW.SWH;if(NW.nearJ(x,z,25))continue;nbus++;
          const sd=((s/330)|0)%2?1:-1,off=R.w/2+2.6,bx=x+nx*sd*off,bz=z+nz*sd*off,ry2=ry;
          let stO;{const ri=l[q];let A=BST.get(ri);if(!A)BST.set(ri,A=[]);stO=A.find(o=>Math.abs(o.s-s)<1);if(!stO)A.push(stO={s,x:bx,z:bz});stO.peds=[];stO.h=h;}
          // chi aspetta l'autobus (pacchetto HD)
          if(HDX&&HDX.person&&!ULTRA){const np=(hsh(s|0,l[q]+5)*3.4)|0;for(let k=0;k<np;k++){const o=(k-(np-1)/2)*0.95+(hsh(k,s|0)-0.5)*0.4,dd=0.1+hsh(k+3,s|0)*1.0,px=bx+tx*(o+2.6)-nx*sd*dd,pz=bz+tz*(o+2.6)-nz*sd*dd;
            const m=HDX.person((hsh(s|0,k+l[q])*8)|0);m.position.set(px,h,pz);m.rotation.y=Math.atan2(-nx*sd,-nz*sd)+(hsh(k,9)-0.5)*1.4;scene.add(m);T.dobj.push(m);if(m.userData.mixer)anims.push({m,T});stO.peds.push(m);}}/* pensilina aperta verso la strada: tetto, montanti, vetro solo dietro e un po' sui lati, panca contro il fondo */
            pb.add(GB,0x3d4f63,bx,h+2.5,bz,ry2,3.6,0.08,1.7);[[-1.7,0.75],[1.7,0.75],[-1.7,-0.75],[1.7,-0.75]].forEach(([o,v])=>pb.add(GB,0x3d4f63,bx+tx*o+nx*sd*v,h+1.25,bz+tz*o+nz*sd*v,ry2,0.07,2.5,0.07));pb.add(GB,0x3d4f63,bx+nx*sd*0.75,h+0.08,bz+nz*sd*0.75,ry2,3.4,0.12,0.06);
            pb.add(GB,0x7a5a3a,bx+nx*sd*0.45,h+0.48,bz+nz*sd*0.45,ry2,2.6,0.08,0.4);pb.add(GB,0x2a2b2d,bx+nx*sd*0.45,h+0.24,bz+nz*sd*0.45,ry2,2.4,0.44,0.05);
            {const gm=MT.shelterGlass||(MT.shelterGlass=new THREE.MeshStandardMaterial({color:0xcfe4ee,transparent:true,opacity:0.28,roughness:0.08,metalness:0.1,side:THREE.DoubleSide,depthWrite:false}));
             const bk=new THREE.Mesh(new THREE.PlaneGeometry(3.3,2.2),gm);bk.position.set(bx+nx*sd*0.74,h+1.3,bz+nz*sd*0.74);bk.rotation.y=Math.atan2(nx*sd,nz*sd);scene.add(bk);T.dobj.push(bk);
             [-1.7,1.7].forEach(o=>{const sp=new THREE.Mesh(new THREE.PlaneGeometry(0.8,2.2),gm);sp.position.set(bx+tx*o+nx*sd*0.35,h+1.3,bz+tz*o+nz*sd*0.35);sp.rotation.y=Math.atan2(tx,tz);scene.add(sp);T.dobj.push(sp);});}
          pb.add(GC6,0x8a8f94,bx+tx*2.3+nx*sd*0.6,h+1.4,bz+tz*2.3+nz*sd*0.6,0,0.07,2.8,0.07);
          const sg=new THREE.Mesh(new THREE.CircleGeometry(0.32,16),tm('bus',(g,w,h)=>{g.fillStyle='#f2c400';g.beginPath();g.arc(w/2,h/2,w/2-2,0,7);g.fill();g.fillStyle='#103a7a';g.font='bold 80px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('BUS',w/2,h/2+4);}));
          sg.position.set(bx+tx*2.3+nx*sd*0.6,h+2.75,bz+tz*2.3+nz*sd*0.6);sg.rotation.y=Math.atan2(-nx*sd,-nz*sd);scene.add(sg);T.dobj.push(sg);
          {const sb=sg.clone();sb.rotation.y+=Math.PI;sb.position.addScaledVector(new THREE.Vector3(nx*sd,0,nz*sd),0.01);scene.add(sb);T.dobj.push(sb);}
          addSeg(T,bx-tx*1.8+nx*sd*0.8,bz-tz*1.8+nz*sd*0.8,bx+tx*1.8+nx*sd*0.8,bz+tz*1.8+nz*sd*0.8);}
        // parcheggi a pagamento (strisce blu) lungo i viali larghi di città, con auto in sosta
        if(R.c>=4&&R.c<=7&&R.w>=9&&L>=40&&!R.t&&!R.b&&NW.cityAt(R.X[i],R.Z[i])&&hsh(l[q],i+501)<0.4){const sd=hsh(l[q],i+502)<0.5?1:-1,off=R.w/2-1.15,hh0=R.Hh[i];
          for(let s=a+14;s<b-14;s+=5.6){const t=(s-a)/L,x=R.X[i]+tx*(s-a)+nx*sd*off,z=R.Z[i]+tz*(s-a)+nz*sd*off,h=R.Hh[i]+(R.Hh[i+1]-R.Hh[i])*t;if(NW.nearJ(x,z,16))continue;
            // art. 149 del Regolamento: stalli blu a pagamento, gialli riservati (qui carico e scarico merci: due stalli ogni tanto, con la scritta)
            const yel=(((s-a-14)/5.6|0)%10===4||((s-a-14)/5.6|0)%10===5)&&hsh(l[q],i+503)<0.7,col=yel?0xf2c21b:0x1f5fd0;
            {const r=Math.atan2(-tz,tx),hx=nx*sd*1.05,hz=nz*sd*1.05;pb.add(GB,col,x+hx,h+0.03,z+hz,r,5.4,0.012,0.12);pb.add(GB,col,x-hx,h+0.03,z-hz,r,5.4,0.012,0.12);pb.add(GB,col,x+tx*2.7,h+0.03,z+tz*2.7,r,0.12,0.012,2.1);
              if(yel){for(let d=-1.8;d<=1.8;d+=0.9)pb.add(GB,col,x+tx*d,h+0.03,z+tz*d,r+0.8,1.9,0.012,0.1);}}
            if(yel?hsh((s*3)|0,l[q]+9)<0.3*LIGK:hsh((s*3)|0,l[q])<0.6*LIGK){const k=yel?'daily':hsh((s*5)|0,l[q]+1)<0.12?'daily':randType(),c=makeCar(k,randColor(),false);c.position.set(x,h,z);c.rotation.y=Math.atan2(-tz,tx)+(hsh((s*7)|0,3)<0.5?0:Math.PI);scene.add(c);T.dobj.push(c);
              const TT=TYPES[k],ex=tx*TT.L/2,ez=tz*TT.L/2;addSeg(T,x-ex,z-ez,x+ex,z+ez);}}
          {const s=a+L/2,x=R.X[i]+tx*(s-a)+nx*sd*(R.w/2+0.5),z=R.Z[i]+tz*(s-a)+nz*sd*(R.w/2+0.5),hb=R.Hh[i]+NW.SWH,r=Math.atan2(-tz,tx);pb.add(GB,0x8a8d90,x,hb+1.2,z,r,0.07,2.4,0.07);pb.add(GB,0x1f5fd0,x,hb+2.3,z,r,0.05,0.6,0.6);pb.add(GB,0xffffff,x+nx*sd*0.03,hb+2.3,z+nz*sd*0.03,r,0.04,0.36,0.08);}}
        // controviali: parcheggi a pettine (spina a 60°) sul lato destro, auto col muso verso il marciapiede
        if(R.ref==='CV'&&!R.t&&!R.b){const ca=0.5,sa=0.866,dx=tx*ca+nx*sa,dz=tz*ca+nz*sa,ryC=Math.atan2(-dz,dx),dep=4.6,ofs=R.w/2-dep/2;
          for(let s=Math.ceil(a/2.9)*2.9;s<b;s+=2.9){const t=(s-a)/L,x=R.X[i]+tx*(s-a)+nx*ofs,z=R.Z[i]+tz*(s-a)+nz*ofs,h=R.Hh[i]+(R.Hh[i+1]-R.Hh[i])*t;if(NW.nearJ(x,z,13))continue;
            {const lx=x-tx*1.45,lz=z-tz*1.45;pb.add(GB,0x1f5fd0,lx,h+0.03,lz,ryC,dep/sa,0.012,0.12);}   // stalli a pettine a pagamento: strisce blu
            if(hsh((s*3)|0,l[q]+7)<0.68*LIGK){const k=hsh((s*5)|0,l[q]+2)<0.1?'daily':randType();if(/bus|zil|camion/.test(k))continue;const c=makeCar(k,randColor(),false);c.position.set(x,h,z);c.rotation.y=ryC;scene.add(c);T.dobj.push(c);
              const TT=TYPES[k],ex=dx*TT.L/2,ez=dz*TT.L/2;addSeg(T,x-ex,z-ez,x+ex,z+ez);}}}
        // motorini parcheggiati e fioriere
        if(false){const s=a+L*0.5,x=R.X[i]+tx*(s-a),z=R.Z[i]+tz*(s-a),h=R.Hh[i]+(R.Hh[i+1]-R.Hh[i])*0.5+NW.SWH,sd=hsh(i,l[q])<0.5?1:-1,off=R.w/2+0.9;if(!NW.nearJ(x,z,12))
          for(let k=0;k<2+((hsh(i,3)*3)|0);k++){const vx=x+nx*sd*off+tx*(k*0.9),vz=z+nz*sd*off+tz*(k*0.9),c=VESPA[(i+k)%5],r2=ry+Math.PI/2+0.3;
            pb.add(GB,c,vx,h+0.55,vz,r2,1.2,0.35,0.42);pb.add(GB,c,vx+Math.cos(r2)*0.45,h+0.75,vz-Math.sin(r2)*0.45,r2,0.18,0.7,0.5);pb.add(GB,0x222222,vx-Math.cos(r2)*0.2,h+0.8,vz+Math.sin(r2)*0.2,r2,0.6,0.1,0.3);
            [0.48,-0.45].forEach(o=>pb.add(GC,0x151515,vx+Math.cos(r2)*o,h+0.24,vz-Math.sin(r2)*o,r2,0.46,0.12,0.46,Math.PI/2));}}
        if(C.st==='arte'||C.st==='terme'||C.st==='capitale'?hsh(l[q],i+1)<0.12:hsh(l[q],i+1)<0.05){const s=a+L*0.3,x=R.X[i]+tx*(s-a),z=R.Z[i]+tz*(s-a),h=R.Hh[i]+NW.SWH,sd=-1,off=R.w/2+1.2;if(!NW.nearJ(x,z,12)){
          const px=x+nx*sd*off+tx*2.2,pz=z+nz*sd*off+tz*2.2;loose(T,pb,px,pz,h,0.9,35,()=>{pb.add(GB,0x7a5a3a,px,h+0.45,pz,ry,1.8,0.08,0.45);pb.add(GB,0x7a5a3a,px-nx*sd*0.2,h+0.75,pz-nz*sd*0.2,ry,1.8,0.45,0.06);[-0.75,0.75].forEach(w=>pb.add(GB,0x2a2b2d,px+tx*w,h+0.22,pz+tz*w,ry,0.06,0.44,0.4));});}}}}
    // ---------- zone industriali degradate ----------
    const FIRE=[];const fireTex=canvasTex(64,(g,n)=>{const gr=g.createRadialGradient(32,40,2,32,36,30);gr.addColorStop(0,'rgba(255,240,170,1)');gr.addColorStop(0.35,'rgba(255,140,30,0.9)');gr.addColorStop(1,'rgba(200,40,0,0)');g.fillStyle=gr;g.fillRect(0,0,n,n);});
    function mergeQuads(L){const P=[],N=[],U=[];L.forEach(g=>{const q=g.toNonIndexed();P.push(...q.attributes.position.array);N.push(...q.attributes.normal.array);U.push(...q.attributes.uv.array);});const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));return g;}
    function grim(T,pb){const x0=T.i*TS,z0=T.j*TS;const GQ=new Map(),gq=(gi,x,y,z,ry,w,h)=>{const g=new THREE.PlaneGeometry(w,h);g.rotateY(ry);g.translate(x-x0,y,z-z0);if(!GQ.has(gi))GQ.set(gi,[]);GQ.get(gi).push(g);};
      try{grim2(T,pb,gq);}finally{GQ.forEach((L,gi)=>{const m=new THREE.Mesh(mergeQuads(L),grafM(gi));m.position.set(x0,0,z0);m.receiveShadow=true;scene.add(m);T.dobj.push(m);});}}
    function grim2(T,pb,gq){const x0=T.i*TS,z0=T.j*TS;const Z=rough().filter(S=>S.x+S.r*1.3>x0&&S.x-S.r*1.3<x0+TS&&S.z+S.r*1.3>z0&&S.z-S.r*1.3<z0+TS);if(!Z.length)return;
      const inZ=(x,z)=>Z.some(S=>Math.hypot(x-S.x,z-S.z)<S.r*1.25);
      // graffiti sui muri dei capannoni
      const bl=bldT.get(T.key)||[];let ng=0;for(const bi of bl){if(ng>45)break;const b=NW.J.blds[bi],ring=b[3],n=ring.length/2;if(n<3||!inZ(ring[0],ring[1]))continue;let cx=0,cz=0;for(let q=0;q<n;q++){cx+=ring[q*2];cz+=ring[q*2+1];}cx/=n;cz/=n;
        for(let q=0;q<n&&ng<48;q++){const ax=ring[q*2],az=ring[q*2+1],bx=ring[(q+1)%n*2],bz=ring[(q+1)%n*2+1],L=Math.hypot(bx-ax,bz-az);if(L<5||rx(T,bi*11+q)>0.75)continue;
          let nx=(bz-az)/L,nz=-(bx-ax)/L;const mx=(ax+bx)/2,mz=(az+bz)/2;if((mx-cx)*nx+(mz-cz)*nz<0){nx=-nx;nz=-nz;}const w=Math.min(L-1,7),gi=(bi*3+q+SESS)%GRAF.length;
          gq(gi,mx+nx*0.07,gH(mx+nx*0.5,mz+nz*0.5)+1.35,mz+nz*0.07,Math.atan2(nx,nz),w,w/2.6);ng++;}}
      // macerie, falò nei bidoni, auto bruciate, gomme, pallet, carrelli, figure losche, cani randagi
      const BB=bl.map(bi=>{const r=NW.J.blds[bi][3];let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let q=0;q<r.length;q+=2){a=Math.min(a,r[q]);b=Math.max(b,r[q]);c=Math.min(c,r[q+1]);d=Math.max(d,r[q+1]);}return[a-3,b+3,c-3,d+3,r];});
      const inB=(x,z)=>BB.some(([a,b,c,d,r])=>{if(x<a||x>b||z<c||z>d)return false;let ins=false;for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){const xi=r[i],zi=r[i+1],xj=r[j],zj=r[j+1];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)ins=!ins;}return ins||(x>a+3&&x<b-3&&z>c+3&&z<d-3&&false);});
      // sporcizia diffusa: macchie d'olio, cartacce, lattine
      for(let k=0;k<160;k++){const x=x0+rx(T,k*3+900)*TS,z=z0+rx(T,k*3+901)*TS;if(!inZ(x,z)||inB(x,z))continue;const g=gH(x,z),r=rx(T,k*3+902);
        if(r<0.4)pb.add(GC,[0x2b2926,0x34312c,0x1f1e1c][k%3],x,g+0.025,z,r*9,1.5+r*3,0.02,1+r*2);else pb.add(GB,[0xe8e4dc,0xb0302a,0x3a6aa8,0xd8c040,0x777777][k%5],x,g+0.04,z,r*20,0.25,0.04,0.18);}
      let nf=0;for(let k=0;k<120;k++){const x=x0+rx(T,k*5+1)*TS,z=z0+rx(T,k*5+2)*TS;if(!inZ(x,z)||inB(x,z)||inB(x+3,z)||inB(x-3,z)||inB(x,z+3)||inB(x,z-3))continue;let ok=true;for(const q of NW.near(x,z,5))if(q.R.c<10){ok=false;break;}if(!ok)continue;
        if(segQ(x,z).some(s=>{const dx=s[2]-s[0],dz=s[3]-s[1],L2=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-s[0])*dx+(z-s[1])*dz)/L2));return Math.hypot(x-s[0]-dx*t,z-s[1]-dz*t)<3;}))continue;
        const g=gH(x,z),r=rx(T,k*5+3),ry=rx(T,k*5+4)*6.28;
        if(!ULTRA&&r<0.16&&(T.__wr=(T.__wr||0))<4){// carcassa d'auto abbandonata: un modello vero, arrugginito, sporco, gomme a terra
          T.__wr++;const kt=randType(),m=makeCar(/bus/.test(kt)?'utilitaria':kt,0x777777,false);m.userData.nolod=1;const burnt=hsh(k,77)<0.4,rust=new THREE.Color([0x6a3a22,0x5a4a3a,0x3a3430,0x7a5a3a][(k*3)%4]);
          m.traverse(o=>{if(!o.isMesh||!o.material)return;const M=(Array.isArray(o.material)?o.material:[o.material]).map(mt=>{const c=mt.clone();if(c.color){if(c.transparent||c.opacity<1){c.color.setHex(burnt?0x0a0a0a:0x2a2e30);c.opacity=burnt?1:0.85;}else c.color.lerp(burnt?new THREE.Color(0x141210):rust,burnt?0.85:0.55).multiplyScalar(0.8);}
            if('metalness' in c){c.metalness=0.1;c.roughness=1;}if(c.emissive)c.emissive.setHex(0);c.envMapIntensity=0.2;return c;});o.material=Array.isArray(o.material)?M:M[0];});
          const gm=(()=>{const S=10,ax=Math.floor(x/S)*S,az=Math.floor(z/S)*S,u=(x-ax)/S,v=(z-az)/S,h=(a,b)=>gH(a,b);return (h(ax,az)*(1-u)+h(ax+S,az)*u)*(1-v)+(h(ax,az+S)*(1-u)+h(ax+S,az+S)*u)*v;})();m.position.set(x,Math.min(g,gm)-0.35,z);m.rotation.set((hsh(k,5)-0.5)*0.06,ry,(hsh(k,6)-0.5)*0.08,'YXZ');scene.add(m);T.dobj.push(m);
          const c=Math.cos(ry),s=Math.sin(ry),P=[[-2,-0.85],[2,-0.85],[2,0.85],[-2,0.85]].map(([a,b])=>[x+a*c+b*s,z-a*s+b*c]);for(let q=0;q<4;q++)addSeg(T,P[q][0],P[q][1],P[(q+1)%4][0],P[(q+1)%4][1]);}
        else if(r<0.3&&nf<1){// bidone con falò e figure intorno
          nf++;pb.add(GC,0x5a3a26,x,g+0.45,z,0,0.6,0.9,0.6);pb.add(GT,0x4a2a16,x,g+0.6,z,0,0.82,0.8,0.82,Math.PI/2);const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:fireTex,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));sp.position.set(x,g+1.2,z);sp.scale.set(1,1.4,1);scene.add(sp);T.dobj.push(sp);FIRE.push({sp,T,y:g+1.2,ph:k});
          const np=2+((rx(T,k+90)*2)|0);for(let q=0;q<np;q++){const a=q/np*6.28+r*9,hx=x+Math.cos(a)*1.2,hz=z+Math.sin(a)*1.2,h=makeHuman(rx(T,q+k)<0.25?'woman':'man');h.traverse(o=>{if(o.isMesh&&o.material&&o.material.color){o.material=o.material.clone();o.material.color.multiplyScalar(0.55);}});
            flat(T,h,hx,gH(hx,hz),hz,Math.atan2(-(z-hz),x-hx));}addSeg(T,x-0.4,z,x+0.4,z);}
        else if(r<0.45){// mucchio di sacchi e rifiuti
          for(let q=0;q<7;q++)pb.add(GI,[0x1b1c1e,0x22301f,0x3a3a3a,0x5a4a32][q%4],x+(rx(T,k+q)-0.5)*2.4,g+0.25+(q%3)*0.15,z+(rx(T,k+q+7)-0.5)*2.4,q,0.6+q%3*0.15,0.5,0.6);pb.add(GB,0x7a6a55,x+0.9,g+0.1,z-0.4,ry,0.9,0.18,0.6);}
        else if(r<0.58){// pila di gomme
          {const nq=4+(k%3);loose(T,pb,x,z,g,0.5,9*nq,()=>{for(let q=0;q<nq;q++)pb.add(GT,0x141414,x+((q%2)*0.15),g+0.15+q*0.27,z,q*0.3,1.1,1.1,1.1,Math.PI/2);});}}
        else if(r<0.7){// pallet accatastati e un carrello della spesa
          for(let q=0;q<3;q++)pb.add(GB,0x9a7a52,x,g+0.07+q*0.15,z,ry+q*0.1,1.2,0.12,0.8);pb.add(GB,0x9aa0a6,x+1.6,g+0.75,z+0.4,ry+0.7,0.9,0.5,0.55);[[-0.35,-0.2],[0.35,-0.2],[-0.35,0.2],[0.35,0.2]].forEach(([a,b])=>pb.add(GC6,0x333333,x+1.6+a,g+0.08,z+0.4+b,0,0.1,0.12,0.1));}
        else if(r<0.8){// recinzione sfondata
          const c=Math.cos(ry),s=Math.sin(ry);for(let q=0;q<4;q++){const px=x+c*q*2.2,pz=z-s*q*2.2;pb.add(GC6,0x6a6e72,px,g+1,pz,0,0.07,2,0.07,q===2?0.35:0,q===3?-0.25:0);}pb.add(GB,0x8a9096,x+c*2.2,g+1.1,z-s*2.2,ry,6.6,1.8,0.02,0,0.08);}
        else if(r<0.88){// cani randagi
          for(let q=0;q<1+((rx(T,k+44)*3)|0);q++){const d=makeDog(),dx=x+(q-1)*1.4,dz=z+(rx(T,q+k)-0.5)*2;flat(T,d,dx,gH(dx,dz),dz,rx(T,k+q*3)*6.28);}}
        else{// macchia d'olio e muretto con graffito
          const w=new THREE.Mesh(new THREE.BoxGeometry(6,2.2,0.3),am(0x8a867e));w.position.set(x,g+1.1,z);w.rotation.y=ry;w.castShadow=w.receiveShadow=true;scene.add(w);T.dobj.push(w);
          [1,-1].forEach(sd=>gq((k+(sd>0?0:5)+SESS)%GRAF.length,x+Math.sin(ry)*0.16*sd,g+1.15,z+Math.cos(ry)*0.16*sd,ry+(sd>0?0:Math.PI),5.6,2.1));
          const c=Math.cos(ry),s=Math.sin(ry);addSeg(T,x-c*3,z+s*3,x+c*3,z-s*3);}}
      street(T,pb,Z,inZ,bl);}
    // vita di strada nei quartieri difficili: muri dipinti, marciapiedi sporchi, auto parcheggiate a casaccio, capannelli di gente, bidoni in fiamme la notte
    function street(T,pb,Z,inZ,bl){const x0=T.i*TS,z0=T.j*TS;
      let nm=0;for(const bi of bl){if(nm>=6)break;const b=NW.J.blds[bi],h=b[0],ring=b[3],n=ring.length/2;if(n<3||h<10||b[4]===1||((b[7]||0)&16)||!inZ(ring[0],ring[1])||rx(T,bi*7+5)>0.55)continue;
        let cx=0,cz=0;for(let q=0;q<n;q++){cx+=ring[q*2];cz+=ring[q*2+1];}cx/=n;cz/=n;let best=-1,bl0=1e9;
        for(let q=0;q<n;q++){const ax=ring[q*2],az=ring[q*2+1],bx=ring[(q+1)%n*2],bz=ring[(q+1)%n*2+1],L=Math.hypot(bx-ax,bz-az);if(L<7||L>=bl0)continue;let nx=(bz-az)/L,nz=-(bx-ax)/L;const mx=(ax+bx)/2,mz=(az+bz)/2;if((mx-cx)*nx+(mz-cz)*nz<0){nx=-nx;nz=-nz;}
          NW.yh=NaN;if(NW.roadAt(mx+nx*7,mz+nz*7,7)){bl0=L;best=q;}}if(best<0)continue;   /* solo muri che danno sulla strada, non quelli in comune col palazzo accanto */
        const q=best,ax=ring[q*2],az=ring[q*2+1],bx=ring[(q+1)%n*2],bz=ring[(q+1)%n*2+1],L=bl0;let nx=(bz-az)/L,nz=-(bx-ax)/L;const mx=(ax+bx)/2,mz=(az+bz)/2;if((mx-cx)*nx+(mz-cz)*nz<0){nx=-nx;nz=-nz;}
        if(L>16)continue;const w=L-0.04,g=gH(mx+nx*0.6,mz+nz*0.6),hh=b[2]+h-g-0.15;if(hh<6)continue;   /* tutta la parete, come un muro cieco dipinto */
        plane(T,muralM((bi+SESS)%MUR),mx+nx*0.09,g+hh/2,mz+nz*0.09,Math.atan2(nx,nz),w,hh);nm++;}
      // manifesti strappati incollati uno sull'altro ai piani bassi
      let np=0;for(const bi of bl){if(np>=10)break;const b=NW.J.blds[bi],ring=b[3],n=ring.length/2;if(n<3||b[4]===1||!inZ(ring[0],ring[1]))continue;let cx=0,cz=0;for(let q=0;q<n;q++){cx+=ring[q*2];cz+=ring[q*2+1];}cx/=n;cz/=n;
        for(let q=0;q<n&&np<10;q++){if(rx(T,bi*13+q+700)>0.45)continue;const ax=ring[q*2],az=ring[q*2+1],bx=ring[(q+1)%n*2],bz=ring[(q+1)%n*2+1],L=Math.hypot(bx-ax,bz-az);if(L<6)continue;let nx=(bz-az)/L,nz=-(bx-ax)/L;const mx0=(ax+bx)/2,mz0=(az+bz)/2;if((mx0-cx)*nx+(mz0-cz)*nz<0){nx=-nx;nz=-nz;}
          NW.yh=NaN;if(!NW.roadAt(mx0+nx*7,mz0+nz*7,7))continue;const o=(rx(T,bi+q+710)-0.5)*(L-5),mx=mx0+(bx-ax)/L*o,mz=mz0+(bz-az)/L*o,w=2.5+rx(T,bi+q+720)*2.5,g=gH(mx+nx*0.6,mz+nz*0.6);
          plane(T,tornM((bi+q)%4),mx+nx*0.11,g+2.4,mz+nz*0.11,Math.atan2(nx,nz),w,w*0.55);np++;}}
      const l=segT.get(T.key);if(!l)return;let ncar=0,ngr=0,nbin=0,ndu=0;
      for(let q=0;q<l.length;q+=2){const R=NW.roads[l[q]],i=l[q+1];if(!NW.swRoad(R)||R.t||R.b)continue;const a=R.cum[i],L=R.cum[i+1]-a;if(L<8)continue;
        const tx=(R.X[i+1]-R.X[i])/L,tz=(R.Z[i+1]-R.Z[i])/L,nx=-tz,nz=tx,ry=Math.atan2(-tz,tx);
        for(let s0=2;s0<L-2;s0+=7){const x=R.X[i]+tx*s0,z=R.Z[i]+tz*s0;if(!inZ(x,z))continue;const hs=R.Hh[i]+(R.Hh[i+1]-R.Hh[i])*s0/L+NW.SWH,k=l[q]*31+i*7+s0,r=hsh(k,T.i),sd=hsh(k,T.j)<0.5?1:-1;
          // sporcizia: macchie, cartacce, lattine, foglie
          for(let u=0;u<3;u++){const o=R.w/2+0.5+hsh(k+u,9)*(NW.SWW-1),px=x+nx*sd*o+tx*(u-1)*1.7,pz=z+nz*sd*o+tz*(u-1)*1.7,v=hsh(k+u,11);
            if(v<0.35)pb.add(GC,[0x3a3733,0x2b2926,0x4a4237][u],px,hs+0.012,pz,v*9,0.8+v*2.4,0.01,0.6+v*1.5);else pb.add(GB,[0xe8e4dc,0xb0302a,0x3a6aa8,0xd8c040,0x7a6a3a][(k+u)%5],px,hs+0.03,pz,v*20,0.22,0.04,0.16);}
          if(NW.nearJ(x,z,14))continue;
          if(!ULTRA&&r<0.07&&ncar<3){// auto lasciata di traverso, mezza sul marciapiede
            const kk=randType(),c=makeCar(kk,randColor(),false),o=R.w/2+0.2,px=x+nx*sd*o,pz=z+nz*sd*o,a2=ry+(sd>0?0.32:-0.32)+(hsh(k,4)<0.5?0:Math.PI);
            c.position.set(px,hs-NW.SWH*0.5,pz);c.rotation.set(sd*0.05,a2,0,'YXZ');scene.add(c);T.dobj.push(c);ncar++;
            const TT=TYPES[kk]||TYPES.volvo,cc=Math.cos(a2),ss=Math.sin(a2),hl=TT.L/2,hw=TT.W/2,P=[[-hl,-hw],[hl,-hw],[hl,hw],[-hl,hw]].map(([a3,b3])=>[px+a3*cc+b3*ss,pz-a3*ss+b3*cc]);for(let u=0;u<4;u++)addSeg(T,P[u][0],P[u][1],P[(u+1)%4][0],P[(u+1)%4][1]);}
          else if(r<0.12&&ngr<3){// capannello di tipi poco raccomandabili addossati al muro
            ngr++;const o=R.w/2+NW.SWW-0.55,np=2+((hsh(k,5)*2)|0);for(let u=0;u<np;u++){const px=x+nx*sd*o+tx*(u-np/2)*0.8,pz=z+nz*sd*o+tz*(u-np/2)*0.8,hm=makeHuman(hsh(k+u,6)<0.2?'woman':'man');
              hm.traverse(m=>{if(m.isMesh&&m.material&&m.material.color){m.material=m.material.clone();m.material.color.lerp(new THREE.Color([0x1c1c22,0x2a2f26,0x3a2a22][u%3]),0.6).multiplyScalar(0.7);}});flat(T,hm,px,hs,pz,ry+(sd>0?-Math.PI/2:Math.PI/2)+(u-1)*0.6);}}
          else if(r<0.15&&nbin<2){// bidone di latta: la notte ci bruciano dentro qualcosa
            nbin++;const o=R.w/2+NW.SWW-0.7,px=x+nx*sd*o,pz=z+nz*sd*o;pb.add(GC,0x5a3a26,px,hs+0.45,pz,0,0.6,0.9,0.6);pb.add(GT,0x4a2a16,px,hs+0.9,pz,0,0.62,0.6,0.62,Math.PI/2);
            const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:fireTex,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));sp.position.set(px,hs+1.3,pz);sp.scale.set(1,1.4,1);sp.visible=false;scene.add(sp);T.dobj.push(sp);FIRE.push({sp,T,y:hs+1.3,ph:k,nt:1});addSeg(T,px-0.35,pz,px+0.35,pz);}
          else if(r<0.17&&ndu<2){// cassonetto stracolmo
            ndu++;const o=R.w/2+0.9,px=x+nx*sd*o,pz=z+nz*sd*o;pb.add(GB,0x2f5a3a,px,hs+0.7,pz,ry,1.9,1.4,1.1);pb.add(GB,0x23432b,px,hs+1.44,pz,ry+0.05,1.9,0.08,1.1);for(let u=0;u<5;u++)pb.add(GI,[0x1b1c1e,0x22301f,0x3a3a3a][u%3],px+tx*(u-2)*0.5+nx*sd*0.7,hs+0.25,pz+tz*(u-2)*0.5+nz*sd*0.7,u,0.5,0.45,0.5);
            const cc=Math.cos(ry),ss=Math.sin(ry);addSeg(T,px-cc*1,pz+ss*1,px+cc*1,pz-ss*1);}}}}
    // ---------- campagna e montagna: greggi, cavalli, cervi, galline, balle di fieno, imprevisti sulle strade ----------
    function country(T,pb){const x0=T.i*TS,z0=T.j*TS;
      const spot=(k,cond)=>{for(let t=0;t<6;t++){const x=x0+rx(T,k*13+t)*TS,z=z0+rx(T,k*13+t+6)*TS;if(NW.cityAt(x,z)||NW.placeAt(x,z))continue;let ok=true;for(const q of NW.near(x,z,18))if(q.R.c<10){ok=false;break;}if(!ok)continue;
        const lk=NW.lakeAt(x,z),h=NW.Hg(x,z);if(lk&&h<NW.lakes[lk-1].lv+1)continue;if(h<4)continue;const sl=Math.abs(NW.Hg(x+6,z)-NW.Hg(x-6,z))/12+Math.abs(NW.Hg(x,z+6)-NW.Hg(x,z-6))/12;if(cond(h,sl,forestF(x,z,h,sl)))return{x,z,h};}return null;};
      let s;
      if(rx(T,1)<0.28&&(s=spot(1,(h,sl,ff)=>h>230&&h<900&&sl<0.3&&ff<0.25)))herd(T,'sheep',s.x,s.z,6+((rx(T,2)*8)|0),12);
      if(rx(T,3)<0.18&&(s=spot(2,(h,sl,ff)=>h>650&&sl<0.75&&ff<0.4)))herd(T,'goat',s.x,s.z,3+((rx(T,4)*5)|0),10);
      if(rx(T,5)<0.15&&(s=spot(3,(h,sl,ff)=>h>20&&h<600&&sl<0.12&&ff<0.15))){const n=2+((rx(T,6)*3)|0);for(let q=0;q<n;q++)herd(T,rx(T,q+7)<0.6?'horse':'horse2',s.x+q*3,s.z,1,14);
        // recinto del paddock
        const R=18;for(let q=0;q<24;q++){const a=q/24*6.28,px=s.x+Math.cos(a)*R,pz=s.z+Math.sin(a)*R,g=NW.Hg(px,pz);pb.add(GC6,0x8a6a44,px,g+0.6,pz,0,0.12,1.2,0.12);const a2=(q+0.5)/24*6.28,mx=s.x+Math.cos(a2)*R,mz=s.z+Math.sin(a2)*R;pb.add(GB,0xa07a50,mx,g+0.85,mz,-a2,0.06,0.08,R*0.27);pb.add(GB,0xa07a50,mx,g+0.45,mz,-a2,0.06,0.08,R*0.27);}}
      if(rx(T,8)<0.14&&(s=spot(4,(h,sl,ff)=>ff>0.25&&ff<0.65&&sl<0.4)))herd(T,'deer',s.x,s.z,1+((rx(T,9)*3)|0),16);
      if(rx(T,10)<0.12&&(s=spot(5,(h,sl,ff)=>h>20&&h<500&&sl<0.15&&ff<0.2))){herd(T,'chick',s.x,s.z,5+((rx(T,11)*7)|0),5);pb.add(GB,0x9a6a3e,s.x+4,NW.Hg(s.x+4,s.z)+0.9,s.z,0.3,2.2,1.8,1.6);pb.add(GB,0x7a3a22,s.x+4,NW.Hg(s.x+4,s.z)+1.95,s.z,0.3,2.5,0.25,1.9);}
      if(rx(T,12)<0.22&&(s=spot(6,(h,sl,ff)=>h>15&&h<400&&sl<0.08&&ff<0.1))){for(let q=0;q<5+((rx(T,13)*8)|0);q++){const bx=s.x+(rx(T,q+20)-0.5)*70,bz=s.z+(rx(T,q+40)-0.5)*70,g=NW.Hg(bx,bz);if(NW.near(bx,bz,6).some(o=>o.R.c<10))continue;
          if(q%2)pb.add(GC,0xd9b35a,bx,g+0.75,bz,rx(T,q)*3,1.5,1.25,1.5,Math.PI/2);else pb.add(GB,0xd9b35a,bx,g+0.45,bz,rx(T,q)*3,1.2,0.9,2.2);addSeg(T,bx-0.6,bz,bx+0.6,bz);}
        // trattore nel campo
        if(rx(T,14)<0.4){const tx=s.x+10,tz=s.z-8,g=NW.Hg(tx,tz),ry=rx(T,15)*6.28,c=Math.cos(ry),sn=Math.sin(ry);pb.add(GB,0x2f7d32,tx,g+1.1,tz,ry,2.4,0.9,1.2);pb.add(GB,0x2f7d32,tx-c*0.6,g+1.9,tz+sn*0.6,ry,1.1,1.3,1.1);pb.add(GB,0xbfd8e6,tx-c*0.6,g+1.95,tz+sn*0.6,ry,1.15,0.9,1.0);
          [[-0.9,1,1.5],[1.0,0.7,0.95]].forEach(([a,r2,wd])=>[1,-1].forEach(sd=>pb.add(GC,0x141414,tx+c*a+sn*sd*0.85,g+r2*0.75,tz-sn*a+c*sd*0.85,ry,r2*1.5,0.4,r2*1.5,Math.PI/2)));addSeg(T,tx-c*1.8,tz+sn*1.8,tx+c*1.8,tz-sn*1.8);}}
      // imprevisti lungo le statali: auto in panne, cantiere, bancarella della frutta
      const l=segT.get(T.key);if(!l)return;const ev=rx(T,30);if(ev>0.3)return;
      for(let q=0;q<l.length;q+=2){const R=NW.roads[l[q]],i=l[q+1];if(R.c<3||R.c>7||R.priv||R.t||R.b||NW.cityAt(R.X[i],R.Z[i]))continue;const a=R.cum[i],b=R.cum[i+1],L=b-a;if(L<25)continue;
        const tx=(R.X[i+1]-R.X[i])/L,tz=(R.Z[i+1]-R.Z[i])/L,nx=-tz,nz=tx,x=(R.X[i]+R.X[i+1])/2,z=(R.Z[i]+R.Z[i+1])/2,h=(R.Hh[i]+R.Hh[i+1])/2,ry=Math.atan2(-tz,tx),off=R.w/2+1.4;if(NW.nearJ(x,z,40))continue;
        const px=x+nx*off,pz=z+nz*off;if(Math.abs(NW.Hg(px,pz)-h)>1.2)continue;
        if(!ULTRA&&ev<0.1){// auto in panne con le quattro frecce e il triangolo
          const k=randType(),m=makeCar(k,randColor());m.userData.nolod=1;m.position.set(px,h,pz);m.rotation.y=ry;scene.add(m);T.dobj.push(m);FIRE.push({car:m,T});
          const tr=new THREE.Mesh(new THREE.ConeGeometry(0.35,0.55,3),am(0xd01818));tr.position.set(x+nx*(R.w/2-0.4)-tx*30,h+0.3,z+nz*(R.w/2-0.4)-tz*30);tr.rotation.y=ry;scene.add(tr);T.dobj.push(tr);
          const hx=px+nx*1.6-tx*1.2,hz=pz+nz*1.6-tz*1.2;flat(T,makeHuman(rx(T,33)<0.5?'woman':'man'),hx,gH(hx,hz),hz,Math.atan2(nz,-nx));
          const T2=TYPES[k]||TYPES.volvo,c=Math.cos(ry),s2=Math.sin(ry),hl=T2.L/2,hw=T2.W/2,P=[[-hl,-hw],[hl,-hw],[hl,hw],[-hl,hw]].map(([a2,b2])=>[px+a2*c+b2*s2,pz-a2*s2+b2*c]);for(let u=0;u<4;u++)addSeg(T,P[u][0],P[u][1],P[(u+1)%4][0],P[(u+1)%4][1]);}
        else if(ev<0.2){// cantiere sul ciglio: coni, transenne, cartello
          for(let k=0;k<8;k++){const cx=x+nx*(R.w/2+0.3)+tx*(k*3-12),cz=z+nz*(R.w/2+0.3)+tz*(k*3-12);pb.add(GCo,0xff6a00,cx,h+0.35,cz,0,0.4,0.7,0.4);pb.add(GC,0xffffff,cx,h+0.42,cz,0,0.27,0.1,0.27);}
          pb.add(GB,0xd8d8d8,px,h+0.9,pz,ry,4,0.3,0.1);pb.add(GB,0xd01818,px,h+0.9,pz,ry,1.2,0.32,0.11);pb.add(GB,0xe8c020,px+tx*3,h+0.6,pz+tz*3,ry,2.6,1.2,1.6);
          const sg=new THREE.Mesh(new THREE.PlaneGeometry(0.95,0.95),tm('w_work',warn('work'),256,256,true));sg.position.set(x+nx*(R.w/2+1)-tx*40,h+1.5,z+nz*(R.w/2+1)-tz*40);sg.rotation.y=Math.atan2(-tx,-tz);scene.add(sg);T.dobj.push(sg);pb.add(GC6,0x8a8f94,sg.position.x,h+0.7,sg.position.z,0,0.08,1.4,0.08);
          addSeg(T,px-tx*2,pz-tz*2,px+tx*4,pz+tz*4);}
        else{// bancarella di frutta e verdura
          const sx=px+nx*1.5,sz=pz+nz*1.5;pb.add(GB,0x8a5a32,sx,h+0.8,sz,ry,2.6,0.08,1.1);[-1.2,1.2].forEach(o=>pb.add(GB,0x6a4426,sx+tx*o,h+0.4,sz+tz*o,ry,0.08,0.8,1.0));
          [[0xd82a20,-0.9],[0xf2a020,-0.3],[0x7cc23a,0.3],[0xf2d43a,0.9]].forEach(([c,o])=>{pb.add(GB,0xb8915a,sx+tx*o,h+0.92,sz+tz*o,ry,0.55,0.18,0.8);for(let k=0;k<4;k++)pb.add(GS,c,sx+tx*(o+(k%2-0.5)*0.22),h+1.06,sz+tz*(o+(k%2-0.5)*0.22)+((k>>1)-0.5)*0.3,0,0.16,0.16,0.16);});
          pb.add(GC6,0xdddddd,sx,h+1.3,sz,0,0.05,2.6,0.05);pb.add(GCo,0xd82a20,sx,h+2.5,sz,0,3,0.5,3);
          const sg=new THREE.Mesh(new THREE.PlaneGeometry(1.6,0.5),tm('frutta',(g,w,h2)=>{g.fillStyle='#fff8e0';g.fillRect(0,0,w,h2);g.fillStyle='#1d6b2a';g.font='bold 54px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('FRUTTA FRESCA',w/2,h2/2);},512,160));
          sg.position.set(sx-nx*0.6,h+0.6,sz-nz*0.6);sg.rotation.y=Math.atan2(-nx,-nz);scene.add(sg);T.dobj.push(sg);const vx=sx+nx*0.9,vz=sz+nz*0.9;flat(T,makeHuman('oldm'),vx,gH(vx,vz),vz,Math.atan2(nz,-nx));
          addSeg(T,sx-tx*1.4,sz-tz*1.4,sx+tx*1.4,sz+tz*1.4);}
        break;}}
    // la costruzione è distribuita su più fotogrammi (una mattonella alla volta, a budget di tempo) per non dare scatti
    const Q=[];function tile(T){if(!Q.includes(T))Q.push(T);}
    // ---------- fuori città: centri commerciali col parcheggio, capannoni, cartelloni, cespugli ----------
    let MALLS=null;const MALLN=['IperValdo','Centro Le Querce','Galleria del Ponte','Valdovia Shopping','Il Mulino','Porta Nord','MegaStore Brenna','Le Fornaci'];
    function malls(){if(MALLS)return MALLS;MALLS=[];NW.cities.forEach((C,ci)=>{if(C.r1<800)return;const want=1;let got=0;   /* (v227) uno solo per città, molto grande */
      for(let t=0;t<1400&&got<want;t++){const a=hsh(ci,t+50)*6.28,d=C.r1*(0.45+0.75*hsh(t,ci+70)),x=C.wx+Math.cos(a)*d,z=C.wz+Math.sin(a)*d;
        let best=null;for(const q of NW.near(x,z,110))if(q.R.c>=2&&q.R.c<=6&&!q.R.t&&!q.R.b&&(!best||q.d<best.d))best=q;if(!best||best.d<85)continue;
        const R=best.R,i=best.i,L=Math.hypot(R.X[i+1]-R.X[i],R.Z[i+1]-R.Z[i])||1,tx=(R.X[i+1]-R.X[i])/L,tz=(R.Z[i+1]-R.Z[i])/L,u=Math.max(0,Math.min(L,(x-R.X[i])*tx+(z-R.Z[i])*tz)),qx=R.X[i]+tx*u,qz=R.Z[i]+tz*u;
        let nx=-tz,nz=tx;if((x-qx)*nx+(z-qz)*nz<0){nx=-nx;nz=-nz;}const cx=qx+nx*(R.w/2+92),cz=qz+nz*(R.w/2+92);let ok=true,hmin=1e9,hmax=-1e9;
        for(let a2=-1;a2<=1;a2+=0.25)for(let b2=-1;b2<=1;b2+=0.25){const px=cx+tx*a2*92+nx*b2*78,pz=cz+tz*a2*92+nz*b2*78;if(urbD(px,pz)<18||NW.lakeAt(px,pz)||NW.railNear(px,pz,12)||NW.near(px,pz,4).some(q=>q.R.c<10)){ok=false;break;}const h=NW.Hg(px,pz);hmin=Math.min(hmin,h);hmax=Math.max(hmax,h);}
        if(!ok||hmax-hmin>8||MALLS.some(M=>Math.hypot(M.x-cx,M.z-cz)<250))continue;MALLS.push({x:cx,z:cz,tx,tz,nx,nz,rw:R.w,big:1,y:(hmin+hmax)/2,n:MALLN[MALLS.length%MALLN.length],ci,k:MALLS.length});got++;}});return MALLS;}
    window.__malls=()=>malls();
    // ================= (v244) CORTINA EDILIZIA: niente più vuoti fra un palazzo e l'altro =================
    // Come nelle città e nei paesi veri (Torino, i borghi), lungo le vie i palazzi stanno uno attaccato all'altro sul filo del marciapiede.
    // Si cammina lungo ogni via di città, su tutti e due i lati: dove il fronte è libero per almeno 7 m (niente case, strade, piazze, landmark,
    // parcheggi, binari, acqua, centri commerciali) si costruisce un palazzo nuovo largo 8–16 m e profondo 9–14 m, con altezza, colore e tipo
    // di facciata presi dal vicino più prossimo. Dietro restano i cortili. Deterministico (stesso mondo, stesse case); va prima di tutto ciò che usa le case.
    if(!NW.J.__fill)try{NW.J.__fill=1;const t0=performance.now();malls();const FK='sim_fill2_'+[SEED,NW.J.blds.length,NW.roads.length,(NW.J.lms||[]).length,PIAZ.length,'v1'].join('_');let cached=null;try{cached=JSON.parse(localStorage.getItem(FK)||'null');}catch(e){}const MS=MALLS||[];const B=NW.J.blds,G=new Map(),gk=(i,j)=>i*100003+j,GC=40;
      const addG=(r,bi)=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let q=0;q<r.length;q+=2){a=Math.min(a,r[q]);b=Math.max(b,r[q]);c=Math.min(c,r[q+1]);d=Math.max(d,r[q+1]);}const e=[a,b,c,d,r,bi];for(let i=Math.floor(a/GC);i<=Math.floor(b/GC);i++)for(let j=Math.floor(c/GC);j<=Math.floor(d/GC);j++){const k=gk(i,j);let l=G.get(k);if(!l)G.set(k,l=[]);l.push(e);}};
      B.forEach((b,bi)=>{if(b[3]&&b[3].length>=6)addG(b[3],bi);});
      const inBl=(x,z,m)=>{const l=G.get(gk(Math.floor(x/GC),Math.floor(z/GC)));if(!l)return -1;for(const[a,b,c,d,r,bi]of l){if(x<a-m||x>b+m||z<c-m||z>d+m)continue;if(m>0)return bi;let ins=false;const n=r.length/2;for(let i=0,j=n-1;i<n;j=i++){const xi=r[i*2],zi=r[i*2+1],xj=r[j*2],zj=r[j*2+1];if((zi>z)!=(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)ins=!ins;}if(ins)return bi;}return -1;};
      const nearBi=(x,z)=>{let best=-1,bd=1e9;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const l=G.get(gk(Math.floor(x/GC)+a,Math.floor(z/GC)+b));if(l)for(const[a2,b2,c2,d2,r,bi]of l){const cx=(a2+b2)/2,cz=(c2+d2)/2,dd=Math.hypot(cx-x,cz-z);if(dd<bd&&B[bi][4]!==1&&B[bi][0]<40){bd=dd;best=bi;}}}return bd<60?best:-1;};
      const AR=(NW.J.areas||[]).map(a=>a[1]).filter(r=>r&&r.length>=6),inAr=(x,z)=>AR.some(r=>{const n=r.length/2;let ins=false;for(let i=0,j=n-1;i<n;j=i++){const xi=r[i*2],zi=r[i*2+1],xj=r[j*2],zj=r[j*2+1];if((zi>z)!=(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)ins=!ins;}return ins;});
      const LMQ=(NW.J.lms||[]).filter(l=>typeof l[1]==='number').map(l=>[l[1],l[2],l[0]==='church'?Math.max(l[4]||10,l[5]||10)*0.7+4:14]);
      const bad=(x,z)=>{if(inBl(x,z,0.6)>=0)return true;NW.yh=NaN;if(!NW.free(x,z,0.3,{bld:false}))return true;
        if(inPiaz(x,z,3)||NW.lakeAt(x,z)||NW.railNear(x,z,11))return true;if(LMQ.some(([a,b,r])=>Math.abs(a-x)<r&&Math.abs(b-z)<r&&Math.hypot(a-x,b-z)<r))return true;
        if(MS.some(M=>Math.abs(x-M.x)<130&&Math.abs(z-M.z)<130))return true;if(inAr(x,z))return true;return false;};
      let added=0;
      if(cached){cached.forEach(b=>NW.J.blds.push(b));added=cached.length;}else NW.roads.forEach((R,ri)=>{if(R.b||R.t||R.priv||R.c<2||R.c>7||R.w>18)return;const tot=R.cum[R.N-1];const off=R.w/2+(NW.swRoad(R)?NW.SWW:1.2)+0.5;
        for(const sd of[1,-1]){let run=[];const flush=()=>{if(run.length>=4){// lotti consecutivi lungo il fronte libero
              let k=0;while(k<run.length-3){const wl=Math.min(run.length-k,4+((hsh(ri*7+k,sd>0?5:9)*5)|0));if(wl<4)break;const a=run[k],b=run[k+wl-1];
                const fx=b.x-a.x,fz=b.z-a.z,fl=Math.hypot(fx,fz);if(fl<6){k+=wl;continue;}const ux=fx/fl,uz=fz/fl,nx=a.nx,nz=a.nz;
                let D=12+hsh(ri+k,sd+31)*7;for(;D>=7;D-=1){let ok=true;for(const f of[0,0.5,1])for(const dd of[D*0.5,D]){const x=a.x+fx*f+nx*dd,z=a.z+fz*f+nz*dd;if(bad(x,z)){ok=false;break;}}if(ok)break;}
                if(D<7){k+=wl;continue;}
                const p0=[a.x-ux*0.4,a.z-uz*0.4],p1=[b.x+ux*0.4,b.z+uz*0.4],p2=[p1[0]+nx*D,p1[1]+nz*D],p3=[p0[0]+nx*D,p0[1]+nz*D],ring=[...p0,...p1,...p2,...p3];
                const hs=[p0,p1,p2,p3].map(p=>NW.Hg(p[0],p[1]));if(Math.max(...hs)-Math.min(...hs)>3.5){k+=wl;continue;}if(railHit(ring)){k+=wl;continue;}   // (v255) mai sopra la ferrovia
                const ref=nearBi((a.x+b.x)/2+nx*D/2,(a.z+b.z)/2+nz*D/2),rb=ref>=0?B[ref]:null,C=NW.cityAt(a.x,a.z);
                let h=rb?rb[0]*(0.85+0.3*hsh(ri,k+77)):(C&&C.r1>800?14:8)+hsh(ri,k)*6;h=Math.max(6.5,Math.min(h,28));
                const nb=[h,rb?rb[1]:0xd9c49a,Math.min(...hs)-0.3,ring,0,null,0,rb&&rb[7]!=null?rb[7]:0,rb?(rb[8]||1):1];B.push(nb);addG(ring,B.length-1);added++;k+=wl;}}run=[];};
          for(let s=4;s<tot-4;s+=2){let i=0;while(i<R.N-2&&R.cum[i+1]<s)i++;const L=R.cum[i+1]-R.cum[i]||1,t=(s-R.cum[i])/L,tx=(R.X[i+1]-R.X[i])/L,tz=(R.Z[i+1]-R.Z[i])/L,nx=-tz*sd,nz=tx*sd;
            const cx=R.X[i]+(R.X[i+1]-R.X[i])*t,cz=R.Z[i]+(R.Z[i+1]-R.Z[i])*t,x=cx+nx*off,z=cz+nz*off;
            const C=NW.cityAt(x,z);if(!C||NW.nearJ(cx,cz,3+R.w/2)||bad(x+nx*1.5,z+nz*1.5)||bad(x+nx*5,z+nz*5)){flush();continue;}
            if(run.length&&Math.hypot(run[run.length-1].x-x,run[run.length-1].z-z)>3){flush();}run.push({x,z,nx,nz});}
          flush();}});
      NW.yh=NaN;console.log('cortina: palazzi aggiunti',added,Math.round(performance.now()-t0),'ms',cached?'(dalla cache)':'');
      if(!cached)try{for(let k=0;k<localStorage.length;k++){const kk=localStorage.key(k);if(kk&&kk.startsWith('sim_fill_')&&kk!==FK)localStorage.removeItem(kk);}localStorage.setItem(FK,JSON.stringify(B.slice(B.length-added).map(b=>[Math.round(b[0]*10)/10,b[1],Math.round(b[2]*100)/100,b[3].map(v=>Math.round(v*100)/100),0,null,0,b[7],b[8]])));}catch(e){}
      // le case nuove vanno nelle mattonelle e nelle cache costruite prima
      for(let bi=B.length-added;bi<B.length;bi++){const b=B[bi],k=tk(Math.floor(b[3][0]/TS),Math.floor(b[3][1]/TS));let l=bldT.get(k);if(!l)bldT.set(k,l=[]);l.push(bi);}
      URB=null;BGR=null;if(window.__simb)window.__simb.grid=null;}catch(e){console.warn('cortina',e);}
    // ospedali nelle città grandi, caserme dei vigili del fuoco nelle zone industriali
    let CIV=null;function civic(){if(CIV)return CIV;CIV=[];const plot=(cx0,cz0,rmin,rmax,seed,half,type,name,ci,ud0)=>{for(let t=0;t<500;t++){const a=hsh(seed,t+11)*6.28,d=rmin+(rmax-rmin)*hsh(t,seed+3),x=cx0+Math.cos(a)*d,z=cz0+Math.sin(a)*d;
        let best=null;for(const q of NW.near(x,z,60))if(q.R.c>=2&&q.R.c<=7&&!q.R.t&&!q.R.b&&(!best||q.d<best.d))best=q;if(!best||best.d<half+6)continue;
        const R=best.R,i=best.i,L=Math.hypot(R.X[i+1]-R.X[i],R.Z[i+1]-R.Z[i])||1,tx=(R.X[i+1]-R.X[i])/L,tz=(R.Z[i+1]-R.Z[i])/L,u=Math.max(0,Math.min(L,(x-R.X[i])*tx+(z-R.Z[i])*tz)),qx=R.X[i]+tx*u,qz=R.Z[i]+tz*u;
        let nx=-tz,nz=tx;if((x-qx)*nx+(z-qz)*nz<0){nx=-nx;nz=-nz;}const cx=qx+nx*(R.w/2+(NW.swRoad(R)?NW.SWW:1)+half+1),cz=qz+nz*(R.w/2+(NW.swRoad(R)?NW.SWW:1)+half+1);let ok=true,hmin=1e9,hmax=-1e9;
        for(let a2=-1;a2<=1;a2+=0.5)for(let b2=-1;b2<=1;b2+=0.5){const px=cx+tx*a2*half+nx*b2*half,pz=cz+tz*a2*half+nz*b2*half;if(urbD(px,pz)<(ud0||18)||NW.lakeAt(px,pz)||NW.near(px,pz,3).some(q=>q.R.c<10)){ok=false;break;}const h=NW.Hg(px,pz);hmin=Math.min(hmin,h);hmax=Math.max(hmax,h);}
        if(!ok||hmax-hmin>3||malls().some(M=>Math.hypot(M.x-cx,M.z-cz)<175)||CIV.some(M=>Math.hypot(M.x-cx,M.z-cz)<150))continue;CIV.push({type,x:cx,z:cz,tx,tz,nx,nz,y:(hmin+hmax)/2,n:name,ci});return true;}return false;};
      NW.cities.forEach((C,ci)=>{if(C.r1>=800&&!plot(C.wx,C.wz,C.r1*0.3,C.r1*0.85,ci*7+1,30,'hosp','Ospedale '+C.n,ci,14))plot(C.wx,C.wz,C.r1*0.5,C.r1*1.15,ci*7+2,30,'hosp','Ospedale '+C.n,ci,10);});
      LMX.smog.forEach((S,i)=>{plot(S.x,S.z,S.r*0.2,S.r*1.3,i*5+3,18,'vvf','Vigili del Fuoco',i,9);});
      NW.cities.forEach((C,ci)=>{if(C.st==='industria'&&!CIV.some(M=>M.type==='vvf'&&Math.hypot(M.x-C.wx,M.z-C.wz)<C.r1*1.5))plot(C.wx,C.wz,C.r1*0.3,C.r1*1.1,ci*3+9,18,'vvf','Vigili del Fuoco',ci,9);});return CIV;}
    function civicBuild(T,pb){const x0=T.i*TS,z0=T.j*TS;for(const M of civic()){if(M.x<x0||M.x>=x0+TS||M.z<z0||M.z>=z0+TS)continue;const{x,z,tx,tz,nx,nz,y}=M,ry=Math.atan2(-tz,tx),P=(a,b)=>[x+tx*a+nx*b,z+tz*a+nz*b],face=Math.atan2(-nx,-nz);
      const box=(a,b,w,d)=>{const c=Math.cos(ry),s2=Math.sin(ry),Q=[[a-w/2,b-d/2],[a+w/2,b-d/2],[a+w/2,b+d/2],[a-w/2,b+d/2]].map(([u,v])=>P(u,v));for(let q=0;q<4;q++)addSeg(T,Q[q][0],Q[q][1],Q[(q+1)%4][0],Q[(q+1)%4][1]);};
      const half=M.type==='hosp'?30:18,sl=new THREE.Mesh(new THREE.BoxGeometry(half*2,1.6,half*2),am(0x4a4c4f));sl.position.set(x,y-0.68,z);sl.rotation.y=ry;sl.receiveShadow=true;scene.add(sl);T.dobj.push(sl);
      if(M.type==='hosp'){
        const[bx,bz]=P(0,10);pb.add(GB,0xeef0ee,bx,y+9,bz,ry,52,18,26);for(let f=0;f<4;f++){pb.add(GB,0x5a8aa0,bx,y+3.2+f*4.2,bz,ry,48,1.5,26.3);pb.add(GB,0x5a8aa0,bx,y+3.2+f*4.2,bz,ry,52.3,1.5,22);}pb.add(GB,0x2a8a6a,bx,y+18.3,bz,ry,52.4,0.6,26.4);box(0,10,52,26);
        pb.add(GB,0xffffff,bx+nx*2,y+18.7,bz+nz*2,ry,10,0.08,10);pb.add(GB,0xd02020,bx+nx*2,y+18.76,bz+nz*2,ry,1.2,0.04,6);pb.add(GB,0xd02020,bx+nx*2,y+18.76,bz+nz*2,ry,6,0.04,1.2);   /* eliporto */
        const[ex,ez]=P(-14,-4.5);pb.add(GB,0xd8d8d8,ex,y+4,ez,ry,12,0.4,6);[-5.6,5.6].forEach(o=>pb.add(GB,0x9a9a9a,ex+tx*o-nx*2.6,y+2,ez+tz*o-nz*2.6,ry,0.3,4,0.3));pb.add(GB,0xd02020,ex-nx*2.9,y+4.5,ez-nz*2.9,ry,12,0.6,0.3);
        plane(T,tm('psoc',(g,w,h)=>{g.fillStyle='#d02020';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font='bold 74px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('PRONTO SOCCORSO',w/2,h/2);},1024,128),ex-nx*3.07,y+4.5,ez-nz*3.07,face,11.5,0.55);
        plane(T,tm('osp'+M.n,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#d02020';g.fillRect(30,40,40,120);g.fillRect(-10+0,80,120,40);g.fillStyle='#1d3a6a';g.font='bold 86px Arial';g.textAlign='left';g.textBaseline='middle';g.fillText(M.n.toUpperCase(),150,100);},1600,200),bx-nx*13.1,y+16.5,bz-nz*13.1,face,24,3);
        for(let k=0;k<(ULTRA?0:3);k++){const[ax,az]=P(-22+k*4.2,-7),a=makeCar('amb',0xffffff,false);a.position.set(ax,y+0.12,az);a.rotation.y=ry+Math.PI/2;scene.add(a);T.dobj.push(a);box(-22+k*4.2,-7,2.4,5.2);}
        for(let k=0;k<(ULTRA?0:8);k++){const[ax,az]=P(4+k*2.7,-9),c=makeCar(randType(),randColor(),false);if(hsh(k,M.ci)<0.6){c.position.set(ax,y+0.12,az);c.rotation.y=ry+Math.PI/2+(k%2?Math.PI:0);scene.add(c);T.dobj.push(c);}}}
      else{
        const[bx,bz]=P(0,6);pb.add(GB,0xa8442e,bx,y+4.5,bz,ry,30,9,14);pb.add(GB,0x7a2c1c,bx,y+9.2,bz,ry,30.6,0.5,14.6);box(0,6,30,14);
        for(let k=0;k<3;k++){const a=-9+k*9,[gx,gz]=P(a,-1.05),open=k===1;pb.add(GB,open?0x151515:0xc81e1e,gx,y+2.4,gz,ry,6.4,4.8,0.12);if(!open)for(let l=0;l<6;l++)pb.add(GB,0xa01818,gx-nx*0.07,y+0.6+l*0.75,gz-nz*0.07,ry,6.4,0.06,0.04);}
        {const[tx2,tz2]=P(16,10);pb.add(GB,0xa8442e,tx2,y+8,tz2,ry,4,16,4);pb.add(GB,0x7a2c1c,tx2,y+16.3,tz2,ry,4.6,0.6,4.6);box(16,10,4,4);}
        plane(T,tm('vvf',(g,w,h)=>{g.fillStyle='#b81c1c';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font='bold 80px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('VIGILI DEL FUOCO',w/2,h/2);},1024,128),bx-nx*7.08,y+7.3,bz-nz*7.08,face,16,1.9);
        if(!ULTRA){const[ax,az]=P(0,2),f=makeCar('fire',0xffffff,false);f.position.set(ax,y+0.12,az);f.rotation.y=ry-Math.PI/2;scene.add(f);T.dobj.push(f);}
        {const[ax,az]=P(-9,-5),f=makeCar('fire',0xffffff,false);f.position.set(ax,y+0.12,az);f.rotation.y=ry-Math.PI/2;scene.add(f);T.dobj.push(f);box(-9,-5,2.2,5.2);}}}}
    const adTex=i=>tex('ad'+i,(g,w,h)=>{const A=[['PASTA RINALDI','dal 1921','#c8102e','#fff4d6'],['MOBILI FERRO','Tutto -40%','#1d3557','#f1faee'],['BANCA DI VALDOVIA','Il tuo futuro, adesso','#0b6e4f','#ffffff'],['GELATI POLO','Buono come una volta','#ff7aa2','#fff8e8'],['AUTO BERTONE','Nuova Lince da 12.900','#222','#ffcc00'],['RADIO VALDORNA','98.4 FM','#5f0f40','#fb8b24'],['ACQUA FONTE ALTA','Leggera per natura','#0077b6','#e0fbfc'],['IPERVALDO','Uscita 3 - aperto la domenica','#e63946','#ffffff']][i%8];
      g.fillStyle=A[3];g.fillRect(0,0,w,h);g.fillStyle=A[2];g.fillRect(0,0,w*0.36,h);g.beginPath();g.arc(w*0.36,h/2,h*0.7,-1.6,1.6);g.fill();g.fillStyle=A[3];g.beginPath();g.arc(w*0.17,h/2,h*0.28,0,7);g.fill();
      g.fillStyle=A[2];g.font='900 '+(h*0.2|0)+'px Oswald, Impact, sans-serif';g.textAlign='left';g.textBaseline='middle';let fs=h*0.2;while(g.measureText(A[0]).width>w*0.5&&fs>20){fs-=4;g.font='900 '+(fs|0)+'px Oswald, Impact, sans-serif';}g.fillText(A[0],w*0.47,h*0.42);
      g.fillStyle='#333';g.font='italic '+(h*0.09|0)+'px Georgia, serif';g.fillText(A[1],w*0.47,h*0.66);},1024,384);
    const adM=i=>MT['ad'+i]||(MT['ad'+i]=new THREE.MeshStandardMaterial({map:adTex(i),roughness:0.7}));
    // ---------- facciate dei centri commerciali: quattro architetture diverse, insegne in stili diversi, muri vissuti, manifesti delle offerte ----------
    const grimeDraw=(g,w,h,o)=>{o=o||{};
      // schizzi di sporco dal basso, colature sotto il cornicione, macchie, pannelli rifatti
      {const gr=g.createLinearGradient(0,h,0,h*0.78);gr.addColorStop(0,'rgba(55,48,40,.55)');gr.addColorStop(1,'rgba(55,48,40,0)');g.fillStyle=gr;g.fillRect(0,h*0.78,w,h*0.22);}
      for(let i=0;i<w/6;i++){const x=Math.random()*w,y0=(o.top||0)*h,l=h*(0.08+Math.random()*0.45),gr=g.createLinearGradient(0,y0,0,y0+l);gr.addColorStop(0,`rgba(45,40,34,${0.08+Math.random()*0.22})`);gr.addColorStop(1,'rgba(45,40,34,0)');g.fillStyle=gr;g.fillRect(x,y0,1+Math.random()*4,l);}
      for(let i=0;i<w/60;i++){const x=Math.random()*w,y=Math.random()*h,r=10+Math.random()*50,gr=g.createRadialGradient(x,y,1,x,y,r);gr.addColorStop(0,`rgba(${o.rust&&Math.random()<0.5?'120,60,25':'70,62,52'},${0.1+Math.random()*0.15})`);gr.addColorStop(1,'rgba(70,62,52,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r);}
      if(o.peel)for(let i=0;i<w/140;i++){const x=Math.random()*w,y=h*(0.3+Math.random()*0.6),R=4+Math.random()*12;g.fillStyle='rgba(150,145,135,.9)';g.beginPath();for(let k=0;k<12;k++){const a=k/12*6.283,rr=R*(0.5+Math.random()*0.7);g.lineTo(x+Math.cos(a)*rr*1.6,y+Math.sin(a)*rr);}g.closePath();g.fill();g.strokeStyle='rgba(40,35,30,.35)';g.lineWidth=1;g.stroke();}};
    const POSTER=[['SOTTOCOSTO','tutto il mese','#e30613','#ffdd00','#fff'],['-50%','sulla seconda confezione','#ffdd00','#e30613','#1a1a1a'],['3x2','pasta, sughi e conserve','#0a58a8','#ffffff','#ffdd00'],['0,99 €','banane · al kg','#2e8b3a','#fff6d0','#fff'],
      ['PREZZI BLOCCATI','fino al 31 gennaio','#1a1a1a','#ffcc00','#ffcc00'],['APERTI LA DOMENICA','8:00 – 21:00','#f07d00','#ffffff','#fff'],['VOLANTINO','le offerte della settimana','#c8102e','#ffffff','#fff'],['-30%','su tutto il fai da te','#ffcc00','#1d4f91','#1d4f91']];
    const posterM=i=>tm('poster'+i,(g,w,h)=>{const A=POSTER[i%POSTER.length];g.fillStyle=A[2];g.fillRect(0,0,w,h);g.fillStyle=A[3];g.beginPath();g.moveTo(0,h*0.72);g.lineTo(w,h*0.55);g.lineTo(w,h);g.lineTo(0,h);g.fill();
      g.fillStyle=A[4];g.textAlign='left';g.textBaseline='middle';let fs=h*0.42;g.font='900 '+fs+'px Oswald, Impact, sans-serif';while(g.measureText(A[0]).width>w*0.62&&fs>30){fs-=4;g.font='900 '+fs+'px Oswald, Impact, sans-serif';}g.fillText(A[0],w*0.05,h*0.33);
      g.fillStyle=A[2];g.font='bold '+(h*0.1|0)+'px Arial';g.fillText(A[1],w*0.05,h*0.85);
      for(let k=0;k<3;k++){const cx=w*(0.76+k*0.07),cy=h*(0.36+(k%2)*0.12),r=h*(0.15-k*0.02);g.fillStyle=['#f2c94c','#e8553a','#7cb342','#ffffff'][(i+k)%4];g.beginPath();g.arc(cx,cy,r,0,7);g.fill();g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.arc(cx-r*0.3,cy-r*0.3,r*0.35,0,7);g.fill();}
      g.fillStyle='rgba(255,255,255,.12)';g.fillRect(0,0,w,h*0.04);if(i%3===1){g.fillStyle='rgba(235,230,220,.95)';g.beginPath();g.moveTo(w,0);g.lineTo(w-h*0.18,0);g.lineTo(w,h*0.2);g.fill();}   /* angolo strappato */
      for(let k=0;k<200;k++){g.fillStyle=`rgba(255,255,255,${Math.random()*0.08})`;g.fillRect(Math.random()*w,Math.random()*h,3,3);}},640,320);
    const TEN=[['FARMACIA','#1a9a4a','#fff','cross'],['Ottica Vista','#ffffff','#1d4f91','it'],['BAR CENTRALE','#5a2d1a','#f3d9a0','sl'],['MODA FERRI','#111','#fff','sp'],['ElettroCasa','#ffde00','#d0021b','it'],['CALZATURE GEA','#7a1f3d','#fff','sl'],['Profumeria Iris','#f6e7f0','#7a2a6a','it'],['TELEFONIA +','#e4002b','#fff','sl']];
    const tenM=i=>tm('ten'+i,(g,w,h)=>{const A=TEN[i%TEN.length];g.fillStyle=A[1];g.fillRect(0,0,w,h);g.fillStyle=A[2];g.textAlign='center';g.textBaseline='middle';
      const f=A[3]==='it'?'italic bold '+(h*0.55|0)+'px Georgia, serif':A[3]==='sp'?'300 '+(h*0.5|0)+'px Arial':'bold '+(h*0.55|0)+'px Oswald, Arial';g.font=f;let t=A[0];if(A[3]==='sp')t=t.split('').join(' ');g.fillText(t,w/2+(A[3]==='cross'?h*0.35:0),h/2+2);
      if(A[3]==='cross'){g.fillRect(h*0.25,h*0.4,h*0.5,h*0.2);g.fillRect(h*0.4,h*0.25,h*0.2,h*0.5);}g.fillStyle='rgba(0,0,0,.15)';g.fillRect(0,h-6,w,6);},512,120);
    const BRC=['#c8102e','#0050aa','#1f4e9a','#2a9d4f'],ACC=['#ffd200','#ffe600','#ffda1a','#e8e8e8'];
    function mallBuild(T,pb,M,P,ry,y){const st=M.k%4,H=[10,7.5,13,11][st],face=Math.atan2(P(0,-1)[0]-P(0,0)[0],P(0,-1)[1]-P(0,0)[1]),brand=BRC[(M.k+(M.ci||0))%4],acc=ACC[st],bc=parseInt(brand.slice(1),16),[bx,bz]=P(0,22);
      const WC=[0xe4dccb,0xc9ccce,bc,0xd8d2c6][st];pb.add(GB,WC,bx,y+H/2,bz,ry,80,H,40);pb.add(GB,0x8a9096,bx,y+H+0.25,bz,ry,80.6,0.5,40.6);
      // impianti sul tetto
      for(let k=0;k<5;k++){const[ux,uz]=P(-30+k*14+hsh(k,M.k)*4,14+hsh(M.k,k)*20);pb.add(GB,0xb8bcc0,ux,y+H+1.1,uz,ry,3+hsh(k,7)*2,1.6,2.2);}
      // facciata: un solo disegno per tutti gli 80 metri, quindi nessuna ripetizione
      const fm=tm('mfac'+M.k,(g,w,h)=>{const px=w/80;
        if(st===0){g.fillStyle='#e6decd';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=px*2.5){g.fillStyle=`rgba(0,0,0,${0.05+Math.random()*0.05})`;g.fillRect(x,0,2,h);if(Math.random()<0.12){g.fillStyle='rgba(255,250,235,.25)';g.fillRect(x+2,h*0.25,px*2.5-2,h*0.75);}}
          g.fillStyle=brand;g.fillRect(0,0,w,h*0.24);g.fillStyle='rgba(255,255,255,.18)';g.fillRect(0,h*0.24,w,3);g.fillStyle='#8a7f70';g.fillRect(0,h*0.93,w,h*0.07);grimeDraw(g,w,h,{top:0.25,peel:1});}
        else if(st===1){g.fillStyle='#cfd2d4';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=px){g.fillStyle='rgba(0,0,0,.13)';g.fillRect(x,0,px*0.25,h);g.fillStyle='rgba(255,255,255,.25)';g.fillRect(x+px*0.3,0,px*0.15,h);}
          g.fillStyle='#2b2e31';g.fillRect(0,0,w,h*0.06);g.fillStyle=brand;g.fillRect(0,h*0.06,w,h*0.05);g.fillStyle=acc;g.fillRect(0,h*0.11,w,h*0.03);grimeDraw(g,w,h,{top:0.14,rust:1});}
        else if(st===2){g.fillStyle=brand;g.fillRect(0,0,w,h);for(let x=0;x<w;x+=px*0.6){g.fillStyle='rgba(0,0,0,.18)';g.fillRect(x,0,px*0.2,h);g.fillStyle='rgba(255,255,255,.1)';g.fillRect(x+px*0.25,0,px*0.1,h);}
          g.fillStyle=acc;g.fillRect(0,h*0.9,w,h*0.04);grimeDraw(g,w,h,{top:0,rust:1});}
        else{g.fillStyle='#d8d2c6';g.fillRect(0,h*0.35,w,h*0.65);g.fillStyle='#6c747b';g.fillRect(0,0,w,h*0.35);for(let x=0;x<w;x+=px*3){g.fillStyle='rgba(0,0,0,.12)';g.fillRect(x,0,2,h);}g.fillStyle=brand;g.fillRect(0,h*0.35,w,h*0.04);
          for(let x=px*4;x<w-px*4;x+=px*9){if(Math.abs(x-w/2)<px*12)continue;g.fillStyle='#3a4650';g.fillRect(x,h*0.5,px*6,h*0.38);g.fillStyle='rgba(150,190,210,.35)';g.fillRect(x+3,h*0.5+3,px*6-6,h*0.15);}grimeDraw(g,w,h,{top:0.39,peel:1});}},2048,Math.round(2048*H/80));
      {const[fx,fz]=P(0,1.94);plane(T,fm,fx,y+H/2,fz,face,80,H);}
      const sm=tm('mside'+st,(g,w,h)=>{const c=['#ddd5c4','#c6c9cb',brand,'#cfc9bd'][st];g.fillStyle=c;g.fillRect(0,0,w,h);for(let x=0;x<w;x+=w/40){g.fillStyle='rgba(0,0,0,.1)';g.fillRect(x,0,2,h);}grimeDraw(g,w,h,{top:0,rust:st!==0,peel:st===0||st===3});},1024,256);
      for(const sd of[-1,1]){const[sx,sz]=P(sd*40.06,22),[ax,az]=P(sd*41,22);plane(T,sm,sx,y+H/2,sz,Math.atan2(ax-sx,az-sz),40,H);}
      // insegna principale (tm 'mall'+nome resta per il totem all'ingresso del parcheggio)
      tm('mall'+M.n,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle=brand;g.font='900 120px Oswald, Impact, sans-serif';g.textAlign='center';g.textBaseline='middle';let fs=120;while(g.measureText(M.n).width>w*0.92){fs-=6;g.font='900 '+fs+'px Oswald, Impact, sans-serif';}g.fillText(M.n,w/2,h/2);},1024,192);
      const fit=(g,t,f,mw,fs)=>{g.font=f(fs);while(g.measureText(t).width>mw&&fs>20){fs-=4;g.font=f(fs);}return fs;};
      const posters=(list)=>list.forEach(([a,yy,w2,h2,i])=>{const[px2,pz2]=P(a,1.86);plane(T,posterM(i),px2,y+yy,pz2,face,w2,h2);});
      if(st===0){// ipermercato: portale ad arco nel colore dell'insegna, vetrata, manifesti ai lati
        for(const a of[-10,10]){const[qx,qz]=P(a,0.6);pb.add(GB,bc,qx,y+4.2,qz,ry,1.8,8.4,3.2);}
        {const[qx,qz]=P(0,0.6);pb.add(GB,bc,qx,y+8.9,qz,ry,22,1.8,3.4);pb.add(GB,0xf2f2f2,qx,y+8.0,qz,ry,18.2,0.25,3.0);const[gx,gz]=P(0,1.75);pb.add(GB,0x6f95ab,gx,y+3.6,gz,ry,18,7.2,0.3);for(let a=-8;a<=8;a+=4){const[mx,mz]=P(a,1.55);pb.add(GB,0x4a4f55,mx,y+3.6,mz,ry,0.15,7.2,0.12);}}
        const sg=tm('msg'+M.k,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#fff';const fs=fit(g,M.n,s2=>'900 '+s2+'px Oswald, Impact, sans-serif',w*0.95,h*0.82);g.textAlign='center';g.textBaseline='middle';g.fillStyle='rgba(0,0,0,.25)';g.fillText(M.n,w/2+4,h/2+5);g.fillStyle='#fff';g.fillText(M.n,w/2,h/2);g.fillStyle=acc;g.fillRect(w*0.2,h*0.9,w*0.6,h*0.07);},1024,160,1);
        {const[qx,qz]=P(0,-1.25);plane(T,sg,qx,y+9.0,qz,face,21,3.3);}
        posters([[-30,3.4,7,3.5,M.k],[-20,3.4,7,3.5,M.k+1],[20,3.4,7,3.5,M.k+2],[30,3.4,7,3.5,M.k+6]]);}
      else if(st===1){// discount: vetrina a nastro con i manifesti attaccati, pensilina, insegna quadrata sul tetto
        {const[qx,qz]=P(-12,1.85);pb.add(GB,0x5f7f90,qx,y+1.9,qz,ry,44,3.4,0.25);const[cx2,cz2]=P(-12,-0.6);pb.add(GB,0xe4e4e4,cx2,y+4.1,cz2,ry,46,0.35,5);for(let a=-34;a<=10;a+=11){const[mx,mz]=P(a,-2.8);pb.add(GB,0x8a9096,mx,y+2,mz,ry,0.2,4,0.2);}}
        for(let k=0;k<5;k++){const[qx,qz]=P(-30+k*9,1.68);plane(T,posterM(M.k+k),qx,y+2,qz,face,3.6,1.8);}
        const sq=tm('msq'+M.k,(g,w,h)=>{g.fillStyle=brand;g.fillRect(0,0,w,h);g.fillStyle=acc;g.beginPath();g.arc(w/2,h/2,w*0.42,0,7);g.fill();g.strokeStyle='#e30613';g.lineWidth=w*0.025;g.stroke();
          const ws=M.n.split(' ');g.fillStyle=brand;g.textAlign='center';g.textBaseline='middle';const fs=fit(g,ws.reduce((a,b)=>a.length>b.length?a:b),s2=>'900 '+s2+'px Arial Black, Arial',w*0.7,w*0.22);ws.forEach((t,i)=>g.fillText(t,w/2,h/2+(i-(ws.length-1)/2)*fs*1.05));},512,512);
        {const[qx,qz]=P(30,3);for(const o of[-2.2,2.2]){const[mx,mz]=P(30+o,3.3);pb.add(GB,0x55595e,mx,y+H+2.2,mz,ry,0.3,4.4,0.3);}plane(T,sq,qx,y+H+4.6,qz,face,6.5,6.5);const[bx2,bz2]=P(30,3.06);plane(T,sq,bx2,y+H+4.6,bz2,face+Math.PI,6.5,6.5);}}
      else if(st===2){// grande magazzino di bricolage o arredo: scatola colorata, ingresso sporgente, lettere giganti
        {const[qx,qz]=P(-22,-1);pb.add(GB,parseInt(acc.slice(1),16),qx,y+4.75,qz,ry,16,9.5,6);const[gx,gz]=P(-22,-4.05);pb.add(GB,0x6f95ab,gx,y+2.6,gz,ry,10,5.2,0.2);}
        const lt=tm('mlt'+M.k,(g,w,h)=>{g.clearRect(0,0,w,h);const fs=fit(g,M.n.toUpperCase(),s2=>'900 '+s2+'px Arial Black, Impact, sans-serif',w*0.97,h*0.85);g.textAlign='center';g.textBaseline='middle';g.lineWidth=h*0.05;g.strokeStyle='rgba(0,0,0,.35)';g.strokeText(M.n.toUpperCase(),w/2,h/2);g.fillStyle=acc;g.fillText(M.n.toUpperCase(),w/2,h/2);},2048,256,1);
        {const[qx,qz]=P(10,1.86);plane(T,lt,qx,y+H-3.2,qz,face,52,6.5);const[ex2,ez2]=P(-22,-4.1);plane(T,tm('mlt2'+M.k,(g,w,h)=>{g.fillStyle=brand;g.fillRect(0,0,w,h);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font='bold '+(h*0.5|0)+'px Arial';g.fillText('INGRESSO',w/2,h/2);},512,96),ex2,y+7.4,ez2,face,8,1.5);}
        posters([[0,3,7,3.5,7],[30,3,7,3.5,M.k+4]]);}
      else{// galleria: atrio di vetro più alto con il nome, file di insegne dei negozi
        {const[qx,qz]=P(0,0.5);pb.add(GB,0x86aabd,qx,y+8,qz,ry,18,16,5);pb.add(GB,0xdedede,qx,y+16.3,qz,ry,18.8,0.6,5.6);for(let a=-9;a<=9;a+=3){const[mx,mz]=P(a,-2.05);pb.add(GB,0xc8ccd0,mx,y+8,mz,ry,0.18,16,0.15);}for(let yy=4;yy<16;yy+=4){const[mx,mz]=P(0,-2.05);pb.add(GB,0xc8ccd0,mx,y+yy,mz,ry,18,0.15,0.15);}}
        const ms=tm('mgal'+M.k,(g,w,h)=>{g.fillStyle='#2b2e33';g.fillRect(0,0,w,h);g.fillStyle=brand;g.fillRect(h*0.25,h*0.25,h*0.5,h*0.5);g.fillStyle='#e8e4dc';g.textAlign='left';g.textBaseline='middle';const t=M.n.toUpperCase().split('').join(' ');fit(g,t,s2=>'300 '+s2+'px Arial',w-h*1.2,h*0.5);g.fillText(t,h*1.0,h/2+2);},1024,128);
        {const[qx,qz]=P(0,-2.15);plane(T,ms,qx,y+14,qz,face,16,2);}
        [-33,-24,-15,15,24,33].forEach((a,i)=>{const[qx,qz]=P(a,1.85);plane(T,tenM(M.k*3+i),qx,y+5.2,qz,face,7,1.6);});
        posters([[-28,1.9,3.2,1.6,M.k+3],[28,1.9,3.2,1.6,M.k+5]]);}}
    function fringe(T,pb){const x0=T.i*TS,z0=T.j*TS,C=NW.cities.find(c=>Math.hypot(c.wx-x0-TS/2,c.wz-z0-TS/2)<c.r1+350);if(!C||C.r1<450)return;
      // centri commerciali
      for(const M of malls()){if(M.big||M.x<x0||M.x>=x0+TS||M.z<z0||M.z>=z0+TS)continue;const{x,z,tx,tz,nx,nz,y}=M,ry=Math.atan2(-tz,tx),P=(a,b)=>[x+tx*a+nx*b,z+tz*a+nz*b];
        // piazzale: lastra intera tranne il varco della rampa dell'autorimessa interrata (v225: a 29,5…37,5, b −15…2)
        for(const[a0,a1,b0,b1]of[[-48,29.5,-45,45],[37.5,48,-45,45],[29.5,37.5,2,45],[29.5,37.5,-45,-15]]){const sl=new THREE.Mesh(new THREE.BoxGeometry(a1-a0,2,b1-b0),am(0x3a3c3f)),[px,pz]=P((a0+a1)/2,(b0+b1)/2);sl.position.set(px,y-0.85,pz);sl.rotation.y=ry;sl.receiveShadow=true;scene.add(sl);T.dobj.push(sl);}
        // edificio in fondo, parcheggio davanti verso la strada
        mallBuild(T,pb,M,P,ry,y);
        {const c=Math.cos(ry),s2=Math.sin(ry),Q=[[-40,2],[40,2],[40,42],[-40,42]].map(([a,b])=>P(a,b));for(let q=0;q<4;q++)addSeg(T,Q[q][0],Q[q][1],Q[(q+1)%4][0],Q[(q+1)%4][1],y-0.7,y+60);}   // muri del capannone: solo in superficie (sotto c'è l'autorimessa)
        // stalli, lampioni, carrelli e auto
        const rampZ=(a,b)=>a>26&&a<40&&b>-27&&b<3;
        let nc=0;for(let row=0;row<3;row++){const b=-8-row*11;for(let a=-38;a<=38;a+=3){if(rampZ(a,b))continue;const[px,pz]=P(a,b);pb.add(GB,0xe8e8e0,px,y+0.17,pz,ry,0.12,0.02,5);
            if(a<38&&hsh(a*7+row,M.k+3)<0.42&&nc<22){const[cx2,cz2]=P(a+1.5,b+(row%2?-2.4:2.4)),k0=randType(),k=/bus/.test(k0)?'utilitaria':k0,car=makeCar(k,randColor(),false);car.position.set(cx2,y+0.16,cz2);car.rotation.y=ry+Math.PI/2+(hsh(a,row)<0.5?0:Math.PI);scene.add(car);T.dobj.push(car);nc++;}}
          for(let a=-30;a<=30;a+=20){if(rampZ(a,b-5.5))continue;const[px,pz]=P(a,b-5.5);pb.add(GC6,0x6a6e72,px,y+4.2,pz,0,0.18,8.4,0.18);pb.add(GB,0xd8d8d8,px,y+8.4,pz,ry,1.4,0.2,0.5);}}
        for(let q=0;q<3;q++){const[px,pz]=P(-12+q*9,-1.5);pb.add(GB,0x9aa0a6,px,y+0.8,pz,ry,0.9,0.5,0.55);}
        // totem col nome all'ingresso
        {const[px,pz]=P(-44,-44);pb.add(GB,0x333333,px,y+4,pz,ry,1.2,8,1.2);const t=plane(T,tm('mall'+M.n,null),px-nx*0.65,y+6.5,pz-nz*0.65,Math.atan2(-nx,-nz),5.5,1.05);t.material.side=THREE.DoubleSide;}}
      // parcheggi pubblici a raso nelle città grandi, ogni tanto
      if(C.r1>=800&&rx(T,4400)<0.35){const l=segT.get(T.key)||[];for(let q=0;q<l.length;q+=2){const R=NW.roads[l[q]],i=l[q+1];if(R.c<4||R.c>7||R.t||R.b||R.o)continue;const L=R.cum[i+1]-R.cum[i];if(L<15)continue;
          const tx=(R.X[i+1]-R.X[i])/L,tz=(R.Z[i+1]-R.Z[i])/L,mx0=(R.X[i]+R.X[i+1])/2,mz0=(R.Z[i]+R.Z[i+1])/2;let done=false;
          for(const sd of [1,-1]){const nx=-tz*sd,nz=tx*sd,off=R.w/2+(NW.swRoad(R)?NW.SWW:1)+13,cx=mx0+nx*off,cz=mz0+nz*off;if(!NW.cityAt(cx,cz)||malls().some(M=>Math.hypot(M.x-cx,M.z-cz)<160))continue;
            let ok=true,hmin=1e9,hmax=-1e9;for(let a=-1;a<=1;a+=0.5)for(let b=-1;b<=1;b+=0.5){const px=cx+tx*a*20+nx*b*13,pz=cz+tz*a*20+nz*b*13;if(urbD(px,pz)<22||NW.lakeAt(px,pz)||NW.near(px,pz,3).some(o=>o.R.c<10)){ok=false;break;}const h=NW.Hg(px,pz);hmin=Math.min(hmin,h);hmax=Math.max(hmax,h);}
            if(!ok||hmax-hmin>2.5||NW.nearJ(cx,cz,30))continue;const y=(hmin+hmax)/2,ry=Math.atan2(-tz,tx),P=(a,b)=>[cx+tx*a+nx*b,cz+tz*a+nz*b];
            const sl=new THREE.Mesh(new THREE.BoxGeometry(40,1.6,26),am(0x3d3f42));sl.position.set(cx,y-0.68,cz);sl.rotation.y=ry;sl.receiveShadow=true;scene.add(sl);T.dobj.push(sl);
            for(const b of [-6.5,6.5])for(let a=-18;a<=18;a+=2.6){const[px,pz]=P(a,b+(b>0?2.5:-2.5));pb.add(GB,0xe8e8e0,px,y+0.14,pz,ry,0.12,0.02,5);if(a<18&&hsh(a*3+b,l[q]+i)<0.6){const[qx,qz]=P(a+1.3,b+(b>0?2.5:-2.5)),k0=randType(),car=makeCar(k0,randColor(),false);car.position.set(qx,y+0.12,qz);car.rotation.y=ry+Math.PI/2+(hsh(a,b|0)<0.5?0:Math.PI);scene.add(car);T.dobj.push(car);}}
            for(const a of [-19.8,19.8]){const[p1,q1]=P(a,-13),[p2,q2]=P(a,13);addSeg(T,p1,q1,p2,q2);}{const[p1,q1]=P(-20,13),[p2,q2]=P(20,13);addSeg(T,p1,q1,p2,q2);}
            for(let a=-14;a<=14;a+=14){const[px,pz]=P(a,0);pb.add(GC6,0x6a6e72,px,y+3.8,pz,0,0.16,7.6,0.16);pb.add(GB,0xd8d8d8,px,y+7.6,pz,ry,1.2,0.18,0.4);}
            {const[px,pz]=P(-21,-13.5);pb.add(GC6,0x8a8f94,px,y+1.3,pz,0,0.09,2.6,0.09);pb.add(GB,0x1f5fd0,px,y+2.5,pz,ry,0.7,0.7,0.06);pb.add(GB,0xffffff,px-nx*0.04,y+2.5,pz-nz*0.04,ry,0.18,0.42,0.06);}
            done=true;break;}
          if(done)break;}}
      // cartelloni pubblicitari lungo le strade di uscita
      const l=segT.get(T.key);if(l){let nb=0;for(let q=0;q<l.length&&nb<2;q+=2){const R=NW.roads[l[q]],i=l[q+1];if(R.c<2||R.c>7||R.t||R.b)continue;const L=R.cum[i+1]-R.cum[i];if(L<20||hsh(l[q],i+900)>0.12)continue;
          const tx=(R.X[i+1]-R.X[i])/L,tz=(R.Z[i+1]-R.Z[i])/L,sd=hsh(i,l[q])<0.5?1:-1,nx=-tz*sd,nz=tx*sd,mx=(R.X[i]+R.X[i+1])/2+nx*(R.w/2+5),mz=(R.Z[i]+R.Z[i+1])/2+nz*(R.w/2+5);
          if(urbD(mx,mz)<30||NW.nearJ(mx,mz,30)||NW.near(mx,mz,R.w/2+3).some(o=>o.R!==R&&o.R.c<10))continue;const g=gH(mx,mz),ry=Math.atan2(-tz,tx);nb++;
          [-2.6,2.6].forEach(o=>pb.add(GB,0x55595e,mx+tx*o,g+3,mz+tz*o,ry,0.25,6,0.25));pb.add(GB,0x2a2c2e,mx,g+5.2,mz,ry,8.4,3.4,0.25);
          plane(T,adM(hsh(l[q],i)*8|0),mx-nx*0.14,g+5.2,mz-nz*0.14,Math.atan2(-nx,-nz),8,3);addSeg(T,mx-tx*3,mz-tz*3,mx+tx*3,mz+tz*3);}}
      // cespugli e rovi nei terreni incolti: tolti (erano solidi poligonali); al loro posto verrà l'erba alta
      if(false)for(let k=0;k<220;k++){const x=x0+rx(T,k*3+3000)*TS,z=z0+rx(T,k*3+3001)*TS;if(!NW.cityAt(x,z)||malls().some(M=>Math.hypot(M.x-x,M.z-z)<72)||civic().some(M=>Math.hypot(M.x-x,M.z-z)<(M.type==='hosp'?48:30)))continue;const ud=urbD(x,z);if(ud<30||rx(T,k*3+3002)>sstep(30,120,ud)*0.8)continue;if(NW.near(x,z,6).some(q=>q.R.c<10))continue;const lk=NW.lakeAt(x,z);if(lk&&NW.Hg(x,z)<NW.lakes[lk-1].lv+0.5)continue;
        const g=gH(x,z),n=1+((rx(T,k+3100)*3)|0);for(let q=0;q<n;q++){const s0=0.9+rx(T,k*5+q)*1.6;pb.add(GI,[0x5a7a3a,0x6a8a40,0x7a8a4a,0x8a9050][(k+q)%4],x+(q-1)*s0*0.8,g+s0*0.35,z+(rx(T,k+q)-0.5)*s0,k+q,s0*1.4,s0*0.9,s0*1.2);}}}
    // ---------- fabbriche: fuliggine, tetti a shed, ciminiere che fumano nero, gru, carriponte, container, cancellate con camion che entrano ed escono ----------
    const sootM=i=>MT['soot'+i]||(MT['soot'+i]=new THREE.MeshStandardMaterial({transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-2,side:THREE.DoubleSide,map:tex('soot'+i,(g,w,h)=>{g.clearRect(0,0,w,h);
      const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(20,18,16,.75)');gr.addColorStop(0.35,'rgba(30,27,24,.35)');gr.addColorStop(1,'rgba(30,27,24,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);
      for(let k=0;k<60;k++){const x=Math.random()*w,l=h*(0.2+Math.random()*0.75*(i+1)/3);const g2=g.createLinearGradient(0,0,0,l);g2.addColorStop(0,`rgba(15,13,12,${0.25+Math.random()*0.35})`);g2.addColorStop(1,'rgba(15,13,12,0)');g.fillStyle=g2;g.fillRect(x,0,2+Math.random()*7,l);}
      for(let k=0;k<25;k++){const x=Math.random()*w,y=h*(0.5+Math.random()*0.5),r=8+Math.random()*30,g3=g.createRadialGradient(x,y,1,x,y,r);g3.addColorStop(0,'rgba(90,60,30,.28)');g3.addColorStop(1,'rgba(90,60,30,0)');g.fillStyle=g3;g.fillRect(x-r,y-r,2*r,2*r);}},256,256)}));
    const SMK=[];const smkT=canvasTex(128,(g,n)=>{g.clearRect(0,0,n,n);for(let i=0;i<24;i++){const a=Math.random()*6.28,r=Math.random()*n*0.25,x=n/2+Math.cos(a)*r,y=n/2+Math.sin(a)*r,R=n*(0.12+Math.random()*0.16),v=95+Math.random()*45|0,gr=g.createRadialGradient(x,y,0,x,y,R);gr.addColorStop(0,`rgba(${v},${v-3},${v-6},.34)`);gr.addColorStop(1,`rgba(${v},${v-3},${v-6},0)`);g.fillStyle=gr;g.fillRect(x-R,y-R,R*2,R*2);}});   // (v244) fumo a nuvola grigio scuro, non più a pallini neri
    // (v248) tutte le nuvole di fumo delle ciminiere in un solo disegno: quadrati rivolti alla camera, trasparenza e rotazione per copia, nebbia calcolata qui
    let _smki=null;function SMKI(){if(_smki)return _smki;const N=640,g=new THREE.PlaneGeometry(1,1),aO=new THREE.InstancedBufferAttribute(new Float32Array(N),1),aR=new THREE.InstancedBufferAttribute(new Float32Array(N),1);aO.setUsage(THREE.DynamicDrawUsage);aR.setUsage(THREE.DynamicDrawUsage);g.setAttribute('aO',aO);g.setAttribute('aR',aR);
      const u={map:{value:smkT},fC:{value:new THREE.Color()},fN:{value:300},fF:{value:3000}};
      const mt=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,vertexShader:`attribute float aO;attribute float aR;varying vec2 vU;varying float vO;varying float vF;uniform float fN;uniform float fF;
        void main(){vec4 c=modelViewMatrix*instanceMatrix*vec4(0.0,0.0,0.0,1.0);float s=length(instanceMatrix[0].xyz);float cr=cos(aR),sr=sin(aR);vec2 p=vec2(position.x*cr-position.y*sr,position.x*sr+position.y*cr)*s;c.xy+=p;vU=uv;vO=aO;vF=smoothstep(fN,fF,-c.z);gl_Position=projectionMatrix*c;}`,
        fragmentShader:`uniform sampler2D map;uniform vec3 fC;varying vec2 vU;varying float vO;varying float vF;void main(){vec4 t=texture2D(map,vU);gl_FragColor=vec4(mix(t.rgb,fC,vF),t.a*vO*(1.0-0.85*vF));}`});   /* la trama resta in sRGB come usciva dagli sprite: niente conversioni */
      const m=new THREE.InstancedMesh(g,mt,N);m.count=0;m.frustumCulled=false;m.renderOrder=5;scene.add(m);return _smki={m,aO,aR,N,u};}
    function industry(T,pb){const x0=T.i*TS,z0=T.j*TS,bl=bldT.get(T.key);if(!bl)return;const C=NW.cityAt(x0+TS/2,z0+TS/2);
      const B=[];for(const bi of bl){const b=NW.J.blds[bi],r=b[3],n=r.length/2,kd=b[7]==null?0:b[7],k00=(kd&15)%FAC_N;if((k00!==3&&k00!==5)||b[4]===1||n<3)continue;
        let a=1e9,c=-1e9,d=1e9,e=-1e9,cx=0,cz=0;for(let q=0;q<n;q++){a=Math.min(a,r[q*2]);c=Math.max(c,r[q*2]);d=Math.min(d,r[q*2+1]);e=Math.max(e,r[q*2+1]);cx+=r[q*2];cz+=r[q*2+1];}B.push({bi,h:b[0],gnd:b[2],r,n,cx:cx/n,cz:cz/n,a,c,d,e,k00});}
      if(!B.length)return;
      const ALL=bl.map(bi=>{const r=NW.J.blds[bi][3];let a=1e9,c=-1e9,d=1e9,e=-1e9;for(let q=0;q<r.length;q+=2){a=Math.min(a,r[q]);c=Math.max(c,r[q]);d=Math.min(d,r[q+1]);e=Math.max(e,r[q+1]);}return[a,c,d,e,r];});
      const nearB=(x,z,m)=>{for(const[a,c,d,e,r]of ALL){if(x<a-m||x>c+m||z<d-m||z>e+m)continue;let ins=false;const n=r.length/2;for(let i=0,j=n-1;i<n;j=i++){const xi=r[i*2],zi=r[i*2+1],xj=r[j*2],zj=r[j*2+1];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)ins=!ins;const dx=xj-xi,dz=zj-zi,L2=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-xi)*dx+(z-zi)*dz)/L2));if(Math.hypot(x-xi-dx*t,z-zi-dz*t)<m)return true;}if(ins)return true;}return false;};
      const freeAt=(x,z,m)=>{if(x<x0||z<z0||x>=x0+TS||z>=z0+TS)return false;if(nearB(x,z,m))return false;return NW.free(x,z,m,{sw:true,bld:false,rail:false});};
      const GQ=new Map(),quad=(mi,ax,az,bx,bz,y0,y1,nx,nz)=>{const P=[ax+nx*0.09-x0,y0,az+nz*0.09-z0,bx+nx*0.09-x0,y0,bz+nz*0.09-z0,ax+nx*0.09-x0,y1,az+nz*0.09-z0,bx+nx*0.09-x0,y1,bz+nz*0.09-z0];if(!GQ.has(mi))GQ.set(mi,{P:[],U:[],I:[]});const G=GQ.get(mi),s0=G.P.length/3;G.P.push(...P);G.U.push(0,0,1,0,0,1,1,1);G.I.push(s0,s0+1,s0+2,s0+1,s0+3,s0+2);};
      let nch=0,ncr=0,ngt=0,nga=0;
      B.forEach((o,ix)=>{const{bi,h,gnd,r,n,cx,cz}=o,hb=hsh(bi,401);
        // fuliggine colata dal cornicione
        for(let q=0;q<n;q++){if(hsh(bi,410+q)>0.55)continue;const ax=r[q*2],az=r[q*2+1],bx=r[(q+1)%n*2],bz=r[(q+1)%n*2+1],L=Math.hypot(bx-ax,bz-az);if(L<4)continue;let nx=(bz-az)/L,nz=-(bx-ax)/L;if(((ax+bx)/2-cx)*nx+((az+bz)/2-cz)*nz<0){nx=-nx;nz=-nz;}
          quad((bi+q)%3,ax,az,bx,bz,gnd+h*(0.25+0.3*hsh(bi,420+q)),gnd+h+0.05,nx,nz);}
        if(n!==4)return;const e0=Math.hypot(r[2]-r[0],r[3]-r[1]),e1=Math.hypot(r[4]-r[2],r[5]-r[3]),lx=e0>=e1?(r[2]-r[0])/e0:(r[4]-r[2])/e1,lz=e0>=e1?(r[3]-r[1])/e0:(r[5]-r[3])/e1,LL=Math.max(e0,e1),WW=Math.min(e0,e1),ry=Math.atan2(-lz,lx),y1=gnd+h;
        // tetto a shed (a denti di sega) con le vetrate verso nord
        if(o.k00===3&&h<16&&hb<0.45&&LL>14&&WW>10){for(let a=-LL/2+3;a<LL/2-2;a+=5.5){const px=cx+lx*a,pz=cz+lz*a;pb.add(GB,0x8a8f93,px+lx*1.2,y1+1.2,pz+lz*1.2,ry,5.4,0.22,WW-1.2,0,-0.42);pb.add(GB,0x5d7a8c,px-lx*1.25,y1+1.2,pz-lz*1.25,ry,0.18,2.4,WW-1.4);}}
        else{for(let k=0;k<2+((hb*4)|0);k++){const a=(hsh(bi,430+k)-0.5)*LL*0.7,b2=(hsh(bi,440+k)-0.5)*WW*0.6,px=cx+lx*a-lz*b2,pz=cz+lz*a+lx*b2;if(k%2)pb.add(GB,0x9aa0a4,px,y1+0.7,pz,ry,2.4,1.4,1.6);else pb.add(GC,0x8a8e92,px,y1+1.1,pz,0,0.9,2.2,0.9);}}
        // lato lungo che guarda il piazzale o la strada: portoni di carico, finestre a nastro, insegna della ditta (stili diversi, come nelle zone industriali vere)
        if(LL>14&&WW>8){const pxs=-lz,pzs=lx;let sd=0;for(const s0 of[1,-1]){if(freeAt(cx+pxs*s0*(WW/2+7),cz+pzs*s0*(WW/2+7),3)){sd=s0;break;}}
          if(sd){const nx=pxs*sd,nz=pzs*sd,wx=cx+nx*WW/2,wz=cz+nz*WW/2,face=Math.atan2(nx,nz),g0=gnd,hv=hsh(bi,601);
            if(o.k00===3||hv<0.6){const nd=Math.min(5,Math.max(1,Math.floor(LL/9))),dc=[0x2a5aa0,0xc8a020,0xb03a2a,0xe0e0dc,0x6a7076,0x2f7a44][(hsh(bi,602)*6)|0],dw=3.6,dh=Math.min(4.2,h*0.55);
              for(let k=0;k<nd;k++){const a=(k-(nd-1)/2)*Math.min(8,LL/nd)+(hsh(bi,603)-0.5)*2,qx=wx+lx*a,qz=wz+lz*a;
                pb.add(GB,dc,qx+nx*0.08,g0+dh/2,qz+nz*0.08,ry,dw,dh,0.12);for(let l=1;l<6;l++)pb.add(GB,0x000000,qx+nx*0.15,g0+l*dh/6,qz+nz*0.15,ry,dw,0.05,0.02);
                if(hv<0.35){pb.add(GB,0x1a1a1a,qx+nx*0.5,g0+dh+0.2,qz+nz*0.5,ry,dw+0.8,0.5,1);[-1,1].forEach(e=>pb.add(GB,0x1a1a1a,qx+lx*e*(dw/2+0.25)+nx*0.5,g0+dh/2,qz+lz*e*(dw/2+0.25)+nz*0.5,ry,0.5,dh,1));}   /* guarnizioni delle baie di carico */
                else pb.add(GB,0x8a9096,qx+nx*0.9,g0+dh+0.5,qz+nz*0.9,ry,dw+1,0.15,1.8);
                pb.add(GB,0xe0c020,qx+lx*(dw/2+0.35)+nx*0.12,g0+0.5,qz+lz*(dw/2+0.35)+nz*0.12,ry,0.25,1,0.25);}}
            if(h>7&&hsh(bi,604)<0.55)pb.add(GB,[0x3a4a58,0x50606c,0x2e3a44][(hsh(bi,605)*3)|0],wx+nx*0.06,gnd+h-2.4,wz+nz*0.06,ry,LL*0.86,1.3,0.1);
            if(hsh(bi,606)<0.75){const FN=['OFFICINE MECCANICHE BRENNA','FONDERIA VALDESE','CARTIERA DEL MULINO','LANIFICIO ORNAVIA','TESSITURA COLOMBI & FIGLI','PASTIFICIO RINALDI','CEMENTI FERRANDINA','VETRERIA ALPINA','TRASPORTI GALLO','LOGISTICA NORDEST','PLASTICHE RIVA','SIDERURGICA VALDOVIA','MOBILIFICIO ROVERE','CARPENTERIA DUCA'],
                nm=FN[(hsh(bi,607)*FN.length)|0],sty=(hsh(bi,608)*4)|0,sw=Math.min(LL*0.7,nm.length*1.15),sh2=sty===1?sw*0.16:sty===3?sw*0.12:sw*0.11,yS=sty===2?gnd+h+sh2/2+0.6:gnd+h-(sty===1?sh2/2+0.6:sh2/2+0.7)-(h>7?2.6:0);
              const mt=tm('fsig'+sty+nm,(g,w,hh)=>{g.clearRect(0,0,w,hh);g.textAlign='center';g.textBaseline='middle';const fit=(t,f,mw)=>{let fs=hh*0.8;g.font=f(fs);while(g.measureText(t).width>mw&&fs>16){fs-=3;g.font=f(fs);}};
                if(sty===0){/* lettere dipinte sul muro, sbiadite e scrostate */fit(nm,fs=>'bold '+fs+'px Georgia, serif',w*0.96);g.fillStyle=['#7a1c16','#1d2a3a','#2a2a2a'][bi%3];g.globalAlpha=0.82;g.fillText(nm,w/2,hh/2);g.globalAlpha=1;g.globalCompositeOperation='destination-out';for(let k=0;k<260;k++){g.fillStyle=`rgba(0,0,0,${0.3+Math.random()*0.7})`;g.fillRect(Math.random()*w,Math.random()*hh,2+Math.random()*9,1+Math.random()*5);}g.globalCompositeOperation='source-over';}
                else if(sty===1){/* pannello di lamiera smaltata con cornice e marchio */g.fillStyle='#f2efe6';g.fillRect(0,0,w,hh);g.strokeStyle='#1d4f91';g.lineWidth=hh*0.08;g.strokeRect(hh*0.06,hh*0.06,w-hh*0.12,hh-hh*0.12);g.fillStyle='#1d4f91';g.beginPath();g.arc(hh*0.55,hh/2,hh*0.3,0,7);g.fill();g.fillStyle='#f2efe6';g.font='bold '+(hh*0.36|0)+'px Arial';g.fillText(nm[0],hh*0.55,hh/2+2);
                  g.fillStyle='#1d2a3a';fit(nm,fs=>'bold '+fs+'px Oswald, Arial',w-hh*1.4);g.font=g.font.replace(/\d+px/,m=>Math.min(parseInt(m),hh*0.5|0)+'px');g.fillText(nm,w/2+hh*0.4,hh/2+2);for(let k=0;k<40;k++){g.fillStyle=`rgba(120,60,20,${Math.random()*0.35})`;g.fillRect(Math.random()*w,hh*0.8+Math.random()*hh*0.2,2,4+Math.random()*10);}}
                else if(sty===2){/* lettere metalliche sul tetto */fit(nm,fs=>'900 '+fs+'px Arial Black, Arial',w*0.98);g.lineWidth=hh*0.05;g.strokeStyle='#3a3d40';g.strokeText(nm,w/2,hh/2);g.fillStyle=['#d8dadc','#c8102e','#1d4f91'][bi%3];g.fillText(nm,w/2,hh/2);}
                else{/* fascia aziendale moderna con logo quadrato */const c=['#0a5c9e','#2a7a3a','#c8102e','#333a40'][bi%4];g.fillStyle=c;g.fillRect(0,0,w,hh);g.fillStyle='#fff';g.fillRect(hh*0.2,hh*0.2,hh*0.6,hh*0.6);g.fillStyle=c;g.fillRect(hh*0.35,hh*0.35,hh*0.3,hh*0.3);g.fillStyle='#fff';g.textAlign='left';fit(nm,fs=>'600 '+fs*0.75+'px Arial',w-hh*1.3);g.fillText(nm,hh*1.05,hh/2+2);}},1024,Math.round(1024*sh2/sw),sty===0||sty===2?1:0);
              plane(T,mt,wx+nx*(sty===2?-0.4:0.13),yS,wz+nz*(sty===2?-0.4:0.13),face,sw,sh2);
              if(sty===2){for(let a=-sw/2+1;a<=sw/2-1;a+=Math.max(2.5,sw/6)){const qx=wx+lx*a-nx*0.6,qz=wz+lz*a-nz*0.6;pb.add(GB,0x4a4d50,qx,gnd+h+sh2/2+0.3,qz,ry,0.12,sh2+0.6,0.12);pb.add(GB,0x4a4d50,qx-nx*0.6,gnd+h+0.4,qz-nz*0.6,ry,0.1,0.8,1.3);}pb.add(GB,0x4a4d50,wx-nx*0.6,gnd+h+0.5,wz-nz*0.6,ry,sw,0.12,0.12);}}}}
        // ciminiera di mattoni (fumo nero)
        if(nch<2&&hb>0.7&&LL>20){nch++;const px=cx+lx*LL*0.3,pz=cz+lz*LL*0.3,ch=h+18+hb*14;pb.add(GC,0x8a4a36,px,gnd+ch/2,pz,0,2.2,ch,2.2);pb.add(GC,0x2a2624,px,gnd+ch-0.6,pz,0,2.5,1.2,2.5);for(let y=gnd+4;y<gnd+ch-2;y+=6)pb.add(GC,0xd8d4cc,px,y,pz,0,2.3,0.4,2.3);
          const P=[];for(let q=0;q<28;q++){const r0=Math.random()*6.28;P.push({r:r0,t:q/28,j:Math.random()*6.28,k:0.8+Math.random()*0.4});}SMK.push({T,x:px,y:gnd+ch,z:pz,P});}   // (v248) le nuvole di fumo si disegnano tutte insieme (SMKI), non più una per chiamata
        // gru a torre o carroponte nel piazzale
        if(ncr<1&&hsh(bi,450)<0.5){for(let t=0;t<14;t++){const a=hsh(bi,460+t)*6.28,d=Math.max(LL,WW)/2+10+hsh(bi,500+t)*25,px=cx+Math.cos(a)*d,pz=cz+Math.sin(a)*d;if(!freeAt(px,pz,5))continue;const g=gH(px,pz);ncr++;
            if(hsh(bi,470)<0.5){// gru a torre gialla
              const H=34+hsh(bi,471)*12,jr=hsh(bi,472)*6.28,jx=Math.cos(jr),jz=-Math.sin(jr);pb.add(GB,0x7a7a78,px,g+0.6,pz,0,5,1.2,5);
              for(let y=0;y<H;y+=3){pb.add(GB,0xe0b020,px,g+1.2+y+1.5,pz,0,1.7,3,1.7);pb.add(GB,0x2a2a2a,px,g+1.2+y+0.1,pz,0,1.75,0.15,1.75);}
              pb.add(GB,0xe0b020,px+jx*16,g+H+2.2,pz+jz*16,jr,40,1.2,1.1);pb.add(GB,0xe0b020,px-jx*8,g+H+2.2,pz-jz*8,jr,14,1,1.1);pb.add(GB,0x9a9a98,px-jx*13,g+H+1.2,pz-jz*13,jr,3,2.2,2);
              pb.add(GB,0xe8e4d8,px+jx*1.2,g+H+0.4,pz+jz*1.2,jr,2,2,1.8);pb.add(GB,0xe0b020,px,g+H+5.5,pz,0,1,6,1);const hx=px+jx*(12+hsh(bi,473)*20),hz=pz+jz*(12+hsh(bi,473)*20),cl=8+hsh(bi,474)*16;
              pb.add(GB,0x222222,hx,g+H+1.6-cl/2,hz,0,0.06,cl,0.06);pb.add(GB,0xd02020,hx,g+H+1.4-cl,hz,0,0.5,0.6,0.5);addSeg(T,px-2.5,pz,px+2.5,pz);addSeg(T,px,pz-2.5,px,pz+2.5);}
            else{// carroponte esterno su due cavalletti, con rotoli di lamiera e container sotto
              const sp=24,lg=12,H=11;[[-1,1],[1,1],[-1,-1],[1,-1]].forEach(([u,v])=>pb.add(GB,0xe07a10,px+lx*u*sp/2+(-lz)*v*lg/2,g+H/2,pz+lz*u*sp/2+lx*v*lg/2,ry,0.7,H,0.7));
              [-1,1].forEach(v=>pb.add(GB,0xe07a10,px-lz*v*lg/2,g+H+0.5,pz+lx*v*lg/2,ry,sp+1.5,1.1,0.9));pb.add(GB,0x333333,px+lx*3,g+H+0.4,pz+lz*3,ry,2.4,1.3,lg+1);pb.add(GB,0x222222,px+lx*3,g+H-3,pz+lz*3,0,0.08,6,0.08);
              for(let k=0;k<4;k++){const a=(k-1.5)*5,b2=hsh(bi,480+k)<0.5?2.4:-2.4,cxx=px+lx*a-lz*b2,czz=pz+lz*a+lx*b2;if(k%2)pb.add(GT,0x7a7f84,cxx,g+0.9,czz,ry,1.8,1.4,1.8,Math.PI/2);else pb.add(GB,[0x2a6fb0,0xb03a2a,0x2f7a44,0xd08a20][k],cxx,g+1.3,czz,ry,4.2,2.6,2.4);}
              [[-1,1],[1,1],[-1,-1],[1,-1]].forEach(([u,v])=>{const qx=px+lx*u*sp/2+(-lz)*v*lg/2,qz=pz+lz*u*sp/2+lx*v*lg/2;addSeg(T,qx-0.4,qz,qx+0.4,qz);});}
            // pile di container
            {const a=hsh(bi,490)*6.28,qx=px+Math.cos(a)*16,qz=pz+Math.sin(a)*16;if(freeAt(qx,qz,8)){const g2=gH(qx,qz);for(let k=0;k<5;k++){const lv=k<3?0:1,ox=(k%3-1)*2.6;pb.add(GB,[0x2a6fb0,0xb03a2a,0x2f7a44,0xd08a20,0x6a6e72][(k+bi)%5],qx-lz*ox,g2+1.3+lv*2.6,qz+lx*ox,ry,6.1,2.6,2.45);}
              const c=Math.cos(ry),s2=Math.sin(ry);addSeg(T,qx-c*3.2,qz+s2*3.2,qx+c*3.2,qz-s2*3.2);}}
            break;}}
      });
      // cancellate nei varchi fra un capannone e l'altro, con il camion che fa la spola fra la strada e il piazzale
      const sl=segT.get(T.key);if(sl)for(let q=0;q<sl.length&&ngt<3;q+=2){const R=NW.roads[sl[q]],i=sl[q+1];if(R.c<2||R.c>8||R.t||R.b)continue;const L=R.cum[i+1]-R.cum[i];if(L<12)continue;
        const tx=(R.X[i+1]-R.X[i])/L,tz=(R.Z[i+1]-R.Z[i])/L;
        for(let u=6;u<L-6&&ngt<3;u+=18){const qx=R.X[i]+tx*u,qz=R.Z[i]+tz*u;if(!(smogK(qx,qz)<0.985||(NW.cityAt(qx,qz)||{}).st==='industria'))continue;if(hsh(sl[q]*7+i,u|0)>0.5)continue;
          for(const sd of [1,-1]){const nx=-tz*sd,nz=tx*sd,off=R.w/2+(NW.swRoad(R)?NW.SWW+0.6:2.2),gx=qx+nx*off,gz=qz+nz*off;
            if(NW.nearJ(gx,gz,22)||!freeAt(gx+nx*3,gz+nz*3,3.5)||!freeAt(gx+nx*12,gz+nz*12,4))continue;if(!B.some(o=>Math.hypot(o.cx-gx,o.cz-gz)<70))continue;
            let dep=12;while(dep<30&&freeAt(gx+nx*(dep+4),gz+nz*(dep+4),3.5))dep+=2;let fa=-6,fb=6;while(fa>-30&&!nearB(gx+tx*(fa-2),gz+tz*(fa-2),0.6))fa-=2;while(fb<30&&!nearB(gx+tx*(fb+2),gz+tz*(fb+2),0.6))fb+=2;
            ngt++;const bi=(sl[q]*31+i)|0,g=gH(gx,gz),ryR=Math.atan2(-tz,tx);
            for(let a2=fa;a2<=fb;a2+=2.5){if(Math.abs(a2)<5.5)continue;const px=gx+tx*a2,pz=gz+tz*a2,gg=gH(px,pz);pb.add(GB,0x4a4f54,px,gg+1.1,pz,ryR,0.08,2.2,0.08);}
            [[fa,-5.5],[5.5,fb]].forEach(([a2,b2])=>{if(b2-a2<1)return;const m=(a2+b2)/2,px=gx+tx*m,pz=gz+tz*m;pb.add(GB,0x6a7076,px,g+2.15,pz,ryR,b2-a2,0.06,0.06);pb.add(GB,0x8a9096,px,g+1.1,pz,ryR,b2-a2,1.9,0.02);addSeg(T,gx+tx*a2,gz+tz*a2,gx+tx*b2,gz+tz*b2);});
            [-5.6,5.6].forEach(a2=>pb.add(GB,0x9a9690,gx+tx*a2,g+1.4,gz+tz*a2,ryR,0.6,2.8,0.6));
            for(let k=0;k<12;k++){const px=gx+tx*(6.5+k*0.45)+nx*0.3,pz=gz+tz*(6.5+k*0.45)+nz*0.3;pb.add(GB,0x2f5f8a,px,g+1,pz,ryR,0.06,1.9,0.06);}pb.add(GB,0x2f5f8a,gx+tx*9+nx*0.3,g+1.9,gz+tz*9+nz*0.3,ryR,5.4,0.12,0.08);pb.add(GB,0x2f5f8a,gx+tx*9+nx*0.3,g+0.15,gz+tz*9+nz*0.3,ryR,5.4,0.12,0.08);
            if(fa<-10){const px=gx+tx*(-8.5)+nx*2.2,pz=gz+tz*(-8.5)+nz*2.2;pb.add(GB,0xe8e4dc,px,g+1.3,pz,ryR,2.4,2.6,2.2);pb.add(GB,0x7ab0d0,px-nx*1.12,g+1.7,pz-nz*1.12,ryR,1.8,0.9,0.05);pb.add(GB,0xb03030,px,g+2.7,pz,ryR,2.6,0.2,2.4);addSeg(T,px-tx*1.2,pz-tz*1.2,px+tx*1.2,pz+tz*1.2);}
            plane(T,tm('fabbr'+(bi%4),(g2,w,h2)=>{g2.fillStyle='#f4f1e8';g2.fillRect(0,0,w,h2);g2.fillStyle=['#1d3557','#8a1c1c','#2a5a2a','#333'][bi%4];g2.fillRect(0,0,w,h2*0.3);g2.fillStyle='#fff';g2.font='bold 44px Oswald, Arial';g2.textAlign='center';g2.textBaseline='middle';
              g2.fillText(['FERRAMENTA VALDO S.p.A.','ACCIAIERIE BRENNA','LAMINATI RIVA NORD','CHIMICA ORNAVIA'][bi%4],w/2,h2*0.15);g2.fillStyle='#222';g2.font='bold 34px Arial';g2.fillText('INGRESSO MEZZI PESANTI',w/2,h2*0.55);g2.fillStyle='#b00';g2.font='bold 28px Arial';g2.fillText('Vietato l\'ingresso ai non addetti',w/2,h2*0.82);},768,256),gx+tx*(-5.6)-nx*0.35,g+2.4,gz+tz*(-5.6)-nz*0.35,Math.atan2(-nx,-nz),2.4,0.8);
            const tk=makeCar('zil',[0xd8d8d8,0x2a5aa0,0xb83a2a,0xe0a020][bi%4],false);tk.userData.mov=1;scene.add(tk);T.dobj.push(tk);const p1=[gx+nx*(dep-4),gz+nz*(dep-4)];
            FIRE.push({trk:tk,T,p0:[gx+nx*1.5,gz+nz*1.5],p1,ry:Math.atan2(-nz,nx),g0:g,g1:gH(p1[0],p1[1]),ri:sl[q],ri_i:i,ri_u:u,tx,tz,st:'in',tt:10+hsh(bi,7)*40});
            if(dep>=20){const px=gx+nx*(dep-6)+tx*9,pz=gz+nz*(dep-6)+tz*9;if(freeAt(px,pz,2.5)){const k=hsh(bi,8)<0.5?'zil':'daily',m=makeCar(k,0xdddddd,false);m.position.set(px,gH(px,pz),pz);m.rotation.y=Math.atan2(-nz,nx);scene.add(m);T.dobj.push(m);
              const TT=TYPES[k],hl=TT.L/2,hw=TT.W/2,c=Math.cos(m.rotation.y),s2=Math.sin(m.rotation.y),Pq=[[-hl,-hw],[hl,-hw],[hl,hw],[-hl,hw]].map(([a2,b2])=>[px+a2*c+b2*s2,pz-a2*s2+b2*c]);for(let w=0;w<4;w++)addSeg(T,Pq[w][0],Pq[w][1],Pq[(w+1)%4][0],Pq[(w+1)%4][1]);}}
            break;}}}
      GQ.forEach((G,mi)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(G.P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(G.U,2));g.setIndex(G.I);g.computeVertexNormals();const m=new THREE.Mesh(g,sootM(mi));m.position.set(x0,0,z0);m.renderOrder=2;scene.add(m);T.dobj.push(m);});}
    // ---------- paesini di montagna: cartello, fontana, cataste di legna, neve spalata ai lati ----------
    function alpine(T,pb){const x0=T.i*TS,z0=T.j*TS;if(!NW.J.alp)return;for(const a of NW.J.alp){if(a[0]<x0-500||a[0]>x0+TS+500||a[1]<z0-500||a[1]>z0+TS+500)continue;
      const R=NW.roads.find(r=>r.n==='Strada per '+a[2]);if(!R)continue;const inT=(x,z)=>x>=x0&&x<x0+TS&&z>=z0&&z<z0+TS;
      for(let i=6;i<R.N-1;i+=3){const L=Math.hypot(R.X[i+1]-R.X[i],R.Z[i+1]-R.Z[i])||1,tx=(R.X[i+1]-R.X[i])/L,tz=(R.Z[i+1]-R.Z[i])/L;
        for(const sd of [1,-1]){if(hsh(i,sd+5)<0.35)continue;const x=R.X[i]+(-tz)*sd*(R.w/2+1.3),z=R.Z[i]+tx*sd*(R.w/2+1.3);if(!inT(x,z))continue;{const yh0=NW.yh;NW.yh=NaN;const rq=NW.roadAt(x,z,2.2);NW.yh=yh0;if(rq)continue;}const g=Math.max(gH(x,z),R.Hh[i]-0.2);pb.add(GS,0xf2f4f8,x+(-tz)*sd*0.5,g-0.05,z+tx*sd*0.5,Math.atan2(-tz,tx),2.6+hsh(i,sd)*1.8,0.55+hsh(i,sd+1)*0.3,1.4);}   /* cumuli di neve spalata, bassi e tondi */
        if(i%12===0)for(const sd of [1,-1]){const x=R.X[i]+(-tz)*sd*(R.w/2+0.6),z=R.Z[i]+tx*sd*(R.w/2+0.6);if(inT(x,z))pb.add(GB,sd>0?0xd8d8d8:0xd8d8d8,x,R.Hh[i]+0.55,z,0,0.12,1.1,0.12),pb.add(GB,0xd02020,x,R.Hh[i]+0.95,z,0,0.13,0.15,0.13);}}   /* paline da neve */
      {const i=Math.max(2,R.N-30),L=Math.hypot(R.X[i+1]-R.X[i],R.Z[i+1]-R.Z[i])||1,tx=(R.X[i+1]-R.X[i])/L,tz=(R.Z[i+1]-R.Z[i])/L,x=R.X[i]+tz*(R.w/2+1.2),z=R.Z[i]-tx*(R.w/2+1.2);
        if(inT(x,z)){const g=gH(x,z);pb.add(GC6,0x8a8f94,x,g+1.1,z,0,0.09,2.2,0.09);plane(T,tm('alp'+a[2],(g2,w,h)=>{g2.fillStyle='#fff';g2.fillRect(0,0,w,h);g2.strokeStyle='#111';g2.lineWidth=12;g2.strokeRect(10,10,w-20,h-20);g2.fillStyle='#111';g2.font='bold 96px Arial';g2.textAlign='center';g2.textBaseline='middle';g2.fillText(a[2].toUpperCase(),w/2,h*0.42);g2.font='40px Arial';g2.fillText('alt. '+Math.round(R.Hh[R.N-1])+' m',w/2,h*0.78);},640,260),x,g+2.5,z,Math.atan2(tx,tz),1.6,0.65);}}
      {const x=a[0],z=a[1];if(inT(x+6,z)){const g=gH(x+6,z);pb.add(GB,0x8a8478,x+6,g+0.4,z,0.3,2.6,0.8,1.1);pb.add(GB,0x5a7a9a,x+6,g+0.75,z,0.3,2.3,0.06,0.85);pb.add(GC,0x6a6460,x+6.9,g+1.1,z-0.3,0,0.25,1.6,0.25);addSeg(T,x+4.8,z,x+7.2,z);}}
      const bl=bldT.get(T.key)||[];for(const bi of bl){const b=NW.J.blds[bi];if(b[8]!==3)continue;const r=b[3];if(hsh(bi,77)>0.6)continue;const ax=r[0],az=r[1],bx=r[2],bz=r[3],L=Math.hypot(bx-ax,bz-az),tx=(bx-ax)/L,tz=(bz-az)/L;let nx=-tz,nz=tx;const cx=(r[0]+r[4])/2,cz=(r[1]+r[5])/2;if(((ax+bx)/2-cx)*nx+((az+bz)/2-cz)*nz<0){nx=-nx;nz=-nz;}
        const mx=(ax+bx)/2+nx*0.7,mz=(az+bz)/2+nz*0.7,g=gH(mx,mz),ry=Math.atan2(-tz,tx);for(let k=0;k<4;k++)for(let q=0;q<7;q++)pb.add(GC,[0x8a6440,0x9a7450,0x7a5838][(k+q)%3],mx+tx*(q-3)*0.36,g+0.2+k*0.34,mz+tz*(q-3)*0.36,ry+Math.PI/2,0.34,1.3,0.34,Math.PI/2);
        pb.add(GB,0x6b4527,mx,g+1.5,mz,ry,2.8,0.08,1.2);pb.add(GB,0xf2f4f8,mx,g+1.56,mz,ry,2.7,0.1,1.1);}}}
    // campi coltivati attorno alle cascine di campagna: arato, grano, mais, erba medica, girasoli; seguono il terreno
    const FIELDS=window.__FIELDS||(window.__FIELDS=[]);
    const fieldMat=(()=>{const C={};const mk=(key,draw)=>{const t=canvasTex(256,(g,n)=>draw(g,n));t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return new THREE.MeshStandardMaterial({map:t,roughness:1,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6});};
      const rows=(base,row,w,jit)=>(g,n)=>{g.fillStyle=base;g.fillRect(0,0,n,n);for(let i=0;i<n;i+=16){g.fillStyle=row;g.fillRect(0,i,n,w*2);for(let k=0;k<45;k++){g.fillStyle=jit[k%jit.length];g.fillRect(Math.random()*n,i+Math.random()*16,2+Math.random()*4,1+Math.random()*2);}}};
      return k=>C[k]||(C[k]=mk(k,{arato:rows('#6e5540','#3e2e22',4,['#7a6250','#5a4636']),grano:rows('#cdb36a','#9a8044',3,['#d8c27a','#b49a58','#e0cf8a']),mais:rows('#5e7236','#33401f',5,['#6e8240','#4a5a2c']),
        medica:rows('#6e8a40','#566e30',3,['#7e9a4a','#668238']),girasoli:rows('#5a6a30','#34401c',4,['#e0b820','#d8a818','#4a5a28'])}[k]));})();
    function fields(T,pb){const x0=T.i*TS,z0=T.j*TS,bl=bldT.get(T.key);for(let q=FIELDS.length-1;q>=0;q--)if(FIELDS[q].T===T.key)FIELDS.splice(q,1);if(!bl)return;const BY={};
      for(const bi of bl){const b=NW.J.blds[bi],r=b[3],n=r.length/2;if(b[0]>14||n<3)continue;let cx=0,cz=0;for(let q=0;q<n;q++){cx+=r[q*2];cz+=r[q*2+1];}cx/=n;cz/=n;if(NW.cityAt(cx,cz)||bl.length>60)continue;
        const a0=Math.atan2(r[3]-r[1],r[2]-r[0]);for(let f=0;f<3;f++){const hs=hsh(bi,f+801);if(hs<0.25)continue;const ang=a0+(hsh(bi,f+811)<0.5?0:Math.PI/2),dist=45+hs*70,dir=a0+f*2.1+hsh(bi,f+821);
          const fx=cx+Math.cos(dir)*dist,fz=cz+Math.sin(dir)*dist,W=50+hsh(bi,f+831)*70,D=30+hsh(bi,f+841)*50,ca=Math.cos(ang),sa=Math.sin(ang);
          const P=(u,v)=>[fx+ca*u-sa*v,fz+sa*u+ca*v];let ok=true;
          for(let u=-W/2;u<=W/2&&ok;u+=W/4)for(let v=-D/2;v<=D/2&&ok;v+=D/4){const[x,z]=P(u,v);if(NW.lakeAt(x,z)||NW.near(x,z,6).some(o=>o.R.c<10)||NW.railNear(x,z,Math.max(W,D)/4+8)||NW.pgIn(x,z)||NW.cityAt(x,z)||urbD(x,z)<14||x<x0-60||x>x0+TS+60||z<z0-60||z>z0+TS+60)ok=false;}
          if(!ok)continue;for(const F of FIELDS)if(Math.hypot(F.x-fx,F.z-fz)<(F.r+Math.hypot(W,D)/2)*0.8){ok=false;break;}if(!ok)continue;
          const kind=['arato','grano','mais','medica','girasoli','grano'][(hsh(bi,f+851)*6)|0],L=BY[kind]||(BY[kind]={P:[],U:[],I:[]}),NU=Math.ceil(W/8),NV=Math.ceil(D/8),s0=L.P.length/3;
          for(let j=0;j<=NV;j++)for(let i=0;i<=NU;i++){const u=-W/2+W*i/NU,v=-D/2+D*j/NV,[x,z]=P(u,v);L.P.push(x-x0,gH(x,z)+0.06,z-z0);L.U.push(u/12,v/12);}
          for(let j=0;j<NV;j++)for(let i=0;i<NU;i++){const a=s0+j*(NU+1)+i;L.I.push(a,a+NU+1,a+1,a+1,a+NU+1,a+NU+2);}
          if(pb&&(kind==='grano'||kind==='medica')){const nb=3+((hsh(bi,f+861)*8)|0);for(let k=0;k<nb;k++){const[x,z]=P((hsh(k,bi+f)-0.5)*W*0.8,(hsh(k+40,bi+f)-0.5)*D*0.8),g=gH(x,z),r=hsh(k,bi)*3.14;
              pb.add(GC,0xd2ae5c,x,g+0.68,z,r,1.36,1.25,1.36,0,Math.PI/2);addSeg(T,x-0.6,z,x+0.6,z);}}
          if(pb&&kind==='arato'&&gH(fx,fz)>120&&gH(fx,fz)<700&&hsh(bi,f+871)<0.6){// vigneto: filari di viti sui pali, seguono il terreno a tratti di 6 m
            const VS=window.__SEASON||'estate',VC=VS==='autunno'?[0x9a3a1c,0xb8782a,0x7a241a,0xc49a30,0x8a5a20]:VS==='inverno'?[0x5a4632]:VS==='primavera'?[0x7a9e3c,0x6e9236]:[0x4e6b2c,0x56722e],VH=VS==='inverno'?0.35:0.9;   /* (v222) vigne che cambiano con la stagione: rosse e dorate in autunno, spoglie d'inverno */
            for(let v=-D/2+2;v<D/2-1;v+=2.6)for(let u=-W/2+2;u<W/2-2;u+=6){const[x,z]=P(u+3,v),g=gH(x,z);pb.add(GB,VC[Math.abs((u*7+v*13+x)|0)%VC.length],x,g+(VS==='inverno'?0.85:1.05),z,Math.atan2(-sa,ca),6,VH,VS==='inverno'?0.25:0.55);pb.add(GB,0x5a4430,x,g+0.35,z,Math.atan2(-sa,ca),6,0.7,0.12);}}
          FIELDS.push({x:fx,z:fz,r:Math.hypot(W,D)/2,ca,sa,W,D,T:T.key});}}
      for(const k in BY){const L=BY[k],g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(L.P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(L.U,2));g.setIndex(L.I);g.computeVertexNormals();
        const m=new THREE.Mesh(g,fieldMat(k));m.position.set(x0,0,z0);m.receiveShadow=true;scene.add(m);T.dobj.push(m);}}
    // campagna: paracarri bianchi, filari di cipressi lungo alcune strade, edicole votive agli incroci
    function campagna(T,pb){const l=segT.get(T.key);if(!l)return;const x0=T.i*TS,z0=T.j*TS;let trees=false;const yh0=NW.yh;NW.yh=NaN;
      try{for(let q=0;q<l.length;q+=2){const ri=l[q],R=NW.roads[ri],i=l[q+1];if(R.priv||R.t||R.b||R.c<4||R.c>7)continue;const a=R.cum[i],b=R.cum[i+1],L=b-a;if(L<0.5)continue;
        const xm=(R.X[i]+R.X[i+1])/2,zm=(R.Z[i]+R.Z[i+1])/2;if(NW.cityAt(xm,zm)||urbD(xm,zm)<45||(NW.J.alp||[]).some(p=>Math.hypot(p[0]-xm,p[1]-zm)<170))continue;
        const tx=(R.X[i+1]-R.X[i])/L,tz=(R.Z[i+1]-R.Z[i])/L,nx=-tz,nz=tx,hw=R.w/2,alt=R.Hh[i];
        // paracarri: bianchi con la fascia nera, ogni 30 m sui due lati
        for(let u=Math.ceil(a/30)*30;u<b;u+=30){const f=(u-a)/L;for(const sd of[-1,1]){const x=R.X[i]+tx*(u-a)+nx*sd*(hw+0.9),z=R.Z[i]+tz*(u-a)+nz*sd*(hw+0.9);
            if(NW.nearJ(x,z,14)||NW.roadAt(x,z,0.3)||waterLv(x,z)!=null)continue;const h=R.Hh[i]+(R.Hh[i+1]-R.Hh[i])*f;pb.add(GB,0xf2f0ea,x,h+0.45,z,Math.atan2(-tz,tx),0.16,0.9,0.16);pb.add(GB,0x1c1c1c,x,h+0.78,z,Math.atan2(-tz,tx),0.165,0.18,0.165);addSeg(T,x-0.1,z,x+0.1,z);}}
        // viale di cipressi: solo su alcune strade di pianura e collina
        if(HDT&&R.c>=5&&alt<650&&hsh(ri,4441)<0.14){for(let u=Math.ceil(a/11)*11;u<b;u+=11){const f=(u-a)/L;for(const sd of[-1,1]){const off=hw+3.4+hsh(u|0,sd+ri)*0.6,x=R.X[i]+tx*(u-a)+nx*sd*off,z=R.Z[i]+tz*(u-a)+nz*sd*off;
            if(NW.nearJ(x,z,22)||NW.roadAt(x,z,1.5)||waterLv(x,z)!=null||urbD(x,z)<12)continue;const g=gH(x,z),sc=10+hsh(x|0,z|0)*3.5;
            HDT.add(T,{v:'cyp',x,z,m:new THREE.Matrix4().compose(new THREE.Vector3(x,g-0.15,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),hsh(z|0,x|0)*6.28),new THREE.Vector3(sc*0.95,sc,sc*0.95)),c:new THREE.Color(0.92,0.96,0.9)});addSeg(T,x-0.3,z,x+0.3,z);trees=true;}}}}
      // edicola votiva in qualche incrocio di campagna
      const nd=NW.J.nodes;for(let k=0;k<nd.length;k+=2){const x=nd[k],z=nd[k+1];if(x<x0||x>=x0+TS||z<z0||z>=z0+TS)continue;if(hsh(k,6113)>0.16||NW.cityAt(x,z)||urbD(x,z)<60)continue;
        let ok=null;for(let a=0;a<8&&!ok;a++){const an=a*0.785+0.39,px=x+Math.cos(an)*9,pz=z+Math.sin(an)*9;if(!NW.roadAt(px,pz,2.2)&&waterLv(px,pz)==null&&urbD(px,pz)>8)ok=[px,pz,an];}if(!ok)continue;
        const[px,pz,an]=ok,g=gH(px,pz),ry=-an+Math.PI/2;pb.add(GB,0xcfc6b6,px,g+0.25,pz,ry,1.5,0.5,1.2);pb.add(GB,0xf1ebdf,px,g+1.4,pz,ry,1.2,1.9,0.9);pb.add(GCo,0xa4523a,px,g+2.65,pz,ry+0.785,1.45,0.75,1.45);
        const fx=px-Math.cos(an)*0.46,fz=pz-Math.sin(an)*0.46;pb.add(GB,0x34404e,fx,g+1.55,fz,ry,0.6,0.85,0.06);pb.add(GB,0xe8d9a8,fx,g+1.48,fz,ry,0.22,0.42,0.07);pb.add(GB,0xc8402e,fx-Math.sin(ry)*0.25,g+0.75,fz-Math.cos(ry)*0.25,ry,0.14,0.18,0.14);
        addSeg(T,px-0.7,pz,px+0.7,pz);addSeg(T,px,pz-0.6,px,pz+0.6);}}
      finally{NW.yh=yh0;}if(trees)HDT.buildFar(T);}
    // strade senza uscita / chiuse: transenna bianca e rossa e cartello "STRADA CHIUSA" in fondo
    // (v212) vicino a un parcheggio la strada non è «chiusa»: finisce nel parcheggio
    function nearLot(x,z,m){const ti=Math.floor(x/TS),tj=Math.floor(z/TS);for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){const al=areaT.get(tk(ti+di,tj+dj));if(!al)continue;for(const ai of al){const[kind,ring]=NW.J.areas[ai];if(kind!==3)continue;const n=ring.length/2;let ins=false;for(let i=0,j=n-1;i<n;j=i++){const xi=ring[i*2],zi=ring[i*2+1],xj=ring[j*2],zj=ring[j*2+1];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)ins=!ins;if(!ins){const ex=xj-xi,ez=zj-zi,l2=ex*ex+ez*ez||1;let t=((x-xi)*ex+(z-zi)*ez)/l2;t=t<0?0:t>1?1:t;if(Math.hypot(x-xi-t*ex,z-zi-t*ez)<m)return true;}}if(ins)return true;}}return false;}
    function deadEnds(T,pb){const l=segT.get(T.key);if(!l)return;const x0=T.i*TS,z0=T.j*TS;
      for(let q=0;q<l.length;q+=2){const R=NW.roads[l[q]],i=l[q+1];if(R.priv||R.t||R.b)continue;for(const end of[0,1]){if(end===0&&i!==0)continue;if(end===1&&i!==R.N-2)continue;
        const k=end?R.N-1:0,k2=end?R.N-2:1,ex=R.X[k],ez=R.Z[k];if(ex<x0||ex>=x0+TS||ez<z0||ez>=z0+TS)continue;if(NW.near(ex,ez,7).some(o=>o.R!==R))continue;if(nearLot(ex,ez,25))continue;
        const dx=R.X[k]-R.X[k2],dz=R.Z[k]-R.Z[k2],L=Math.hypot(dx,dz)||1,ux=dx/L,uz=dz/L,nx=-uz,nz=ux,px=ex-ux*1.2,pz=ez-uz*1.2,h=R.Hh[k]+0.02,ry=Math.atan2(-nz,nx),W=R.w+0.4;
        const nb=Math.max(2,Math.round(W/0.8));for(let b=0;b<nb;b++){const o=-W/2+(b+0.5)*W/nb;pb.add(GB,b%2?0xf2f2f2:0xd8241c,px+nx*o,h+0.9,pz+nz*o,ry,W/nb,0.28,0.06);}
        [-W/2,W/2].forEach(o=>pb.add(GB,0x3a3d40,px+nx*o,h+0.5,pz+nz*o,ry,0.08,1.0,0.08));addSeg(T,px-nx*W/2,pz-nz*W/2,px+nx*W/2,pz+nz*W/2);
        const sx=px+nx*(W/2+0.6),sz=pz+nz*(W/2+0.6);pb.add(GB,0x8a8f94,sx,h+1.1,sz,0,0.07,2.2,0.07);
        const sm=signMat('chiusa','STRADA CHIUSA','#f4f4f0','#c8201a'),sg=new THREE.Mesh(new THREE.PlaneGeometry(1.4,0.36),sm);sg.position.set(sx-ux*0.05,h+2.0,sz-uz*0.05);sg.rotation.y=Math.atan2(-ux,-uz);scene.add(sg);T.dobj.push(sg);
        const sb=sg.clone();sb.rotation.y+=Math.PI;sb.position.set(sx+ux*0.05,h+2.0,sz+uz*0.05);scene.add(sb);T.dobj.push(sb);}}}
    // spazi vuoti tra le case: giardinetti, mercati all'aperto, piccoli supermercati, chioschi, giochi per bambini
    const IFN=['SuperValdo','Spesa Facile','Market Ornella','Alimentari Rossi','Coop Valdovia','Il Mercatino'],KIO=[['EDICOLA','#1f4e8a'],['FIORI','#3f7d34'],['BAR','#8a2a1f'],['GELATI','#d07a1a'],['TABACCHI','#2a2a2a'],['PANINI','#a0521f']];
    const signMat=(key,txt,bg,fg)=>{const t=tex('ifs_'+key,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.font='bold '+(h*0.5)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,w/2,h/2+2);},512,96);return MT['ifm_'+key]||(MT['ifm_'+key]=new THREE.MeshStandardMaterial({map:t,roughness:0.6,emissiveMap:t,emissive:0xffffff,emissiveIntensity:0.25}));};
    // ---------- la piazza: pavimento in pietra, fontana o monumento, panchine, aiuole con alberi, lampioni, pennoni con le bandiere ----------
    const FLAG=(()=>{const hs=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};const cache={};
      const mat=(key,draw,w,h)=>{if(cache[key])return cache[key];const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;
        const m=new THREE.MeshStandardMaterial({map:t,side:THREE.DoubleSide,roughness:0.85});m.onBeforeCompile=sh=>{sh.uniforms.uT=WAVT;sh.uniforms.uWind=WIND.u;sh.vertexShader='uniform float uT;uniform vec4 uWind;\n'+sh.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=vec3(position);float fx=uv.x;
          float _wa=0.35+min(1.6,uWind.z);transformed.z+=(sin(uT*(2.2+_wa*1.6)+fx*5.5+position.y*0.8)*0.13+sin(uT*5.7+fx*9.0)*0.045)*fx*_wa;transformed.y-=0.22*fx*fx/(_wa+0.6);`);};m.customProgramCacheKey=()=>'flagw';return cache[key]=m;};
      // la bandiera della Valdovia: V a filo d'oro su verde bottiglia, con una cornice sottile
      const valdovia=()=>mat('vd',(g,w,h)=>{g.fillStyle='#1f5038';g.fillRect(0,0,w,h);g.strokeStyle='#e0bc58';g.lineWidth=h*0.02;g.strokeRect(h*0.06,h*0.06,w-h*0.12,h*0.88);
        g.lineWidth=h*0.045;g.lineJoin='round';g.beginPath();[[0.3,0.15],[0.42,0.15],[0.5,0.55],[0.58,0.15],[0.7,0.15],[0.555,0.85],[0.445,0.85]].forEach(([x,y],i)=>i?g.lineTo(x*w,y*h):g.moveTo(x*w,y*h));g.closePath();g.stroke();},384,256);
      const PAL=[['#f3efe6','#a8322b'],['#2c5a7a','#f3efe6'],['#e2b33c','#2b4a8a'],['#2e6b3a','#f3efe6'],['#7a2a3a','#e8c25a'],['#f3efe6','#2c5a7a'],['#c8402e','#e8c25a'],['#3a3a46','#e8b44c'],['#5a8ac0','#f3efe6'],['#e8e2d2','#2e6b3a']];
      // la bandiera del comune: due campi verticali e lo stemma che dice che tipo di posto è
      const comune=(name,emb)=>{const hh=hs(name),pal=PAL[hh%PAL.length],gold='#e0b04a';return mat('c_'+name,(g,w,h)=>{g.fillStyle=pal[0];g.fillRect(0,0,w/2,h);g.fillStyle=pal[1];g.fillRect(w/2,0,w/2,h);
        const cx=w/2,cy=h/2,u=h/10;g.fillStyle=gold;g.strokeStyle=gold;g.lineWidth=u*0.5;g.beginPath();g.arc(cx,cy,u*3.2,0,7);g.fillStyle='rgba(0,0,0,0.18)';g.fill();g.fillStyle=gold;
        if(emb==='torre'){g.fillRect(cx-u*1.2,cy-u*1.4,u*2.4,u*3.4);for(let k=0;k<3;k++)g.fillRect(cx-u*1.2+k*u*0.95,cy-u*2.1,u*0.5,u*0.8);g.fillStyle=pal[0];g.fillRect(cx-u*0.35,cy+u*0.9,u*0.7,u*1.1);}
        else if(emb==='onde'){for(let k=0;k<3;k++){g.beginPath();for(let x=-2.6;x<=2.6;x+=0.1){const y=cy+(k-1)*u*1.2+Math.sin(x*2.2)*u*0.35;x>-2.6?g.lineTo(cx+x*u,y):g.moveTo(cx+x*u,y);}g.stroke();}}
        else if(emb==='vetta'){g.beginPath();g.moveTo(cx-u*2.6,cy+u*1.2);g.lineTo(cx-u*0.4,cy-u*2.0);g.lineTo(cx+u*0.6,cy-u*0.6);g.lineTo(cx+u*1.2,cy-u*1.3);g.lineTo(cx+u*2.6,cy+u*1.2);g.closePath();g.fill();
          g.strokeStyle=pal[0];g.lineWidth=u*0.35;g.beginPath();for(let x=-2.2;x<=2.2;x+=0.1){const y=cy+u*1.9+Math.sin(x*2.6)*u*0.25;x>-2.2?g.lineTo(cx+x*u,y):g.moveTo(cx+x*u,y);}g.stroke();}
        else if(emb==='ruota'){g.beginPath();g.arc(cx,cy,u*1.6,0,7);g.fill();for(let k=0;k<8;k++){g.save();g.translate(cx,cy);g.rotate(k*Math.PI/4);g.fillRect(-u*0.35,-u*2.3,u*0.7,u*0.9);g.restore();}g.fillStyle=pal[1];g.beginPath();g.arc(cx,cy,u*0.6,0,7);g.fill();}
        else{for(const sd of[-1,1]){g.save();g.translate(cx+sd*u*0.5,cy+u*2);g.rotate(sd*0.35);g.fillRect(-u*0.12,-u*4,u*0.24,u*4);for(let k=0;k<5;k++)for(const s2 of[-1,1]){g.beginPath();g.ellipse(s2*u*0.35,-u*1.2-k*u*0.6,u*0.22,u*0.42,s2*0.5,0,7);g.fill();}g.restore();}}},384,256);};
      return window.__FLAG={valdovia,comune};})();
    function piazza(T,pb){const x0=T.i*TS,z0=T.j*TS;for(const P of PIAZ){if(P.x<x0||P.x>=x0+TS||P.z<z0||P.z>=z0+TS)continue;
      const S=P.S,ux=P.ux,uz=P.uz,nx=-uz,nz=ux,g=P.g,ry=Math.atan2(-uz,ux),at=(a,b)=>[P.x+ux*a+nx*b,P.z+uz*a+nz*b],r0=hsh(P.x|0,P.z|0);
      const box=(a,b,y,la,lb,h,col,geo=GB)=>{const[x,z]=at(a,b);pb.add(geo,col,x,g+y,z,ry,la,h,lb);};
      // basamento e lastricato
      box(0,0,-(g-P.h0)/2,S+0.6,S+0.6,g-P.h0,0x9a9082);
      const pm=roadMat('pv',2),pg=new THREE.PlaneGeometry(S,S,1,1);{const uv=pg.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*S/6,uv.getY(i)*S/6);}
      const pv=new THREE.Mesh(pg,pm);pv.rotation.set(-Math.PI/2,0,ry);pv.position.set(P.x,g+0.01,P.z);pv.receiveShadow=true;pv.userData.nomerge=1;scene.add(pv);T.dobj.push(pv);
      // disegno a raggiera nel selciato e cordolo attorno
      box(0,0,0.02,S*0.62,S*0.62,0.02,0xd6ccb8,GC);box(0,0,0.03,S*0.56,S*0.56,0.02,0xb3a893,GC);
      [[0,-S/2,S,0.35],[0,S/2,S,0.35],[-S/2,0,0.35,S],[S/2,0,0.35,S]].forEach(([a,b,la,lb])=>box(a,b,0.06,la,lb,0.12,0xd9d2c4));
      // al centro: fontana, monumento ai caduti o statua sul piedistallo
      const K=Math.max(1,S/28),cbox=(a,b,y,la,lb,h,col,geo)=>box(a*K,b*K,y*K,la*K,lb*K,h*K,col,geo);
      const kind=P.monu?'monu':['fontana','caduti','statua','fontana'][(r0*4)|0];
      if(kind==='fontana'){cbox(0,0,0.35,7,7,0.7,0xcfc6b6,GC);cbox(0,0,0.64,6.4,6.4,0.06,0x3f6f8f,GC);cbox(0,0,1.4,0.7,0.7,2.2,0xd6cfc0,GC);cbox(0,0,2.5,2.4,2.4,0.3,0xcfc6b6,GC);cbox(0,0,2.66,2.1,2.1,0.04,0x4a7fa8,GC);cbox(0,0,3.05,0.45,0.45,0.8,0xd6cfc0,GC);cbox(0,0,3.55,0.5,0.5,0.5,0xd6cfc0,GS);
        const[a,b]=at(0,0);for(let k=0;k<8;k++){const q=k/8*6.283;addSeg(T,a+Math.cos(q)*3.5*K,b+Math.sin(q)*3.5*K,a+Math.cos(q+0.785)*3.5*K,b+Math.sin(q+0.785)*3.5*K);}}
      else if(kind!=='monu'){cbox(0,0,0.25,4.4,4.4,0.5,0xbfb7a8);cbox(0,0,0.65,3.4,3.4,0.3,0xcac2b2);const[a,b]=at(0,0);addSeg(T,a-2.2*K,b-2.2*K,a+2.2*K,b+2.2*K);addSeg(T,a-2.2*K,b+2.2*K,a+2.2*K,b-2.2*K);
        if(kind==='caduti'){cbox(0,0,2.6,1.3,1.3,3.6,0xd8d0c0);cbox(0,0,5.6,0.8,0.8,2.6,0xd8d0c0);cbox(0,0,7.2,0.8,0.8,0.7,0xd8d0c0,GCo);cbox(0,0.66,2.6,0.9,0.04,0.6,0x2a2a2a);}
        else{cbox(0,0,2.1,1.6,1.6,2.6,0xd8d0c0);cbox(0,0,3.5,1.9,1.9,0.25,0xcac2b2);// statua in bronzo
          const bz=0x4a5a48;cbox(0,0,4.35,0.55,0.38,1.3,bz);cbox(0,0,5.25,0.62,0.42,0.6,bz);cbox(0,0,5.8,0.3,0.3,0.36,bz,GS);cbox(0.38,0,5.3,0.16,0.16,0.9,bz);cbox(-0.32,0.12,5.65,0.14,0.14,0.8,bz);}}
      // panchine rivolte verso il centro, aiuole con un albero agli angoli, lampioni in ghisa
      const nb=S>36?8:6;for(let k=0;k<nb;k++){const q=(k+0.5)/nb*6.283,rr=S*0.36,a=Math.cos(q)*rr,b=Math.sin(q)*rr,[x,z]=at(a,b),yr=ry-q+Math.PI/2;
        loose(T,pb,x,z,g,0.9,40,()=>{pb.add(GB,0x7a4f2c,x,g+0.46,z,yr,1.9,0.06,0.48);const bx=Math.cos(q)*0.22,bz2=Math.sin(q)*0.22;const[wx,wz]=[x+(ux*bx+nx*bz2),z+(uz*bx+nz*bz2)];pb.add(GB,0x7a4f2c,wx,g+0.78,wz,yr,1.9,0.42,0.05);
          for(const sd of[-0.8,0.8]){const[lx,lz]=[x+Math.cos(yr)*sd,z-Math.sin(yr)*sd];pb.add(GB,0x202224,lx,g+0.3,lz,yr,0.06,0.6,0.5);}});}
      for(const[sa,sb]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const a=sa*S*0.37,b=sb*S*0.37;box(a,b,0.25,3,3,0.5,0xcfc6b6);box(a,b,0.5,2.6,2.6,0.06,0x4f6e33);
        if(HDT){const[tx,tz]=at(a,b),sc=7.5+hsh(tx|0,tz|0)*2.5;HDT.add(T,{v:P.st==='alp'||P.st==='alpino'?'fir':P.st==='lido'||P.st==='porto'?'palm':'lin',x:tx,z:tz,m:new THREE.Matrix4().compose(new THREE.Vector3(tx,g+0.4,tz),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),r0*6),new THREE.Vector3(sc,sc,sc)),c:new THREE.Color(0.95,0.97,0.92)});}
        const[tx,tz]=at(a,b);addSeg(T,tx-1.5,tz,tx+1.5,tz);addSeg(T,tx,tz-1.5,tx,tz+1.5);}
      for(const[sa,sb]of[[0,-1],[0,1],[-1,0],[1,0]]){const a=sa*(S/2-1.2),b=sb*(S/2-1.2),[x,z]=at(a,b);pb.add(GC,0x1d2620,x,g+2,z,0,0.16,4,0.16);pb.add(GC,0x1d2620,x,g+0.25,z,0,0.4,0.5,0.4);pb.add(GB,0xf3e3b8,x,g+4.25,z,ry,0.42,0.55,0.42);pb.add(GCo,0x1d2620,x,g+4.7,z,0,0.6,0.35,0.6);addSeg(T,x-0.15,z,x+0.15,z);}
      // pennoni con la bandiera della Valdovia e quella del comune, davanti al municipio (o sul lato della piazza lontano dalla strada)
      let fx,fz,dx,dz;if(P.mun){const M=P.mun;fx=M.mx+M.fx*2.2;fz=M.mz+M.fz*2.2;dx=M.fz;dz=-M.fx;}else{const[a,b]=at(0,P.away*(S/2-2.5));fx=a;fz=b;dx=ux;dz=uz;}
      const fg=Math.max(g,gH(fx,fz)),FL=[FLAG.valdovia(),FLAG.comune(P.n,P.emb)];
      FL.forEach((m,k)=>{const sd=k?1.6:-1.6,x=fx+dx*sd,z=fz+dz*sd;pb.add(GC,0xd8dcde,x,fg+4.25,z,0,0.12,8.5,0.12);pb.add(GS,0xc8a040,x,fg+8.55,z,0,0.24,0.24,0.24);pb.add(GC,0x8a8e90,x,fg+0.2,z,0,0.5,0.4,0.5);addSeg(T,x-0.1,z,x+0.1,z);
        const fgm=new THREE.PlaneGeometry(2.4,1.6,12,4);fgm.translate(1.2,0,0);const f=new THREE.Mesh(fgm,m);f.position.set(x,fg+7.5,z);f.rotation.y=-WIND.dir;WIND.flags.push(f);f.castShadow=true;f.userData.nomerge=1;scene.add(f);T.dobj.push(f);});
      if(HDT)HDT.buildFar(T);
      if(P.mun){const M=P.mun,sm=signMat('mun_'+P.n,'MUNICIPIO','#e9e2d0','#3a3226'),sg=new THREE.Mesh(new THREE.PlaneGeometry(3.2,0.6),sm),ga=Math.max(M.g,gH(M.mx,M.mz));sg.position.set(M.mx+M.fx*0.08,ga+3.6,M.mz+M.fz*0.08);sg.rotation.y=Math.atan2(M.fx,M.fz);sg.userData.nomerge=1;scene.add(sg);T.dobj.push(sg);
        pb.add(GB,0x3a2a1e,M.mx+M.fx*0.05,ga+1.35,M.mz+M.fz*0.05,Math.atan2(M.fx,M.fz),2.0,2.7,0.1);pb.add(GB,0xd9d0bf,M.mx+M.fx*0.6,ga+6.6,M.mz+M.fz*0.6,Math.atan2(M.fx,M.fz),3.6,0.18,1.2);}
    }}
    function* infill(T,pb){let __t=performance.now();const x0=T.i*TS,z0=T.j*TS,C=NW.cityAt(x0+TS/2,z0+TS/2);if(!C||C.st==='industria')return;
      const POLY=[];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const bi of(bldT.get(tk(T.i+a,T.j+b))||[])){const r=NW.J.blds[bi][3];let mx=1e9,Mx=-1e9,mz=1e9,Mz=-1e9;for(let q=0;q<r.length;q+=2){mx=Math.min(mx,r[q]);Mx=Math.max(Mx,r[q]);mz=Math.min(mz,r[q+1]);Mz=Math.max(Mz,r[q+1]);}POLY.push([mx,Mx,mz,Mz,r]);}
      const dB=(x,z,lim)=>{let d=lim;for(const[mx,Mx,mz,Mz,r]of POLY){if(x<mx-d||x>Mx+d||z<mz-d||z>Mz+d)continue;let ins=false;const n=r.length/2;for(let i=0,j=n-1;i<n;j=i++){const xi=r[i*2],zi=r[i*2+1],xj=r[j*2],zj=r[j*2+1];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)ins=!ins;const ex=xj-xi,ez=zj-zi,l2=ex*ex+ez*ez||1;let t=((x-xi)*ex+(z-zi)*ez)/l2;t=t<0?0:t>1?1:t;d=Math.min(d,Math.hypot(x-xi-ex*t,z-zi-ez*t));}if(ins)return 0;}return d;};
      const plots=VX.malls().map(M=>[M.x,M.z,135]).concat(VX.civic().map(M=>[M.x,M.z,55])).concat(PIAZ.map(P=>[P.x,P.z,P.S*0.75+8]));
      const cand=[];for(let x=x0+6;x<x0+TS;x+=13)for(let z=z0+6;z<z0+TS;z+=13){if(performance.now()-__t>3){yield;__t=performance.now();}if(!NW.cityAt(x,z)||NW.lakeAt(x,z))continue;if(plots.some(p=>Math.hypot(p[0]-x,p[1]-z)<p[2]))continue;
        let dr=40,dir=null,rp=null;for(const q of NW.near(x,z,40)){if(q.R.c>=10)continue;const e=q.d-q.R.w/2-2.5;if(e<dr){dr=e;const R=q.R,i=q.i,ex=R.X[i+1]-R.X[i],ez=R.Z[i+1]-R.Z[i],l=Math.hypot(ex,ez)||1;dir=[ex/l,ez/l];rp=[R.X[i]+ex*q.t,R.Z[i]+ez*q.t,q.R.w];}}if(dr<3)continue;
        let dsg=30;for(const sg of segQ(x,z))for(const sg2 of [sg]){const ex=sg2[2]-sg2[0],ez=sg2[3]-sg2[1],l2=ex*ex+ez*ez||1e-9;let t=((x-sg2[0])*ex+(z-sg2[1])*ez)/l2;t=t<0?0:t>1?1:t;dsg=Math.min(dsg,Math.hypot(x-sg2[0]-ex*t,z-sg2[1]-ez*t));}
        const R=Math.min(dr+4,dB(x,z,30)-2,dsg-2);if(R>=6)cand.push([R,x,z,dir||[1,0],rp]);}
      cand.sort((a,b)=>b[0]-a[0]);const used=[];let nPlaced=0,trees=false;
      for(const[R,x,z,dir,rp]of cand){if(performance.now()-__t>3){yield;__t=performance.now();}if(nPlaced>=40)break;if(used.some(u=>Math.hypot(u[0]-x,u[1]-z)<u[2]+Math.min(R,14)+2))continue;
        // pendenza del lotto: su un declivio niente piazzali o giardini sospesi; le palazzine poggiano sul punto più basso, con lo zoccolo
        let hmn=1e9,hmx=-1e9;{const rr=Math.min(R,14);for(let a2=-1;a2<=1;a2++)for(let b2=-1;b2<=1;b2++){const hh=gH(x+a2*rr,z+b2*rr);hmn=Math.min(hmn,hh);hmx=Math.max(hmx,hh);}}const slopeL=hmx-hmn;if(slopeL>6)continue;
        const r=hsh(x|0,z|0),g=(slopeL>1.2?hmn:gH(x,z))+0.02,dx=dir[0],dz=dir[1],ry=Math.atan2(-dz,dx),P=(u,v)=>[x+dx*u-dz*v,z+dz*u+dx*v];
        const box=(u,v,y,lu,lv,h,col)=>{const[px,pz]=P(u,v);pb.add(GB,col,px,g+y,pz,ry,lu,h,lv);};
        const wall=(u0,v0,u1,v1)=>{const[a,b]=P(u0,v0),[c,d]=P(u1,v1);addSeg(T,a,b,c,d);};const rect=(lu,lv,cu=0,cv=0)=>{wall(cu-lu/2,cv-lv/2,cu+lu/2,cv-lv/2);wall(cu+lu/2,cv-lv/2,cu+lu/2,cv+lv/2);wall(cu+lu/2,cv+lv/2,cu-lu/2,cv+lv/2);wall(cu-lu/2,cv+lv/2,cu-lu/2,cv-lv/2);};
        let used_r=R;
        const lane=(w)=>{if(!rp)return;const vx=rp[0]-x,vz=rp[1]-z,d=Math.hypot(vx,vz);if(d<4||d>45)return;const ux=vx/d,uz=vz/d,len=d-rp[2]/2+0.3,mx=x+ux*len/2,mz=z+uz*len/2;pb.add(GB,0x3b3d40,mx,g+0.08,mz,Math.atan2(-uz,ux),len,0.06,w);};
        if(slopeL>1.2&&!(R>=10&&r<0.36))continue;
        if(R>=10&&r<0.36){// palazzina bassa (2-4 piani): riempie i vuoti tra le case
          const W=Math.max(9,Math.min(2*R-5,24)),D=Math.max(8,Math.min(2*R-5,14)),fl=2+((r*31)|0)%3,H=fl*3.1+0.5,PAL=[0xe3c590,0xd59a78,0xe8b49a,0xefe3c8,0xf0dc9c,0xc9d3b0,0xcfcac2,0xbfcad0,0xdcc8a8],c=PAL[(r*97|0)%PAL.length];
          const Z0=slopeL>1.2?slopeL+0.3:0;if(Z0)box(0,0,Z0/2-0.3,W+0.2,D+0.2,Z0+0.3,0x9a948a);   // zoccolo che segue il pendio
          box(0,0,Z0+H/2,W,D,H,c);box(0,0,Z0+H+0.3,W+0.3,D+0.3,0.6,0x8a857c);box(0,0,Z0+0.35,W+0.1,D+0.1,0.7,0x9a948a);
          const nw=Math.floor(W/3);for(let f=0;f<fl;f++)for(let k=0;k<nw;k++){const u=-W/2+1.5+k*3+(W-nw*3)/2,y=Z0+1.9+f*3.1;if(f===0&&k===(nw>>1)){box(u,D/2+0.03,Z0+1.3,1.6,0.08,2.4,0x2a2622);continue;}
            box(u,D/2+0.03,y,1.2,0.06,1.45,0x2f3a44);box(u,-D/2-0.03,y,1.2,0.06,1.45,0x2f3a44);box(u,D/2+0.05,y,1.4,0.06,0.12,0xe8e4dc);}
          const nd=Math.floor(D/3);for(let f=0;f<fl;f++)for(let k=0;k<nd;k++){const v=-D/2+1.5+k*3+(D-nd*3)/2,y=Z0+1.9+f*3.1;box(W/2+0.03,v,y,0.06,1.2,1.45,0x2f3a44);box(-W/2-0.03,v,y,0.06,1.2,1.45,0x2f3a44);}
          rect(W,D);used_r=Math.min(R,Math.hypot(W,D)/2+1);}
        else if(R>=11&&r<0.56){// parcheggio a pettine con corsia d'accesso dalla strada
          const Lu=Math.min(2*R-2,50),rows=R>=15?2:1,Lv=rows===2?17:11;box(0,0,0.08,Lu,Lv,0.06,0x3b3d40);lane(5.5);
          const ns=Math.floor((Lu-2)/2.6);for(let rr=0;rr<rows;rr++){const v=rows===2?(rr?5.5:-5.5):-2.5;for(let k=0;k<=ns;k++)box(-Lu/2+1+k*2.6,v,0.115,0.1,5,0.02,0xe8e8e0);
            for(let k=0;k<ns;k++){if(hsh(k*7+rr,x|0)>0.62)continue;const u=-Lu/2+2.3+k*2.6,[cx2,cz2]=P(u,v),kt=randType(),car=makeCar(/bus/.test(kt)?'utilitaria':kt,randColor(),false);
              car.position.set(cx2,g+0.11,cz2);car.rotation.y=ry+Math.PI/2+(hsh(k,rr+3)<0.5?0:Math.PI);scene.add(car);T.dobj.push(car);}}
          used_r=Math.min(R,Lu/2);}
        else if(R>=20&&r<0.84&&!VX.malls().some(M=>Math.hypot(M.x-x,M.z-z)<3500)&&hsh(T.i,T.j+77)<0.35){// piccolo supermercato (v227: solo lontano dai grandi centri commerciali, e di rado): capannone basso con insegna e posti auto
          const L=Math.min(32,R*1.3),W=Math.min(18,R*0.8),c=[0xe6dfd2,0xd9d4c8,0xcfc6b4][(r*30|0)%3];box(0,-W*0.25,2.6,L,W,5.2,c);box(0,-W*0.25,5.3,L+0.4,W+0.4,0.25,0x6a6e72);box(0,W*0.25+0.05,1.4,L*0.5,0.12,2.6,0x2a3540);
          box(0,W*0.25+0.3,2.8,L*0.55,1.0,0.12,0x2a5a9a);rect(L,W,0,-W*0.25);
          const nm=IFN[(r*IFN.length*7|0)%IFN.length],sm=signMat('s'+nm,nm.toUpperCase(),'#f4f1e8','#c8312e'),sg=new THREE.Mesh(new THREE.PlaneGeometry(L*0.45,L*0.45*0.19),sm);const[sx,sz]=P(0,W*0.25+0.12);sg.position.set(sx,g+4.4,sz);sg.rotation.y=ry;scene.add(sg);T.dobj.push(sg);
          for(let k=-2;k<=2;k++){box(k*3,W*0.25+5,0.02,0.1,4.6,0.02,0xf2f2f2);}
          // manifesti delle offerte ai lati della vetrina e sulla vetrina
          for(const e of[-1,1]){if(L*0.25+3.8>L/2)continue;const pm2=new THREE.Mesh(new THREE.PlaneGeometry(3,1.5),posterM(((r*97)|0)+(e>0?3:0)));const[px2,pz2]=P(e*(L*0.25+2.2),W*0.25+0.1);pm2.position.set(px2,g+2.2,pz2);pm2.rotation.y=ry;scene.add(pm2);T.dobj.push(pm2);}
          {const pm3=new THREE.Mesh(new THREE.PlaneGeometry(1.6,0.8),posterM(((r*31)|0)+1));const[px2,pz2]=P(-L*0.12,W*0.25+0.14);pm3.position.set(px2,g+1.5,pz2);pm3.rotation.y=ry;scene.add(pm3);T.dobj.push(pm3);}}
        else if(R>=16&&r<0.8){// mercato all'aperto: banchi con teli colorati e cassette
          const CL=[0xc8312e,0xf2f0e8,0x1f6e5a,0xe8b23a,0x2c4f8a,0x7a3a8a];for(let a=0;a<2;a++)for(let b=0;b<4;b++){const u=(b-1.5)*4.2,v=(a-0.5)*6,c=CL[(a*4+b+(r*10|0))%CL.length];
            box(u,v,0.45,3.2,1.2,0.9,0x8a6a4a);box(u,v,2.35,3.6,2.4,0.08,c);[[-1.6,-1.1],[1.6,-1.1],[-1.6,1.1],[1.6,1.1]].forEach(([pu,pv])=>box(u+pu,v+pv,1.17,0.06,0.06,2.35,0x5a5d60));
            for(let q=0;q<4;q++)box(u-1.2+q*0.8,v,0.98,0.5,0.4,0.16,[0xd23a2a,0xe8a020,0x6aa03a,0xf0d040][(q+b)%4]);rect(3.3,1.3,u,v);}used_r=Math.min(R,16);}
        else if(R>=8&&r<0.92){// giardinetto: prato, siepe, panchine, fontanella e qualche tiglio
          const S=Math.min(2*R-3,42);const gp=new THREE.Mesh(new THREE.PlaneGeometry(S,S),parkM);gp.rotation.set(-Math.PI/2,0,ry);gp.position.set(x,g+0.03,z);gp.receiveShadow=true;scene.add(gp);T.dobj.push(gp);
          // bordo del giardinetto: erba alta lasciata crescere in fila (al posto delle siepi a scatola); dentro la stessa erba, rasata
          if(!WGRASS){const GL=[],c=[[-S/2,S/2],[S/2,S/2],[S/2,-S/2],[-S/2,-S/2]];for(let k=0;k<3;k++){const[a0,a1]=[P(...c[k]),P(...c[k+1])];grassBorder(GL,a0[0],a0[1],a1[0],a1[1],x+k);}
            const im=new THREE.InstancedMesh(TUFTG,TUFTM,GL.length),Mx=new THREE.Matrix4(),Qq=new THREE.Quaternion(),Yv=new THREE.Vector3(0,1,0),Vv=new THREE.Vector3(),Sv=new THREE.Vector3(),Cc=new THREE.Color();
            GL.forEach(([px,pz,h,w,a2,col],q)=>{Qq.setFromAxisAngle(Yv,a2);Mx.compose(Vv.set(px,g-0.02,pz),Qq,Sv.set(w,h,w));im.setMatrixAt(q,Mx);im.setColorAt(q,Cc.setHex(col).convertSRGBToLinear());});im.receiveShadow=true;im.userData.tuft=[x,z];TUFTS.push(im);scene.add(im);T.dobj.push(im);}
          box(0,0,0.3,1.6,1.6,0.6,0xb8b0a0);box(0,0,0.62,1.3,1.3,0.04,0x4a7fa8);
          for(const sd of[-1,1]){const[bx,bz]=P(sd*S*0.28,-S*0.3);loose(T,pb,bx,bz,g,0.9,35,()=>{pb.add(GB,0x7a5a3a,bx,g+0.45,bz,ry,1.8,0.08,0.45);pb.add(GB,0x2a2b2d,bx,g+0.22,bz,ry,1.6,0.44,0.06);});}
          if(HDT){const nT=Math.min(9,2+Math.floor(S/7));for(let q=0;q<nT;q++){const a=q/nT*6.283+r*3,[tx,tz]=P(Math.cos(a)*S*0.3,Math.sin(a)*S*0.3),s=7+hsh(q,x|0)*3;
            HDT.add(T,{v:'lin',x:tx,z:tz,m:new THREE.Matrix4().compose(new THREE.Vector3(tx,gH(tx,tz)-0.15,tz),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),a),new THREE.Vector3(s,s,s)),c:new THREE.Color(0.95,0.97,0.92)});addSeg(T,tx-0.3,tz,tx+0.3,tz);}trees=true;}
          used_r=Math.min(R,S*0.75);}
        else if(R>=10&&r<0.97){// giochi per bambini: pavimento gommato, altalena, scivolo, recinto basso
          box(0,0,0.02,12,10,0.04,0xa0523a);[[-3,-1.5],[-3,1.5]].forEach(([u,v])=>box(u,v,1.1,0.1,0.1,2.2,0xd23a2a));box(-3,0,2.2,0.12,3.2,0.12,0xd23a2a);[-0.7,0.7].forEach(v=>box(-3,v,0.5,0.5,0.25,0.05,0x2a2a2a));
          box(2.5,0,1.0,1,1,2,0x2c6fb0);box(4.2,0,0.6,2.6,0.8,0.08,0xe8b23a);[[-6,0,0.1,10],[6,0,0.1,10],[0,-5,12,0.1],[0,5,12,0.1]].forEach(([u,v,lu,lv])=>box(u,v,0.45,lu,lv,0.9,0x2f6f3a));rect(12,10);used_r=Math.min(R,10);}
        else{// chiosco: edicola, fiori, bar, gelati…
          const K=KIO[(r*KIO.length*13|0)%KIO.length],col=parseInt(K[1].slice(1),16);box(0,0,1.3,3.2,2.4,2.6,col);box(0,0.4,2.75,3.8,3.4,0.15,0x2a2b2d);box(0,1.35,1.2,2.4,0.1,1.0,0xe8e4dc);
          const sm=signMat('k'+K[0],K[0],K[1],'#ffffff'),sg=new THREE.Mesh(new THREE.PlaneGeometry(2.8,0.5),sm);const[sx,sz]=P(0,1.22);sg.position.set(sx,g+2.4,sz);sg.rotation.y=ry;scene.add(sg);T.dobj.push(sg);rect(3.2,2.4);
          if(K[0]==='BAR'||K[0]==='GELATI'){const D=[];for(let q=0;q<2;q++){const[tx,tz]=P(-1.5+q*3,4);D.push(tx,g,tz,hsh(q,x|0));}T.deh=(T.deh||[]).concat(D);}used_r=6;}
        used.push([x,z,used_r]);nPlaced++;}
      if(trees&&HDT)HDT.buildFar(T);}
    // tavolini, sedie e ombrelloni dei dehors: si spostano se urtati, come i cassonetti
    const GDT=new THREE.CylinderGeometry(0.5,0.5,1,12).toNonIndexed(),GDU=new THREE.ConeGeometry(1,1,8).toNonIndexed(),UCOL=[0xc8312e,0xf2f0e8,0x1f6e5a,0xe8b23a,0x2c4f8a];
    function dehors(T,pb){const D=T.deh;if(!D)return;for(let k=0;k<D.length/4;k++){const x=D[k*4],y=D[k*4+1],z=D[k*4+2],r=D[k*4+3],a=r*6;
      loose(T,pb,x,z,y,0.9,18,()=>{pb.add(GDT,0xf0ece4,x,y+0.74,z,0,0.8,0.05,0.8);pb.add(GDT,0x3a3d40,x,y+0.37,z,0,0.1,0.74,0.1);pb.add(GDT,0x3a3d40,x,y+1.15,z,0,0.06,2.3,0.06);pb.add(GDU,UCOL[(r*UCOL.length)|0],x,y+2.25,z,a,1.25,0.5,1.25);});
      for(let j=0;j<2;j++){const cx=x+Math.cos(a+j*Math.PI)*0.75,cz=z+Math.sin(a+j*Math.PI)*0.75;loose(T,pb,cx,cz,y,0.3,4,()=>{pb.add(GB,0x6b4a30,cx,y+0.22,cz,a,0.42,0.45,0.42);pb.add(GB,0x6b4a30,cx-Math.cos(a+j*Math.PI)*0.2,y+0.62,cz-Math.sin(a+j*Math.PI)*0.2,a,0.42,0.4,0.05);});}}}
    // parcheggi a raso (aree di tipo 3 dal generatore): file di stalli a pettine con le corsie in mezzo, auto in sosta, qualche lampione.
    // Lo stallo dove parte il giocatore resta libero.
    // un'auto ferma si appoggia sulle quattro ruote: altezza e inclinazione dal terreno sotto le ruote (niente muso o coda dentro il suolo)
    function seatCar(c,x,z,ry,TT,off){const L=(TT&&TT.L)||4.2,W=(TT&&TT.W)||1.8,cx=Math.cos(ry),sx=-Math.sin(ry),zx=Math.sin(ry),zz=Math.cos(ry),h=(a,b)=>gH(x+cx*a+zx*b,z+sx*a+zz*b);
      const hf=(h(L*0.4,W*0.4)+h(L*0.4,-W*0.4))/2,hb=(h(-L*0.4,W*0.4)+h(-L*0.4,-W*0.4))/2,hp=(h(L*0.4,W*0.4)+h(-L*0.4,W*0.4))/2,hn=(h(L*0.4,-W*0.4)+h(-L*0.4,-W*0.4))/2;
      c.rotation.order='YXZ';c.rotation.set(-Math.atan2(hp-hn,W*0.8),ry,Math.atan2(hf-hb,L*0.8));c.position.set(x,Math.max((hf+hb)/2,gH(x,z))+off,z);}
    function lots(T,pb){const al=areaT.get(T.key);if(!al)return;al.forEach(ai=>{const[kind,ring]=NW.J.areas[ai];if(kind!==3)return;const S=lotStalls(ring),rnd=k=>hsh(ai*131+k,ai*7+3),big=S.length>24;let nc=0;
      const mine=S.reduce((b,q,k)=>{const d=Math.min(...NW.J.starts.map(t=>Math.hypot(t[1]-q.x,t[2]-q.z)));return d<b[0]?[d,k]:b;},[1e9,-1])[1];
      S.forEach((q,k)=>{const h=gH(q.x,q.z)+0.07;pb.add(GB,0xe8e8e2,q.x-q.tx*1.3,h,q.z-q.tz*1.3,q.ry,0.1,0.012,4.8);
        if(k===mine&&Math.min(...NW.J.starts.map(t=>Math.hypot(t[1]-q.x,t[2]-q.z)))<40)return;
        // (v213) nei parcheggi grandi qualche stallo diventa un'aiuola con un albero: niente distese di asfalto vuote
        if(big&&k!==mine&&rnd(k+11)<0.13&&HDT){const g0=gH(q.x,q.z);pb.add(GB,0xcfc6b6,q.x,g0+0.12,q.z,q.ry,2.3,0.24,4.4);pb.add(GB,0x4f6e33,q.x,g0+0.25,q.z,q.ry,2.0,0.04,4.1);
          const st=(NW.cityAt(q.x,q.z)||{}).st,sc=6.5+rnd(k+13)*2.5;HDT.add(T,{v:st==='alp'||st==='alpino'?'fir':st==='lido'||st==='porto'?'palm':'lin',x:q.x,z:q.z,m:new THREE.Matrix4().compose(new THREE.Vector3(q.x,g0+0.25,q.z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),rnd(k+17)*6.283),new THREE.Vector3(sc,sc,sc)),c:new THREE.Color(0.95,0.97,0.92)});addSeg(T,q.x-q.fx*1.8,q.z-q.fz*1.8,q.x+q.fx*1.8,q.z+q.fz*1.8);return;}
        if(rnd(k)<0.62*LIGK&&nc<44*LIGK){const ty=randType();if(/bus|zil|camion/.test(ty))return;const c=makeCar(ty,randColor(),false);seatCar(c,q.x,q.z,Math.atan2(-q.fz,q.fx)+(rnd(k+5)<0.25?Math.PI:0),TYPES[ty],0.06);scene.add(c);T.dobj.push(c);nc++;
          const TT=TYPES[ty];addSeg(T,q.x-q.fx*TT.L/2,q.z-q.fz*TT.L/2,q.x+q.fx*TT.L/2,q.z+q.fz*TT.L/2);}});
      // recinto (v180): muretto in città, guard rail fuori; resta aperto dove arriva la strada d'accesso (e dove passa qualunque strada)
      // (v212) niente recinto: i parcheggi sono aperti, si entra e si esce da ogni lato
      if(false){const n=ring.length/2;let ar=0;for(let q=0;q<n;q++){const p2=(q+1)%n;ar+=ring[q*2]*ring[p2*2+1]-ring[p2*2]*ring[q*2+1];}const sg=ar>0?1:-1,city=!!NW.cityAt(ring[0],ring[1]);
        for(let q=0;q<n;q++){const ax=ring[q*2],az=ring[q*2+1],bx=ring[(q+1)%n*2],bz=ring[(q+1)%n*2+1],L=Math.hypot(bx-ax,bz-az);if(L<1)continue;const tx=(bx-ax)/L,tz=(bz-az)/L,ix=-tz*sg*0.35,iz=tx*sg*0.35,r=Math.atan2(-tz,tx),st=2;
          for(let d=0;d<L-0.2;d+=st){const e=Math.min(L,d+st),mx=ax+tx*(d+e)/2+ix,mz=az+tz*(d+e)/2+iz;if(NW.near(mx,mz,2.2).some(q2=>!q2.R.t&&q2.R.c<=9))continue;const g=gH(mx,mz),len=e-d+0.02;
            if(city){pb.add(GB,0xb9b1a3,mx,g+0.32,mz,r,len,0.7,0.3);pb.add(GB,0xd2cbbd,mx,g+0.7,mz,r,len,0.06,0.36);if(hsh((mx*7)|0,(mz*3)|0)<0.018)cat(pb,mx,g+0.73,mz,r+(hsh(mx|0,mz|0)<0.5?0:Math.PI),[0x2b2b2b,0xd08a3e,0xf2efe8,0x8a8178][(hsh(mz|0,mx|0)*4)|0]);}
            else{pb.add(GB,0x9aa1a7,mx,g+0.62,mz,r,len,0.3,0.05);pb.add(GB,0x7d8389,ax+tx*d+ix,g+0.45,az+tz*d+iz,r,0.1,0.9,0.1);}
            addSeg(T,ax+tx*d+ix,az+tz*d+iz,ax+tx*e+ix,az+tz*e+iz);}}}
      // lampioni a metà delle file
      const L=lotStalls(ring,true);L.forEach(q=>{const h=gH(q.x,q.z);pb.add(GC6,0x6e7276,q.x,h+4,q.z,0,0.12,8,0.12);pb.add(GB,0x3a3d40,q.x,h+8,q.z,q.ry,1.1,0.18,0.4);});});}
    // ---------- dettagli di vita (v182): panni stesi fra le case nelle vie strette, vasi di fiori davanti ai portoni,
    // fili della luce su pali di legno lungo le strade di campagna, qualche gatto sui muretti. Tutto nella mesh d'arredo della zona, i fili in un solo disegno ----------
    const LIFE=window.__life={panni:0,vasi:0,pali:0,gatti:0};const WIRE_M=new THREE.LineBasicMaterial({color:0x2b2a28});const CLOTH=[0xf2efe6,0xe9c46a,0x9cc5e8,0xe76f51,0xf4a6b8,0xffffff,0x8fbf8f,0xd8d0f0];
    function life(T,pb){const l=segT.get(T.key);if(!l)return;const x0=T.i*TS,z0=T.j*TS,rk=(a,b)=>hsh(T.i*977+a,T.j*131+b),WP=[],POLES=new Map();
      for(let q=0;q<l.length;q+=2){const ri=l[q],i=l[q+1],R=NW.roads[ri];if(R.t||R.b||R.priv||R.c<4||R.c>8)continue;const a=R.cum[i],L=R.cum[i+1]-a;if(L<6)continue;
        const tx=(R.X[i+1]-R.X[i])/L,tz=(R.Z[i+1]-R.Z[i])/L,nx=-tz,nz=tx,ry=Math.atan2(-tz,tx),city=NW.cityAt(R.X[i],R.Z[i]);
        if(city){
          // panni stesi: vie strette con case su entrambi i lati
          if(R.c>=6&&R.w<8.5)for(let s=Math.ceil((a-9)/31)*31+9;s<a+L-3;s+=31){if(rk(ri,s|0)>0.38)continue;const t=(s-a)/L,x=R.X[i]+tx*(s-a),z=R.Z[i]+tz*(s-a),h=R.Hh[i]+(R.Hh[i+1]-R.Hh[i])*t,o=R.w/2+(NW.SWW||4)+0.4;
            const ax=x+nx*o,az=z+nz*o,bx=x-nx*o,bz=z-nz*o;if(!nearBld(ax,az,3.2)||!nearBld(bx,bz,3.2)||NW.nearJ(x,z,14))continue;const y=h+5.6+rk(s|0,ri)*2.4,sag=0.45,N=6;LIFE.panni++;
            for(let k=0;k<N;k++){const u0=k/N,u1=(k+1)/N,y0=y-sag*4*u0*(1-u0),y1=y-sag*4*u1*(1-u1);WP.push(ax+(bx-ax)*u0,y0,az+(bz-az)*u0,ax+(bx-ax)*u1,y1,az+(bz-az)*u1);}
            const nc=4+((rk(ri,(s|0)+3)*4)|0);for(let k=0;k<nc;k++){const u=(k+1)/(nc+1)+(rk(k,s|0)-0.5)*0.05,yy=y-sag*4*u*(1-u),cx=ax+(bx-ax)*u,cz=az+(bz-az)*u,w=0.45+rk(k,ri)*0.4,hh=0.5+rk(ri,k)*0.5;
              pb.add(GB,CLOTH[((rk(k+7,s|0)*CLOTH.length)|0)],cx,yy-hh/2-0.03,cz,ry+Math.PI/2,w,hh,0.03);/* il panno sta nel piano del filo: chi guida lo vede di fronte */}}
          // vasi di fiori accanto ai portoni, contro il muro
          for(let s=Math.ceil((a-5)/17)*17+5;s<a+L-2;s+=17){if(rk(ri+5,s|0)>0.3)continue;const sd=rk(s|0,ri+9)<0.5?1:-1,o=R.w/2+(NW.SWW||4)-0.35,x=R.X[i]+tx*(s-a)+nx*sd*o,z=R.Z[i]+tz*(s-a)+nz*sd*o;
            if(!NW.swRoad(R)||!nearBld(x+nx*sd*0.8,z+nz*sd*0.8,2.6)||NW.nearJ(x,z,12))continue;const g=R.Hh[i]+NW.SWH;
            LIFE.vasi++;for(const d of[-0.55,0.55]){const px=x+tx*d,pz=z+tz*d,fc=[0xd94f4f,0xf2a03d,0xe86fa6,0xf5f0e6,0xb085e0][((rk(px|0,pz|0)*5)|0)];
              pb.add(GC,0xb5653b,px,g+0.22,pz,0,0.42,0.44,0.42);pb.add(GS,0x3f7d3a,px,g+0.6,pz,0,0.55,0.45,0.55);
              for(let f=0;f<5;f++){const fa=f*1.26+rk(f,px|0)*0.5;pb.add(GS,fc,px+Math.cos(fa)*0.18,g+0.72+rk(f,pz|0)*0.08,pz+Math.sin(fa)*0.18,0,0.13,0.13,0.13);}}}}
        else if(R.c>=5&&R.c<=8&&hsh(ri,4407)<0.5){
          // pali di legno e fili della luce lungo le strade di campagna
          const sd=hsh(ri,4408)<0.5?1:-1,o=R.w/2+2.6;
          for(let s=Math.ceil(a/38)*38;s<a+L;s+=38){const x=R.X[i]+tx*(s-a)+nx*sd*o,z=R.Z[i]+tz*(s-a)+nz*sd*o;if(onRoadW(x,z,0.6)||nearBld(x,z,1.5))continue;const g=gH(x,z);
            LIFE.pali++;pb.add(GC6,0x6b4a2f,x,g+3.9,z,0,0.2,7.8,0.2);pb.add(GB,0x5a3e27,x,g+7.35,z,ry,0.12,0.12,1.4);
            const tops=[[x+nx*0.6,g+7.45,z+nz*0.6],[x-nx*0.6,g+7.45,z-nz*0.6]];(POLES.get(ri)||POLES.set(ri,[]).get(ri)).push([s,tops]);}}}
      // i fili da un palo al successivo della stessa strada (i pali stanno su tratti diversi della strada)
      POLES.forEach(L=>{L.sort((p,q)=>p[0]-q[0]);for(let j=1;j<L.length;j++){if(L[j][0]-L[j-1][0]>40)continue;const prev=L[j-1][1],tops=L[j][1];
            for(let w=0;w<2;w++){const A=prev[w],B=tops[w],D=Math.hypot(B[0]-A[0],B[2]-A[2]),sag=Math.min(1.1,D*0.025),N=5;
              for(let k=0;k<N;k++){const u0=k/N,u1=(k+1)/N;WP.push(A[0]+(B[0]-A[0])*u0,A[1]+(B[1]-A[1])*u0-sag*4*u0*(1-u0),A[2]+(B[2]-A[2])*u0,A[0]+(B[0]-A[0])*u1,A[1]+(B[1]-A[1])*u1-sag*4*u1*(1-u1),A[2]+(B[2]-A[2])*u1);}}}});
      if(WP.length){const g=new THREE.BufferGeometry();for(let k=0;k<WP.length;k+=3){WP[k]-=x0;WP[k+2]-=z0;}g.setAttribute('position',new THREE.Float32BufferAttribute(WP,3));const m=new THREE.LineSegments(g,WIRE_M);m.position.set(x0,0,z0);m.userData.nomerge=1;scene.add(m);T.dobj.push(m);}}
    // un gatto seduto (corpo, testa, orecchie, coda): sui muretti dei parcheggi e dei giardini
    function cat(pb,x,y,z,ry,col){LIFE.gatti++;pb.add(GS,col,x,y+0.14,z,ry,0.26,0.3,0.42);pb.add(GS,col,x+Math.cos(ry)*0.16,y+0.36,z-Math.sin(ry)*0.16,ry,0.19,0.18,0.19);
      for(const e of[-1,1])pb.add(GCo,col,x+Math.cos(ry)*0.17-Math.sin(ry)*0.06*e,y+0.48,z-Math.sin(ry)*0.17-Math.cos(ry)*0.06*e,ry,0.06,0.09,0.06);
      pb.add(GC6,col,x-Math.cos(ry)*0.2,y+0.1,z+Math.sin(ry)*0.2,ry,0.04,0.32,0.04,0,1.2);}
    // la zona di una mattonella si costruisce a pezzi, un passo per fotogramma (prima tutta insieme: scatti di 200-800 ms in città)
    const VXS=[['signs',buildSigns],['city',city],['lots',lots],['piazza',piazza],['infill',infill],['dehors',dehors],['dead',deadEnds],['fields',fields],['campagna',campagna],['grim',grim],['fringe',fringe],['civic',civicBuild],['industry',industry],['alpine',alpine],['country',country],['life',life]]
      .filter(([n])=>!ULTRA||!['city','infill','dehors','life'].includes(n));   // ultraleggera: senza arredo minuto
    let JOB=null,tuftT=0;const TUFTS=[];
    function job(T){T.__wr=0;return{T,dl:T.dobj,n0:T.dobj.length,pb:PB(T.i*TS,T.j*TS),k:0,done:false};}
    function jobStep(J){const T=J.T,P=window.__prof;if(!T.det||T.dobj!==J.dl){J.done=true;return;}
      if(J.it){const n=J.itn,t=P?performance.now():0;let d=true;try{d=J.it.next().done;}catch(e){console.warn('varietà',n,e);}if(d)J.it=null;
        if(P){const dd=performance.now()-t,q=P['vx.'+n]||(P['vx.'+n]={n:0,tot:0,max:0});q.n++;q.tot+=dd;q.max=Math.max(q.max,dd);}return;}
      if(J.k<VXS.length){const[n,f]=VXS[J.k++];const t=P?performance.now():0;try{const r=f(T,J.pb);if(r&&typeof r.next==='function'){J.it=r;J.itn=n;}}catch(e){console.warn('varietà',n,e);}
        if(P){const d=performance.now()-t,q=P['vx.'+n]||(P['vx.'+n]={n:0,tot:0,max:0});q.n++;q.tot+=d;q.max=Math.max(q.max,d);}return;}
      const t1=P?performance.now():0;jobEnd(J);J.done=true;
      if(P){const d=performance.now()-t1,q=P['vx.merge']||(P['vx.merge']={n:0,tot:0,max:0});q.n++;q.tot+=d;q.max=Math.max(q.max,d);}}
    function jobEnd(J){const T=J.T,n0=J.n0,pb=J.pb;for(const m of pb.meshes()){m.userData.nomerge=1;m.userData.small=1;scene.add(m);T.dobj.push(m);}
      try{const L=T.dobj.slice(n0).filter(o=>!o.isSprite&&!o.isLight&&!o.isInstancedMesh);L.forEach(o=>o.updateMatrixWorld(true));mergeStatic({children:L},null,m=>{scene.add(m);T.dobj.push(m);},true);}catch(e){console.warn('unione zona',e);}
      // tutto ciò che non si muove: niente ricalcolo delle matrici a ogni fotogramma
      for(let q=n0;q<T.dobj.length;q++){const o=T.dobj[q];if(o.isSprite||!o.matrixAutoUpdate||o.userData.mixer||o.userData.mov)continue;o.updateMatrixWorld(true);o.traverse(c=>{c.matrixAutoUpdate=false;});}try{FUSE.mark(T);}catch(e){}}
    function build(T){const J=job(T);while(!J.done)jobStep(J);}
    build=PROF('vx',build);
    function drop(T){const qi=Q.indexOf(T);if(qi>=0)Q.splice(qi,1);if(JOB&&JOB.T===T)JOB.done=true,JOB=null;for(let q=FA.length-1;q>=0;q--)if(FA[q].T===T)FA.splice(q,1);for(let q=FIRE.length-1;q>=0;q--)if(FIRE[q].T===T)FIRE.splice(q,1);for(let q=SMK.length-1;q>=0;q--)if(SMK[q].T===T)SMK.splice(q,1);}
    function update(dt,force){const t0=performance.now();
      if((tuftT-=dt)<=0){tuftT=0.4;const cx=camera.position.x,cz=camera.position.z;for(let q=TUFTS.length-1;q>=0;q--){const im=TUFTS[q];if(!im.parent){TUFTS.splice(q,1);continue;}const[x,z]=im.userData.tuft;im.visible=Math.abs(x-cx)+Math.abs(z-cz)<110;}}
      if(force){if(JOB){while(!JOB.done)jobStep(JOB);JOB=null;}while(Q.length){const T=Q.shift();if(T.det)build(T);}}
      else for(let g=0;g<40&&performance.now()-t0<4;g++){if(!JOB){while(Q.length&&!Q[0].det)Q.shift();if(!Q.length)break;JOB=job(Q.shift());}jobStep(JOB);if(JOB.done)JOB=null;}
      const cx=camera.position.x,cz=camera.position.z,t=simT;FA.forEach(A=>animUpd(A,dt,t,cx,cz));
      {const I=SMKI(),M=I.m.instanceMatrix.array,O=I.aO.array,Rr=I.aR.array;let n=0;
        SMK.forEach(S=>{if(Math.abs(S.x-cx)+Math.abs(S.z-cz)>=1500)return;S.P.forEach(P=>{P.t=(P.t+dt*0.045)%1;P.r+=dt*0.05;if(n>=I.N)return;const u=P.t,ws=0.4+0.6*Math.min(1,WIND.s||0.4),b=Math.pow(u,1.5)*90*ws,tw=Math.sin(t*0.4+P.j)*u*5,sc=(2.5+u*u*55+u*10)*P.k,j=n*16;
          M.fill(0,j,j+16);M[j]=M[j+5]=M[j+10]=sc;M[j+15]=1;M[j+12]=S.x+Math.cos(WIND.dir)*b+Math.cos(P.j)*tw;M[j+13]=S.y+1+u*70*(1-0.3*ws);M[j+14]=S.z+Math.sin(WIND.dir)*b+Math.sin(P.j)*tw;O[n]=0.8*Math.min(1,u*12)*Math.pow(1-u,1.3);Rr[n]=P.r;n++;});});
        I.m.count=n;I.m.instanceMatrix.needsUpdate=true;I.aO.needsUpdate=true;I.aR.needsUpdate=true;if(scene.fog){I.u.fC.value.copy(scene.fog.color).convertLinearToSRGB();I.u.fN.value=scene.fog.near;I.u.fF.value=scene.fog.far;}}
      const blink=(t%0.8)<0.4;FIRE.forEach(F=>{if(F.trk){const m=F.trk;F.tt-=dt;let f=null,back=false;
          if(F.st==='in'){f=1;if(F.tt<=0){F.st='out';F.tt=13;}}
          else if(F.st==='out'){f=Math.max(0,F.tt/13);back=true;if(F.tt<=0){// al cancello: si immette nella strada e diventa traffico
              const d=Math.random()<0.5?1:-1,c=TRF.spawnAt(F.ri,F.ri_i,F.ri_u,F.tx*d,F.tz*d,'zil');if(c||Math.hypot(pl.x-F.p0[0],pl.z-F.p0[1])>90){F.st='away';F.tt=60+Math.random()*90;m.visible=false;}else F.tt=3;}}
          else if(F.st==='away'){if(F.tt<=0){F.st='arr';F.tt=13;m.visible=true;}}
          else if(F.st==='arr'){f=1-Math.max(0,F.tt/13);if(F.tt<=0){F.st='in';F.tt=30+Math.random()*50;}}
          if(f!=null){const e=f*f*(3-2*f);m.position.set(F.p0[0]+(F.p1[0]-F.p0[0])*e,F.g0+(F.g1-F.g0)*e,F.p0[1]+(F.p1[1]-F.p0[1])*e);m.rotation.y=F.ry+(back?Math.PI:0);}return;}
        if(F.sp){if(F.nt){F.sp.visible=nightLv>0.3;if(!F.sp.visible)return;}const f=0.85+0.3*Math.sin(t*13+F.ph)+0.15*Math.sin(t*31+F.ph*2);F.sp.scale.set(1.0*f,1.5*f,1);F.sp.position.y=F.y+0.1*Math.sin(t*7+F.ph);}
        else if(F.car){const u=F.car.userData;if(u.indL)u.indL.emissiveIntensity=blink?3:0;if(u.indR)u.indR.emissiveIntensity=blink?3:0;}});}
    return{civic,malls,tile,drop,update,FA,SIG,busy:()=>Q.length+(JOB?1:0),flush:()=>{if(JOB){while(!JOB.done)jobStep(JOB);JOB=null;}while(Q.length){const T=Q.shift();if(T.det)build(T);}}};})();
  // i dettagli di una zona (case, alberi, parchi, paesi) si costruiscono a pezzi tra un fotogramma e l'altro, come le strade
  let DQ=[];function detail(T){if(T.det)return;T.det=true;T.dobj=[];T.segs=[];const g=detailG(T);if(BSYNC){while(!g.next().done);}else{T.dgen=g;DQ.push([T,g]);}}
  function* detailG(T){let __t=performance.now();furniture(T);yield;__t=performance.now();const x0=T.i*TS,z0=T.j*TS,rnd=a=>hsh(T.i*131+a,T.j*977+a*7);
    if(HIDE){(bldT.get(T.key)||[]).forEach(bi=>{const b=NW.J.blds[bi],rg=b[3],n=rg.length/2;if(b[6]>2)return;for(let q=0;q<n;q++)addSeg(T,rg[q*2],rg[q*2+1],rg[(q+1)%n*2],rg[(q+1)%n*2+1]);});VX.tile(T);return;}
    // edifici: facciate per tipo, negozi al piano terra sul lato della strada, tetti a falde o piani
    const bl=bldT.get(T.key);if(bl){const GG=FAC.map(()=>({P:[],C:[],U:[],I:[]})),G1={P:[],C:[],U:[],I:[]},GB={P:[],C:[],U:[],I:[]},RP=[],RC=[],RI=[],TP=[],TU=[],TI=[],TC=[],DP=[],DU=[],DI=[],XP=[],XU=[],XI=[],SP=[],SU=[],SI=[],AP=[],AC=[],AI=[],NEONC=[],NPa=[[],[],[],[]],NUa=[[],[],[],[]],NIa=[[],[],[],[]],DH=[],ENT=[],LGP=[],LGU=[],LGI=[],CRP=[],SPI=[],PSP=[],PSU=[],PSI=[],col=new THREE.Color(),DOORS=[],FACS=[],CHIM=[],CHC=[],DORM=[],DOC=[];let qGnd=0;
      // (v213) luce cotta nei muri: più scuri alla base (ombra della strada, sporco), pieni verso l'alto. Calcolata qui una volta, non costa nulla durante il gioco
      const qSh=y=>{const f=Math.max(0,Math.min(1,(y-qGnd)/11));return 0.7+0.36*f*(2-f);};
      const quad=(G,ax,az,bx,bz,ya,yb,u0,u1,va,vb)=>{const s=G.P.length/3;G.P.push(ax-x0,ya,az-z0,bx-x0,ya,bz-z0,ax-x0,yb,az-z0,bx-x0,yb,bz-z0);G.U.push(u0,va,u1,va,u0,vb,u1,vb);const ka=qSh(ya),kb=qSh(yb);G.C.push(col.r*ka,col.g*ka,col.b*ka,col.r*ka,col.g*ka,col.b*ka,col.r*kb,col.g*kb,col.b*kb,col.r*kb,col.g*kb,col.b*kb);G.I.push(s,s+1,s+2,s+1,s+3,s+2);};
      const tri=(A,Uv,I,pts,uvs)=>{const s=A.length/3;pts.forEach(p=>A.push(p[0]-x0,p[1],p[2]-z0));uvs.forEach(u=>Uv.push(u[0],u[1]));I.push(s,s+1,s+2);};
      const _bf=bi=>{const b=NW.J.blds[bi],h=b[0],cc=b[1],gnd=b[2],ring=b[3],church=b[4],holes=b[5],mh=b[6]||0,kd=b[7]==null?0:b[7];let roof=b[8]||0;if(railHit(ring))return;   // (v255) niente case attraversate dalla ferrovia
        // un tetto a falde su cinque diventa un tetto piano a terrazza (non in montagna né nei borghi storici)
        if(roof===1&&h>8&&hsh(bi,401)<0.2){const st=(NW.cityAt(ring[0],ring[1])||{}).st;if(st!=='alpino'&&st!=='borgo'&&st!=='arte')roof=0;}const n=ring.length/2;if(n<3)return;
        // (v213) profilo dei paesi: le case basse a quattro lati con tetto piano prendono più spesso il tetto di coppi (non nella capitale né nelle zone industriali)
        if(roof===0&&n===4&&h>4&&h<20&&!church&&hsh(bi,409)<0.65){const st=(NW.cityAt(ring[0],ring[1])||{}).st;if(st&&st!=='capitale'&&st!=='industria')roof=1;}
        const blk=hsh(Math.floor(ring[0]/115)+911,Math.floor(ring[1]/115)+373),bseed=hsh(bi,77)<0.75?((blk*99991)|0):bi;   /* isolati con uno stile comune: moderno, storico, mattoni... */
        const k00=(kd&15)%FAC_N,k0=!FAC_HD&&[0,1,4,8,9].includes(k00)&&hsh(bi,77)<0.75?[8,9,0,1,4][(blk*5)|0]:k00,kind=church!==1&&h<40&&hsh(bi,313)<0.25&&inRough(ring[0],ring[1])?FAC_DER:FAC_HD?hdKind(k0,(NW.cityAt(ring[0],ring[1])||{}).st,h,bseed):k0,shopF=kind!==FAC_DER&&(kd&16)&&mh<0.5&&h>6,[FM,su,sv]=FAC[kind],G=GG[kind];
        qGnd=gnd;col.setHex(church===1?0xe4ddd0:cc).convertSRGBToLinear();if(kind===11||kind===12||kind===13||kind===17||kind===18||kind===14||kind===19||kind===16||kind===20||kind===15||kind===21||kind===22||(!FAC_HD&&[0,1,4,8,9,6].includes(kind))){
          // tinte realistiche (ocra, terracotta, salmone, crema, giallino, verde salvia, grigi, azzurrino), simili nello stesso isolato
          const PAL=[0xe3c590,0xd59a78,0xe8b49a,0xefe3c8,0xf0dc9c,0xc9d3b0,0xcfcac2,0xbfcad0,0xc98a6a,0xf2efe8,0xdcc8a8,0xb9a48a,0xb8543c,0xd49a3e,0xdcb44c,0xc46a40,0xa85c38,0xe4a8a0,0xeeb27e,0xa9ba8e,0xf2e08c,0x9c4c34,0xe9c9a4,0xc7b07a,0xd8826a,0xb6c3c8],PL=CPAL[(NW.cityAt(ring[0],ring[1])||{}).st]||PAL,pi=hsh(bi,3)<0.3?((blk*PL.length)|0):((hsh(bi,5)*PL.length)|0);   // intonaci italiani: ocre, rosso pompeiano, senape, terracotta, rosa, albicocca, salvia, giallo, mattone
          col.setHex(PL[pi%PL.length]).convertSRGBToLinear();const w=kind===13||kind===16||kind===20||kind===14||kind===19?0.35:0.92;col.setRGB(1-w+w*col.r*(0.94+0.12*hsh(bi,4)),1-w+w*col.g*(0.94+0.12*hsh(bi,4)),1-w+w*col.b*(0.94+0.12*hsh(bi,4)));}if((k00===3||k00===5)&&kind!==FAC_DER){const IP=[0xb8b2a6,0x9aa5ad,0x8f9a8a,0xa86a50,0x7d8a96,0xc9c2b0,0x6f7b72,0xd8d2c2,0x8a7a66],iv=hsh(bi,91);col.setHex(IP[(iv*IP.length)|0]).convertSRGBToLinear().multiplyScalar(0.8+0.25*hsh(bi,92));}const y0=mh>0.5?gnd:gnd-1.5,y1=gnd+h;
        let cx=0,cz=0;for(let q=0;q<n;q++){cx+=ring[q*2];cz+=ring[q*2+1];}cx/=n;cz/=n;
        // grattacieli tutti diversi: vetri colorati, gradoni, guglie e corone
        const tower=kind===2&&n===4&&h>45&&!church,tv=hsh(bi,61);let yTop=y1;
        if(tower){col.setHex([0x9fc3e8,0xa8d8c8,0xd8b890,0xe8e8ec,0x7a8494,0x8fd0d8,0xc8a0a8][(hsh(bi,63)*7)|0]).convertSRGBToLinear();if(tv<0.5&&h>70)yTop=gnd+h*(0.55+0.15*hsh(bi,64));}
        const GFok=!church&&!tower&&h>=6.5&&![2,5,7,20,FAC_DER].includes(kind)&&k00!==3&&k00!==5;   // piano terra con portoni: le file di finestre partono dal primo piano
        [ring].concat(holes||[]).forEach(rg=>{const n=rg.length/2;let per=0;for(let q=0;q<n;q++){const ax=rg[q*2],az=rg[q*2+1],bx=rg[(q+1)%n*2],bz=rg[(q+1)%n*2+1],L=Math.hypot(bx-ax,bz-az);
          const u0=per/su,u1=(per+L)/su;per+=L;
          if(church)quad(G1,ax,az,bx,bz,y0,y1,per/7-L/7,per/7,(y0-gnd)/6.4,h/6.4);
          else if(tower){const fu=[1,0.72,1.3,0.86,1.15][(hsh(bi,71)*5)|0],fv=[1,0.8,1.25,0.9][(hsh(bi,72)*4)|0];quad(G,ax,az,bx,bz,y0,yTop,u0*fu,u1*fu,sv?(y0-gnd)/sv*fv:0,sv?(yTop-gnd)/sv*fv:1);}
          else if(GFok){const GF=3.6,ub=(per-L)/8,ue=per/8;quad(GB,ax,az,bx,bz,y0,gnd+GF,ub,ue,(y0-gnd)/GF,1);
            // (v230) dove cadono i portoni (al centro di ogni tessera di 8 m): servono per i numeri civici
            if(L>3){const ux=(bx-ax)/L,uz=(bz-az)/L;for(let p=Math.ceil((per-L-4)/8)*8+4;p<=per-1.6;p+=8){const o=p-(per-L);if(o<1.6)continue;DOORS.push(ax+ux*o,az+uz*o,ux,uz,gnd);}}quad(G,ax,az,bx,bz,gnd+GF,yTop,u0,u1,0,sv?(yTop-gnd-GF)/sv:1);
            if(rg===ring&&sv&&L>3)FACS.push(ax,az,bx,bz,per-L,gnd+GF,yTop,su,sv,cx,cz,hsh(bi,91),kind,col.r,col.g,col.b);}   /* (v237) facciate per i dettagli (condizionatori, fioriere) */
          else quad(G,ax,az,bx,bz,y0,yTop,u0,u1,sv?(y0-gnd)/sv:0,sv?(yTop-gnd)/sv:1);
          if(!(mh>2))addSeg(T,ax,az,bx,bz);}});
        if(tower){const sh=yTop<y1?0.62+0.12*hsh(bi,65):1,rr=[];for(let q=0;q<4;q++)rr.push([cx+(ring[q*2]-cx)*sh,cz+(ring[q*2+1]-cz)*sh]);
          if(yTop<y1){// gradone: terrazza grigia e torre più stretta sopra
            const c0=col.clone();col.setRGB(0.42,0.43,0.45);const s0=RP.length/3;ring.slice(0,8).forEach((v,ii)=>{});for(let q=0;q<4;q++){RP.push(ring[q*2]-x0,yTop,ring[q*2+1]-z0);RC.push(col.r,col.g,col.b);}RI.push(s0,s0+1,s0+2,s0,s0+2,s0+3,s0,s0+2,s0+1,s0,s0+3,s0+2);col.copy(c0);
            let per=0;for(let q=0;q<4;q++){const[ax,az]=rr[q],[bx,bz]=rr[(q+1)%4],L=Math.hypot(bx-ax,bz-az);quad(G,ax,az,bx,bz,yTop,y1,per/su,(per+L)/su,sv?(yTop-gnd)/sv:0,sv?h/sv:1);per+=L;}}
          {let best=-1,bd=1e9;for(let q=0;q<4;q++){const mx=(ring[q*2]+ring[(q+1)%4*2])/2,mz=(ring[q*2+1]+ring[(q+1)%4*2+1])/2;let d=60;for(const r of NW.near(mx,mz,60))if(r.R.c<10)d=Math.min(d,r.d-r.R.w/2);if(d<bd){bd=d;best=q;}}
            const ax=ring[best*2],az=ring[best*2+1],bx=ring[(best+1)%4*2],bz=ring[(best+1)%4*2+1],L=Math.hypot(bx-ax,bz-az),tx=(bx-ax)/L,tz=(bz-az)/L,mx=(ax+bx)/2,mz=(az+bz)/2;let nx=-tz,nz=tx;if((mx-cx)*nx+(mz-cz)*nz<0){nx=-nx;nz=-nz;}
            const dw=Math.min(12,L*0.42),ry=Math.atan2(-tz,tx),ns=4,sh=0.17,top=gnd+ns*sh,B=(w,hh,d,u,y,M,k=0)=>{ENT.push([M,w,hh,d,mx+nx*u+tx*k,y,mz+nz*u+tz*k,ry]);};
            B(dw,4.4,0.35,0.12,top+2.2,'glass');B(dw+0.6,0.3,0.4,0.15,top+4.5,'steel');for(let k=-2;k<=2;k++)B(0.12,4.4,0.42,0.15,top+2.2,'steel',k*dw/4.4);
            B(dw+4,0.35,4.2,2.1,top+5.0,'steel');for(let k=0;k<ns;k++)B(dw+3+k*1.6,(ns-k)*sh,0.95,0.5+k*0.95,gnd+(ns-k)*sh/2,'stone');
            const fx=mx+nx*(0.5+ns*0.95),fz=mz+nz*(0.5+ns*0.95),hw=(dw+3+ns*1.6)/2;addSeg(T,fx-tx*hw,fz-tz*hw,fx+tx*hw,fz+tz*hw);}
          // corona luminosa in cima e/o guglia
          if(hsh(bi,66)<0.5){const c0=col.clone();col.setRGB(1,1,1);for(let q=0;q<4;q++){const[ax,az]=rr[q],[bx,bz]=rr[(q+1)%4];const vx=(ax+bx)/2-cx,vz=(az+bz)/2-cz,l=Math.hypot(vx,vz)||1;CRP.push([ax+vx/l*0.15,az+vz/l*0.15,bx+vx/l*0.15,bz+vz/l*0.15,y1-2.2,y1-0.6]);}col.copy(c0);}
          if(hsh(bi,67)<0.45)SPI.push([cx,cz,y1,h*(0.12+0.18*hsh(bi,68)),hsh(bi,69)<0.5]);}
        // negozi sul fronte (lato 0)
        if(shopF&&n===4){const ax=ring[0],az=ring[1],bx=ring[2],bz=ring[3],L=Math.hypot(bx-ax,bz-az),tx=(bx-ax)/L,tz=(bz-az)/L;let nx=-tz,nz=tx;const mx=(ax+bx)/2,mz=(az+bz)/2;if((mx-cx)*nx+(mz-cz)*nz<0){nx=-nx;nz=-nz;}
          const rx=nz,rz=-nx,k=Math.max(1,Math.round(L/6.2)),seg=L/k,gy=Math.max(gnd,NW.H(mx+nx*1.2,mz+nz*1.2))+0.02;
          const cty=NW.cityAt(cx,cz),dC=cty?Math.hypot(cx-cty.wx,cz-cty.wz)/cty.r1:0.8,tour=cty?TOURIST.has(cty.n):true,zq=zoneAt(cx,cz),zone=tour&&hsh(bi,7)<0.6?'t':zq==='lusso'||zq==='affari'?'c':zq==='malf'||zq==='pop'?'p':dC<0.32?'c':dC<0.68?'s':'p';
          for(let q=0;q<k;q++){const cell=shopPick(zone,hsh(bi,q)),[u0,v0,u1s,v1]=shopUV(cell),c0=-L/2+q*seg+0.15,c1=c0+seg-0.3,ox=mx+nx*0.05,oz=mz+nz*0.05;
            const Lx=ox+rx*c0,Lz=oz+rz*c0,Rx=ox+rx*c1,Rz=oz+rz*c1,s0=SP.length/3;SP.push(Lx-x0,gy,Lz-z0,Rx-x0,gy,Rz-z0,Lx-x0,gy+3.6,Lz-z0,Rx-x0,gy+3.6,Rz-z0);SU.push(u0,v0,u1s,v0,u0,v1,u1s,v1);SI.push(s0,s0+1,s0+2,s0+1,s0+3,s0+2);
            if(SHOPS[cell][6]||(['bar','pub','food','gel','sweet','moda'].includes(SHOPS[cell][3])&&hsh(bi,q+77)<0.5)){const kk=hsh(bi,q+311)<0.09?3:Math.abs(Math.floor(Lx*3.1+Lz*7.3))%3,NP=NPa[kk],NU=NUa[kk],NI=NIa[kk];const n0=NP.length/3;NEONC.push((Lx+Rx)/2+nx*0.6,gy+3.05,(Lz+Rz)/2+nz*0.6,kk);NP.push(Lx-x0+nx*0.03,gy+2.5,Lz-z0+nz*0.03,Rx-x0+nx*0.03,gy+2.5,Rz-z0+nz*0.03,Lx-x0+nx*0.03,gy+3.6,Lz-z0+nz*0.03,Rx-x0+nx*0.03,gy+3.6,Rz-z0+nz*0.03);const vv=v0+(v1-v0)*0.69;NU.push(u0,vv,u1s,vv,u0,v1,u1s,v1);NI.push(n0,n0+1,n0+2,n0+1,n0+3,n0+2);}
            if(['bar','food','gel','pub'].includes(SHOPS[cell][3])&&(zone==='t'||zone==='c')&&hsh(bi,q+31)<0.7){const mc=(c0+c1)/2;for(let j=0;j<2;j++){const off=(j-0.5)*2.2;DH.push(ox+rx*(mc+off)+nx*2.3,gy,oz+rz*(mc+off)+nz*2.3,hsh(bi,q+j+40));}}
            if(['bar','food','sweet','moda','shop','pub'].includes(SHOPS[cell][3])&&hsh(bi,q+50)<0.55){const ac=new THREE.Color([0xb8312f,0x2e6e3e,0xc9a227,0x1f4f8a,0x7a3b6b,0xd8d2c4][(hsh(bi,q+9)*6)|0]).convertSRGBToLinear(),s1=AP.length/3,ex=nx*1.4,ez=nz*1.4,y=gnd+3.25;
              AP.push(Lx-x0,y+0.6,Lz-z0,Rx-x0,y+0.6,Rz-z0,Lx+ex-x0,y,Lz+ez-z0,Rx+ex-x0,y,Rz+ez-z0);for(let t=0;t<4;t++)AC.push(ac.r,ac.g,ac.b);AI.push(s1,s1+2,s1+1,s1+1,s1+2,s1+3);}}}
        // balconi sporgenti sui fronti verso strada: a file sovrapposte o una balconata lunga al piano nobile
        if(GFok&&n===4&&h>9.5&&hsh(bi,411)<0.6&&NW.cityAt(cx,cz)){const fl=Math.floor((h-3.6)/3.1),sty=hsh(bi,412),nb0=ENT.length;
          for(let q=0;q<4&&ENT.length-nb0<400;q++){const ax=ring[q*2],az=ring[q*2+1],bx=ring[(q+1)%4*2],bz=ring[(q+1)%4*2+1],L=Math.hypot(bx-ax,bz-az);if(L<7)continue;
            const tx=(bx-ax)/L,tz=(bz-az)/L,mx=(ax+bx)/2,mz=(az+bz)/2;let nx=-tz,nz=tx;if((mx-cx)*nx+(mz-cz)*nz<0){nx=-nx;nz=-nz;}
            let near=false;for(const r of NW.near(mx+nx*6,mz+nz*6,8))if(r.R.c<10){near=true;break;}if(!near)continue;
            const ry=Math.atan2(-tz,tx),D=0.95+0.3*hsh(bi,414),B=(w,hh,d,u,k,y,M,cl,sh)=>ENT.push([M,w,hh,d,mx+nx*u+tx*k,y,mz+nz*u+tz*k,ry,cl,sh]);
            // (v245) balcone vero: lastra in pietra della tinta della casa con il bordo sagomato, mensole sotto, ringhiera in ferro (più spesso) o parapetto; vasi e piante su alcuni
            const sc=[Math.min(1,col.r*1.1+0.08),Math.min(1,col.g*1.1+0.07),Math.min(1,col.b*1.1+0.06)],sd=[sc[0]*0.82,sc[1]*0.8,sc[2]*0.78];
            const ir=hsh(bi,413)<0.72,put1=(k,w,y)=>{B(w,0.15,D,D/2,k,y,'stoneV',sc);B(w+0.08,0.07,0.07,D+0.01,k,y+0.02,'stoneV',sd);
              for(const s of[-1,1])B(0.16,0.34,D*0.75,D*0.4,k+s*(w/2-0.25),y-0.24,'stoneV',sd);if(w>3)B(0.16,0.34,D*0.75,D*0.4,k,y-0.24,'stoneV',sd);
              if(ir){const ns=Math.max(1,Math.round(w/2.4));for(let j=0;j<ns;j++)B(w/ns,0.86,0.012,D-0.03,k-w/2+(j+0.5)*w/ns,y+0.55,'rail');B(0.03,0.92,D,D/2,k-w/2+0.02,y+0.54,'iron');B(0.03,0.92,D,D/2,k+w/2-0.02,y+0.54,'iron');B(w,0.05,0.07,D-0.03,k,y+1.0,'iron');B(w,0.035,0.035,D-0.03,k,y+0.14,'iron');}
              else{B(w,0.85,0.1,D-0.05,k,y+0.5,'stoneV',sc);B(0.1,0.85,D,D/2,k-w/2,y+0.5,'stoneV',sc);B(0.1,0.85,D,D/2,k+w/2,y+0.5,'stoneV',sc);B(w+0.06,0.06,0.16,D-0.05,k,y+0.95,'stoneV',sd);}
              const hp=hsh(bi,(k*13|0)+(y*7|0));if(hp<0.45){const np=1+((hp*7)|0)%3;for(let j=0;j<np;j++){const kk=k-w/2+0.4+(w-0.8)*(np>1?j/(np-1):0.5),gc=hsh(bi+j,(y|0)+3);B(0.34,0.3,0.3,D-0.35,kk,y+0.23,'roofkit',[0.55,0.3,0.2]);B(0.5+gc*0.3,0.5+gc*0.4,0.45,D-0.35,kk,y+0.55+gc*0.1,'plant',gc<0.3?[0.2,0.38,0.14]:gc<0.6?[0.26,0.42,0.16]:[0.5,0.28,0.4],'p');}}};
            if(sty<0.35){const y=gnd+3.6;put1(0,L-1.6,y);}   // balconata lunga al primo piano
            else{const nc=Math.max(1,Math.round(L/6.5)),sp=L/nc;for(let c=0;c<nc;c++){if(hsh(bi,420+c+q*7)<0.3)continue;const k=-L/2+sp*(c+0.5);for(let f=0;f<fl-0;f++){if(sty>0.8&&f>1)break;put1(k,2.4,gnd+3.6+f*3.1);}}}}}
        // manifesti sui muri e portoni carrai verso il cortile
        if(n===4&&h>6&&!church&&k00!==3&&k00!==5&&NW.cityAt(cx,cz)){
          const side=(q,fn)=>{const ax=ring[q*2],az=ring[q*2+1],bx=ring[(q*2+2)%8],bz=ring[(q*2+3)%8],L=Math.hypot(bx-ax,bz-az);if(L<6)return;let nx=-(bz-az)/L,nz=(bx-ax)/L;const mx=(ax+bx)/2,mz=(az+bz)/2;if((mx-cx)*nx+(mz-cz)*nz<0){nx=-nx;nz=-nz;}
            const tx=(bx-ax)/L,tz=(bz-az)/L,sg=((tx*nz-tz*nx)>0?1:-1);fn(mx,mz,nx,nz,tx*sg,tz*sg,L);};
          if(hsh(bi,201)<0.2)side(hsh(bi,203)<0.5?1:3,(mx,mz,nx,nz,rx,rz,L)=>{const pi=(hsh(bi,204)*8)|0,u0=(pi%4)/4,u1=u0+0.25,v1=1-((pi/4)|0)/2,v0=v1-0.5,w=2.2,hh=3.0,o=(hsh(bi,205)-0.5)*(L-3),ox=mx+nx*0.05+rx*o,oz=mz+nz*0.05+rz*o,b=PSP.length/3,y=gnd+0.9;
            PSP.push(ox-rx*w/2-x0,y,oz-rz*w/2-z0,ox+rx*w/2-x0,y,oz+rz*w/2-z0,ox-rx*w/2-x0,y+hh,oz-rz*w/2-z0,ox+rx*w/2-x0,y+hh,oz+rz*w/2-z0);PSU.push(u0,v0,u1,v0,u0,v1,u1,v1);PSI.push(b,b+1,b+2,b+1,b+3,b+2);});
          if(!shopF&&hsh(bi,202)<0.3)side(0,(mx,mz,nx,nz,rx,rz,L)=>{const[u0,v0,u1,v1]=shopUV(SHOPS.length-1),w=3.2,ox=mx+nx*0.05,oz=mz+nz*0.05,b=SP.length/3,y=gnd+0.02;
            SP.push(ox-rx*w/2-x0,y,oz-rz*w/2-z0,ox+rx*w/2-x0,y,oz+rz*w/2-z0,ox-rx*w/2-x0,y+3.8,oz-rz*w/2-z0,ox+rx*w/2-x0,y+3.8,oz+rz*w/2-z0);SU.push(u0,v0,u1,v0,u0,v1,u1,v1);SI.push(b,b+1,b+2,b+1,b+3,b+2);});}
        // grattacieli brandizzati: logo di una grande azienda (inventata) in cima a due facce opposte, illuminato di sera
        if(n===4&&y1-gnd>50&&hsh(bi,91)<0.65){const li=(hsh(bi,92)*8)|0,[lu0,lv0,lu1,lv1]=[(li%2)/2,1-(((li/2)|0)+1)/4,(li%2)/2+0.5,1-((li/2)|0)/4];
          for(const f of [0,2]){const ax=ring[f*2],az=ring[f*2+1],bx=ring[(f*2+2)%8],bz=ring[(f*2+3)%8],L=Math.hypot(bx-ax,bz-az);if(L<14)continue;let nx=-(bz-az)/L,nz=(bx-ax)/L;const mx=(ax+bx)/2,mz=(az+bz)/2;if((mx-cx)*nx+(mz-cz)*nz<0){nx=-nx;nz=-nz;}
            const w=Math.min(L*0.92,36),h=w*0.5,tx=(bx-ax)/L,tz=(bz-az)/L,sgn=((tx*nz-tz*nx)>0?1:-1),yb=y1-h-1.5,ox=mx+nx*0.12,oz=mz+nz*0.12,Lx=ox-tx*w/2*sgn,Lz=oz-tz*w/2*sgn,Rx=ox+tx*w/2*sgn,Rz=oz+tz*w/2*sgn,b=LGP.length/3;
            LGP.push(Lx-x0,yb,Lz-z0,Rx-x0,yb,Rz-z0,Lx-x0,yb+h,Lz-z0,Rx-x0,yb+h,Rz-z0);LGU.push(lu0,lv0,lu1,lv0,lu0,lv1,lu1,lv1);LGI.push(b,b+1,b+2,b+1,b+3,b+2,b,b+2,b+1,b+1,b+2,b+3);}}
        // tetto
        if((roof===1||roof===2||roof===3)&&n===4&&!church){const c=[0,1,2,3].map(q=>[ring[q*2],ring[q*2+1]]),ov=roof>=2?0.9:0.35;
          const e0=Math.hypot(c[1][0]-c[0][0],c[1][1]-c[0][1]),e1=Math.hypot(c[2][0]-c[1][0],c[2][1]-c[1][1]),o=e0>=e1?0:1;
          const k=[0,1,2,3].map(q=>c[(q+o)%4]),span=o?e0:e1,rh=Math.min(roof>=2?5:4.2,span*(roof>=2?0.42:0.32))*(roof===1?0.75+0.5*hsh(bi,211):1);   /* (v243) pendenze diverse da tetto a tetto */
          const ex=k.map(p=>{const vx=p[0]-cx,vz=p[1]-cz,l=Math.hypot(vx,vz)||1;return[p[0]+vx/l*ov,p[1]+vz/l*ov];});
          const m03=[(ex[0][0]+ex[3][0])/2,(ex[0][1]+ex[3][1])/2],m12=[(ex[1][0]+ex[2][0])/2,(ex[1][1]+ex[2][1])/2],yr=y1-(roof>=2?0.15:0.05),yt=y1+rh;
          const A=roof===3?XP:roof===2?DP:TP,Uv=roof===3?XU:roof===2?DU:TU,I=roof===3?XI:roof===2?DI:TI,uv=p=>[p[0]/3,p[2]/3];
          const P3=(p,y)=>[p[0],y,p[1]];const s0=[P3(ex[0],yr),P3(ex[1],yr),P3(m12,yt),P3(m03,yt)],s1=[P3(ex[2],yr),P3(ex[3],yr),P3(m03,yt),P3(m12,yt)];
          const nv0=A.length/3;
          // (v243) tetto a padiglione (quattro falde) per una buona parte delle case: il colmo si accorcia e le testate diventano falde a triangolo
          const rl=Math.hypot(m12[0]-m03[0],m12[1]-m03[1]),hip=A===TP&&hsh(bi,212)<0.55&&rl>span*0.6;
          if(hip){const ins=Math.min((span/2+ov)*0.95,rl/2-0.4),dx=(m12[0]-m03[0])/rl,dz=(m12[1]-m03[1])/rl,r0=[m03[0]+dx*ins,yt,m03[1]+dz*ins],r1=[m12[0]-dx*ins,yt,m12[1]-dz*ins];s0[2]=r1;s0[3]=r0;s1[2]=r0;s1[3]=r1;
            const hh=Math.hypot(rh,span/2+ov);for(const[a,b,c]of[[s1[1],s0[0],r0],[s0[1],s1[0],r1]]){const w=Math.hypot(b[0]-a[0],b[2]-a[2]);tri(A,Uv,I,[a,b,c],[[0,0],[w/3,0],[w/6,hh/3]]);}}
          [s0,s1].forEach(Q=>{const w=Math.hypot(Q[1][0]-Q[0][0],Q[1][2]-Q[0][2]),hh=Math.hypot(rh,span/2+ov);tri(A,Uv,I,[Q[0],Q[1],Q[2]],[[0,0],[w/3,0],[w/3,hh/3]]);tri(A,Uv,I,[Q[0],Q[2],Q[3]],[[0,0],[w/3,hh/3],[0,hh/3]]);});
          // (v243) abbaini sulle falde lunghe dei tetti grandi: casetta con finestra e tettuccio, rivolta verso la strada
          if(A===TP&&span>8&&rl>9&&hsh(bi,213)<0.6){for(const[e0,e1]of[[s0[0],s0[1]],[s1[0],s1[1]]]){const emx=(e0[0]+e1[0])/2,emz=(e0[2]+e1[2])/2,rmx=(m03[0]+m12[0])/2,rmz=(m03[1]+m12[1])/2,nx0=emx-rmx,nz0=emz-rmz,nl=Math.hypot(nx0,nz0)||1,nx=nx0/nl,nz=nz0/nl;
              const ex=e1[0]-e0[0],ez=e1[2]-e0[2],el=Math.hypot(ex,ez)||1,nd=Math.max(1,Math.min(4,Math.floor(el/6)));if(hsh(bi,214+e0[0]|0)<0.25)continue;
              for(let d=0;d<nd;d++){const u=(d+0.5)/nd,f=0.42,x=e0[0]+ex*u+(rmx-emx)*f,z=e0[2]+ez*u+(rmz-emz)*f,y=yr+rh*f;DORM.push(x-x0,y,z-z0,Math.atan2(nx,nz));DOC.push(col.r,col.g,col.b);}}}
          // coppi di età e provenienza diverse: ogni tetto ha la sua tinta (nuovi, sbiaditi, scuriti, coi licheni)
          if(A===TP){const h1=hsh(cx|0,cz|0),h2=hsh((cz|0)+5,(cx|0)+11),TT=[[1,1,1],[0.93,0.80,0.71],[1.08,0.86,0.74],[0.72,0.56,0.48],[0.80,0.76,0.68],[1.05,0.92,0.76],[0.86,0.66,0.56],[0.62,0.58,0.55],[1.12,0.78,0.6],[0.68,0.5,0.42],[0.9,0.84,0.8]],t=TT[(h1*TT.length)|0],b=0.74+h2*0.4;   /* (v242) più varietà: coppi nuovi arancio, vecchi bruni, anneriti, sbiaditi quasi grigi */
            for(let q=nv0;q<A.length/3;q++)TC.push(t[0]*b,t[1]*b,t[2]*b);
            // (v242) comignoli: da uno a tre per tetto, sulle falde vicino al colmo
            {const nC=1+((h2*3)|0),dx=m12[0]-m03[0],dz=m12[1]-m03[1];for(let c=0;c<nC;c++){const u=0.18+0.64*hsh(bi,40+c),sd=hsh(bi,50+c)<0.5?-1:1,L=Math.hypot(dx,dz)||1,px=-dz/L,pz=dx/L,o=0.9+hsh(bi,60+c)*1.4;
              const x=m03[0]+dx*u+px*o*sd,z=m03[1]+dz*u+pz*o*sd,br=hsh(bi,80+c)<0.4;CHIM.push(x-x0,yt-0.9,z-z0,Math.atan2(dx,dz),0.85+hsh(bi,70+c)*0.5);CHC.push(...(br?[0.62+0.12*hsh(bi,81),0.36+0.06*hsh(bi,82),0.28]:[col.r*0.95,col.g*0.93,col.b*0.9]));}}}
          // timpani col colore della facciata (non sui tetti a padiglione)
          if(!hip)[[k[1],k[2]],[k[3],k[0]]].forEach(([p,q])=>{const m=[(p[0]+q[0])/2,(p[1]+q[1])/2],s=G.P.length/3;G.P.push(p[0]-x0,y1,p[1]-z0,q[0]-x0,y1,q[1]-z0,m[0]-x0,yt-0.1,m[1]-z0);G.U.push(0,0.2,0.2,0.2,0.1,0.25);for(let t=0;t<3;t++)G.C.push(col.r,col.g,col.b);G.I.push(s,s+1,s+2);});}
        else{const ct=[];for(let q=0;q<n;q++)ct.push(new THREE.Vector2(ring[q*2],ring[q*2+1]));const hs=(holes||[]).map(hr=>{const a=[];for(let q=0;q<hr.length;q+=2)a.push(new THREE.Vector2(hr[q],hr[q+1]));return a;});
          let tr;try{tr=THREE.ShapeUtils.triangulateShape(ct,hs);}catch(e){tr=[];}ct.push(...[].concat(...hs));
          const s=RP.length/3,rv=hsh(bi,1),rc=church?[0.35,0.3,0.27]:b[8]===1?[0.5+0.08*rv,0.33+0.05*rv,0.26+0.04*rv]:(kind===3||kind===20)?[0.42,0.43,0.45]:[0.30+0.08*rv,0.30+0.08*rv,0.29+0.07*rv];ct.forEach(v=>{RP.push(v.x-x0,y1+0.02,v.y-z0);RC.push(...rc);});tr.forEach(t=>RI.push(s+t[0],s+t[1],s+t[2]));
          // (v245) terrazza vissuta: muretto attorno, torrino della scala, serbatoio, condizionatori, antenna, e su qualche terrazza vasi e piante
          if(!church&&h<45&&n>=4&&n<=12&&NW.cityAt(cx,cz)){const ry0=Math.atan2(-(ring[3]-ring[1]),ring[2]-ring[0]),E=(M,w,hh,d,x,y,z,cl,sh,ry=ry0)=>ENT.push([M,w,hh,d,x,y,z,ry,cl,sh]);
            const pc=[Math.min(1,col.r*1.05),Math.min(1,col.g*1.05),Math.min(1,col.b*1.03)];for(let q=0;q<n;q++){const ax=ring[q*2],az=ring[q*2+1],bx=ring[(q+1)%n*2],bz=ring[(q+1)%n*2+1],L=Math.hypot(bx-ax,bz-az);if(L<1)continue;E('stoneV',L+0.3,0.55,0.25,(ax+bx)/2+(cx-(ax+bx)/2)*0.12/Math.max(1,Math.hypot(cx-(ax+bx)/2,cz-(az+bz)/2))*1,y1+0.3,(az+bz)/2+(cz-(az+bz)/2)*0.12/Math.max(1,Math.hypot(cx-(ax+bx)/2,cz-(az+bz)/2)),pc,0,Math.atan2(-(bz-az),bx-ax));}
            let rr=1e9;for(let q=0;q<n;q++)rr=Math.min(rr,Math.hypot(ring[q*2]-cx,ring[q*2+1]-cz));const ux=Math.cos(ry0),uz=-Math.sin(ry0),vx=-uz,vz=ux,o=(a,b)=>[cx+ux*a+vx*b,cz+uz*a+vz*b],R0=Math.max(2,rr*0.55),hh0=hsh(bi,501);
            if(rr>4){let p=o(R0*(hh0-0.5),R0*(hsh(bi,502)-0.5));E('stoneV',2.6,2.4,2.8,p[0],y1+1.2,p[1],[pc[0]*0.95,pc[1]*0.95,pc[2]*0.95]);E('roofkit',2.9,0.12,3.1,p[0],y1+2.45,p[1],[0.42,0.42,0.43]);   // torrino della scala
              if(hsh(bi,503)<0.6){p=o(-R0*0.6,R0*0.5);E('roofkit',1.4,1.6,1.4,p[0],y1+1.05,p[1],[0.75,0.76,0.78],'c');E('iron',1.2,0.25,0.06,p[0],y1+0.15,p[1]);}   // serbatoio dell'acqua
              const na=1+((hsh(bi,504)*3)|0);for(let k=0;k<na;k++){p=o(R0*(0.7-k*0.55),-R0*0.62);E('roofkit',0.9,0.62,0.45,p[0],y1+0.34,p[1],[0.82,0.82,0.8]);}   // condizionatori
              p=o(-R0*0.2,-R0*0.1);E('iron',0.05,3.2,0.05,p[0],y1+1.6,p[1]);E('iron',1.4,0.04,0.04,p[0],y1+2.9,p[1]);E('iron',1.0,0.04,0.04,p[0],y1+2.5,p[1]);   // antenna
              if(hsh(bi,505)<0.4){const np=3+((hsh(bi,506)*6)|0);for(let k=0;k<np;k++){const a=(k/np-0.5)*R0*1.5;p=o(a,R0*0.8);const gc=hsh(bi,520+k);E('roofkit',0.55,0.45,0.55,p[0],y1+0.25,p[1],[0.56,0.32,0.22]);E('plant',0.8+gc*0.6,0.8+gc*0.9,0.8+gc*0.5,p[0],y1+0.85+gc*0.3,p[1],gc<0.4?[0.18,0.36,0.13]:gc<0.7?[0.28,0.44,0.18]:[0.36,0.46,0.2],'p');}}}}
          // cornicione
          if(h>6&&kind!==3&&kind!==5&&kind!==20&&n<=12){col.multiplyScalar(0.92);for(let q=0;q<n;q++){const ax=ring[q*2],az=ring[q*2+1],bx=ring[(q+1)%n*2],bz=ring[(q+1)%n*2+1],vx=(ax+bx)/2-cx,vz=(az+bz)/2-cz,l=Math.hypot(vx,vz)||1,ox=vx/l*0.35,oz=vz/l*0.35;
            quad(G,ax+ox,az+oz,bx+ox,bz+oz,y1-0.5,y1+0.6,0.02,0.04,0.02,0.04);}}}};for(const bi of bl){_bf(bi);if(performance.now()-__t>3){yield;__t=performance.now();}}
      // (v248) ombra negli angoli (occlusione ambientale preparata una volta): fascia scura sfumata alla base di ogni muro e sul suolo davanti.
      // Non dipende dal sole, vale a ogni ora; ancora le case al terreno invece di farle sembrare appoggiate.
      if(!QG.lo){const P=[],U=[],I=[];let nv=0;const q4=(p0,p1,p2,p3,v0,v1)=>{P.push(...p0,...p1,...p2,...p3);U.push(0,v0,1,v0,0,v1,1,v1);I.push(nv,nv+2,nv+1,nv+1,nv+2,nv+3);nv+=4;};
        for(const bi of bl){const b=NW.J.blds[bi],ring=b[3],n=ring.length/2;if(n<3||b[0]<2.5)continue;let cx=0,cz=0;for(let q=0;q<n;q++){cx+=ring[q*2];cz+=ring[q*2+1];}cx/=n;cz/=n;
          for(let q=0;q<n;q++){const ax=ring[q*2],az=ring[q*2+1],bx=ring[(q+1)%n*2],bz=ring[(q+1)%n*2+1],L=Math.hypot(bx-ax,bz-az);if(L<0.6)continue;let nx=-(bz-az)/L,nz=(bx-ax)/L;if(nx*((ax+bx)/2-cx)+nz*((az+bz)/2-cz)<0){nx=-nx;nz=-nz;}
            const ga=gH(ax+nx*0.4,az+nz*0.4),gb=gH(bx+nx*0.4,bz+nz*0.4),o=0.03,W=1.1,Hh=1.5;
            q4([ax+nx*o-x0,ga-0.05,az+nz*o-z0],[bx+nx*o-x0,gb-0.05,bz+nz*o-z0],[ax+nx*o-x0,ga+Hh,az+nz*o-z0],[bx+nx*o-x0,gb+Hh,bz+nz*o-z0],0.02,0.98);
            const ga2=gH(ax+nx*W,az+nz*W),gb2=gH(bx+nx*W,bz+nz*W);{const sw=(x,z)=>NW.near(x,z,NW.SWW+2).some(q=>NW.swRoad(q.R)&&q.d<q.R.w/2+NW.SWW+0.3)?NW.SWH+0.02:0.035;q4([ax+nx*o-x0,Math.max(ga,ga2)+sw(ax+nx*W,az+nz*W),az+nz*o-z0],[bx+nx*o-x0,Math.max(gb,gb2)+sw(bx+nx*W,bz+nz*W),bz+nz*o-z0],[ax+nx*W-x0,ga2+sw(ax+nx*W,az+nz*W),az+nz*W-z0],[bx+nx*W-x0,gb2+sw(bx+nx*W,bz+nz*W),bz+nz*W-z0],0.02,0.98);}}}
        if(I.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeBoundingSphere();
          const m=new THREE.Mesh(g,AOM);m.position.set(x0,0,z0);m.renderOrder=2;m.userData.nomerge=1;scene.add(m);T.dobj.push(m);}}
      // (v248) i palazzi di una zona si dividono in quattro quarti da 200 m: la camera ne vede di solito uno o due, gli altri non si disegnano (prima la zona intera, sempre)
      const put=(A,Uv,I,M,Cc)=>{if(!I.length)return;const NV=A.length/3,cellOf=new Uint8Array(I.length/3),cnt=[0,0,0,0];
        for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,cx=(A[a]+A[b]+A[c])/3,cz=(A[a+2]+A[b+2]+A[c+2])/3,k=(cx<TS/2?0:1)+(cz<TS/2?0:2);cellOf[t/3]=k;cnt[k]++;}
        for(let k=0;k<4;k++){if(!cnt[k])continue;const map=new Int32Array(NV).fill(-1),P=[],U2=[],C2=[],I2=[];let nv=0;
          for(let t=0;t<I.length;t+=3){if(cellOf[t/3]!==k)continue;for(let j=0;j<3;j++){const v=I[t+j];let w=map[v];if(w<0){w=map[v]=nv++;P.push(A[v*3],A[v*3+1],A[v*3+2]);if(Uv)U2.push(Uv[v*2],Uv[v*2+1]);if(Cc)C2.push(Cc[v*3],Cc[v*3+1],Cc[v*3+2]);}I2.push(w);}}
          const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));if(Uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(U2,2));if(Cc)g.setAttribute('color',new THREE.Float32BufferAttribute(C2,3));g.setIndex(I2);g.computeVertexNormals();
          const m=new THREE.Mesh(g,M);m.position.set(x0,0,z0);m.castShadow=true;m.receiveShadow=true;m.userData.nomerge=1;scene.add(m);T.dobj.push(m);}};
      if(window.__toponimi)try{for(const o of __toponimi(T,DOORS,SP,x0,z0,FACS)){scene.add(o);T.objs.push(o);}}catch(e){console.warn('toponimi',e);}
      if(window.__cortili&&!QG.lo)try{for(const o of __cortili(T)){scene.add(o);T.objs.push(o);}}catch(e){console.warn('cortili',e);}   // (v245) cortili e slarghi
      GG.forEach((G,k)=>put(G.P,G.U,G.I,FAC[k][0],G.C));put(G1.P,G1.U,G1.I,stoneM,G1.C);put(GB.P,GB.U,GB.I,baseFloorM,GB.C);put(RP,null,RI,roofM,RC);put(TP,TU,TI,tileRoofVM,TC);if(DORM.length){const n=DORM.length/4,M=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),S1=new THREE.Vector3(1,1,1),Y=new THREE.Vector3(0,1,0);[[dormG,dormMat],[dormRG,dormRM],[dormWG,dormWM]].forEach(([G,Mt])=>{const im=new THREE.InstancedMesh(G,Mt,n);for(let k=0;k<n;k++){Q.setFromAxisAngle(Y,DORM[k*4+3]);V.set(DORM[k*4],DORM[k*4+1],DORM[k*4+2]);im.setMatrixAt(k,M.compose(V,Q,S1));if(G===dormG)im.setColorAt(k,new THREE.Color(DOC[k*3],DOC[k*3+1],DOC[k*3+2]));}im.position.set(x0,0,z0);im.updateMatrix();im.frustumCulled=false;im.castShadow=true;im.receiveShadow=true;scene.add(im);T.dobj.push(im);});}if(CHIM.length){const im=new THREE.InstancedMesh(chimG,chimM,CHIM.length/5),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),S=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0);for(let k=0;k<CHIM.length/5;k++){Q.setFromAxisAngle(Y,CHIM[k*5+3]);V.set(CHIM[k*5],CHIM[k*5+1],CHIM[k*5+2]);const sc=CHIM[k*5+4];S.set(sc,sc*(0.8+0.5*((k*7)%5)/5),sc);im.setMatrixAt(k,M.compose(V,Q,S));im.setColorAt(k,new THREE.Color(CHC[k*3],CHC[k*3+1],CHC[k*3+2]));}im.position.set(x0,0,z0);im.updateMatrix();im.frustumCulled=false;im.castShadow=true;im.receiveShadow=true;scene.add(im);T.dobj.push(im);}put(DP,DU,DI,darkRoofM);put(XP,XU,XI,snowRoofM);put(SP,SU,SI,shopM);put(AP,null,AI,awnM,AC);for(let kk=0;kk<4;kk++)put(NPa[kk],NUa[kk],NIa[kk],NEON.ms[kk]);T.neon=NEONC.length?NEONC:null;put(LGP,LGU,LGI,LOGO);put(PSP,PSU,PSI,POSTER);T.deh=DH.length?DH:null;if(ENT.length){const by={},byc={};const G0=new THREE.BoxGeometry(1,1,1),mm=new THREE.Mesh(G0),mp=new THREE.Mesh(window.__plantG||(window.__plantG=(()=>{const P=[];[[0,0,0,0.36],[0.21,0.1,0.06,0.28],[-0.2,0.08,-0.1,0.29],[0.03,0.24,0.15,0.25]].forEach(([x,y,z,r],k)=>{const g=new THREE.IcosahedronGeometry(r,0).toNonIndexed();g.rotateY(k*1.3);g.rotateX(k*0.7);g.translate(x,y,z);P.push(...g.attributes.position.array);});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.computeVertexNormals();return g;})()))   /* (v248) pianta: ciuffo irregolare di foglie, non più una palla liscia */,mcy=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.5,1,12)),M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),UPv=new THREE.Vector3(0,1,0);for(const[M0,w,hh,d,x,y,z,ry,cl,sh]of ENT){const M=M0+'|'+((x-x0<TS/2?0:1)+(z-z0<TS/2?0:2));M4.compose(new THREE.Vector3(x,y,z),Q.setFromAxisAngle(UPv,ry),new THREE.Vector3(w,hh,d));(by[M]||(by[M]=[])).push(gBake(sh==='p'?mp:sh==='c'?mcy:mm,M4));if(cl)(byc[M]||(byc[M]=[])).push(cl);}for(const k in by){const gm=gMerge(by[k]);if(byc[k]&&byc[k].length===by[k].length){const C=new Float32Array(gm.attributes.position.count*3);let o=0;by[k].forEach((b,i)=>{const c=byc[k][i];for(let v=0;v<b.n;v++){C[(o+v)*3]=c[0];C[(o+v)*3+1]=c[1];C[(o+v)*3+2]=c[2];}o+=b.n;});gm.setAttribute('color',new THREE.BufferAttribute(C,3));}const mk0=k.split('|')[0],me=new THREE.Mesh(gm,ENTM[mk0]);me.castShadow=mk0!=='rail'&&mk0!=='plant';me.receiveShadow=true;me.userData.far=mk0==='stoneV'?320:200;me.userData.nomerge=1;   /* (v248) per quarti di zona; balconi, ringhiere, vasi e piante solo entro 200-320 m */scene.add(me);T.objs.push(me);}}TOWERX(T,CRP,SPI,x0,z0);}
    yield;__t=performance.now();
    // alberi veri (censimento e filari)
    const tl=treeT.get(T.key);if(tl&&tl.length){const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),S3=new THREE.Vector3(),co=new THREE.Color(),UPV=new THREE.Vector3(0,1,0);
      const by=[[],[],[],[],[],[]];tl.forEach(ti=>{if(inPiaz(TR[ti*2],TR[ti*2+1],1)||!treeOK(TR[ti*2],TR[ti*2+1],2.6))return;const C=NW.cityAt(TR[ti*2],TR[ti*2+1]),st=C&&C.st,r=hsh(ti,3);let v=r<0.82?0:1;
        if(st==='lido'||st==='porto')v=r<0.7?4:v;else if(st==='arte'||st==='terme')v=r<0.55?5:v;else if(st==='alpino')v=r<0.7?2:v;by[v].push(ti);});
      by.forEach((L,vi)=>{if(!L.length)return;const im=new THREE.InstancedMesh(TREEV[vi],treeVM,L.length);
        L.forEach((ti,q)=>{const x=TR[ti*2],z=TR[ti*2+1],g=gH(x,z),v=hsh(ti,7),s=(vi===4?10:vi===5?12:vi===2?10:vi?11:8)+v*5;const vv=TVARY(x,z,g,s);Q.copy(vv.q);im.setMatrixAt(q,M4.compose(V.set(x,vv.y+0.02,z),Q,S3.set(s*(0.9+0.2*hsh(ti,9)),s,s*(0.9+0.2*hsh(ti,5)))));
          co.setRGB(0.85+0.3*v,0.9+0.2*hsh(ti,4),0.85+0.2*v);im.setColorAt(q,co);addSeg(T,x-0.25,z,x+0.25,z);
          if(HDT){const hv=['lin','pop','fir','lin','palm','cyp'][vi];if(hv){const k=hv==='lin'?0.95:hv==='fir'?1.25:hv==='cyp'?0.95:1.05;HDT.add(T,{v:hv,x,z,m:new THREE.Matrix4().compose(V.set(x,vv.y-0.03,z),Q,S3.set(s*k*(0.9+0.2*hsh(ti,9)),s*k,s*k*(0.9+0.2*hsh(ti,5)))),c:new THREE.Color(0.9+0.15*v,0.92+0.12*hsh(ti,4),0.88+0.12*v),im,q});}}});
        im.castShadow=true;im.receiveShadow=true;scene.add(im);T.dobj.push(im);});
      {const it=[];by.forEach((L,vi)=>L.forEach(ti=>{const x=TR[ti*2],z=TR[ti*2+1],v=hsh(ti,7),sc=(vi===4?10:vi===5?12:vi===2?10:vi?11:8)+v*5;it.push([x,gH(x,z),z,sc,vi===2||vi===5?1:0]);}));TUND.build(T,it);}
      if(HDT)HDT.buildFar(T);}
    yield;__t=performance.now();
    // parchi e piazze
    const al=areaT.get(T.key);if(al){const P=[],I=[],PP=[],PI=[],WP=[],WI=[],LP=[],LI=[];al.forEach(ai=>{const [kind,ring]=NW.J.areas[ai];const ct=[];for(let q=0;q<ring.length;q+=2)ct.push(new THREE.Vector2(ring[q],ring[q+1]));let tri;try{tri=THREE.ShapeUtils.triangulateShape(ct,[]);}catch(e){return;}
        const A=kind===1?PP:kind===2?WP:kind===3?LP:P,B=kind===1?PI:kind===2?WI:kind===3?LI:I,off=kind===1?0.075:kind===2?0.06:kind===3?0.05:0.03;
        // piazze e parcheggi (v180): il pavimento segue il terreno punto per punto (triangoli suddivisi fino a 4 m); prima seguiva solo il bordo e in mezzo il terreno lo bucava o le auto ci sprofondavano
        if(kind===1||kind===3){const sub=(a,b,c,d)=>{const l=Math.max(a.distanceTo(b),b.distanceTo(c),c.distanceTo(a));if(l<4||d>6){const s0=A.length/3;[a,b,c].forEach(v=>A.push(v.x-x0,gH(v.x,v.y)+off,v.y-z0));B.push(s0,s0+1,s0+2);return;}
            const ab=a.clone().add(b).multiplyScalar(0.5),bc=b.clone().add(c).multiplyScalar(0.5),ca=c.clone().add(a).multiplyScalar(0.5);sub(a,ab,ca,d+1);sub(ab,b,bc,d+1);sub(ca,bc,c,d+1);sub(ab,bc,ca,d+1);};
          tri.forEach(t=>sub(ct[t[0]],ct[t[1]],ct[t[2]],0));return;}
        const s=A.length/3;ct.forEach(v=>A.push(v.x-x0,gH(v.x,v.y)+off,v.y-z0));tri.forEach(t=>B.push(s+t[0],s+t[1],s+t[2]));});
      [[P,I,parkM],[PP,PI,roadMat('pv',1)],[WP,WI,riverM],[LP,LI,roadMat('pl',1)]].forEach(([A,B,M])=>{if(!B.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(A,3));g.setIndex(B);g.computeVertexNormals();if(g.attributes.normal.array[1]<0){g.index.array.reverse();g.computeVertexNormals();}
        const uv=[];for(let q=0;q<A.length;q+=3)uv.push((A[q]+x0)/6,(A[q+2]+z0)/6);g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));const m=new THREE.Mesh(g,M);m.position.set(x0,0,z0);m.receiveShadow=true;scene.add(m);T.dobj.push(m);});}
    yield;__t=performance.now();
    // paesi e periferie generate, alberi, mucche
    const H=[],R=[],tr=[],fr=[];let herd=null;
    const PLOTS=VX.malls().map(M=>[M.x,M.z,135]).concat(VX.civic().map(M=>[M.x,M.z,M.type==='hosp'?50:32]));
    const free=(x,z,m)=>{if(NW.cityAt(x,z))return false;if(NW.railNear(x,z,m+7.5)||NW.pgIn(x,z))return false;for(const P of PLOTS)if(Math.abs(x-P[0])<P[2]&&Math.abs(z-P[1])<P[2])return false;for(const q of NW.near(x,z,m))if(q.R.c<10)return false;const lk=NW.lakeAt(x,z);if(lk&&NW.Hg(x,z)<NW.lakes[lk-1].lv+0.5)return false;return true;};
    for(let k=0;k<320;k++){const x=x0+rnd(k*3+1)*TS,z=z0+rnd(k*3+2)*TS;const pa=NW.placeAt(x,z);if(!pa)continue;const p=pa.p,f=pa.f;
      const dens=p.t===0?0.95:p.t===1?0.85:0.75;if(rnd(k*5+9)>dens*(1-f*f*0.8))continue;
      // vicino a una strada (le case stanno lungo le vie), tranne nelle città grandi
      let best=null;for(const q of NW.near(x,z,32))if(q.R.c<=8&&(!best||q.d<best.d))best=q;if(!best&&p.t!==0)continue;
      if(!free(x,z,3.5))continue;const g=gH(x,z),sl=Math.abs(NW.Hg(x+8,z)-NW.Hg(x-8,z))/16+Math.abs(NW.Hg(x,z+8)-NW.Hg(x,z-8))/16;if(sl>0.35)continue;
      // niente case sotto il livello di una strada in rilevato
      if(best&&best.d<24){const R2=best.R,i2=best.i,rh=Math.max(R2.Hh[i2],R2.Hh[i2+1]||R2.Hh[i2]);if(rh-g>1.2)continue;}
      let rot=rnd(k)*6.28;if(best){const R2=best.R;rot=Math.atan2(-(R2.Z[best.i+1]-R2.Z[best.i]),R2.X[best.i+1]-R2.X[best.i]);}
      const tall=p.t===0?(1-f)*(p.R>2000?0.9:0.6):p.t===1?(1-f)*0.35:0.04,big=rnd(k+31)<tall;
      const w=big?14+rnd(k+3)*12:8+rnd(k+3)*5,d=big?11+rnd(k+4)*6:7+rnd(k+4)*4,h=big?12+rnd(k+5)*(p.t===0?18:9):5.5+rnd(k+5)*3;
      H.push([x,g-0.8,z,w,h+0.8,d,rot,big]);if(!big)R.push([x,g+h,z,w*1.08,2.2+rnd(k+6),d*1.1,rot]);
      const c=Math.cos(rot),s=Math.sin(rot),cx=[[w/2,d/2],[-w/2,d/2],[-w/2,-d/2],[w/2,-d/2]].map(([a,b])=>[x+a*c+b*s,z-a*s+b*c]);for(let q=0;q<4;q++)addSeg(T,cx[q][0],cx[q][1],cx[(q+1)%4][0],cx[(q+1)%4][1]);}
    yield;__t=performance.now();
    // il tiglio al centro delle rotatorie
    for(const e of NW.J.lms)if(e[0]==='island'&&e[1]>=x0&&e[1]<x0+TS&&e[2]>=z0&&e[2]<z0+TS)tr.push([e[1],gH(e[1],e[2])+0.3,e[2],7.5]);
    // margini delle città: villette e palazzine basse che si diradano, poi alberi e boscaglia sempre più fitti verso la campagna
    if(NW.cityAt(x0+TS/2,z0+TS/2)||NW.cities.some(c=>Math.hypot(c.wx-x0-TS/2,c.wz-z0-TS/2)<c.r1+300))for(let k=0;k<420;k++){const x=x0+rnd(k*5+2000)*TS,z=z0+rnd(k*5+2001)*TS,C=NW.cityAt(x,z);if(!C||C.r1<450)continue;if(VX.malls().some(M=>Math.hypot(M.x-x,M.z-z)<72)||VX.civic().some(M=>Math.hypot(M.x-x,M.z-z)<(M.type==='hosp'?48:30)))continue;const ud=urbD(x,z);if(ud<34)continue;
      let best=null,bad=false;for(const q of NW.near(x,z,30)){if(q.R.c>=10)continue;if(q.d<q.R.w/2+(q.R.c<4?9:5)){bad=true;break;}if(!best||q.d<best.d)best=q;}if(bad)continue;const lk=NW.lakeAt(x,z);if(lk&&NW.Hg(x,z)<NW.lakes[lk-1].lv+0.5)continue;
      const g=gH(x,z),sl=Math.abs(NW.Hg(x+6,z)-NW.Hg(x-6,z))/12+Math.abs(NW.Hg(x,z+6)-NW.Hg(x,z-6))/12,r0=rnd(k*5+2002),far=sstep(40,170,ud);
      if(best&&best.d<26&&sl<0.2&&r0<0.16*(1-far)&&H.length<60){const R2=best.R,i2=best.i,rot=Math.atan2(-(R2.Z[i2+1]-R2.Z[i2]),R2.X[i2+1]-R2.X[i2]),big=rnd(k+41)<0.25*(1-far),w=big?16+rnd(k+3)*8:9+rnd(k+3)*4,d=big?11+rnd(k+4)*4:8+rnd(k+4)*3,h=big?8+rnd(k+5)*5:6+rnd(k+5)*2.5;
        if(H.some(o=>Math.hypot(o[0]-x,o[2]-z)<(o[3]+w)*0.7))continue;H.push([x,g-0.8,z,w,h+0.8,d,rot,big]);if(!big)R.push([x,g+h,z,w*1.08,2+rnd(k+6),d*1.1,rot]);
        const c=Math.cos(rot),s2=Math.sin(rot),cx=[[w/2,d/2],[-w/2,d/2],[-w/2,-d/2],[w/2,-d/2]].map(([a,b])=>[x+a*c+b*s2,z-a*s2+b*c]);for(let q=0;q<4;q++)addSeg(T,cx[q][0],cx[q][1],cx[(q+1)%4][0],cx[(q+1)%4][1]);continue;}
      if(r0<0.16+0.55*far*(0.35+0.65*CLUMP(x,z,NW.Hg(x,z)))&&(!best||best.d>8)&&tr.length<230){tr.push([x,g,z,3+rnd(k+7)*4.5]);}}
    yield;__t=performance.now();
    for(let k=0;k<700;k++){const x=x0+rnd(k*7+100)*TS,z=z0+rnd(k*7+101)*TS,h=NW.Hg(x,z);const sl=Math.abs(NW.Hg(x+6,z)-NW.Hg(x-6,z))/12+Math.abs(NW.Hg(x,z+6)-NW.Hg(x,z-6))/12;
      if(h>1080||sl>1.1)continue;if(window.HOMEZ2&&HOMEZ2(x,z))continue;const ff=forestF(x,z,h,sl);const pa=NW.placeAt(x,z);if(pa&&pa.f<0.9)continue;
      if(ff<0.3&&rnd(k+500)>0.006+0.3*CLUMP(x,z,h)){if(!herd&&ff<0.1&&h>90&&h<600&&sl<0.12&&rnd(k+77)>0.995&&COWX&&free(x,z,25))herd={x,z};continue;}
      if(!free(x,z,5))continue;const g=gH(x,z);
      if(h>420||(h>200&&rnd(k+3)>0.55)){if(fr.length<260)fr.push([x,g,z,6+rnd(k)*8]);}else if(tr.length<230)tr.push([x,g,z,3.5+rnd(k+5)*4.5]);}
    yield;__t=performance.now();
    // filari: alberi in fila lungo le strade vicinali e le statali di pianura (come nella campagna italiana), con qualche buco; e ogni tanto un grande albero isolato in mezzo a un campo
    {const l2=segT.get(T.key)||[];let nf=0;
      for(let q=0;q<l2.length&&nf<90;q+=2){const R=NW.roads[l2[q]],i=l2[q+1];if(R.t||R.b||!(R.c===8||R.c===5||R.c===6))continue;if(hsh(l2[q],7)>(R.c===8?0.7:0.35))continue;
        const a=R.cum[i],b=R.cum[i+1],L=b-a;if(L<6)continue;const tx=(R.X[i+1]-R.X[i])/L,tz=(R.Z[i+1]-R.Z[i])/L,sd=hsh(l2[q],9)<0.5?1:-1,both=R.c===8&&hsh(l2[q],11)<0.3,sp=R.c===8?7:9;
        for(let u=Math.ceil(a/sp)*sp;u<b;u+=sp){if(hsh(l2[q],(u|0)+1)<0.18)continue;const f=(u-a)/L,x0r=R.X[i]+tx*(u-a),z0r=R.Z[i]+tz*(u-a);
          for(const s2 of both?[1,-1]:[sd]){const off=R.w/2+(R.c===8?2.4:4.5),x=x0r-tz*s2*off,z=z0r+tx*s2*off,h=NW.Hg(x,z);if(h>380||NW.cityAt(x,z)||NW.nearJ(x,z,14)||!free(x,z,1.2))continue;
            tr.push([x,gH(x,z),z,R.c===8?4+hsh(u|0,3)*1.5:5+hsh(u|0,4)*2]);nf++;}}}
      if(rnd(901)<0.55){const x=x0+40+rnd(902)*(TS-80),z=z0+40+rnd(903)*(TS-80),h=NW.Hg(x,z);if(h<400&&!NW.cityAt(x,z)&&forestF(x,z,h,0)<0.1&&free(x,z,30))tr.push([x,gH(x,z),z,8+rnd(904)*2.5]);}}   // il grande gelso o la quercia in mezzo al campo
    yield;__t=performance.now();
    // fast food lungo le provinciali vicino alle città (pacchetto HD)
    if(HDX&&HDX.food&&rnd(901)<0.14){const C=NW.cities.find(c=>{const d=Math.hypot(c.wx-(x0+TS/2),c.wz-(z0+TS/2));return d>c.R*0.9&&d<c.R+1800;});
      if(C)for(let k=0;k<30;k++){const x=x0+40+rnd(k*11+903)*(TS-80),z=z0+40+rnd(k*11+904)*(TS-80);let best=null;for(const q of NW.near(x,z,60))if(q.R.c>=2&&q.R.c<=5&&!q.R.t&&!q.R.b&&(!best||q.d<best.d))best=q;if(!best)continue;
        const R2=best.R,i=best.i,dx=R2.X[i+1]-R2.X[i],dz=R2.Z[i+1]-R2.Z[i],l=Math.hypot(dx,dz)||1,tx=dx/l,tz=dz/l,nx=-tz,nz=tx;
        // il punto più vicino sulla strada, poi ci si sposta di lato
        const u=Math.max(0,Math.min(l,(x-R2.X[i])*tx+(z-R2.Z[i])*tz)),qx=R2.X[i]+tx*u,qz=R2.Z[i]+tz*u,sd=(x-qx)*nx+(z-qz)*nz>0?1:-1,[fw,fd]=HDX.foodSize,off=R2.w/2+fd/2+3;
        const cx=qx+nx*sd*off,cz=qz+nz*sd*off;if(NW.cityAt(cx,cz)||NW.lakeAt(cx,cz))continue;let ok=true,hmin=1e9,hmax=-1e9;
        for(const[a2,b2]of[[-1,-1],[1,-1],[1,1],[-1,1],[0,0]]){const px=cx+tx*a2*fw/2+nx*b2*fd/2,pz=cz+tz*a2*fw/2+nz*b2*fd/2,hh=NW.Hg(px,pz);hmin=Math.min(hmin,hh);hmax=Math.max(hmax,hh);for(const q of NW.near(px,pz,R2.w/2+1))if(q.R!==R2&&q.R.c<10){ok=false;break;}}
        if(!ok||hmax-hmin>1.6)continue;if(H.some(([hx,,hz])=>Math.abs(hx-cx)<fw&&Math.abs(hz-cz)<fw))continue;
        const g=HDX.food();g.position.set(cx,hmax+0.06,cz);g.rotation.y=Math.atan2(-tz,tx)+(sd>0?Math.PI:0);scene.add(g);T.dobj.push(g);
        // il piazzale copre il terreno: un basamento sotto, e niente alberi sopra
        const bs=new THREE.Mesh(new THREE.BoxGeometry(fw,hmax-hmin+0.6,fd),concM);bs.position.set(cx,(hmax+hmin)/2-0.25,cz);bs.rotation.y=g.rotation.y;scene.add(bs);T.dobj.push(bs);
        tr.splice(0,tr.length,...tr.filter(([px,,pz])=>Math.hypot(px-cx,pz-cz)>fw*0.75));fr.splice(0,fr.length,...fr.filter(([px,,pz])=>Math.hypot(px-cx,pz-cz)>fw*0.75));
        const bw=fw*0.38,bd=fd*0.3,c0=Math.cos(g.rotation.y),s0=Math.sin(g.rotation.y),P=[[-bw,-bd],[bw,-bd],[bw,bd],[-bw,bd]].map(([a2,b2])=>[cx+a2*c0+b2*s0,cz-a2*s0+b2*c0]);for(let q=0;q<4;q++)addSeg(T,P[q][0],P[q][1],P[(q+1)%4][0],P[(q+1)%4][1]);
        (window.__food=window.__food||[]).push([cx,cz]);break;}}
    yield;__t=performance.now();
    const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),S3=new THREE.Vector3(),co=new THREE.Color(),UP=new THREE.Vector3(0,1,0);
    if(H.length){const im=new THREE.InstancedMesh(houseG,houseM,H.length);H.forEach(([x,y,z,w,h,d,rot,big],q)=>{Q.setFromAxisAngle(UP,rot);im.setMatrixAt(q,M4.compose(V.set(x,y,z),Q,S3.set(w,h,d)));const v=hsh(q,x|0);co.setHex([0xe6d0a8,0xd9b98a,0xeee0c4,0xcf9f7a,0xe2c79c,0xd4c0a0][(v*6)|0]).convertSRGBToLinear();im.setColorAt(q,co);});
      im.castShadow=true;im.receiveShadow=true;scene.add(im);T.dobj.push(im);}
    if(R.length){const im=new THREE.InstancedMesh(roofG,hroofM,R.length);R.forEach(([x,y,z,w,h,d,rot],q)=>{Q.setFromAxisAngle(UP,rot+Math.PI/2);im.setMatrixAt(q,M4.compose(V.set(x,y,z),Q,S3.set(d,h,w)));{const TR=[[0.5,0.22,0.12],[0.42,0.2,0.13],[0.55,0.3,0.18],[0.34,0.21,0.15],[0.45,0.3,0.24],[0.58,0.27,0.14],[0.4,0.26,0.2]],t=TR[(hsh(q,3)*TR.length)|0],b=0.8+0.4*hsh(q,4);co.setRGB(t[0]*b,t[1]*b,t[2]*b);}im.setColorAt(q,co);   /* (v242) coppi di tinte diverse, meno saturi */});im.castShadow=true;scene.add(im);T.dobj.push(im);}
    // varietà: altezze più diverse, qualche albero un filo inclinato; sui pendii il piede scende fino al punto più basso attorno al tronco (niente albero sospeso a valle)
    const vary=TVARY;
    const inst=(geo,m,list,sx,ys,cf,hv)=>{list=list.filter(([x,,z,s])=>!onRoadW(x,z,1.5)&&!nearBld(x,z,Math.min(4,0.3*(s||8))));if(!list.length)return;const im=new THREE.InstancedMesh(geo,m,list.length);list.forEach(([x,y0,z,s0],q)=>{const vv=vary(x,z,y0,s0),y=vv.y,s=s0*vv.k;im.setMatrixAt(q,M4.compose(V.set(x,y+ys*s,z),vv.q,S3.set(s*sx,s,s*sx)));cf(co,hsh(q,x|0));im.setColorAt(q,co);
      if(HDT&&hv){const r=hsh(q,(z|0)+7),v=hv(x,z,r);if(v){const k=v==='lin'?1.05:v==='fir'?1.2:v==='pop'?1.0:0.95,Qr=vv.q.clone();HDT.add(T,{v,x,z,m:new THREE.Matrix4().compose(new THREE.Vector3(x,y-0.05,z),Qr,new THREE.Vector3(s*k*(0.9+0.2*r),s*k,s*k*(1.1-0.2*r))),c:co.clone(),im,q});}}});im.castShadow=true;scene.add(im);T.dobj.push(im);};
    // vicino ai laghi e al mare le latifoglie diventano palme
    const nearWater=(x,z)=>{for(const[dx,dz]of[[0,0],[50,0],[-50,0],[0,50],[0,-50]]){const lk=NW.lakeAt(x+dx,z+dz);if(lk&&NW.Hg(x+dx,z+dz)<NW.lakes[lk-1].lv+0.3)return true;}return false;};
    {const ok=([x,,z])=>!onRoadW(x,z,1.5)&&!nearBld(x,z,2.5);const t2=tr.filter(ok),f2=fr.filter(ok);tr.length=0;tr.push(...t2);fr.length=0;fr.push(...f2);}
    inst(TREEV[3],treeVM,tr.map(([x,y,z,s])=>[x,y,z,s*1.3]),1.15,0,(c,v)=>c.setRGB(0.8+0.3*v,0.85+0.25*v,0.8),(x,z,r)=>nearWater(x,z)&&NW.Hg(x,z)<260?(r<0.5?'palm':'pop'):r<0.12?'pop':'lin');
    inst(TREEV[2],treeVM,fr.map(([x,y,z,s])=>[x,y,z,s*1.25]),0.85,0,(c,v)=>c.setRGB(0.85+0.25*v,0.9+0.2*v,0.85),()=>'fir');
    yield;__t=performance.now();
    TUND.build(T,[...tr.map(([x,y,z,s])=>[x,y,z,s*1.3,0]),...fr.map(([x,y,z,s])=>[x,y,z,s*1.25,1])]);   // ombra di contatto e sottobosco
    if(HDT)HDT.buildFar(T);
    tr.concat(fr).forEach(([x,,z])=>addSeg(T,x-0.35,z,x+0.35,z));
    if(herd){const n=3+((rnd(5)*4)|0);for(let q=0;q<n;q++){const a=makeAnimal('cow'),x=herd.x+(rnd(q+30)-0.5)*24,z=herd.z+(rnd(q+40)-0.5)*24;a.position.set(x,gH(x,z),z);a.rotation.y=rnd(q)*6.28;scene.add(a);T.dobj.push(a);if(a.userData.mixer)anims.push({m:a,T});}}
    VX.tile(T);}
  function undetail(T){if(!T.det)return;T.det=false;if(T.dgen){T.dgen=null;DQ=DQ.filter(e=>e[0]!==T);}if(HDT)HDT.drop(T);looseDrop(T);VX.drop(T);T.dobj.forEach(o=>{scene.remove(o);if(o.isInstancedMesh)o.dispose();else if((o.isMesh||o.isPoints||o.isLine)&&!o.userData.shared)o.geometry.dispose();});   /* (v232) anche i punti (aloni dei lampioni) e le linee: prima restavano in memoria */
    for(let q=anims.length-1;q>=0;q--)if(anims[q].T===T)anims.splice(q,1);
    T.segs.forEach(s=>{for(let a=Math.floor(Math.min(s[0],s[2])/BC);a<=Math.floor(Math.max(s[0],s[2])/BC);a++)for(let b=Math.floor(Math.min(s[1],s[3])/BC);b<=Math.floor(Math.max(s[1],s[3])/BC);b++){const l=bseg.get(tk(a,b));if(l){const p=l.indexOf(s);if(p>=0)l.splice(p,1);}}});T.segs=[];}
  const cityM=new THREE.MeshStandardMaterial({map:paverTex,vertexColors:true,roughness:0.9,envMapIntensity:0.35});
  // piazzali industriali: lastre di cemento consumate, giunti, crepe, macchie d'olio ed erbacce
  const yardTex=canvasTex(512,(g,n)=>{g.fillStyle='#8d8a84';g.fillRect(0,0,n,n);const r=()=>Math.random();
    for(let i=0;i<9000;i++){const v=120+r()*40|0;g.fillStyle=`rgba(${v},${v-3},${v-8},.25)`;g.fillRect(r()*n,r()*n,2,2);}
    for(let y=0;y<2;y++)for(let x=0;x<2;x++){const v=(r()-0.5)*24;g.fillStyle=`rgba(${v>0?255:0},${v>0?255:0},${v>0?250:0},${Math.abs(v)/255})`;g.fillRect(x*n/2,y*n/2,n/2,n/2);}
    g.strokeStyle='rgba(40,38,36,.85)';g.lineWidth=3;g.beginPath();g.moveTo(n/2,0);g.lineTo(n/2,n);g.moveTo(0,n/2);g.lineTo(n,n/2);g.stroke();g.strokeRect(1,1,n-2,n-2);
    g.strokeStyle='rgba(45,42,40,.7)';g.lineWidth=1.2;for(let k=0;k<7;k++){let x=r()*n,y=r()*n,a=r()*6.28;g.beginPath();g.moveTo(x,y);for(let q=0;q<10;q++){a+=(r()-0.5)*1.2;x+=Math.cos(a)*14;y+=Math.sin(a)*14;g.lineTo(x,y);}g.stroke();}
    for(let k=0;k<6;k++){const x=r()*n,y=r()*n,rr=15+r()*45,gr=g.createRadialGradient(x,y,1,x,y,rr);gr.addColorStop(0,'rgba(25,22,20,.55)');gr.addColorStop(0.6,'rgba(30,28,26,.25)');gr.addColorStop(1,'rgba(30,28,26,0)');g.fillStyle=gr;g.beginPath();g.ellipse(x,y,rr,rr*0.7,r()*3,0,7);g.fill();}
    for(let k=0;k<40;k++){const x=(r()<0.5?n/2:r()*n)+(r()-0.5)*6,y=r()<0.5?n/2+(r()-0.5)*6:r()*n;g.fillStyle=`rgba(${70+r()*30|0},${100+r()*40|0},${40+r()*20|0},.8)`;for(let q=0;q<6;q++)g.fillRect(x+(r()-0.5)*8,y+(r()-0.5)*8,2,3+r()*4);}});
  yardTex.wrapS=yardTex.wrapT=THREE.RepeatWrapping;
  cityM.onBeforeCompile=sh=>{sh.uniforms.grassMap={value:grassTex};sh.uniforms.yardMap={value:yardTex};sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float pv;varying float vPv;').replace('#include <uv_vertex>','#include <uv_vertex>\nvPv=pv;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D grassMap,yardMap;varying float vPv;').replace('#include <map_fragment>',`#include <map_fragment>
    float isInd=step(1.5,vPv);float pvv=vPv-2.0*isInd;if(isInd>0.5){vec3 yT=mapTexelToLinear(texture2D(yardMap,vUv*0.5)).rgb;diffuseColor.rgb=diffuse*yT*1.55;}vec4 gT=mapTexelToLinear(texture2D(grassMap,vUv));vec4 gT2=mapTexelToLinear(texture2D(grassMap,vUv*0.173+vec2(0.31,0.57)));diffuseColor.rgb=mix(diffuse*(gT.rgb*0.6+gT2.rgb*0.4)*vec3(1.22,1.16,0.86),diffuseColor.rgb,smoothstep(0.15,0.85,pvv));
    /* (v245) lastricato vissuto: riquadri di pietre diverse (grigia, più calda, porfido), fasce di granito scuro che li incorniciano, rappezzi, macchie e aloni */
    if(isInd<0.5&&pvv>0.3){vec2 w=vCw.xz;vec2 cell=floor(w/9.0);float hc=fract(sin(dot(cell,vec2(41.3,289.1)))*43758.5);vec2 f=abs(fract(w/9.0)-0.5)*9.0;float band=step(4.15,max(f.x,f.y));
      vec3 tint=hc<0.5?vec3(1.0):hc<0.72?vec3(1.08,1.0,0.9):hc<0.86?vec3(0.92,0.84,0.84):vec3(0.9,0.92,0.95);diffuseColor.rgb*=mix(tint,vec3(0.62,0.62,0.64),band);
      float n1=fract(sin(dot(floor(w*0.35),vec2(12.9,78.2)))*43758.5),nn=sin(w.x*0.13+sin(w.y*0.07)*3.0)*sin(w.y*0.11+sin(w.x*0.05)*2.0);diffuseColor.rgb*=0.92+0.1*n1;diffuseColor.rgb*=1.0-0.12*smoothstep(0.55,0.95,nn);}`);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vCw;').replace('#include <project_vertex>','#include <project_vertex>\nvCw=(modelMatrix*vec4(transformed,1.0)).xyz;');sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vCw;');};
  cityM.customProgramCacheKey=()=>'citypv3';
  function build(i,j){const T={i,j,key:tk(i,j),objs:[],det:false};const x0=i*TS,z0=j*TS,ct=NW.cityAt(x0+TS/2,z0+TS/2)&&(bldT.get(tk(i,j))||[]).length>12;
    if(!HIDE){const nT=ct?40:(MOBILE||QG.lo)?20:32,tm=terrain(x0,z0,TS,nT,NW.Hground,ct?cityM:terrM,ct?false:'carve',!!ct);T.objs.push(tm);if(!ct){const PA=tm.geometry.attributes.position.array,Y=new Float32Array(PA.length/3);for(let i=0;i<Y.length;i++)Y[i]=PA[i*3+1];T.terr={x0,z0,st:TS/nT,n:nT,Y};}if(BSYNC)buildRoads(T);else RQ.push([T,buildRoadsG(T)]);}tiles.set(T.key,T);return T;}
  function drop(T){if(T.rb){remDyn(T.rb);T.rb=null;}undetail(T);T.objs.forEach(o=>{scene.remove(o);if(o.isInstancedMesh)o.dispose();else if(o.geometry)o.geometry.dispose();});tiles.delete(T.key);}
  function buildFar(i,j){const x0=i*FS,z0=j*FS,m=terrain(x0,z0,FS,25,(x,z)=>NW.Hg(x,z)-1.5,farM);m.receiveShadow=false;const F={i,j,m};far.set(tk(i,j),F);return F;}
  const okTile=(x,z,s)=>x+s>NW.GX0&&z+s>NW.GZ0&&x<NW.GX1&&z<NW.GZ1;
  detail=PROF('detail',detail);build=PROF('tile',build);undetail=PROF('undetail',undetail);
  // erba alta: ciuffi di fili attorno all'auto (40-50 m), mossi dal vento e piegati al passaggio. Solo su prato, lontano da strade, case, laghi e neve.
  const GRASS=(()=>{if(HIDE)return null;const CELL=8,RAD=QG.hi?50:QG.lo?30:42,K=58,CAP=Math.ceil(Math.PI*(RAD+CELL)**2/(CELL*CELL))*K;
    const tex=canvasTex(256,(g,n)=>{g.clearRect(0,0,n,n);for(let i=0;i<190;i++){const x=n*(0.08+0.84*Math.random()),h=n*(0.45+Math.random()*0.55),bend=(Math.random()-0.5)*n*0.35,w=1.4+Math.random()*2.4;
        const c=[[96,118,52],[118,134,60],[140,146,74],[84,104,46],[158,152,90],[110,124,58]][i%6];g.strokeStyle=`rgb(${c[0]},${c[1]},${c[2]})`;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(x,n);g.quadraticCurveTo(x+bend*0.25,n-h*0.6,x+bend,n-h);g.stroke();}
      const gr=g.createLinearGradient(0,0,0,n);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(20,30,10,.16)');g.globalCompositeOperation='source-atop';g.fillStyle=gr;g.fillRect(0,0,n,n);});
    tex.wrapS=tex.wrapT=THREE.ClampToEdgeWrapping;
    const U={uT:{value:0},uP:{value:new THREE.Vector2()},uR:{value:RAD}};
    const m=new THREE.MeshStandardMaterial({map:tex,alphaTest:0.42,side:THREE.DoubleSide,roughness:1,metalness:0});m.alphaToCoverage=true;
    m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);sh.uniforms.uGr=SEA.gr;sh.fragmentShader='uniform vec4 uGr;\n'+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        diffuseColor.rgb*=uGr.rgb;if(uGr.w>0.0&&vUv.y>0.45){float fh=fract(sin(dot(floor(vUv*vec2(34.0,26.0)),vec2(12.9898,78.233)))*43758.5453);if(fh>1.0-0.045*uGr.w)diffuseColor.rgb=fh>0.992?vec3(0.95,0.95,0.92):fh>0.985?vec3(0.95,0.8,0.15):fh>0.975?vec3(0.62,0.4,0.85):vec3(0.9,0.35,0.3);}`);sh.uniforms.uWind=WIND.u;sh.uniforms.uCar=WIND.uC;sh.vertexShader='uniform float uT;uniform vec2 uP;uniform float uR;uniform vec4 uWind;uniform vec4 uCar[8];\n'+sh.vertexShader.replace('#include <project_vertex>',`vec4 wp=modelMatrix*instanceMatrix*vec4(transformed,1.0);vec4 bs=modelMatrix*instanceMatrix*vec4(transformed.x,0.0,transformed.z,1.0);float hh=uv.y;
        float dc=distance(bs.xz,cameraPosition.xz);float shr=1.0-smoothstep(uR-14.0,uR,dc);wp.y=bs.y+(wp.y-bs.y)*shr;
        float gw=0.55+0.45*sin(uT*1.5-dot(bs.xz,uWind.xy)*0.11)*sin(uT*0.37-dot(bs.xz,uWind.xy)*0.023+1.0);
        vec2 wv=(uWind.xy*uWind.z*(0.22*gw+0.05)+vec2(sin(uT*2.3+bs.x*0.31+bs.z*0.17),cos(uT*1.9+bs.z*0.27-bs.x*0.11))*(0.02+0.05*uWind.z))*hh*hh;
        vec2 pu=vec2(0.0);for(int k=0;k<8;k++){vec4 c=uCar[k];vec2 dp=bs.xz-c.xy;float dd=length(dp);float rr=c.w+min(c.z,40.0)*0.06;if(dd>0.01&&dd<rr+1.5){float f=max(0.0,rr-dd)/rr;float sv=k==0?max(0.6,min(1.6,c.z/12.0)):min(1.6,c.z/12.0);
          pu+=dp/dd*f*sv*0.85*hh+vec2(sin(uT*13.0+bs.x*3.1),cos(uT*11.0+bs.z*2.7))*f*min(c.z,30.0)*0.004*hh;}}
        vec2 dp0=bs.xz-uP;float dd0=length(dp0);pu+=dd0>0.01?dp0/dd0*max(0.0,2.0-dd0)*0.6*hh:vec2(0.0);
        wp.xz+=wv+pu;wp.y-=(length(pu)*0.45+length(wv)*0.25);
        vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;`);};
    m.customProgramCacheKey=()=>'tallGrass';
    const geo=(()=>{const parts=[0,Math.PI/3,2*Math.PI/3].map(r=>{const g=new THREE.PlaneGeometry(1.25,0.9);g.translate(0,0.45,0);g.rotateY(r);return g;});const all=new THREE.BufferGeometry();
      ['position','uv'].forEach(k=>{const n=parts.reduce((a,p)=>a+p.attributes[k].array.length,0),arr=new Float32Array(n);let o=0;parts.forEach(p=>{arr.set(p.attributes[k].array,o);o+=p.attributes[k].array.length;});all.setAttribute(k,new THREE.BufferAttribute(arr,parts[0].attributes[k].itemSize));});
      const nv=all.attributes.position.count,nor=new Float32Array(nv*3);for(let i=0;i<nv;i++)nor[i*3+1]=1;all.setAttribute('normal',new THREE.BufferAttribute(nor,3));
      const idx=[];let b=0;parts.forEach(p=>{p.index.array.forEach(v=>idx.push(v+b));b+=p.attributes.position.count;});all.setIndex(idx);return all;})();
    const im=new THREE.InstancedMesh(geo,m,CAP);im.count=0;im.frustumCulled=false;im.receiveShadow=true;im.castShadow=false;im.userData.mirOff=1;im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(im);
    // case per riquadro (per non far crescere erba dentro i muri)
    const BB=new Map();const bbOf=(i,j)=>{const k=tk(i,j);let L=BB.get(k);if(L)return L;L=[];for(const bi of(bldT.get(k)||[])){const r=NW.J.blds[bi][3];let a=1e9,c=-1e9,d=1e9,e=-1e9;for(let q=0;q<r.length;q+=2){a=Math.min(a,r[q]);c=Math.max(c,r[q]);d=Math.min(d,r[q+1]);e=Math.max(e,r[q+1]);}L.push([a-1.5,c+1.5,d-1.5,e+1.5]);}BB.set(k,L);return L;};
    const inB=(x,z)=>{const i=Math.floor(x/TS),j=Math.floor(z/TS);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const q of bbOf(i+a,j+b))if(x>q[0]&&x<q[1]&&z>q[2]&&z<q[3])return true;return false;};
    const CC=new Map(),M4=new THREE.Matrix4(),V=new THREE.Vector3(),Q=new THREE.Quaternion(),S=new THREE.Vector3(),UPV=new THREE.Vector3(0,1,0);
    const cellOf=(ci,cj)=>{const k=ci+','+cj;let c=CC.get(k);if(c)return c;c=[];const cx=(ci+0.5)*CELL,cz=(cj+0.5)*CELL;
      const ok0=NW.inside(cx,cz)&&!(NW.J.alp&&NW.J.alp.some(a=>Math.hypot(cx-a[0],cz-a[1])<480));
      // macchie: in alcuni punti fitta, altrove rada o assente
      const pn=hsh(Math.floor(cx/24),Math.floor(cz/24))*0.6+hsh(Math.floor(cx/9)+7,Math.floor(cz/9)+3)*0.4;
      if(ok0&&pn>0.14&&urbD(cx,cz)>9){const near=NW.near(cx,cz,CELL+12).map(n=>({R:n.R,i:n.i}));
        for(let q=0;q<K;q++){const x=cx+(hsh(ci*31+q,cj*17)-0.5)*CELL,z=cz+(hsh(cj*29+q*7,ci*13+q)-0.5)*CELL,r=hsh(ci+q*5,cj-q*3);if(r>Math.min(1,(pn-0.05)*2.2))continue;
          let bad=false;for(const n of near){const R=n.R;if(R.c>=10)continue;let dmin=1e9;for(let t=Math.max(0,n.i-2);t<Math.min(R.N-1,n.i+3);t++){const ax=R.X[t],az=R.Z[t],ex=R.X[t+1]-ax,ez=R.Z[t+1]-az,l2=ex*ex+ez*ez||1e-9;let u=((x-ax)*ex+(z-az)*ez)/l2;u=u<0?0:u>1?1:u;dmin=Math.min(dmin,Math.hypot(x-ax-u*ex,z-az-u*ez));}if(dmin<R.w/2+2.2){bad=true;break;}}
          if(bad||NW.lakeAt(x,z)||inB(x,z)||urbD(x,z)<8||inPiaz(x,z,2)||NW.cityAt(x,z)||(NW.J.alp||[]).some(a=>Math.abs(a[0]-x)<380&&Math.abs(a[1]-z)<380))continue;if(window.__FIELDS&&__FIELDS.some(F=>{const dx=x-F.x,dz=z-F.z;if(dx*dx+dz*dz>F.r*F.r)return false;const u=dx*F.ca+dz*F.sa,v=-dx*F.sa+dz*F.ca;return Math.abs(u)<F.W/2+1&&Math.abs(v)<F.D/2+1;}))continue;const y=gH(x,z);if(y>1150)continue;
          const sc=0.8+hsh(q*3+ci,q+cj)*0.6;c.push(x,y-0.04,z,r*6.283,sc,r);}}
      CC.set(k,c);if(CC.size>900){const it=CC.keys().next().value;CC.delete(it);}return c;};
    let lx=1e9,lz=1e9,tm=0,lastMul=-1;
    function update(dt){U.uT.value+=dt;U.uP.value.set(pl.x,pl.z);tm-=dt;const cx=camera.position.x,cz=camera.position.z,mul=AUTOQ.lvl>=6?0.35:AUTOQ.lvl>=4?0.6:1;
      if(Math.hypot(cx-lx,cz-lz)<3&&tm>0&&mul===lastMul)return;tm=0.5;lx=cx;lz=cz;lastMul=mul;
      const ci0=Math.floor(cx/CELL),cj0=Math.floor(cz/CELL),R=Math.ceil(RAD/CELL)+1;let n=0,made=0;
      for(let a=-R;a<=R&&n<CAP;a++)for(let b=-R;b<=R&&n<CAP;b++){const x=(ci0+a+0.5)*CELL,z=(cj0+b+0.5)*CELL;if((x-cx)**2+(z-cz)**2>(RAD+CELL)**2)continue;const key=(ci0+a)+','+(cj0+b);
        if(!CC.has(key)){if(made>14)continue;made++;}const c=cellOf(ci0+a,cj0+b);
        for(let q=0;q<c.length&&n<CAP;q+=6){if(c[q+5]>mul)continue;V.set(c[q],c[q+1],c[q+2]);Q.setFromAxisAngle(UPV,c[q+3]);S.set(c[q+4],c[q+4]*(0.85+c[q+5]*0.5),c[q+4]);M4.compose(V,Q,S);im.setMatrixAt(n++,M4);}}
      im.count=n;im.instanceMatrix.needsUpdate=true;if(made>14)tm=0;}
    return{update,im};})();
  // zone fuori inquadratura (e fuori dagli specchietti): non si disegnano affatto. Si usano i "livelli" di three.js, così la visibilità
  // decisa dal resto del gioco (luci, insegne, fuochi…) resta intatta. Margine di 40 m per le ombre di ciò che sta appena fuori.
  const CF=new THREE.Frustum(),CF2=new THREE.Frustum(),CPM=new THREE.Matrix4(),CBX=new THREE.Box3();
  // livelli: 0 = tutto ciò che non è di una zona; 3 = zona vista davanti; 4 = zona vista negli specchietti (solo strade, terreno ed edifici)
  camera.layers.enable(3);rearCam.layers.enable(4);const OURS=1|8|16;
  function tileLeaves(L,list){const add=o=>o.traverse(c=>{if(c.isMesh||c.isSprite||c.isPoints||c.isLine)L.push(c);});list.forEach(add);return L;}
  // (v191) oggetti piccoli (raggio < 6 m: cartelli, cassette, panchine, insegne, cabine…) si disegnano solo entro ~110 volte il loro raggio:
  // un cartello di 1 m fino a ~110 m, dove è già largo pochi pixel. Sui computer lenti il costo era il numero di oggetti da disegnare, non i pixel.
  const _bsV=new THREE.Vector3();
  function leafBS(c){if(c.isInstancedMesh||!c.geometry||c.isSprite)return null;const g=c.geometry;if(!g.boundingSphere)g.computeBoundingSphere();const s=g.boundingSphere;if(!s||!isFinite(s.radius))return null;
    c.updateWorldMatrix(true,false);_bsV.copy(s.center).applyMatrix4(c.matrixWorld);const r=s.radius*c.matrixWorld.getMaxScaleOnAxis();return r<6?[_bsV.x,_bsV.z,r]:null;}
  // (v196) zone nascoste dai palazzi: dalla posizione della telecamera si fa una «sagoma» a 360° dei palazzi vicini (per ogni mezzo grado:
  // quanto in alto arriva il palazzo più coprente e a che distanza). Una zona intera che in ogni direzione in cui si estende sta dietro
  // e sotto quella sagoma non si disegna. Prudente: solo palazzi di zone già costruite (quindi davvero a schermo), entro 280 m, alti
  // almeno 3 m sopra gli occhi, pareti prese alla loro distanza maggiore, un grado e mezzo di margine ai lati. Mai la zona dove si è.
  const OCC=(()=>{const N=720,K=N/(Math.PI*2),oT=new Float32Array(N),oD=new Float32Array(N),st={zone_nascoste:0,palazzi:0,ms:0};window.__occ=st;
    let lx=1e9,lz=1e9,ly=1e9,ready=false;const _b=new THREE.Box3();
    const bin=a=>{let k=Math.floor((a+Math.PI)*K);return k<0?k+N:k>=N?k-N:k;};
    function build(cx,cy,cz){const t0=performance.now();oT.fill(-1e9);oD.fill(0);const ci=Math.floor(cx/TS),cj=Math.floor(cz/TS),R=280;let nb=0;
      for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const T=tiles.get(tk(ci+a,cj+b));if(!T||!T.det||T.dgen)continue;const bl=bldT.get(T.key);if(!bl)continue;
        for(const bi of bl){const B=NW.J.blds[bi],top=B[2]+B[0],r=B[3];if(!r||r.length<6||top<cy+3)continue;const n=r.length/2;
          let mx=1e9,Mx=-1e9,mz=1e9,Mz=-1e9;for(let q=0;q<n;q++){const x=r[q*2],z=r[q*2+1];if(x<mx)mx=x;if(x>Mx)Mx=x;if(z<mz)mz=z;if(z>Mz)Mz=z;}
          if(cx>mx-1&&cx<Mx+1&&cz>mz-1&&cz<Mz+1)continue;const dd=Math.hypot(Math.max(mx-cx,0,cx-Mx),Math.max(mz-cz,0,cz-Mz));if(dd>R)continue;nb++;
          for(let q=0;q<n;q++){const ax=r[q*2]-cx,az=r[q*2+1]-cz,bx=r[(q+1)%n*2]-cx,bz=r[(q+1)%n*2+1]-cz,da=Math.hypot(ax,az),db=Math.hypot(bx,bz);if(da<1||db<1)continue;
            const dF=Math.max(da,db),tn=(top-cy)/dF;let A=Math.atan2(az,ax),Bn=Math.atan2(bz,bx),d=Bn-A;if(d>Math.PI)d-=Math.PI*2;else if(d<-Math.PI)d+=Math.PI*2;if(d<0){A=Bn;d=-d;}
            // solo i mezzi gradi coperti per intero dalla parete
            const k0=Math.ceil((A+Math.PI)*K),k1=Math.floor((A+d+Math.PI)*K)-1;for(let k=k0;k<=k1;k++){const j=((k%N)+N)%N;if(tn>oT[j]){oT[j]=tn;oD[j]=dF;}}}}}
      st.palazzi=nb;st.ms=+(performance.now()-t0).toFixed(2);ready=true;}
    function update(){const c=camera.position;if(Math.abs(c.x-lx)+Math.abs(c.z-lz)+Math.abs(c.y-ly)<1.5&&ready)return false;lx=c.x;lz=c.z;ly=c.y;
      if(window.__noOcc||!NW.cityAt(c.x,c.z)){ready=false;return true;}build(c.x,c.y,c.z);return true;}
    function top(T){const n=T.leavesN;if(T.occN===n)return T.occTop;let y=-1e9;for(const L of [T.lb||[],T.ld||[]])for(const o of L){const g=o.geometry;if(!g)continue;if(!g.boundingBox)g.computeBoundingBox();if(!g.boundingBox)continue;
        _b.copy(g.boundingBox);o.updateWorldMatrix(true,false);_b.applyMatrix4(o.matrixWorld);let t=_b.max.y;if(o.isInstancedMesh){const a=o.instanceMatrix.array;let my=-1e9;for(let i=0;i<o.count;i++)my=Math.max(my,a[i*16+13]);t=Math.max(t,my+g.boundingBox.max.y*1.5);}if(t>y)y=t;}
      T.occN=n;T.occTop=y;return y;}
    function hidden(T){if(!ready||window.__noOcc)return false;const c=camera.position,x0=T.i*TS,z0=T.j*TS,x1=x0+TS,z1=z0+TS;if(c.x>=x0-5&&c.x<=x1+5&&c.z>=z0-5&&c.z<=z1+5)return false;
      const dN=Math.hypot(Math.max(x0-c.x,0,c.x-x1),Math.max(z0-c.z,0,c.z-z1));if(dN<30)return false;const tn=(top(T)-c.y)/dN;
      let A=1e9,Bx=-1e9;const a0=Math.atan2(z0-c.z,x0-c.x);for(const [x,z] of [[x0,z0],[x1,z0],[x0,z1],[x1,z1]]){let a=Math.atan2(z-c.z,x-c.x)-a0;if(a>Math.PI)a-=Math.PI*2;else if(a<-Math.PI)a+=Math.PI*2;if(a<A)A=a;if(a>Bx)Bx=a;}
      const k0=Math.floor((a0+A+Math.PI)*K)-3,k1=Math.ceil((a0+Bx+Math.PI)*K)+3;for(let k=k0;k<=k1;k++){const j=((k%N)+N)%N;if(!(oD[j]>0&&dN>oD[j]&&tn<oT[j]))return false;}return true;}
    return{update,hidden};})();
  function cullTiles(){camera.updateMatrixWorld();const occM=OCC.update();let occN=0;CPM.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);CF.setFromProjectionMatrix(CPM);
    const rear=view==='cockpit'&&!roadV&&CFG.mir!==false&&!QG.noMir&&started;if(rear){rearCam.updateMatrixWorld();CPM.multiplyMatrices(rearCam.projectionMatrix,rearCam.matrixWorldInverse);CF2.setFromProjectionMatrix(CPM);}
    const M=40;tiles.forEach(T=>{const x0=T.i*TS,z0=T.j*TS;CBX.min.set(x0-M,T.y0??-200,z0-M);CBX.max.set(x0+TS+M,T.y1??3200,z0+TS+M);let vm=CF.intersectsBox(CBX);if(vm&&QG.viewK<1){const c=camera.position,dx=Math.max(T.i*TS-c.x,0,c.x-T.i*TS-TS),dz=Math.max(T.j*TS-c.z,0,c.z-T.j*TS-TS);if(dx*dx+dz*dz>(scene.fog.far*1.03)**2)vm=false;}if(vm&&T.leavesN!==undefined&&OCC.hidden(T)){vm=false;occN++;}const vr=rear&&CF2.intersectsBox(CBX),cx=camera.position.x,cz=camera.position.z,PD=QG.propD||380,ddx=Math.max(x0-cx,0,cx-x0-TS),ddz=Math.max(z0-cz,0,cz-z0-TS),nearT=ddx*ddx+ddz*ddz<PD*PD,SK=110*PD/380,near2=ddx*ddx+ddz*ddz<(6*SK)**2,st=(vm?1:0)|(vr?2:0)|(near2?4+(((cx/40)|0)*7919+((cz/40)|0))*8+PD*1e7:0);
      const n=T.objs.length*1000+(T.dobj?T.dobj.length:0);if(st===T.cv&&n===T.cn)return;T.cn=n;T.cv=st;
      if(T.leavesN!==n){T.lb=tileLeaves([],T.objs);T.ld=T.dobj?tileLeaves([],T.dobj):[];T.leavesN=n;}
      const mb=(vm?8:0)|(vr?16:0),md=vm?8:0;
      const sm=(c,m)=>{if(!m)return 0;let b=c.userData._bs;if(b===undefined)b=c.userData._bs=leafBS(c);if(!b)return m;const d=Math.max(0,Math.hypot(b[0]-cx,b[1]-cz)-b[2]);return d<Math.max(40,b[2]*SK)?m:0;};
      for(const c of T.lb)if((c.layers.mask&~OURS)===0)c.layers.mask=sm(c,mb);
      for(const c of T.ld)if((c.layers.mask&~OURS)===0){if(c.userData.small){let ok=vm&&nearT;if(ok&&c.geometry.boundingSphere){const s=c.geometry.boundingSphere,dx=c.position.x+s.center.x-cx,dz=c.position.z+s.center.z-cz,d=Math.max(0,Math.hypot(dx,dz)-s.radius);ok=d<PD;}c.layers.mask=ok?8:0;}else c.layers.mask=sm(c,md);}});window.__occ.zone_nascoste=occN;
    // terreno lontano oltre la nebbia: con la vista accorciata (qualità automatica, schede lente) non si disegna
    {const FF=QG.viewK<1?scene.fog.far*1.05:1e9,c=camera.position;far.forEach(F=>{const x0=F.i*FS,z0=F.j*FS,dx=Math.max(x0-c.x,0,c.x-x0-FS),dz=Math.max(z0-c.z,0,c.z-z0-FS),v=dx*dx+dz*dz<FF*FF;if(F.m.visible!==v)F.m.visible=v;});}}
  let lastBox=null,VXW=0;
  // ---------- fusione dei blocchi (v177): qualche secondo dopo la costruzione di una zona, tutto ciò che è rimasto fermo
  // si fonde in un pezzo per materiale. Si scattano le posizioni alla fine della costruzione: ciò che nel frattempo si è mosso,
  // è sparito o è stato nascosto (bandiere, porte, luci notturne, oggetti animati) resta com'è. Veicoli e persone non si toccano.
  const FUSE=(()=>{const NO=['mov','mixer','glb','nomerge','veh','role','human','body','ptree','mname','fused'],Q=[],_v=new THREE.Vector3(),_n=new THREE.Vector3(),_m3=new THREE.Matrix3();let busy=0;
    const okAttr=g=>{if(!g||g.isInstancedBufferGeometry||!g.attributes.position||g.attributes.position.itemSize!==3||g.morphAttributes&&Object.keys(g.morphAttributes).length)return false;
      for(const k in g.attributes)if(k!=='position'&&k!=='normal'&&k!=='uv'&&k!=='color')return false;const c=g.attributes.color;return !c||c.itemSize===3;};
    const okMat=m=>m&&!Array.isArray(m)&&!m.transparent&&m.blending===THREE.NormalBlending&&!m.isShaderMaterial&&!m.isMeshPhysicalMaterial&&m.visible!==false;
    const plain=m=>m&&m.isMeshStandardMaterial&&!m.isMeshPhysicalMaterial&&!m.map&&!m.emissiveMap&&!m.normalMap&&!m.alphaMap&&!m.aoMap&&!m.lightMap&&!m.roughnessMap&&!m.metalnessMap&&!m.envMap&&m.emissive.getHex()===0&&m.onBeforeCompile===THREE.Material.prototype.onBeforeCompile&&!Object.keys(m.userData).filter(k=>k!=='fixed').length;
    const PAL=new Map(),palMat=(m,hasN)=>{const r=Math.round(m.roughness*4)/4,mt=Math.round(m.metalness*2)/2,ei=1,k=[r,mt,ei,m.side,m.flatShading?1:0,hasN?1:0,m.fog?1:0].join(',');
      let p=PAL.get(k);if(!p){p=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:r,metalness:mt,envMapIntensity:ei,side:m.side,flatShading:m.flatShading,fog:m.fog});p.name='palette';PAL.set(k,p);}return p;};
    const bad=o=>{const u=o.userData;if(u)for(const k of NO)if(u[k]!==undefined)return true;return false;};
    function mark(T){const L=[];const walk=(o,anc)=>{if(!o.visible||bad(o))return;if(o.isMesh){if(!o.isInstancedMesh&&!o.isSkinnedMesh&&okAttr(o.geometry)&&okMat(o.material)&&o.onBeforeRender===THREE.Object3D.prototype.onBeforeRender)L.push([o,o.matrixWorld.elements.slice(),o.material,o.material.color?o.material.color.getHex():-1,W]);}
        for(const c of o.children)walk(c);};
      // W: 0 = parte fissa della zona (resta finché la zona esiste), 1 = dettagli (spariscono quando ci si allontana)
      let W=0;for(const o of T.objs){if(o.isSprite||o.isLight||o.isInstancedMesh||!o.parent)continue;o.updateMatrixWorld(true);walk(o);}
      W=1;for(const o of T.dobj){if(o.isSprite||o.isLight||o.isInstancedMesh)continue;o.updateMatrixWorld(true);walk(o);}
      T.fz=L;T.fzAt=performance.now()+4000;Q.push(T);}
    const still=(o,E)=>{let a=o;for(;a&&!a.isScene;a=a.parent)if(!a.visible)return false;if(!a)return false;const e=o.matrixWorld.elements;for(let i=0;i<16;i++)if(Math.abs(e[i]-E[i])>1e-4)return false;return true;};
    function fuse(T){const L=T.fz;T.fz=null;if(!T.det||!L)return;const B=new Map();
      for(const [o,E,m0,c0,W] of L){if(!still(o,E))continue;const g=o.geometry,m=o.material;let qc='';if(T.i!==undefined){if(!g.boundingSphere)g.computeBoundingSphere();_v.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);qc=((_v.x-T.i*TS<TS/2)?0:1)+((_v.z-T.j*TS<TS/2)?0:2);}   // (v248) si fonde per quarti di zona, così la camera può scartare i quarti che non vede
        const sh='|'+(o.receiveShadow?1:0)+'|'+o.renderOrder+'|'+W+'|'+qc;let k,pm=null;
        // tinta unita (niente immagini né luce propria): tutti i colori della zona in un pezzo solo, il colore passa nei vertici
        if(plain(m0)&&m0.color.getHex()===c0){pm=palMat(m0,!!g.attributes.normal);k='P'+pm.uuid+sh;}else k=m.uuid+'|'+(g.attributes.normal?1:0)+(g.attributes.uv?1:0)+(g.attributes.color?1:0)+sh;
        let b=B.get(k);if(!b)B.set(k,b={m:pm||m,pal:!!pm,W,o0:o,list:[],cols:[],nv:0,ni:0});b.list.push(o);b.cols.push(m0.color);b.nv+=g.attributes.position.count;b.ni+=g.index?g.index.count:g.attributes.position.count;}
      let saved=0;
      B.forEach(b=>{if(b.list.length<2)return;const g0=b.o0.geometry,hasN=!!g0.attributes.normal,hasU=!b.pal&&!!g0.attributes.uv,hasC=b.pal||!!g0.attributes.color;
        const P=new Float32Array(b.nv*3),N=hasN?new Float32Array(b.nv*3):null,U=hasU?new Float32Array(b.nv*2):null,C=hasC?new Float32Array(b.nv*3):null,I=new Uint32Array(b.ni);let ov=0,oi=0;
        for(let li=0;li<b.list.length;li++){const o=b.list[li],mc=b.cols[li],g=o.geometry,M=o.matrixWorld,pa=g.attributes.position,na=g.attributes.normal,ua=g.attributes.uv,ca=g.attributes.color,n=pa.count;_m3.getNormalMatrix(M);
          for(let i=0;i<n;i++){_v.fromBufferAttribute(pa,i).applyMatrix4(M);P[(ov+i)*3]=_v.x;P[(ov+i)*3+1]=_v.y;P[(ov+i)*3+2]=_v.z;
            if(N){_n.fromBufferAttribute(na,i).applyMatrix3(_m3).normalize();N[(ov+i)*3]=_n.x;N[(ov+i)*3+1]=_n.y;N[(ov+i)*3+2]=_n.z;}
            if(U){U[(ov+i)*2]=ua.getX(i);U[(ov+i)*2+1]=ua.getY(i);}if(C){if(b.pal){const r=ca?ca.getX(i):1,gg=ca?ca.getY(i):1,bb=ca?ca.getZ(i):1;C[(ov+i)*3]=r*mc.r;C[(ov+i)*3+1]=gg*mc.g;C[(ov+i)*3+2]=bb*mc.b;}else{C[(ov+i)*3]=ca.getX(i);C[(ov+i)*3+1]=ca.getY(i);C[(ov+i)*3+2]=ca.getZ(i);}}}
          const flip=M.determinant()<0,ix=g.index,cnt=ix?ix.count:n;for(let t=0;t<cnt;t+=3){const a0=ix?ix.getX(t):t,a1=ix?ix.getX(t+1):t+1,a2=ix?ix.getX(t+2):t+2;I[oi+t]=a0+ov;I[oi+t+1]=(flip?a2:a1)+ov;I[oi+t+2]=(flip?a1:a2)+ov;}
          ov+=n;oi+=cnt;}
        const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));if(N)g.setAttribute('normal',new THREE.BufferAttribute(N,3));if(U)g.setAttribute('uv',new THREE.BufferAttribute(U,2));if(C)g.setAttribute('color',new THREE.BufferAttribute(C,3));
        g.setIndex(new THREE.BufferAttribute(I,1));g.computeBoundingSphere();g.computeBoundingBox();
        const mm=new THREE.Mesh(g,b.m);mm.castShadow=false;mm.receiveShadow=b.o0.receiveShadow;mm.renderOrder=b.o0.renderOrder;mm.matrixAutoUpdate=false;mm.userData.fused=1;
        for(const o of b.list){if(o.parent)o.parent.remove(o);}scene.add(mm);(b.W?T.dobj:T.objs).push(mm);saved+=b.list.length-1;});
      FUSE.saved+=saved;}
    // una zona per volta, quando è il suo turno: la fusione costa qualche millisecondo
    // una volta sola: chiese, torri, monumenti e tutto ciò che sta fuori dalle zone (costruito all'avvio); si fonde per riquadri di 2 km
    let G0=0;const GSEEN=new WeakSet();function globalMark(){const inT=new Set();tiles.forEach(T=>{T.objs.forEach(o=>inT.add(o));if(T.dobj)T.dobj.forEach(o=>inT.add(o));});
      const L=[];for(const o of scene.children){if(inT.has(o)||!o.visible||bad(o)||o.isSprite||o.isLight||o.isInstancedMesh)continue;o.updateMatrixWorld(true);
        o.traverse(c=>{if(GSEEN.has(c))return;GSEEN.add(c);if(!c.isMesh||c.isInstancedMesh||c.isSkinnedMesh||!okAttr(c.geometry)||!okMat(c.material)||c.onBeforeRender!==THREE.Object3D.prototype.onBeforeRender)return;for(let a=c;a&&a!==scene;a=a.parent)if(!a.visible||bad(a))return;
          if(!c.geometry.boundingSphere)c.geometry.computeBoundingSphere();_v.copy(c.geometry.boundingSphere.center).applyMatrix4(c.matrixWorld);L.push([c,c.matrixWorld.elements.slice(),c.material,c.material.color?c.material.color.getHex():-1,'g'+Math.floor(_v.x/2000)+','+Math.floor(_v.z/2000)]);});}
      if(L.length>1){const GT={det:true,objs:[],dobj:[],fz:L,fzAt:performance.now()+5000,glob:1};Q.push(GT);}}
    function step(){const now0=performance.now();if(now0>G0){G0=now0+8000;try{globalMark();}catch(e){console.warn('fusione globale',e);}const P=window.__prof;if(P){const d=performance.now()-now0,q=P['fuse.mark']||(P['fuse.mark']={n:0,tot:0,max:0});q.n++;q.tot+=d;q.max=Math.max(q.max,d);}}if(!Q.length)return;const now=performance.now();for(let i=0;i<Q.length;i++){const T=Q[i];if(!T.det||!T.fz){Q.splice(i,1);i--;continue;}if(now<T.fzAt)continue;Q.splice(i,1);
        const t0=performance.now();try{fuse(T);}catch(e){console.warn('fusione zona',e);}const P=window.__prof;if(P){const d=performance.now()-t0,q=P['fuse']||(P['fuse']={n:0,tot:0,max:0});q.n++;q.tot+=d;q.max=Math.max(q.max,d);}return;}}
    return window.__fuse={mark,step,saved:0,Q,tiles};})();
  let BSYNC=true;const RQ=[];
  const stepDQ=PROF('tile.detail(fetta)',function(budget){const t0=performance.now();while(DQ.length&&performance.now()-t0<budget){const [T,g]=DQ[0];if(T.dgen!==g||!T.det||tiles.get(T.key)!==T){DQ.shift();continue;}let d=false;try{d=g.next().done;}catch(e){console.warn('dettagli a pezzi',e);d=true;}if(d){DQ.shift();T.dgen=null;}}});
  const stepRQ=PROF('tile.roads(fetta)',function(budget){const t0=performance.now();while(RQ.length&&performance.now()-t0<budget){const [T,g]=RQ[0];if(tiles.get(T.key)!==T){RQ.shift();continue;}let d=false;try{d=g.next().done;}catch(e){console.warn('strade a pezzi',e);d=true;}if(d)RQ.shift();}});
  // ---------- caricamento a tappe (v188): alla partenza si prepara solo l'essenziale attorno all'auto (le 9 zone vicine complete
  // e il terreno lontano entro ~3 km), mostrando una barra; il resto arriva in sottofondo mentre già si guida.
  // Prima si costruivano 49 zone e 49 pezzi di terreno lontano tutti insieme, a schermo fermo: sui computer lenti erano minuti.
  let LOAD=null,PEND=0;
  function loadUI(){let o=document.getElementById('loadOv');if(!o){o=document.createElement('div');o.id='loadOv';
      o.innerHTML='<div class="lbox"><div class="lt" id="loadT">Preparo la strada…</div><div class="lbar"><i id="loadB"></i></div><div class="ln" id="loadN"></div></div>';document.body.appendChild(o);}
    o.style.display='flex';return o;}
  function beginLoad(cb){if(LOAD&&LOAD.cb&&cb){const c0=LOAD.cb;LOAD.cb=()=>{c0();cb();};}else if(LOAD){if(cb)LOAD.cb=cb;}else LOAD={cb:cb||null,t0:performance.now(),p:0};
    paused=true;loadUI();const c=NW.cityAt(pl.x,pl.z);document.getElementById('loadT').textContent=c&&c.n?'Arrivo a '+c.n+'…':'Preparo la strada…';}
  function loadStep(){const L=LOAD,t0=performance.now(),cx=pl.x,cz=pl.z,ci=Math.floor(cx/TS),cj=Math.floor(cz/TS),fi=Math.floor(cx/FS),fj=Math.floor(cz/FS),B=40;BSYNC=true;
    let tot=0,done=0;const over=()=>performance.now()-t0>B;
    // terreno lontano vicino
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const i=fi+a,j=fj+b;if(!okTile(i*FS,j*FS,FS))continue;tot++;if(far.has(tk(i,j))){done++;continue;}if(!over()){buildFar(i,j);done++;}}
    // le 9 zone attorno all'auto: costruite e con i dettagli, dalla più vicina
    const near=[];for(let a=-DET;a<=DET;a++)for(let b=-DET;b<=DET;b++){const i=ci+a,j=cj+b;if(okTile(i*TS,j*TS,TS))near.push([Math.abs(a)+Math.abs(b),i,j]);}near.sort((p,q)=>p[0]-q[0]);
    for(const [,i,j] of near){tot+=3;let T=tiles.get(tk(i,j));if(!T&&!over())T=build(i,j);if(!T)continue;done++;if(!T.det&&!over())detail(T);if(!T.det)continue;done++;}
    // arredo delle zone appena fatte
    if(!over()){let g=0;while(VX.busy()&&!over()&&g++<400)VX.update(0,false);}
    const vb=VX.busy();for(const [,i,j] of near){const T=tiles.get(tk(i,j));if(T&&T.det&&!vb)done++;}
    L.p=Math.max(L.p,tot?done/tot:1);const bar=document.getElementById('loadB'),nn=document.getElementById('loadN');if(bar)bar.style.width=(L.p*100).toFixed(0)+'%';if(nn)nn.textContent=Math.round(L.p*100)+'%';
    if(done<tot||vb)return;
    // pronto: il resto (zone più lontane) arriva in sottofondo
    if(HDT)HDT.update(0,true);lastBox=[(ci-DET)*TS+1,(cj-DET)*TS+1,(ci+DET+1)*TS-1,(cj+DET+1)*TS-1];nearBox.value.set(...lastBox);cullTiles();
    const cb=L.cb;LOAD=null;BSYNC=false;
    const fin=()=>{const o=document.getElementById('loadOv');if(o)o.style.display='none';paused=false;pl.camInit=false;if(cb)try{cb();}catch(e){console.warn('dopo il caricamento',e);}};
    // i materiali nuovi si preparano adesso, a schermo coperto, non al primo fotogramma di guida
    if(nn)nn.textContent='preparo i materiali…';if(bar)bar.style.width='100%';setTimeout(()=>{try{const cp=camera.position.clone();camera.position.set(pl.x,(pl.terrH||0)+2,pl.z);camera.updateMatrixWorld();renderer.compile(scene,camera);camera.position.copy(cp);}catch(e){}fin();},30);}
  function update(dt,force){if(LOAD&&!force){loadStep();return;}const cx=camera.position.x,cz=camera.position.z;BSYNC=!!force;if(force){while(RQ.length){const [T,g]=RQ.shift();if(tiles.get(T.key)===T)while(!g.next().done);}while(DQ.length){const [T,g]=DQ.shift();if(T.dgen===g&&T.det&&tiles.get(T.key)===T){while(!g.next().done);T.dgen=null;}}}else{const u0=performance.now();stepRQ(5);stepDQ(Math.max(2,6-(performance.now()-u0)));}if(!NW.inside(cx,cz)&&!force)return;const ci=Math.floor(cx/TS),cj=Math.floor(cz/TS);
    // intro col drone: durante una ripresa non si costruisce né si smonta niente (la zona è già pronta)
    if(window.__tileFreeze&&!force){cullTiles();if(HDT)HDT.update(dt,false);WAVT.value+=dt;WIND.update(dt,cx,camera.position.y,cz);SEA.tick();LMX.update(dt);return;}
    let n=force?1e9:1,allNear=true;const want=[];
    for(let a=-RAD;a<=RAD;a++)for(let b=-RAD;b<=RAD;b++){const i=ci+a,j=cj+b;if(!okTile(i*TS,j*TS,TS))continue;const T=tiles.get(tk(i,j)),dd=Math.max(Math.abs(a),Math.abs(b));
      if(!T){want.push([dd,i,j]);allNear=false;}else if(dd<=DET&&!T.det)want.push([dd-0.5,i,j]);else if(dd>DET+1&&T.det)undetail(T);}
    PEND=want.length;let heavy=false;want.sort((p,q)=>p[0]-q[0]);for(const [dd,i,j] of want){if(n--<=0)break;heavy=true;const T=tiles.get(tk(i,j));if(T)detail(T);else{const t=build(i,j);if(Math.round(dd)<=DET&&force)detail(t);}}
    tiles.forEach(T=>{if(Math.abs(T.i-ci)>RAD+1||Math.abs(T.j-cj)>RAD+1)drop(T);});
    if(allNear){lastBox=[(ci-RAD)*TS+1,(cj-RAD)*TS+1,(ci+RAD+1)*TS-1,(cj+RAD+1)*TS-1];}
    if(lastBox)nearBox.value.set(...lastBox);
    // lontano: terreno semplificato fino a 7 km
    if(!HIDE&&(n>0||force)){const fi=Math.floor(cx/FS),fj=Math.floor(cz/FS);for(let a=-FR;a<=FR;a++)for(let b=-FR;b<=FR;b++){const i=fi+a,j=fj+b;if(!okTile(i*FS,j*FS,FS))continue;if(!far.has(tk(i,j))){buildFar(i,j);if(!force)break;}}}
    far.forEach((F,k)=>{const fi=Math.floor(cx/FS),fj=Math.floor(cz/FS);if(Math.abs(F.i-fi)>FR+1||Math.abs(F.j-fj)>FR+1){scene.remove(F.m);F.m.geometry.dispose();far.delete(k);}});
    cullTiles();SNAP.tick(dt);FARC.update(cx,cz,110*(QG.propD||380)/380);if(GRASS&&started)GRASS.update(dt);
    if(HDT)HDT.update(dt,force);if(!window.__noFuse)FUSE.step();WAVT.value+=dt;WNIGHT.value+=((NIGHT?1:0)-WNIGHT.value)*Math.min(1,dt);WIND.update(dt,camera.position.x,camera.position.y,camera.position.z);SEA.tick();
    // (v192) persone animate ferme (pensiline, tavolini): ognuna ha ~350 ossa ricalcolate a ogni fotogramma. Oltre 110 m non si disegnano
    // (sono alte una decina di pixel), tra 45 e 110 m l'animazione va a un terzo dei fotogrammi.
    for(const a of anims){const m=a.m,p=m.position,d=Math.hypot(p.x-cx,p.z-cz),ud=m.userData;
      if(d>110){if(m.visible){m.visible=false;ud.away=1;}continue;}if(ud.away){ud.away=0;m.visible=true;}if(!m.visible)continue;
      if(d<45)ud.mixer.update(dt+(ud.acc||0)),ud.acc=0;else{ud.acc=(ud.acc||0)+dt;if(((ud.fc=(ud.fc||0)+1)%3)===0){ud.mixer.update(ud.acc);ud.acc=0;}}}LMX.update(dt);VXW=heavy&&!force?VXW+1:0;if(!heavy||force||VXW>4){VXW=0;VX.update(dt,force);}}
  function segQ(x,z){return bseg.get(tk(Math.floor(x/BC),Math.floor(z/BC)))||[];}
  // (v255) toglie un solo segmento d'urto (un palo spezzato non ferma più l'auto)
  function segRemove(s){if(!s)return;for(let a=Math.floor(Math.min(s[0],s[2])/BC);a<=Math.floor(Math.max(s[0],s[2])/BC);a++)for(let b=Math.floor(Math.min(s[1],s[3])/BC);b<=Math.floor(Math.max(s[1],s[3])/BC);b++){const l=bseg.get(tk(a,b));if(l){const p=l.indexOf(s);if(p>=0)l.splice(p,1);}}}
  // (v255) OGGETTI CHE SI SPEZZANO. Paletti delineatori: piano si piegano e cadono, a velocità media o alta (oltre ~30 km/h) volano via.
  // Lampioni e semafori: restano solidi, ma a velocità molto alta (oltre ~80 km/h) si spezzano e volano via anche loro, spegnendosi.
  // Ogni voce: posizione, raggio, soglie, copie da nascondere [gruppo, indice], punti luce da spegnere [attributo, indice], segmento d'urto, mesh da far volare.
  const SNAP={list:new Map(),fly:[],
    // (v256) ciò che abbatti resta abbattuto: ogni oggetto ha una chiave (tipo e posizione); il pezzo caduto resta dove si è fermato,
    // anche quando la zona viene ricostruita e fra una partita e l'altra (memoria del browser)
    key:e=>(e.heavy?'H':'D')+Math.round(e.x*10)+','+Math.round(e.z*10),
    add(T,e){(T.snap||(T.snap=[])).push(e);const k=this.key(e),D=DMG.get('s'+k);if(D)this.brk(T,e,D);},
    hit(e){const v=Math.abs(pl.vx||0);if(v<e.v0)return false;const L=((pl.T&&pl.T.L)||4.3)/2,W=((pl.T&&pl.T.W)||1.8)/2,fx=Math.cos(pl.h),fz=-Math.sin(pl.h),dx=e.x-pl.x,dz=e.z-pl.z,lx=(dx*fx+dz*fz)*Math.sign(pl.vx||1),lz=Math.abs(-dx*fz+dz*fx);
      return lz<W+e.r&&lx>-0.3&&lx<L+e.r+v*0.07;},
    brk(T,e,D){e.done=true;const live=D&&D.G&&D.G.parent;const v=D?0:Math.abs(pl.vx||0),fx=Math.cos(pl.h)*Math.sign(pl.vx||1),fz=-Math.sin(pl.h)*Math.sign(pl.vx||1);const G=new THREE.Group();G.position.set(e.x,e.y,e.z);const inv=new THREE.Matrix4().makeTranslation(-e.x,-e.y,-e.z),MI=new THREE.Matrix4(),MW=new THREE.Matrix4();
      for(const[im,i,fly]of e.parts){im.getMatrixAt(i,MI);if(fly!==false&&!live){MW.multiplyMatrices(im.matrixWorld,MI);const m=new THREE.Mesh(im.geometry,im.material);m.matrixAutoUpdate=false;m.matrix.multiplyMatrices(inv,MW);m.castShadow=true;G.add(m);}
        MI.makeScale(0,0,0);im.setMatrixAt(i,MI);im.instanceMatrix.needsUpdate=true;}
      if(e.mk&&!live)e.mk(G,inv);
      if(e.pts)for(const[at,i]of e.pts){at.setY(i,-1e5);at.needsUpdate=true;}if(e.seg)segRemove(e.seg);if(e.onBreak)e.onBreak();
      if(live)return;
      if(D){G.position.fromArray(D.p);G.quaternion.fromArray(D.q);scene.add(G);D.G=G;return;}   // rimesso dove era caduto
      scene.add(G);const hard=v>=e.v1;
      const F={k:'s'+this.key(e),G,t:0,tip:0,ax:fz,az:-fx,vx:hard?fx*v*0.75+(Math.random()-0.5)*3:0,vz:hard?fz*v*0.75+(Math.random()-0.5)*3:0,vy:hard?2+v*0.12+Math.random()*2:0,wtip:hard?3+v*0.25:2.2,spin:hard?(Math.random()-0.5)*8:0,y:e.y,hard};this.fly.push(F);
      if(e.heavy){pl.vx*=0.86;if(typeof crashSound==='function')crashSound(Math.min(2,v*0.06),'front',0);if(typeof thump==='function')thump(1);}else{pl.vx*=0.995;if(typeof thump==='function')thump(0.25);}},
    tick(dt){if(!pl||pl.flip)return;const i0=Math.floor(pl.x/TS),j0=Math.floor(pl.z/TS);for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){const T=tiles.get(tk(i0+di,j0+dj));if(!T||!T.snap)continue;
        for(const e of T.snap){if(e.done)continue;if(Math.abs(e.x-pl.x)>8||Math.abs(e.z-pl.z)>8)continue;if(this.hit(e))this.brk(T,e);}}
      if(TLSNAP)for(const e of TLSNAP){if(e.done||Math.abs(e.x-pl.x)>8||Math.abs(e.z-pl.z)>8)continue;if(this.hit(e))this.brk(null,e);}
      for(let q=this.fly.length-1;q>=0;q--){const F=this.fly[q];F.t+=dt;const G=F.G;
        if(F.hard){F.vy-=9.8*dt;G.position.x+=F.vx*dt;G.position.y+=F.vy*dt;G.position.z+=F.vz*dt;const g=gH(G.position.x,G.position.z);if(G.position.y<g){G.position.y=g;F.vy=F.vy<-2?-F.vy*0.25:0;F.vx*=0.55;F.vz*=0.55;F.spin*=0.5;}}
        if(F.tip<Math.PI/2*0.96){F.tip=Math.min(Math.PI/2*0.96,F.tip+F.wtip*dt);}else F.wtip=0;
        G.quaternion.setFromAxisAngle(_snapAx.set(F.ax,0,F.az),F.tip);if(F.spin)G.rotateY(F.spin*F.t);
        if(F.t>4&&(!F.hard||Math.abs(F.vy)+Math.abs(F.vx)+Math.abs(F.vz)<0.3)&&F.wtip===0||F.t>15){DMG.put(F.k,{p:G.position.toArray().map(v=>Math.round(v*100)/100),q:G.quaternion.toArray().map(v=>Math.round(v*1e4)/1e4),G});this.fly.splice(q,1);}}}};
  const _snapAx=new THREE.Vector3();let TLSNAP=null;
  // (v256) memoria dei danni: oggetti abbattuti e arredi spostati, salvata nel browser (al massimo 3000 voci, le più recenti)
  const DMG=window.__DMG||(window.__DMG=(()=>{const M=new Map();let dirty=false;try{const o=JSON.parse(localStorage.getItem('sim_dmg')||'[]');o.forEach(([k,v])=>M.set(k,v));}catch(e){}
    const save=()=>{if(!dirty)return;dirty=false;try{const a=[...M.entries()].slice(-3000).map(([k,v])=>[k,{p:v.p,q:v.q,y:v.y,t:v.t,ax:v.ax,az:v.az}]);localStorage.setItem('sim_dmg',JSON.stringify(a));}catch(e){}};setInterval(save,5000);addEventListener('pagehide',()=>{dirty=true;save();});
    return{get:k=>CFG.dmgKeep===false?undefined:M.get(k),put:(k,v)=>{if(CFG.dmgKeep===false)return;M.delete(k);M.set(k,v);dirty=true;},clear:()=>{M.clear();dirty=true;save();},size:()=>M.size};})());
  window.__snap=SNAP;
  function addDyn(list){const T={segs:[]};list.forEach(q=>addSeg(T,...q));return T;}
  function remDyn(T){T.segs.forEach(s=>{for(let a=Math.floor(Math.min(s[0],s[2])/BC);a<=Math.floor(Math.max(s[0],s[2])/BC);a++)for(let b=Math.floor(Math.min(s[1],s[3])/BC);b<=Math.floor(Math.max(s[1],s[3])/BC);b++){const l=bseg.get(tk(a,b));if(l){const p=l.indexOf(s);if(p>=0)l.splice(p,1);}}});T.segs=[];}
  // ---------- navigatore sulle strade vere ----------
  const NN=NW.J.nodes.length/2,NX=new Float64Array(NN),NZ=new Float64Array(NN);for(let i=0;i<NN;i++){NX[i]=NW.J.nodes[i*2];NZ[i]=NW.J.nodes[i*2+1];}
  const E=NW.J.edges.map(([ri,i0,i1,a,b,o])=>{const R=NW.roads[ri];return{ri,i0,i1,a,b,o,len:R.cum[i1]-R.cum[i0]};});
  const OUT=Array.from({length:NN},()=>[]);E.forEach((e,k)=>{OUT[e.a].push(k*2);if(!e.o)OUT[e.b].push(k*2+1);});
  const nodeHash=new Map();for(let i=0;i<NN;i++){const k=tk(Math.floor(NX[i]/200),Math.floor(NZ[i]/200));let l=nodeHash.get(k);if(!l)nodeHash.set(k,l=[]);l.push(i);}
  function nearestNode(x,z){let best=-1,bd=1e18;for(let r=0;r<6&&best<0;r++){for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){const l=nodeHash.get(tk(Math.floor(x/200)+a,Math.floor(z/200)+b));if(l)for(const i of l){const d=Math.hypot(NX[i]-x,NZ[i]-z);if(d<bd){bd=d;best=i;}}}}return best;}
  function epts(k){const e=E[k>>1],R=NW.roads[e.ri],P=[];for(let i=e.i0;i<=e.i1;i++)P.push([R.X[i],R.Z[i]]);if(k&1)P.reverse();return P;}
  function dijkstra(src,dst){const dist=new Float64Array(NN).fill(1e18),prev=new Int32Array(NN).fill(-1),heap=[];
    const push=(d,n)=>{heap.push([d,n]);let i=heap.length-1;while(i>0){const p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p;}};
    const pop=()=>{const t=heap[0],l=heap.pop();if(heap.length){heap[0]=l;let i=0;for(;;){const a=i*2+1,b=a+1;let m=i;if(a<heap.length&&heap[a][0]<heap[m][0])m=a;if(b<heap.length&&heap[b][0]<heap[m][0])m=b;if(m===i)break;[heap[m],heap[i]]=[heap[i],heap[m]];i=m;}}return t;};
    src.forEach(([n,c,k])=>{if(c<dist[n]){dist[n]=c;prev[n]=-2-k;push(c,n);}});
    while(heap.length){const [d,u]=pop();if(d>dist[u])continue;if(u===dst)break;for(const k of OUT[u]){const e=E[k>>1],v=k&1?e.a:e.b,cl=NW.roads[e.ri].c,pen=cl===8?2.2:cl===7?1.25:1;const nd=d+e.len*pen;if(nd<dist[v]){dist[v]=nd;prev[v]=k;push(nd,v);}}}
    if(dist[dst]>=1e18)return null;const ks=[];let v=dst;while(prev[v]>=0){const k=prev[v];ks.unshift(k);const e=E[k>>1];v=k&1?e.b:e.a;}return {ks,first:-2-prev[v],start:v};}
  function buildRoute(dst){const m=/^nwp_(\d+)$/.exec(dst||''),mp=/^pt_(-?[\d.]+)_(-?[\d.]+)$/.exec(dst||'');if(!m&&!mp)return null;const P0=m?NW.places[+m[1]]:{x:+mp[1],z:+mp[2]};if(!P0)return null;const dn=nearestNode(P0.x,P0.z);if(dn<0)return null;   // pt_x_z: punto qualunque scelto sulla mappa (si arriva al nodo stradale più vicino)
    // partenza: il segmento di strada su cui si trova l'auto
    const hx=Math.cos(pl.h),hz=-Math.sin(pl.h);let best=null;for(const q of NW.near(pl.x,pl.z,25)){if(q.R.c>8)continue;if(!best||q.d<best.d)best=q;}
    const src=[];if(best){const R=best.R,ri=NW.roads.indexOf(R);E.forEach((e,k)=>{if(e.ri!==ri||e.i0>best.i||e.i1<=best.i)return;const sAt=R.cum[best.i]+(R.cum[best.i+1]-R.cum[best.i])*best.t,dx=R.X[best.i+1]-R.X[best.i],dz=R.Z[best.i+1]-R.Z[best.i],fwd=dx*hx+dz*hz>=0;
        src.push([e.b,R.cum[e.i1]-sAt+(fwd?0:180),k*2]);if(!e.o)src.push([e.a,sAt-R.cum[e.i0]+(fwd?180:0),k*2+1]);});}
    if(!src.length){const n=nearestNode(pl.x,pl.z);if(n<0)return null;src.push([n,Math.hypot(NX[n]-pl.x,NZ[n]-pl.z),-1]);}
    const res=dijkstra(src,dn);if(!res)return null;
    const pts=[[pl.x,pl.z]];if(res.first>=0){const fp=epts(res.first);// tratto residuo del segmento iniziale
      let bi=0,bd=1e18;fp.forEach((p,i)=>{const d=Math.hypot(p[0]-pl.x,p[1]-pl.z);if(d<bd){bd=d;bi=i;}});for(let i=bi+1;i<fp.length;i++)pts.push(fp[i]);}else pts.push([NX[res.start],NZ[res.start]]);
    const man=[];let prevK=res.first;
    res.ks.forEach((k,i)=>{const startIdx=pts.length-1,ep=epts(k);ep.forEach((p,j)=>{if(j>0)pts.push(p);});
      const e=E[k>>1],R=NW.roads[e.ri];if(prevK<0){prevK=k;return;}const pe=epts(prevK),R0=NW.roads[E[prevK>>1].ri];
      const a=pe[pe.length-2],b=pe[pe.length-1],c=ep[1],d1=[b[0]-a[0],b[1]-a[1]],d2=[c[0]-b[0],c[1]-b[1]],ang=Math.atan2(d1[0]*d2[1]-d1[1]*d2[0],d1[0]*d2[0]+d1[1]*d2[1]);
      const node=k&1?e.b:e.a,choices=OUT[node].length,named=(R.n||R.ref)!==(R0.n||R0.ref);
      let kind=null;if(R0.c===0&&R.c===1)kind='exit';else if(R0.c===1&&R.c===0)kind='enter';else if(R0.c===2&&R.c===3)kind='exit';
      if(kind||(choices>1&&(Math.abs(ang)>0.42||(named&&Math.abs(ang)>0.2)))){man.push({idx:startIdx,ang,nw:true,kind,name:R.n,ref:R.ref,c:R.c});}
      prevK=k;});
    const P=makePath(pts,false);man.forEach(m=>{m.s=P.cum[Math.min(m.idx,P.cum.length-1)];});
    // via le indicazioni inutili: proseguimenti dritti, inversioni dovute agli spartitraffico, svolte ravvicinate
    let M2=man.filter(m=>m.kind||(Math.abs(m.ang)>0.42&&Math.abs(m.ang)<2.6));const M3=[];M2.forEach(m=>{const l=M3[M3.length-1];if(l&&m.s-l.s<30){if(Math.abs(m.ang)>Math.abs(l.ang)||m.kind)M3[M3.length-1]=m;}else M3.push(m);});
    return {P,man:M3,dst,said:{},dest:{x:NX[dn],z:NZ[dn],id:dst}};}
  function manText(m){const a=m.ang*57.3,on=m.ref&&m.c<=3?' sulla '+m.ref:m.name?(' in '+m.name):'';
    if(m.kind==='exit')return "prendi l'uscita"+(m.name?' per '+m.name:'');if(m.kind==='enter')return 'immettiti'+(m.ref?' sulla '+m.ref:" in autostrada");
    if(Math.abs(a)<25)return 'prosegui'+on;if(Math.abs(a)>150)return 'fai inversione';return (Math.abs(a)<50?(a>0?'tieni la destra':'tieni la sinistra'):a>0?'svolta a destra':'svolta a sinistra')+on;}
  // strade nella minimappa e nello schermo del navigatore
  function drawRoads(g,tp,range,scale){

    if(HIDE&&!NW.cityAt(pl.x,pl.z))return;const ci=Math.floor(pl.x/TS),cj=Math.floor(pl.z/TS),r=Math.ceil(range/TS);const LW=[7,4,6,4,5,4.5,4,3,2.2,1.6];
    for(let pass=0;pass<2;pass++){g.strokeStyle=pass?'#8b9790':'#5d6b62';for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){const l=segT.get(tk(ci+a,cj+b));if(!l)continue;
      for(let q=0;q<l.length;q+=2){const R=NW.roads[l[q]],i=l[q+1];if(R.c>=9)continue;if((R.c<=3)!==(pass===1))continue;g.lineWidth=LW[R.c]*scale;g.beginPath();g.moveTo(...tp(R.X[i],R.Z[i]));g.lineTo(...tp(R.X[i+1],R.Z[i+1]));g.stroke();}}}}
  // vie percorribili di una città (per scegliere da dove partire)
  const cityR=c=>{const p=NW.places.find(p=>p.n===c.n&&p.t===0);return Math.max(c.r1,(p?p.R:0)+400);};
  function streets(name){const c=NW.cities.find(c=>c.n===name);if(!c)return[];const S=new Set(),RR=cityR(c);NW.roads.forEach(R=>{if(R.c>8||!R.n||R.t)return;const m=Math.floor(R.N/2);if(Math.hypot(R.X[m]-c.wx,R.Z[m]-c.wz)<RR)S.add(R.n);});return [...S].sort((a,b)=>a.localeCompare(b,'it'));}
  // nelle città 3D il mondo è in scala reale ovunque: un punto della mappa compressa va riportato alla distanza vera dal centro
  function toReal(x,z,c){const dx=x-c.wx,dz=z-c.wz,r=Math.hypot(dx,dz);if(r<=c.r1||r<1e-6)return[x,z];const T=NW.M.rho,st=NW.M.rstep;let d;
    if(r>=T[T.length-1])d=(T.length-1)*st+(r-T[T.length-1])*NW.M.S;else{let k=0;while(k<T.length-2&&T[k+1]<r)k++;d=(k+(r-T[k])/Math.max(1e-6,T[k+1]-T[k]))*st;}
    return[c.wx+dx/r*d,c.wz+dz/r*d];}
  function spawnVia(name,via){const c=NW.cities.find(c=>c.n===name);if(!c||!via)return false;const v=via.trim().toLowerCase();let best=null;

    const RR=cityR(c);NW.roads.forEach(R=>{if(R.c>8||R.t||!R.n||R.n.toLowerCase()!==v)return;for(let i=0;i<R.N-1;i++){const mx=(R.X[i]+R.X[i+1])/2,mz=(R.Z[i]+R.Z[i+1])/2,d=Math.hypot(mx-c.wx,mz-c.wz),L=R.cum[i+1]-R.cum[i];if(d>RR||L<8)continue;const sc=d-Math.min(L,40);if(!best||sc<best.sc)best={sc,R,i};}});
    if(!best)return false;const R=best.R,i=best.i;let a=[R.X[i],R.Z[i]],b=[R.X[i+1],R.Z[i+1]];if(HIDE){a=toReal(a[0],a[1],c);b=toReal(b[0],b[1],c);}
    const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,off=Math.max(1.6,R.w/2-1.25);pl.x=a[0]+dx*0.3-dz/l*off;pl.z=a[1]+dz*0.3+dx/l*off;pl.h=Math.atan2(-dz,dx);return true;}
  // punto di partenza controllato: se è in pendenza, dentro una galleria o sopra un'altra strada, si cerca il tratto piano più vicino
  function flatAt(x,z,h){const fx=Math.cos(h),fz=-Math.sin(h),rx=Math.sin(h),rz=Math.cos(h);NW.yh=NaN;const Hh=(a,b)=>NW.H(x+fx*a+rx*b,z+fz*a+rz*b),c=Hh(0,0);
    return Math.abs(Hh(0,0.9)-Hh(0,-0.9))<0.25&&Math.abs(Hh(1.6,0)-Hh(-1.6,0))<0.45&&NW.Hg(x,z)-c<1.5;}
  // (v212) senza parcheggio si parte accostati al bordo destro della strada, non in mezzo alla corsia
  function fixStart(){const L=[];for(const R of NW.roads){if(R.b||R.t||R.c<5)continue;for(let i=0;i<R.N-1;i++){const mx=(R.X[i]+R.X[i+1])/2,mz=(R.Z[i]+R.Z[i+1])/2,d=Math.hypot(mx-pl.x,mz-pl.z);if(d<600&&R.cum[i+1]-R.cum[i]>8)L.push([d,R,i]);}}
    L.sort((a,b)=>a[0]-b[0]);for(const[d,R,i] of L){const ex=R.X[i+1]-R.X[i],ez=R.Z[i+1]-R.Z[i],l=Math.hypot(ex,ez),h=Math.atan2(-ez,ex),off=Math.max(1.6,R.w/2-1.25),x=(R.X[i]+R.X[i+1])/2-ez/l*off,z=(R.Z[i]+R.Z[i+1])/2+ex/l*off;
      if(NW.near(x,z,14).some(o=>o.R!==R))continue;   /* lontano dagli incroci e dalle strisce */
      if(R.c<=7&&R.w>=9&&NW.cityAt(x,z)&&hsh(NW.roads.indexOf(R),i+501)<0.4)continue;   /* non sopra gli stalli blu delle auto in sosta */
      if(R.w<5.2||R.priv)continue;   /* strade troppo strette: l'auto ferma bloccherebbe il passaggio */
      if(flatAt(x,z,h)){pl.x=x;pl.z=z;pl.h=h;return;}}
    // nessun tratto ideale: comunque sul bordo della strada più vicina
    for(const[d,R,i] of L){if(R.w<5.2||R.priv)continue;const ex=R.X[i+1]-R.X[i],ez=R.Z[i+1]-R.Z[i],l=Math.hypot(ex,ez),off=Math.max(1.6,R.w/2-1.25);pl.x=(R.X[i]+R.X[i+1])/2-ez/l*off;pl.z=(R.Z[i]+R.Z[i+1])/2+ex/l*off;pl.h=Math.atan2(-ez,ex);return;}}
  // partenza da un parcheggio: se vicino al punto di partenza c'è un parcheggio a raso, l'auto è nello stallo lasciato libero, col muso verso la corsia
  function parkStart(){let best=null;NW.J.areas.forEach(([k,ring])=>{if(k!==3)return;if(Math.hypot(ring[0]-pl.x,ring[1]-pl.z)>90)return;lotStalls(ring).forEach(q=>{const d=Math.hypot(q.x-pl.x,q.z-pl.z);if(d<40&&(!best||d<best.d))best={d,q};});});
    if(!best)return false;const q=best.q;pl.x=q.x;pl.z=q.z;pl.h=Math.atan2(-q.fz,q.fx);return true;}
  function spawn(name,via){const s=NW.J.starts.find(t=>t[0]===name)||NW.J.starts[0];pl.x=s[1];pl.z=s[2];pl.h=s[3];if(via&&!spawnVia(name,via)){pl.navMsg='Via non trovata: parto dal centro';pl.navMsgT=4;}if(!via)fixStart();   /* (v229) si parte sempre dalla strada, accostati al marciapiede: niente più partenze dai parcheggi */NW.yh=NaN;pl.terrH=NW.H(pl.x,pl.z);NW.yh=pl.terrH;if(window.__syncLoad)update(0,true);else beginLoad();}
  function dests(){const L=[];const d=NW.places.map((p,i)=>[p,i]).filter(([p])=>p.t<=1).sort((a,b)=>a[0].n.localeCompare(b[0].n));d.forEach(([p,i])=>L.push(['nwp_'+i,p.n+(p.t===0?'':'')]));return L;}
  // ---------- traffico e pedoni di Valdovia: fitti in città, medi fuori, radi in montagna ----------
  const TRF=(()=>{const NE=E.length,ECELL=200,eh=new Map();
    E.forEach((e,k)=>{const R=NW.roads[e.ri];if(R.c>7&&R.c!==8)return;const im=(e.i0+e.i1)>>1,key=tk(Math.floor(R.X[im]/ECELL),Math.floor(R.Z[im]/ECELL));let l=eh.get(key);if(!l)eh.set(key,l=[]);l.push(k);});
    const onE=new Map(),list=[],pool=[],pedPool=[],pedPools={},peds2=[];let spT=0,pT=0,made=0;
    const lens=E.map(e=>e.len);
    function roadPos(e,dir,s,off){const R=NW.roads[e.ri],L=e.len,d=dir?L-s:s,cu=R.cum[e.i0]+Math.max(0,Math.min(L,d));let lo=e.i0,hi=e.i1;while(hi-lo>1){const m=(lo+hi)>>1;if(R.cum[m]<=cu)lo=m;else hi=m;}
      const sl=R.cum[lo+1]-R.cum[lo]||1,t=(cu-R.cum[lo])/sl;let dx=R.X[lo+1]-R.X[lo],dz=R.Z[lo+1]-R.Z[lo];const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;if(dir){dx=-dx;dz=-dz;}
      const x=R.X[lo]+(R.X[lo+1]-R.X[lo])*t,z=R.Z[lo]+(R.Z[lo+1]-R.Z[lo])*t,h=R.Hh[lo]+(R.Hh[lo+1]-R.Hh[lo])*t;return{x:x-dz*off,z:z+dx*off,h,dx,dz,g:(R.Hh[lo+1]-R.Hh[lo])/sl*(dir?-1:1)};}
    const zone=(x,z)=>{if(NW.cityAt(x,z))return 0;return NW.Hg(x,z)>600?2:1;};
    function v0of(R,x,z,urb){if(R.c===0)return 31;if(R.c===1)return 15;if(urb)return R.c<=5?13.5:11.5;if(R.c===8)return 8;return R.c<=5?23:NW.Hg(x,z)>600?14:18;}
    function key(k){return k;}
    // nelle zone industriali girano molti più camion e furgoni
    const INDK=()=>['zil','zil','daily','daily','shvan'];
    function makeOne(ind,force){let c=null;if(force){const i=pool.findIndex(o=>o.kt===force);if(i>=0)c=pool.splice(i,1)[0];}else{if(ind){const i=pool.findIndex(o=>INDK().includes(o.kt));if(i>=0)c=pool.splice(i,1)[0];}if(!c)c=ind?null:pool.findIndex(o=>!o.emk)>=0?pool.splice(pool.findIndex(o=>!o.emk),1)[0]:null;}if(!c){const k=force||(ind?INDK()[(Math.random()*INDK().length)|0]:randTrafType()),T=TYPES[k];c={T,m:(PHYS[k]&&PHYS0[k]?PHYS0[k].m:T.truck?3800:T.bus?11000:1250),kt:k,mesh:makeCar(k,randColor()),honkCd:0,flashT:0,hold:0,a:0,horn:{f:300+Math.random()*340,ratio:1.26,wave:'square',cut:1500+Math.random()*2000,single:Math.random()<0.25,det:0}};scene.add(c.mesh);made++;}c.mesh.visible=true;return c;}
    function place(c,k,s){c.k=k;c.s=s;let l=onE.get(k);if(!l)onE.set(k,l=[]);l.push(c);}
    function unplace(c){const l=onE.get(c.k);if(l){const i=l.indexOf(c);if(i>=0)l.splice(i,1);}}
    function despawn(c){if(c.lotMove&&c.lotMove.io==='in')LOTM.used.delete(c.lotMove.key);c.lotMove=null;unplace(c);c.yaw=null;c.kn=null;c.bs=null;c.bo=0;c.turnSide=null;c.turnT=0;c.lcT=0;c.distract=null;c.dbl=null;c.stuckT=0;c.rt=0;c.brk=0;if(c.mesh.userData.indL)hazards(c.mesh.userData,false);c.mesh.visible=false;const i=list.indexOf(c);if(i>=0)list.splice(i,1);const j=cars.indexOf(c);if(j>=0)cars.splice(j,1);pool.push(c);}
    function turnR(e,dir,en,ndir){const a=roadPos(e,dir,e.len,0),b=roadPos(en,ndir,0,0),cs=a.dx*b.dx+a.dz*b.dz;if(cs>0.985)return 0;const r=Math.min(cs<-0.5?5:9,e.len*0.42,en.len*0.42);return r<1.5?0:r;}
    function arcPos(A,B,u){u=u<0?0:u>1?1:u;const k=Math.hypot(B.x-A.x,B.z-A.z)*1.05,u2=u*u,u3=u2*u,h00=2*u3-3*u2+1,h10=u3-2*u2+u,h01=-2*u3+3*u2,h11=u3-u2,d00=6*u2-6*u,d10=3*u2-4*u+1,d01=-d00,d11=3*u2-2*u;
      const x=h00*A.x+h10*A.dx*k+h01*B.x+h11*B.dx*k,z=h00*A.z+h10*A.dz*k+h01*B.z+h11*B.dz*k;let dx=d00*A.x+d10*A.dx*k+d01*B.x+d11*B.dx*k,dz=d00*A.z+d10*A.dz*k+d01*B.z+d11*B.dz*k;const l=Math.hypot(dx,dz)||1;
      return{x,z,h:A.h+(B.h-A.h)*u,dx:dx/l,dz:dz/l};}
    function nextEdge(c){const e=E[c.k>>1],node=c.k&1?e.a:e.b,opts=OUT[node].filter(k=>(k>>1)!==(c.k>>1)&&NW.roads[E[k>>1].ri].c<=8&&!NW.roads[E[k>>1].ri].priv);if(!opts.length)return c.k^1;
      // si preferisce restare su strade dello stesso tipo
      const R0=NW.roads[e.ri],w=opts.map(k=>{const R=NW.roads[E[k>>1].ri];return (R.c===R0.c?3:1)*(R.c===0&&R0.c!==0&&R0.c!==1?0.2:1)*(R.c===1&&R0.c===0?0.25:1);});let t=Math.random()*w.reduce((a,b)=>a+b,0);for(let i=0;i<opts.length;i++){t-=w[i];if(t<=0)return opts[i];}return opts[0];}
    // corsie per senso di marcia: le autostrade ne hanno tre (0 = sorpasso a sinistra, l'ultima è quella di marcia normale a destra)
    function nLanes(R){if(!R.o||R.ref==='CV')return 1;if(R.c===0)return Math.max(2,Math.round((R.w-3)/3.6));return R.w>=9?2:1;}
    function laneOff(R,c){if(R.ref==='CV')return -(R.w/2-1.9);if(c.em&&c.emPass)return R.o?(R.w>=9?-(R.w/2-1.9):-0.6):-0.2;const nl=nLanes(R),lw=R.c===0?3.6:3.5,ln=Math.min(c.lane||0,nl-1),b=R.o?(nl>1?(ln-(nl-1)/2)*lw:0):Math.min(R.w*0.21,2.1);return c.yld>simT?Math.min(b+1.1,R.w/2-1.0):b;}
    function spawnNear(fill,force,dmin,dmax){if(ULTRA)return;const cx=pl.x,cz=pl.z,ci=Math.floor(cx/ECELL),cj=Math.floor(cz/ECELL),cand=[];
      for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){if(Math.abs(a)+Math.abs(b)<1)continue;const l=eh.get(tk(ci+a,cj+b));if(l)for(const k of l)cand.push(k);}
      if(!cand.length)return;for(let tries=0;tries<6;tries++){const ek=cand[(Math.random()*cand.length)|0],e=E[ek],R=NW.roads[e.ri],dir=R.o?0:(Math.random()<0.5?0:1),k=ek*2+dir,s=Math.random()*e.len;if(R.priv)continue;
        const p=roadPos(e,dir,s,0),d=Math.hypot(p.x-cx,p.z-cz);if(d<(dmin||(fill?60:170))||d>(dmax||520))continue;const z=zone(p.x,p.z),w=force?(z===0&&R.c>=2&&R.c<=7?1:0):[1,0.45,0.18][z]*(R.c===0?1.6:R.c===8?0.3:1);if(Math.random()>w)continue;
        const l=onE.get(k);if(l&&l.some(o=>Math.abs(o.s-s)<14))continue;const c=makeOne(!force&&(smogK(p.x,p.z)<0.97||(NW.cityAt(p.x,p.z)||{}).st==='industria')&&Math.random()<0.45,force);c.lane=(()=>{const nl=nLanes(R);return nl<2?0:Math.random()<0.6?nl-1:((Math.random()*(nl-1))|0);})();c.v=v0of(R,p.x,p.z,z===0)*0.8;c.wait=0;c.nk=null;c.pk=null;c.lofs=null;place(c,k,s);const q=roadPos(e,dir,s,laneOff(R,c));c.dx=q.dx;c.dz=q.dz;c.mesh.position.set(q.x,q.h+0.02,q.z);c.mesh.rotation.y=Math.atan2(-q.dz,q.dx);list.push(c);cars.push(c);return c;}}
    // un mezzo che esce da un cancello entra nel traffico vero, sul tratto di strada davanti
    let byRi=null;function spawnAt(ri,i,u,fx,fz,type){if(ULTRA)return null;if(!byRi){byRi=new Map();E.forEach((e,k)=>{if(!byRi.has(e.ri))byRi.set(e.ri,[]);byRi.get(e.ri).push(k);});}
      const R=NW.roads[ri],ek=(byRi.get(ri)||[]).find(k=>E[k].i0<=i&&i<E[k].i1);if(ek==null)return null;const e=E[ek];let s=R.cum[i]-R.cum[e.i0]+u,dir=0;const q0=roadPos(e,0,Math.max(0,Math.min(e.len,s)),0);if(q0.dx*fx+q0.dz*fz<0){dir=1;s=e.len-s;}
      s=Math.max(1,Math.min(e.len-1,s));const k=ek*2+dir,l=onE.get(k);if(l&&l.some(o=>Math.abs(o.s-s)<12))return null;const c=makeOne(false,type);c.lane=0;c.v=2;c.wait=0;c.nk=null;c.pk=null;c.lofs=null;place(c,k,s);
      const q=roadPos(e,dir,s,laneOff(R,c));c.dx=q.dx;c.dz=q.dz;c.mesh.position.set(q.x,q.h+0.02,q.z);c.mesh.rotation.y=Math.atan2(-q.dz,q.dx);list.push(c);cars.push(c);return c;}
    const EMN=[];let emT=40;
    function emKit(c,kind){c.em={kind,ph:Math.random()*6};c.emk=kind;c.vk=1;EMN.push(c);const ud=c.mesh.userData;if(window.SIREN)SIREN.add(c);}
    function emTick(dt){for(let i=EMN.length-1;i>=0;i--){const c=EMN[i];if(!list.includes(c)){EMN.splice(i,1);if(window.SIREN)SIREN.rem(c);c.em=null;continue;}c.em.ph+=dt*7.5;const on=Math.sin(c.em.ph)>0,ud=c.mesh.userData;if(ud.beacL){ud.beacL.emissiveIntensity=on?5:0.2;ud.beacR.emissiveIntensity=on?0.2:5;}}
      emT-=dt;if(emT>0)return;emT=25;const C=NW.cityAt(pl.x,pl.z);
      if(C&&C.r1>=400&&!EMN.some(c=>c.emk==='amb')&&Math.random()<0.55){const c=spawnNear(false,'amb',90,240);if(c)emKit(c,'amb');}
      else if(C&&!EMN.some(c=>c.emk==='cop')&&Math.random()<0.08){const c=spawnNear(false,'cop',140,380);if(c)emKit(c,'cop');}}
    function fireCall(x,z){if(EMN.some(c=>c.emk==='fire'))return;const c=spawnNear(false,'fire',150,420);if(c)emKit(c,'fire');}
    function target(){if(ULTRA)return 0;const k=(CFG.traf??1)*(LIGHT?0.6:1),z=zone(pl.x,pl.z);const q=NW.roadAt(pl.x,pl.z,4);if(q&&q.R.c<=1)return Math.round((MOBILE?16:26)*k);return Math.round([MOBILE?26:44,MOBILE?12:18,MOBILE?5:8][z]*k);}
    const lock=new Map();
    // ---- semafori: due fasi (assi della griglia), 37 s di ciclo ----
    const TLS=(NW.J.lms||[]).filter(e=>e[0]==='tl').map(e=>({x:e[1],z:e[2],ax:Math.cos(e[3]),az:Math.sin(e[3]),off:hsh(e[1]|0,e[2]|0)*37,heads:[[],[]],st:['',''],in:false}));
    // precedenze agli incroci senza semaforo: chi arriva dalla strada minore ha STOP o dare precedenza (chiave = arco orientato)
    const MINOR=new Map(),INCK=new Map();E.forEach((e,k)=>{const add=(nd,key)=>{let l=INCK.get(nd);if(!l)INCK.set(nd,l=[]);l.push(key);};add(e.b,k*2);if(!e.o)add(e.a,k*2+1);});
    const nodeTL=new Map();TLS.forEach(T=>{const n=nearestNode(T.x,T.z);if(n>=0&&Math.hypot(NX[n]-T.x,NZ[n]-T.z)<1.5)nodeTL.set(n,T);});
    function tlState(T,g){const t=(simT+T.off)%37;if(g===0)return t<14?'G':t<17?'Y':'R';return t<18.5?'R':t<32.5?'G':t<35.5?'Y':'R';}
    const tlGroup=(T,dx,dz)=>Math.abs(dx*T.ax+dz*T.az)>0.707?0:1;
    const LON={R:new THREE.MeshBasicMaterial({color:0xff2a1a}),Y:new THREE.MeshBasicMaterial({color:0xffb000}),G:new THREE.MeshBasicMaterial({color:0x22ff66})},LOFF=new THREE.MeshStandardMaterial({color:0x222222,roughness:0.5});
    const poleM=new THREE.MeshStandardMaterial({color:0x3a3d40,metalness:0.5,roughness:0.5}),boxG=new THREE.BoxGeometry(0.38,1.25,0.34),lampG=new THREE.CircleGeometry(0.15,16),poleG2=new THREE.CylinderGeometry(0.07,0.08,3.3,8).translate(0,1.65,0);
    // semafori: pali, scatole e lampade disegnati tutti insieme (tre chiamate grafiche in tutto); lo stato cambia il colore della singola lampada
    const TLsegT={segs:[]},TLn=TLS.length*8,TLpole=new THREE.InstancedMesh(poleG2,poleM,TLn),TLbox=new THREE.InstancedMesh(boxG,poleM,TLn),TLlampM=new THREE.MeshBasicMaterial({color:0xffffff,fog:false,toneMapped:false}),TLlamp=new THREE.InstancedMesh(lampG,TLlampM,TLn*3);
    // alone luminoso attorno alla luce accesa: si vede bene anche di giorno e da lontano
    const glowT=(()=>{const cv=document.createElement('canvas');cv.width=cv.height=64;const g=cv.getContext('2d'),gr=g.createRadialGradient(32,32,2,32,32,31);gr.addColorStop(0,'rgba(255,255,255,0.75)');gr.addColorStop(0.25,'rgba(255,255,255,0.35)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(cv);})();
    const TLglow=new THREE.InstancedMesh(new THREE.PlaneGeometry(2.6,2.6),new THREE.MeshBasicMaterial({map:glowT,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false}),TLn);   /* (v220) alone più grande e colori pieni: rosso e verde si distinguono anche da lontano */TLglow.count=TLn;TLglow.frustumCulled=false;TLglow.renderOrder=3;
    const GLM=[];
    // (v246) semafori veri dal modello: per le auto palo alto con sbraccio sopra la strada (lanterna sul palo e lanterna sullo sbraccio), per i pedoni palo basso con l'omino
    const HDTL=(()=>{try{const Mo=typeof MODELS!=='undefined'&&MODELS.hd_tl;if(!Mo)return null;const sc=Mo.scene;sc.updateMatrixWorld(true);const by=n=>{let r=null;sc.traverse(o=>{if(!r&&o.name&&o.name.replace(/[\s.]/g,'').indexOf(n.replace(/[\s.]/g,''))===0)r=o;});return r;};
      const sC=0.165,sP=0.19,mk=mat=>new THREE.MeshStandardMaterial({map:mat.map||null,color:0xffffff,roughness:0.55,metalness:0.35});
      // auto: le lanterne nel modello guardano +z e lo sbraccio va verso +x; nel semaforo del gioco la luce guarda +x e la strada sta a +z: basta scambiare x e z
      const MC=new THREE.Matrix4().set(0,0,sC,-0.03*sC, 0,sC,0,0.21*sC, sC,0,0,-0.02*sC, 0,0,0,1);
      const MP=new THREE.Matrix4().set(-sP,0,0,37.5*sP, 0,sP,0,0.21*sP, 0,0,-sP,0.03*sP, 0,0,0,1);
      // la lanterna sullo sbraccio è la stessa del palo, appesa all'estremità (quella a sei luci con le frecce non serve)
      const OV=[22.67,12.1],MO=MC.clone().multiply(new THREE.Matrix4().makeTranslation(OV[0],OV[1],0));
      // palo pedonale accorciato: finisce poco sopra la scatola con l'omino
      const MPp=MP.clone().multiply(new THREE.Matrix4().makeTranslation(0,-0.21,0)).multiply(new THREE.Matrix4().makeScale(1,0.655,1)).multiply(new THREE.Matrix4().makeTranslation(0,0.21,0));
      const car=hdBake([[by('pole_suspended'),MC],[by('traffic_light_head_3A_0'),MC],[by('traffic_light_head_3A_0'),MO]],mk),ped=hdBake([[by('pole_small'),MPp],[by('metal_6'),MP]],mk);
      if(!car.length||!ped.length)return null;
      const pC=(x,y,z)=>new THREE.Vector3(z,y,x).multiplyScalar(sC).add(new THREE.Vector3(-0.03*sC,0.21*sC,-0.02*sC)),pP=(x,y,z)=>new THREE.Vector3(-(x-37.5),y,-z).multiplyScalar(sP).add(new THREE.Vector3(0,0.21*sP,0.03*sP));
      const h3=[18.0,16.5,15.0].map(y=>pC(0.0,y,2.55)),h6=[18.0,16.5,15.0].map(y=>pC(OV[0],y+OV[1],2.55)),pd=[pP(37.05,12.6,-1.3),pP(37.05,10.95,-1.3)];
      return{car,ped,h3,h6,pd,lr:0.72*sC/0.15};}catch(e){console.warn('semafori',e);return null;}})();
    window.__HDTL=HDTL;
    // (v246) i corpi dei semafori veri si disegnano solo vicino alla camera (entro 320 m: lì contano); più lontano restano le luci e gli aloni
    const HDTN=96,HDTc=HDTL?HDTL.car.map(({G,m})=>new THREE.InstancedMesh(G,m,HDTN)):[],HDTp=HDTL?HDTL.ped.map(({G,m})=>new THREE.InstancedMesh(G,m,HDTN)):[],HDTcL=[],HDTpL=[],TLped=new THREE.InstancedMesh(lampG,TLlampM,Math.max(1,TLS.length*8));
    {let hi=0,ci=0,pi=0;const G=new THREE.Object3D(),C=new THREE.Object3D();G.add(C);const OFFc=new THREE.Color(0x1a1a1a);
      TLS.forEach(T=>{let wmax=7;for(const q of NW.near(T.x,T.z,4))if(q.R.c<10)wmax=Math.max(wmax,q.R.w);
        // per ogni arrivo: il semaforo sull'angolo a destra prima dell'incrocio e il ripetitore oltre l'incrocio, a destra (come in Italia)
        [[T.ax,T.az,0],[-T.ax,-T.az,0],[-T.az,T.ax,1],[T.az,-T.ax,1]].flatMap(a=>[[...a,1],[...a,-1]]).forEach(([dx,dz,g,far])=>{const al=Math.max(9.5,wmax/2+4.5);let wa=7;for(const q of NW.near(T.x-dx*(al+8),T.z-dz*(al+8),8))if(q.R.c<10)wa=Math.max(wa,q.R.w);const lat=Math.max(6.8,wa/2+1.4);
          let x=T.x-dx*al*far-dz*lat,z=T.z-dz*al*far+dx*lat;
          // (v239) gli incroci non sono sempre ad angolo retto: se il palo cade in una carreggiata lo si sposta verso l'esterno finché esce, altrimenti niente palo
          {const onR=(x,z)=>!NW.free(x,z,0.6,{sw:true,bld:false,rail:false});let k=0;while(onR(x,z)&&k<14){x-=dz*0.6;z+=dx*0.6;k++;}if(onR(x,z)){x=1e6;z=1e6;}}
          const h=x>1e5?-999:gH(x,z);G.position.set(x,h,z);G.rotation.y=Math.atan2(dz,-dx);
        if(HDTL){C.position.set(0,0,0);C.rotation.set(0,0,0);C.scale.set(1,1,1);G.updateMatrixWorld(true);
          const sE=x<1e5?{x,y:h,z,r:0.22,v0:22,v1:22,heavy:true,parts:[],heads:[]}:null;
          if(far===1){const rec=[x,z,C.matrixWorld.clone()];HDTcL.push(rec);ci++;if(sE){sE.rec=rec;sE.body=HDTL.car;}
            for(const H of[HDTL.h3,HDTL.h6]){const L=[0,1,2].map(i=>{C.position.copy(H[i]);C.rotation.set(0,Math.PI/2,0);C.scale.setScalar(HDTL.lr);C.updateMatrixWorld(true);const li=hi*3+i;TLlamp.setMatrixAt(li,C.matrixWorld);TLlamp.setColorAt(li,OFFc);
                C.position.x+=0.06;C.scale.setScalar(0.55);C.updateMatrixWorld(true);GLM[li]=C.matrixWorld.clone();return li;});L.gi=hi;TLglow.setMatrixAt(hi,GLM[L[0]]);TLglow.setColorAt(hi,OFFc);if(sE){sE.heads.push(L);L.forEach(li=>sE.parts.push([TLlamp,li,false]));sE.parts.push([TLglow,hi,false]);}hi++;T.heads[g].push(L);}}
          else{const rec=[x,z,C.matrixWorld.clone()];HDTpL.push(rec);if(sE){sE.rec=rec;sE.body=HDTL.ped;}const L=[0,1].map(i=>{C.position.copy(HDTL.pd[i]);C.rotation.set(0,0,0);C.scale.setScalar(HDTL.lr*1.15);C.updateMatrixWorld(true);const li=pi*2+i;TLped.setMatrixAt(li,C.matrixWorld);TLped.setColorAt(li,OFFc);if(sE)sE.parts.push([TLped,li,false]);return li;});pi++;(T.peds||(T.peds=[[],[]]))[g].push(L);}
          C.scale.set(1,1,1);addSeg(TLsegT,x-0.12,z,x+0.12,z);
          // (v255) semaforo che si spezza a velocità molto alta: via il palo vero dalle copie vicine, lanterne e aloni spenti, segmento d'urto tolto
          if(sE){sE.seg=TLsegT.segs[TLsegT.segs.length-1];sE.onBreak=()=>{sE.rec[3]=1;sE.heads.forEach(L=>L.broken=1);if(window.__tlNear)window.__tlNear();};
            sE.mk=(Gp,inv)=>{for(const{G,m}of sE.body){const me=new THREE.Mesh(G,m);me.matrixAutoUpdate=false;me.matrix.multiplyMatrices(inv,sE.rec[2]);me.castShadow=true;Gp.add(me);}};(TLSNAP||(TLSNAP=[])).push(sE);{const D=DMG.get('s'+SNAP.key(sE));if(D)SNAP.brk(null,sE,D);}}
          return;}
        C.position.set(0,0,0);C.rotation.set(0,0,0);G.updateMatrixWorld(true);TLpole.setMatrixAt(hi,C.matrixWorld);C.position.set(0,3.1,0);C.updateMatrixWorld(true);TLbox.setMatrixAt(hi,C.matrixWorld);
        const L=[0,1,2].map(i=>{C.position.set(0.2,3.52-i*0.38,0);C.rotation.y=Math.PI/2;C.updateMatrixWorld(true);const li=hi*3+i;TLlamp.setMatrixAt(li,C.matrixWorld);TLlamp.setColorAt(li,OFFc);
          C.position.set(0.24,3.52-i*0.38,0);C.updateMatrixWorld(true);GLM[li]=C.matrixWorld.clone();return li;});L.gi=hi;TLglow.setMatrixAt(hi,GLM[L[0]]);TLglow.setColorAt(hi,OFFc);
        hi++;T.heads[g].push(L);addSeg(TLsegT,x-0.12,z,x+0.12,z);});});
      if(HDTL){TLpole.count=0;TLbox.count=0;[...HDTc,...HDTp].forEach(im=>{im.count=0;im.castShadow=true;im.receiveShadow=true;im.frustumCulled=false;im.matrixAutoUpdate=false;scene.add(im);});TLped.count=pi*2;TLped.frustumCulled=false;scene.add(TLped);
        let lx=1e9,lz=1e9;const near=(L,ims)=>{const cx=camera.position.x,cz=camera.position.z;const sel=L.filter(e=>!e[3]&&Math.abs(e[0]-cx)+Math.abs(e[1]-cz)<420).sort((a,b)=>Math.hypot(a[0]-cx,a[1]-cz)-Math.hypot(b[0]-cx,b[1]-cz)).slice(0,HDTN);
            ims.forEach(im=>{sel.forEach((e,k)=>im.setMatrixAt(k,e[2]));im.count=sel.length;im.instanceMatrix.needsUpdate=true;});};
        window.__tlNear=()=>{lx=1e9;};window.__tlDbg=()=>({c:HDTc.map(m=>m.count),car:HDTcL.filter(e=>e[0]<1e5).map(e=>[e[0],e[1],e[2].elements[0],e[2].elements[2],e[2].elements[13],e[2].elements[8],e[2].elements[10]]),ped:HDTpL.filter(e=>e[0]<1e5).map(e=>[e[0],e[1],e[2].elements[8],e[2].elements[10],e[2].elements[13]])});setInterval(()=>{const cx=camera.position.x,cz=camera.position.z;if(Math.abs(cx-lx)+Math.abs(cz-lz)<25)return;lx=cx;lz=cz;near(HDTcL,HDTc);near(HDTpL,HDTp);},300);}
      [TLpole,TLbox].forEach(im=>{im.castShadow=true;im.receiveShadow=true;});[TLpole,TLbox,TLlamp,TLglow].forEach(im=>{im.matrixAutoUpdate=false;scene.add(im);});}
    const TLC={R:new THREE.Color(0xff1505).multiplyScalar(2.2),Y:new THREE.Color(0xffa000).multiplyScalar(2.0),G:new THREE.Color(0x00ff60).multiplyScalar(2.0),PG:new THREE.Color(0x40ffc0).multiplyScalar(1.8),off:new THREE.Color(0x141414)};
    window.__tlu=()=>tlUpdate();
    function tlUpdate(){const cx=camera.position.x,cz=camera.position.z;TLS.forEach(T=>{if(Math.abs(T.x-cx)+Math.abs(T.z-cz)>700)return;[0,1].forEach(g=>{const s=tlState(T,g);if(s===T.st[g])return;T.st[g]=s;T.heads[g].forEach(L=>{if(L.broken)return;TLlamp.setColorAt(L[0],s==='R'?TLC.R:TLC.off);TLlamp.setColorAt(L[1],s==='Y'?TLC.Y:TLC.off);TLlamp.setColorAt(L[2],s==='G'?TLC.G:TLC.off);
        const li=L[s==='R'?0:s==='Y'?1:2];TLglow.setMatrixAt(L.gi,GLM[li]);TLglow.setColorAt(L.gi,TLC[s]);});
        // (v246) pedoni: verde quando le auto di quel gruppo hanno il rosso
        if(T.peds){T.peds[g].forEach(P=>{TLped.setColorAt(P[0],s!=='R'?TLC.R:TLC.off);TLped.setColorAt(P[1],s==='R'?TLC.PG:TLC.off);});TLped.instanceColor&&(TLped.instanceColor.needsUpdate=true);}TLlamp.instanceColor.needsUpdate=true;TLglow.instanceMatrix.needsUpdate=true;TLglow.instanceColor.needsUpdate=true;});});
      // passaggio col rosso del giocatore
      TLS.forEach(T=>{if(Math.abs(T.x-pl.x)+Math.abs(T.z-pl.z)>40)return;const d=Math.hypot(T.x-pl.x,T.z-pl.z),inside=d<7;if(inside&&!T.in&&Math.abs(pl.vx)>2){const fx=Math.cos(pl.h),fz=-Math.sin(pl.h),s=tlState(T,tlGroup(T,fx,fz));if(s==='R'){pl.infr.rosso++;pl.infrMsg='Passato col rosso!';pl.infrT=3;ding(2);penalty('rosso');}}T.in=inside;});}
    // ---- strisce pedonali: agli incroci delle vie di città, qualche metro prima del centro dell'incrocio ----
    const DEG=new Uint8Array(NN);E.forEach(e=>{DEG[e.a]++;DEG[e.b]++;});
    // un segno dipinto o un cartello appartiene alla sua strada: se cade dentro la carreggiata di un'altra (innesti ad angolo stretto, strade affiancate) si toglie (v181)
    const inOther=(x,z,R,m=0.1)=>{for(const q of NW.near(x,z,0))if(q.R!==R&&!q.R.t&&q.d<q.R.w/2-m)return true;return false;};
    const inAny=(x,z,m=0.1)=>{for(const q of NW.near(x,z,0))if(!q.R.t&&q.d<q.R.w/2-m)return true;return false;};
    const CWE=new Map(),CWR=new Map(),CWL=[];
    E.forEach((e,ek)=>{const R=NW.roads[e.ri];if(R.c<2||R.c>7||R.b||R.t||R.priv||e.len<24)return;
      for(const end of [0,1]){const node=end?e.b:e.a;if(DEG[node]<3)continue;
        // (v247) le strisce stanno tutte sulla propria strada: se un capo o una striscia cade nella carreggiata di un'altra (incroci obliqui) si arretrano di metro in metro, altrimenti niente strisce
        const sl=R.c<=4?4:2.5,kk=Math.max(1,Math.floor((R.w-0.4)/1.0));let d=Math.min(e.len*0.3,5.4+R.w*0.12),s=0,q=null;const dM=Math.min(e.len*0.42,d+14);
        for(;d<=dM;d+=1){s=end?e.len-d:d;const p=roadPos(e,0,s,0),nx=-p.dz,nz=p.dx;let ok=true;
          for(let j=0;j<kk&&ok;j++){const l=j-(kk-1)/2;for(const t of[-0.5,0,0.5]){const x=p.x+nx*l+p.dx*sl*t,z=p.z+nz*l+p.dz*sl*t;if(inOther(x,z,R,-0.3)){ok=false;break;}}}
          if(ok){q=p;break;}}
        if(!q)continue;if(!NW.cityAt(q.x,q.z))continue;if(NW.J.lms.some(l=>l[0]==='island'&&Math.hypot(q.x-l[1],q.z-l[2])<l[3]+11))continue;
        const w={ek,s,end,R,cum:R.cum[e.i0]+s,x:q.x,z:q.z,h:q.h,dx:q.dx,dz:q.dz,w:R.w,occT:-9,waitT:-9};CWL.push(w);
        if(!CWE.has(ek))CWE.set(ek,[]);CWE.get(ek).push(w);if(!CWR.has(R))CWR.set(R,[]);CWR.get(R).push(w);}});
    {const keep=[];for(const w of CWL){const nx=-w.dz,nz=w.dx,k=Math.max(1,Math.floor((w.w-0.4)/1.0));let bad=0;
        for(let j=0;j<k;j++){const l=j-(k-1)/2;if(inOther(w.x+nx*l,w.z+nz*l,w.R,0.4))bad++;}
        if(bad>Math.max(1,k*0.25))continue;if(keep.some(o=>Math.hypot(o.x-w.x,o.z-w.z)<Math.max(o.w,w.w)/2+3))continue;keep.push(w);}
      const drop=new Set(CWL.filter(w=>!keep.includes(w)));(window.__mkA||(window.__mkA={}))['strisce tolte']=drop.size;window.__mkA['strisce']=keep.length;CWL.length=0;CWL.push(...keep);
      CWE.forEach((L,k)=>{const L2=L.filter(w=>!drop.has(w));if(L2.length)CWE.set(k,L2);else CWE.delete(k);});CWR.forEach((L,k)=>{const L2=L.filter(w=>!drop.has(w));if(L2.length)CWR.set(k,L2);else CWR.delete(k);});}
    const ZB=(()=>{const MAXI=MOBILE?2400:4800,g=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),m=new THREE.MeshStandardMaterial({color:0xe6e6e0,roughness:0.85,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
      const im=new THREE.InstancedMesh(g,m,MAXI);im.count=0;im.receiveShadow=true;im.frustumCulled=false;scene.add(im);const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),S=new THREE.Vector3(2.6,1,0.5),Y=new THREE.Vector3(0,1,0);let bx=1e9,bz=1e9;
      function upd(){if(Math.abs(pl.x-bx)+Math.abs(pl.z-bz)<150)return;bx=pl.x;bz=pl.z;let n=0;
        // dalle più vicine, e sempre intere (prima, finito il posto, una striscia pedonale poteva restare a metà); art. 145 del Regolamento:
        // strisce di 50 cm con intervalli di 50 cm, lunghe 2,5 m sulle strade locali e di quartiere, 4 m sulle altre; coprono tutta la carreggiata
        const near=CWL.filter(w=>Math.abs(w.x-bx)+Math.abs(w.z-bz)<=520).sort((p,q)=>(Math.abs(p.x-bx)+Math.abs(p.z-bz))-(Math.abs(q.x-bx)+Math.abs(q.z-bz)));
        for(const w of near){const nx=-w.dz,nz=w.dx;Q.setFromAxisAngle(Y,Math.atan2(-w.dz,w.dx));const k=Math.max(1,Math.floor((w.w-0.4)/1.0)),half=(k-1)/2;if(n+k>MAXI)break;S.x=w.R.c<=4?4:2.5;
          for(let j=0;j<k;j++){const l=j-half,sx=w.x+nx*l,sz=w.z+nz*l;V.set(sx,Math.max(w.h,NW.H(sx,sz))+0.025,sz);M.compose(V,Q,S);im.setMatrixAt(n++,M);}}
        im.count=n;im.instanceMatrix.needsUpdate=true;}
      return{upd,im};})();
    // ---- incroci leggibili da lontano: frecce di direzione sulla corsia, linea d'arresto con STOP o triangoli del "dare precedenza",
    //      mezzeria continua prima dell'incrocio; in città lampione e paletti sugli angoli (aggiornati attorno al giocatore come le strisce) ----
    const SG=[];
    const JM=(()=>{const mk=(w,h,draw)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');g.fillStyle='#fff';g.strokeStyle='#fff';g.lineCap='butt';draw(g,w,h);const t=new THREE.CanvasTexture(cv);t.anisotropy=8;return t;};
      // frecce come quelle vere: lunghe (si leggono di scorcio da chi guida), asta larga, punta piena; la punta è in alto (verso l'incrocio)
      const head=(g,x,y,a)=>{g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.moveTo(0,0);g.lineTo(-44,96);g.lineTo(44,96);g.closePath();g.fill();g.restore();};
      const curve=(g,sd,y0)=>{g.lineWidth=30;g.beginPath();g.moveTo(128,y0);g.quadraticCurveTo(128,y0-120,128+sd*70,y0-150);g.stroke();head(g,128+sd*150,y0-150,sd*Math.PI/2);};
      const T={aS:mk(256,1024,g=>{g.fillRect(113,90,30,930);head(g,128,0,0);}),aR:mk(256,1024,g=>{g.fillRect(113,420,30,600);curve(g,1,430);}),aL:mk(256,1024,g=>{g.fillRect(113,420,30,600);curve(g,-1,430);}),
        aSR:mk(256,1024,g=>{g.fillRect(113,90,30,930);head(g,128,0,0);curve(g,1,640);}),aSL:mk(256,1024,g=>{g.fillRect(113,90,30,930);head(g,128,0,0);curve(g,-1,640);}),
        aLR:mk(256,1024,g=>{g.fillRect(113,420,30,600);curve(g,1,430);curve(g,-1,430);}),
        stopT:mk(256,512,g=>{g.save();g.translate(128,256);g.scale(1,3.2);g.font='bold 74px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('STOP',0,0);g.restore();}),
        teeth:mk(256,64,g=>{for(let k=0;k<4;k++){g.beginPath();g.moveTo(k*64+6,4);g.lineTo(k*64+58,4);g.lineTo(k*64+32,60);g.closePath();g.fill();}}),
        line:mk(8,8,g=>g.fillRect(0,0,8,8)),asph:mk(8,8,g=>g.fillRect(0,0,8,8))};
      const IM={},MAX={aS:1600,aR:600,aL:600,aSR:600,aSL:600,aLR:600,stopT:400,teeth:900,line:9000,asph:3000};const plane=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
      for(const k in T){const m=new THREE.MeshStandardMaterial({map:T[k],color:0xe8e8e2,roughness:0.85,transparent:true,alphaTest:0.35,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
        if(k==='asph'){m.color.setHex(0x46484c);m.roughness=0.92;}const im=new THREE.InstancedMesh(plane,m,MAX[k]);im.count=0;im.frustumCulled=false;im.receiveShadow=true;im.renderOrder=k==='asph'?1.9:2;scene.add(im);IM[k]=im;}
      // angoli in città: lampione e paletti
      const poleG=new THREE.CylinderGeometry(0.07,0.1,5.2,6).translate(0,2.6,0),armG=new THREE.BoxGeometry(1.1,0.08,0.08).translate(0.5,5.1,0),headG=new THREE.BoxGeometry(0.55,0.14,0.28).translate(1.0,5.02,0),bolG=new THREE.CylinderGeometry(0.06,0.07,0.9,6).translate(0,0.45,0);
      const pm=new THREE.MeshStandardMaterial({color:0x3b3f44,metalness:0.5,roughness:0.5}),hm=new THREE.MeshStandardMaterial({color:0xfff3d6,emissive:0xffd9a0,emissiveIntensity:0.6});
      const PO={pole:new THREE.InstancedMesh(poleG,pm,300),arm:new THREE.InstancedMesh(armG,pm,300),head:new THREE.InstancedMesh(headG,hm,300),bol:new THREE.InstancedMesh(bolG,pm,900)};for(const k in PO){PO[k].count=0;PO[k].frustumCulled=false;PO[k].castShadow=k!=='bol';scene.add(PO[k]);}
      // ---- calcolo (una volta): per ogni arrivo a un incrocio, cosa disegnare ----
      const D=[],C=[];
      // cartello verticale: a 'dist' metri dalla fine dell'arco nel verso 'dir', 'off' a destra di chi viaggia, rivolto verso chi arriva (side: piastra parallela alla strada)
      function sign(kind,e,dir,dist,off,side){if(dist<1||dist>e.len-1)return;let p=roadPos(e,dir,e.len-dist,off);if(inAny(p.x,p.z,-0.3)){const A=window.__mkA||(window.__mkA={});p=roadPos(e,dir,e.len-dist,off+1.6);if(inAny(p.x,p.z,-0.3)){A['cartelli tolti']=(A['cartelli tolti']||0)+1;return;}A['cartelli spostati']=(A['cartelli spostati']||0)+1;}const ry=side?Math.atan2(-p.dz,p.dx):Math.atan2(-p.dx,-p.dz);SG.push({kind,x:p.x,z:p.z,h:p.h,ry,dx:p.dx,dz:p.dz});}
      const vdir=(e,fromNode)=>{const p=roadPos(e,fromNode===e.a?0:1,Math.min(6,e.len*0.4),0);return[p.dx,p.dz];};
      const ATN=new Map();E.forEach((e,k)=>{for(const nd of [e.a,e.b]){let l=ATN.get(nd);if(!l)ATN.set(nd,l=[]);l.push(k);}});
      const onRoad=(x,z,R)=>{for(const q of NW.near(x,z,0.4))if(q.d<q.R.w/2+0.3)return true;return false;};
      ATN.forEach((ks,nd)=>{if(ks.length<3)return;const nx=NX[nd],nz=NZ[nd],cls=ks.map(k=>NW.roads[E[k].ri].c),cmin=Math.min(...cls),city=!!NW.cityAt(nx,nz);
        ks.forEach(k=>{const e=E[k],R=NW.roads[e.ri];if(R.c<2||R.c>7||R.b||R.t||R.priv||e.len<30)return;const end=nd===e.b?1:0;if(e.o&&end===0)return;   // sui sensi unici solo chi entra nell'incrocio
          const dir=end?0:1,ti=vdir(e,nd),tx=-ti[0],tz=-ti[1];   // direzione di marcia verso l'incrocio
          let wmax=0;const outs=[];ks.forEach(k2=>{if(k2===k)return;const e2=E[k2],R2=NW.roads[e2.ri];wmax=Math.max(wmax,R2.w);if(e2.o&&nd!==e2.a)return;const o=vdir(e2,nd),a=Math.atan2(o[0]*(-tz)+o[1]*tx,o[0]*tx+o[1]*tz);outs.push(a);});
          const two=!e.o,lane=two?Math.min(R.w*0.21,2.1):0,lw=two?Math.min(R.w/2-0.4,3.3):Math.min(R.w-0.8,3.4),d0=wmax/2+(city?7.2:1.6),L=e.len;
          const put=(kind,dist,off,len,wid,yaw=0)=>{if(dist>L-4)return;const p=roadPos(e,dir,L-dist,off);if(inOther(p.x,p.z,R,0.2)||inOther(p.x+p.dx*len/2,p.z+p.dz*len/2,R,0.2)||inOther(p.x-p.dx*len/2,p.z-p.dz*len/2,R,0.2)){(window.__mkA||(window.__mkA={}))['segni tolti']=(window.__mkA['segni tolti']||0)+1;return;}D.push({kind,x:p.x,z:p.z,h:p.h,a:Math.atan2(-p.dz,p.dx),len,wid});};
          // frecce: solo se c'è una scelta
          const S=outs.some(a=>Math.abs(a)<0.6),Rt=outs.some(a=>a>=0.6&&a<2.5),Lt=outs.some(a=>a<=-0.6&&a>-2.5);const kind=S&&Rt&&!Lt?'aSR':S&&Lt&&!Rt?'aSL':!S&&Lt&&Rt?'aLR':!S&&Rt&&!Lt?'aR':!S&&Lt&&!Rt?'aL':null;
          if(kind&&L>45){put(kind,d0+17,lane,7.5,2.1);if(L>90&&!city)put(kind,d0+50,lane,7.5,2.1);}
          // chi arriva dalla strada minore: STOP sulle statali e fuori città, triangoli in città
          if(R.c>cmin){const stop=!city&&cmin<=5;put('line',d0,two?lane:0,0.5,lw);if(stop)put('stopT',d0+3.2,lane,3.6,1.6);else put('teeth',d0+1.1,two?lane:0,0.55,lw);
            if(!nodeTL.has(nd)){MINOR.set(k*2+dir,stop?'stop':'yield');sign(stop?'stop':'yield',e,dir,d0-0.6,R.w/2+1.0);}}
          else if(cls.some(c=>c>R.c)&&!nodeTL.has(nd)&&L>70)sign('prio',e,dir,d0+26,R.w/2+1.0);
          // mezzeria continua negli ultimi 30 m (strade a doppio senso con la riga centrale)
          if(two&&R.w>=6.5)for(let s=d0;s<d0+30&&s<L-6;s+=5)put('line',s+2.5,0,5,0.12);});
        // angoli in città: fra due strade vicine, sul marciapiede d'angolo
        if(city){const dirs=ks.map(k=>{const e=E[k],o=vdir(e,nd);return{a:Math.atan2(o[1],o[0]),w:NW.roads[e.ri].w};}).sort((p,q)=>p.a-q.a);
          dirs.forEach((p,i)=>{const q=dirs[(i+1)%dirs.length];let da=q.a-p.a;if(da<=0)da+=Math.PI*2;if(da>Math.PI*0.9)return;const bis=p.a+da/2,r=(Math.max(p.w,q.w)/2+2.6)/Math.sin(Math.max(0.5,da/2));
            const cx=nx+Math.cos(bis)*r,cz=nz+Math.sin(bis)*r;if(onRoad(cx,cz))return;C.push({x:cx,z:cz,a:bis,lamp:hsh(nd,i)<0.6});});}});
      // sensi unici: freccia dipinta ogni 45 m, cartello blu di senso unico all'imbocco, divieto d'accesso all'uscita; divieti di sosta sulle vie strette
      const DEGJ=new Uint8Array(NN);E.forEach(e=>{DEGJ[e.a]++;DEGJ[e.b]++;});
      E.forEach((e,k)=>{const R=NW.roads[e.ri],L=e.len;if(R.c<2||R.c>8||R.b||R.t||R.priv||L<16)return;const rb=/^(Rotatoria|Largo)/.test(R.n||'');
        if(e.o&&!rb){for(let s2=14;s2<L-14;s2+=45){const p=roadPos(e,0,s2,0);if(inOther(p.x,p.z,R,0.2))continue;D.push({kind:'aS',x:p.x,z:p.z,h:p.h,a:Math.atan2(-p.dz,p.dx),len:6.5,wid:1.8});}
          if(DEGJ[e.a]>=3){sign('one',e,0,L-5,R.w/2+1.0,true);}
          if(DEGJ[e.b]>=3){sign('noentry',e,1,L-3.5,R.w/2+1.0);}}
        else if(!e.o&&R.c>=5&&R.c<=7&&R.w<9&&L>60&&NW.cityAt(e.ax||NX[e.a],NZ[e.a])&&hsh(k,77)<0.35)sign('nopark',e,0,L/2,R.w/2+1.0);});
      // ---- svincoli (v186), come nella segnaletica vera (Regolamento CdS, art. 138 tipo e e zebrature): dove la rampa corre accanto alla carreggiata
      //      (corsia di accelerazione o di decelerazione) la linea di margine dell'autostrada diventa tratteggiata 3 m + 3 m e la rampa tiene solo
      //      la sua linea esterna continua; nella cuspide fra le due strade, prima che si separino, strisce bianche oblique (zebratura) ----
      {const dl=(x,z,h,dx,dz,len,wid,kind='line')=>D.push({kind,x,z,h,a:Math.atan2(-dz,dx),len,wid});let nm=0;
        for(const R of NW.roads){if(R.c!==1||R.t||R.b)continue;const L=R.cum[R.N-1];
          for(let s=0;s<L;s+=1.5){let i=0;while(i<R.N-2&&R.cum[i+1]<s)i++;const sl=R.cum[i+1]-R.cum[i]||1,t=(s-R.cum[i])/sl,x=R.X[i]+(R.X[i+1]-R.X[i])*t,z=R.Z[i]+(R.Z[i+1]-R.Z[i])*t,h=R.Hh[i]+(R.Hh[i+1]-R.Hh[i])*t,tx=(R.X[i+1]-R.X[i])/sl,tz=(R.Z[i+1]-R.Z[i])/sl;
            let best=null;for(const q of NW.near(x,z,R.w+7))if(q.R.c===0&&!q.R.t&&Math.abs(q.h-h)<1.5&&(!best||q.d<best.d))best=q;if(!best)continue;
            const H=best.R,ax=H.X[best.i],az=H.Z[best.i],ex=H.X[best.i+1]-ax,ez=H.Z[best.i+1]-az,el=Math.hypot(ex,ez)||1,px=ax+ex*best.t,pz=az+ez*best.t,nx=-ez/el,nz=ex/el,sd=Math.sign((x-px)*nx+(z-pz)*nz)||1;
            const gap=best.d-H.w/2-R.w/2,hx=px+nx*sd*(H.w/2-0.25),hz=pz+nz*sd*(H.w/2-0.25),hc=H.cum[best.i]+el*best.t,ux=ex/el,uz=ez/el;
            if(gap<0.6){// corsia affiancata: il margine continuo dell'autostrada si copre e si ridisegna tratteggiato; la rampa ha la sua linea esterna
              dl(hx,hz,best.h,ux,uz,1.6,0.42,'asph');if((hc%6)<3)dl(hx,hz,best.h,ux,uz,1.55,0.25);
              const rx=x+(x-px)/(best.d||1)*(R.w/2-0.3),rz=z+(z-pz)/(best.d||1)*(R.w/2-0.3);dl(rx,rz,h,tx,tz,1.6,0.15);nm++;}
            else if(gap<6){// cuspide: strisce a 45° fra il bordo della rampa e quello dell'autostrada, ogni 3 m
              if((s%3)<1.5){const ix=x-nx*sd*(R.w/2-0.3),iz=z-nz*sd*(R.w/2-0.3),w=Math.max(0.3,gap+0.5),bx=hx+ux*w*Math.sign(tx*ux+tz*uz),bz=hz+uz*w*Math.sign(tx*ux+tz*uz),mx=(ix+bx)/2,mz=(iz+bz)/2,ll=Math.hypot(bx-ix,bz-iz);
                if(ll>0.4)dl(mx,mz,(h+best.h)/2,(bx-ix)/ll,(bz-iz)/ll,ll,0.3);nm++;}}}}
        (window.__mkA||(window.__mkA={}))['segni svincoli']=nm;}
      let bx=1e9,bz=1e9;const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),S3=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0);
      function upd(){if(Math.abs(pl.x-bx)+Math.abs(pl.z-bz)<150)return;bx=pl.x;bz=pl.z;const n={};for(const k in IM)n[k]=0;
        const DN=D.filter(d=>Math.abs(d.x-bx)+Math.abs(d.z-bz)<=620).sort((p,q)=>(Math.abs(p.x-bx)+Math.abs(p.z-bz))-(Math.abs(q.x-bx)+Math.abs(q.z-bz)));
        for(const d of DN){const im=IM[d.kind];if(n[d.kind]>=MAX[d.kind])continue;Q.setFromAxisAngle(Y,d.a);
          // il piano è lungo sull'asse della strada: x locale = direzione di marcia
          V.set(d.x,Math.max(d.h,NW.H(d.x,d.z))+0.03,d.z);S3.set(d.len,1,d.wid);M.compose(V,Q,S3);
          // le texture hanno la punta in alto: si ruotano di 90° per allinearle alla marcia
          M.multiply(new THREE.Matrix4().makeRotationY(-Math.PI/2).premultiply(new THREE.Matrix4().makeScale(1,1,1)));
          im.setMatrixAt(n[d.kind]++,M);}
        for(const k in IM){IM[k].count=n[k];IM[k].instanceMatrix.needsUpdate=true;}
        let np=0,nb=0;for(const c of C){if(Math.abs(c.x-bx)+Math.abs(c.z-bz)>560)continue;const h=NW.H(c.x,c.z);
          if(c.lamp&&np<300){Q.setFromAxisAngle(Y,-c.a+Math.PI);M.compose(V.set(c.x,h,c.z),Q,S3.set(1,1,1));PO.pole.setMatrixAt(np,M);PO.arm.setMatrixAt(np,M);PO.head.setMatrixAt(np,M);np++;}
          for(let b=-1;b<=1&&nb<900;b+=2){const aa=c.a+b*0.85,x=c.x+Math.cos(aa)*1.6,z=c.z+Math.sin(aa)*1.6;if(onRoad(x,z))continue;M.compose(V.set(x,NW.H(x,z),z),Q.identity(),S3.set(1,1,1));PO.bol.setMatrixAt(nb++,M);}}
        PO.pole.count=PO.arm.count=PO.head.count=np;PO.bol.count=nb;for(const k in PO)PO[k].instanceMatrix.needsUpdate=true;}
      return{upd,D,C,IM,PO};})();window.__jm=JM;
    // ---- cartelli stradali italiani: STOP, dare precedenza, diritto di precedenza, senso unico, divieto d'accesso, divieto di sosta ----
    const SGM=(()=>{const cell=(w,h,draw)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');draw(g,w,h);const t=new THREE.CanvasTexture(cv);t.anisotropy=4;return t;};
      const red='#c8102e',blue='#1d4fa0',W='#ffffff';
      const TX={
        stop:cell(128,128,g=>{g.beginPath();for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4;g.lineTo(64+Math.cos(a)*62,64+Math.sin(a)*62);}g.closePath();g.fillStyle=W;g.fill();g.beginPath();for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4;g.lineTo(64+Math.cos(a)*56,64+Math.sin(a)*56);}g.closePath();g.fillStyle=red;g.fill();g.fillStyle=W;g.font='bold 38px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('STOP',64,66);}),
        yield:cell(128,128,g=>{const tri=(r,c)=>{g.beginPath();g.moveTo(64,64+r);g.lineTo(64-r*0.866,64-r*0.5);g.lineTo(64+r*0.866,64-r*0.5);g.closePath();g.fillStyle=c;g.fill();};g.translate(0,-10);tri(72,red);tri(52,W);}),
        prio:cell(128,128,g=>{const dia=(r,c)=>{g.beginPath();g.moveTo(64,64-r);g.lineTo(64+r,64);g.lineTo(64,64+r);g.lineTo(64-r,64);g.closePath();g.fillStyle=c;g.fill();};dia(62,W);dia(50,'#202020');dia(46,W);dia(34,'#f2c200');}),
        noentry:cell(128,128,g=>{g.beginPath();g.arc(64,64,62,0,7);g.fillStyle=W;g.fill();g.beginPath();g.arc(64,64,57,0,7);g.fillStyle=red;g.fill();g.fillStyle=W;g.fillRect(22,54,84,20);}),
        nopark:cell(128,128,g=>{g.beginPath();g.arc(64,64,62,0,7);g.fillStyle=W;g.fill();g.beginPath();g.arc(64,64,57,0,7);g.fillStyle=red;g.fill();g.beginPath();g.arc(64,64,43,0,7);g.fillStyle=blue;g.fill();g.save();g.translate(64,64);g.rotate(-Math.PI/4);g.fillStyle=red;g.fillRect(-50,-7,100,14);g.restore();}),
        one:cell(256,96,g=>{g.fillStyle=W;g.fillRect(0,0,256,96);g.fillStyle=blue;g.fillRect(6,6,244,84);g.fillStyle=W;g.fillRect(36,38,140,20);g.beginPath();g.moveTo(170,22);g.lineTo(224,48);g.lineTo(170,74);g.closePath();g.fill();})};
      const SZ={stop:[0.9,0.9],yield:[1.05,1.05],prio:[0.85,0.85],noentry:[0.8,0.8],nopark:[0.72,0.72],one:[1.1,0.42]};
      const IM={},BK={},MAXS=700;
      for(const k in TX){const g=new THREE.PlaneGeometry(SZ[k][0],SZ[k][1]);
        const fm=new THREE.MeshStandardMaterial({map:TX[k],transparent:true,alphaTest:0.4,roughness:0.55,emissive:0xffffff,emissiveMap:TX[k],emissiveIntensity:0.12});
        const bm=new THREE.MeshStandardMaterial({map:TX[k],color:0x2a2c2e,transparent:true,alphaTest:0.4,side:THREE.BackSide,roughness:0.8});
        // il senso unico ha due facce: la freccia va letta giusta da entrambi i lati
        let gb=g;if(k==='one'){gb=g.clone().rotateY(Math.PI);const uv=gb.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i));}
        IM[k]=new THREE.InstancedMesh(g,fm,MAXS);BK[k]=new THREE.InstancedMesh(k==='one'?gb:g,k==='one'?fm:bm,MAXS);
        [IM[k],BK[k]].forEach(m=>{m.count=0;m.frustumCulled=false;scene.add(m);});}
      const poleM=new THREE.MeshStandardMaterial({color:0x8a8e92,metalness:0.6,roughness:0.45}),poleG=new THREE.CylinderGeometry(0.035,0.035,2.6,6).translate(0,1.3,0),POL=new THREE.InstancedMesh(poleG,poleM,MAXS*2);POL.count=0;POL.frustumCulled=false;POL.castShadow=true;scene.add(POL);
      let bx=1e9,bz=1e9;const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),S3=new THREE.Vector3(1,1,1),Y=new THREE.Vector3(0,1,0),FLIP=new THREE.Matrix4().makeRotationY(Math.PI);
      function upd(){if(Math.abs(pl.x-bx)+Math.abs(pl.z-bz)<120)return;bx=pl.x;bz=pl.z;const n={};for(const k in IM)n[k]=0;let np=0;
        for(const q of SG){if(Math.abs(q.x-bx)+Math.abs(q.z-bz)>520||n[q.kind]>=MAXS)continue;const g=Math.max(q.h,NW.H(q.x,q.z))+0.12;
          Q.setFromAxisAngle(Y,q.ry);V.set(q.x+Math.sin(q.ry)*0.06,g+2.3,q.z+Math.cos(q.ry)*0.06);M.compose(V,Q,S3);IM[q.kind].setMatrixAt(n[q.kind],M);
          BK[q.kind].setMatrixAt(n[q.kind],M);   /* senso unico: la faccia posteriore ha la freccia girata, così indica il verso giusto anche da dietro */
          n[q.kind]++;if(np<MAXS*2){M.compose(V.set(q.x,g-0.12,q.z),Q.identity(),S3);POL.setMatrixAt(np++,M);}}
        for(const k in IM){IM[k].count=BK[k].count=n[k];IM[k].instanceMatrix.needsUpdate=true;BK[k].instanceMatrix.needsUpdate=true;}POL.count=np;POL.instanceMatrix.needsUpdate=true;}
      return{upd,IM,SG};})();window.__sgm=SGM;
    const cwEnd=(c,dir)=>{const l=CWE.get(c.k>>1);return !!l&&l.some(w=>w.end===(dir?0:1));};
    // ---- persone (autisti degli incidenti): stesso aspetto dei pedoni ----
    const mkP=kind=>{const m=kind==='man'?makePed():makeHuman(kind);m.userData.kind=kind;attachHi(m,kind);scene.add(m);return m;};
    function animP(m,ph,mv,act,angry){const u=m.userData,near=Math.abs(m.position.x-camera.position.x)+Math.abs(m.position.z-camera.position.z)<(MOBILE?40:70);
      if(u.hiP){u.hiP.w.visible=near;u.loP.visible=!near;if(near){PPL.pose(u.hiP,ph,mv,!!angry,simT);if(act==='phone')PPL.phone(u.hiP,simT);else if(act==='talk'&&mv<0.05)PPL.talk(u.hiP,simT+ph);}return;}
      if(u.human)u.anim(ph);}
    const _cd=new THREE.Vector3();
    function camSees(x,z,maxD){const dx=x-camera.position.x,dz=z-camera.position.z,d=Math.hypot(dx,dz);if(d>maxD)return false;camera.getWorldDirection(_cd);return (dx*_cd.x+dz*_cd.z)/(d||1)>0.5;}
    // ---- incidenti fra auto del traffico: tamponamenti, rottami sull'asfalto, fumo dal cofano, a volte un incendio ----
    const WRECKS=[],crashQ=[];let crashT=110+Math.random()*120,dblT=40+Math.random()*50;
    const FIRET=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),gr=g.createRadialGradient(32,42,2,32,34,30);gr.addColorStop(0,'rgba(255,248,200,1)');gr.addColorStop(0.3,'rgba(255,170,50,0.95)');gr.addColorStop(0.65,'rgba(225,70,10,0.55)');gr.addColorStop(1,'rgba(120,20,0,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);})();
    function tryCrash(force){if(WRECKS.length>=4)return false;const cand=[];
      for(const c of list){if(c.v<(force?4:7)||c.kn||c.dbl||c.distract||!c.mesh.visible)continue;const p=c.mesh.position,d=Math.hypot(p.x-pl.x,p.z-pl.z);if(d<45||d>(force?400:240)||!camSees(p.x,p.z,force?420:260))continue;
        const R=NW.roads[E[c.k>>1].ri];if(R.c<=1)continue;const l=onE.get(c.k)||[];
        for(const o of l){if(o===c)continue;const g=o.s-c.s-(o.T.L+c.T.L)/2;if(g>4&&g<120&&(!R.o||R.w<9||o.lane===c.lane)&&!o.dbl){cand.push({c,o,d});break;}}
        if(c.nk!=null&&!cand.some(q=>q.c===c)){const rem=E[c.k>>1].len-c.s;for(const o of onE.get(c.nk)||[]){const g=rem+o.s-(o.T.L+c.T.L)/2;if(g>4&&g<120&&!o.dbl){cand.push({c,o,d});break;}}}}
      if(!cand.length)return false;cand.sort((a,b)=>a.d-b.d);const b=cand[0];b.c.distract={o:b.o,t:16};return true;}
    function tryDbl(){for(const c of list){if(c.v<3||c.kn||c.distract||c.dbl)continue;const p=c.mesh.position,d=Math.hypot(p.x-pl.x,p.z-pl.z);if(d<45||d>230)continue;
        const e=E[c.k>>1],R=NW.roads[e.ri];if(R.c<4||R.c>7||!NW.cityAt(p.x,p.z))continue;if(e.len-c.s<35||c.s<12)continue;c.dbl={t:10+Math.random()*18,st:0};return true;}return false;}
    function hazards(ud,on){if(ud.indL){ud.indL.emissiveIntensity=on?3:0;ud.indR.emissiveIntensity=on?3:0;}}
    function toWreck(c,v,vl,spin,part,dv){unplace(c);c.distract=null;c.dbl=null;c.kn=null;const i=list.indexOf(c);if(i>=0)list.splice(i,1);const j=cars.indexOf(c);if(j>=0)cars.splice(j,1);
      const M=c.mesh,ry=M.rotation.y,fx=Math.cos(ry),fz=-Math.sin(ry),ud=M.userData,map=new Map(),mats=[];
      // materiali propri (quelli del modello sono condivisi con le altre auto), un po' più scuri: ammaccature, polvere, vetri rotti
      M.traverse(o=>{if(!o.isMesh||!o.material)return;const cl=q=>{if(!map.has(q)){const n=q.clone();map.set(q,n);mats.push(n);if(n.color&&!(n.emissiveIntensity>0.05)&&n!==ud.tailM){n.color.multiplyScalar(0.84);if(n.roughness!=null)n.roughness=Math.min(1,n.roughness+0.15);}}return map.get(q);};
        o.material=Array.isArray(o.material)?o.material.map(cl):cl(o.material);});
      ['tailM','headM','indL','indR','revM','paint'].forEach(k=>{if(ud[k]&&map.has(ud[k]))ud[k]=map.get(ud[k]);});if(ud.headM)ud.headM.emissiveIntensity=part==='front'&&dv>5?0:ud.headM.emissiveIntensity;
      const nx=-fz,nz=fx;const W={c,M,T:c.T,m:c.m||1300,I:(c.m||1300)*(c.T.L*c.T.L+c.T.W*c.T.W)/12,x:M.position.x,z:M.position.z,y:M.position.y,yaw:ry,vx:fx*v+nx*vl,vz:fz*v+nz*vl,r:spin,t:0,rest:0,part,dv,mats,ud,objs:[],ppl:[],phase:'slide',steam:Math.min(1,dv/6),fire:null,fireIn:null};
      M.rotation.z=part==='front'?-0.02:0.015;WRECKS.push(W);return W;}
    function debris(x,y,z,a,W,dv){let pc=0x777777;W.M.traverse(o=>{if(o.isMesh&&o.material&&/body|paint/.test(o.material.name||'')&&o.material.color)pc=o.material.color.getHex();});
      const n=Math.min(26,8+dv*1.8|0);for(let i=0;i<n;i++){const r=Math.random(),col=r<0.4?pc:r<0.75?0x161616:0x9fc3d6,sz=r<0.75?0.08+Math.random()*0.22:0.05+Math.random()*0.08;
        const m=new THREE.Mesh(new THREE.BoxGeometry(sz,0.02+Math.random()*0.04,sz*(0.5+Math.random())),new THREE.MeshStandardMaterial({color:col,roughness:r>=0.75?0.1:0.7,metalness:r>=0.75?0.4:0.1,transparent:r>=0.75,opacity:0.8}));
        const a2=Math.random()*6.28,d=Math.random()*(1.2+dv*0.25),px=x+Math.cos(a2)*d,pz=z+Math.sin(a2)*d;m.position.set(px,NW.H(px,pz)+0.03,pz);m.rotation.set(0,Math.random()*6,0);scene.add(m);W.objs.push(m);}
      if(dv>4){const b=new THREE.Mesh(new THREE.BoxGeometry(1.5,0.2,0.14),new THREE.MeshStandardMaterial({color:0x1b1b1b,roughness:0.6}));const a2=Math.random()*6.28,px=x+Math.cos(a2)*1.5,pz=z+Math.sin(a2)*1.5;b.position.set(px,NW.H(px,pz)+0.08,pz);b.rotation.set(0,Math.random()*6,0.08);scene.add(b);W.objs.push(b);}}
    /* (v258) urto tra due corpi rigidi nel piano: impulso nel punto di contatto P lungo la normale n (da A verso B), con rimbalzo e attrito.
       Corpo: {x,z,vx,vz,w (velocità di imbardata, come rotation.y),m,I}. Restituisce l'intensità dell'impulso */
    function pairHit(A,B,px,pz,nx,nz,e,mu){const ax=px-A.x,az=pz-A.z,bx=px-B.x,bz=pz-B.z;
      const vax=A.vx+A.w*az,vaz=A.vz-A.w*ax,vbx=B.vx+B.w*bz,vbz=B.vz-B.w*bx,rvx=vax-vbx,rvz=vaz-vbz,vn=rvx*nx+rvz*nz;if(vn<=0)return 0;
      const ca=az*nx-ax*nz,cb=bz*nx-bx*nz,iA=A.m?1/A.m:0,iB=B.m?1/B.m:0,jA=A.I?ca*ca/A.I:0,jB=B.I?cb*cb/B.I:0,jn=(1+e)*vn/(iA+iB+jA+jB);
      const tx=-nz,tz=nx,vt=rvx*tx+rvz*tz,ta=az*tx-ax*tz,tb=bz*tx-bx*tz,kt=iA+iB+(A.I?ta*ta/A.I:0)+(B.I?tb*tb/B.I:0),jt=Math.max(-mu*jn,Math.min(mu*jn,vt/kt));
      const Jx=nx*jn+tx*jt,Jz=nz*jn+tz*jt;   // impulso subito da B (A riceve -J)
      A.vx-=Jx*iA;A.vz-=Jz*iA;if(A.I)A.w-=(az*Jx-ax*Jz)/A.I;B.vx+=Jx*iB;B.vz+=Jz*iB;if(B.I)B.w+=(bz*Jx-bx*Jz)/B.I;return jn;}
    function crash(a,b){if(!list.includes(a)||!list.includes(b))return;
      const bod=c=>{const p=c.mesh.position,ry=c.mesh.rotation.y,fx=Math.cos(ry),fz=-Math.sin(ry),K=c.kn,m=c.m||1300;return{c,x:p.x,z:p.z,fx,fz,vx:fx*c.v+(K?K.vx:0),vz:fz*c.v+(K?K.vz:0),w:K?K.r:0,m,I:m*(c.T.L*c.T.L+c.T.W*c.T.W)/12};};
      const A=bod(a),B=bod(b);if(Math.hypot(A.vx,A.vz)<Math.hypot(B.vx,B.vz)+3){const sp=Math.hypot(B.vx,B.vz)+3;A.vx=A.fx*sp;A.vz=A.fz*sp;}
      // chi tampona arriva quasi mai dritto: punto d'urto spostato di lato sul paraurti posteriore di B, normale = faccia posteriore di B un po' inclinata
      const off=(Math.random()-0.5)*b.T.W*0.8,px=B.x-B.fx*b.T.L/2+(-B.fz)*off,pz=B.z-B.fz*b.T.L/2+B.fx*off;
      let nx=B.fx+(-B.fz)*off*0.15,nz=B.fz+B.fx*off*0.15;{const l=Math.hypot(nx,nz);nx/=l;nz/=l;}
      const vn0=(A.vx-B.vx)*nx+(A.vz-B.vz)*nz,dv=Math.max(0,vn0);
      // A frena di colpo prima di toccare: un po' di rotazione già nella frenata
      A.w+=(Math.random()-0.5)*0.15;
      pairHit(A,B,px,pz,nx,nz,0.12+0.1*Math.max(0,1-dv/12),0.3);
      const x=px,z=pz,y=(a.mesh.position.y+b.mesh.position.y)/2,loc=(V,f)=>[V.vx*f.fx+V.vz*f.fz,V.vx*(-f.fz)+V.vz*f.fx];
      const[la,ta]=loc(A,A),[lb,tb]=loc(B,B);
      const Wa=toWreck(a,la,ta,A.w,'front',dv),Wb=toWreck(b,lb,tb,B.w,'rear',dv);
      Wa.mate=Wb;Wb.mate=Wa;debris(x,y,z,a,Wa,dv);if(Math.random()<(dv>10?0.55:dv>6?0.28:0.12))Wa.fireIn=5+Math.random()*12;
      {const d=Math.hypot(x-camera.position.x,z-camera.position.z),rt=new THREE.Vector3();camera.getWorldDirection(_cd);rt.set(-_cd.z,0,_cd.x);const pan=Math.max(-0.8,Math.min(0.8,((x-camera.position.x)*rt.x+(z-camera.position.z)*rt.z)/(d||1)));
        crashSound(Math.max(0.6,dv*0.9*Math.max(0.15,1-d/280)),'front',pan);}
      // i passanti vicini si fermano a guardare, qualcuno riprende col telefono
      for(const P of peds2){if(P.down||P.cross)continue;const d=Math.hypot(P.m.position.x-x,P.m.position.z-z);if(d<50){P.look={x,z,t:12+Math.random()*30};P.stopT=0;if(Math.random()<0.45)P.actL='phone';}}
      if(Math.hypot(x-pl.x,z-pl.z)<300&&Math.random()<0.5){pl.navMsg='💥 Incidente qui vicino';pl.navMsgT=3;}}
    function startPush(W){const q=NW.roadAt(W.x,W.z,14);if(!q||q.R.b||q.R.t){W.phase='still';return;}const R=q.R,i=Math.min(q.i,R.N-2);let tx=R.X[i+1]-R.X[i],tz=R.Z[i+1]-R.Z[i];const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;const nx=-tz,nz=tx;
      const lat=(W.x-R.X[i])*nx+(W.z-R.Z[i])*nz,sd=lat>=0?1:-1,tl=sd*(R.w/2+0.35),mv=Math.max(-6,Math.min(6,tl-lat));
      const ry=Math.atan2(-tz,tx),c1=Math.cos(W.yaw-ry),ty=c1>=0?ry:ry+Math.PI;let dy=ty-W.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));
      Object.assign(W,{phase:'push',tx:W.x+nx*mv,tz:W.z+nz*mv,tyaw:W.yaw+dy*0.85});}
    function addPeople(W){const side=Math.random()<0.5?1:-1,fx=Math.cos(W.yaw),fz=-Math.sin(W.yaw),nx=-fz*side,nz=fx*side;
      const kind=['man','man','woman','oldm','woman'][(Math.random()*5)|0],m=mkP(kind),sx=W.x+nx*(W.T.W/2+0.4),sz=W.z+nz*(W.T.W/2+0.4),far=W.fire||W.fireIn!=null;
      m.position.set(sx,NW.H(sx,sz),sz);const off=far?9:2.6,tx=W.x+nx*(W.T.W/2+off)+fx*(W.part==='front'?2.5:-2.5),tz=W.z+nz*(W.T.W/2+off)+fz*(W.part==='front'?2.5:-2.5);
      W.ppl.push({m,tx,tz,ph:Math.random()*6,act:W.part==='front'?'phone':'talk',angry:W.part==='rear'?6+Math.random()*6:0});}
    function ignite(W){const g=new THREE.Group();scene.add(g);W.objs.push(g);const sp=[];for(let i=0;i<8;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:FIRET,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0}));g.add(s);sp.push({s,u:Math.random(),v:(Math.random()-0.5),ph:Math.random()*6});}
      const gl=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:FIRET,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:0.5}));scene.add(gl);W.objs.push(gl);
      W.fire={g,sp,gl,t:0};W.fireIn=null;fireCall(W.x,W.z);hazards(W.ud,false);}
    /* (v258) relitto che scivola: lungo l'auto le ruote (frenate o bloccate) rallentano con circa 0,55 g, di lato le gomme strisciano con circa 0,8 g;
       la rotazione si spegne con l'attrito. Sbatte contro muri, guard rail e pali (rimbalza e gira) e contro gli altri relitti */
    function wreckSlide(W,dt){const fx=Math.cos(W.yaw),fz=-Math.sin(W.yaw),nx=-fz,nz=fx,G=9.81;let vL=W.vx*fx+W.vz*fz,vT=W.vx*nx+W.vz*nz;
      const n=Math.max(1,Math.ceil(Math.hypot(W.vx,W.vz)*dt/0.25)),h=dt/n;
      for(let s=0;s<n;s++){vL=W.vx*fx+W.vz*fz;vT=W.vx*nx+W.vz*nz;vL-=Math.sign(vL)*Math.min(Math.abs(vL),0.55*G*h);vT-=Math.sign(vT)*Math.min(Math.abs(vT),0.8*G*h);
        const ry=W.yaw,cf=Math.cos(ry),sf=-Math.sin(ry);W.vx=cf*vL+(-sf)*vT;W.vz=sf*vL+cf*vT;
        W.r-=Math.sign(W.r)*Math.min(Math.abs(W.r),(3+2*Math.min(1,Math.abs(vT)/3))*h);
        W.x+=W.vx*h;W.z+=W.vz*h;W.yaw+=W.r*h;wreckWalls(W);}
      for(const O of WRECKS){if(O===W||O.phase==='slide'&&WRECKS.indexOf(O)<WRECKS.indexOf(W))continue;wreckPair(W,O);}}
    const _wb=(W)=>({x:W.x,z:W.z,vx:W.vx,vz:W.vz,w:W.r,m:W.m,I:W.I});
    function wreckWalls(W){const c=Math.cos(W.yaw),s2=-Math.sin(W.yaw),hl=W.T.L/2,hw=W.T.W/2,y=W.y??NW.H(W.x,W.z);
      for(const[a,b]of[[hl,hw],[hl,-hw],[-hl,hw],[-hl,-hw],[hl,0],[-hl,0]]){const px=W.x+a*c-b*s2,pz=W.z+a*s2+b*c;
        for(const o of segQ(px,pz)){if(o.length>4&&(y<o[4]-0.5||y>o[5]+0.5))continue;if(W.dyn&&W.dyn.segs&&W.dyn.segs.includes(o))continue;
          const ex=o[2]-o[0],ez=o[3]-o[1],l2=ex*ex+ez*ez;let t=l2>1e-6?((px-o[0])*ex+(pz-o[1])*ez)/l2:0;t=t<0?0:t>1?1:t;const qx=o[0]+ex*t,qz=o[1]+ez*t;let dx=px-qx,dz=pz-qz,d=Math.hypot(dx,dz);
          const R0=l2<1?0.35:0.08;if(d>=R0)continue;
          // normale verso il centro dell'auto, così non si attraversa
          if(d<1e-4||((W.x-qx)*dx+(W.z-qz)*dz)<0){dx=W.x-qx;dz=W.z-qz;d=Math.hypot(dx,dz)||1;}const nx=dx/d,nz=dz/d;
          W.x+=nx*(R0-Math.min(d,R0));W.z+=nz*(R0-Math.min(d,R0));
          const B=_wb(W),vn=-((B.vx+B.w*(pz-W.z))*nx+(B.vz-B.w*(px-W.x))*nz);
          if(vn>0){const Wl={x:qx-nx,z:qz-nz,vx:0,vz:0,w:0,m:0,I:0};const j=pairHit(Wl,B,px,pz,nx,nz,0.18,0.35);W.vx=B.vx;W.vz=B.vz;W.r=B.w;
            if(vn>2.5&&simT-(W.bang||-9)>0.4){W.bang=simT;const dc=Math.hypot(px-camera.position.x,pz-camera.position.z);if(dc<200)crashSound(Math.max(0.5,vn*0.8*(1-dc/220)),'front',0);}}}}}
    function wreckPair(W,O){const r=Math.min(W.T.W,O.T.W)/2;for(const ta of[-1,0,1])for(const tb of[-1,0,1]){
        const ax=W.x+Math.cos(W.yaw)*ta*(W.T.L/2-W.T.W/2),az=W.z-Math.sin(W.yaw)*ta*(W.T.L/2-W.T.W/2),bx=O.x+Math.cos(O.yaw)*tb*(O.T.L/2-O.T.W/2),bz=O.z-Math.sin(O.yaw)*tb*(O.T.L/2-O.T.W/2);
        const dx=bx-ax,dz=bz-az,d=Math.hypot(dx,dz),rr=W.T.W/2+O.T.W/2;if(d>=rr||d<1e-4)continue;const nx=dx/d,nz=dz/d,pen=rr-d,mt=W.m+O.m;
        W.x-=nx*pen*O.m/mt;W.z-=nz*pen*O.m/mt;O.x+=nx*pen*W.m/mt;O.z+=nz*pen*W.m/mt;
        const A=_wb(W),B=_wb(O),j=pairHit(A,B,ax+nx*W.T.W/2,az+nz*W.T.W/2,nx,nz,0.15,0.3);if(j>0){W.vx=A.vx;W.vz=A.vz;W.r=Math.max(-4,Math.min(4,A.w));O.vx=B.vx;O.vz=B.vz;O.r=B.w;if(O.phase!=='slide'){O.phase='slide';O.rest=0;if(O.dyn){remDyn(O.dyn);O.dyn=null;}}}return;}}
    // (v258) un'auto del traffico presa forte dal giocatore diventa un relitto vero (scivola, gira, gli autisti scendono)
    function wreckFrom(c,vx,vz,w,part,dv){if(!list.includes(c)||WRECKS.length>=8)return null;const ry=c.mesh.rotation.y,fx=Math.cos(ry),fz=-Math.sin(ry);
      const W=toWreck(c,vx*fx+vz*fz,vx*(-fz)+vz*fx,Math.max(-4,Math.min(4,w)),part,dv);debris(W.x,W.y,W.z,c,W,dv);if(Math.random()<(dv>14?0.3:dv>10?0.12:0.03))W.fireIn=8+Math.random()*12;
      for(const P of peds2){if(P.down||P.cross)continue;const d=Math.hypot(P.m.position.x-W.x,P.m.position.z-W.z);if(d<50){P.look={x:W.x,z:W.z,t:12+Math.random()*30};P.stopT=0;if(Math.random()<0.45)P.actL='phone';}}return W;}
    /* (v267) i veicoli del traffico sono solidi fra loro: se due sagome si sovrappongono (incroci, cambi di corsia, immissioni) si urtano davvero.
       Urto forte (oltre ~20 km/h di velocità relativa nel punto d'urto): impulso tra corpi rigidi e relitti, come gli incidenti.
       Urto leggero: si separano, rimbalzano un poco (spinta laterale "knock") e si fermano; chi ha urtato aspetta che l'altro sia passato. */
    const _cgrid=new Map();
    function obb(c){const p=c.mesh.position,ry=c.mesh.rotation.y,fx=Math.cos(ry),fz=-Math.sin(ry),bg=c.T.bus||c.T.truck;return{c,x:p.x,z:p.z,fx,fz,hl:c.T.L/2*(bg?0.9:0.94),hw:c.T.W/2*(bg?0.82:0.92)};}
    function sat(A,B){let best=1e9,nx=0,nz=0;const D={x:B.x-A.x,z:B.z-A.z};
      for(const[ax,az]of[[A.fx,A.fz],[-A.fz,A.fx],[B.fx,B.fz],[-B.fz,B.fx]]){const ra=A.hl*Math.abs(A.fx*ax+A.fz*az)+A.hw*Math.abs(-A.fz*ax+A.fx*az),rb=B.hl*Math.abs(B.fx*ax+B.fz*az)+B.hw*Math.abs(-B.fz*ax+B.fx*az),d=D.x*ax+D.z*az,o=ra+rb-Math.abs(d);
        if(o<=0)return null;if(o<best){best=o;const sg=d<0?-1:1;nx=ax*sg;nz=az*sg;}}return{pen:best,nx,nz};}
    function aiContacts(dt){_cgrid.clear();const S=[];for(const c of list){if(!c.mesh.visible||c.parked||!c.T)continue;const p=c.mesh.position;if(Math.abs(p.x-pl.x)>320||Math.abs(p.z-pl.z)>320)continue;
        if(c.ghostT>0)c.ghostT-=dt;
        if(c.waitFor){const o=c.waitFor;c.waitT=(c.waitT||0)+dt;
          if(!list.includes(o)||Math.hypot(o.mesh.position.x-p.x,o.mesh.position.z-p.z)>(c.T.L+o.T.L)/2+3){c.waitFor=null;c.waitT=0;}
          // (v268) attesa troppo lunga (incastro, per esempio un autobus che svolta in un incrocio stretto): per qualche secondo i due si ignorano e la colonna riparte
          else if(c.waitT>4){c.ghost=o;c.ghostT=5;o.ghost=c;o.ghostT=5;c.waitFor=null;c.waitT=0;if(o.waitFor===c){o.waitFor=null;o.waitT=0;}}
          else c.hold=Math.max(c.hold||0,0.4);}
        const k=((p.x/9)|0)+','+((p.z/9)|0);let a=_cgrid.get(k);if(!a)_cgrid.set(k,a=[]);a.push(c);S.push(c);}
      const seen=new Set();
      for(const c of S){const p=c.mesh.position,cx=(p.x/9)|0,cz=(p.z/9)|0;
        for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const a=_cgrid.get((cx+i)+','+(cz+j));if(!a)continue;
          for(const o of a){if(o===c)continue;const ia_=c.mesh.id,ib_=o.mesh.id,key=ia_<ib_?ia_*100000+ib_:ib_*100000+ia_;if(seen.has(key))continue;seen.add(key);
            const q=o.mesh.position,r=(c.T.L+o.T.L)/2;if(Math.abs(q.x-p.x)>r||Math.abs(q.z-p.z)>r)continue;
            if((c.ghostT>0&&c.ghost===o)||(o.ghostT>0&&o.ghost===c))continue;
            const A=obb(c),B=obb(o),h=sat(A,B);if(!h)continue;contact(A,B,h,dt);}}}}
    function contact(A,B,h,dt){const a=A.c,b=B.c,nx=h.nx,nz=h.nz;   // n va da A verso B
      window.__aic=(window.__aic||0)+1;
      const Ka=a.kn||(a.kn={x:0,z:0,vx:0,vz:0,yaw:0,r:0}),Kb=b.kn||(b.kn={x:0,z:0,vx:0,vz:0,yaw:0,r:0}),ma=a.m||(a.T.bus?11000:a.T.truck?9000:a.T.van?2200:1300),mb=b.m||(b.T.bus?11000:b.T.truck?9000:b.T.van?2200:1300);
      const bod=(c,X,K,m)=>({x:X.x,z:X.z,vx:X.fx*c.v+K.vx,vz:X.fz*c.v+K.vz,w:K.r,m,I:m*(c.T.L*c.T.L+c.T.W*c.T.W)/12});
      const PA=bod(a,A,Ka,ma),PB=bod(b,B,Kb,mb);
      // punto d'urto: a metà fra i centri spostato sulla faccia di contatto
      const px=(A.x+B.x)/2,pz=(A.z+B.z)/2,vn=(PA.vx-PB.vx)*nx+(PA.vz-PB.vz)*nz;
      // separazione (in proporzione alle masse), nello spostamento "knock" che poi si riassorbe
      const mt=ma+mb;Ka.x-=nx*h.pen*mb/mt;Ka.z-=nz*h.pen*mb/mt;Kb.x+=nx*h.pen*ma/mt;Kb.z+=nz*h.pen*ma/mt;
      a.mesh.position.x-=nx*h.pen*mb/mt;a.mesh.position.z-=nz*h.pen*mb/mt;b.mesh.position.x+=nx*h.pen*ma/mt;b.mesh.position.z+=nz*h.pen*ma/mt;
      if(vn>5.5&&WRECKS.length<7&&!a.T.bus&&!b.T.bus){   // urto forte: due relitti
        pairHit(PA,PB,px,pz,nx,nz,0.14,0.3);const loc=(V,X)=>[V.vx*X.fx+V.vz*X.fz,V.vx*(-X.fz)+V.vz*X.fx],[la,ta]=loc(PA,A),[lb,tb]=loc(PB,B);
        const pa=((px-A.x)*A.fx+(pz-A.z)*A.fz)>0?'front':'rear',pb=((px-B.x)*B.fx+(pz-B.z)*B.fz)>0?'front':'rear';
        const Wa=toWreck(a,la,ta,Math.max(-4,Math.min(4,PA.w)),pa,vn),Wb=toWreck(b,lb,tb,Math.max(-4,Math.min(4,PB.w)),pb,vn);Wa.mate=Wb;Wb.mate=Wa;
        debris(px,(a.mesh.position.y+b.mesh.position.y)/2,pz,a,Wa,vn);if(Math.random()<(vn>12?0.2:0.04))Wa.fireIn=8+Math.random()*12;
        const dc=Math.hypot(px-camera.position.x,pz-camera.position.z);if(dc<220)crashSound(Math.max(0.6,vn*(1-dc/240)),'front',0);
        for(const P of peds2){if(P.down||P.cross)continue;const d=Math.hypot(P.m.position.x-px,P.m.position.z-pz);if(d<50){P.look={x:px,z:pz,t:12+Math.random()*30};P.stopT=0;}}
        return;}
      if(vn>0.05){pairHit(PA,PB,px,pz,nx,nz,0.25,0.4);   // urto leggero: rimbalzo laterale, si fermano
        const sa=PA.vx*A.fx+PA.vz*A.fz,sb=PB.vx*B.fx+PB.vz*B.fz;a.v=Math.max(0,Math.min(a.v,sa));b.v=Math.max(0,Math.min(b.v,sb));
        Ka.vx=PA.vx-A.fx*a.v;Ka.vz=PA.vz-A.fz*a.v;Ka.r=Math.max(-1.5,Math.min(1.5,PA.w));Kb.vx=PB.vx-B.fx*b.v;Kb.vz=PB.vz-B.fz*b.v;Kb.r=Math.max(-1.5,Math.min(1.5,PB.w));
        if(vn>1.2){const dc=Math.hypot(px-camera.position.x,pz-camera.position.z);if(dc<120&&simT-(a.bumpT||-9)>1){a.bumpT=simT;crashSound(Math.min(2.5,0.4+vn*0.35)*(1-dc/140),'front',0);}}}
      // chi ha urtato (la faccia anteriore verso l'altro) aspetta che l'altro sia passato; l'altro si ferma un attimo
      const big=c=>c.T.bus||c.T.truck;let hit,oth;
      // (v268) un mezzo grande (autobus, camion) non si ferma per un'auto: è l'auto ad aspettare (in svolta l'autobus occupa anche l'altra corsia)
      if(big(a)!==big(b)){hit=big(a)?b:a;oth=hit===a?b:a;}else{const ia=nx*A.fx+nz*A.fz,ib=-(nx*B.fx+nz*B.fz);hit=ia>ib?a:b;oth=hit===a?b:a;}
      if(oth.waitFor===hit){oth.waitFor=null;oth.waitT=0;}   // mai due che si aspettano a vicenda
      hit.hold=Math.max(hit.hold||0,1.5);if(hit.waitFor!==oth){hit.waitFor=oth;hit.waitT=0;}if(!big(oth)||big(hit))oth.hold=Math.max(oth.hold||0,0.6);
      if(vn>0.6&&(oth.honkCd||0)<=0&&Math.random()<0.7){aiHonk(oth,0.5);oth.honkCd=6;}}
    /* (v268) fumo dagli scarichi: sbuffi morbidi che escono dal tubo, salgono un poco, si allargano e svaniscono.
       Benzina: bianchiccio e leggero (si vede di più col freddo, di notte e in accelerazione); diesel: grigiastro e più denso sotto sforzo. Anche il traffico vicino */
    let EXH=null;
    function exhInit(){const N=520,g=new THREE.PlaneGeometry(1,1),A=n=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(N),1);a.setUsage(THREE.DynamicDrawUsage);return a;},aO=A(),aR=A(),aG=A();
      g.setAttribute('aO',aO);g.setAttribute('aR',aR);g.setAttribute('aG',aG);
      const tex=canvasTex(128,(c,n)=>{c.clearRect(0,0,n,n);for(let i=0;i<18;i++){const a=Math.random()*6.28,r=Math.random()*n*0.18,x=n/2+Math.cos(a)*r,y=n/2+Math.sin(a)*r,R=n*(0.16+Math.random()*0.16),gr=c.createRadialGradient(x,y,0,x,y,R);
        gr.addColorStop(0,'rgba(255,255,255,.30)');gr.addColorStop(0.6,'rgba(255,255,255,.12)');gr.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=gr;c.fillRect(x-R,y-R,R*2,R*2);}});
      const mt=new THREE.ShaderMaterial({uniforms:{map:{value:tex},lv:{value:1}},transparent:true,depthWrite:false,
        vertexShader:`attribute float aO;attribute float aR;attribute float aG;varying vec2 vU;varying float vO;varying float vG;void main(){vec4 c=modelViewMatrix*instanceMatrix*vec4(0.0,0.0,0.0,1.0);float s=length(instanceMatrix[0].xyz);float cr=cos(aR),sr=sin(aR);c.xy+=vec2(position.x*cr-position.y*sr,position.x*sr+position.y*cr)*s;vU=uv;vO=aO;vG=aG;gl_Position=projectionMatrix*c;}`,
        fragmentShader:`uniform sampler2D map;uniform float lv;varying vec2 vU;varying float vO;varying float vG;void main(){vec4 t=texture2D(map,vU);gl_FragColor=vec4(vec3(vG)*lv,t.a*vO);}`});
      const m=new THREE.InstancedMesh(g,mt,N);m.count=0;m.frustumCulled=false;m.renderOrder=5;scene.add(m);EXH={m,aO,aR,aG,N,P:[],u:mt.uniforms,acc:new Map()};window.__exh=EXH;}
    function puff(x,y,z,vx,vz,diesel,k){const E=EXH;if(E.P.length>=E.N)E.P.shift();
      E.P.push({x,y,z,vx:vx+(Math.random()-0.5)*0.35,vy:0.18+Math.random()*0.22,vz:vz+(Math.random()-0.5)*0.35,t:0,L:(diesel?2.2:1.6)+Math.random()*1.1,s0:0.14+Math.random()*0.06,s1:(diesel?1.9:1.5)+Math.random()*0.7,
        o:(diesel?0.75:0.45)*k,g:diesel?0.36+Math.random()*0.08:0.9+Math.random()*0.06,r:Math.random()*6.28,w:(Math.random()-0.5)*0.6});}
    function emitCar(key,mesh,T,v,thr,rpmK,diesel,dual,dt,k0){const E=EXH;let a=E.acc.get(key)||0;
      const rate=(diesel?5:3.5)+(diesel?26:16)*thr*(0.5+0.5*rpmK)+(v<2?1.5:0);a+=rate*dt;if(a<1){E.acc.set(key,a);return;}
      const ry=mesh.rotation.y,fx=Math.cos(ry),fz=-Math.sin(ry),p=mesh.position,bx=p.x-fx*(T.L/2+0.05),bz=p.z-fz*(T.L/2+0.05),sz=(T.W/2-0.35),vx=fx*v,vz=fz*v,y=p.y+0.3;
      const k=k0*(0.7+0.9*thr)*(diesel?(0.8+0.8*thr):1);
      while(a>=1){a-=1;const sd=dual?(Math.random()<0.5?1:-1):1,px=bx+(-fz)*sz*sd,pz=bz+fx*sz*sd;   // tubo a destra (o due tubi)
        puff(px,y,pz,vx*0.55-fx*(1.2+thr*1.5),vz*0.55-fz*(1.2+thr*1.5),diesel,k);}E.acc.set(key,a);}
    function exhTick(dt){if(!EXH)exhInit();const E=EXH;
      const cold=window.__SEASON==='inverno'||WX==='snow'||WX==='fog'?1.6:NIGHT?1.25:1,lv=NIGHT?0.35:DAYLV<0.5?0.6:1;E.u.lv.value=lv*(WX==='rain'?0.85:1);
      // la tua auto
      if(pl.mesh&&pl.eng!=='off'&&!pl.flip&&!pl.wat&&pl.T){const P=pl.P,st=pl.eng==='start';const thr=st?0.9:Math.max(0,pl.thrIn||0),rk=Math.min(1,(pl.rpm||0)/(P.red||6000));
        emitCar('pl',pl.mesh,pl.T,Math.max(0,pl.vx),thr,rk,!!P.diesel,selKey==='hellcat'||selKey==='wagoneer',dt,cold*(st?2.2:1));}
      // il traffico vicino (entro 70 m dalla camera)
      const cx=camera.position.x,cz=camera.position.z;let nC=0;
      for(const c of list){if(!c.mesh.visible||!c.T)continue;const p=c.mesh.position;if(Math.abs(p.x-cx)>70||Math.abs(p.z-cz)>70)continue;if(++nC>22)break;
        const T=c.T,dsl=!!(T.bus||T.truck||T.van||/daily|zil|camion|bus|furgone/.test(c.kt||'')),thr=Math.max(0,Math.min(1,(c.a||0)/Math.max(0.5,c.am||1.5)));
        emitCar(c.mesh.id,c.mesh,T,c.v,thr,Math.min(1,c.v/25),dsl,c.kt==='hellcat',dt,cold*0.85);}
      if(E.acc.size>200)E.acc.clear();
      // aggiorna e disegna
      const M=E.m.instanceMatrix.array,O=E.aO.array,R=E.aR.array,Gc=E.aG.array;let n=0,w=0;
      for(let i=0;i<E.P.length;i++){const q=E.P[i];q.t+=dt;if(q.t>=q.L)continue;E.P[w++]=q;const u=q.t/q.L;
        q.vx*=1-dt*1.2;q.vz*=1-dt*1.2;q.vy*=1-dt*0.4;q.x+=q.vx*dt+0.12*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.r+=q.w*dt;
        const sc=q.s0+(q.s1-q.s0)*Math.sqrt(u),al=q.o*Math.min(1,u*6)*Math.pow(1-u,1.6);
        const o=n*16;M[o]=sc;M[o+1]=0;M[o+2]=0;M[o+3]=0;M[o+4]=0;M[o+5]=sc;M[o+6]=0;M[o+7]=0;M[o+8]=0;M[o+9]=0;M[o+10]=sc;M[o+11]=0;M[o+12]=q.x;M[o+13]=q.y;M[o+14]=q.z;M[o+15]=1;
        O[n]=al;R[n]=q.r;Gc[n]=q.g;n++;}
      E.P.length=w;E.m.count=n;if(n){E.m.instanceMatrix.needsUpdate=true;E.aO.needsUpdate=true;E.aR.needsUpdate=true;E.aG.needsUpdate=true;}}
    function wreckStep(dt){const night=NIGHT||WX!=='clear';
      for(let i=WRECKS.length-1;i>=0;i--){const W=WRECKS[i],M=W.M,fx=Math.cos(W.yaw),fz=-Math.sin(W.yaw);W.t+=dt;
        if(W.phase==='slide'){const sp=Math.hypot(W.vx,W.vz);wreckSlide(W,dt);
          if(sp<0.05&&Math.abs(W.r)<0.03){W.rest+=dt;if(W.rest>(W.fireIn!=null?2:5))startPush(W);}else W.rest=0;}
        else if(W.phase==='push'){const dx=W.tx-W.x,dz=W.tz-W.z,d=Math.hypot(dx,dz),st=Math.min(d,0.8*dt);if(d>0.02){W.x+=dx/d*st;W.z+=dz/d*st;}W.yaw+=(W.tyaw-W.yaw)*Math.min(1,dt*0.5);
          if(d<=0.02){W.phase='still';const hl=W.T.L/2,hw=W.T.W/2,c=Math.cos(W.yaw),s2=-Math.sin(W.yaw),P=[[-hl,-hw],[hl,-hw],[hl,hw],[-hl,hw]].map(([a,b])=>[W.x+a*c-b*s2,W.z+a*s2+b*c]),sg=[];for(let q=0;q<4;q++)sg.push([P[q][0],P[q][1],P[(q+1)%4][0],P[(q+1)%4][1]]);/* (v258) niente muri fissi: il relitto è un corpo che si può spingere */}}
        W.y=NW.H(W.x,W.z);M.position.set(W.x,W.y+0.02,W.z);M.rotation.y=W.yaw;
        if(!W.fire)hazards(W.ud,(simT*1.5)%1<0.5);if(W.ud.tailM)W.ud.tailM.emissiveIntensity=night?0.8:0.1;
        // vapore dal radiatore che si spegne piano
        if(W.part==='front'&&!W.fire&&W.steam>0.05&&W.t<150&&Math.random()<dt*W.steam*9*(1-W.t/150)){const L=W.T.L/2-0.5;SMOKE.emit(W.x+fx*L+(Math.random()-0.5)*0.5,W.y+(W.T.hb||0.9)+0.1,W.z+fz*L+(Math.random()-0.5)*0.5,(Math.random()-0.5)*0.3,0.55+Math.random()*0.4,(Math.random()-0.5)*0.3,2.2+Math.random(),0.35,1.6,0.32,0.86);}
        if(W.fireIn!=null&&W.phase==='still'){W.fireIn-=dt;if(W.part==='front'&&Math.random()<dt*6)SMOKE.emit(W.x+fx*(W.T.L/2-0.6),W.y+(W.T.hb||0.9),W.z+fz*(W.T.L/2-0.6),0,0.7,0,2.5,0.4,1.8,0.4,0.35);if(W.fireIn<=0)ignite(W);}
        if(W.fire){const F=W.fire;F.t+=dt;const grow=Math.min(1,F.t/18),spread=Math.min(1,F.t/55),L=W.T.L,H=(W.T.hb||0.9);
          F.sp.forEach((o,k)=>{const u=W.part==='front'?0.5-o.u*(0.25+0.75*spread):o.u-0.5,x=W.x+fx*u*L*0.85+(-fz)*o.v*W.T.W*0.7,z=W.z+fz*u*L*0.85+fx*o.v*W.T.W*0.7,fl=0.75+0.25*Math.sin(simT*11+o.ph)+0.15*Math.sin(simT*23+o.ph*2),sc=(0.5+1.6*grow*(k<3||spread>k/8?1:0.2))*fl;
            o.s.position.set(x,W.y+H*0.7+sc*0.45,z);o.s.scale.set(sc*0.9,sc*1.3,1);o.s.material.opacity=Math.min(1,grow*1.4)*(0.75+0.25*fl);});
          F.gl.position.set(W.x,W.y+0.05,W.z);const gs=(2+3*grow)*(0.9+0.1*Math.sin(simT*9));F.gl.scale.set(gs*1.6,1,gs);F.gl.material.opacity=0.35+0.15*Math.sin(simT*13);
          if(Math.random()<dt*(6+16*grow)){const u=(Math.random()-0.5)*L*(0.3+0.6*spread);SMOKE.emit(W.x+fx*u,W.y+H+0.6,W.z+fz*u,0.25+(Math.random()-0.5)*0.4,1.6+Math.random()*1.2,(Math.random()-0.5)*0.4,4+Math.random()*2.5,0.9,4.2,0.55,0.1+Math.random()*0.08);}
          // la carrozzeria brucia: diventa nera piano piano
          if(F.t<90)W.mats.forEach(m=>{if(m.color&&!(m.emissiveIntensity>0.05))m.color.lerp(_burnt,dt*0.012*(0.4+spread));});
          if(F.t>200){F.sp.forEach(o=>o.s.material.opacity*=0.98);}}
        // gli autisti scendono: uno telefona, l'altro discute; con l'incendio si allontanano
        if(W.t>2.5&&!W.ppl.length&&W.phase!=='slide')addPeople(W);
        for(const Pp of W.ppl){const m=Pp.m,dx=Pp.tx-m.position.x,dz=Pp.tz-m.position.z,d=Math.hypot(dx,dz);let mv=0;
          if(d>0.15){const v=(W.fire?2.2:1.1)*dt;m.position.x+=dx/d*Math.min(d,v);m.position.z+=dz/d*Math.min(d,v);m.rotation.y=Math.atan2(-dz,dx);mv=1;Pp.ph+=dt*6;}
          else{const o=W.mate&&W.mate.ppl[0]&&W.mate.ppl[0]!==Pp?W.mate.ppl[0].m.position:{x:W.x,z:W.z};m.rotation.y=Math.atan2(-(o.z-m.position.z),o.x-m.position.x);if(Pp.angry>0)Pp.angry-=dt;}
          m.position.y=NW.H(m.position.x,m.position.z);animP(m,Pp.ph,mv,mv?null:(Pp.angry>0?null:Pp.act),Pp.angry>0&&!mv);}
        const far=Math.hypot(W.x-pl.x,W.z-pl.z);
        if((W.t>(W.fire?320:220)&&!camSees(W.x,W.z,220))||far>950){scene.remove(M);W.objs.forEach(o=>scene.remove(o));W.ppl.forEach(Pp=>scene.remove(Pp.m));if(W.dyn)remDyn(W.dyn);WRECKS.splice(i,1);}}}
    const _burnt=new THREE.Color(0x141110);
    // (v218) aloni delle luci del traffico: un solo disegno per tutti (punti luminosi), così di notte fari, stop e frecce si vedono anche da lontano
    const TGN=72*8,TGP=new Float32Array(TGN*3),TGC=new Float32Array(TGN*3),TGG=new THREE.BufferGeometry();TGG.setAttribute('position',new THREE.BufferAttribute(TGP,3));TGG.setAttribute('color',new THREE.BufferAttribute(TGC,3));TGG.setDrawRange(0,0);
    const TGT=(()=>{const cv=document.createElement('canvas');cv.width=cv.height=64;const g=cv.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(0.18,'rgba(255,255,255,0.85)');gr.addColorStop(0.45,'rgba(255,255,255,0.25)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(cv);})();
    const TGM=new THREE.PointsMaterial({size:0.9,map:TGT,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true,fog:true});const TGL=new THREE.Points(TGG,TGM);TGL.frustumCulled=false;TGL.renderOrder=3;scene.add(TGL);
    function glow(){let n=0;const put=(x,y,z,r,g,b)=>{if(n>=TGN)return;TGP[n*3]=x;TGP[n*3+1]=y;TGP[n*3+2]=z;TGC[n*3]=r;TGC[n*3+1]=g;TGC[n*3+2]=b;n++;};
      for(const c of list){const M=c.mesh;if(!M.visible)continue;const p=M.position;if(Math.abs(p.x-pl.x)>700||Math.abs(p.z-pl.z)>700)continue;const ud=M.userData,y=M.rotation.y,fx=Math.cos(y),fz=-Math.sin(y),rx=-fz,rz=fx,L=((c.T&&c.T.L)||4.2)*0.49,W=((c.T&&c.T.W)||1.75)*0.36,big=c.T&&c.T.L>7;
        const hy=p.y+(big?0.95:0.62),ty=p.y+(big?1.0:0.82);
        if(c.dark){for(const sd of[-1,1])put(p.x+fx*L+rx*W*sd,hy,p.z+fz*L+rz*W*sd,1.0,0.92,0.72);}
        const tk=c.brkL?1.0:c.dark?0.4:0;if(tk>0)for(const sd of[-1,1])put(p.x-fx*L+rx*W*sd,ty,p.z-fz*L+rz*W*sd,tk,0.05*tk,0.03*tk);
        for(const[mm,sd]of[[ud.indL,-1],[ud.indR,1]]){if(mm&&mm.emissiveIntensity>1){const k=c.dark?1:0.7;put(p.x+fx*L*1.01+rx*(W+0.12)*sd,hy,p.z+fz*L*1.01+rz*(W+0.12)*sd,k,0.45*k,0);put(p.x-fx*L*1.01+rx*(W+0.12)*sd,ty,p.z-fz*L*1.01+rz*(W+0.12)*sd,k,0.45*k,0);}}}
      TGG.setDrawRange(0,n);if(n){TGG.attributes.position.needsUpdate=true;TGG.attributes.color.needsUpdate=true;}TGM.size=NIGHT||DAYLV<0.35?1.1:0.75;}
    // (v219) fasci dei fari sull'asfalto: chiazze di luce calda davanti alle auto vicine, di notte (un solo disegno per tutte)
    const BMN=40,BMG=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2).translate(0.5,0,0),BMT=(()=>{const cv=document.createElement('canvas');cv.width=128;cv.height=64;const g=cv.getContext('2d');const im=g.createImageData(128,64);
        for(let y=0;y<64;y++)for(let x=0;x<128;x++){const u=x/127,v=(y-31.5)/31.5,w=0.35+0.65*u,lat=Math.max(0,1-Math.abs(v)/w),a=Math.pow(lat,1.6)*Math.min(1,u*6)*Math.pow(1-u,1.4);const o=(y*128+x)*4;im.data[o]=255;im.data[o+1]=236;im.data[o+2]=196;im.data[o+3]=Math.round(a*255);}
        g.putImageData(im,0,0);const t=new THREE.CanvasTexture(cv);return t;})(),
      BMM=new THREE.MeshBasicMaterial({map:BMT,transparent:true,opacity:0.32,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-4,fog:true}),BMI=new THREE.InstancedMesh(BMG,BMM,BMN);BMI.count=0;BMI.frustumCulled=false;scene.add(BMI);
    const _bm=new THREE.Matrix4(),_bq=new THREE.Quaternion(),_bv=new THREE.Vector3(),_bs=new THREE.Vector3(),_by=new THREE.Vector3(0,1,0);
    function beams(){let n=0;const dark=NIGHT||DAYLV<0.3;if(dark)for(const c of list.concat(LOTM.pk)){if(n>=BMN)break;const M=c.mesh;if(!M.visible||!c.dark&&!c.parked)continue;if(c.parked)continue;const p=M.position;if(Math.abs(p.x-pl.x)>160||Math.abs(p.z-pl.z)>160)continue;
        const y=M.rotation.y,L=((c.T&&c.T.L)||4.2)*0.48,fx=Math.cos(y),fz=-Math.sin(y),len=c.T&&c.T.L>7?16:13;_bq.setFromAxisAngle(_by,y);_bm.compose(_bv.set(p.x+fx*L,p.y+0.06,p.z+fz*L),_bq,_bs.set(len,1,(c.T&&c.T.W||1.75)*1.9));BMI.setMatrixAt(n++,_bm);}
      BMI.count=n;if(n)BMI.instanceMatrix.needsUpdate=true;}
    // (v219) auto che escono dai parcheggi e ci entrano: dallo stallo alla strada (e viceversa) lungo una curva, con la freccia
    const LOTM={L:null,pk:[],used:new Set(),t:5,
      lots(){if(this.L)return this.L;this.L=[];NW.J.areas.forEach(([k,r],ai)=>{if(k!==3)return;let x=0,z=0;const n=r.length/2;for(let q=0;q<n;q++){x+=r[q*2];z+=r[q*2+1];}this.L.push({ai,x:x/n,z:z/n,r,S:null});});return this.L;},
      free(Lt){if(!Lt.S){const S=lotStalls(Lt.r),ai=Lt.ai,rnd=k=>hsh(ai*131+k,ai*7+3),big=S.length>24;const mine=S.reduce((b,q,k)=>{const d=Math.min(...NW.J.starts.map(t=>Math.hypot(t[1]-q.x,t[2]-q.z)));return d<b[0]?[d,k]:b;},[1e9,-1]);Lt.S=S.map((q,k)=>({q,k,free:rnd(k)>=0.62*LIGK&&!(big&&rnd(k+11)<0.13)&&!(k===mine[1]&&mine[0]<40)}));}
        const F=Lt.S.filter(o=>o.free&&!this.used.has(Lt.ai+':'+o.k));return F.length?F[(Math.random()*F.length)|0]:null;},
      road(x,z){const yh0=NW.yh;NW.yh=NaN;const c=NW.near(x,z,45).filter(o=>o.R.c>=3&&o.R.c<=7&&!o.R.priv&&!o.R.b&&!o.R.t).sort((a,b)=>a.d-b.d)[0];NW.yh=yh0;return c||null;},
      // esce: si parte dallo stallo, muso verso la strada
      out(Lt){const st=this.free(Lt);if(!st)return;const o=this.road(st.q.x,st.q.z);if(!o)return;if(!byRi){byRi=new Map();E.forEach((e,k)=>{if(!byRi.has(e.ri))byRi.set(e.ri,[]);byRi.get(e.ri).push(k);});}
        const R=o.R,ek=(byRi.get(NW.roads.indexOf(R))||[]).find(k=>E[k].i0<=o.i&&o.i<E[k].i1);if(ek==null)return;const e=E[ek],s0=Math.max(3,Math.min(e.len-3,R.cum[o.i]-R.cum[e.i0]+(o.t||0)*(R.cum[o.i+1]-R.cum[o.i])));
        const dir=R.o?0:(Math.random()<0.5?0:1),s=dir?e.len-s0:s0,k=ek*2+dir,l=onE.get(k);if(l&&l.some(c=>Math.abs(c.s-s)<16))return;if(list.some(c=>c.lotMove&&c.lotMove.k===k&&Math.abs(c.lotMove.s-s)<16))return;
        const c=makeOne(false);if(!c)return;c.lane=0;c.wait=0;c.nk=null;c.pk=null;c.lofs=laneOff(R,c);const B=roadPos(e,dir,s,c.lofs),q=st.q,ab=Math.hypot(B.x-q.x,B.z-q.z);if(ab>42||ab<4){c.mesh.visible=false;pool.push(c);return;}
        let ax=q.fx,az=q.fz;if(ax*(B.x-q.x)+az*(B.z-q.z)<0){ax=-ax;az=-az;}const A={x:q.x,z:q.z,h:gH(q.x,q.z),dx:ax,dz:az};
        c.lotMove={A,B,u:0,len:ab*1.35,io:'out',k,s,side:Math.sign(ax*B.dz-az*B.dx)||1,key:Lt.ai+':'+st.k};c.v=2.4;c.yaw=Math.atan2(-az,ax);c.mesh.visible=true;c.mesh.position.set(A.x,A.h+0.02,A.z);c.mesh.rotation.y=c.yaw;list.push(c);cars.push(c);},
      // entra: un'auto che passa accanto a un parcheggio con posto libero rallenta, mette la freccia e va a parcheggiare
      into(c,Lt){const st=this.free(Lt);if(!st)return false;const q=st.q,p=c.mesh.position,d=Math.hypot(q.x-p.x,q.z-p.z);if(d>40||d<6)return false;const A={x:p.x,z:p.z,h:p.y,dx:c.dx||1,dz:c.dz||0};
        if(A.dx*(q.x-p.x)+A.dz*(q.z-p.z)<d*0.25)return false;let bx=q.fx,bz=q.fz;if(bx*(q.x-p.x)+bz*(q.z-p.z)<0){bx=-bx;bz=-bz;}const B={x:q.x,z:q.z,h:gH(q.x,q.z),dx:bx,dz:bz};
        unplace(c);this.used.add(Lt.ai+':'+st.k);c.lotMove={A,B,u:0,len:d*1.35,io:'in',side:Math.sign(A.dx*(q.z-p.z)-A.dz*(q.x-p.x))>0?1:-1,key:Lt.ai+':'+st.k};c.v=Math.min(c.v,4);return true;},
      move(c,dt){const m=c.lotMove;c.dark=NIGHT||DAYLV<0.35||WX==='fog'||RK>0.5;c.brkL=m.io==='in';c.v=m.io==='in'?Math.max(1.6,Math.min(c.v-dt*1.5,1.6+(1-m.u)*5)):Math.min(3.4,c.v+dt*0.8);m.u+=c.v*dt/m.len;const P=arcPos(m.A,m.B,Math.min(1,m.u));
        c.dx=P.dx;c.dz=P.dz;c.mesh.position.set(P.x,(m.u<1?P.h:m.B.h)+0.02,P.z);const ty=Math.atan2(-P.dz,P.dx);let dy=Math.atan2(Math.sin(ty-(c.yaw??ty)),Math.cos(ty-(c.yaw??ty)));c.yaw=(c.yaw??ty)+dy*Math.min(1,dt*4);c.mesh.rotation.y=c.yaw;
        const ud=c.mesh.userData,on=((simT*1.5)%1)<0.5;if(ud.indL){ud.indL.emissiveIntensity=on&&m.side<0?3:0;ud.indR.emissiveIntensity=on&&m.side>0?3:0;}c.a=m.io==='in'?-1.5:0.5;
        if(m.u>=1){if(ud.indL){ud.indL.emissiveIntensity=0;ud.indR.emissiveIntensity=0;}if(m.io==='out'){c.lotMove=null;place(c,m.k,m.s);c.v=2.6;}else{c.lotMove=null;c.parked=true;c.v=0;c.pkT=0;const i=list.indexOf(c);if(i>=0)list.splice(i,1);this.pk.push(c);if(ud.headM)ud.headM.emissiveIntensity=0.15;if(ud.tailM)ud.tailM.emissiveIntensity=0.12;}}},
      tick(dt){if(ULTRA||target()<=0)return;for(let i=this.pk.length-1;i>=0;i--){const c=this.pk[i],p=c.mesh.position;c.pkT+=dt;if(Math.abs(p.x-pl.x)+Math.abs(p.z-pl.z)>320||c.pkT>240&&!camSees(p.x,p.z,120)){this.pk.splice(i,1);this.used.delete(c.lotKey);c.parked=false;despawn(c);}}
        this.t-=dt;if(this.t>0)return;this.t=6+Math.random()*6;const near=this.lots().filter(Lt=>{const d=Math.hypot(Lt.x-pl.x,Lt.z-pl.z);return d>40&&d<320;});if(!near.length)return;
        if(Math.random()<0.55)this.out(near[(Math.random()*near.length)|0]);
        if(Math.random()<0.45){for(const c of list){if(c.lotMove||c.em||c.bs||c.dbl||!c.T||c.T.L>6||c.v<2)continue;const p=c.mesh.position;const Lt=near.find(L2=>Math.abs(L2.x-p.x)<60&&Math.abs(L2.z-p.z)<60);if(Lt&&this.into(c,Lt)){c.lotKey=c.lotMove.key;break;}}}}};
    window.__lotm=LOTM;
    function step(dt){emTick(dt);
      ZB.upd();try{JM.upd();SGM.upd();}catch(e){}wreckStep(dt);
      crashT-=dt;if(crashT<=0)crashT=tryCrash()?150+Math.random()*210:12;
      dblT-=dt;if(dblT<=0){dblT=40+Math.random()*60;tryDbl();}
      spT-=dt;if(spT<=0){spT=0.18;const def=target()-list.length;for(let n=0;n<(def>10?8:def>0?1:0);n++)spawnNear(def>10);}
      for(let i=list.length-1;i>=0;i--){const c=list[i],p=c.mesh.position;if(Math.abs(p.x-pl.x)+Math.abs(p.z-pl.z)>780||list.length>target()+12)despawn(c);}
      // abbaglianti: chi è davanti sulla stessa carreggiata a due corsie si sposta a destra
      if(pl.flash){const fx=Math.cos(pl.h),fz=-Math.sin(pl.h);for(const c of list){const p=c.mesh.position,dx=p.x-pl.x,dz=p.z-pl.z,al=dx*fx+dz*fz,lt=Math.abs(-dx*fz+dz*fx);if(al>3&&al<70&&lt<3.5&&(c.dx*fx+c.dz*fz)>0.8){const R=NW.roads[E[c.k>>1].ri];if(R.o&&R.w>=9)c.lane=1;}}}
      const despQ=[];
      LOTM.tick(dt);
      for(const c of list){if(c.lotMove){LOTM.move(c,dt);continue;}const e=E[c.k>>1],R=NW.roads[e.ri],L=e.len,dir=c.k&1,urb=NW.cityAt(c.mesh.position.x,c.mesh.position.z);
        // carattere dell'autista: chi va un po' più forte, chi tiene più distanza, chi parte in ritardo al verde
        c.honkCd=(c.honkCd||0)-dt;
        if(c.vk==null){c.vk=0.9+Math.random()*0.22;c.react=0.35+Math.random()*Math.random()*2.2;c.hw=0.85+Math.random()*0.45;c.rt=0;c.stuckT=0;}
        let v0=v0of(R,c.mesh.position.x,c.mesh.position.z,urb)*(c.T.truck?0.85:1)*c.vk,red=false,lead=null,gapP=1e9;const D=c.distract;
        if(D&&(!list.includes(D.o)||(D.o.k!==c.k&&D.o.k!==c.nk)||(D.t-=dt)<0))c.distract=null;
        if(c.em)v0*=1.5;else if(EMN.length){for(const m of EMN){if(m.k===c.k&&m.s<c.s&&c.s-m.s<55){c.yld=simT+2.5;v0=Math.min(v0,3);}}}
        // capofila sullo stesso tratto
        let gap=1e9,vl=0;const l=onE.get(c.k)||[];for(const o of l){if(o===c)continue;const d=o.s-c.s;if(d>0&&d<gap&&(!R.o||R.w<9||o.lane===c.lane)){if(c.distract&&o===c.distract.o){if(d-(o.T.L+c.T.L)/2<0.15)crashQ.push([c,o]);continue;}gap=d-(o.T.L+c.T.L)/2;vl=o.v;lead=o;}}
        if(c.nk==null)c.nk=nextEdge(c);
        const rem=L-c.s;
        if(c.distract&&c.distract.o.k===c.nk&&rem+c.distract.o.s-(c.distract.o.T.L+c.T.L)/2<0.15)crashQ.push([c,c.distract.o]);
        if(gap>rem&&c.stuckT<15){const l2=onE.get(c.nk)||[];for(const o of l2){if(c.distract&&o===c.distract.o)continue;const d=rem+o.s;if(d<gap){gap=d-(o.T.L+c.T.L)/2;vl=o.v;}}}
        // (v218) curve lungo la strada (tornanti, curvoni): si guarda avanti e si rallenta quanto serve per restare sotto ~3 m/s² di accelerazione laterale
        {const la=Math.max(14,c.v*2.6),s1=Math.min(L,c.s+la*0.5),s2=Math.min(L,c.s+la);if(s2-c.s>6){const a0=roadPos(e,dir,c.s,0),a1=roadPos(e,dir,s1,0),a2=roadPos(e,dir,s2,0);
          const ang=Math.max(Math.acos(Math.max(-1,Math.min(1,a0.dx*a1.dx+a0.dz*a1.dz))),Math.acos(Math.max(-1,Math.min(1,a0.dx*a2.dx+a0.dz*a2.dz))));if(ang>0.08){const Rc=(s2-c.s)/ang;v0=Math.min(v0,Math.max(4.5,Math.sqrt(3.0*Rc)));}}}
        // curva all'incrocio
        if(rem<40){const e2=E[c.nk>>1],R2=NW.roads[e2.ri];if(R2!==R){const pa=roadPos(e,dir,Math.max(0,L-6),0),pb=roadPos(e2,c.nk&1,Math.min(6,e2.len),0),cs=pa.dx*pb.dx+pa.dz*pb.dz;if(cs<0.7)v0=Math.min(v0,4+(rem/40)*v0*0.6+(cs+1)*3);}}
        // (v223) passaggio a livello chiuso: ci si ferma davanti alle sbarre
        if(window.__lcGap){const g2=window.__lcGap(e,dir,c.s);if(g2<gap){gap=g2;vl=0;}}
        // incrocio occupato: precedenza a chi arriva prima
        const node=dir?e.a:e.b,TL=nodeTL.get(node);if(c.em){if(lead&&gap<28){c.emPass=1;gap=1e9;}else if(!lead||gap>40)c.emPass=0;}if(TL&&rem<32&&!c.em){const st=tlState(TL,tlGroup(TL,c.dx||0,c.dz||0));if(st==='R'||(st==='Y'&&rem>7)){gap=Math.min(gap,rem-(cwEnd(c,dir)?9.2:6));vl=0;red=true;}}
        else if(rem<12&&R.c>1&&!c.em&&!MINOR.has(c.k)){const lk=lock.get(node);if(lk&&lk.c!==c&&simT-lk.t<4&&list.includes(lk.c)&&(lk.c.stuckT||0)<4&&c.stuckT<10){gap=Math.min(gap,rem-3);vl=0;c.wait+=dt;}else if(c.stuckT<4||!lk||lk.c===c)lock.set(node,{c,t:simT});}
        // dalla strada minore: STOP (fermarsi del tutto) o dare precedenza a chi arriva sulla principale, giocatore compreso
        else if(rem<36&&R.c>1&&!c.em&&MINOR.has(c.k)&&(c.stuckT||0)<12){const sg=MINOR.get(c.k),hold=rem>9?rem-6.5:rem-3;let busy=false;
          for(const k2 of INCK.get(node)||[]){if(k2===c.k||MINOR.has(k2))continue;const l2=onE.get(k2);if(!l2)continue;const L2=E[k2>>1].len;for(const o of l2){const r2=L2-o.s;if(r2>-3&&r2<Math.max(12,o.v*3.6+8)&&o.v>0.4){busy=true;break;}}if(busy)break;}
          if(!busy&&pl.vx>1){const fx=Math.cos(pl.h),fz=-Math.sin(pl.h),ax=NX[node]-pl.x,az=NZ[node]-pl.z,d=Math.hypot(ax,az);if(d<Math.max(12,pl.vx*3.6+8)&&ax*fx+az*fz>0)busy=true;}
          const needStop=sg==='stop'&&!(c.stopN===node&&simT-c.stopT<10);if(needStop&&c.v<0.35&&rem<11){c.stopN=node;c.stopT=simT;}
          if((busy&&rem<16)||(needStop&&!(c.stopN===node&&simT-c.stopT<10))){gap=Math.min(gap,Math.max(0.5,hold));vl=0;c.wait+=dt;}
          else if(rem<12){const lk=lock.get(node);if(lk&&lk.c!==c&&simT-lk.t<4&&list.includes(lk.c)&&(lk.c.stuckT||0)<4&&c.stuckT<10){gap=Math.min(gap,rem-3);vl=0;c.wait+=dt;}else if(c.stuckT<4||!lk||lk.c===c)lock.set(node,{c,t:simT});}}
        // l'auto del giocatore davanti
        {const fx=c.dx||1,fz=c.dz||0,dx=pl.x-p0(c).x,dz=pl.z-p0(c).z,al=dx*fx+dz*fz,lt=Math.abs(-dx*fz+dz*fx);if(al>0&&al<45&&lt<2.6){gapP=al-((pl.T?pl.T.L:4.3)+c.T.L)/2;gap=Math.min(gap,gapP);vl=Math.max(0,pl.vx);}}
        // (v251) reazioni al giocatore: clacson se resti fermo al verde davanti; frenata e clacson se gli tagli la strada; in autostrada chi è sulla corsia di sorpasso si sposta se arrivi forte
        if(gapP<9&&c.v<0.3&&Math.abs(pl.vx)<0.4&&!red&&!(c.hold>0)){c.plW=(c.plW||0)+dt;if(c.plW>2.8+c.react&&c.honkCd<=0){aiHonk(c,0.35);c.plW=0.5;}}else c.plW=0;
        if(gapP>-1&&gapP<5&&c.v>6&&c.v-Math.max(0,pl.vx)>3&&!(c.cutT>simT)){c.cutT=simT+6;c.brk=0.7;if(c.honkCd<=0)aiHonk(c,0.6);}
        if(R.o&&R.w>=9&&c.lane===0&&!(c.lcT>0)&&pl.vx>c.v+4){const fx=c.dx||1,fz=c.dz||0,dx=pl.x-p0(c).x,dz=pl.z-p0(c).z,al=dx*fx+dz*fz,lt=Math.abs(-dx*fz+dz*fx);if(al<-6&&al>-90&&lt<2.2){const nl=nLanes(R);if(nl>1){let free=true;for(const o of l){if(o!==c&&o.lane===1&&o.s>c.s-12&&o.s<c.s+20){free=false;break;}}if(free){c.lcSide=1;c.lane=1;c.lcT=4.5;}}}}
        // strisce pedonali: ci si ferma per chi attraversa (e per chi aspetta, se c'è spazio per frenare)
        {const chk=(k,base)=>{const cl=CWE.get(k>>1);if(!cl)return;for(const w of cl){const cs=(k&1)?E[k>>1].len-w.s:w.s,d=base+cs-c.s-c.T.L/2;if(d<0.5||d>38)continue;const cl2=((k&1)?-1:1)*(c.lofs||0),occ=simT-w.occT<0.3&&cl2>w.occA-3&&cl2<w.occB+3,wt=simT-w.waitT<0.3;if(occ||(wt&&d>c.v*c.v/7+3)){gap=Math.min(gap,d-1.6);vl=0;}}};
          chk(c.k,0);if(rem<38&&c.nk!=null)chk(c.nk,rem);}
        // incidenti a bordo strada: si rallenta per guardare, e se un rottame occupa la corsia ci si ferma
        for(const W of WRECKS){const fx=c.dx||1,fz=c.dz||0,dx=W.x-p0(c).x,dz=W.z-p0(c).z,al=dx*fx+dz*fz,lt=Math.abs(-dx*fz+dz*fx);
          if(al>0&&al<40&&lt<(W.T.W+c.T.W)/2+0.2){gap=Math.min(gap,al-(W.T.L+c.T.L)/2-1.2);vl=0;}if(al>-8&&al<70&&lt<16)v0=Math.min(v0,W.fire?4:6);}
        // doppia fila: frecce d'emergenza, chi è dietro aspetta (e suona)
        if(c.dbl){const B=c.dbl;if(B.st===0){v0=Math.min(v0,c.v);if(c.v<0.25)B.st=1;}else{B.t-=dt;gap=Math.min(gap,0.1);if(B.t<=0){c.dbl=null;hazards(c.mesh.userData,false);}}if(c.dbl)hazards(c.mesh.userData,(simT*1.5)%1<0.5);}
        if(lead&&c.v<0.3&&lead.v<0.3&&gap<7&&c.honkCd<=0&&((lead.dbl&&lead.dbl.st===1&&c.stuckT>4)||(lead.rt>1.5&&lead.rt<lead.react&&!red))&&Math.random()<dt*0.8)aiHonk(c,0.25);
        // autobus: si accosta alla fermata sul proprio lato, apre le porte, poi riparte con la freccia a sinistra
        if(c.T.bus&&!c.kn){const cu=R.cum[e.i0]+(dir?L-c.s:c.s),px=c.mesh.position.x,pz=c.mesh.position.z;
          if(!c.bs){const A=NW.BST&&NW.BST.get(e.ri);if(A)for(const st of A){const d=(dir?cu-st.s:st.s-cu)-c.T.L*0.3;if(d<4||d>60||st===c.lastSt)continue;if((c.dx||1)*(st.z-pz)-(c.dz||0)*(st.x-px)>0){c.bs={st,ph:0,t:7+Math.random()*6,ri:e.ri,dir,to:40};break;}}}
          if(c.bs&&(c.bs.ri!==e.ri||c.bs.dir!==dir||(c.bs.ph===0&&(c.bs.to-=dt)<0))){c.lastSt=c.bs.st;c.bs=null;}
          if(c.bs){const B=c.bs,d=(dir?cu-B.st.s:B.st.s-cu)-c.T.L*0.3;
            if(B.ph===0){if(d<-6){c.bs=null;}else{gap=Math.min(gap,d+2.6);vl=0;v0=Math.min(v0,d<40?6:v0);if(c.v<0.3&&d<4)B.ph=1;}}
            else if(B.ph===1){gap=Math.min(gap,0.1);if(!B.pax){B.pax=1;BUSPAX.stop(B.st,c);}B.t-=dt;if(B.t<=0){B.ph=2;B.t=2.2;}}
            else{B.t-=dt;if(B.t>0.8)gap=Math.min(gap,0.1);if(B.t<=0){c.lastSt=B.st;c.bs=null;}}}
          const tgt=c.bs&&(c.bs.ph>0||((dir?cu-c.bs.st.s:c.bs.st.s-cu)<35))&&c.bs.ph<2?Math.max(0,R.w/2-(c.lofs||0)-1.45):0;c.bo=(c.bo||0)+(tgt-(c.bo||0))*Math.min(1,dt*0.9);v0*=0.85;}
        // frecce: prima di svoltare all'incrocio e quando si cambia corsia; sorpasso sulle strade con due corsie per senso
        if(c.turnT>0)c.turnT-=dt;if(c.lcT>0)c.lcT-=dt;
        if(c.nk!=null&&rem<45&&c.turnSide==null){const en=E[c.nk>>1],a1=roadPos(e,dir,Math.max(0,L-3),0),b1=roadPos(en,c.nk&1,Math.min(3,en.len),0),cr=a1.dx*b1.dz-a1.dz*b1.dx,dp=a1.dx*b1.dx+a1.dz*b1.dz;c.turnSide=dp<0.88?(cr<0?-1:1):0;}
        if(R.o&&R.w>=9&&R.ref!=='CV'&&lead&&gap<28&&lead.v<v0*0.8&&c.v>3&&!(c.lcT>0)&&!c.dbl&&!c.distract&&rem>30){const nl=nLanes(R),tl=c.lane>0?c.lane-1:(nl>1?1:0);let free=true;for(const o of l){if(o!==c&&o.lane===tl&&o.s>c.s-14&&o.s<c.s+26){free=false;break;}}if(free){c.lcSide=tl>c.lane?1:-1;c.lane=tl;c.lcT=4.5;}}
        {const ud=c.mesh.userData;if(ud.doors&&(c.bs||ud.doorOpen))ud.doors(!!(c.bs&&c.bs.ph===1&&c.bs.t>0.6),dt);}
        {const ud=c.mesh.userData;if(ud.indL&&!c.dbl){const side=c.bs?(c.bs.ph===2?-1:c.bs.ph===1?0:1):c.lcT>2?c.lcSide:c.turnT>0?c.turnSideP:(c.turnSide&&rem<45?c.turnSide:0),on=!!side&&((simT*1.5+(c.k%7)*0.13)%1<0.5);ud.indL.emissiveIntensity=on&&side<0?3:0;ud.indR.emissiveIntensity=on&&side>0?3:0;}}
        {const ud=c.mesh.userData,dark=NIGHT||DAYLV<0.35||WX==='fog'||RK>0.5;c.dark=dark;c.brkL=(c.a<-1.1&&c.v>0.3)||(c.v<0.3&&(red||c.hold>0));if(ud.headM){const v=dark?2.8:0.15;if(ud.headM.emissiveIntensity!==v)ud.headM.emissiveIntensity=v;}if(ud.tailM){const v=c.brkL?2.8:dark?1.0:0.12;if(ud.tailM.emissiveIntensity!==v)ud.tailM.emissiveIntensity=v;}}   /* (v218) fari, luci di posizione e stop del traffico */
        // mai fermi per sempre: dopo un po' si ignorano le precedenze bloccate; se nessuno guarda l'auto sparisce, altrimenti passa piano
        if(c.stuckT>18){gap=gapP;vl=0;v0=Math.min(v0,3.5);}   /* (v268) prima 45 s: le colonne agli incroci restavano ferme troppo a lungo */
        if(c.distract){const D2=c.distract,gd=(D2.o.k===c.k?D2.o.s-c.s:rem+D2.o.s)-(D2.o.T.L+c.T.L)/2;if(gd<45&&!D2.bk&&D2.o.v>3){D2.bk=1;D2.o.brk=1.3+Math.random()*1.2;}gap=1e9;v0=Math.max(v0,c.v+2,12);}
        if(EVT.acc){const ex=EVT.acc.x-p0(c).x,ez=EVT.acc.z-p0(c).z,ed=Math.abs(ex)+Math.abs(ez);if(ed<320)v0=Math.min(v0,3.5+ed*0.035);}
        if(c.hold>0){c.hold-=dt;}
        // (v251) ogni mezzo accelera e frena a modo suo: camion e autobus partono piano, i furgoni un po' meno, le auto secondo l'autista; qualcuno frena tardi e forte
        if(c.am==null){const T=c.T||{};c.am=T.bus?0.75:T.truck?0.8:T.van?1.2:(1.25+Math.random()*0.75)*(c.vk>1.05?1.15:1);c.bc=T.bus||T.truck?1.7:T.van?2.1:2.2+Math.random()*0.8;c.late=!T.bus&&!T.truck&&Math.random()<0.1;if(c.late){c.hw*=0.75;c.bc=3.6;}}
        const ss=(2.2+c.v*1.3)*c.hw+c.v*(c.v-vl)/(2*Math.sqrt(c.am*c.bc)),g=Math.max(0.3,gap);let a=c.am*(1-Math.pow(c.v/Math.max(1,v0),4)-Math.pow(ss/g,2));a=Math.max(-8,Math.min(c.am*1.35,a));if(c.hold>0)a=Math.min(a,-3);if(c.brk>0){c.brk-=dt;a=Math.min(a,-6.5);}if(c.distract)a=Math.max(a,0.3);
        if(c.v<0.3&&a>0.3){c.rt+=dt;if(c.rt<c.react)a=0;}else if(c.v>1)c.rt=0;
        if(c.v<0.3&&!red&&!(c.hold>0)&&!c.kn&&!c.dbl&&!(lead&&(lead.dbl||lead.bs))&&!c.bs&&gapP>40)c.stuckT+=dt;else if(c.v>1.5)c.stuckT=0;else if(c.v>=0.3)c.stuckT=Math.max(0,c.stuckT-dt*2);
        if(c.stuckT>25&&!camSees(p0(c).x,p0(c).z,150)&&Math.hypot(p0(c).x-pl.x,p0(c).z-pl.z)>45)despQ.push(c);
        if(a<-5.5&&c.v>7)aiSqueal(c);   // (v251) frenata forte: stridio
        c.v=Math.max(0,c.v+a*dt);if(gap<0.5||!isFinite(c.v))c.v=0;c.a=a;c.s+=c.v*dt;
        if(c.s>=L){unplace(c);const ns=c.s-L,nk=c.nk;c.nk=null;if(lock.get(node)&&lock.get(node).c===c)lock.delete(node);c.pr=turnR(e,dir,E[nk>>1],nk&1);c.pk=c.pr>0?c.k:null;c.plofs=c.lofs;place(c,nk,ns);c.turnSideP=c.turnSide;c.turnT=c.turnSide?1.6:0;c.turnSide=null;
          const R2=NW.roads[E[nk>>1].ri],n2=nLanes(R2);if(n2<2)c.lane=0;else if(nLanes(R)<2)c.lane=n2-1;else c.lane=Math.min(c.lane,n2-1);}
        const e2=E[c.k>>1],R2=NW.roads[e2.ri],lt=laneOff(R2,c);c.lofs=c.lofs==null?lt:c.lofs+(lt-c.lofs)*Math.min(1,dt*1.3);let q=null;
        // curve raccordate: negli ultimi/primi metri di ogni tratto l'auto segue un arco (curva di Hermite) invece di girare a 90°
        if(c.pk!=null&&c.s<c.pr){const ep=E[c.pk>>1],A=roadPos(ep,c.pk&1,ep.len-c.pr,c.plofs),B=roadPos(e2,c.k&1,c.pr,c.lofs);q=arcPos(A,B,(c.pr+c.s)/(2*c.pr));}
        else{c.pk=null;if(c.nk!=null){const en=E[c.nk>>1],r=turnR(e2,c.k&1,en,c.nk&1),rm=e2.len-c.s;if(r>0&&rm<r){const A=roadPos(e2,c.k&1,e2.len-r,c.lofs),B=roadPos(en,c.nk&1,r,laneOff(NW.roads[en.ri],c));q=arcPos(A,B,(r-rm)/(2*r));}}}
        if(!q)q=roadPos(e2,c.k&1,c.s,(c.bo||0)+c.lofs+(c.dbl?Math.min(0.8,(c.dblO=(c.dblO||0)+dt*0.5)):(c.dblO=Math.max(0,(c.dblO||0)-dt*0.5))));c.dx=q.dx;c.dz=q.dz;
        // (v251) traiettoria umana: l'auto non sta mai esattamente al centro (ondeggia piano di qualche decina di cm), in curva taglia verso l'interno; camion e autobus allargano
        {const T=c.T||{},big=T.bus||T.truck,wa=c.wa??(c.wa=Math.random()*6.28),ww=c.ww??(c.ww=0.08+Math.random()*0.07),amp=(big?0.12:0.28)*Math.min(1,(c.v||0)/6)*(c.dbl||c.bs||c.lotMove?0:1);
          const yr=c.yr||0,cutT=Math.max(-0.7,Math.min(0.7,(big?-0.05:0.045)*yr*(c.v||0)*Math.min(1,(c.v||0)/5))),off=amp*(Math.sin(simT*ww*6.28+wa)*0.7+Math.sin(simT*ww*2.3*6.28+wa*1.7)*0.3)+cutT;
          c.lo2=(c.lo2||0)+(off-(c.lo2||0))*Math.min(1,dt*1.5);q.x+=q.dz*c.lo2;q.z-=q.dx*c.lo2;}
        c.mesh.position.set(q.x,q.h+0.02,q.z);{const ty=Math.atan2(-q.dz,q.dx);if(c.yaw==null)c.yaw=ty;let dy=ty-c.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));const Lv=(c.T&&c.T.L)||4.2;const y0=c.yaw;if(Math.abs(dy)>1.3)c.yaw=ty;else c.yaw+=dy*Math.min(1,dt*Math.max(2.2,(c.v||0)*2.4/Lv+1.2));c.mesh.rotation.y=c.yaw;
          if(dt>0&&Math.abs(dy)<=1.3){const r=(c.yaw-y0)/dt;c.yr=(c.yr||0)+(r-(c.yr||0))*Math.min(1,dt*5);}else c.yr=0;}   /* (v218) niente scatti ai vertici della strada */
        // in salita e in discesa l'auto segue la pendenza (con un po' di inerzia)
        // vicino al giocatore l'auto poggia sul fondo vero (anche nelle curve raccordate e sui dossi): altezza e pendenza dal muso alla coda, niente auto sospese in discesa
        {let gp=Math.atan(Math.max(-0.3,Math.min(0.3,q.g||0)));const pp=c.mesh.position;if(Math.abs(pp.x-pl.x)<1200&&Math.abs(pp.z-pl.z)<1200){const hl=((c.T&&c.T.L)||4)*0.42;
          // v186: il fondo si cerca alla quota dell'auto stessa, non a quella del giocatore (prima, vicino a cavalcavia e carreggiate affiancate, prendeva la strada sbagliata: auto sospese o affondate)
          const yh0=NW.yh;NW.yh=q.h;const hf=NW.H(q.x+q.dx*hl,q.z+q.dz*hl),hb=NW.H(q.x-q.dx*hl,q.z-q.dz*hl);NW.yh=yh0;
          if(isFinite(hf)&&isFinite(hb)&&Math.abs(hf-hb)<2&&Math.abs((hf+hb)/2-q.h)<0.6){pp.y=(hf+hb)/2+0.02;gp=Math.atan2(hf-hb,2*hl);}}
          // ruote che girano (solo vicino al giocatore, dove si vedono)
          {const ud=c.mesh.userData;if(ud.glb&&ud.wheels&&Math.abs(pp.x-pl.x)+Math.abs(pp.z-pl.z)<160){const a=(c.v||0)*dt/((c.T&&c.T.wr)||0.31);for(const w of ud.wheels){const sp=w.children[0];if(sp&&sp.name==='WSPIN')sp.rotation.z-=a;}}}
          c.pit=(c.pit||0)+(gp-(c.pit||0))*Math.min(1,dt*6);
          // (v251) carrozzeria viva: molle e ammortizzatori (beccheggio in frenata e in partenza, rollio in curva), più morbidi su camion, autobus e furgoni; ruote anteriori che sterzano
          let bp=0,br=0;if(Math.abs(pp.x-pl.x)+Math.abs(pp.z-pl.z)<260&&dt>0){const T=c.T||{},soft=T.bus||T.truck?1.7:T.van?1.35:c.vk>1.06?0.75:1,w0=(T.bus||T.truck?5.5:7.5),ze=0.5,dtt=Math.min(dt,0.05);
            const tp=Math.max(-0.045,Math.min(0.03,(c.a||0)*0.0042*soft)),tr=Math.max(-0.07,Math.min(0.07,(c.yr||0)*(c.v||0)*0.0105*soft));
            c.bpv=(c.bpv||0)+(w0*w0*(tp-(c.bp||0))-2*ze*w0*(c.bpv||0))*dtt;c.bp=(c.bp||0)+c.bpv*dtt;c.brv=(c.brv||0)+(w0*w0*(tr-(c.br||0))-2*ze*w0*(c.brv||0))*dtt;c.br=(c.br||0)+c.brv*dtt;bp=c.bp;br=c.br;
            const ud=c.mesh.userData;if(ud.wheels&&ud.wheels.length>=2){const Lw=((T.L)||4.2)*0.62,st=(c.v||0)>0.4?Math.max(-0.55,Math.min(0.55,Math.atan(Lw*(c.yr||0)/Math.max(1.5,c.v)))):0;c.stA=(c.stA||0)+(st-(c.stA||0))*Math.min(1,dt*6);ud.wheels[0].rotation.y=ud.wheels[1].rotation.y=c.stA;}}
          else{c.bp=c.br=c.bpv=c.brv=0;}
          if(c.mesh.rotation.order!=='YZX')c.mesh.rotation.order='YZX';c.mesh.rotation.z=c.pit+bp;c.mesh.rotation.x=br;}knock(c,dt);}
      aiContacts(dt);exhTick(dt);
      despQ.forEach(c=>{if(list.includes(c))despawn(c);});while(crashQ.length){const[a,b]=crashQ.pop();crash(a,b);}
      glow();beams();
      tlUpdate();
      // pedoni sui marciapiedi delle città e dei paesi: uomini, donne, anziani, bambini per mano, cani al guinzaglio
      pT-=dt;const inTown=NW.cityAt(pl.x,pl.z),pTarget=inTown?Math.round((MOBILE?22:40)*Math.min(1.4,CFG.traf??1)*LIGK):0;
      const getM=kind=>{const L=pedPools[kind]||(pedPools[kind]=[]);let m=L.pop();if(!m){m=kind==='man'?makePed():kind==='dog'?makeDog():makeHuman(kind);m.userData.kind=kind;attachHi(m,kind);scene.add(m);}m.visible=true;m.rotation.set(0,0,0);return m;};
      const putM=m=>{m.visible=false;(pedPools[m.userData.kind]||(pedPools[m.userData.kind]=[])).push(m);};
      if(pT<=0){pT=0.25;for(let pn=0;pn<(pTarget-peds2.length>10?6:1);pn++)if(peds2.length<pTarget){const q=NW.near(pl.x+(Math.random()-0.5)*360,pl.z+(Math.random()-0.5)*360,40);const c2=q.filter(o=>o.R.c>=4&&o.R.c<=7&&!o.R.b&&!o.R.t);
          if(c2.length){const o=c2[(Math.random()*c2.length)|0],R=o.R,x=R.X[o.i],z=R.Z[o.i],d=Math.hypot(x-pl.x,z-pl.z);if(d>60&&d<230&&NW.cityAt(x,z)){
            const r=Math.random(),kind=r<0.3?'man':r<0.6?'woman':r<0.72?'oldw':r<0.82?'oldm':'child',m=getM(kind);
            const P={m,kind,R,c:R.cum[o.i]+(R.cum[o.i+1]-R.cum[o.i])*o.t,side:Math.random()<0.5?-1:1,dir:Math.random()<0.5?-1:1,v:(1.1+Math.random()*0.4)*(m.userData.speed||1),down:false,t:0,ph:Math.random()*6,lat:1.5,kids:[]};
            if(kind==='child'){P.v=1.25;}
            else if(Math.random()<0.22){const k=getM('child'),C={m:k,kind:'child',lead:P,lat:0.85,down:false,t:0,ph:P.ph+1};P.kids.push(C);peds.push(C);P.v=Math.min(P.v,1.15);}
            if(kind!=='child'&&Math.random()<0.18){const dg=getM('dog'),ln=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]),new THREE.LineBasicMaterial({color:0x222222}));scene.add(ln);P.dog={m:dg,ln,ph:0};}
            if(kind!=='child'&&!P.kids.length&&!P.dog){const r2=Math.random();if(r2<0.12){P.act='phone';P.v*=0.8;}else if(r2<0.2&&(kind==='man'||kind==='woman')){P.act='jog';P.v=2.5+Math.random()*0.7;}}
            peds2.push(P);peds.push(P);
            // due conoscenti fermi a chiacchierare sul marciapiede
            if(kind!=='child'&&!P.kids.length&&!P.dog&&!P.act&&Math.random()<0.1){const k2=['man','woman','oldw','oldm'][(Math.random()*4)|0],m2=getM(k2),st=18+Math.random()*40;
              const P2={m:m2,kind:k2,R,c:Math.min(R.cum[R.N-1]-1,P.c+0.95),side:P.side,dir:-P.dir,v:(1.05+Math.random()*0.4)*(m2.userData.speed||1),down:false,t:0,ph:Math.random()*6,lat:P.lat,kids:[]};
              P.stopT=P2.stopT=st;P.act=P2.act='talk';P.pair=P2;P2.pair=P;peds2.push(P2);peds.push(P2);}}}}}
      const sideOf=(R,c,lat,side)=>{let lo=0,hi=R.N-1;while(hi-lo>1){const md=(lo+hi)>>1;if(R.cum[md]<=c)lo=md;else hi=md;}const sl=R.cum[lo+1]-R.cum[lo]||1,t=(c-R.cum[lo])/sl;let dx=R.X[lo+1]-R.X[lo],dz=R.Z[lo+1]-R.Z[lo];const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
        const off=side*(R.w/2+lat),x=R.X[lo]+(R.X[lo+1]-R.X[lo])*t-dz*off,z=R.Z[lo]+(R.Z[lo+1]-R.Z[lo])*t+dx*off;return {x,z,dx,dz,y:R.Hh[lo]+(R.Hh[lo+1]-R.Hh[lo])*t+(NW.nearJ(x,z,11)?0.05:NW.SWH)};};
      const animH=(P,m,v,x,z)=>{const near=Math.abs(x-camera.position.x)+Math.abs(z-camera.position.z)<(MOBILE?40:70),u=m.userData;
        if(u.hiP){u.hiP.w.visible=near;u.loP.visible=!near;if(near){PPL.pose(u.hiP,P.ph,v>0.05?(P.act==='jog'?1.35:1):0,!!P.angry,simT);const A=P.actL||P.act;if(A==='phone')PPL.phone(u.hiP,simT);else if(A==='talk'&&v<0.05)PPL.talk(u.hiP,simT+P.ph);u.hand=u.hiP.R.HandR?u.hiP.R.HandR.b:u.loHand;return;}u.hand=u.loHand;}
        if(P.angry&&u.human){u.anim(0);return;}
        if(m.userData.human){m.userData.anim(P.ph);return;}
        if(m.userData.mixer){m.userData.hi.visible=near;m.userData.lo.visible=!near;if(near){m.userData.mixer.update(dt*v/1.25);return;}}
        const sw=Math.sin(P.ph)*0.5;m.userData.legs[0].rotation.z=sw;m.userData.legs[1].rotation.z=-sw;m.userData.arms[0].rotation.z=-sw*0.7;m.userData.arms[1].rotation.z=sw*0.7;};
      const _hp=new THREE.Vector3();
      for(let i=peds2.length-1;i>=0;i--){const P=peds2[i],m=P.m;const R=P.R;
        const q0=sideOf(R,P.c,P.lat,P.side),far=Math.abs(q0.x-pl.x)+Math.abs(q0.z-pl.z)>420||!NW.cityAt(q0.x,q0.z)&&Math.abs(q0.x-pl.x)+Math.abs(q0.z-pl.z)>150;
        if(far){putM(m);P.kids.forEach(C=>{putM(C.m);const j=peds.indexOf(C);if(j>=0)peds.splice(j,1);});if(P.dog){putM(P.dog.m);scene.remove(P.dog.ln);}peds2.splice(i,1);const j=peds.indexOf(P);if(j>=0)peds.splice(j,1);continue;}
        if(P.down){pedDown(P,dt);P.kids.forEach(C=>{if(C.down)pedDown(C,dt);});continue;}
        // soste: chiacchiere, vetrine, curiosi davanti a un incidente
        if(P.look){P.look.t-=dt;if(P.look.t<=0){P.look=null;P.actL=null;}}
        if(P.stopT>0){P.stopT-=dt;if(P.stopT<=0){P.shop=false;if(P.act==='talk')P.act=null;P.pair=null;}}
        else if(!P.cross&&!P.look&&P.act!=='jog'&&!P.kids.length&&Math.random()<dt*0.012){P.stopT=3+Math.random()*7;P.shop=true;}
        const still=P.stopT>0||!!P.look;
        // strisce pedonali: chi ci passa davanti a volte attraversa
        if(!P.cross&&!still){const cl=CWR.get(R);if(cl){const nc=P.c+P.dir*P.v*dt;for(const w of cl){if((P.c-w.cum)*(nc-w.cum)<=0&&P.lastCW!==w){P.lastCW=w;if(Math.random()<0.35){P.cross={w,u:0,wt:0};P.c=w.cum;}break;}}}}
        let q,vEff=P.v;
        if(P.cross){const X=P.cross,w=X.w,Wd=w.w+2*P.lat;let wait=false;
          if(X.u===0){w.waitT=simT;X.wt+=dt;if(X.wt<9){for(const c of list){const p=c.mesh.position,dx=w.x-p.x,dz=w.z-p.z,al=dx*(c.dx||0)+dz*(c.dz||0);if(c.v>2.5&&al>0&&al<10+c.v*1.6&&Math.abs(-dx*(c.dz||0)+dz*(c.dx||0))<w.w/2+1.5){wait=true;break;}}
              {const fx=Math.cos(pl.h),fz=-Math.sin(pl.h),dx=w.x-pl.x,dz=w.z-pl.z,al=dx*fx+dz*fz;if(Math.abs(pl.vx)>2.5&&al>0&&al<12+Math.abs(pl.vx)*1.6&&Math.abs(-dx*fz+dz*fx)<w.w/2+2)wait=true;}}}
          const Lt=P.side*(w.w/2+P.lat)*(1-2*X.u);if(!wait){X.u=Math.min(1,X.u+P.v*1.25*dt/Wd);if(simT-w.occT>0.1){w.occA=w.occB=Lt;}else{w.occA=Math.min(w.occA,Lt);w.occB=Math.max(w.occB,Lt);}w.occT=simT;}q=sideOf(R,w.cum,Lt-w.w/2,1);if(Math.abs(Lt)<w.w/2)q.y=w.h+0.02;
          const mvx=q.dz*P.side,mvz=-q.dx*P.side;m.position.set(q.x,q.y,q.z);m.rotation.y=Math.atan2(-mvz,mvx);vEff=wait?0:P.v;
          if(X.u>=1){P.side=-P.side;P.cross=null;}}
        else{if(!still){P.c+=P.dir*P.v*dt;if(P.c<1||P.c>R.cum[R.N-1]-1){P.dir=-P.dir;P.c=Math.max(1,Math.min(R.cum[R.N-1]-1,P.c));}}else vEff=0;
          q=sideOf(R,P.c,P.lat,P.side);pedDodge(P,q,dt);m.position.set(q.x+(P.ox||0),q.y,q.z+(P.oz||0));
          if(P.look)m.rotation.y=Math.atan2(-(P.look.z-q.z),P.look.x-q.x);
          else if(P.stopT>0&&P.pair)m.rotation.y=Math.atan2(-(P.pair.m.position.z-q.z),P.pair.m.position.x-q.x);
          else if(P.stopT>0&&P.shop){const nx=-q.dz*P.side,nz=q.dx*P.side;m.rotation.y=Math.atan2(-nz,nx);}
          else m.rotation.y=Math.atan2(-q.dz*P.dir,q.dx*P.dir);
          if(P.dodgeT>0)m.rotation.y+=Math.sin(P.dodgeT*8)*0.3;}
        P.ph+=vEff*dt*5.5;animH(P,m,P.angry?0:vEff,q.x,q.z);
        P.kids.forEach(C=>{if(C.down){pedDown(C,dt);return;}const k=P.cross?{x:m.position.x+Math.sin(m.rotation.y)*0.5,y:m.position.y,z:m.position.z+Math.cos(m.rotation.y)*0.5,dx:1,dz:0}:sideOf(R,P.c+P.dir*0.15,C.lat,P.side);if(!P.cross)pedDodge(C,k,dt);C.m.position.set(k.x+(P.cross?0:C.ox||0),k.y,k.z+(P.cross?0:C.oz||0));C.m.rotation.y=m.rotation.y;C.ph+=vEff*dt*7;animH(C,C.m,vEff,k.x,k.z);});
        if(P.dog){const D=P.dog,k=P.cross?{x:m.position.x+Math.cos(m.rotation.y)*1.1,y:m.position.y,z:m.position.z-Math.sin(m.rotation.y)*1.1}:sideOf(R,P.c+P.dir*1.3,P.lat-0.55,P.side);D.m.position.set(k.x,k.y,k.z);D.m.rotation.y=m.rotation.y;D.ph+=vEff*dt*9;D.m.userData.anim(D.ph,simT);
          const pa=D.ln.geometry.attributes.position;if(m.userData.hand){m.userData.hand.getWorldPosition(_hp);}else{_hp.set(q.x,q.y+0.85,q.z);}pa.setXYZ(0,_hp.x,_hp.y,_hp.z);D.m.userData.collar.getWorldPosition(_hp);pa.setXYZ(1,_hp.x,_hp.y,_hp.z);pa.needsUpdate=true;D.ln.geometry.computeBoundingSphere();}}}
    function p0(c){return c.mesh.position;}
    return {spawnAt,EMN,emKit,emT:v=>{emT=v;},step,list,peds:peds2,made:()=>made,spawnNear,crash:tryCrash,dbl:tryDbl,wrecks:WRECKS,wreckFrom,pairHit,crashPair:crash,cw:CWL,ZB};})();window.__trf=TRF;
  // quota del terreno così com'è disegnato (stessa triangolazione della mesh): fuori strada l'auto poggia su quello che si vede
  // gli oggetti si appoggiano al terreno così com'è disegnato
  function gH(x,z){let m=null;try{m=meshH(x,z);}catch(e){}return m!=null?m:NW.Hground(x,z);}
  function meshH(x,z){const T=tiles.get(tk(Math.floor(x/TS),Math.floor(z/TS)));if(!T||!T.terr)return null;const R=T.terr,fa=(x-R.x0)/R.st,fb=(z-R.z0)/R.st,a=Math.min(R.n-1,Math.max(0,Math.floor(fa))),b=Math.min(R.n-1,Math.max(0,Math.floor(fb))),fx=fa-a,fz=fb-b,N=R.n+1;
    const Y=R.Y,hp=Y[b*N+a],hq=Y[b*N+a+1],hr=Y[(b+1)*N+a],hs=Y[(b+1)*N+a+1];return (fx+fz<=1?hp+(hq-hp)*fx+(hr-hp)*fz:hs+(hr-hs)*(1-fx)+(hq-hs)*(1-fz))+0.04;}
  return {cull:()=>cullTiles(),meshH,indAt:(x,z)=>smogK(x,z)<0.985||(NW.cityAt(x,z)||{}).st==='industria',malls:()=>VX.malls(),civic:()=>VX.civic(),rough,BUSPAX,NEON,beginLoad,cull:()=>cullTiles(),get loading(){return !!LOAD;},pending:()=>PEND+RQ.length+DQ.length+VX.busy(),nightLv:()=>Math.max(0,nightLv),VX,update,segQ,addDyn,remDyn,tiles,far,build,detail,drop,buildRoute,manText,drawRoads,spawn,dests,nearestNode,streets,TRF,setNight};
})();


// ================= CITTÀ 3D FOTOREALISTICHE (Google Photorealistic 3D Tiles) =================
// Solo fuori da claude.ai (su GitHub Pages). Le città sono in scala 1:1 come nel mondo Nord-Ovest,
// quindi le piante OSM (collisioni, navigatore, minimappa) combaciano con le immagini 3D.

// ---- erba e grano che si muovono al vento (v174) ----
// un solo disegno: 16.000 ciuffi attorno alla telecamera, sempre gli stessi nello stesso punto del mondo, piegati da raffiche che corrono sui prati.
// Prende il posto dei ciuffi sparsi per mattonella (oltre 2 milioni di triangoli e quasi 200 disegni). Le quote arrivano da una texture della mappa;
// dove non c'è prato (strade, città, acqua) lo dice una piccola maschera locale, ricalcolata a pezzi mentre ci si sposta
var WGRASS=NWT&&window.NWDATA?(()=>{const D=window.NWDATA,[GX0,GZ0,GS,NX,NZ]=NW.J.meta.grid,a=new Uint8Array(NX*NZ*4);
  for(let i=0;i<NX*NZ;i++){const v=Math.max(0,Math.min(65535,Math.round(D.hm[i]*10)+32768));a[i*4]=v>>8;a[i*4+1]=v&255;a[i*4+2]=D.lm[i]?255:0;a[i*4+3]=255;}
  const HT=new THREE.DataTexture(a,NX,NZ,THREE.RGBAFormat);HT.needsUpdate=true;
  const MN=128,MS=2,mk=new Uint8Array(MN*MN),buf=new Uint8Array(MN*MN),MT=new THREE.DataTexture(mk,MN,MN,THREE.LuminanceFormat);MT.magFilter=MT.minFilter=THREE.LinearFilter;
  const MB={value:new THREE.Vector4(0,0,MN*MS,MN*MS)};let job=null,mcx=1e9,mcz=1e9;
  const row=(J,j)=>{const yh0=NW.yh;NW.yh=NaN;for(let i=0;i<MN;i++){const x=J.x0+(i+.5)*MS,z=J.z0+(j+.5)*MS;buf[j*MN+i]=NW.surf(x,z)==='grass'&&!NW.cityAt(x,z)&&!NW.roadAt(x,z,1.3)&&!NW.railNear(x,z,6.5)&&!(window.__inMall&&__inMall(x,z))?0:255;}NW.yh=yh0;};   // (v217) l'erba alta resta a un metro e mezzo dal bordo strada
  const finish=J=>{mk.set(buf);MT.needsUpdate=true;MB.value.set(J.x0,J.z0,MN*MS,MN*MS);};
  const N=QG.lo?64:128,CS=1.5,CC={value:new THREE.Vector2()},TU={value:0};
  const P=[];for(let k=0;k<5;k++){const an=k/5*6.283+.4,bx=Math.cos(an)*.16,bz=Math.sin(an)*.16,px=-Math.sin(an)*.05,pz=Math.cos(an)*.05;P.push(bx-px,0,bz-pz,bx+px,0,bz+pz,Math.cos(an)*.32,1,Math.sin(an)*.32);}
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(P.map((v,i)=>i%3===1?1:0),3));
  const ix=new Float32Array(N*N*2);for(let j=0;j<N;j++)for(let i=0;i<N;i++)ix.set([i,j],(j*N+i)*2);g.setAttribute('aIdx',new THREE.InstancedBufferAttribute(ix,2));g.instanceCount=N*N;
  const m=new THREE.MeshLambertMaterial({side:THREE.DoubleSide});
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uCC:CC,uT:TU,uHt:{value:HT},uHB:{value:new THREE.Vector4(GX0,GZ0,GS,0)},uHN:{value:new THREE.Vector2(NX,NZ)},uMk:{value:MT},uMB:MB});
    sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
attribute vec2 aIdx;uniform vec2 uCC,uHN;uniform vec4 uHB,uMB;uniform sampler2D uHt,uMk;uniform float uT;varying vec3 vGC;
float gh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}
vec2 gH(vec2 i){vec4 t=texture2D(uHt,(i+.5)/uHN);return vec2((floor(t.r*255.+.5)*256.+floor(t.g*255.+.5)-32768.)/10.,t.b);}`)
    .replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);')
    .replace('#include <begin_vertex>',`vec2 cell=uCC+aIdx-${N/2}.;float r1=gh(cell),r2=gh(cell+17.3),r3=gh(cell+3.7);vec2 xz=(cell+vec2(r1,r2))*${CS};
  vec2 f=(xz-uHB.xy)/uHB.z,i0=floor(f),fr=f-i0;vec2 A=gH(i0),B=gH(i0+vec2(1,0)),C=gH(i0+vec2(0,1)),D2=gH(i0+vec2(1,1));float y=mix(mix(A.x,B.x,fr.x),mix(C.x,D2.x,fr.x),fr.y),sl=length(vec2(B.x-A.x,C.x-A.x))/uHB.z;
  vec2 mu=(xz-uMB.xy)/uMB.zw;float ins=step(0.,mu.x)*step(0.,mu.y)*step(mu.x,1.)*step(mu.y,1.);float wet=max(max(A.y,B.y),max(C.y,D2.y));
  float s=(1.-smoothstep(64.,92.,length(xz-cameraPosition.xz)))*ins*(1.-smoothstep(.12,.3,texture2D(uMk,mu).r))*(1.-wet)*(1.-smoothstep(.4,.7,sl))*(1.-smoothstep(1000.,1080.,y));
  float ht=(.4+.45*gn(xz/37.))*(.7+.6*r3)*s;float tip=position.y;vec3 lp=position;float an=r1*6.283,ca=cos(an),sa=sin(an);lp.xz=vec2(ca*lp.x-sa*lp.z,sa*lp.x+ca*lp.z);
  float gu=gn(xz*.025-vec2(uT*.9,uT*.35));vec3 transformed=vec3(xz.x+lp.x*s,y+lp.y*ht-.02,xz.y+lp.z*s);
  transformed.xz+=vec2(.92,.38)*(.12+.88*gu)*.5*tip*tip*ht+vec2(sin(uT*3.1+r2*6.28),cos(uT*2.7+r1*6.28))*.06*tip*ht;
  vec3 c0=mix(vec3(.33,.45,.2),vec3(.6,.58,.33),smoothstep(.35,.75,gn(xz/45.)));c0=mix(c0,vec3(.42,.5,.26),smoothstep(380.,700.,y));
  vGC=pow(c0*(.85+.3*r3)*(.58+.42*tip)+vec3(.05,.05,.02)*gu*tip,vec3(2.2));`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vGC;').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=vGC;');};
  m.customProgramCacheKey=()=>'wgrass1';
  const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.userData.veh=0;scene.add(mesh);
  function frame(cam,dt){const cx=cam.position.x,cz=cam.position.z;CC.value.set(Math.floor(cx/CS),Math.floor(cz/CS));TU.value=performance.now()/1000;
    if(!job&&Math.hypot(cx-mcx,cz-mcz)>28){mcx=Math.round(cx/8)*8;mcz=Math.round(cz/8)*8;job={x0:mcx-MN*MS/2,z0:mcz-MN*MS/2,j:0};
      if(MB.value.x===0&&MB.value.y===0){for(let j=0;j<MN;j++)row(job,j);finish(job);job=null;}}
    if(job){const t0=performance.now();while(job.j<MN&&performance.now()-t0<2)row(job,job.j++);if(job.j>=MN){finish(job);job=null;}}}
  return{frame,mesh};})():null;
// ombre: le proiettano solo veicoli e persone (v174). Il resto del paesaggio le riceve: l'ombra dell'auto sulla strada resta, ma il passaggio delle ombre
// non deve più ridisegnare case, alberi e lampioni di tutte le mattonelle
const SHSWEEP=(()=>{let t=0;const keep=o=>{const u=o.userData||{};return u.shKeep||u.veh||u.role!==undefined||u.glb||u.body||u.tailM||u.mixer||u.human||o===pl.g||o===pl.mesh;};
  // (v251) oggetti sparsi del mondo (fuori dalle zone: stazioni, ciminiere, insegne, mezzi fermi…): si disegnano fino a una distanza che dipende dalla grandezza
  // (2 m: 500 m; 10 m: 1,5 km; 40 m: 6 km). Prima arrivavano fino ai 12 km della camera, dentro la nebbia: circa 200 chiamate grafiche sprecate per fotogramma
  function FARK(o){o.traverse(c=>{if(!c.isMesh||c.isInstancedMesh||c.userData.far!==undefined)return;const g=c.geometry;if(!g)return;if(!g.boundingSphere)g.computeBoundingSphere();const s=c.matrixWorld.getMaxScaleOnAxis(),r=(g.boundingSphere?g.boundingSphere.radius:1)*s;c.userData.far=Math.max(500,Math.min(6000,r*150));});}
  return dt=>{if((t-=dt)>0)return;t=1;for(const o of scene.children){if(o.isLight)continue;if(!keep(o)){if(o.castShadow)o.castShadow=false;if(o.isGroup&&o.userData.shs&&(FARK.t=(FARK.t||0)+1)%5===0)FARK(o);if(o.isGroup&&!o.userData.shs){o.userData.shs=1;FARK(o);o.traverse(c=>{c.castShadow=false;});}}}};})();

// paesaggio "a manifesto" (v176): case, strade, arredo e terreno lasciano il materiale fisico (PBR, il più caro da disegnare) per uno semplice e opaco.
// I veicoli e le persone non si toccano. Il nuovo materiale legge le proprietà da quello vecchio (colore, trasparenza, luci notturne restano in sincronia);
// la luce diffusa del cielo che il PBR prendeva dall'ambiente qui è sostituita da un'amplificazione della luce emisferica.
// (v249) CATENA DEI MATERIALI, in quest'ordine e solo qui:
//   1. alla creazione, chi costruisce aggiunge i propri ritocchi (rilievo addRelief, pozzanghere puddleHook, intemperie e incassi delle facciate, luci notturne);
//   2. MANIF, un oggetto della scena alla volta: i materiali Standard semplici (senza ritocchi) diventano Phong 'poster1', che costa meno;
//   3. ultimo, sempre qui, lo stile dipinto (paintHook) su tutto il paesaggio; veicoli e persone restano fuori.
//   Un ritocco aggiunto dopo il passo 3 si avvolge attorno agli altri e funziona lo stesso, ma va messo al passo 1.
const MANIF=(()=>{if(window.__noPoster)return null;const cache=new Map(),done=new WeakSet(),U={uEnvK:{value:1.35}};let t=0;
  const PX=['color','emissive','map','emissiveMap','emissiveIntensity','opacity','transparent','alphaTest','side','visible','vertexColors','alphaMap','aoMap','aoMapIntensity','lightMap','lightMapIntensity','depthWrite','depthTest','colorWrite','polygonOffset','polygonOffsetFactor','polygonOffsetUnits','blending','fog','flatShading','toneMapped'];
  const def=THREE.Material.prototype.onBeforeCompile;
  const conv=m=>{if(!m||!m.isMeshStandardMaterial||m.isMeshPhysicalMaterial||m.skinning||m.morphTargets||m.morphNormals||m.displacementMap||m.onBeforeCompile!==def||m.userData.noPoster)return m;let p=cache.get(m);if(p)return p;
    const r=m.roughness,metal=m.metalness>0.3,ei=m.envMapIntensity;p=new THREE.MeshPhongMaterial();p.name=m.name;
    PX.forEach(k=>Object.defineProperty(p,k,{get:()=>m[k],set:()=>{},configurable:true}));
    let own=0;Object.defineProperty(p,'version',{get:()=>m.version+own,set:v=>{own=v-m.version;},configurable:true});
    Object.defineProperty(p,'envMap',{get:()=>metal?scene.environment:null,set:()=>{},configurable:true});
    p.combine=THREE.MixOperation;p.reflectivity=metal?Math.min(0.6,m.metalness*0.55*(1.1-r)):0;
    p.specular.setScalar(r>0.6?0:(1-r)*0.22);p.shininess=8+(1-r)*70;
    const eiU={value:metal?ei*0.6:ei};p.onBeforeCompile=sh=>{sh.uniforms.uEnvK=U.uEnvK;sh.uniforms.uEI=eiU;
      sh.fragmentShader='uniform float uEnvK;uniform float uEI;\n'+sh.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.indirectDiffuse*=1.+uEnvK*uEI;');};
    p.customProgramCacheKey=()=>'poster1';cache.set(m,p);return p;};
  const isLive=o=>{let v=false;o.traverse(c=>{const u=c.userData;if(u&&(u.veh||u.role!==undefined||u.mname||u.glb||u.body||u.human||u.mixer||u.ptree))v=true;});return v;};
  const apply=o=>{if(done.has(o))return;done.add(o);if(o===pl.g||o===pl.mesh||o.isSkinnedMesh||isLive(o))return;
    o.traverse(c=>{if(!c.isMesh||!c.material||c.isSkinnedMesh||c.morphTargetInfluences)return;const cv=m=>{const r=conv(m);return PAINT?pt(r):r;};if(Array.isArray(c.material))c.material=c.material.map(cv);else c.material=cv(c.material);});};
  // stile dipinto: lo stesso passaggio dà il colore da film a tutto il paesaggio (case, strade, terreno, arredo); veicoli e persone esclusi come sopra
  const pt=m=>{if(!m||m.isShaderMaterial||m.isMeshPhysicalMaterial||m.skinning||m.blending!==THREE.NormalBlending)return m;if(m.isMeshStandardMaterial||m.isMeshPhongMaterial||m.isMeshLambertMaterial||m.isMeshBasicMaterial)paintHook(m);return m;};
  return window.__manif={U,conv,stat:()=>({cache:cache.size}),frame(dt){U.uEnvK.value=scene.environment?1.35:0.15;if((t-=dt)>0)return;t=0.5;const t0=performance.now();for(const o of scene.children){if(!done.has(o))apply(o);if(performance.now()-t0>3){t=0;break;}}}};})();

if(NWT&&window.fillVia)window.fillVia();
if(NWT){{const keep=new Set([sky,sun,sun.target,rain,destMark,skMesh,...dust,...clouds]);BASE0.forEach(o=>{if(!keep.has(o)&&!o.isLight){o.visible=false;scene.remove(o);}});
  // (v204) il mondo di riserva (città a griglia, ~30.000 oggetti) non serve con Valdovia: tolto dalla scena invece che solo nascosto.
  // Prima three.js lo ricalcolava a ogni fotogramma (le matrici si aggiornano anche per gli oggetti invisibili) e lo teneva in memoria.
  {const inScene=o=>{for(let p=o;p;p=p.parent)if(p===scene)return true;return false;};for(let k=cars.length-1;k>=0;k--)if(!inScene(cars[k].mesh))cars.splice(k,1);for(let k=peds.length-1;k>=0;k--)if(peds[k].m&&!inScene(peds[k].m)&&!peds[k].kind)peds.splice(k,1);lanes.forEach(l=>{if(l.cars)l.cars.length=0;});}clouds.forEach(c=>{c.position.x+=8000;c.position.z+=8000;c.position.y+=950;});}camera.far=12000;camera.updateProjectionMatrix();const sd=document.getElementById('selDest');sd.innerHTML='';NWT.dests().forEach(([id,n])=>{const o=document.createElement('option');o.value=id;o.textContent=n;sd.appendChild(o);});
  if(PREF.dest&&[...sd.options].some(o=>o.value===PREF.dest))sd.value=PREF.dest;else{const c=[...sd.options].find(o=>o.textContent==='Como');if(c)sd.value=c.value;}}
if(NWT)HOME.init();window.__setCar=k=>switchCar(k);window.__cru=CRU;window.__hapt=HAPT;window.__hdx=HDX;window.__drv=DRV;window.__home=HOME;window.__loose=LOOSE;window.__cine=CINE;window.__hzn=HZN;window.__birds=BIRDS;window.__mk={makeHuman,makeDog,makePed};window.__sim={cfg:CFG,R3:{renderer,scene,camera,CARLOD,AUTOQ,get hs(){return headSpot;}},PHYS,env:(t)=>{TIME=t;applyEnv();},NW,NWT,CARX,MAPLE,MONU,PROPS,HOUSE,PEDX,COWX,TYPES,peds:()=>peds,camera,animals:()=>animals,herds:()=>herds,buildRoute:(d)=>buildRoute(d),manText:(m)=>manText(m),mPath,TH,THREE,scene,pl,keys,cars,renderer,lanes,surfaceAt,step:(dt)=>{simT+=dt;updateLights(simT);for(let i=0;i<4;i++){readInput(dt/4);stepPhysics(dt/4);}if(!NWT)updateTraffic(dt);}};
requestAnimationFrame(loop);
