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
  function build(T,DOORS,SP,sx0,sz0){const out=[],x0=T.i*TS,z0=T.j*TS,tk=T.i+','+T.j;
    // ---------- targhe agli incroci ----------
    const J=JT.get(tk);if(J&&J.length){const names=[...new Set(J.map(j=>j.R.n))].slice(0,16),tex=nameTex(names),M=new THREE.MeshStandardMaterial({map:tex,roughness:0.6});
      const P=[],U=[],I=[],PP=[],PI=[];
      const quad=(cx,cy,cz,ux,uz,w,h,v0,v1)=>{const s=P.length/3;P.push(cx-ux*w/2,cy-h/2,cz-uz*w/2,cx+ux*w/2,cy-h/2,cz+uz*w/2,cx-ux*w/2,cy+h/2,cz-uz*w/2,cx+ux*w/2,cy+h/2,cz+uz*w/2);U.push(0,v0,1,v0,0,v1,1,v1);I.push(s,s+1,s+2,s+1,s+3,s+2);};
      const pole=(x,y,z,h)=>{const s=PP.length/3,r=0.035;for(const[a,b]of[[-r,-r],[r,-r],[r,r],[-r,r]])PP.push(x+a,y,z+b,x+a,y+h,z+b);for(let k=0;k<4;k++){const a=s+k*2,b=s+((k+1)%4)*2;PI.push(a,b,a+1,b,b+1,a+1);}};
      for(const j of J){const R=j.R,k=names.indexOf(R.n);if(k<0)continue;
        // si scende lungo la via di 7 m dall'incrocio e ci si mette sull'angolo del marciapiede a destra
        const dirn=j.i<R.N-1?1:-1,ni=j.i+dirn;if(ni<0||ni>=R.N)continue;let dx=R.X[ni]-j.x,dz=R.Z[ni]-j.z;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;const d=Math.min(7,l*0.8),off=R.w/2+0.9;
        const x=j.x+dx*d-dz*off,z=j.z+dz*d+dx*off;if(x<x0-20||x>x0+TS+20||z<z0-20||z>z0+TS+20)continue;
        const g=H0(x,z);pole(x,g,z,2.75);const v1=1-k/names.length,v0=1-(k+1)/names.length;quad(x-dz*0.012,g+2.45,z+dx*0.012,dx,dz,1.15,0.29,v0,v1);quad(x+dz*0.012,g+2.45,z-dx*0.012,-dx,-dz,1.15,0.29,v0,v1);}   // due facce, leggibili da tutti e due i lati
      if(I.length){const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));G.setIndex(I);G.computeVertexNormals();out.push(new THREE.Mesh(G,M));}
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
    NW.yh=NaN;return out;}
  window.__toponimi=(T,D,S,a,b)=>build(T,D,S,a,b);window.__topoJT=JT;
  return {build,JT};}catch(e){console.warn('toponomastica',e);return null;}})();
