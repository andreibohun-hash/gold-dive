/* A walkable treasury. Y is up, the great door is north (-Z).
   The draw loop mutates only pooled WebGL instances, never the game rules. */
(function(){
'use strict';
const {T,PI,TAU,clamp,smooth,step,ease,mix,light,mesh,group,paint,halo,canvasMap,coinBatch,jewel}=GoldArt;
const {sin,cos,hypot,min,max,abs,exp}=Math;

// Soft contact between the bottom of every uneven pile and the marble.
function shadows(scene){
  const disc=new T.PlaneGeometry(1,1);disc.rotateX(-PI/2);
  const texture=canvasMap(96,96,c=>{
    const f=c.createRadialGradient(48,48,1,48,48,47.5);
    f.addColorStop(0,'#fff');f.addColorStop(.52,'#fff');f.addColorStop(.71,'rgba(255,255,255,.62)');
    f.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=f;c.fillRect(0,0,96,96);
  });
  const mat=new T.MeshBasicMaterial({map:texture,transparent:true,opacity:.8,depthWrite:false,color:0x100b1b});
  const batch=new T.InstancedMesh(disc,mat,CFG.CLUMPS);
  batch.frustumCulled=false;batch.count=0;batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(batch);
  const matrix=new T.Matrix4();
  return {begin(){batch.count=0;},put(c,num){
    const spread=c.size*(1.55+num*.04);
    matrix.makeScale(spread,1,spread);
    matrix.setPosition(c.x+.035*num,.008,c.z+.016*num);
    batch.setMatrixAt(batch.count++,matrix);
  },end(){batch.instanceMatrix.needsUpdate=true;}};
}
// Two solid brass grooves outline the footprint of a deposit station.
function pad(scene,m){
  const root=group(scene),tint=METALS[m].color;
  const stamp=canvasMap(256,128,c=>{
    c.scale(1,.54);c.translate(128,133);
    function arc(r,a,b,w,col){
      c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(0,0,r,a,b);c.stroke();
    }
    const g=c.createRadialGradient(0,0,32,0,0,122);
    g.addColorStop(0,tint+'11');g.addColorStop(.83,tint+'8d');g.addColorStop(1,tint+'00');
    c.fillStyle=g;c.fillRect(-128,-128,256,256);
    arc(105,0,TAU,8,'#25131e');arc(105,0,TAU,4,tint);
    arc(91,0,TAU,1,'#ffecab');
    for(let i=0;i<24;i++)arc(98,i*TAU/24,i*TAU/24+.11,2,'#fff8cb');
    c.fillStyle='#fffdcd';
    for(let i=0;i<3;i++){
      const y=15+i*19;
      c.beginPath();c.moveTo(-26,y+12);c.lineTo(0,y);c.lineTo(26,y+12);c.lineTo(26,y+20);
      c.lineTo(0,y+8);c.lineTo(-26,y+20);c.fill();
    }
  });
  const mat=new T.MeshBasicMaterial({map:stamp,transparent:true,depthWrite:false});
  const disc=mesh(root,new T.PlaneGeometry(3.96,2.38),mat);disc.rotation.x=-PI/2;
  return {root,mat};
}
function airDust(scene){
  const rnd=mulberry32(391),a=new Float32Array(360*3);
  for(let i=0;i<a.length;i+=3){a[i]=rnd()*16-8;a[i+1]=rnd()*6;a[i+2]=rnd()*17-6;}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(a,3));
  const mat=new T.ShaderMaterial({uniforms:{time:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
    uniform float time;
    varying float pulse;
    void main(){
      vec3 p=position;
      float w=time*1.6+p.z*31.+p.x*11.;
      p.x+=.053*sin(w*.43);p.y+=.10*sin(w*.3);
      pulse=.12+.48*max(0.,sin(w))*.8;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      gl_PointSize=clamp(15./gl_Position.w,1.,7.);
    }`,
    fragmentShader:`
    varying float pulse;
    void main(){
      vec2 p=gl_PointCoord*2.-1.;
      gl_FragColor=vec4(1.,.82,.38,pulse*max(0.,1.-dot(p,p)));
    }`});
  scene.add(new T.Points(geo,mat));return mat.uniforms.time;
}
window.createHall=function(renderer,mint){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(88,.47,.045,54);
  scene.background=new T.Color(0x086070);scene.fog=new T.FogExp2(0x11344c,.022);
  light(scene);
  const vault=createVault(T),gallery=createGallery(T);
  scene.add(vault.root,gallery.root);
  const coffers=METALS.map((_,m)=>{
    const c=createCoffer(T,mint,m);
    c.pad=pad(scene,m);scene.add(c.root);return c;
  });
  const close=coinBatch(scene,mint,260),distant=coinBatch(scene,mint,3200,true),contact=shadows(scene);
  const pileFlash=Array.from({length:10},()=>halo(scene,0xfffcce,.33,0,0,0,.98,true));
  const atmosphere=airDust(scene);
  // A thin back-facing hull around exactly the selected coin. The regular
  // depth buffer keeps the halo under any rim that overlaps it.
  const outline=mesh(scene,mint.geometry,new T.MeshBasicMaterial({side:T.BackSide,color:0xfffbc3}));
  const hot=halo(scene,0xffeaaa,.94,0,0,0,.39);
  const paw=createPaw(T,mint);
  const overlay=new T.Scene(),scope=new T.OrthographicCamera(-1,1,.5,-.5,.1,12);
  const shots=coinBatch(overlay,mint,16);
  scope.position.z=4;
  const reward=group(overlay),aura=halo(reward,0xffd24f,3.8,0,0,-.8,.85);
  const gems=LEVELS.map((l,i)=>jewel(reward,l.hue,6+(i%4)));
  let current=0,visible=0,arm={x:.735,y:.624,size:.1};
  function prepare(g){
    if(current===g.n)return;
    current=g.n;
    for(const s of g.stations){
      const o=coffers[s.type];
      o.root.position.set(s.x,0,s.z);o.root.rotation.y=-s.x*.027;
      o.pad.root.position.set(s.x,.018,s.z+1.63);
    }
    aura.material.color.set(LEVELS[g.n-1].hue);
    gems.forEach((v,i)=>{v.visible=i===g.n-1;});
  }
  function drawFloor(g,v,t,view){
    const focus=v.aim,selected=metal(g),reduced=v.reduced;
    for(const s of g.stations){
      const c=coffers[s.type],m=s.type;
      const glint=selected===m?1:0,near=1-smooth(step(2.9,5.6,flatDist(g.player,s)));
      c.pad.mat.opacity=.33+glint*(.48+(reduced?0:.11*sin(4*t)));
      const count=v.arrived[m],total=g.totals[m];
      c.update(t,{focus:glint,near,count,total,fill:count/total,complete:count===total,
        hit:t-v.hits[m],wrong:t-v.wrong[m],reduced});
    }
    close.begin();distant.begin();contact.begin();
    outline.visible=hot.visible=false;visible=0;
    for(const s of pileFlash)s.visible=false;
    const dx=view.tan*view.aspect,dy=view.tan;
    const rhythm=t*.86;
    const endgame=g.coins.length-g.count-heldCount(g)<24;
    let glints=0;
    for(const p of g.piles){
      const ids=p.ids,num=ids.length;
      if(!num)continue;
      const x=p.x-view.x,z=p.z-view.z,y=.047*num-view.y;
      const forward=x*view.sy-z*view.cy,d=view.cp*forward+y*view.sp;
      const across=x*view.cy+z*view.sy,up=y*view.cp-forward*view.sp;
      if(d<-.45||abs(across)>d*dx+1.18||abs(up)>d*dy+1.18)continue;
      const r2=x*x+z*z;
      const base=g.coins[ids[0]];
      contact.put(base,num);
      for(let j=0;j<num;j++){
        const id=ids[j],c=g.coins[id];
        if(v.airborne.has(id))continue;
        visible++;
        const marked=id===focus,top=j===num-1;
        const age=t-(v.exposed[p.i]??-5);
        const rock=top&&!reduced&&age<.4?sin(age*28)*exp(-9*age):0;
        const pitch=c.rx+.108*rock,roll=c.rz-.083*rock;
        const size=c.size;
        const lum=marked?1.18:(top?c.tone: .54+.14*j/num)*(1-.18*step(32,252,r2));
        const batch=(marked||((top?r2<22:r2<5.4)&&close.batches[c.type].count<250))?close:distant;
        batch.add(c.type,c.x,c.y+.03*rock,c.z,size,pitch,c.ry,roll,lum);
        if(marked){
          outline.visible=hot.visible=true;
          outline.position.set(c.x,c.y+.03*rock,c.z);
          outline.rotation.set(pitch,c.ry,roll,'ZXY');
          const k=(reduced?0:.011*sin(t*5));
          outline.scale.set(size*(1.085+k),size*1.31,size*(1.085+k));
          hot.position.copy(outline.position);hot.position.y+=.009;
          hot.scale.setScalar(size*1.7);
          hot.material.opacity=reduced?.28:.285+.103*sin(t*5);
        }
        if(!top||reduced||glints===pileFlash.length)continue;
        const a=(rhythm+c.id*.6193)%5.1;
        if(!endgame&&a>.146)continue;
        const spark=pileFlash[glints++],h=endgame?.59+.33*sin(4.5*t+c.id):sin(a*PI/.146);
        spark.visible=true;spark.material.rotation=t+2*c.ry;
        spark.position.set(c.x-.22*size,c.y+.105+max(0,.14*c.rx),c.z+.14*size);
        spark.scale.setScalar(h*(endgame?.56:.35));
      }
    }
    close.end();distant.end();contact.end();
  }
  function drawOverlay(g,v,t,view){
    const a=view.aspect,m=metal(g);
    const pick=t-v.pickAt,toss=t-v.tossAt,swap=t-v.swapAt;
    const fade=exp(-max(0,t-v.turnAt)*10);
    arm=paw.pose(t,{aspect:a,metal:m,walk:v.walk,step:v.step,swayX:v.swayX*fade,swayY:v.swayY*fade,
      pick,toss,swap,reduced:v.reduced});
    const active=m>=0||toss<.45;
    if(!active&&!v.flights.length&&!(t>=v.unlock))return;
    const auto=renderer.autoClear;renderer.autoClear=false;
    if(active){renderer.clearDepth();renderer.render(paw.scene,paw.camera);}
    scope.left=-a/2;scope.right=a/2;scope.updateProjectionMatrix();
    shots.begin();
    for(const f of v.flights){
      const u=step(f.at,f.at+f.span,t);
      if(u>=1)continue;
      const pos=project(view,f.to);
      const hand=f.from||arm,c=f.coin;
      const take=f.kind==='take',bank=f.kind==='bank';
      const target=pos&&pos.d>.18?{x:clamp(pos.x,-.19,1.19),
        y:clamp(pos.y,-.14,1.14),size:pos.size}:f.screen;
      if(!target)continue;
      const k=take?ease(u):smooth(u);
      const from=take?target:hand,to=take?hand:target;
      const arc=sin(PI*u);
      const x=mix(from.x,to.x,k),y=mix(from.y,to.y,k)-arc*(v.reduced?.019:take?.09:.144);
      const h=clamp(mix(from.size,to.size,k)+arc*.016,.007,.51);
      const facing=take?mix(c.rx+abs(g.player.pitch),PI/2,k):PI/2+(v.reduced?0:TAU)*u-k*(bank?.86:1.04);
      shots.add(c.type,(x-.5)*a,.5-y,.23,h,facing,take?c.ry*(1-k):k*.53,.18*sin(PI*k));
    }
    shots.end();
    reward.visible=t>=v.unlock;
    if(reward.visible){
      const q=step(0,CFG.OPEN,t-v.unlock);
      const s=min(.214,a*.347)*max(.001,ease(q));
      reward.scale.setScalar(s);
      reward.rotation.set(.15*sin(PI*q),v.reduced?0:TAU*ease(q),.12*sin(2*t));
      reward.position.set(0,mix(-.29,.035,ease(q)),0);
    }
    if(v.flights.length||reward.visible){
      renderer.clearDepth();renderer.render(overlay,scope);
    }
    renderer.autoClear=auto;
  }
  function draw(g,v,t,view){
    prepare(g);
    camera.aspect=view.aspect;camera.fov=view.fov*180/PI;
    camera.position.set(view.x,view.y,view.z);
    camera.rotation.set(g.player.pitch,-g.player.yaw,0,'YXZ');
    camera.updateProjectionMatrix();
    vault.update(t);gallery.update(v.reduced?0:t,g.n);
    atmosphere.value=v.reduced?0:t;
    drawFloor(g,v,t,view);
    renderer.render(scene,camera);
    drawOverlay(g,v,t,view);
  }
  return {draw,scene,camera,coffers,get hand(){return arm;},get visible(){return visible;}};
};
})();
