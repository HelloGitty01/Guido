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
  function build(T,DOORS,SP,sx0,sz0){const out=[],x0=T.i*TS,z0=T.j*TS,tk=T.i+','+T.j;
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
        if(!hit)continue;const ow=hit.o-0.12,x=hit.ax+hit.px*ow,z=hit.az+hit.pz*ow;if(x<x0-20||x>x0+TS+20||z<z0-20||z>z0+TS+20)continue;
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
  window.__toponimi=(T,D,S,a,b)=>build(T,D,S,a,b);window.__topoJT=JT;
  return {build,JT};}catch(e){console.warn('toponomastica',e);return null;}})();
