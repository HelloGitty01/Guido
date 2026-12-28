// Guido · 14e toponomastica — parte del codice del gioco (i file in js/ condividono lo stesso spazio globale e vengono eseguiti in ordine)
// =====================================================================================
// ================= TARGHE DELLE VIE E NUMERI CIVICI (v230) =================
// Agli incroci delle città, per ogni via che vi arriva, una targa in marmo bianco con cornice e scritta nera (come in Italia),
// su un paletto all'angolo del marciapiede, leggibile dai due lati. Accanto ai portoni dei palazzi il numero civico in smalto blu
// con cifre bianche (stile europeo): dispari a sinistra e pari a destra nel verso della via, crescenti dall'inizio della via.
// Chiamata dal costruttore della mattonella in 14 (window.__toponimi) con i portoni appena disegnati; gli oggetti finiscono in T.objs.
// =====================================================================================
const TOPO=(()=>{if(!NW||!NW.roads)return null;try{
  const TS=400,okR=R=>R.n&&R.c>=3&&R.c<=7&&!R.b&&!R.t&&!R.priv&&!/^(Centro prove|Piazzola|Vialetto|Area di servizio|Uscita|Ingresso|Svincolo)/.test(R.n);
  // incroci: vertici in comune fra vie con nomi diversi, dentro le città
  const VK=new Map(),key=(x,z)=>Math.round(x*2)+','+Math.round(z*2);
  NW.roads.forEach(R=>{if(!okR(R))return;for(let i=0;i<R.N;i++){const k=key(R.X[i],R.Z[i]);let l=VK.get(k);if(!l)VK.set(k,l=[]);l.push([R,i]);}});
  const JT=new Map();   // mattonella → [{x,z,R,i}]
  VK.forEach(l=>{const names=new Set(l.map(([R])=>R.n));if(names.size<2)return;const[R0,i0]=l[0],x=R0.X[i0],z=R0.Z[i0];if(!NW.cityAt(x,z))return;
    const tk=Math.floor(x/TS)+','+Math.floor(z/TS);let a=JT.get(tk);if(!a)JT.set(tk,a=[]);const seen=new Set();for(const[R,i]of l){if(seen.has(R.n))continue;seen.add(R.n);a.push({x,z,R,i});}});
  // numeri civici: atlante unico 1…400 (20×20 caselle 64×48)
  const NA=canvasTex(1280,(g)=>{g.canvas.height=960;g.textAlign='center';g.textBaseline='middle';for(let n=1;n<=400;n++){const c=(n-1)%20,r=((n-1)/20)|0,x=c*64,y=r*48;
      g.fillStyle='#1d3f8a';g.fillRect(x+1,y+1,62,46);g.strokeStyle='#ffffff';g.lineWidth=3;g.strokeRect(x+5,y+5,54,38);g.fillStyle='#ffffff';g.font='bold '+(n>99?24:28)+'px Arial';g.fillText(String(n),x+32,y+25);}});
  NA.flipY=true;const numM=new THREE.MeshStandardMaterial({map:NA,roughness:0.35,metalness:0.1,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6});
  const poleM=new THREE.MeshStandardMaterial({color:0x6f7478,metalness:0.5,roughness:0.5});
  const nameTex=names=>canvasTex(512,(g)=>{g.canvas.height=128*names.length;names.forEach((n,k)=>{const y=k*128;
      // marmo: fondo avorio venato, cornice scura sottile, scritta in capitale con grazie
      g.fillStyle='#f3f0e8';g.fillRect(0,y,512,128);g.strokeStyle='rgba(150,140,128,.25)';g.lineWidth=1;for(let v=0;v<6;v++){g.beginPath();g.moveTo(0,y+20+v*18+Math.random()*8);g.bezierCurveTo(170,y+Math.random()*128,340,y+Math.random()*128,512,y+20+v*18);g.stroke();}
      g.strokeStyle='#2a2a2a';g.lineWidth=5;g.strokeRect(10,y+10,492,108);
      let t=n.toUpperCase(),fs=50;g.fillStyle='#1c1c1c';g.textAlign='center';g.textBaseline='middle';do{g.font='700 '+fs+'px Georgia, "Times New Roman", serif';fs-=2;}while(g.measureText(t).width>460&&fs>20);g.fillText(t,256,y+67);});});
  const H0=(x,z)=>{NW.yh=NaN;const h=NW.H(x,z);return h;};
  // (v231) cavi tesi fra le facciate con la lampada sospesa a metà, nelle vie strette dei centri storici
  const wireM=new THREE.LineBasicMaterial({color:0x2b2b2b});
  const shadeG=new THREE.CylinderGeometry(0.12,0.42,0.32,12,1,true).translate(0,-0.16,0),bulbG=new THREE.SphereGeometry(0.13,8,6).translate(0,-0.28,0);
  const shadeM=new THREE.MeshStandardMaterial({color:0x3a3d40,metalness:0.6,roughness:0.4,side:THREE.DoubleSide}),bulbM=new THREE.MeshStandardMaterial({color:0xfff0c8,emissive:0xffd890,emissiveIntensity:0,toneMapped:false});
  window.__topoBulb=bulbM;
  // (v237) dettagli delle facciate: fioriere sotto alcune finestre, condizionatori fra una finestra e l'altra (a istanze, una chiamata per tipo)
  // (v239) rilievo delle facciate: davanzale in pietra sotto ogni finestra e architrave sopra, che sporgono e fanno ombra (la città sembrava piatta)
  const sillG=new THREE.BoxGeometry(1,0.08,0.2),linG=new THREE.BoxGeometry(1,0.14,0.16),jamG=new THREE.BoxGeometry(0.14,1,0.16),stoneM=new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.85});
  // cornice di una finestra di misura w×h, già pronta (spalle, architrave, davanzale) senza le facce nascoste contro il muro: una sola istanza per finestra
  const FRG=new Map(),frameGeo=(w,h)=>{const key=w.toFixed(2)+'x'+h.toFixed(2);let g=FRG.get(key);if(g)return g;const P=[],N=[],I=[];
      const quad=(a,b,c,d,n)=>{const s0=P.length/3;[a,b,c,d].forEach(v=>P.push(...v));for(let k=0;k<4;k++)N.push(...n);I.push(s0,s0+1,s0+2,s0,s0+2,s0+3);};
      // box da x0..x1, y0..y1, z0..z1 (z verso l'esterno), facce scelte
      const box=(x0,x1,y0,y1,z0,z1,f)=>{if(f.includes('f'))quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1]);if(f.includes('t'))quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0]);
        if(f.includes('b'))quad([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[0,-1,0]);if(f.includes('l'))quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0]);if(f.includes('r'))quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0]);};
      const t=0.13,d=0.14,hw=w/2,hh=h/2;
      box(-hw-t,-hw,-hh,hh,0,d,'flr');box(hw,hw+t,-hh,hh,0,d,'flr');box(-hw-t,hw+t,hh,hh+0.15,0,d+0.02,'ftblr');box(-hw-0.17,hw+0.17,-hh-0.09,-hh,0,0.2,'ftblr');
      g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);FRG.set(key,g);return g;};
  const potG=new THREE.BoxGeometry(1,0.22,0.26),flG=new THREE.IcosahedronGeometry(0.5,1).scale(1.0,0.34,0.26).translate(0,0.2,0),acG=new THREE.BoxGeometry(0.78,0.52,0.32);
  const potM=new THREE.MeshStandardMaterial({color:0x8a4630,roughness:0.85}),flM=new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.9}),acM=new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.55,metalness:0.2,map:canvasTex(64,(g)=>{g.fillStyle='#e4e4e0';g.fillRect(0,0,64,64);g.fillStyle='#6d7174';g.beginPath();g.arc(40,32,17,0,7);g.fill();g.strokeStyle='#d0d0cc';g.lineWidth=2;for(let k=-16;k<17;k+=5){g.beginPath();g.moveTo(40+k,15);g.lineTo(40+k,49);g.stroke();}})});
  // (v237) strada vissuta: tombini, rattoppi d'asfalto, segni di frenata prima degli incroci (decalcomanie a terra, un unico atlante)
  const decT=canvasTex(512,(g)=>{g.canvas.height=128;g.clearRect(0,0,512,128);
      // tombino (0…128)
      g.fillStyle='#2e2f31';g.beginPath();g.arc(64,64,58,0,7);g.fill();g.strokeStyle='#4a4b4d';g.lineWidth=6;g.beginPath();g.arc(64,64,52,0,7);g.stroke();g.strokeStyle='#3c3d3f';g.lineWidth=3;for(let k=-40;k<=40;k+=10){g.beginPath();g.moveTo(24,64+k);g.lineTo(104,64+k);g.stroke();}
      // rattoppo (128…320): asfalto più scuro con bordo irregolare
      g.fillStyle='rgba(18,19,21,0.55)';g.beginPath();for(let a=0;a<=40;a++){const t=a/40*6.283,r=1+0.08*Math.sin(t*5)+0.05*Math.sin(t*11);g.lineTo(224+Math.cos(t)*88*r,64+Math.sin(t)*56*r);}g.fill();
      g.strokeStyle='rgba(10,10,10,0.5)';g.lineWidth=3;g.stroke();
      // frenata (320…512): due strisce scure che sfumano
      for(const y of[38,90]){const gr=g.createLinearGradient(320,0,512,0);gr.addColorStop(0,'rgba(10,10,10,0)');gr.addColorStop(0.25,'rgba(10,10,10,0.55)');gr.addColorStop(1,'rgba(10,10,10,0.35)');g.fillStyle=gr;g.fillRect(320,y-9,192,18);}});
  const decM=new THREE.MeshStandardMaterial({map:decT,transparent:true,depthWrite:false,roughness:0.8,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8});
  function build(T,DOORS,SP,sx0,sz0,FACS){const out=[],x0=T.i*TS,z0=T.j*TS,tk=T.i+','+T.j;
    // ---------- targhe agli incroci ----------
    const J=JT.get(tk);if(J&&J.length){const names=[...new Set(J.map(j=>j.R.n))].slice(0,16),tex=nameTex(names),M=new THREE.MeshStandardMaterial({map:tex,roughness:0.6});
      const P=[],U=[],I=[],PP=[],PI=[];
      const quad=(cx,cy,cz,ux,uz,w,h,v0,v1)=>{const s=P.length/3;P.push(cx-ux*w/2,cy-h/2,cz-uz*w/2,cx+ux*w/2,cy-h/2,cz+uz*w/2,cx-ux*w/2,cy+h/2,cz-uz*w/2,cx+ux*w/2,cy+h/2,cz+uz*w/2);U.push(0,v0,1,v0,0,v1,1,v1);I.push(s,s+1,s+2,s+1,s+3,s+2);};
      const pole=(x,y,z,h)=>{const s=PP.length/3,r=0.035;for(const[a,b]of[[-r,-r],[r,-r],[r,r],[-r,r]])PP.push(x+a,y,z+b,x+a,y+h,z+b);for(let k=0;k<4;k++){const a=s+k*2,b=s+((k+1)%4)*2;PI.push(a,b,a+1,b,b+1,a+1);}};
      for(const j of J){const R=j.R,k=names.indexOf(R.n);if(k<0)continue;
        // (v236) come in Italia: la targa è murata sulla facciata della casa d'angolo, a circa 3 m, parallela alla via; niente pali.
        // Si scende lungo la via dall'incrocio e si cerca il primo muro di fianco (prima a destra, poi a sinistra); se non c'è una casa vicina, niente targa
        const dirn=j.i<R.N-1?1:-1,ni=j.i+dirn;if(ni<0||ni>=R.N)continue;let dx=R.X[ni]-j.x,dz=R.Z[ni]-j.z;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
        const S=window.__simb;if(!S)continue;if(!S.grid)S.bInit();let hit=null;
        for(const sd of[1,-1]){for(let d=R.w/2+2;d<Math.min(18,l);d+=1){const ax=j.x+dx*d,az=j.z+dz*d,px=-dz*sd,pz=dx*sd;
            for(let o=R.w/2+0.6;o<R.w/2+9;o+=0.4){if(S.nearB(ax+px*o,az+pz*o,0.15)){hit={ax,az,px,pz,o};break;}}if(hit)break;}if(hit)break;}
        if(!hit)continue;hit.ax+=dx*0.75;hit.az+=dz*0.75;const ow=hit.o-0.12,x=hit.ax+hit.px*ow,z=hit.az+hit.pz*ow;   /* (v237) subito dopo lo spigolo, non a cavallo */if(x<x0-20||x>x0+TS+20||z<z0-20||z>z0+TS+20)continue;
        if(NW.near(x,z,0.8).some(q=>q.d<q.R.w/2))continue;   // il punto trovato non deve cadere in strada
        const g=H0(x,z),v1=1-k/names.length,v0=1-(k+1)/names.length;
        // la faccia guarda la strada (verso -p); quella sul retro resta dentro il muro
        const fx=-hit.px,fz=-hit.pz,ux=fz,uz=-fx;quad(x+fx*0.01,g+3.0,z+fz*0.01,ux,uz,1.0,0.25,v0,v1);}
      if(I.length){const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));G.setIndex(I);G.computeVertexNormals();const mm=new THREE.Mesh(G,M);mm.userData.topo=1;out.push(mm);}
      if(PI.length){const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(PP,3));G.setIndex(PI);G.computeVertexNormals();const m=new THREE.Mesh(G,poleM);m.castShadow=true;out.push(m);}}
    // ---------- numeri civici accanto ai portoni ----------
    if(DOORS&&DOORS.length){const P=[],U=[],I=[];
      // vetrine dei negozi (quadrilateri del piano terra): lì non c'è il portone, niente numero
      const SH=[];if(SP)for(let q=0;q+11<SP.length;q+=12)SH.push([SP[q]+sx0,SP[q+2]+sz0,SP[q+3]+sx0,SP[q+5]+sz0]);
      const onShop=(x,z)=>SH.some(([ax,az,bx,bz])=>{const ex=bx-ax,ez=bz-az,l2=ex*ex+ez*ez||1;const t=((x-ax)*ex+(z-az)*ez)/l2;if(t<-0.05||t>1.05)return false;return Math.hypot(x-ax-ex*t,z-az-ez*t)<1.2;});
      for(let q=0;q<DOORS.length;q+=5){const x=DOORS[q],z=DOORS[q+1],ux=DOORS[q+2],uz=DOORS[q+3],gnd=DOORS[q+4];if(onShop(x,z))continue;
        // via davanti al portone: entro 16 m, quasi parallela alla facciata
        NW.yh=NaN;const L=NW.near(x,z,16).filter(o=>okR(o.R)).map(o=>({R:o.R,i:o.i,t:o.t,d:o.d,side:o.side}));if(!L.length)continue;L.sort((a,b)=>a.d-b.d);const o=L[0],R=o.R;
        const ex=R.X[o.i+1]-R.X[o.i],ez=R.Z[o.i+1]-R.Z[o.i],el=Math.hypot(ex,ez)||1;if(Math.abs((ex*ux+ez*uz)/el)<0.8)continue;
        // normale della facciata verso la strada
        const px=R.X[o.i]+ex*o.t,pz=R.Z[o.i]+ez*o.t;let nx=-uz,nz=ux;if((px-x)*nx+(pz-z)*nz<0){nx=-nx;nz=-nz;}
        // numero: progressivo lungo la via, dispari a sinistra e pari a destra
        const s=R.cum[o.i]+o.t*el,kk=Math.max(0,Math.round(s/9)),n=Math.min(399,o.side>0?2*kk+1:2*kk+2);
        // a destra del portone guardando la facciata, a 2,1 m da terra
        const rx=nz,rz=-nx,cx=x+nx*0.04+rx*1.25,cz=z+nz*0.04+rz*1.25,cy=gnd+2.2,w=0.36,h=0.27;
        const c=(n-1)%20,r=((n-1)/20)|0,u0=c/20,u1=(c+1)/20,v1=1-r/20,v0=1-(r+1)/20;
        const sI=P.length/3;P.push(cx-rx*w/2,cy-h/2,cz-rz*w/2,cx+rx*w/2,cy-h/2,cz+rz*w/2,cx-rx*w/2,cy+h/2,cz-rz*w/2,cx+rx*w/2,cy+h/2,cz+rz*w/2);U.push(u0,v0,u1,v0,u0,v1,u1,v1);I.push(sI,sI+1,sI+2,sI+1,sI+3,sI+2);}
      if(I.length){const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));G.setIndex(I);G.computeVertexNormals();out.push(new THREE.Mesh(G,numM));}}
    // ---------- dettagli delle facciate ----------
    // (v240) finestre incassate: ogni finestra disegnata nella texture (posizione e misura lette dalla texture stessa, __facWin) riceve una cornice
    // in pietra che sporge dal muro (spalle, architrave, davanzale): il vano resta indietro e il sole vi proietta ombre vere
    if(FACS&&FACS.length){const pots=[],acs=[],frames=new Map();let nfr=0;let seed=T.i*7919+T.j*104729;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};const FW=window.__facWin||[];
      for(let q=0;q<FACS.length;q+=16){const fcR=FACS[q+13],fcG=FACS[q+14],fcB=FACS[q+15];const ax=FACS[q],az=FACS[q+1],bx=FACS[q+2],bz=FACS[q+3],p0=FACS[q+4],y0=FACS[q+5],y1=FACS[q+6],su=FACS[q+7],sv=FACS[q+8],cx=FACS[q+9],cz=FACS[q+10],bk=FACS[q+11],W=FW[FACS[q+12]];if(!W||!W.length)continue;
        const L=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/L,uz=(bz-az)/L;let nx=uz,nz=-ux;if((ax+bx)/2*nx+(az+bz)/2*nz-(cx*nx+cz*nz)<0){nx=-nx;nz=-nz;}
        const fp=bk<0.55?0.12:0.02,fa=bk>0.35?0.06:0.015;   // case con fiori e case con condizionatori
        for(let m=0;y0+sv*m<y1-0.5;m++)for(const[uc,vc,uw,vh]of W){const w=uw*su,h=vh*sv,yc=y0+sv*(m+vc);if(yc+h/2>y1-0.25||w<0.4||h<0.5)continue;
          for(let k=Math.floor(p0/su)-1;su*(k+uc)-p0<L;k++){const o=su*(k+uc)-p0;if(o<w/2+0.25||o>L-w/2-0.25)continue;const x=ax+ux*o,z=az+uz*o;
            {const ys=yc-h/2;if(!QG.lo&&nfr<3500){const key=w.toFixed(2)+'x'+h.toFixed(2);let A=frames.get(key);if(!A){A=[];A.w=w;A.h=h;frames.set(key,A);}A.push(x+nx*0.01,yc,z+nz*0.01,ux,uz,nx,nz,1,1,1);(A.c||(A.c=[])).push(Math.min(1,fcR*1.12+0.06),Math.min(1,fcG*1.12+0.06),Math.min(1,fcB*1.12+0.05));nfr++;}   /* (v244) cornici nel colore della casa, un tono più chiaro (stucco), non tutte bianche */
              if(rnd()<fp&&pots.length<400*10)pots.push(x+nx*0.2,ys+0.12,z+nz*0.2,ux,uz,nx,nz,Math.min(1.3,w*0.95),1,1);}
            const oa=o+w/2+0.75;if(oa<L-0.6&&rnd()<fa&&acs.length<300*10)acs.push(ax+ux*oa+nx*0.18,yc-0.1,az+uz*oa+nz*0.18,ux,uz,nx,nz,1,1,1);}}}
      const BM=new THREE.Matrix4(),SM=new THREE.Matrix4(),place=(G,Mt,A,col)=>{const n=A.length/10;if(!n)return;const im=new THREE.InstancedMesh(G,Mt,n);const c=new THREE.Color();
        for(let i=0;i<n;i++){const a=i*10,sg=(-A[a+4]*A[a+5]+A[a+3]*A[a+6])<0?-1:1;BM.makeBasis(new THREE.Vector3(A[a+3]*sg,0,A[a+4]*sg),new THREE.Vector3(0,1,0),new THREE.Vector3(A[a+5],0,A[a+6]));BM.setPosition(A[a],A[a+1],A[a+2]);BM.multiply(SM.makeScale(A[a+7],A[a+8],A[a+9]));im.setMatrixAt(i,BM);if(col)im.setColorAt(i,col(c,i));}
        im.castShadow=true;im.receiveShadow=true;out.push(im);};
      // le cornici: una mesh a istanze per misura di finestra, con il centro della mattonella come origine (così si scartano le mattonelle fuori vista)
      {const tcx=x0+TS/2,tcz=z0+TS/2;frames.forEach(A=>{for(let i=0;i<A.length;i+=10){A[i]-=tcx;A[i+2]-=tcz;}const g=frameGeo(A.w,A.h).clone();g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,30,0),320);const n0=out.length;place(g,stoneM,A,(c,i)=>c.setRGB(A.c[i*3],A.c[i*3+1],A.c[i*3+2]));const im=out[out.length-1];if(out.length>n0){im.position.set(tcx,0,tcz);im.updateMatrix();}});}place(potG,potM,pots);place(flG,flM,pots,(c,i)=>c.setHSL([0.0,0.95,0.12,0.3,0.83,0.28][(i*7)%6],0.75,0.36));place(acG,acM,acs);}
    // ---------- strada vissuta ----------
    {const P=[],U=[],I=[];let seed=T.i*31337+T.j*7331+5;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
      const dec=(x,z,ux,uz,w,l,u0,u1)=>{if(x<x0||x>=x0+TS||z<z0||z>=z0+TS)return;NW.yh=NaN;const y=NW.H(x,z)+0.03,vx=-uz,vz=ux,s=P.length/3;
        P.push(x-ux*l/2-vx*w/2,y,z-uz*l/2-vz*w/2,x+ux*l/2-vx*w/2,y,z+uz*l/2-vz*w/2,x-ux*l/2+vx*w/2,y,z-uz*l/2+vz*w/2,x+ux*l/2+vx*w/2,y,z+uz*l/2+vz*w/2);U.push(u0,0,u1,0,u0,1,u1,1);I.push(s,s+2,s+1,s+1,s+2,s+3);};
      for(const R of NW.roads){if(R.b||R.t||R.priv||R.w<5||(R.c||0)<1)continue;const xb=R.X,zb=R.Z;let inT=false;for(let i=0;i<R.N;i+=3)if(xb[i]>=x0-5&&xb[i]<x0+TS+5&&zb[i]>=z0-5&&zb[i]<z0+TS+5){inT=true;break;}if(!inT)continue;
        const city=!!NW.cityAt(xb[0],zb[0]),tot=R.cum[R.N-1];
        for(let s=20+rnd()*20;s<tot-10;s+=city?26+rnd()*30:60+rnd()*80){let i=0;while(i<R.N-2&&R.cum[i+1]<s)i++;const L=R.cum[i+1]-R.cum[i]||1,t=(s-R.cum[i])/L,x=xb[i]+(xb[i+1]-xb[i])*t,z=zb[i]+(zb[i+1]-zb[i])*t;
          if(x<x0||x>=x0+TS||z<z0||z>=z0+TS)continue;const ux=(xb[i+1]-xb[i])/L,uz=(zb[i+1]-zb[i])/L,lat=(rnd()-0.5)*R.w*0.5,px=x-uz*lat,pz=z+ux*lat;
          if(NW.near(px,pz,6).some(o=>o.R!==R))continue;   // non sugli incroci
          const r=rnd();if(city&&r<0.55)dec(px,pz,ux,uz,0.75,0.75,0,0.25);else dec(px,pz,ux,uz,1.2+rnd()*1.6,1.8+rnd()*3,0.25,0.625);}}
      const J=JT.get(tk);if(J)for(const j of J){const R=j.R;if(R.w<5)continue;const dirn=j.i<R.N-1?1:-1,ni=j.i+dirn;if(ni<0||ni>=R.N)continue;if(rnd()>0.45)continue;
        let dx=R.X[ni]-j.x,dz=R.Z[ni]-j.z;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;const d=R.w/2+5+rnd()*4,lat=R.w*0.25,x=j.x+dx*d+dz*lat,z=j.z+dz*d-dx*lat;dec(x,z,dx,dz,1.6,6+rnd()*5,0.625,1);}
      if(I.length){const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));G.setIndex(I);G.computeVertexNormals();const m=new THREE.Mesh(G,decM);m.receiveShadow=true;m.renderOrder=1;out.push(m);}}
    // ---------- cavi e lampade sospese ----------
    {const S=window.__simb;if(S&&!S.grid)S.bInit();const LP=[],lamps=[];
      for(const R of NW.roads){if(!okR(R)||R.c<5||R.w>9.5)continue;const xb=R.X,zb=R.Z;let inT=false;for(let i=0;i<R.N;i+=4)if(xb[i]>=x0&&xb[i]<x0+TS&&zb[i]>=z0&&zb[i]<z0+TS){inT=true;break;}if(!inT)continue;
        for(let s=11;s<R.cum[R.N-1]-11;s+=24){let i=0;while(i<R.N-2&&R.cum[i+1]<s)i++;const L=R.cum[i+1]-R.cum[i]||1,t=(s-R.cum[i])/L,x=xb[i]+(xb[i+1]-xb[i])*t,z=zb[i]+(zb[i+1]-zb[i])*t;
          if(x<x0||x>=x0+TS||z<z0||z>=z0+TS)continue;const C=NW.cityAt(x,z);if(!C||Math.hypot(x-C.wx,z-C.wz)>C.r1*0.55)continue;
          const tx=(xb[i+1]-xb[i])/L,tz=(zb[i+1]-zb[i])/L,nx=-tz,nz=tx;
          // facciata a una distanza fra 3 e 9 m dal bordo, da tutti e due i lati
          let dA=0,dB=0;for(let d=R.w/2+2;d<R.w/2+9;d+=0.7){if(!dA&&S.nearB(x+nx*d,z+nz*d,0.2))dA=d;if(!dB&&S.nearB(x-nx*d,z-nz*d,0.2))dB=d;}if(!dA||!dB)continue;
          if(NW.near(x,z,12).some(o=>o.R!==R))continue;   // non sopra gli incroci
          const g=H0(x,z),ya=g+7.2,ax=x+nx*dA,az=z+nz*dA,bx=x-nx*dB,bz=z-nz*dB;let px=ax,pz=az,py=ya;
          for(let k=1;k<=10;k++){const u=k/10,qx=ax+(bx-ax)*u,qz=az+(bz-az)*u,qy=ya-0.7*4*u*(1-u);LP.push(px,py,pz,qx,qy,qz);px=qx;pz=qz;py=qy;}
          const mx=(ax+bx)/2,mz=(az+bz)/2,my=ya-0.7;LP.push(mx,my,mz,mx,my-0.35,mz);lamps.push([mx,my-0.35,mz]);}}
      T.hangL=lamps.length?lamps.flat():null;
      if(LP.length){const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(LP,3));out.push(new THREE.LineSegments(G,wireM));
        const a=new THREE.InstancedMesh(shadeG,shadeM,lamps.length),b=new THREE.InstancedMesh(bulbG,bulbM,lamps.length),M=new THREE.Matrix4();lamps.forEach(([x,y,z],k)=>{M.makeTranslation(x,y,z);a.setMatrixAt(k,M);b.setMatrixAt(k,M);});out.push(a,b);if(window.__lampVolM){const v=new THREE.InstancedMesh(VOLGEO,__lampVolM,lamps.length),S=new THREE.Matrix4();lamps.forEach(([x,y,z],k)=>{M.makeTranslation(x,y-0.3,z).multiply(S.makeScale(2.4,Math.max(3,y-0.3-H0(x,z)-1),2.4));v.setMatrixAt(k,M);});v.frustumCulled=false;v.renderOrder=4;out.push(v);}}}
    NW.yh=NaN;return out;}
  // (v245) negli spazi lastricati vuoti fra le case: alberi con la grata, fioriere in pietra, aiuole col prato e i cespugli, panchine
  const trkG=new THREE.CylinderGeometry(0.14,0.2,3.4,7).translate(0,1.7,0),crG=new THREE.IcosahedronGeometry(1,1),grG=new THREE.BoxGeometry(1.6,0.04,1.6).translate(0,0.02,0),plG=new THREE.BoxGeometry(2.8,0.55,1.1).translate(0,0.27,0),
    shG=new THREE.IcosahedronGeometry(0.5,1),lwG=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2).translate(0,0.05,0),bnG=(()=>{const a=new THREE.BoxGeometry(1.8,0.08,0.45).translate(0,0.46,0),b=new THREE.BoxGeometry(1.8,0.4,0.06).translate(0,0.72,-0.2),c=new THREE.BoxGeometry(0.08,0.44,0.4).translate(-0.75,0.22,0),d=c.clone().translate(1.5,0,0),P=[],N=[],I=[];[a,b,c,d].forEach(g=>{const o=P.length/3;P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);I.push(...[...g.index.array].map(v=>v+o));});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);return g;})();
  const trkM=new THREE.MeshStandardMaterial({color:0x4b3b2c,roughness:0.95}),crM=new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.9,flatShading:true}),grM=new THREE.MeshStandardMaterial({color:0x2a2a2a,roughness:0.6,metalness:0.4}),
    plM=new THREE.MeshStandardMaterial({color:0xcfc7b8,roughness:0.85}),lwM=new THREE.MeshStandardMaterial({color:0x5d7f3a,roughness:1,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6}),bnM=new THREE.MeshStandardMaterial({color:0x6b4b2e,roughness:0.8});
  function yards(T){const out=[],x0=T.i*TS,z0=T.j*TS,S=window.__simb;if(!S)return out;if(!S.grid)S.bInit();const PZ=window.__PIAZ||[];const L={trk:[],cr:[],gr:[],pl:[],sh:[],lw:[],bn:[]};let seed=T.i*92821+T.j*68917+11;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
    const inPz=(x,z)=>PZ.some(P=>{const dx=x-P.x,dz=z-P.z;if(Math.abs(dx)>P.S||Math.abs(dz)>P.S)return false;const a=dx*P.ux+dz*P.uz,b=-dx*P.uz+dz*P.ux;return Math.abs(a)<P.S/2+3&&Math.abs(b)<P.S/2+3;});
    for(let gx=x0+6;gx<x0+TS;gx+=11)for(let gz=z0+6;gz<z0+TS;gz+=11){const x=gx+(rnd()-0.5)*5,z=gz+(rnd()-0.5)*5;if(!NW.cityAt(x,z))continue;
      if(S.nearB(x,z,3.2)||NW.lakeAt(x,z)||inPz(x,z))continue;NW.yh=NaN;if(NW.near(x,z,0).some(q=>q.d<q.R.w/2+(NW.swRoad(q.R)?NW.SWW:1.2)+1.6))continue;
      const y=NW.Hground?NW.Hground(x,z):NW.H(x,z),r=rnd(),a=rnd()*6.28;
      if(r<0.36){const k=0.8+rnd()*0.5;L.trk.push([x,y,z,a,k,k,k]);for(let j=0;j<3;j++){const aa=a+j*2.1,rr=0.7*k;L.cr.push([x+Math.cos(aa)*rr,y+(3.4+0.5*j)*k+1.1*k,z+Math.sin(aa)*rr,a+j,(1.5-0.2*j)*k,(1.25-0.1*j)*k,(1.5-0.2*j)*k]);}L.gr.push([x,y,z,a,1,1,1]);}
      else if(r<0.56){L.pl.push([x,y,z,a,1,1,1]);for(let j=-1;j<=1;j++){const c=Math.cos(a),s=-Math.sin(a);L.sh.push([x+c*j*0.85,y+0.75,z+s*j*0.85,rnd()*6,0.9+rnd()*0.4,0.7+rnd()*0.5,0.9]);}}
      else if(r<0.8){const w=5+rnd()*4,d=4+rnd()*4;L.lw.push([x,y,z,a,w,1,d]);const nb=2+((rnd()*3)|0);for(let j=0;j<nb;j++){const u=(rnd()-0.5)*w*0.7,v=(rnd()-0.5)*d*0.7,c=Math.cos(a),s=Math.sin(a);L.sh.push([x+c*u+s*v,y+0.4,z-s*u+c*v,rnd()*6,1+rnd()*0.8,0.8+rnd()*0.6,1+rnd()*0.8]);}if(rnd()<0.5){const k=0.9+rnd()*0.4;L.trk.push([x,y,z,a,k,k,k]);for(let j=0;j<3;j++){const aa=a+j*2.1,rr=0.75*k;L.cr.push([x+Math.cos(aa)*rr,y+(3.4+0.5*j)*k+1.1*k,z+Math.sin(aa)*rr,a+j,(1.6-0.2*j)*k,(1.3-0.1*j)*k,(1.6-0.2*j)*k]);}}}
      else if(r<0.92){L.bn.push([x,y,z,a,1,1,1]);L.bn.push([x+Math.cos(a)*2.4,y,z-Math.sin(a)*2.4,a,1,1,1]);}}
    const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),SC=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0),C=new THREE.Color();
    const inst=(G,Mt,A,col)=>{if(!A.length)return;const im=new THREE.InstancedMesh(G,Mt,A.length);A.forEach((e,k)=>{Q.setFromAxisAngle(Y,e[3]);V.set(e[0],e[1],e[2]);SC.set(e[4],e[5],e[6]);im.setMatrixAt(k,M.compose(V,Q,SC));if(col)im.setColorAt(k,col(C,k));});im.castShadow=G!==lwG&&G!==grG;im.receiveShadow=true;im.frustumCulled=false;out.push(im);};
    const GRN=[[0.09,0.17,0.06],[0.12,0.2,0.07],[0.08,0.15,0.07],[0.15,0.21,0.08],[0.18,0.2,0.08]];
    inst(trkG,trkM,L.trk);inst(crG,crM,L.cr,(c,k)=>c.setRGB(...GRN[k%5]));inst(grG,grM,L.gr);inst(plG,plM,L.pl);inst(shG,crM,L.sh,(c,k)=>{const g=GRN[(k*3)%5];return (k%7===0)?c.setRGB(0.35,0.12,0.2):c.setRGB(g[0]*0.95,g[1]*0.95,g[2]);});inst(lwG,lwM,L.lw);inst(bnG,bnM,L.bn);
    NW.yh=NaN;return out;}
  window.__cortili=T=>yards(T);
  // (v241) pali della luce in legno con i cavi lungo le strade di campagna e di periferia (fuori dai centri), da un lato solo, ogni ~38 m
  const poleG=new THREE.CylinderGeometry(0.1,0.14,8.6,7).translate(0,4.3,0),armG=new THREE.BoxGeometry(0.1,0.1,1.7).translate(0,7.9,0),insG=new THREE.CylinderGeometry(0.05,0.05,0.16,6).translate(0,8.03,0);
  const woodM=new THREE.MeshStandardMaterial({color:0x5b4632,roughness:0.95}),insM=new THREE.MeshStandardMaterial({color:0xd9dfe3,roughness:0.4});const cabM=new THREE.LineBasicMaterial({color:0x222222});
  function poles(T){const out=[],x0=T.i*TS,z0=T.j*TS,S=window.__simb;if(S&&!S.grid)S.bInit();const PM=[],IM=[],LP=[];const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),SC=new THREE.Vector3(1,1,1),Y=new THREE.Vector3(0,1,0);
    for(let ri=0;ri<NW.roads.length;ri++){const R=NW.roads[ri];if(R.b||R.t||R.priv||R.c===0||R.c>7||R.w>10)continue;const xb=R.X,zb=R.Z;let inT=false;for(let i=0;i<R.N;i+=3)if(xb[i]>=x0&&xb[i]<x0+TS&&zb[i]>=z0&&zb[i]<z0+TS){inT=true;break;}if(!inT)continue;
      const sd=(ri*2654435761>>>0)%2?1:-1,tot=R.cum[R.N-1];let prev=null;const ph=((ri*97)%38);
      for(let s=ph+10;s<tot-5;s+=38){let i=0;while(i<R.N-2&&R.cum[i+1]<s)i++;const L=R.cum[i+1]-R.cum[i]||1,t=(s-R.cum[i])/L,tx=(xb[i+1]-xb[i])/L,tz=(zb[i+1]-zb[i])/L,nx=-tz*sd,nz=tx*sd,off=R.w/2+2.6;
        const x=xb[i]+(xb[i+1]-xb[i])*t+nx*off,z=zb[i]+(zb[i+1]-zb[i])*t+nz*off;
        if(x<x0||x>=x0+TS||z<z0||z>=z0+TS){prev=null;continue;}
        const C=NW.cityAt(x,z);const bad=(C&&Math.hypot(x-C.wx,z-C.wz)<C.r1*0.6)||NW.near(x,z,0).some(q=>q.d<q.R.w/2+1.4)||(S&&S.nearB&&S.nearB(x,z,1.2))||(NW.lakeAt&&NW.lakeAt(x,z));
        if(bad){prev=null;continue;}NW.yh=NaN;const g=NW.Hground?NW.Hground(x,z):NW.H(x,z);const ry=Math.atan2(-tz,tx);
        Q.setFromAxisAngle(Y,ry);V.set(x,g,z);M.compose(V,Q,SC);PM.push(M.clone());
        // tre isolatori sulla traversa (che è perpendicolare alla strada): i cavi partono da lì
        const ends=[-0.75,0,0.75].map(o=>[x+nx*o*sd*sd+(-tz)*0*o,g+8.1,z]);const pts=[-0.75,0,0.75].map(o=>{const ax=Math.sin(ry)*0,px=x+(-tz)*o,pz=z+tx*o;return[px,g+8.1,pz];});pts.forEach(p=>{V.set(p[0],p[1]-8.03+g-g,p[2]);});
        for(const p of pts){M.makeTranslation(p[0],p[1]-8.03,p[2]);IM.push(M.clone());}
        if(prev&&Math.hypot(prev[0][0]-x,prev[0][2]-z)<50)for(let k=0;k<3;k++){const a=prev[k],b=pts[k];let qx=a[0],qy=a[1],qz=a[2];for(let m=1;m<=8;m++){const u=m/8,rx=a[0]+(b[0]-a[0])*u,ry2=a[1]+(b[1]-a[1])*u-0.7*4*u*(1-u),rz=a[2]+(b[2]-a[2])*u;LP.push(qx,qy,qz,rx,ry2,rz);qx=rx;qy=ry2;qz=rz;}}
        prev=pts;}}
    const inst=(G,Mt,A)=>{if(!A.length)return;const im=new THREE.InstancedMesh(G,Mt,A.length);A.forEach((m,k)=>im.setMatrixAt(k,m));im.castShadow=true;im.frustumCulled=false;out.push(im);};
    const WZ=window.__HDL&&window.__HDL.wz;if(WZ){for(const{G,m}of WZ)inst(G,m,PM);}else inst(poleG,woodM,PM);inst(armG,woodM,PM);inst(insG,insM,IM);   // (v246) palo in cemento vero, se il modello è caricato
    if(LP.length){const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(LP,3));const ls=new THREE.LineSegments(G,cabM);ls.frustumCulled=false;out.push(ls);}
    NW.yh=NaN;return out;}
  window.__poli=T=>poles(T);
  window.__toponimi=(T,D,S,a,b,F)=>build(T,D,S,a,b,F);window.__topoJT=JT;
  return {build,JT};}catch(e){console.warn('toponomastica',e);return null;}})();
