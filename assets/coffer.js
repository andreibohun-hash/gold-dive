// The three house coffers. Open lid coordinates are XY, the hinge runs along X.
(function () {
  'use strict';
  const {PI, sin, cos, abs, min, max} = Math;
  const CFG = {
    hinge: -.81,       // closed front at +.84
    opening: 1.01,     // height of receiver lip
    coin: 1.235,       // diameter of the badge
    stacks: [4,5,6,6,5,4, 4,5,6,6,5,4, 3,3,4,4,3,3], // back, middle, front
    delay: .24,        // last deposit settles before the lid swings
    swing: .56,        // seconds until lock
    // metal shadow / body / rim light, lacquer / velvet / luminous cut stones
    houses: [
      [0x6f240e,0xff9909,0xfff390,0x632ab4,0x42175e,0xffdc49],
      [0x183664,0x73abdf,0xeaffff,0x085faf,0x053465,0x57faff],
      [0x61132a,0xe95237,0xffcea4,0xb51b50,0x600f39,0xff7485]
    ]
  };
  const clamp = x=>min(1,max(0,x));
  const smooth = x=>(x=clamp(x),x*x*(3-2*x));

  // A single finish per chest. Piece codes select the different metal grades,
  // enamel, velvet, keyhole and inset lamps without splitting either rigid part.
  function finish(T,metal) {
    const swatches = CFG.houses[metal].map(hex=>new T.Color(hex));
    return new T.ShaderMaterial({
      name:'Coffer • rolled metal and vitreous enamel',
      uniforms:{
        palette:{value:swatches}, response:{value:new T.Vector4()}
      },
      vertexShader:`
        attribute float surface;
        varying vec3 localPos, worldNormal, eye;
        varying float grade;
        void main(){
          localPos=position;
          grade=surface;
          vec4 p=modelMatrix*vec4(position,1.);
          worldNormal=mat3(modelMatrix)*normal;
          eye=cameraPosition-p.xyz;
          gl_Position=projectionMatrix*viewMatrix*p;
        }`,
      fragmentShader:`
        uniform vec3 palette[6];
        uniform vec4 response; // focus, contact light, reject, sweep
        varying vec3 localPos,worldNormal,eye;
        varying float grade;
        float strip(float u,float w,float blur) {
          return 1.-smoothstep(w,w+blur,abs(u));
        }
        void main() {
          vec3 N=normalize(worldNormal), V=normalize(eye), R=reflect(-V,N);
          float key=dot(N,vec3(-.44,.77,.46));
          float edge=1.-clamp(dot(N,V),0.,1.);
          float a=R.x+.41*R.y+.28*localPos.x;
          float b=R.y-.33*R.x;
          float card=.31*strip(a+.61,.13,.27)+.56*strip(a+.42,.035,.075)
                    +.57*strip(a-.78,.054,.084)+.48*strip(b-.54,.08,.23)
                    +.41*strip(b+.59,.04,.16);
          float sweep=strip(localPos.x+.38*localPos.y-response.w,.032,.24);
          float h=.246+.259*key+.175*R.y+.103*edge + .81*card
                 -.245*strip(a-.28,.12,.15)+.084*sin(8.*b);
          vec3 col;
          if(grade<2.5) {
            h+=.185*(grade-1.)+response.x*.034;
            col=mix(palette[0],palette[1],smoothstep(-.04,.625,h));
            col=mix(col,palette[2],smoothstep(.525,1.04,h));
            col+=vec3(.99,.96,.91)*smoothstep(.94,1.36,h);
            col+=vec3(.01,.026,.065)*strip(R.y,.01,.16);
          } else if(grade<4.5) {
            vec3 paint=grade<3.5?palette[3]:palette[4];
            float satin=grade<3.5?1.:.09;
            vec2 q=localPos.xy-vec2(0.,.825);
            bool lining=grade>3.5;
            vec2 cut=abs(localPos.xy-vec2(0.,.56));
            float ao=.4+.6*smoothstep(.238,.48,length(cut));
            ao*=.52+.48*smoothstep(.103,.222,abs(cut.x-1.012));
            ao*=.57+.43*strip(cut.y, .16, .16);
            if(lining) {
              float bed=strip(q.y,.43,.22)*strip(q.x,1.,.28);
              ao=(.43+.64*bed)*(.43+.57*smoothstep(.72,.88,length(q)));
            }
            float seam=abs(fract((q.x+q.y)*2.65)-.5);
            float tuft=seam*abs(fract((q.x-q.y)*2.65)-.5);
            float relief=mix(.63+1.68*tuft,1.,satin);
            col=paint*max(.11,.45+.51*key+.28*localPos.y)*relief;
            col+=(.043*card+.075*edge*edge)*satin;
            col*=mix(1.,ao,lining?1.:smoothstep(.68,.77,localPos.z));
            if(lining) {
              float ring=strip(length(q)-.737,.015,.32);
              col+=response.x*ring*vec3(.014,.40,.245);
            }
          } else if(grade<5.5) {
            col=vec3(.011,.005,.024);
          } else {
            col=palette[5]*(.44+.66*key)+vec3(.99)*card*.21;
            if(grade>6.5) col=palette[0]*.27;
            col=mix(col,vec3(.034,1.,.56),response.x);
            col+=vec3(.26)*response.x*response.x;
          }
          float polish=grade<2.5||grade>5.5?1.:.19;
          col+=polish*(palette[2]*response.y*.48+vec3(1.,.92,.74)*sweep*.98);
          col=mix(col,vec3(1.,.035,.035),response.z*polish*.72);
          gl_FragColor=vec4(col,1.);
          #include <colorspace_fragment>
        }`
    });
  }

  // Clockwise depth profiles on a counterclockwise contour. Each contour point
  // holds its 2D position and outward normal, so the rolled edges shade smoothly.
  function roundRect(w,h,r,n=3) {
    const points=[];
    for(let i=0;i<4;i++) {
      const cx=(i===0||i===3?1:-1)*(w/2-r), cy=(i<2?1:-1)*(h/2-r);
      for(let j=0;j<=n;j++){
        const a=(i+j/n)*PI/2, u=cos(a),v=sin(a);
        points.push([cx+r*u,cy+r*v,u,v]);
      }
    }
    return points;
  }
  function oval(w,h,n) {
    return Array.from({length:n},(_,i)=>{
      const t=2*PI*i/n, x=cos(t),y=sin(t), m=Math.hypot(x*h,y*w);
      return [x*w/2,y*h/2,x*h/m,y*w/m];
    });
  }

  // Mesh builder with a local work plane for the horizontal rails, side
  // handles and lid straps. No temporary Mesh instances for individual details.
  function workshop(T,parent,material) {
    const p=[],norm=[],ids=[],idx=[];
    let frame=new T.Matrix4();
    const v=new T.Vector3(), normal=new T.Vector3();
    function plane(x,y,z,rx,ry,rz,build) {
      const prev=frame;
      frame=prev.clone().multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).setPosition(x,y,z));
      build();
      frame=prev;
    }
    function vertex(x,y,z,nx,ny,nz,id) {
      v.set(x,y,z).applyMatrix4(frame);
      normal.set(nx,ny,nz).transformDirection(frame);
      p.push(v.x,v.y,v.z);
      norm.push(normal.x,normal.y,normal.z);
      ids.push(id);
    }
    function link(base,n) {
      for(let i=0;i<n;i++) {
        const a=base+i,b=base+(i+1)%n;
        idx.push(a,b,b+n,a,b+n,a+n);
      }
    }
    function lathe(id,x,y,z,contour,steps,cap=true) {
      const n=contour.length;
      let first=ids.length;
      for(let i=0;i<steps.length;i++){
        const [inset,d,m,nz]=steps[i];
        for(const [a,b,u,v] of contour)
          vertex(x+a-u*inset,y+b-v*inset,z+d,m*u,m*v,nz,id);
        if(i)link(ids.length-2*n,n);
      }
      if(cap){
        const last=ids.length-n;
        for(let i=1;i<n-1;i++)idx.push(first,first+i+1,first+i,last,last+i,last+i+1);
      }
    }
    function solid(id,x,y,z,shape,d,b) {
      const s=d/2;
      lathe(id,x,y,z,shape,[[b,-s,0,-1],[0,b-s,1,0],[0,s-b,1,0],[b,s,0,1]]);
    }
    function box(id,x,y,z,w,h,d,r=.055,b=.02,n=2){
      solid(id,x,y,z,roundRect(w,h,r,n),d,min(b,r*.96,d*.48));
    }
    function disk(id,x,y,z,r,d,b=.016,n=24) {
      solid(id,x,y,z,oval(2*r,2*r,n),d,min(b,d*.47));
    }
    function frameRing(id,x,y,z,shape,band,d,b){
      const s=d/2;
      lathe(id,x,y,z,shape,[[b,-s,0,-1],[0,b-s,1,0],[0,s-b,1,0],[b,s,0,1],
        [band-b,s,0,1],[band,s-b,-1,0],[band,b-s,-1,0],[band-b,-s,0,-1],[b,-s,0,-1]],false);
    }
    function rail(id,x,y,z,w,h,d,r,band,b,n=3) {
      frameRing(id,x,y,z,roundRect(w,h,r,n),band,d,b);
    }
    function bezel(id,x,y,z,r,band,d,b,n=40) {
      frameRing(id,x,y,z,oval(2*r,2*r,n),band,d,b);
    }
    function gem(id,x,y,z,w,h,d) {
      const points=[[1,0],[0,1],[-1,0],[0,-1]];
      const base=ids.length;
      for(let j=0;j<4;j++){
        const [a,b]=points[j],[c,e]=points[(j+1)%4];
        for(const [u,v,k] of [[a,b,0],[c,e,0],[c,e,1],[a,b,1]])
          vertex(x+u*w*(k ? .22 : .5),y+v*h*(k ? .22 : .5),z+k*d,a+c,b+e,1,id);
        const i=base+4*j;
        idx.push(i,i+1,i+2,i,i+2,i+3);
      }
      for(const [a,b] of points)vertex(x+a*w*.22,y+b*h*.22,z+d,0,0,1,id);
      const k=base+16;
      idx.push(k,k+1,k+2,k,k+2,k+3);
    }
    function build(name) {
      const geom=new T.BufferGeometry();
      for(const [key,data,size] of [['position',p,3],['normal',norm,3],['surface',ids,1]])
        geom.setAttribute(key,new T.Float32BufferAttribute(data,size));
      geom.setIndex(idx);
      const mesh=new T.Mesh(geom,material);
      mesh.name=name;parent.add(mesh);
      return mesh;
    }
    return {box,disk,rail,bezel,gem,plane,solid,build};
  }

  const DARK=0, METAL=1, LIGHT=2, LACQUER=3, VELVET=4, INK=5, STONE=6, LAMP=7;

  function makeCase(b) {
    const {box,rail,plane,disk,bezel,gem}=b;
    plane(0,0,0,-PI/2,0,0,()=>{
      box(INK,0,0,.115,2.65,1.53,.14,.18,.04);
      box(METAL,0,0,.18,2.78,1.68,.145,.2,.043);
      rail(LACQUER,0,0,.55,2.68,1.56,.74,.19,.16,.046);
      rail(DARK,0,0,.282,2.72,1.6,.062,.17,.1,.016);
      box(VELVET,0,0,.76,2.43,1.34,.12,.15,.044);
      rail(INK,0,0,.887,2.765,1.66,.08,.22,.21,.023);
      rail(METAL,0,0,.95,2.85,1.74,.12,.23,.205,.037);
      rail(LAMP,0,0,1.008,2.73,1.62,.02,.17,.042,.008);
      for(const x of [-1.12,1.12]) for(const y of [-.61,.61]){
        box(DARK,x,y,.078,.426,.405,.156,.095,.044);
        box(LIGHT,x,y,.153,.465,.414,.086,.093,.027);
      }
    });
    for(const s of [-1,1]){
      const x=s*1.012;
      // Rounded reinforced bands, little diamond clasps and side bails.
      box(INK,x,.56,.792,.34,.657,.086,.065,.023);
      box(METAL,x,.558,.819,.278,.656,.103,.057,.032);
      box(DARK,x,.56,.872,.14,.54,.021,.049,.008);
      box(LIGHT,x,.56,.884,.091,.514,.025,.042,.009);
      gem(METAL,x,.552,.895,.276,.37,.056);
      gem(STONE,x,.552,.941,.16,.219,.045);
      plane(s*1.32,.56,0,0,s*PI/2,0,()=>{
        rail(DARK,0,-.045,.066,.84,.398,.082,.135,.073,.02,2);
        for(const sign of [-1,1]) disk(METAL,.334*sign,.093,.08,.092,.102,.018,12);
        box(METAL,0,-.212,.071,.52,.09,.11,.041,.025);
      });
      // Art-deco wings run out from the lock.
      for(let j=-1;j<=1;j++){
        const w=.557-.092*Math.abs(j);
        box(j?METAL:LIGHT,s*(.259+w/2),.575+j*.102,.79,w,.054,.043,.024,.012,1);
      }
      plane(s*.895,.99,-.804,0,PI/2,0,()=>disk(DARK,0,0,0,.096,.52,.024,16));
    }
    disk(INK,0,.57,.795,.345,.09,.028,32);
    disk(METAL,0,.57,.866,.308,.133,.034,32);
    bezel(LIGHT,0,.57,.942,.264,.039,.037,.012,32);
    disk(DARK,0,.57,.942,.219,.034,.01);
    disk(LIGHT,0,.57,.966,.187,.041,.012);
    disk(INK,0,.609,.99,.072,.018,.006,20);
    box(INK,0,.511,.99,.081,.142,.017,.024,.005,2);
    b.build('Coffer • escutcheon and box');
  }

  function makeCover(b) {
    const {box,plane,rail,gem,bezel,disk,solid}=b;
    // Barrel roof. Built in the lid's own plane, the half-ellipse becomes
    // the crown when the hinge rotates through 90 degrees.
    function arch(x,w,r,h,id) {
      const contour=[];
      for(let i=0;i<=16;i++) {
        const a=PI*i/16, u=cos(a),v=sin(a), k=Math.hypot(u*h,v*r);
        contour.push([r*u,h*v,u*h/k,v*r/k]);
      }
      plane(x,.825,-.095,0,-PI/2,PI/2,()=>solid(id,0,0,0,contour,w,.028));
    }
    arch(0,2.72,.792,.42,LACQUER);
    for(const s of [-1,1]){
      arch(s*1.293,.17,.815,.462,METAL);
      arch(s*1.01,.209,.812,.447,METAL);
      arch(s*1.01,.09,.82,.457,DARK);
    }
    box(DARK,0,.825,-.102,2.814,1.65,.116,.216,.038,3);
    box(VELVET,0,.825,-.032,2.726,1.568,.083,.176,.028,4);
    rail(METAL,0,.825,-.015,2.85,1.65,.18,.232,.149,.046,4);
    rail(LIGHT,0,.825,.047,2.644,1.447,.066,.135,.06,.017);
    rail(LAMP,0,.825,.044,2.47,1.275,.035,.105,.031,.009);
    for(const s of [-1,1]){
      // Graduated, fluted fan behind each side of the medallion.
      for(let j=-2;j<=2;j++){
        const len=.69-.066*Math.abs(j);
        plane(.514*s,.825,.027,0,0,.331*j*s,()=>{
          box(DARK,s*len/2,0,0,len,.098,.052,.044,.014,1);
          box(j%2?METAL:LIGHT,s*len/2,0,.029,len-.042,.055,.036,.026,.012,1);
        });
      }
      gem(METAL,1.014*s,.825,.009,.346,.464,.122);
      gem(STONE,1.014*s,.825,.122,.201,.304,.062);
      for(const t of [-1,1])gem(LIGHT,1.227*s,.825+t*.645,.079,.114,.114,.041);
    }
    disk(INK,0,.825,.058,.773,.104,.033,48);
    bezel(METAL,0,.825,.104,.751,.106,.129,.034,48);
    bezel(LAMP,0,.825,.169,.689,.048,.045,.014,48);
    bezel(DARK,0,.825,.115,.644,.043,.05,.016,48);
    // The top coin sits in a socket sunk into the arch.
    plane(0,.825,-.465,0,PI,0,()=>{
      disk(DARK,0,0,-.013,.475,.148,.023,36);
      bezel(METAL,0,0,.059,.465,.079,.06,.021);
    });
    // Outer lock tongue ends just above the keyhole when the lid seats.
    box(METAL,0,1.652,-.104,.38,.106,.425,.048,.031);
    box(LIGHT,0,1.704,-.104,.236,.05,.333,.024,.018);
    plane(0,1.726,-.104,-PI/2,0,0,()=>gem(STONE,0,0,0,.146,.211,.041));
    b.build('Coffer • arched lid and sunburst');
  }

  // Static instance buffers. The fill ratio sets a draw count, and a single
  // translation lowers the entire tray as the hinge closes.
  function treasure(T,parent,mint,metal) {
    const heights=CFG.stacks;
    const capacity=heights.reduce((n,h)=>n+h,0);
    const obj=new T.InstancedMesh(mint.lowGeometry,mint.materials[metal],capacity);
    const dummy=new T.Object3D(), tint=new T.Color();
    const slots=[];
    // The first handful builds a small stack towards the far lip. Later
    // handfuls spread to the sides. Every layer is supported by the one below.
    for(let i=0;i<heights.length;i++) {
      const col=i%6-2.5, row=Math.floor(i/6)-1;
      const x=col*.382+.016*sin(i*8.13), z=row*.405+.032*cos(i*24);
      const size=.363+.012*cos(i*12.7);
      const rank=1.52*abs(col)+1.85*(row+1)+.52*sin(13*i);
      for(let j=0;j<heights[i];j++)slots.push({x,z,size,j,
        order:rank+j*(.73+.16*cos(i*33))+(j>2?1.54:0),top:j===heights[i]-1});
    }
    slots.sort((a,b)=>a.order-b.order);
    const footprints=new T.InstancedMesh(new T.PlaneGeometry(.536,.536),
      new T.MeshBasicMaterial({map:window.GoldArt.glowMap(),color:0x140320,
        transparent:true,depthWrite:false,opacity:.94}),heights.length);
    footprints.boundingSphere=new T.Sphere(new T.Vector3(0,.82,0),1.48);
    obj.boundingSphere=new T.Sphere(new T.Vector3(0,.98,0),1.46);
    let bases=0;
    for(let i=0;i<slots.length;i++){
      const {x,z,size,j,top}=slots[i];
      if(!j){
        dummy.position.set(x,.822,z);
        dummy.rotation.set(-PI/2,0,0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        footprints.setMatrixAt(bases++,dummy.matrix);
      }
      const n=i*15.32, scatter=min(j*.013,.048);
      dummy.position.set(x+scatter*sin(n),.82+(j+.50)*size*.145,
                         z+scatter*cos(7*n));
      dummy.rotation.set(top ? .18+.12*sin(11*n) : .009*j,n,(top ? .15 : .012*j)*cos(n),'ZXY');
      if(top)dummy.position.y+=.018;
      dummy.scale.setScalar(size);
      dummy.updateMatrix();
      obj.setMatrixAt(i,dummy.matrix);
      obj.setColorAt(i,tint.setScalar(min(1,.71+.059*j+.09*cos(5*n))));
      slots[i].bases=bases;
    }
    parent.add(obj,footprints);
    // Show each of the earliest coins one for one. Once the bottom is
    // covered, compress the remainder into the visible top of the hoard.
    const handful=18;
    function occupied(fill,count,total){
      if(total>capacity&&count){
        if(count<=handful)return count;
        return min(capacity,handful+Math.round((count-handful)/(total-handful)*(capacity-handful)));
      }
      return min(capacity,max(count>0||fill>0?1:0,Math.round(fill*capacity)));
    }
    function visibleFill(fill,count,close,bump,total){
      const n=occupied(fill,count,total);
      obj.visible=n>0&&close<.98;
      if(!obj.visible) {footprints.visible=false;return;}
      obj.count=n;
      footprints.count=slots[n-1].bases;
      footprints.visible=close<.55;
      obj.position.y=bump*.055-.37*smooth((close-.26)/.59);
    }
    visibleFill.landing=(count,total)=>{
      const s=slots[Math.max(0,occupied(count/total,count,total)-1)];
      return {x:s.x,y:.82+(s.j+.5)*s.size*.145,z:s.z,size:s.size};
    };
    return visibleFill;
  }

  // The cutout is seen at a shallow angle in first person. A fan of soft
  // shafts starts below the lip so the coins occlude it as the chest fills up.
  function aurora(T,parent) {
    const mat=new T.ShaderMaterial({
      transparent:true,blending:T.AdditiveBlending,depthWrite:false,
      uniforms:{power:{value:0},clock:{value:0}},
      vertexShader:`
        varying vec2 st;
        void main(){
          st=uv;
          vec3 p=position;
          p.x*=.8+.28*uv.y;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        uniform float power,clock;
        varying vec2 st;
        void main(){
          float x=st.x*2.-1.;
          float y=st.y;
          float beam=sin(31.*x+clock)*.5+.5;
          float shaft=sin(17.*x-clock*.7)*.5+.5;
          float curtain=.34+.57*beam*beam+.45*shaft*shaft;
          float fade=(1.-smoothstep(.07,.96,abs(x)))*(1.-smoothstep(.04,1.,y));
          vec3 rgb=mix(vec3(.07,.97,.72),vec3(.86,1.,.66),max(0.,1.-y*4.));
          gl_FragColor=vec4(rgb,fade*power*curtain);
          #include <colorspace_fragment>
        }`
    });
    const flare=new T.Mesh(new T.PlaneGeometry(3,.94),mat);
    flare.position.set(0,1.38,.29);
    parent.add(flare);
    return function(time,power) {
      flare.visible=power>.003;
      mat.uniforms.power.value=power;
      mat.uniforms.clock.value=time*2.7;
    };
  }

  function contactShadow(T,root) {
    const mat=new T.ShaderMaterial({
      transparent:true,depthWrite:false,uniforms:{opacity:{value:1}},
      vertexShader:`
        varying vec2 q;
        void main(){
          q=position.xy;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec2 q;
        uniform float opacity;
        void main(){
          vec2 d=max(abs(q)-vec2(1.09,.49),vec2(0.));
          float r=length(d);
          float a=.42*(1.-smoothstep(.07,.83,r))+.46*(1.-smoothstep(.16,.42,r));
          gl_FragColor=vec4(.048,.014,.078,a*opacity);
        }`
    });
    const mesh=new T.Mesh(new T.PlaneGeometry(4,2.8),mat);
    mesh.rotation.x=-PI/2;
    mesh.position.y=.008;
    root.add(mesh);
    return mat.uniforms.opacity;
  }

  // Local sparkle fan. A single additive draw for the flying glints.
  function glints(T,parent,tint) {
    const geom=new T.BufferGeometry(), verts=new Float32Array(10*9*3), indices=[];
    for(let i=0;i<10;i++) {
      const k=i*9;
      for(let j=0;j<8;j++)indices.push(k+8,k+j,k+(j+1)%8);
    }
    const attr=new T.BufferAttribute(verts,3).setUsage(T.DynamicDrawUsage);
    geom.setAttribute('position',attr);
    geom.setIndex(indices);
    const mat=new T.MeshBasicMaterial({color:tint,side:T.DoubleSide,transparent:true,
      depthWrite:false,blending:T.AdditiveBlending});
    mat.forceSinglePass=true;
    const mesh=new T.Mesh(geom,mat);
    mesh.boundingSphere=new T.Sphere(new T.Vector3(0,1.6,.25),2.4);
    parent.add(mesh);
    return function(age,locked){
      const u=age/.54;
      mesh.visible=u>=0&&u<1;
      if(!mesh.visible)return;
      mat.opacity=1-u*u;
      for(let i=0;i<10;i++) {
        const a=i*2.4,r=(.36+i%3*.24)*(1-(1-u)**3);
        const x=sin(a)*r*(locked?1.94:1.6);
        const y=(locked?1.31:1.015)+(.61+i%4*.174)*sin(u*2.64);
        const z=cos(a)*r*.69+.25;
        const size=(.054+.024*(i%3))*sin(PI*u);
        for(let j=0;j<9;j++) {
          const t=j*PI/4+.63*u;
          const arm=j===8 ? 0 : j%2 ? .24 : 1;
          attr.setXYZ(9*i+j,x+arm*size*cos(t)*.74,y+arm*size*sin(t),z);
        }
      }
      attr.needsUpdate=true;
    };
  }

  window.createCoffer=function createCoffer(T,mint,metal) {
    const root=new T.Group(), body=new T.Group(), lid=new T.Group();
    root.name=['Sun coffer','Moon coffer','Heart coffer'][metal];
    root.add(body);body.add(lid);
    lid.position.set(0,CFG.opening,CFG.hinge);
    const coat=finish(T,metal);
    makeCase(workshop(T,body,coat));
    makeCover(workshop(T,lid,coat));
    const badge=new T.Mesh(mint.geometry,mint.materials[metal]);
    badge.rotation.x=PI/2;
    badge.position.set(0,.825,.19);
    lid.add(badge);
    const crown=badge.clone();
    crown.rotation.x=-PI/2;
    crown.position.set(0,.825,-.512);
    crown.scale.setScalar(.77);
    lid.add(crown);
    const coins=treasure(T,body,mint,metal);
    const tint=CFG.houses[metal][5];
    const sparks=glints(T,body,tint);
    const {halo}=window.GoldArt;
    const shade=contactShadow(T,root);
    const light=aurora(T,body);
    const glow=halo(body,tint,2.4,0,1.04,.22,.21);
    const backlight=halo(lid,0x33ffaf,4.7,0,.81,-.19,.8);
    const gleam=halo(lid,0xfffcf4,.45,0,1.34,.34,1,true);
    const latch=halo(body,tint,.64,0,.59,1.03,.22);
    function update(t,state={}) {
      const {focus=0,near=0,hit=99,wrong=99,fill,count=0,total=0,complete=false,reduced=false}=state;
      const amount=clamp(fill??(total?count/total:0));
      const age=max(0,hit);
      const dt=age-CFG.delay-CFG.swing;
      const close=complete?(reduced?1:smooth((age-CFG.delay)/CFG.swing)):0;
      const seat=complete&&dt>=0&&dt<.34&&!reduced?sin(dt*PI/.17)*Math.exp(-dt*11):0;
      const pulse=age<.52?Math.exp(-age*6)*sin(age*17):0;
      const reject=wrong>=0&&wrong<.42?(1-wrong/.42)**2:0;
      const motion=reduced?0:1;
      const bounce=motion*max(0,pulse);
      const flash=age<.41?(1-age/.41)**2:0;
      const lockFlash=complete&&dt>=0&&dt<.41?(1-dt/.41)**2:0;
      const lit=(complete?0:clamp(focus))*(.85+.15*clamp(near));
      const wave=motion*sin(3.9*t+metal);
      const beam=age<.5 ? age*2 : complete&&dt>=0 ? dt*2 : 2;
      coat.uniforms.response.value.set(lit*(.96+.04*wave),flash+lockFlash,reject,
        motion&&beam<1?-1.98+beam*4.68:5);
      body.position.set(.085*motion*reject*sin(47*wrong),bounce*.094,0);
      body.scale.set(1+.036*seat-.027*bounce,1-.092*seat+.061*bounce,1+.03*seat);
      lid.rotation.x=(-.125-.061*bounce-.025*lit*motion)*(1-close)+PI/2*close-.145*max(0,seat);
      badge.scale.setScalar(CFG.coin*(1+.122*bounce+.034*lit+.011*wave*lit));
      badge.position.z=.19+lit*.031+bounce*.074;
      badge.visible=close<.94;
      coins(amount,count,close,bounce,total);
      const locked=complete&&dt>=0;
      sparks(reduced ? 99 : locked ? dt : age,locked);
      backlight.visible=lit>.012;
      backlight.material.opacity=lit*(.69+.14*wave);
      glow.visible=close<.84&&(lit+flash>.01);
      glow.material.opacity=(lit*(.15+.03*wave)+flash*.44)*(1-close);
      gleam.material.opacity=min(1,flash+lit*max(0,sin(t*2.75))**6);
      gleam.visible=!reduced&&close<.65&&gleam.material.opacity>.006;
      gleam.position.x=-.42+.14*cos(t*2.75);
      latch.visible=lit+lockFlash+reject>.04;
      latch.material.opacity=lit*.14+lockFlash*.84+reject*.64;
      latch.material.color.setHex(reject>.025?0xff3229:tint);
      shade.value=.99-.32*bounce;
      light(t*motion,lit*(.61+.08*wave-.29*clamp(near))*(1-reject));
    }
    update(0);
    function landing(count,total){
      const local=coins.landing(count,total),a=root.rotation.y;
      return {x:root.position.x+cos(a)*local.x+sin(a)*local.z,y:local.y,
        z:root.position.z+cos(a)*local.z-sin(a)*local.x,size:local.size};
    }
    return {root,update,landing};
  };
})();
