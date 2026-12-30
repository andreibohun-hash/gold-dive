/* Baron Bulk's right paw. Local units are one mint diameter, +Z toward us.
   Render after clearDepth(), with autoClear off. No renderer state is touched. */
(function () {
'use strict';
const PAW = {
  catchTime:.18,       // external flying disc hands over to this scene
  nextTime:.20,        // earliest appearance after a throw
  portrait:[.735,.624,.23], // rest x, y, diameter / width
  wide:[.71,.64,.217]       // rest x, y, diameter / height
};
const {sin,cos,PI,exp,sqrt,min,max}=Math;
const clamp=t=>max(0,min(1,t));
const mix=(a,b,t)=>a+(b-a)*t;
function ramp(a,b,t) {
  const x=clamp((t-a)/(b-a));
  return x*x*(3-2*x);
}
const bell=(x,w)=>exp(-x*x/(w*w));

window.createPaw=function createPaw(T,mint) {
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-.5,.5,.5,-.5,.01,6);
  camera.position.z=3;
  const V=(...p)=>new T.Vector3(...p);
  const rig=new T.Group();
  scene.add(rig);
  const held=new T.Group();
  rig.add(held);
  const coin=new T.Mesh(mint.geometry,mint.materials[0]);
  coin.name='Selected coin';
  coin.rotation.x=PI/2;
  held.add(coin);

  // Deterministic short pile, filtered down to the last mip for phone sizes.
  function napMap() {
    function mulberry32(seed) {
      return ()=>{
        let i=seed+=0x6D2B79F5;
        i=Math.imul(i^i>>>15,i|1);
        i^=i+Math.imul(i^i>>>7,i|61);
        return ((i^i>>>14)>>>0)/4294967296;
      };
    }
    const next=mulberry32(529), a=new Uint8Array(128*128);
    for(let i=0;i<a.length;i++) a[i]=next()*256;
    const map=new T.DataTexture(a,128,128,T.RedFormat);
    map.generateMipmaps=true;
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.minFilter=T.LinearMipmapLinearFilter; map.magFilter=T.LinearFilter;
    map.needsUpdate=true;
    return map;
  }

  // The fur, suede pads, enamel and gold share a studio. Contact is evaluated
  // in the coin frame, so the chocolate webbing lights up as the fingers open.
  const cloth=new T.ShaderMaterial({
    uniforms:{nap:{value:napMap()},grip:{value:1},spread:{value:0}},
    vertexShader:`
      attribute vec3 pigment;
      attribute float finish;
      varying vec3 vN, vP, vBase;
      varying float vFinish;
      varying vec2 vUV;
      void main(){
        vP=position;
        vN=normalMatrix*normal;
        vBase=pigment; vUV=uv; vFinish=finish;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      uniform sampler2D nap;
      uniform float grip,spread;
      varying vec3 vN, vP, vBase;
      varying float vFinish;
      varying vec2 vUV;
      float strip(float x,float w){return 1.-smoothstep(.0,w,abs(x));}
      void main(){
        vec3 n=normalize(vN);
        vec3 r=reflect(vec3(0.,0.,-1.),n);
        vec3 key=normalize(vec3(-.69,.92,.72));
        float top=dot(key,n);
        float edge=pow(1.-clamp(n.z,0.,1.),2.);
        float roll=.5+.5*top;
        vec3 warm=vec3(1.,.72,.49), sky=vec3(.69,.85,1.);
        vec3 rgb=vBase*(vec3(.32,.23,.26)+1.16*roll*roll*vec3(1.,.90,.82));
        rgb+=.041*warm*pow(max(top,0.),13.);
        vec2 napScale=vFinish<-.5?vec2(4.,4.):vec2(1.35,1.3);
        float grain=texture2D(nap,vUV*napScale).r-.5;
        if(vFinish<1.5){
          float rim=.208+.88*smoothstep(-.39,.74,n.y+n.x*.66);
          rgb+=edge*rim*(.55*warm+vBase);
          rgb+=vBase*.32*max(.0,n.x);
          rgb+=warm*.036*pow(max(0.,dot(n,normalize(vec3(-.72,.66,.54)))),18.);
          rgb*=1.-.33*strip(dot(vP.xy-vec2(.65,-.837),vec2(-.62,.784))+.146,.21);
          rgb*=1.+grain*(vFinish<.5?.325:.16);
          if(vFinish>.5) {
            // The broad metacarpal pad and four soft fingertip beans.
            bool palm=vFinish>1.15;
            vec2 q=palm?(vUV-vec2(.497,.344))*vec2(9.3,6.11):
                        (vUV-vec2(.499,.787))*vec2(8.7,6.72);
            if(palm)q.y-=.20*cos(4.5*q.x);
            float d=length(q);
            float strength=palm?1.:smoothstep(.42,.93,spread);
            rgb*=1.-strength*.46*strip(d-.94,.245);
            float sheen=strip(length(q+vec2(.24,-.42)),.32);
            vec3 pad=vec3(.67,.142,.065)*(.91+.25*roll+.24*q.y-.29*d*d+.14*grain)+vec3(.32,.147,.069)*sheen;
            rgb=mix(rgb,pad,strength*(1.-smoothstep(.82,.94,d)));
          }
          float coin=1.-smoothstep(.415,.67,length(vP.xy));
          float occlusion=coin*(1.-smoothstep(-.09,.1,vP.z));
          rgb*=1.-grip*.79*occlusion;
          float fold=abs(dot(vP.xy-vec2(.65,-.837),vec2(-.62,.784)));
          rgb*=.98-.38*strip(fold-.14,.13);
          if(vFinish>1.15)rgb*=1.-.49*(1.-smoothstep(.15,.295,length(vP.xy-vec2(.59,-.34))));
        }else if(vFinish<2.5){
          rgb+=.116*sky*strip(r.y-.3*r.x-.46,.18)+.21*edge*sky;
          rgb*=1.-.58*strip(abs(dot(vP.xy-vec2(.65,-.837),vec2(-.62,.784)))-.104,.031);
        }else{
          float stripe=r.y+.48*r.x;
          float broad=smoothstep(.22,.95,stripe);
          float flash=strip(stripe-.09,.16)+strip(stripe+.69,.12);
          rgb=vBase*(.28+.65*roll+.43*strip(stripe+.44,.25))+
            vec3(1.,.91,.54)*(flash*.93+broad*.78+edge*.54);
        }
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
      }
    `
  });

  // One indexed buffer per independently moving part. Two matching sweeps
  // describe a closed and an extended finger, including its fleshy end cap.
  function part(name) {
    const xyz=[], normal=[], pigment=[], finish=[], uv=[], indices=[];
    function append(g,paint,kind=0) {
      const first=xyz.length/3, a=g.attributes;
      for(let i=0;i<a.position.count;i++) {
        const u=a.uv.getX(i),v=a.uv.getY(i);
        const c=typeof paint==='function'?paint(u,v):paint;
        xyz.push(a.position.getX(i),a.position.getY(i),a.position.getZ(i));
        normal.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i));
        uv.push(u,v); pigment.push(c.r,c.g,c.b); finish.push(kind);
      }
      for(const i of g.index.array) indices.push(first+i);
    }
    function bake() {
      const g=new T.BufferGeometry();
      for(const [k,a,d] of [['position',xyz,3],['normal',normal,3],['uv',uv,2],['pigment',pigment,3],['finish',finish,1]])
        g.setAttribute(k,new T.Float32BufferAttribute(a,d));
      g.setIndex(indices);
      const obj=new T.Mesh(g,cloth);
      obj.name=name;
      rig.add(obj);
      return obj;
    }
    return {append,bake};
  }
  const C=hex=>new T.Color(hex);
  const chocolate=C(0x743221), chestnut=C(0xb95828), honey=C(0xcf7136);
  const gold=C(0xffaf14), pool=C(0x00c5bf), sea=C(0x006276);
  const shade=(c,k)=>c.clone().multiplyScalar(k);

  // Cross sections follow a transported frame. Each key is [x,y,z,width,depth].
  function sweep(keys,rows=22,cols=18,path) {
    const curve=new T.CatmullRomCurve3(keys.map(k=>V(...k.slice(0,3))),false,'catmullrom',.45);
    const xyz=[],uv=[],idx=[];
    const across=V(),front=V(0,0,1),p=V();
    for(let j=0;j<=rows;j++) {
      const t=j/rows, h=t*(keys.length-1), i=min(keys.length-2,Math.floor(h)), s=h-i;
      const center=curve.getPoint(t), axis=curve.getTangent(t);
      across.crossVectors(axis,front).normalize();
      front.crossVectors(across,axis).normalize();
      function radius(d) {
        const a=keys[i][d],b=keys[i+1][d];
        const m=keys[max(0,i-1)][d],n=keys[min(keys.length-1,i+2)][d];
        const left=i===0?b*b-a*a:(b*b-m*m)*.5;
        const right=i===keys.length-2?b*b-a*a:(n*n-a*a)*.5;
        return sqrt(max(0,mix(a*a,b*b,s*s*(3-2*s))+s*(1-s)*((1-s)*left-s*right)));
      }
      const w=radius(3),depth=radius(4);
      if(path) path.push({center,w,depth});
      for(let k=0;k<=cols;k++) {
        const u=k/cols,a=(u-.5)*2*PI;
        p.copy(center).addScaledVector(across,w*sin(a)).addScaledVector(front,depth*cos(a));
        xyz.push(p.x,p.y,p.z); uv.push(u,t);
        if(k<cols&&j<rows) {
          const q=k+j*(cols+1);
          idx.push(q,q+1,q+cols+1,q+1,q+cols+2,q+cols+1);
        }
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(idx);g.computeVertexNormals();
    return g;
  }
  function oval(batch,p,size,c,kind=0,roll=0) {
    const geom=size[0]<.07?new T.SphereGeometry(1,10,7):new T.SphereGeometry(1,20,11);
    geom.scale(...size).rotateZ(roll).translate(...p);
    batch.append(geom,c,kind);
  }
  function sculptPalm() {
    const palm=part('Palm and web');
    palm.append(sweep([
      [.708,-.913,.094,.267,.216],[.589,-.745,-.014,.327,.256],
      [.458,-.533,-.124,.402,.284],[.34,-.324,-.237,.434,.23],
      [.271,-.159,-.28,.393,.18],[.24,-.042,-.277,.31,.149],
      [.254,.055,-.26,.181,.113],[.264,.089,-.272,.002,.002]
    ],28,32),(u,v)=>chocolate.clone().lerp(chestnut,.79*bell(v-.066,.216))
      .multiplyScalar(1-.43*bell(v-.118,.083)-.61*bell(v-.584,.18)),1.3);
    return palm.bake();
  }

  // The cuff sweeps back toward the viewer. Brass welts, a recessed enamel
  // clasp and its embossed paw-print are all baked into the sleeve.
  function sculptSleeve() {
    const batch=part('Cuff and forearm');
    const roll=.669, axis=V(-sin(roll),cos(roll),0), center=V(.65,-.837,.087);
    const point=(x,y,z)=>[center.x+cos(roll)*x+axis.x*y,center.y+sin(roll)*x+axis.y*y,center.z+z];
    batch.append(sweep([
      [...point(.38,-4,1.3),.528,.471],[...point(.125,-2,.67),.476,.422],
      [...point(0,-.8,.26),.391,.378],[...point(0,-.18,.047),.338,.314],
      [...point(0,.01,0),.273,.21]
    ],20,24),(u,v)=>chestnut.clone().lerp(honey,.35*bell(u-.39,.12))
      .multiplyScalar(1-.81*bell(v-.848,.158)),-1);
    function band(y,r,w,b,c,kind) {
      const g=new T.CylinderGeometry(r,r,w,28,1,false);
      g.scale(1,1,.92).rotateZ(roll).translate(...point(0,y,0));
      batch.append(g,c,kind);
      for(const side of [-1,1]) {
        const ring=new T.TorusGeometry(r,b,7,28);
        ring.scale(1,.92,1).rotateX(-PI/2).rotateZ(roll).translate(...point(0,y+side*w/2,0));
        batch.append(ring,c,kind);
      }
    }
    band(0,.366,.204,.016,pool,2);
    for(const s of [-1,1]) band(.116*s,.376,.029,.015,gold,3);
    oval(batch,point(-.041,0,.331),[.151,.146,.048],gold,3,roll);
    oval(batch,point(-.041,0,.358),[.118,.115,.039],sea,2,roll);
    oval(batch,point(-.041,-.028,.393),[.057,.039,.015],gold,3,roll);
    for(let i=-1;i<=1;i++) oval(batch,point(-.041+.051*i,.045-.015*i*i,.391),[.019,.026,.014],gold,3,roll-i*.35);
    for(const i of [-1,1]) oval(batch,point(-.041+.217*i,0,.282+.017*i),[.026,.03,.035],gold,3,roll);
    return batch.bake();
  }
  // Interpolate spines and transport the sections over the new path. Blending
  // vertices directly would flatten the two fingertips when they turn over.
  const curls=[], bones={};
  const rows=24, cols=18;
  const ring=Array.from({length:cols+1},(_,i)=>[sin((i/cols-.5)*2*PI),cos((i/cols-.5)*2*PI)]);
  function bendFinger(mesh,a,b,name,delay) {
    const target=mesh.geometry.attributes;
    for(const key of ['position','normal']) target[key].setUsage(T.DynamicDrawUsage);
    const axis=V(),across=V(),front=V(),v=V(),norm=V(),spine=a.map(()=>V());
    const under=name==='Ring'||name==='Little';
    bones[name]=spine;
    // Keep the tip travelling along the tangent during the uncurl.
    const short=name==='Little';
    const middle=under?new T.CatmullRomCurve3([
      a[0].center,V(.164,short?-.456:-.307,-.193),V(-.023,short?-.471:-.293,-.128),
      V(-.155,short?-.485:-.295,-.046),V(-.289,short?-.487:-.297,.043),
      V(-.379,short?-.492:-.3,.114),V(-.449,short?-.496:-.292,.169)
    ]).getPoints(rows):null;
    let last=-1;
    curls.push(opening=>{
      const k=ramp(delay,1,opening);
      if(last===k)return;
      last=k;
      for(let j=0;j<=rows;j++) {
        const c=spine[j].lerpVectors(a[j].center,b[j].center,k);
        const travel=sin(PI*k)*ramp(.16,.88,j/rows);
        if(under) {
          v.lerpVectors(a[j].center,b[j].center,.5);
          c.addScaledVector(v.subVectors(middle[j],v),4*k*(1-k));
        }else if(name==='Thumb')c.x+=.057*travel;
      }
      front.set(0,0,1);
      for(let j=0;j<=rows;j++) {
        const pre=max(0,j-1),post=min(rows,j+1);
        axis.subVectors(spine[post],spine[pre]);
        const length=max(axis.length(),.00001);
        axis.divideScalar(length);
        across.crossVectors(axis,front).normalize();
        front.crossVectors(across,axis).normalize();
        const w=mix(a[j].w,b[j].w,k),depth=mix(a[j].depth,b[j].depth,k);
        const slope=mix(a[post].w-a[pre].w,b[post].w-b[pre].w,k)/length;
        for(let i=0;i<=cols;i++){
          const idx=j*(cols+1)+i, x=ring[i][0],z=ring[i][1];
          v.copy(spine[j]);
          if(j<rows)v.addScaledVector(across,x*w).addScaledVector(front,z*depth);
          norm.copy(across).multiplyScalar(x).addScaledVector(front,z*w/depth).addScaledVector(axis,-slope).normalize();
          target.position.setXYZ(idx,v.x,v.y,v.z);
          target.normal.setXYZ(idx,norm.x,norm.y,norm.z);
        }
      }
      target.position.needsUpdate=target.normal.needsUpdate=true;
    });
  }
  function digit(name,closed,open,delay) {
    const partA=part(name),thumb=name==='Thumb';
    const a=[],b=[];
    sweep(open,rows,cols,b);
    partA.append(sweep(closed,rows,cols,a),(u,v)=>{
      const base=chocolate.clone().lerp(chestnut,.69*bell(v-.785,.25)+.38*bell(v,.148));
      const occlusion=.36*bell(v-.216,.143)+.16*bell(v-.54,.049);
      return shade(base,1-occlusion+.12*bell(u-.41,.144));
    },thumb?0:1);
    const finger=partA.bake();
    finger.frustumCulled=false;
    bendFinger(finger,a,b,name,delay);
  }
  function sculptFingers() {
    // The index and middle fingers brace the back of the disc.
    for(let i=0;i<2;i++) {
      const x=.183+.242*i, y=.542-.174*i;
      digit(i?'Index':'Middle',[
        [x+.167,-.359,-.254,.162,.126],[x+.151,-.141,-.242,.168,.141],
        [x+.119,y-.35,-.223,.154,.132],[x+.085,y-.204,-.2,.141,.129],
        [x+.034,y-.111,-.164,.136,.128],[x,y-.046,-.108,.109,.106],[x-.03,y,-.069,.003,.003]
      ],[
        [x+.167,-.359,-.254,.162,.126],[x+.124,-.141,-.242,.168,.141],
        [x+.062,.058,-.226,.145,.131],[x+.019,.226,-.234,.137,.126],
        [x-.021,.373,-.263,.132,.124],[x-.048,.456,-.314,.103,.096],[x-.078,.522,-.376,.003,.003]
      ].map((k,j)=>[k[0]+j*.014*(2*i-1),k[1]+.053*sin(j*.46),...k.slice(2)]),.035*i);
    }
    // Two hooked fingers support the bottom lip.
    for(let i=0;i<2;i++) {
      const x=-.187+.236*i, y=-.464-.086*i;
      digit(i?'Little':'Ring',[
        [.357,-.351-i*.116,-.206,.184,.146],[.197,-.337-i*.135,-.185,.177,.142],
        [x+.122,y+.043,-.134,.148,.127],[x+.019,y,-.04,.136,.117],
        [x-.024,y+.003,.061,.132,.115],[x-.007,y+.047,.133,.105,.093],[x+.025,y+.102,.155,.003,.003]
      ],[
        [.357,-.351-i*.116,-.206,.184,.146],[.177,-.221-i*.14,-.216,.168,.142],
        [-.015,-.09-i*.134,-.228,.147,.13],[-.169,.059-i*.18,-.223,.131,.119],
        [-.277,.162-i*.215,-.251,.128,.116],[-.338,.208-i*.259,-.297,.106,.091],[-.396,.25-i*.297,-.35,.003,.003]
      ].map((k,j)=>[k[0]-.023*j*i,k[1],...k.slice(2)]),
      .11+.081*i);
    }
    digit('Thumb',[
      [.542,-.627,-.066,.15,.13],[.613,-.469,.028,.18,.166],
      [.597,-.319,.123,.179,.154],[.521,-.223,.168,.152,.132],
      [.457,-.184,.216,.145,.136],[.396,-.159,.227,.112,.111],[.321,-.145,.223,.003,.003]
    ],[
      [.515,-.614,-.106,.151,.133],[.672,-.478,.07,.187,.178],
      [.761,-.266,.117,.179,.154],[.8,-.091,.132,.152,.132],
      [.811,.065,.114,.138,.131],[.822,.15,.085,.109,.108],[.823,.218,.056,.003,.003]
    ],0);
  }
  // A scalloped membrane lies behind the fingers. It folds into the palm
  // as the two support fingers curl under the rim.
  function sculptWeb() {
    const web=part('Chocolate webbing');
    const strips=[['Little','Ring'],['Ring','Middle'],['Middle','Index'],['Index','Thumb']];
    const seg=10;
    for(let i=0;i<strips.length;i++) web.append(new T.PlaneGeometry(1,1,seg,seg),C(0x743124));
    const skin=web.bake(),g=skin.geometry;
    skin.frustumCulled=false;
    const pos=g.attributes.position;
    pos.setUsage(T.DynamicDrawUsage);
    const v=V(),base=V(.331,-.318,-.287);
    let last=-1;
    curls.push(k=>{
      if(k===last)return;
      last=k;
      skin.visible=k>.29;
      if(!skin.visible)return;
      let p=0;
      const weight=ramp(.29,.84,k);
      for(const [a,b] of strips) {
        const h=a==='Index'?11:18;
        for(let j=0;j<=seg;j++){
          const row=h-j;
          for(let i=0;i<=seg;i++){
            const t=i/seg;
            v.lerpVectors(bones[a][row],bones[b][row],t);
            v.lerp(base,(1-weight)*.85+weight*(.247*sin(PI*t)+.06*j/seg));
            v.z-=.084-.031*bell(j,2);
            pos.setXYZ(p++,v.x,v.y,v.z);
          }
        }
      }
      pos.needsUpdate=true;
      g.computeVertexNormals();
    });
  }
  sculptSleeve();
  sculptPalm();
  sculptFingers();
  sculptWeb(); // Samples the current finger spines.
  // Finger contact patch on the front die, independent of mint's shared shaders.
  const contact=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{pressure:cloth.uniforms.grip},
    vertexShader:`
      varying vec2 p;
      void main(){
        p=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec2 p;
      uniform float pressure;
      void main(){
        float thumb=1.-smoothstep(.134,.211,distance(p,vec2(.48,-.226)));
        float pinky=1.-smoothstep(.12,.181,distance(p,vec2(.053,-.55)));
        float ring=1.-smoothstep(.121,.174,distance(p,vec2(-.185,-.466)));
        gl_FragColor=vec4(.092,.014,.006,.56*pressure*max(thumb,max(pinky,ring))*(1.-smoothstep(.476,.48,length(p))));
        #include <colorspace_fragment>
      }
    `
  }));
  contact.position.z=.073;
  held.add(contact);

  let lastAspect=0;
  const offset=V();
  function pose(t,{aspect=390/844,metal=-1,walk=0,step=0,swayX=0,swayY=0,pick=99,toss=99,swap=99,reduced=false}) {
    if(lastAspect!==aspect) {
      camera.left=-aspect*.5;
      camera.right=aspect*.5;
      camera.updateProjectionMatrix();
      lastAspect=aspect;
    }
    const wide=ramp(.62,1.58,aspect), portrait=PAW.portrait, landscape=PAW.wide;
    const d=min(portrait[2]*aspect,landscape[2]), dx=d/aspect;
    const restX=mix(portrait[0],landscape[0],wide), restY=mix(portrait[1],landscape[1],wide);
    const motion=reduced?0:1, action=reduced ? .28:1;
    const breathing=sin(2.64*t)*motion, stride=sin(step)*walk*motion, bob=cos(step*2)*walk*motion;
    const catching=1-ramp(.13,.25,pick), incoming=1-ramp(0,.172,pick);
    const impact=ramp(.136,.214,pick)*(1-ramp(.214,.39,pick));
    const flick=ramp(0,.112,toss)*(1-ramp(.112,.297,toss));
    const reload=ramp(.123,.227,toss)*(1-ramp(.227,.427,toss));
    const change=ramp(0,.054,swap)*(1-ramp(.054,.246,swap));
    const empty=metal<0;
    const lowered=empty&&pick>=PAW.catchTime?ramp(.135,.396,toss):incoming;
    const opening=clamp(max(catching,flick,reload*.81,change*.28,empty ? .57*ramp(.125,.3,toss):0));
    const drift=.046*stride-.078*motion*swayX+.017*breathing;
    const lift=.034*bob+.017*breathing+.061*motion*swayY;
    // While the paw is off screen the caller still needs a stable landing
    // point for its flying coin. Only the empty hand follows this extra arc.
    const x=restX+dx*(drift+action*(-.195*flick+.095*reload+.059*change));
    const y=restY+d*(lift+action*(.109*impact-.368*flick+.244*reload+.133*change));
    const scale=1+action*(-.184*flick-.054*reload-.074*change+.039*impact);
    rig.scale.setScalar(d*scale*(1-.39*lowered));
    rig.rotation.set(-.124+.044*breathing-.073*bob+.14*motion*swayY+action*(.26*flick-.12*impact),
      -.201+.041*stride+.132*motion*swayX+.029*breathing+action*(.24*reload-.17*catching),
      -.082+.035*stride+.053*motion*swayX+action*(.21*flick-.116*change-.1*impact),'ZXY');
    const reveal=ramp(PAW.nextTime,.316,toss);
    const coinScale=(toss<PAW.nextTime?1:mix(reduced ? .87:.23,1,reveal))*(1-.14*action*change);
    held.scale.setScalar(coinScale);
    held.position.z=toss<PAW.nextTime?0:.19*(1-reveal)+.065*catching;
    offset.copy(held.position).applyQuaternion(rig.quaternion).multiplyScalar(rig.scale.x);
    rig.position.set((x-.5)*aspect+((1-restX)*aspect+.66*d)*lowered-offset.x,
      .5-y-(1-restY+.5*d)*lowered-offset.y,0);
    held.rotation.set(action*(1-reveal)*.36,change*.235*action,-.15*change*action);
    held.visible=!empty&&pick>=PAW.catchTime&&toss>=PAW.nextTime;
    if(!empty)coin.material=mint.materials[metal];
    rig.visible=lowered<1;
    if(rig.visible)for(const curl of curls)curl(opening);
    cloth.uniforms.spread.value=opening;
    cloth.uniforms.grip.value=held.visible?(1-opening)*reveal:0;
    return {x,y,size:d*scale*coinScale};
  }
  pose(0,{});
  return {scene,camera,pose};
};
})();
