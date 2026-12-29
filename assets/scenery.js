/* Shared three.js art helpers. Objects are authored in Y up, looking from +Z. */
(function(){
'use strict';
const T=THREE;
const {sin,cos,min,max,PI,exp,sqrt,pow}=Math;
const TAU=2*PI;
const clamp=(t,a=0,b=1)=>max(a,min(b,t));
const mix=(a,b,t)=>a+(b-a)*t;
const step=(a,b,t)=>clamp((t-a)/(b-a));
const smooth=t=>(t=clamp(t),t*t*(3-2*t));
const ease=t=>1-(1-clamp(t))**3;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const color=hex=>new T.Color(hex);
function light(scene){
  const hemi = new T.HemisphereLight(0xfff6ec,0xffc694,1.58);
  const key = new T.DirectionalLight(0xfff0cc,2.4);key.position.set(-5,9,6);
  const rim = new T.DirectionalLight(0xffdeb0,2.1);rim.position.set(4,5,-5);
  const fill = new T.DirectionalLight(0xbcdeff,.74);fill.position.set(5,3,4);
  scene.add(hemi,key,rim,fill);
}
function mesh(parent,geo,material,x=0,y=0,z=0){
  const obj=new T.Mesh(geo,material);
  obj.position.set(x,y,z);parent.add(obj);return obj;
}
function group(parent,x=0,y=0,z=0){
  const obj=new T.Group();
  obj.position.set(x,y,z);parent.add(obj);return obj;
}
const solid=(value,roughness=.42,metalness=.1)=>new T.MeshStandardMaterial({color:value,roughness,metalness});
const paint=value=>new T.MeshBasicMaterial({color:value});
function box(parent,material,w,h,d,x=0,y=0,z=0){
  return mesh(parent,new T.BoxGeometry(w,h,d),material,x,y,z);
}
// Beveled rounded prism. The shape lies in XY, the extrusion follows Z.
function rounded(w,h,d,r,b=.02,segments=3){
  b=min(b,d*.49,r*.95);
  const a=w/2-b,k=h/2-b;
  r=min(r-b,a-.0001,k-.0001);
  const s=new T.Shape();
  s.moveTo(-a+r,-k);s.lineTo(a-r,-k);s.absarc(a-r,-k+r,r,-PI/2,0);
  s.lineTo(a,k-r);s.absarc(a-r,k-r,r,0,PI/2);
  s.lineTo(-a+r,k);s.absarc(-a+r,k-r,r,PI/2,PI);
  s.lineTo(-a,-k+r);s.absarc(-a+r,-k+r,r,PI,1.5*PI);
  s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth:d-b*2,bevelSegments:2,steps:1,bevelEnabled:b>0,bevelSize:b,bevelThickness:b,curveSegments:segments});
  return g.translate(0,0,-d/2+b);
}
function tile(parent,m,w,h,d,r,x=0,y=0,z=0,b=.02){
  return mesh(parent,rounded(w,h,d,r,b),m,x,y,z);
}
function slab(parent,m,w,h,d,r,x=0,y=0,z=0,b=.02){
  const o=tile(parent,m,w,d,h,r,x,y,z,b);
  o.rotation.x=-PI/2;
  return o;
}
function tube(parent,m,r,h,x,y,z,segments=16){
  return mesh(parent,new T.CylinderGeometry(r,r,h,segments),m,x,y,z);
}
function ring(parent,mat,r,t,x,y,z){
  const o=mesh(parent,new T.TorusGeometry(r,t,8,48),mat,x,y,z);
  o.rotation.x=-PI/2;
  return o;
}
function bead(parent,mat,r,x,y,z){
  return mesh(parent,new T.SphereGeometry(r,12,8),mat,x,y,z);
}
// Combine all the rigid mesh parts sharing a material in their parent's space.
// This keeps the ornamental rivets, hinges and milled profiles out of draw calls.
function fuse(parent){
  parent.updateWorldMatrix(true,true);
  const inv=parent.matrixWorld.clone().invert(),lists=new Map(),normal=new T.Matrix3(),vec=V();
  parent.traverse(node=>{
    if(!node.isMesh||node.isInstancedMesh||node.material.map||node.userData.dynamic)return;
    const geo=node.geometry,m=node.material;
    const mat=new T.Matrix4().multiplyMatrices(inv,node.matrixWorld);
    normal.getNormalMatrix(mat);
    if(!lists.has(m))lists.set(m,{p:[],n:[],idx:[],nodes:[]});
    const {p,n,idx,nodes}=lists.get(m),start=p.length/3;
    const pos=geo.attributes.position,nor=geo.attributes.normal;
    for(let i=0;i<pos.count;i++){
      vec.fromBufferAttribute(pos,i).applyMatrix4(mat);p.push(vec.x,vec.y,vec.z);
      vec.fromBufferAttribute(nor,i).applyNormalMatrix(normal);n.push(vec.x,vec.y,vec.z);
    }
    const a=geo.index?.array;
    for(let i=0;i<(a?a.length:pos.count);i++)idx.push(start+(a?a[i]:i));
    nodes.push(node);
  });
  for(const [mat,{p,n,idx,nodes}] of lists){
    if(nodes.length<2)continue;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
    g.setIndex(idx);mesh(parent,g,mat);
    for(const node of nodes)node.removeFromParent();
  }
}
function canvasMap(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const ctx=c.getContext('2d');draw(ctx,w,h);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  return map;
}
const maps={};
function glowMap(star=false){
  const key=star?'star':'soft';
  if(maps[key])return maps[key];
  return maps[key]=canvasMap(128,128,c=>{
    c.translate(64,64);
    const g=c.createRadialGradient(0,0,0,0,0,64);
    g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.24,'rgba(255,255,255,.62)');
    g.addColorStop(.66,'rgba(255,255,255,.16)');g.addColorStop(1,'rgba(255,255,255,0)');
    c.fillStyle=g;c.fillRect(-64,-64,128,128);
    if(star){
      c.fillStyle='#fff';c.beginPath();c.moveTo(0,-64);
      c.quadraticCurveTo(3,-5,50,0);c.quadraticCurveTo(3,5,0,64);
      c.quadraticCurveTo(-3,5,-50,0);c.quadraticCurveTo(-3,-5,0,-64);
      c.fill();
    }
  });
}
function halo(parent,tint,size,x,y,z,power=.45,star=false){
  const obj=new T.Sprite(new T.SpriteMaterial({map:glowMap(star),color:tint,blending:T.AdditiveBlending,opacity:power,depthWrite:false,transparent:true}));
  obj.scale.setScalar(size);obj.position.set(x,y,z);parent.add(obj);
  return obj;
}
function shadow(parent,w,d,x,y,z,strength=.65){
  const mat=new T.MeshBasicMaterial({color:0x160d17,map:glowMap(),transparent:true,opacity:strength,depthWrite:false});
  const obj=mesh(parent,new T.PlaneGeometry(w,d),mat,x,y,z);
  obj.rotation.x=-PI/2;
  return obj;
}
// Geometry is shared for each of the three metals. Fast path with one mutable
// transform per batch for the pool, the playable coins, the deck and the spray.
function coinBatch(parent,mint,limit,low=false,types=[0,1,2]){
  const d=new T.Object3D(),c=color(0xffffff),batches=[];
  d.rotation.order='ZXY';
  for(const type of types){
    const obj=new T.InstancedMesh(low?mint.lowGeometry:mint.geometry,mint.materials[type],limit);
    obj.count=0;obj.frustumCulled=false;obj.setColorAt(0,c);
    obj.instanceMatrix.setUsage(T.DynamicDrawUsage);obj.instanceColor.setUsage(T.DynamicDrawUsage);
    parent.add(obj);batches[type]=obj;
  }
  function begin(){for(const b of batches)if(b)b.count=0;}
  function add(type,x,y,z,size,pitch=0,yaw=0,roll=0,lum=1){
    const obj=batches[type],i=obj.count++;
    d.position.set(x,y,z);d.rotation.set(pitch,yaw,roll);
    d.scale.setScalar(size);d.updateMatrix();
    obj.setMatrixAt(i,d.matrix);
    c.setRGB(lum,lum,lum);obj.setColorAt(i,c);
  }
  function end(){
    for(const b of batches)if(b){
      b.visible=b.count>0;
      if(!b.count)continue;
      b.instanceMatrix.clearUpdateRanges();b.instanceMatrix.addUpdateRange(0,b.count*16);
      b.instanceColor.clearUpdateRanges();b.instanceColor.addUpdateRange(0,b.count*3);
      b.instanceMatrix.needsUpdate=b.instanceColor.needsUpdate=true;
    }
  }
  return {begin,add,end,batches};
}
// Brushed brass edge, striped enamel and a real springboard pivot.
function springboard(parent){
  const base=group(parent,0,1.78,-4.8);
  const deck=group(base),gold=solid(0xffb025,.32,.26),edge=solid(0xffe681,.34,.15);
  const blue=solid(0x066177),teal=solid(0x009d9b),dark=solid(0x073143),white=solid(0xfff2cb);
  slab(deck,dark,1.42,.16,3.72,.17,0,-.165,1.86,.035);
  slab(deck,gold,1.48,.065,3.78,.2,0,-.093,1.86,.022);
  slab(deck,edge,1.46,.027,3.77,.2,0,-.056,1.86,.008);
  slab(deck,teal,1.43,.052,3.74,.19,0,-.026,1.86,.014);
  for(const s of [-1,1]){
    slab(deck,white,.043,.012,3.41,.016,s*.592,.002,1.88);
    slab(deck,blue,.035,.01,3.41,.012,s*.513,.003,1.88);
    tube(base,blue,.109,1.97,s*.5,-1.19,.47);
    for(const y of [-.39,-1.34,-1.86])tube(base,gold,.148,.115,s*.5,y,.47);
    const strut=tube(base,gold,.08,1.93,s*.5,-.83,1.17);
    strut.rotation.x=.86;
    for(let i=0;i<3;i++){
      const bolt=bead(deck,edge,.035,s*(.28+i*.115),-.16,3.72);bolt.scale.z=.52;
    }
  }
  for(let i=0;i<10;i++)slab(deck,i%2?blue:white,.98,.014,.032,.012,0,.001,3.06+i*.052);
  tile(deck,gold,.34,.118,.053,.04,0,-.16,3.72);
  fuse(deck);
  return {base,deck};
}
// Crown, star, kite and pavilion facets. The spectral layer bends an analytic
// image of the strip lights back through the far side of the stone. Its edges
// catch incident light even when the adjacent facets are both dark.
function jewel(parent,hue,sides=8){
  const vertices=[],bary=[],facets=[];
  const point=(i,r,y,a=0)=>[r*cos(TAU*i/sides+a),y,r*sin(TAU*i/sides+a)];
  function face(a,b,c,lum){
    vertices.push(...a,...b,...c);bary.push(1,0,0,0,1,0,0,0,1);facets.push(lum,lum,lum);
  }
  for(let i=0;i<sides;i++){
    const j=i+1,h=PI/sides;
    const a=point(i,.48,.54),b=point(j,.48,.54),mid=point(i,.73,.34,h);
    const c=point(i,1,.038),d=point(j,1,.038);
    const e=point(i,1,-.024),f=point(j,1,-.024);
    const g=point(i,.676,-.367,h);
    face([0,.54,0],a,b,.92);
    face(a,mid,b,i%2?.83:.55);face(a,c,mid,i%2?.52:.22);
    face(mid,c,d,i%2?.28:.78);face(mid,d,b,i%2?.69:.35);
    face(c,d,e,.94);face(d,e,f,.87);
    face(e,g,f,i%2?.2:.53);
    face(e,[0,-1.03,0],g,i%2?.58:.29);
    face(g,[0,-1.03,0],f,i%2?.13:.74);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('bary',new T.Float32BufferAttribute(bary,3));
  geo.setAttribute('facet',new T.Float32BufferAttribute(facets,1));geo.computeVertexNormals();
  const mat=new T.ShaderMaterial({
    uniforms:{tint:{value:color(hue)}},side:T.DoubleSide,
    vertexShader:`
    attribute vec3 bary;attribute float facet;
    varying vec3 vN,vV,vP,vB;varying float light;
    void main(){
      vec4 mv=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*mv;
      vV=-mv.xyz;vN=normalMatrix*normal;vB=bary;vP=position;light=facet;
    }`,
    fragmentShader:`
    uniform vec3 tint;
    varying vec3 vN,vV,vP,vB;varying float light;
    float band(float d,float w){return 1.-smoothstep(w,w+.05,abs(d));}
    void main(){
      vec3 V=normalize(vV),N=normalize(vN);
      if(dot(N,V)<0.)N=-N;
      vec3 R=reflect(-V,N);
      vec3 I=refract(-V,N,.69);
      float b=light+.14*sin(8.*R.x+2.6*R.y)+.07*cos(9.*R.z+vP.y*3.);
      float stripe=band(dot(R,vec3(.69,.7,.18))-.32,.047);
      float spark=band(dot(I+vP*.19,vec3(-.72,.41,-.6))-.62,.046);
      float rim=pow(1.-clamp(dot(N,V),0.,1.),2.1);
      vec3 pieces=vB/max(fwidth(vB),vec3(.0001));
      float edge=1.-smoothstep(0.,.77,min(pieces.x,min(pieces.y,pieces.z)));
      vec3 dark=tint*tint*vec3(.31,.17,.27)+vec3(.007,.003,.021);
      vec3 body=mix(dark,tint,smoothstep(.03,.78,b));
      vec3 fire=mix(sqrt(tint),vec3(1.),.78);
      body=mix(body,fire,.67*smoothstep(.67,1.,b));
      body=mix(body,fire,clamp(.24*spark+.74*stripe+.33*edge+.68*rim,0.,1.));
      gl_FragColor=vec4(body,1.);
      #include <colorspace_fragment>
    }`
  });
  return mesh(parent,geo,mat);
}
window.GoldArt={T,TAU,PI,clamp,mix,step,smooth,ease,V,color,light,mesh,group,solid,paint,box,rounded,tile,slab,tube,ring,bead,fuse,
  canvasMap,glowMap,halo,shadow,coinBatch,springboard,jewel};
})();
