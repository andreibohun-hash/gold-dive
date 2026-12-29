/* Baron Bulk • local +Z forward. All rig controls are sampled in seconds.
   Paw L is the Baron's left (screen right). Positions follow the caller's root. */
(function () {
'use strict';
window.createBaron = function createBaron(T) {
  const {sin,cos,PI,exp,sqrt,abs,pow} = Math, TAU=2*PI;
  const V=(...p)=>new T.Vector3(...p), clamp=x=>Math.min(1,Math.max(0,x));
  const mix=(a,b,t)=>a+(b-a)*t, smooth=x=>(x=clamp(x),x*x*(3-2*x));
  const bell=(x,w)=>exp(-x*x/(w*w));
  const root=new T.Group();
  function group(parent,name,x=0,y=0,z=0) {
    const g=new T.Group();
    g.name=name; parent.add(g); g.position.set(x,y,z);
    return g;
  }
  root.name='Baron Bulk';
  const pelvis=group(root,'Pelvis'), chest=group(pelvis,'Chest'), head=group(chest,'Head',0,1.793,.035);
  const tie=group(chest,'Cravat',0,1.154,.538);
  const sides=[-1,1].map(s=>({
    s, eye:group(head,'Eye',s*.262,.026,.486),
    lid:group(head,'Lid',s*.262,.026,.486),
    brow:group(head,'Brow',s*.258,.207,.459),
    foot:group(root,'Foot',s*.282,0,0),
    paw:group(chest,s>0?'Paw.L':'Paw.R')
  }));
  const jaw=group(head,'Smile',0,-.203,.538), tail=group(pelvis,'Tail',0,.47,-.32);
  const fur=0xb35424, cocoa=0x6a2c20, cream=0xffdfa4, ivory=0xfff5dc, ink=0x29121a;
  const red=0xff1930, sea=0x00bdc3, deep=0x005272, gold=0xffbd30;
  const matte=new T.MeshStandardMaterial({vertexColors:true,roughness:.78});
  const polish=new T.MeshStandardMaterial({vertexColors:true,roughness:.34});
  const bright=polish;
  const metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.24,metalness:.34});
  // Edge scatter on flocked vinyl, softbox reflections on the brass.
  // Both are view-relative so the studio read survives the barrel roll.
  function finishShader(mat,code) {
    mat.customProgramCacheKey=()=>code;
    mat.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',code+'\n#include <opaque_fragment>');
    };
  }
  finishShader(matte,`
    float fuzz = pow(1.0-clamp(dot(normal,geometryViewDir),0.,1.),2.3);
    outgoingLight *= .87+.145*normal.y+.09*normal.z;
    outgoingLight += fuzz * (.39+.28*normal.y) * (diffuseColor.rgb+vec3(.39,.21,.115));
  `);
  finishShader(polish,`
    vec3 R = reflect(-geometryViewDir,normal);
    float card = smoothstep(.49,.53,R.y+.27*R.x) * (.5-.39*R.x);
    outgoingLight += vec3(.044,.067,.117)*card*max(.0,normal.z);
  `);
  finishShader(metal,`
    vec3 R = reflect(-geometryViewDir,normal);
    float h = R.y-.19*R.x;
    float box = smoothstep(.57,.84,h)+1.-smoothstep(.07,.16,abs(h-.19));
    float bounce = 1.-smoothstep(.01,.14,abs(h+.42));
    outgoingLight = outgoingLight*.64 + diffuseColor.rgb * (.26+.62*bounce)
                  + box*vec3(1.,.86,.42) + pow(abs(R.x),22.)*vec3(1.,.79,.5);
  `);
  const glass=new T.MeshStandardMaterial({vertexColors:true,roughness:.19});
  finishShader(glass,`
    vec3 R = reflect(-geometryViewDir,normal);
    float edge=pow(1.-abs(dot(normal,geometryViewDir)),2.);
    outgoingLight = outgoingLight*.72 + diffuseColor.rgb * .28 + edge*vec3(.08,.38,.55);
    outgoingLight += (.17-.13*R.x)*smoothstep(.56,.58,R.y+.28*R.x)*vec3(.66,1.,1.);
  `);
  // Fine, mip-filtered nap anchored in object space. Local coordinates
  // keep it still on the cheeks as the character looks around.
  function makeFlock() {
    const n=128, pixels=new Uint8Array(n*n);
    function mulberry32(seed) {
      return ()=>{
        let i=seed+=0x6D2B79F5;
        i=Math.imul(i^i>>>15,i|1);
        i^=i+Math.imul(i^i>>>7,i|61);
        return ((i^i>>>14)>>>0)/4294967296;
      };
    }
    const next=mulberry32(1728);
    for(let i=0;i<pixels.length;i++) pixels[i]=next()*256;
    const texture=new T.DataTexture(pixels,n,n,T.RedFormat);
    texture.generateMipmaps=true;
    texture.wrapS=texture.wrapT=T.RepeatWrapping;
    texture.magFilter=T.LinearFilter; texture.minFilter=T.LinearMipmapLinearFilter;
    texture.needsUpdate=true;
    return texture;
  }
  matte.map=makeFlock();
  const scatter=matte.onBeforeCompile;
  matte.onBeforeCompile=shader=>{
    scatter(shader);
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vMapUv=vec2(1.47*position.x+.88*position.z,2.1*position.y-.81*position.z+.61*position.x);
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      float nap=texture2D(map,vMapUv).r-.5;
      float warm=smoothstep(.03,.25,vColor.r-vColor.b);
      diffuseColor.rgb *= 1.+nap*warm*.191;
    `);
  };
  const palette=new Map();
  function color(hex) {
    if (hex.isColor) return hex;
    if (!palette.has(hex)) palette.set(hex,new T.Color(hex));
    return palette.get(hex);
  }
  const shade=(a,k)=>color(a).clone().multiplyScalar(k);
  const tint=(a,b,k)=>color(a).clone().lerp(color(b),clamp(k));

  // Bake each rigid part into a single indexed buffer per finish.
  const batches=new Map();
  function add(parent,geo,paint,mat=matte,p=[0,0,0],rot=[0,0,0]) {
    const lens=parent.name==='Goggle'?parent:null;
    if(lens) parent=lens.parent;
    if (!batches.has(parent)) batches.set(parent,new Map());
    const batch=batches.get(parent);
    if (!batch.has(mat)) batch.set(mat,{xyz:[],rgb:[],norm:[],index:[]});
    const {xyz,rgb,norm,index}=batch.get(mat), off=xyz.length/3;
    const pos=geo.attributes.position, n=geo.attributes.normal;
    const q=new T.Quaternion().setFromEuler(new T.Euler(...rot)), v=V(), r=V();
    for(let i=0;i<pos.count;i++) {
      v.fromBufferAttribute(pos,i);
      const c=color(typeof paint==='function'?paint(v.x,v.y,v.z,i):paint);
      v.applyQuaternion(q); r.fromBufferAttribute(n,i).applyQuaternion(q);
      v.x+=p[0]; v.y+=p[1]; v.z+=p[2];
      if(lens) {
        v.applyQuaternion(lens.quaternion).add(lens.position);
        r.applyQuaternion(lens.quaternion);
      }
      xyz.push(v.x,v.y,v.z); rgb.push(c.r,c.g,c.b); norm.push(r.x,r.y,r.z);
    }
    for (const i of geo.index.array) index.push(i+off);
  }
  function finish() {
    for(const [parent,batch] of batches) for(const [mat,b] of batch) {
      const g=new T.BufferGeometry();
      for(const [name,data] of [['position',b.xyz],['color',b.rgb],['normal',b.norm]])
        g.setAttribute(name,new T.Float32BufferAttribute(data,3));
      g.setIndex(b.index);
      const mesh=new T.Mesh(g,mat);
      mesh.name='Bulk / '+parent.name;
      parent.add(mesh);
    }
    batches.clear();
  }
  // Wrap longitude to keep normals continuous at the back seam.
  function grid(n,m,fn,wrap=true) {
    const g=new T.BufferGeometry(), xyz=[], index=[], stride=wrap?n:n+1;
    for(let j=0;j<=m;j++) for(let i=0;i<stride;i++) {
      xyz.push(...fn(i/n,j/m));
      if(j<m && i<n) {
        const a=j*stride+i,b=j*stride+(i+1)%stride;
        index.push(a,b,a+stride,b,b+stride,a+stride);
      }
    }
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setIndex(index); g.computeVertexNormals(); return g;
  }
  function oval(parent,c,p,size,mat=matte,rot,n=15,warp) {
    const g=new T.SphereGeometry(1,n,Math.ceil(n*.55));
    if(warp) {
      const a=g.attributes.position;
      for(let i=0;i<a.count;i++) a.setXYZ(i,...warp(a.getX(i),a.getY(i),a.getZ(i)));
      g.computeVertexNormals();
    }
    g.scale(...size); add(parent,g,c,mat,p,rot);
  }
  function brush(parent,c,points,radius,mat=matte,n=14,k=7) {
    const path=new T.CatmullRomCurve3(points.map(p=>V(...p)));
    const g=new T.TubeGeometry(path,n,1,k,false), a=g.attributes.position, v=V();
    for(let j=0;j<=n;j++) {
      const t=j/n, p=path.getPointAt(t), r=typeof radius==='number'?radius:radius(t);
      for(let i=0;i<=k;i++) {
        const h=j*(k+1)+i;
        v.fromBufferAttribute(a,h).sub(p).multiplyScalar(r).add(p); a.setXYZ(h,v.x,v.y,v.z);
      }
    }
    g.computeVertexNormals(); add(parent,g,c,mat);
  }
  function hoop(parent,c,p,rx,ry,r,mat=matte,rot) {
    const g=new T.TorusGeometry(rx,r,8,40);
    g.scale(1,ry/rx,1); add(parent,g,c,mat,p,rot);
  }
  function sculptBody() {
    const surface=(u,v,lift=0)=>{
      const h=2*v-1, a=TAU*u, r=sqrt(1-h*h)*(1-.24*h);
      return [(.608+lift)*r*sin(a),.888+.693*h,(.514+lift)*r*cos(a)+.045];
    };
    add(chest,grid(48,23,(u,v)=>surface(u,.303+.697*v)),(x,y,z)=>shade(fur,.64+.28*y-.52*bell(y-1.33,.169)-.21*bell(y-.685,.053)));
    add(chest,grid(32,21,(u,t)=>{const v=.176+.824*t; return surface((u-.5)*.303*sqrt(1-v*v),.18+.76*v,.006);},false),
      (x,y,z)=>shade(cream,1-.68*bell(y-1.265,.186)-.18*bell(y-.667,.05)-.39*bell(y-1.144,.079)*bell(x,.184)));
    // Seaside club shorts, piping and tied drawstring.
    const bands=[.0,.074,.132,.209,.266,.332];
    for(let i=0;i<bands.length-1;i++)
      add(chest,grid(48,i===0?6:3,(u,v)=>surface(u,mix(bands[i],bands[i+1],v),.018)),i%2?ivory:sea);
    hoop(chest,deep,[0,.607,.045],.625,.533,.017,matte,[PI/2,0,0]);
    hoop(chest,sea,[0,.647,.045],.635,.54,.041,matte,[PI/2,0,0]);
    hoop(chest,ivory,[0,.678,.045],.632,.539,.012,matte,[PI/2,0,0]);
    for(const {s,foot} of sides) {
      oval(chest,(x,y)=>shade(sea,.84+1.6*y),[s*.265,.322,.038],[.212,.124,.24]);
      hoop(chest,deep,[s*.271,.234,.038],.174,.195,.024,matte,[PI/2,s*.089,0]);
      oval(foot,(x,y)=>shade(fur,.42-.12*bell(y,.04)),[0,.246,.01],[.166,.216,.177]);
      oval(foot,(x,y,z)=>shade(cocoa,.78+.45*z),[0,.121,.092],[.21,.121,.294],matte,undefined,20);
      for(let i=-1;i<=1;i++)
        oval(foot,(x,y,z)=>shade(0x8e4226,.66+z*2.7+.9*y),[.121*i,.1,.293-.038*i*i],[.089,.094,.121],matte,undefined,20);
      brush(chest,ivory,[[0,.621,.633],[s*.105,.664,.627],[s*.128,.613,.621],[s*.015,.614,.634],[s*.066,.496,.606]],.015);
      oval(chest,gold,[s*.066,.495,.607],[.02,.03,.021],metal);
      oval(tie,(x,y)=>shade(red,1-.59*bell(x+s*.08,.05)-.28*bell(y,.014)),[s*.119,0,0],[.117,.106,.064],polish,[0,s*.14,s*.06],
        22,(x,y,z)=>[x,y*(1+s*x*.47),z*(1-.4*bell(y,.23))]);
    }
    oval(chest,ivory,[0,.624,.641],[.039,.039,.037]);
    oval(tie,0xdf1023,[0,0,.03],[.078,.081,.072],polish);
    oval(tie,gold,[0,0,.095],[.038,.038,.016],metal);
    add(tail,grid(20,18,(u,v)=>{
      const r=pow(1-v*v,.52)*(1-.54*v);
      return [.41*v*v-.22*r*sin(TAU*u),-.317*sin(2.07*v)-.185*r*cos(TAU*u),-1.15*v];
    }),(x,y,z)=>tint(fur,cocoa,-z*.8));
  }

  function sculptFace() {
    add(head,grid(64,40,(u,v)=>{
      const h=sin(PI*(v-.5)), a=u*TAU, r=cos(PI*(v-.5));
      return [r*.695*(1-.10*h+.09*bell(h+.32,.37))*sin(a),h*.554,r*.548*cos(a)];
    }),(x,y,z)=>{
      const light=bell(y+.14,.26)*bell(abs(x)-.46,.24)*smooth(z*4);
      const flush=bell(y+.127,.079)*bell(abs(x)-.459,.114)*smooth(z*4);
      const blush=tint(tint(fur,0xe68b48,light*.63),0xff7959,flush*.82);
      const ao=1-.71*bell(abs(x)-.252,.21)*bell(y,.19)-.68*bell(y-.344,.092)-.4*bell(abs(x)-.58,.08)*bell(y-.2,.09);
      return shade(blush,(z>0?ao:1)*(.81+.19*y+.4*light));
    });
    // A broad pale bib narrows into the chin. Surface is pulled around
    // both jowls instead of scaling a round muzzle over the nose.
    oval(head,(x,y,z)=>shade(cream,1-.6*bell(y-.061,.08)*bell(x,.349)-.24*bell(y+.238,.074)),
      [0,-.27,.343],[.584,.254,.217],matte,undefined,44,
      (x,y,z)=>[x*(1+.217*y),y+.24*x*x,z-.41*x*x]);
    // A fitted, deforming smile patch. Every row accounts for the exact
    // curvature of the chin so the smile survives low and profile angles.
    const lip=(u,v)=>{
      const x=u*2-1;
      const arc=pow(1-x*x,.68);
      return [.243*x,.006-.207*arc*(1-v)+v*.057*arc,0];
    };
    add(jaw,grid(44,9,lip,false),(x,y)=>tint(0x320919,0xac2634,-y*4.33));
    add(jaw,grid(24,7,(u,v)=>{
      const x=u*2-1;
      return [.109*x,-.152+(.077*v-.041)*sqrt(1-x*x)+.018*x*x-.01*bell(x,.17)*v,.003];
    },false),(x,y)=>tint(0xf74156,0xff9a93,(y+.19)*12));
    for(const {s,brow,eye,lid} of sides) {
      oval(head,cocoa,[s*.627,.202,-.027],[.145,.147,.105],matte,[0,s*.54,0]);
      oval(head,fur,[s*.655,.211,.039],[.11,.117,.056],matte,[0,s*.54,0]);
      oval(head,(x,y)=>tint(0x843328,0xffac78,.36-y*9),[s*.677,.218,.074],[.079,.081,.037],matte,[0,s*.54,0]);
      oval(head,(x,y,z)=>shade(cream,1-.58*bell(x+s*.147,.087)*bell(y-.062,.06)-.26*bell(y+.115,.048)),[s*.167,-.131,.53],[.213,.115,.134],matte,[0,s*.28,s*.24],32);
      for(const [x,y,z] of [[.193,-.127,.661],[.247,-.157,.634],[.255,-.102,.639]])
        oval(head,0xa75732,[s*x,y,z],[.013,.013,.012],matte,undefined,9);
      for(let i=-1;i<=1;i++)
        brush(head,0xffe6b0,[[s*.292,-.14+i*.027,.595],[s*.474,-.122+i*.058,.593],[s*(.687-.035*i*i),-.155+i*.096,.566]],
          t=>.008*(1-t*t),matte,10,5);
      lid.rotation.y=s*.315;
      brush(lid,ink,[[-.137,-.014,.016],[-.08,.04,.045],[0,.058,.06],[.08,.04,.045],[.137,-.014,.016]],
        t=>.021*pow(sin(PI*t),.41),matte,16,7);
      eye.rotation.y=s*.244;
      oval(eye,0x4a2019,[0,.009,-.018],[.168,.189,.079],polish,undefined,24);
      oval(eye,(x,y)=>shade(0xfff8ea,1-.28*bell(y-.166,.042)-.34*bell(y+.139,.04)),[0,0,0],[.158,.18,.083],polish,undefined,24);
      oval(eye,(x,y)=>tint(0x21142b,0xec9228,-y*9),[-s*.022,.002,.052],[.128,.151,.065],polish,undefined,30);
      oval(eye,0x150f20,[-s*.028,.017,.076],[.093,.107,.052],polish,undefined,26);
      oval(eye,shade(0xffffff,3),[-s*.028-.037,.063,.12],[.037,.039,.015],bright,undefined,12);
      oval(eye,shade(0xffffff,3),[-s*.022+.046,-.034,.122],[.016,.016,.009],bright,undefined,10);
      brush(brow,0x4c1b13,[[-s*.104,-.004,.051],[-s*.041,.031,.026],[s*.028,.032,0],[s*.109,-.012,-.052]],
        t=>.038*pow(sin(PI*t),.47)*(1.23-.67*t),matte,18,10);
    }
    oval(head,ink,[0,-.06,.65],[.13,.086,.084],polish,undefined,32,
      (x,y,z)=>[x*(1+.39*y),y,z]);
    oval(head,0x936457,[-.031,-.027,.724],[.036,.01,.007],polish,[0,0,.12]);
  }
  function sculptGoggles() {
    hoop(head,deep,[0,.354,0],.57,.441,.047,matte,[PI/2,0,0]);
    brush(head,gold,[[-.081,.458,.406],[0,.498,.436],[.081,.458,.406]],t=>.033*(1+.42*sin(t*PI)),metal);
    for(const {s} of sides) {
      const lens=group(head,'Goggle',s*.263,.448,.336);
      lens.rotation.set(-.724,s*.425,0,'YXZ');
      oval(lens,deep,[0,0,-.071],[.252,.228,.095],matte);
      hoop(lens,gold,[0,0,.013],.231,.208,.037,metal);
      hoop(lens,0xffee8d,[0,0,.039],.226,.202,.009,metal);
      oval(lens,(x,y)=>shade(tint(0x00349a,0x08f1da,.29-y*4.4),1-.76*smooth((Math.hypot(x,y*1.12)-.155)*19)),[0,0,.002],[.215,.192,.084],glass,undefined,32);
      oval(lens,shade(0xebffff,2.4),[-.072,.083,.075],[.064,.016,.009],bright,[-.225,-.155,.43]);
      oval(lens,shade(0xffffff,3),[.011,.108,.071],[.017,.014,.008],bright);
      oval(head,gold,[s*.52,.391,.215],[.05,.078,.079],metal);
      oval(head,deep,[s*.554,.392,.232],[.024,.047,.048],polish);
      oval(head,gold,[s*.574,.394,.235],[.014,.028,.029],metal);
      head.remove(lens);
    }
    for(const [x,y,r] of [[-.08,.535,.57],[.061,.522,-.27],[.153,.496,-.57]])
      oval(head,fur,[x,y,.03],[.078,.119,.125],matte,[0,0,r],18,(x,y,z)=>[x*(1-y*.45),y,z]);
  }
  // Continuous shoulder-to-wrist skin. Transport a frame along a quadratic
  // centerline, so even the long arc around the goggles bends without seams.
  function sculptArm(side) {
    const {s,paw}=side;
    const rows=18, cols=14;
    const g=grid(cols,rows,()=>[0,0,0]), a=g.attributes.position, n=g.attributes.normal;
    a.setUsage(T.DynamicDrawUsage); n.setUsage(T.DynamicDrawUsage);
    const circle=Array.from({length:cols},(_,i)=>[sin(TAU*i/cols),cos(TAU*i/cols)]);
    const rgb=[];
    for(let i=0;i<a.count;i++) {
      const t=Math.floor(i/cols)/rows;
      rgb.push(...tint(fur,cocoa,smooth((t-.53)*2.3)).multiplyScalar(.78+.27*t).toArray());
    }
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    const arm=new T.Mesh(g,matte); arm.frustumCulled=false; chest.add(arm);
    const p0=V(s*.377,1.128,.01), p1=V(), p2=V(), axis=V(), sideX=V(), sideZ=V(), p=V(), normal=V();
    side.reach=(ex,ey,ez,x,y,z,twist,curl,fan)=>{
      p1.set(s*ex,ey,ez); p2.set(s*x,y,z);
      paw.position.copy(p2);
      sideZ.set(0,0,1);
      for(let j=0;j<=rows;j++) {
        const t=j/rows,h=1-t;
        p.copy(p0).multiplyScalar(h*h).addScaledVector(p1,2*t*h).addScaledVector(p2,t*t);
        axis.copy(p2).multiplyScalar(t).addScaledVector(p1,h-t).addScaledVector(p0,-h).normalize();
        sideX.crossVectors(axis,sideZ).normalize();
        sideZ.crossVectors(sideX,axis).normalize();
        const radius=(.166-.066*t)*sqrt(clamp(1-pow(1-t,12)));
        for(let i=0;i<cols;i++) {
          normal.copy(sideX).multiplyScalar(circle[i][0]).addScaledVector(sideZ,circle[i][1]);
          n.setXYZ(j*cols+i,normal.x,normal.y,normal.z);
          a.setXYZ(j*cols+i,p.x+radius*normal.x,p.y+radius*normal.y,p.z+radius*normal.z);
        }
      }
      a.needsUpdate=n.needsUpdate=true;
      paw.rotation.set(curl,s*twist,s*fan,'ZXY');
    };
    oval(paw,cocoa,[0,.02,0],[.143,.163,.117]);
    for(let i=-1;i<=1;i++) oval(paw,(x,y)=>shade(0x8a4329,.59+4.8*y),[i*.082,.135-i*i*.021,0],[.061,.092,.084],matte,[0,0,-i*.18],14);
    oval(paw,(x,y)=>shade(0x8a4329,.7+2.7*y),[-s*.119,.036,.034],[.067,.096,.073],matte,[0,0,s*.44],14);
    oval(paw,0xde7653,[0,.037,.106],[.079,.066,.021]);
    for(let i=-1;i<=1;i++) oval(paw,0xf29568,[i*.084,.159-i*i*.021,.079],[.032,.04,.013],matte,undefined,10);
  }
  sculptBody(); sculptFace(); sculptGoggles(); sides.forEach(sculptArm);
  finish();

  const smileGeo=jaw.children[0].geometry, smilePos=smileGeo.attributes.position;
  smilePos.setUsage(T.DynamicDrawUsage);
  const smileRest=smilePos.array.slice();
  function grin(smile) {
    for(let i=0;i<smilePos.count;i++) {
      const px=smileRest[i*3], py=smileRest[i*3+1]*smile, lift=smileRest[i*3+2];
      const h=(py+.067)/.254;
      let x=px/(.584*(1+.217*h));
      const y=h-.24*x*x;
      x=px/(.584*(1+.217*y));
      smilePos.setXYZ(i,px,py,.343-.538+.217*(sqrt(Math.max(0,1-x*x-y*y))-.41*x*x)+.006+lift);
    }
    smilePos.needsUpdate=true;
  }

  // Arm keys are quadratic control point, palm center, then palm twist,
  // curl and fan. Explicit palm arcs avoid pole flips at full extension.
  // ready starts at idle, jump starts at full ready, cheer starts at swim.
  function channels(name,t,amount,s) {
    const breath=sin(t*3), beat=sin(t*5.7), stroke=TAU*t/.96, high=sin(stroke);
    const wave=smooth((sin(t*1.72+.56)+.24)*1.48)*(s>0?1:0);
    const idle=[.793,1.036,-.02, .717,.744,.246, -2.76,.46,-2.998];
    const hello=[1.041,1.028,.14, .933+.094*sin(11*t),1.582+.04*cos(11*t),.29,.072,.164,.174-.277*sin(11*t)];
    const crouch=[.71,1.07,-.24,.779,1.012,-.69,-1,-1.34,-1.92];
    const star=[.966,1.23,.04,1.119,1.902,.108,.04,.108,-.249];
    const arrow=[1.206,2.411,-.083,.199,2.576,.07,-.67,.092,1.395];
    const reach=.5-.5*cos(stroke);
    const strokeArm=[.991-.139*reach,.962+.127*high,.26+.085*high+.18*reach,
      1.048-.765*reach,.982+.131*high,.293+.627*reach+.241*high,.31-.52*high,.956+.36*high-.18*reach,-.991+2.32*reach];
    const combine=(a,b,k)=>a.map((v,i)=>mix(v,b[i],k));
    // bob, squash, pitch, yaw, roll, head pitch/yaw/roll, smile, kick, brow, arm[9]
    const base=[0,.014*breath,0,.043*sin(t*1.7),0,-.045+.026*breath,-.11*sin(t*1.7),.063*sin(t*2.7),.923+.069*breath,0,.5+.28*breath];
    const waveArm=combine(idle,hello,wave);
    waveArm[3]+=.129*sin(PI*wave);
    waveArm[5]+=.141*sin(PI*wave);
    const neutral=base.concat(waveArm);
    const low=[-.08,-.132,.21,-.074,.029,-.242,.10,-.1,.56,0,-.38].concat(crouch);
    const fly=[0,.042,-.059,0,-.045,-.171,0,.068,1.11,.26*s,1].concat(star);
    const swim=[.063*high,.003,.035,.092*cos(stroke),.02*high,-.207-.055*high,-.115*cos(stroke),.061*high,1.05+.095*high,.59*s*sin(stroke*2),.73+.24*high].concat(strokeArm);
    switch(name) {
      case 'ready': return combine(neutral,low,smooth(amount));
      case 'jump': return combine(low,fly,smooth(amount));
      case 'dive': {
        const f=smooth(amount), arc=sin(PI*f);
        const c=combine(fly,[0,.039,0,0,0,.032,0,0,.58,.07,.45].concat(arrow),f);
        c[14]+=.186*arc;
        c[15]+=.195*arc;
        return c;
      }
      case 'swim': return swim;
      case 'cheer': {
        const up=smooth((t-.142)/.326), settle=smooth((t-.56)/.48);
        const scoop=[.98,.83,.323,.334,.831,.812,.12,.52,1.29];
        const toss=[1.074,1.493,.19,.952,2.12,.315,.43,.22,.21];
        const c=combine(combine(swim,[-.069,-.064,.138,0,0,-.143,0,0,.65,.26*s,0].concat(scoop),smooth(t/.169)),
                        [.095,.05,-.10,0,0,-.254,0,.073,1.22,-.38*s,1.14].concat(toss),up);
        return combine(c,channels('win',t,1,s),settle);
      }
      case 'present': {
        // Palms turn inward; their world-space midpoint is the gem's socket.
        const lift=.022*sin(3*t)+.014*beat;
        return [.018*beat,.011*breath,.01,.054*sin(1.43*t),.021*breath,
          .018+.09*sin(t*1.78),.07*sin(t*1.9),.056*cos(2.4*t),1.064+.067*beat,0,.81+.13*breath]
          .concat([.95,.875+lift,.34, .353,.947+lift,.823,-1.24,.15,.41]);
      }
      case 'win': return [.028*(1+beat),.018*beat,-.033,.12*sin(t*3),.062*beat,-.122-.056*beat,0,.096*cos(t*3),1.08+.121*beat,.198*s*beat,1]
        .concat([1.028,1.254+.102*s*beat,.072,1.021+.075*beat,1.884+s*.24*beat,.26,.18,.21,.03+s*.18*beat]);
      default: return neutral;
    }
  }
  function accents(name,t,amount,s) {
    const dive=name==='dive'?smooth(amount):0;
    const swim=name==='swim'?1:name==='cheer'?1-smooth(t/.25):0;
    const grin=name==='win'||name==='cheer'||name==='present'?bell((t+1.57)%2.21-.64,.188):0;
    const wink=s<0?bell(t%7.306-.865,.118)*(name==='idle'?1:name==='ready'?1-smooth(amount):0):0;
    const blink=Math.max(wink,grin,bell((t+1.15)%3.29-2.79,.069));
    return [blink,.084*sin(1.7*t),.009*s*sin(t*4),.135*sin(2.4*t),
      .04*sin(5*t)+swim*.15*sin(6.54*t)-dive*.69,.29*sin(3*t)+swim*.36*cos(6.54*t),
      -.04*sin(7*t),.072*sin(5*t)];
  }
  // The optional crossfade is stateless. Continue advancing both clocks.
  // pose('swim',t,1,{name:'dive',t:elapsed,amount:1},t/.28)
  function pose(name,t,amount=1,from,weight=1) {
    for(const side of sides) {
      const {s,foot,brow,eye,lid}=side;
      const c=channels(name,t,amount,s), d=accents(name,t,amount,s);
      if(from && weight<1) {
        const old=channels(from.name,from.t,from.amount??1,s);
        const verticalTravel=abs(old[15]-c[15]);
        const before=accents(from.name,from.t,from.amount??1,s), f=smooth(weight);
        for(let i=0;i<c.length;i++) c[i]=mix(old[i],c[i],f);
        for(let i=0;i<d.length;i++) d[i]=mix(before[i],d[i],f);
        // Sweep out around the cheeks when separating the palms after entry.
        if(from.name==='dive'||name==='dive') {
          const arc=sin(PI*f)*smooth(from.name==='dive'?from.amount??1:amount)*smooth(verticalTravel/1.26);
          c[11]+=.22*arc;
          c[14]+=.452*arc;
        }
      }
      const [bob,squash,pitch,yaw,roll,hp,hy,hr,smile,kick,lift,...arm]=c;
      const [blink,look,raise,angle,wag,swish,nod,swing]=d;
      if(s===1) {
        pelvis.position.y=bob;
        chest.scale.set(1-squash*.41,1+squash,1-squash*.41);
        chest.rotation.set(pitch,yaw,roll);
        chest.position.set(0,-.43*squash,-.49*pitch);
        head.rotation.set(hp,hy,hr);
        grin(smile);
        tie.rotation.set(nod,0,swing-roll);
        tail.rotation.set(wag+1.08*Math.max(0,-bob),swish,0);
      }
      const shut=smooth((blink-.32)/.43);
      eye.visible=shut<1;
      eye.scale.y=1-.93*blink;
      eye.position.z=.486-.095*shut;
      eye.rotation.y=.244*s+look-.064*hy;
      lid.visible=shut>0;
      lid.scale.y=.25+.75*shut;
      brow.position.y=.218+.033*lift+raise-.034*blink;
      brow.rotation.z=s*(.157-.26*lift)+angle;
      foot.position.set(.282*s,.39*Math.max(0,-kick)+Math.max(0,bob),kick*.31);
      foot.rotation.set(-kick,s*.18,0);
      side.reach(...arm);
    }
  }
  pose('idle',0);
  return {root,pose,anchors:{head,pawL:sides[1].paw,pawR:sides[0].paw}};
};
})();
