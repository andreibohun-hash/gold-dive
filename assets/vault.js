/* Gold Dive — The Sun Treasury. All dimensions in pool world units. */
(function () {
  'use strict';
  const CFG = {
    back: -9, halfWidth: 10, front: 13, floor: -.6, height: 14,
    axle: 4, radius: 4.1
  };
  const PI = Math.PI, TAU = 2 * PI, {sin, cos} = Math;
  // RGB in display space, fourth channel = polish (2 for lit opal).
  const ink = [.025,.087,.16,.07], slate = [.054,.18,.27,.15],
    blue = [.045,.301,.377,.208], teal = [.037,.427,.437,.24],
    enamel = [.1,.59,.65,.31], bronze = [.66,.34,.15,.78],
    gold = [1,.68,.26,.95], pale = [1,.83,.47,1], opal = [1,.76,.22,2], crystal=[.31,.91,1,3];

  // Studio-card reflections travel with the eye. Local light pools and contact
  // shadows are painted in room space, independent of the character's lights.
  function treasuryFinish(T) {
    return new T.ShaderMaterial({
      name:'Treasury lacquer', fog:true,
      uniforms:T.UniformsUtils.clone(T.UniformsLib.fog),
      vertexShader:`
        attribute vec4 finish;
        varying vec4 paint;
        varying vec3 p, n;
        #include <fog_pars_vertex>
        void main(){
          p = (modelMatrix*vec4(position,1.)).xyz;
          n = mat3(modelMatrix)*normal;
          paint = finish;
          paint.a *= 3.;
          vec4 mvPosition = viewMatrix*vec4(p,1.);
          gl_Position = projectionMatrix*mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader:`
        varying vec4 paint;
        varying vec3 p, n;
        #include <fog_pars_fragment>
        float bell(float v){return exp(-v*v);}
        void main(){
          vec3 N=normalize(n), V=normalize(cameraPosition-p);
          if(p.z>-6.7 && p.z< -6.6 && abs(p.y-4.)<1.) N=normalize(N+vec3(p.x,p.y-4.,0.)*.224);
          vec3 R=reflect(-V,N);
          float m=paint.a, brass=smoothstep(.45,.75,m);
          vec2 uv=p.xy-vec2(0.,4.);
          float r=length(uv), z=p.z+9.;
          float ndl=dot(N,vec3(-.48,.76,.44));
          float fill=.69+.39*ndl+.13*max(0.,N.x);
          float ray=R.y-.36*R.x;
          float card=.42*bell((ray-.45)*4.)+.64*bell((ray-.52)*21.)
                    +.39*bell((ray+.34)*10.)+.5*bell((R.x+.65)*9.);
          float glint=pow(max(0.,dot(R,normalize(vec3(-.5,.7,.5)))),22.);
          float ao=1.;
          float ax=abs(p.x);
          float dl=length(vec3(ax-2.15,p.y-8.74,z-1.42));
          float dback=length(vec3(ax-7.33,p.y-5.62,z-1.98));
          float dside=length(vec3(ax-8.02,p.y-5.62,mod(p.z-2.,5.)-2.5));
          float lamp=min(dl,min(dback,dside));
          float reveal=smoothstep(.04,1.21,min(z,10.-ax));
          float wall=1.-smoothstep(3.81,4.33,r);
          if(z<.65) ao*=.32+.68*smoothstep(3.96,4.72,length(uv+vec2(-.12,.19)));
          ao*=.56+.44*max(wall,reveal);
          if(z<1.38 && r<3.82) {
            vec2 q=abs(uv+vec2(-.085,.15));
            float d=length(q);
            float spoke=min(q.x,abs(.5*q.x-.866*q.y));
            ao*=1.-.64*bell(max(0.,d-2.03)*9.)*bell(spoke*4.);
            ao*=.36+.64*smoothstep(.72,1.27,d);
            ao*=1.-.56*bell((d-1.424)*4.3);
            ao*=1.-.46*bell((r-2.93)*5.);
            if(z<1.135) {
              float slot=min(abs(.866*abs(uv.x)-.5*abs(uv.y)),abs(uv.y));
              ao*=.48+.52*smoothstep(.06,.43,slot);
            }
          }
          if(z>1.38 && z<2.) ao*=.42+.58*smoothstep(.63,1.13,r);
          float sky=.15*bell((p.y-6.)*.42);
          float aurora=bell((p.x+p.y*.49-1.24)*.67);
          vec3 c=paint.rgb*(fill+sky+brass*(-.144+.31*R.y+.12*sin(2.4*p.x+1.4*p.y)));
          c+=paint.rgb*vec3(.064,.094,.084)*aurora;
          card*=.73;
          if(z>.9 && r<3.8 && z<2.35) {
            float facet=abs(dot(uv/max(.01,r),vec2(.846,.533)));
            card+=.39*bell((facet-.38)*7.)+.18*bell((facet-.87)*9.);
          }
          c+=m*(card*mix(vec3(.47,.81,1.),vec3(1.,.84,.49),brass)+glint*vec3(1.,.98,.8));
          c+=vec3(.02,.13,.18)*bell((p.y-5.8)*.55)*bell((p.x+1.6)*.52)*(1.-brass);
          c+=vec3(.34,.134,.023)*bell((p.y-.65)*.71);
          c*=mix(vec3(.015,.052,.095),vec3(1.),ao);
          c*=vec3(.89,.93,.97)*(.68+.32*smoothstep(.47,5.68,p.y));
          c+=brass*vec3(.28,.303,.31)*smoothstep(.965,1.64,c.r);
          c+=vec3(.042,.166,.228)*(1.-brass)*bell((p.y-3.26)*.56)*(.28+.72*reveal)*ao;
          c+=vec3(.012,.036,.082)*bell((p.y-4.)*.29);
          c+=vec3(1.,.43,.094)*(.51*bell(lamp*.6)+.19*bell(lamp*.32))*(.46+.71*reveal)*(1.-.74*brass);
          c*=1.-.21*bell((r-2.67)*2.)*(1.-brass);
          c.b*=1.-.042*wall;
          float edge=pow(1.-clamp(dot(N,V),0.,1.),3.);
          c+=vec3(.08,.15,.19)*edge*(.5+.5*brass);
          c*=1.-.195*bell((p.y-6.12)*.54);
          c+=vec3(.009,.021,.036)*bell((p.y-3.05)*.44);
          c+=vec3(.079,.174,.133)*(1.-brass)*bell((p.x+.93)*.73)*bell((p.y-5.67)*1.01)*ao;
          if(z>2.42 && r<.52)c=vec3(.027,.059,.103);
          if(m>1.5) {
            float horizontal=dot(N,V);
            c=paint.rgb+vec3(.19,.222,.54)*smoothstep(.2,1.,horizontal);
            if(m>2.5)c=vec3(.36,.88,1.)+.48*N.y+.2*N.x;
          }
          gl_FragColor=sRGBTransferEOTF(vec4(c,1.));
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`
    });
  }


  // One additive pass for the luminous glass and suspended shafts. The
  // billboards stop at opaque scenery, no extra lights or bloom framebuffer.
  function lanternHaze(T,lamps) {
    const pos=[], params=[], ix=[];
    function patch(center,w,h,kind,strength,lean=0) {
      const first=pos.length/3;
      for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        if(kind<2) pos.push(center.x,center.y,center.z);
        else pos.push(center.x+x*w+y*lean,center.y+y*h,center.z);
        params.push(x,y,kind<2?-w:kind,strength);
      }
      ix.push(first,first+1,first+2,first,first+2,first+3);
    }
    for(const light of lamps){
      const size=light.y>8?1.86:2.61;
      // Plane centred on the lamp, turned to the viewer in the vertex shader.
      patch(light,size,size,0,.59);
    }
    patch(new T.Vector3(0,8.64,-7.46),1.36,1.36,1,.6);
    patch(new T.Vector3(-1.177,6.1,-5.58),1.54,6.04,2,1.103,-3.79);
    patch(new T.Vector3(1.676,6.4,-5.3),1.48,5.6,2,.621,1.74);
    patch(new T.Vector3(-5.475,5.33,-5.55),1.98,5.64,2,.71,-2.36);
    patch(new T.Vector3(6,5.33,-5.55),1.98,5.64,2,.71,2.36);
    const geo=new T.BufferGeometry();
    geo.setIndex(ix);
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('params',new T.Float32BufferAttribute(params,4));
    const mat=new T.ShaderMaterial({
      name:'Sunbeams and amber halos', transparent:true, depthWrite:false,
      blending:T.AdditiveBlending, uniforms:{seconds:{value:0}},
      vertexShader:`
        attribute vec4 params;
        varying vec4 f;
        void main(){
          f=params;
          vec4 mv=modelViewMatrix*vec4(position,1.);
          if(params.z<0.){
            mv.xy-=params.xy*params.z;
            mv.z+=.61;
          }
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:`
        uniform float seconds;
        varying vec4 f;
        float bell(float v){return exp(-v*v);}
        void main(){
          vec3 light;
          if(f.z<1.5){
            float r=length(f.xy*vec2(1.11,.88));
            float energy=.49*bell(r*4.6)+.44*bell(r*2.31);
            light=energy*(f.z< -1.5?vec3(1.,.434,.113):vec3(.23,.82,1.));
          }else{
            float y=.5+.5*f.y;
            float x=f.x+.023*sin(seconds*.68+f.w*12.);
            float width=1.44-y*.73;
            x/=width;
            float rays=.27*bell(x*2.79)+.46*bell((x+.21)*10.68)+.247*bell((x-.133)*19.)+.317*bell((x-.44)*6.);
            light=vec3(1.,.651,.246)*rays*smoothstep(0.,.9,y)*smoothstep(0.,.18,1.-y)*(1.-smoothstep(.7,1.,abs(f.x)));
          }
          gl_FragColor=vec4(light*f.w,1.);
        }`
    });
    return new T.Mesh(geo,mat);
  }

  window.createVault = function createVault(T) {
    const root = new T.Group();
    root.name = 'Sun Treasury';
    const lamps=[];
    const positions=[], normals=[], finishes=[], indices=[];
    const finish=treasuryFinish(T);
    // Keep culled galleries out of the portrait submission. Separate batches
    // also keep indices at 16 bits. Pack paint and normals into byte attributes.
    function flush(name) {
      const geo=new T.BufferGeometry();
      geo.setIndex(indices);
      geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      geo.setAttribute('normal',new T.Int8BufferAttribute(normals,3,true));
      geo.setAttribute('finish',new T.Uint8BufferAttribute(finishes,4,true));
      geo.computeBoundingSphere();
      const mesh=new T.Mesh(geo,finish);
      mesh.name=name;
      root.add(mesh);
      positions.length=normals.length=finishes.length=indices.length=0;
    }
    let frame = new T.Matrix4().makeTranslation(0,0,CFG.back);
    const v = new T.Vector3(), normal = new T.Vector3();
    function local(x,y,z,rz,build,ry=0) {
      const parent=frame;
      frame=parent.clone().multiply(new T.Matrix4().makeTranslation(x,y,z))
        .multiply(new T.Matrix4().makeRotationY(ry)).multiply(new T.Matrix4().makeRotationZ(rz));
      build();
      frame=parent;
    }
    function vertex(x,y,z,nx,ny,nz,mat) {
      v.set(x,y,z).applyMatrix4(frame);
      normal.set(nx,ny,nz).transformDirection(frame);
      positions.push(v.x,v.y,v.z);
      normals.push(Math.round(127*normal.x),Math.round(127*normal.y),Math.round(127*normal.z));
      finishes.push(Math.round(255*mat[0]),Math.round(255*mat[1]),Math.round(255*mat[2]),Math.round(85*mat[3]));
    }
    function stamp(g,mat,x=0,y=0,z=0) {
      const {position:p,normal:n}=g.attributes, base=positions.length/3;
      for(let i=0;i<p.count;i++) {
        vertex(p.getX(i)+x,p.getY(i)+y,p.getZ(i)+z,n.getX(i),n.getY(i),n.getZ(i),mat);
      }
      if(g.index) for(const i of g.index.array) indices.push(base+i);
      else for(let i=0;i<p.count;i++) indices.push(base+i);
    }
    function box(mat,x,y,z,w,h,d) {
      stamp(new T.BoxGeometry(w,h,d),mat,x,y,z);
    }
    // Turn a list of [radius,depth] pairs around the door spindle.
    function turned(mat,profile,steps=112,start=0,arc=TAU) {
      for(let j=2;j<profile.length;j+=2){
        const [a,b,c,d]=profile.slice(j-2,j+2), base=positions.length/3;
        for(let i=0;i<=steps;i++){
          const t=start+arc*i/steps, u=cos(t), w=sin(t), k=base+2*i;
          vertex(a*u,a*w,b,(b-d)*u,(b-d)*w,c-a,mat);
          vertex(c*u,c*w,d,(b-d)*u,(b-d)*w,c-a,mat);
          if(i<steps) {
            if(c>0) indices.push(k,k+1,k+3);
            if(a>0) indices.push(k,k+3,k+2);
          }
        }
      }
    }
    function ring(mat,ri,ro,z,depth,bevel,steps) {
      turned(mat,[ri,z-depth,ri,z-bevel,ri+bevel,z,ro-bevel,z,ro,z-bevel,ro,z-depth],steps);
    }
    function radial(count,radius,phase,build) {
      for(let i=0;i<count;i++){
        const a=i*TAU/count+phase;
        local(-sin(a)*radius,cos(a)*radius,0,a,()=>build(i));
      }
    }

    // Axial spindle, profile listed bottom to top, along local Y.
    function spindle(mat,x,y,z,profile,steps=16) {
      const curve=[];
      for(let j=profile.length-2;j>=0;j-=2)curve.push(profile[j+1],profile[j]);
      local(x,y,z,0,()=>{
        frame.multiply(new T.Matrix4().makeRotationX(-PI/2));
        turned(mat,curve,steps);
      });
    }
    function cushionStar(mat,r,z,round,bevel,depth) {
      const shape = new T.Shape(), pts=[];
      for(let i=0;i<10;i++) {
        const d=i%2?r*.57:r;
        pts.push(new T.Vector2(-sin(i*PI/5)*d,cos(i*PI/5)*d));
      }
      for(let i=0;i<10;i++) {
        const p=pts[i], a=p.clone().lerp(pts[(i+9)%10],round), b=p.clone().lerp(pts[(i+1)%10],round);
        shape[i?'lineTo':'moveTo'](a.x,a.y);
        shape.quadraticCurveTo(p.x,p.y,b.x,b.y);
      }
      shape.closePath();
      stamp(new T.ExtrudeGeometry(shape,{curveSegments:4,depth,bevelSize:bevel,bevelThickness:bevel,
        bevelSegments:4}),mat,0,0,z);
    }
    function keyhole() {
      const hole=new T.Shape();
      hole.absarc(0,.085,.168,-PI/3,4*PI/3);
      hole.lineTo(-.145,-.264);
      hole.lineTo(.145,-.264);
      hole.closePath();
      stamp(new T.ExtrudeGeometry(hole,{depth:.02,bevelSize:.034,bevelThickness:.02,
        bevelSegments:2,curveSegments:12}),bronze,0,0,2.38);
      stamp(new T.ShapeGeometry(hole,16),ink,0,0,2.424);
    }
    function starWheel() {
      turned(ink,[0,1.44,.74,1.44,.93,1.26,.93,1.01],72);
      ring(bronze,.81,.94,1.37,.19,.04,72);
      local(0,0,0,0,()=>{
        frame.scale(new T.Vector3(1.072,1.072,1));
        radial(6,0,0,()=>{
          spindle(gold,0,0,1.71,[.62,.145,1.46,.145]);
          spindle(bronze,0,0,1.71,[1.197,.135,1.235,.185,1.25,.193,1.465,.193,1.507,.14]);
          spindle(slate,0,0,1.71,[1.45,.14,1.64,.137,1.93,.185,2,.15,2,0]);
          spindle(pale,0,0,1.71,[1.47,.15,1.52,.19,1.58,.19,1.6,.135]);
          spindle(gold,0,0,1.71,[1.9,.18,1.93,.207,2,.207,2.044,.17,2.053,0]);
        });
        // Convex rolled grip.
        turned(gold,[1.22,1.58,1.188,1.67,1.21,1.79,1.26,1.855,1.33,1.88,
          1.405,1.856,1.46,1.79,1.478,1.71,1.452,1.6,1.38,1.55,1.22,1.58]);
      });
      turned(slate,[0,1.95,.76,1.95,.85,1.89,.85,1.45,.76,1.35],72);
      ring(gold,.69,.83,2,.16,.042,72);
      cushionStar(bronze,.957,2.024,.15,.077,.08);
      cushionStar(pale,.904,2.175,.15,.065,.044);
      cushionStar(gold,.815,2.292,.13,.055,.034);
      keyhole();
    }
    function lockingBolt() {
      spindle(ink,0,0,.91,[.65,.235,2.94,.235]);
      spindle(gold,0,0,1.079,[1.15,.168,3.06,.168]);
      spindle(blue,0,0,1.02,[2.3,.19,2.35,.287,2.61,.287,2.71,.19]);
      spindle(pale,0,0,1.02,[2.34,.283,2.36,.3,2.42,.3,2.44,.284]);
    }
    function hinge() {
      panel(ink,0,0,.9,1.21,1.05,.82,.22,.076);
      panel(blue,0,0,1.128,1.19,.836,.48,.201,.105);
      panel(gold,0,0,1.161,1.1,.12,.17,.052,.025);
      spindle(slate,0,0,1.175,[-.726,0,-.726,.186,-.663,.289,.663,.289,.726,.186,.726,0],24);
      for(const sign of [-1,1]){
        spindle(gold,0,sign*.514,1.175,[-.119,.286,-.079,.324,.078,.324,.119,.286],24);
        spindle(bronze,0,sign*.151,1.175,[-.029,.286,-.021,.296,.021,.296,.029,.286],24);
      }
    }
    function greatDoor() {
      starWheel();
      for(const s of [-1,1]){
        local(-3.85,s*1.336,0,0,hinge);
      }
      turned(ink,[2.89,.64,4,.64,CFG.radius,.47,CFG.radius,-.17]);
      ring(gold,3.8,4.03,.86,.37,.075);
      ring(blue,3.22,3.81,.92,.34,.084);
      ring(pale,3.68,3.71,.94,.06,.01);
      ring(bronze,3.03,3.25,.84,.29,.052);
      turned(slate,[.66,1,2.77,1,2.91,.92,3,.75,3,.57]);
      ring(gold,2.75,2.88,1.055,.23,.043);
      radial(24,3.48,0,()=>{
        turned(ink,[0,.943,.175,.943,.19,.913],20);
        turned(gold,[0,1.064,.09,1.064,.136,1.026,.136,.915],16);
      });
      radial(6,0,PI/6,()=>{
        turned(teal,[.82,1.015,.98,1.12,2.53,1.12,2.68,1.064,2.68,1],22,PI/2+.088,PI/3-.176);
        turned(pale,[2.51,1.119,2.55,1.122],22,PI/2+.102,PI/3-.204);
        lockingBolt();
        // Inlaid stepped rays along the outer edges of the six enamel leaves.
        local(0,0,0,PI/6,()=>{
          for(const s of [-1,1]){
            local(0,0,0,s*.235,()=>{
              panel(blue,0,2.053,1.144,.294,.824,.042,.127,.021);
              panel(teal,0,2.053,1.162,.227,.75,.034,.105,.021);
              diamond(gold,0,2.287,1.17,.064,.126,.037);
            });
          }
        });
      });
    }

    // Stepped chamfers on long wall mouldings. Front plane faces +Z.
    function panel(mat,x,y,z,w,h,d,cut=.06,lip=.04) {
      const base=positions.length/3, a=w/2, b=h/2;
      function path(inset) {
        const u=a-inset,v=b-inset,c=Math.max(.001,cut-inset*.55);
        return [[u-c,v],[-u+c,v],[-u,v-c],[-u,-v+c],[-u+c,-v],[u-c,-v],[u,-v+c],[u,v-c]];
      }
      const outer=path(0), inner=path(lip);
      for(const [u,v] of inner) vertex(x+u,y+v,z,0,0,1,mat);
      for(let i=1;i<=6;i++)indices.push(base,base+i,base+i+1);
      for(let i=0;i<8;i++){
        const j=(i+1)%8, [u,v]=outer[i], [U,V]=outer[j], len=Math.hypot(u-U,v-V),
          nx=(V-v)/len, ny=(u-U)/len, k=positions.length/3;
        for(const pt of [i,j]){
          const [sx,sy]=outer[pt], [tx,ty]=inner[pt];
          vertex(x+sx,y+sy,z-d,nx,ny,0,mat);
          vertex(x+sx,y+sy,z-lip,nx,ny,0,mat);
          vertex(x+sx,y+sy,z-lip,nx,ny,.7,mat);
          vertex(x+tx,y+ty,z,nx,ny,1.6,mat);
        }
        for(const m of [k,k+2])indices.push(m,m+4,m+5,m,m+5,m+1);
      }
    }
    function diamond(mat,x,y,z,w,h,d) {
      for(let i=0;i<4;i++){
        const k=positions.length/3, a=i*PI/2,b=a+PI/2;
        const nx=(cos(a)+cos(b))*d/w,ny=(sin(a)+sin(b))*d/h;
        vertex(x+w*cos(a),y+h*sin(a),z,nx,ny,1,mat);
        vertex(x+w*cos(b),y+h*sin(b),z,nx,ny,1,mat);
        vertex(x,y,z+d,nx,ny,1,mat);
        indices.push(k,k+1,k+2);
      }
    }
    // A fluted opaline torch with a gilt basket, stepped mount and finial.
    function torch(x,y,z,scale) {
      local(x,y,z,0,()=>{
        frame.scale(new T.Vector3(scale,scale,scale));
        lamps.push(new T.Vector3(0,.15,.47).applyMatrix4(frame));
        box(bronze,0,-.38,.21,.232,.235,.45);
        panel(ink,0,-.1,.09,.83,2.1,.24,.31,.06);
        panel(gold,0,-.1,.14,.72,1.94,.11,.29,.035);
        panel(blue,0,-.1,.18,.61,1.8,.15,.27,.03);
        spindle(bronze,0,0,.4,[-1.42,.022,-1.23,.12,-.94,.1,-.82,.21,-.74,.22,-.62,.35,-.53,.39],12);
        spindle(pale,0,0,.4,[-.65,.346,-.58,.413,-.49,.413,-.47,.365],16);
        spindle(opal,0,0,.4,[-.52,.341,.61,.475,.73,.45,.82,.39,.87,.28,.9,0],16);
        spindle(gold,0,0,.4,[.58,.474,.61,.501,.69,.501,.72,.454],16);
        for(let i=0;i<8;i++){
          local(0,0,.4,0,()=>{
            local(.413,.04,0,-.115,()=>box(bronze,0,0,0,.054,1.16,.054));
          },i*PI/4);
        }
        spindle(pale,0,0,.4,[-1.31,.1,-1.26,.143,-1.18,.143,-1.15,.095],12);
        diamond(gold,0,-.58,.82,.128,.26,.074);
        diamond(opal,0,-.58,.9,.062,.141,.04);
      });
    }
    function pillar() {
      panel(ink,0,6.6,.35,1.68,15,.53,.2,.11);
      panel(blue,0,6.6,.84,1.39,14.4,.62,.18,.14);
      panel(teal,0,6.6,1.02,1.05,10.8,.38,.28,.095);
      for(let i=-1;i<=1;i++) {
        const h=7.65-1.09*Math.abs(i);
        panel(slate,i*.268,6.13,1.04,.18,h,.09,.086,.029);
        panel(i===0?gold:enamel,i*.268,6.13,1.076,.082,h-.27,.06,.04,.019);
      }
      for(const s of [-1,1]) {
        box(gold,s*.635,6,.756,.072,12,.092);
        box(bronze,s*.795,6,.392,.052,12,.1);
      }
      for(const s of [-1,1]){
        local(0,6.12+s*4.86,0,s===1?0:PI,()=>{
          panel(slate,0,.41,1.069,1.46,1.21,.84,.15,.103);
          panel(gold,0,-.1,1.13,1.51,.21,1,.05,.046);
          panel(gold,0,.39,1.18,1.64,.15,1.08,.056,.043);
          diamond(bronze,0,-.04,1.17,.392,.69,.13);
          diamond(pale,0,-.04,1.3,.27,.52,.094);
        });
      }
    }
    // Vertical inset bays repeat down both galleries.
    function galleryBay(w) {
      panel(ink,0,6,.13,w-.59,11.38,.29,.54,.08);
      panel(bronze,0,6,.194,w-.96,10.63,.118,.41,.039);
      panel(blue,0,6,.246,w-1.12,10.46,.13,.44,.066);
      panel(slate,0,6,.31,w-1.52,10.04,.11,.52,.056);
      for(let i=-2;i<=2;i++){
        const h=8.98-Math.abs(i)*.85, x=i*.401;
        panel(i%2?blue:teal,x,6.19,.401,.38,h,.14,.14,.058);
        panel(i===0?gold:enamel,x,6.19,.432,.06,h-.43,.069,.025,.013);
      }
      for(const s of [-1,1]){
        box(gold,s*1.163,6,.469,.056,7.46,.127);
        for(const edge of [1,-1]){
          local(s*.94,6+edge*3.94,.469,s*edge*PI/4,()=>{
            box(gold,0,0,0,.056,.66,.127);
          });
        }
      }
      diamond(ink,0,5.17,.45,1.072,2.63,.26);
      diamond(gold,0,5.17,.73,.965,2.39,.14);
      diamond(blue,0,5.17,.88,.86,2.16,.13);
      torch(0,5.49,1.03,1.31);
    }
    function crown() {
      // The vault's aureole continues behind the frame.
      local(0,4,0,0,()=>{
        turned(blue,[3.98,.25,4.35,.25,4.5,.1,4.5,0],96);
        ring(bronze,4.33,4.43,.31,.18,.034,96);
      });
      for(let i=-5;i<=5;i++){
        const h=4.96-Math.abs(i)*.48;
        local(0,4,.015,-.143*i,()=>{
          panel(i%2?blue:teal,0,3.98+h/2,.27,.72,h,.3,.28,.103);
          panel(i%2?bronze:gold,0,3.88+h/2,.32,.139,h-.082,.112,.067,.028);
        });
      }
      for(const s of [-1,1]){
        panel(slate,s*2.15,9.45,.52,1.08,4.29,.29,.32,.087);
        panel(teal,s*2.15,9.46,.598,.81,4.05,.16,.28,.042);
        torch(s*2.15,8.645,.64,.884);
      }
      diamond(ink,0,8.64,.526,.96,1.66,.214);
      diamond(gold,0,8.64,.74,.836,1.5,.21);
      diamond(blue,0,8.64,.95,.69,1.286,.19);
      diamond(pale,0,8.64,1.14,.402,.814,.11);
      diamond(crystal,0,8.64,1.26,.296,.678,.169);
    }
    function cornice(width) {
      for(const [y,h,d,mat] of [[11.7,.32,.84,slate],[11.94,.193,1.05,gold],[12.35,.67,1.16,blue],
          [12.73,.11,1.214,pale],[13.31,1.08,1.42,slate],[.75,.28,.71,bronze],[.11,1.08,.85,blue]]) {
        if(y<1&&width===20) {
          for(const s of [-1,1])box(mat,s*6.37,y,d/2,7.26,h,d);
        } else box(mat,0,y,d/2,width,h,d);
      }
    }
    function architecture() {
      const depth=CFG.front-CFG.back, w=CFG.halfWidth*2;
      cornice(w);
      crown();
      for(const sign of [-1,1]){
        local(sign*4.99,0,0,0,pillar);
        local(sign*7.33,0,0,0,()=>galleryBay(4.81));
        local(sign*9.374,0,.55,0,pillar,-sign*PI/4);
      }
      box(slate,0,6.7,-.25,w,14.6,.5);
      flush("Crown and back wall");
      for(const sign of [-1,1]){
        local(sign*CFG.halfWidth,0,depth/2,0,()=>{
          cornice(depth);
          for(let i=0;i<4;i++) local((i-1.5)*5,0,0,0,()=>galleryBay(5));
          for(let i=-1;i<=2;i++)local(i*5,0,0,0,pillar);
          box(slate,0,6.7,-.2,depth,14.6,.4);
        },-sign*PI/2);
        flush(sign<0?"West gallery":"East gallery");
      }
      box(ink,0,CFG.floor-.1,depth/2,w,.2,depth);
      box(ink,0,CFG.height+.1,depth/2,w,.2,depth);
      box(slate,0,6.7,depth+.2,w,14.6,.4);
      flush("Room shell");
    }
    local(0,CFG.axle,0,0,greatDoor);
    flush("Escutcheon and star wheel");
    architecture();
    const haze=lanternHaze(T,lamps);
    haze.name="Light through clerestory";
    root.add(haze);
    return {root,update(t){ haze.material.uniforms.seconds.value=t; }};

  };
})();
