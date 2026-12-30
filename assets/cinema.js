/* The vault reel. All camera keys, body poses, waves and individual coins can
   be sampled at arbitrary time: no accumulation, even during slow motion. */
(function(){
'use strict';
const {T,TAU,PI,clamp,mix,step,smooth,ease,V,color,light,mesh,group,solid,paint,box,tile,slab,tube,
  ring,bead,fuse,canvasMap,glowMap,halo,shadow,coinBatch,springboard,jewel}=GoldArt;
const {sin,cos,max,min,sqrt,exp,abs,pow,hypot}=Math;
const sq=x=>x*x;
const bowl=(x,z,x0,z0,width)=>exp(-(sq(x-x0)+sq(z-z0))/(2*width*width));
// Ordered hills keep the middle of the pool clear for the actual swimming.
function surface(x,z){
  return .591+.048*cos(3.55*x+z*2.35)+.036*sin(x*2.7-z*4.25)
    +1.94*bowl(x,z,-3.96,-3.6,1.52)+2.23*bowl(x,z,4.52,-2.36,1.68)
    +1.26*bowl(x,z,-6.64,-5.45,1.24)+.84*bowl(x,z,6.32,-5.81,1.44)
    +.96*bowl(x,z,-2.26,1.6,.68)+.82*bowl(x,z,2.1,2.05,.64)
    +.5*bowl(x,z,-1.62,3.8,.72)+.57*bowl(x,z,1.56,4.9,.68)
    +.12*max(0,abs(x)-5)+.1*max(0,-z-4);
}
// Full-surface underlay + two detail bands: static distant glints, displaceable
// foreground. The gold ground fills narrow gaps, not the coin silhouettes.
function makeSea(scene,mint){
  const rnd=mulberry32(54552),r=(a,b)=>a+(b-a)*rnd();
  const floor=new T.PlaneGeometry(19.8,17,86,78);
  floor.rotateX(-PI/2);floor.translate(0,0,-.4);
  const a=floor.attributes.position;const colors=[];
  for(let i=0;i<a.count;i++){
    const x=a.getX(i),z=a.getZ(i);
    a.setY(i,surface(x,z)-r(.11,.18));
    colors.push(r(.13,.34),r(.017,.068),.005);
  }
  floor.setAttribute('color',new T.Float32BufferAttribute(colors,3));floor.computeVertexNormals();
  mesh(scene,floor,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  const distant=coinBatch(scene,mint,5200,true);
  const front=coinBatch(scene,mint,620,false,[0]);
  const moving=coinBatch(scene,mint,990,true,[0]);
  const drift=[],glints=[],still=[],fixed=[];
  const bounds=new T.Sphere(),clip=new T.Frustum(),vp=new T.Matrix4();
  function visible(x,y,z,r){
    bounds.center.set(x,y,z);bounds.radius=r*.61;
    return clip.intersectsSphere(bounds);
  }
  let row=0;
  for(let z=-7.65;z<7.22;z+=.269){
    row++;
    for(let x=-8.72;x<8.72;x+=.285){
      const X=x+(row%2)*.13+r(-.1,.1),Z=z+r(-.12,.12),
       Y=surface(X,Z)+r(-.116,.065);
      const near=abs(X)<2.13&&Z>-.84&&Z<6.45;
      const size=r(.36,.525)*(near?.94:1.04);
      // Coin lean approximately follows the gradient of the hill under it.
      const ax=(surface(X,Z-.16)-surface(X,Z+.16))*2.3+r(-.48,.46);
      const az=(surface(X+.16,Z)-surface(X-.16,Z))*2.3+r(-.49,.47);
      const ay=r(0,TAU),lum=clamp(.79+(Y-surface(X,Z))*5+r(-.18,.12),.22,1.1);
      if(near){
        drift.push({x:X,y:Y,z:Z,s:size,ax,ay,az,lum});
      }else{
        const type=rnd()<.97?0:(rnd()<.7?1:2);
        fixed.push({type,x:X,y:Y,z:Z,s:size,ax,ay,az,lum});
      }
      if(rnd()<.045&&abs(x)<4&&z<5)still.push([X,Y+.155,Z]);
    }
  }
  // Intentional stacks, leaning towers and loose bars in the deeper margins.
  for(const [x,z,height,scale] of [[-1.42,-.22,10,.32],[1.68,-1.7,14,.34],[-2.2,-2.8,17,.4],
    [2.83,-3.21,19,.4],[1.18,1.12,6,.35],[-1.28,1.39,7,.32],[-3.4,-5.5,20,.43],
    [2.21,1.81,11,.42],[1.4,3.65,7,.3],[-1.76,3.35,8,.35],[-2.8,.55,13,.4]]){
    for(let j=0;j<3;j++){
      const X=x+scale*j*.51,Z=z-scale*j*.85,Y=surface(X,Z)-.09;
      const n=height-j*3;
      for(let k=0;k<n;k++){
        fixed.push({type:0,x:X+r(-.02,.02),y:Y+scale*k*.147,z:Z+r(-.025,.025),
          s:scale,ax:0,ay:k*.73,az:.015,lum:1.02});
      }
      if(n>0)still.push([X,Y+scale*n*.146+.05,Z]);
    }
  }
  for(let j=0;j<min(60,still.length);j++){
    const [x,y,z]=still[Math.floor(rnd()*still.length)];
    const sparkle=halo(scene,0xfffcce,.28,x,y,z,1,true);
    glints.push({sparkle,s:r(.15,.43),offset:r(0,6),period:r(1.7,4.65)});
  }
  const coins=drift.length;
  function show(t,b,impact,cam){
    vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);clip.setFromProjectionMatrix(vp);
    distant.begin();
    for(const f of fixed){
      if(visible(f.x,f.y,f.z,f.s))distant.add(f.type,f.x,f.y,f.z,f.s,f.ax,f.ay,f.az,f.lum);
    }
    distant.end();
    for(const g of glints){
      const f=((t+g.offset)%g.period)/.47;
      g.sparkle.visible=f<1;
      if(f<1){g.sparkle.scale.setScalar(g.s*sin(PI*f));g.sparkle.material.rotation=t*.88+g.offset;}
    }
    moving.begin();front.begin();
    const inWater=b&&b.force>.01;
    for(let i=0;i<coins;i++){
      const o=drift[i];
      let {x,y,z,ax,ay,az,lum}=o;
      if(impact>0&&impact<2.1){
        const dx=x-.04,dz=z-.94,d=hypot(dx,dz)+.001;
        const w=impact*4.8-d;
        const wave=exp(-2.87*w*w)*exp(-1.83*impact);
        y+=.41*wave;ax+=.8*wave*dz/d;az-=wave*dx/d;
        x+=.19*wave*dx/d;z+=.19*wave*dz/d;
      }
      if(inWater){
        const dx=x-b.x,dz=z-b.z,d=hypot(dx,dz)+.003;
        const force=b.force;
        const ripple=exp(-sq((d-.7)/.63))*force;
        const stroke=sin(t*6.54-d*4.7+dx*.92);
        const lift=.081*ripple*(1+stroke)-.12*force*exp(-d*d/.82);
        y+=lift;ax+=stroke*.31*ripple;az+=dx*.43*ripple;
        const push=(.12+.085*stroke)*ripple;
        x+=dx/d*push;z+=dz/d*push;
        lum*=1-.66*clamp((1.12-d)/.63)*force;
      }
      if(!visible(x,y,z,o.s))continue;
      const camDistance2=sq(cam.position.x-x)+sq(cam.position.y-y)+sq(cam.position.z-z);
      const batch=(camDistance2<33&&front.batches[0].count<618)?front:moving;
      batch.add(0,x,y,z,o.s,ax,ay,az,lum);
    }
    front.end();moving.end();
  }
  return {show};
}
// Deterministic ballistic sprays: an impact crown, the head breaking through,
// paired paddle strokes, then a short burst from each raised paw.
function makeSpray(scene,mint){
  const rnd=mulberry32(709),data=[];
  const batch=coinBatch(scene,mint,470);
  function shoot(at,x,y,z,n,speed,spread,side=0,pitch=0){
    for(let i=0;i<n;i++){
      const a=TAU*(i+rnd())/n,range=(.24+.83*rnd())*spread;
      const vx=cos(a)*range+side, vz=sin(a)*range+pitch;
      const vy=speed*(.58+rnd()*.62);
      const size=.163+rnd()*.211;
      data.push({at:at+rnd()*.135,x:x+.11*cos(a),y,z:z+.11*sin(a),vx,vy,vz,size,
        alloy:rnd()<.965?0:(rnd()<.7?1:2),ax:rnd()*TAU,ay:rnd()*TAU,az:rnd()*TAU,
        spin:(rnd()-.5)*24,gravity:12+rnd()*3});
    }
  }
  shoot(2.252,0,.76,.9,168,7.43,4.35);
  shoot(2.286,0,.77,.97,54,5.25,6.4);
  shoot(3.02,0,.61,1.37,63,4.9,2.55);
  for(let i=0;i<3;i++)for(const s of [-1,1]){
    shoot(3.63+i*.94,.73*s,.83,2.04+.76*i,21,3.1,1.21,s*1.3,.47);
  }
  for(const s of [-1,1])shoot(5.89,s*.62,1.01,3.94,58,5.78,2.35,s*.81,.05);
  function draw(t){
    batch.begin();
    for(const p of data){
      const dt=t-p.at;if(dt<0||dt>1.6)continue;
      const y=p.y+p.vy*dt-.5*p.gravity*dt*dt;
      if(y<.49)continue;
      batch.add(p.alloy,p.x+p.vx*dt,y,p.z+p.vz*dt,p.size,
        p.ax+p.spin*dt,p.ay+dt*2,p.az-dt*p.spin*.8);
    }
    batch.end();
  }
  return draw;
}
function makeDust(scene){
  const rnd=mulberry32(12),pos=[],light=[];
  for(let i=0;i<225;i++){
    pos.push((rnd()-.5)*10,rnd()*7,rnd()*12-6);light.push(.5+.5*rnd());
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('lum',new T.Float32BufferAttribute(light,1));
  const mat=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{time:{value:0},pixel:{value:1}},
    vertexShader:`
    uniform float time, pixel; attribute float lum; varying float intensity;
    void main(){
      vec3 p=position;
      float v=lum*120.;
      p.x+=.105*cos(v+time*.65);p.y+=.21*sin(v*.73+time*.92);
      intensity=lum*(.54+.4*sin(time*1.8+v));
      vec4 view=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*view;
      gl_PointSize=clamp(pixel*lum*31./max(.1,-view.z),1.,21.);
    }`,
    fragmentShader:`
    varying float intensity;
    void main(){
      float r=length(gl_PointCoord-.5)*2.;
      gl_FragColor=vec4(1.,.86,.48,(1.-smoothstep(.0,.97,r))*intensity);
    }`
  });
  const points=new T.Points(g,mat);points.frustumCulled=false;scene.add(points);
  return t=>{mat.uniforms.time.value=t;mat.uniforms.pixel.value=min(2,window.devicePixelRatio||1);};
}
// The focus plane is the Baron. Render the distant vault to a small independent
// target and integrate its light over a disc so the highlights stay soft.
function makeBackdrop(renderer){
  const scene=new T.Scene();scene.background=color(0x063643);scene.fog=new T.FogExp2(0x0b3847,.023);
  light(scene);
  const vault=createVault(T);scene.add(vault.root);
  const target=new T.WebGLRenderTarget(240,480,{depthBuffer:true});
  // Blur and grade the small plate, then upscale once. Doing all the taps at
  // retina output resolution would read millions of redundant samples.
  const plate=new T.WebGLRenderTarget(240,480,{depthBuffer:false});
  const bg=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const shader=new T.ShaderMaterial({
    uniforms:{tex:{value:target.texture},soft:{value:.007},ratio:{value:.46},accent:{value:color(0xffffff)}},
    vertexShader:`
      varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader:`
      uniform sampler2D tex; uniform float soft,ratio;uniform vec3 accent;
      varying vec2 st;
      void main(){
        vec2 q=vec2(soft,soft*ratio)*.83;
        vec3 col=texture2D(tex,st).rgb*2.;
        for(int i=0;i<18;i++){
          float a=float(i)*2.399963;
          col+=texture2D(tex,st+vec2(cos(a),sin(a))*q*sqrt(float(i)+.5)*.46).rgb;
        }
        col*=.05;
        float vignette=1.-.84*dot(st-.5,st-.5);
        col=col*vec3(.69,.78,.85)*vignette*accent+vec3(.004,.012,.017);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,depthWrite:false,depthTest:false
  });
  mesh(bg,new T.PlaneGeometry(2,2),shader).frustumCulled=false;
  return function(t,camera,blur,room){
    vault.update(t);
    const h=camera.aspect>1?208:Math.round(157/camera.aspect),w=Math.round(h*camera.aspect);
    if(target.height!==h||target.width!==w){target.setSize(w,h);plate.setSize(w,h);}
    const accent=shader.uniforms.accent.value;
    accent.set(0xffffff);
    if(room>1)accent.lerp(color(LEVELS[room-1].hue),.43);
    shader.uniforms.soft.value=blur;shader.uniforms.ratio.value=camera.aspect;
    renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,camera);
    renderer.setRenderTarget(plate);renderer.clear();renderer.render(bg,lens);
    renderer.setRenderTarget(null);renderer.clear();return plate.texture;
  };
}
window.createCinema=function(renderer,mint){
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(51,.46,.046,62);
  const back=makeBackdrop(renderer);
  light(scene);
  const baron=createBaron(T),hero=baron.root;
  const {base,deck}=springboard(scene);
  const soles=shadow(deck,1.63,.93,0,.014,3.2,.9);
  scene.add(hero);
  const sea=makeSea(scene,mint),spray=makeSpray(scene,mint),dust=makeDust(scene);
  const keylight=halo(scene,0xffd57a,4.7,-.64,3.85,-3.1,.38);
  const rim=halo(scene,0xffbb4a,3.1,.8,2.1,-2,.33);
  const jewelFlash=halo(scene,0xfffcd3,.26,0,0,0,.96,true);
  const prize=group(scene),present=group(prize);
  const collection=LEVELS.map((l,i)=>jewel(present,l.hue,6+(i%4)));
  const aura=halo(prize,0xffd24f,1.56,0,.03,-.31,.53);
  const facets=[halo(prize,0xffffef,.23,-.27,.152,.19,1,true),
    halo(prize,0xffffff,.17,.265,.013,.26,1,true)];
  const aim=V(),tmp=V(),left=V(),right=V();
  const fine=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // A shift of the lens puts the Baron beside the title or reward without
  // distorting him at the edge of a wide-angle lens. Follow the centreline
  // again for the dive, splash and match cut into the first-person view.
  function camera(x,y,z,tx,ty,tz,width,roll=0,fill=.8,anchor=.5){
    cam.position.set(x,y,z);aim.set(tx,ty,tz);
    const framing=smooth(step(.78,1.33,cam.aspect));
    const height=width/min(cam.aspect,mix(.515,fill,framing));
    cam.fov=Math.atan(height/(2*cam.position.distanceTo(aim)))*360/PI;
    cam.lookAt(aim);cam.rotateZ(roll);
    cam.setViewOffset(cam.aspect,1,(.5-anchor)*cam.aspect*framing,0,cam.aspect,1);
    cam.updateMatrixWorld();
  }
  function body(x,y,z,pitch=0,yaw=0,roll=0){
    hero.rotation.set(pitch,yaw,roll,'YXZ');
    tmp.set(0,1.21,0).applyQuaternion(hero.quaternion);
    hero.position.set(x,y,z).sub(tmp);
  }
  function draw(view,time,aspect,sway=0,room=1){
    const waiting=view==='title',end=view==='win';
    const t=waiting?-2:end?6.65:time;
    const age=fine&&(waiting||end)?.33:time;
    let water=null,blur=.0052;
    cam.aspect=aspect;
    hero.scale.setScalar(1);
    hero.visible=true;deck.rotation.x=0;soles.material.opacity=.95;
    keylight.visible=t<2.5;rim.visible=t<2.5;
    base.visible=t<2.5;
    prize.visible=end;
    if(end){
      const pop=ease(step(0,.5,age)),z=2.93;
      const berth=.154+.045*sin(age*2.83);
      body(0,berth+1.21,z,0,0,.015*sin(2.9*age));
      baron.pose('present',age);
      hero.updateMatrixWorld(true);
      baron.anchors.pawL.getWorldPosition(left);baron.anchors.pawR.getWorldPosition(right);
      prize.position.copy(left).lerp(right,.5);
      prize.position.y+=.076;prize.position.z+=.046;
      prize.scale.setScalar(.91+.09*pop);
      present.scale.setScalar(.375+.014*sin(age*4.52));
      present.rotation.set(.044+.11*sin(age*1.35),age*.93,-.079*cos(age*1.44));
      collection.forEach((stone,i)=>stone.visible=room===i+1);
      aura.material.color.set(LEVELS[room-1].hue);
      aura.material.opacity=.53+.11*sin(age*3.97);
      for(const [j,obj] of facets.entries()){
        const u=(age*1.19+j*.54) % 1;
        obj.scale.setScalar((j?.156:.294)*max(0,sin(u*TAU)));
        obj.material.rotation=age*1.147;
      }
      water={x:0,z,force:.29};
      camera(.12*sin(.84*age),1.955,7.61,0,1.545,z+.21,2.52+.42*(1-pop),.008*sin(.85*age),.835,.288);
      blur=.011;keylight.visible=true;
      keylight.position.set(-.37,2.29,z-.7);keylight.scale.setScalar(4.35);
    }else if(t<.59){
      const k=waiting?0:smooth(t/.59);
      const n=waiting?age:time;
      // The board stores and releases energy while the body leans into the jump.
      deck.rotation.x=.066*k;
      const footY=1.779-3.19*sin(deck.rotation.x);
      hero.position.set(0,footY,-1.61);
      hero.rotation.set(0,.034+sin(n*.66)*.045,0);
      baron.pose(waiting?'idle':'ready',n,k);
      const dx=waiting?.13*sin(n*.58)+sway*.3:-.2*k;
      const zh=waiting?.061*sin(n*.81):0;
      const tilt=waiting?.012*sin(n*.7):k*.044;
      camera(.16+dx,3.96-.61*k,3.8+zh-k*.58,0,2.975+.22*k,-1.61,2.99-.9*k,tilt,
        .855-.115*k,.5+.215*(1-k));
      keylight.position.set(-.81,3.88,-3.26);keylight.scale.setScalar(4.5);
      rim.position.set(.84,2.45,-2.36);
      blur=.008+.006*k;
    }else if(t<2.565){
      const a=step(.59,2.565,t),u=a+.082*sin(a*TAU);
      const d=t-.59;
      deck.rotation.x=.066*cos(16*d)*exp(-4*d);
      soles.material.opacity=clamp(1-10*d);
      const x=.14*sin(PI*u),y=2.78-3.89*u+15.2*u*(1-u),z=-1.61+2.94*u;
      const dive=smooth(step(.36,.88,u));
      const pitch=-.11*sin(PI*u)+dive*2.83;
      const yaw=.5*sin(PI*clamp(u*1.23))-.17*dive;
      body(x,y,z,pitch,yaw,-.16*sin(u*PI));
      if(u<.36)baron.pose('jump',d,step(0,.175,u));
      else baron.pose('dive',d,step(.38,.78,u));
      keylight.position.set(x-1,y+1,z-1.6);keylight.scale.setScalar(6.7);
      rim.position.set(x+.8,y,z-2.2);
      const zoom=sin(PI*a);
      const shake=exp(-19*abs(t-2.327))*.066;
      camera(4.53-2.58*a,2.18+1.65*a+shake*cos(141*t),3.38+2.3*a,
          x,max(1.11,y-.24+zoom*.44),z+.23,4.32-1.01*zoom+.53*dive,
          -.106+.24*a+shake*sin(t*128),.81,.5-.086*sin(a*PI));
      blur=.003+.005*zoom;
    }else{
      const k=smooth(step(2.94,3.36,t));
      const sw=clamp((t-3.05)/2.62);
      const toss=step(5.58,6,t);
      const dt=t-3.05;
      const x=.18*sin(dt*2.81)*(1-sw)+.053*sin(dt*6.54);
      const z=1.34+2.17*sw;
      const y=-.046-2.37*(1-k)+.23*exp(-sq((t-3.383)/.158))+.105*sin(dt*6.54-.25)*(1-toss)+.092*smooth(toss);
      water={x,z,force:clamp(k+.52*exp(-sq((t-3.05)/.2)))};
      body(x,y+1.21,z,.209*(1-toss),.1*sin(dt*3.27)*(1-toss),.071*sin(dt*6.54)*(1-toss));
      if(t>=5.58)baron.pose('cheer',t-5.58,1);
      else baron.pose('swim',dt+.35,1);
      const side=smooth(step(2.565,5.63,t));
      const rise=smooth(step(5.54,6.42,t)),pull=step(2.565,3.3,t);
      camera(-1.59+side*2.05-.49*rise,1.49+pull*.64+.37*sw+.21*rise,
        z+4.03+.32*rise,0,1.1+.326*k+.075*rise,z+.06,3.79-.98*sw+.48*rise,
        -.065*(1-side)+.014*sin(dt*3.3),.87,.5+.104*k*(1-smooth(step(5.13,5.93,t))));
      hero.visible=k>.03;
      blur=.006+.0025*sw;
    }
    hero.updateMatrixWorld(true);
    const glint=waiting?((age+.19)%3.97)/.52:step(1.04,1.5,t);
    jewelFlash.visible=!end&&glint>0&&glint<1;
    if(jewelFlash.visible){
      tmp.set(.342,.463,.31);baron.anchors.head.localToWorld(tmp);
      jewelFlash.position.copy(tmp);jewelFlash.material.rotation=glint*PI*.58;
      jewelFlash.scale.setScalar(.41*sin(PI*glint));
    }
    dust(age);
    sea.show(age,water,t-2.306,cam);
    spray(waiting||end?-1:t);
    const autoclear=renderer.autoClear;renderer.autoClear=false;
    scene.background=back(age,cam,blur,room);
    renderer.render(scene,cam);
    renderer.autoClear=autoclear;
  }
  return {draw,scene,cam,baron};
};

// Screen-space coin flying down the lens. It crosses the camera cut at more
// than the screen diagonal and settles into a playable coin's exact position.
window.createMatchCoin=function(renderer,mint){
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,6000);
  const disc=mesh(scene,mint.geometry,mint.materials[0]);
  const headOn=new T.Quaternion().setFromEuler(new T.Euler(PI/2,0,0,'ZXY'));
  const frame=new T.Quaternion(),coin=new T.Quaternion(),angles=new T.Euler();
  cam.position.z=2700;cam.lookAt(0,0,0);
  return function(t,H,land,m=0,W=CFG.W){
    disc.material=mint.materials[m];
    const cut=CFG.INTRO-CFG.INTRO_MATCH,before=t<cut;
    if(t<5.94||t>CFG.INTRO)return;
    const a=step(5.94,cut,t),p=ease(step(cut,CFG.INTRO,t));
    const maxSize=1.24*hypot(W,H);
    cam.left=-W/2;cam.right=W/2;cam.top=H/2;cam.bottom=-H/2;cam.updateProjectionMatrix();
    const s=before?maxSize*pow(a,4.2)+28:mix(maxSize,land?.size||62,p);
    disc.scale.setScalar(s);
    if(!before&&land?.coin){
      // Express the room's stamped disc in the reel camera's local frame.
      // Its face, tilt, size and position coincide on the final frame.
      const c=land.coin,player=land.player;
      frame.setFromEuler(angles.set(player.pitch,-player.yaw,0,'YXZ')).invert();
      coin.setFromEuler(angles.set(c.rx,c.ry,c.rz,'ZXY'));
      disc.quaternion.slerpQuaternions(headOn,frame.multiply(coin),smooth(p));
    }else{
      disc.rotation.set(PI/2+(before?TAU*(a-1):-.48*p),0,
        before?.54*(1-a):-.3*p,'ZXY');
    }
    disc.position.set(before?-min(W*.215,H*.18)*(1-a):((land?.x??W/2)-W/2)*p,
      before?H*(.251*sin(a*PI)-.06*(1-a)):(H/2-(land?.y??H/2))*p,0);
    const ac=renderer.autoClear;renderer.autoClear=false;renderer.clearDepth();renderer.render(scene,cam);renderer.autoClear=ac;
  };
};
})();
