/* Gold Dive • The Baron's observatory. Room coordinates match createVault. */
(function(){
'use strict';
const CFG={
  sill: .89,             // bottom of the glass
  spring: 4.65,          // height where the arched ribs start
  radius: 5.12,          // opening half-width
  zGlass: 12.89,         // just inside the original shell
  seed: 23041926         // fixed pattern and skyline edition
};
const {cos,sin,PI}=Math, TAU=2*PI;
function mulberry32(a){
  return ()=>{
    a|=0; a=a+0x6D2B79F5|0;
    let t=Math.imul(a^a>>>15,1|a);
    t=t+Math.imul(t^t>>>7,61|t)^t;
    return ((t^t>>>14)>>>0)/4294967296;
  };
}
function paintedMap(T,w,h,paint,repeat=false){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  paint(c.getContext('2d'),w,h);
  const texture=new T.CanvasTexture(c);
  if(repeat)texture.wrapS=texture.wrapT=T.RepeatWrapping;
  // Shader palette and hand-painted maps are both display RGB.
  return texture;
}
function gradient(c,y,y2,...colors){
  const g=c.createLinearGradient(0,y,0,y2);
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
  return g;
}
function oval(c,x,y,w,h,fill){
  c.fillStyle=fill;c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fill();
}
function polygon(c,fill,...coords){
  c.fillStyle=fill;c.beginPath();
  for(let i=0;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1]);
  c.closePath();c.fill();
}
// Screenprinted fan repeat. Thin veins, alternating thread, single brass flecks.
function jacquard(c,w,h){
  const rand=mulberry32(CFG.seed);
  c.fillStyle='#09404c';c.fillRect(0,0,w,h);
  for(let row=-1;row<=5;row++){
    for(let i=-1;i<=2;i++){
      const x=256*i+(row%2)*128,y=128*row;
      c.save();c.translate(x,y);
      c.fillStyle=gradient(c,-145,0,'#136171','#09404d','#0d515e');
      c.beginPath();c.arc(0,0,145,-PI,0);c.fill();
      for(const r of [132,141]){
        c.lineWidth=r===141?4:2;
        c.strokeStyle=r===141?'#073845':'#297280';
        c.beginPath();c.arc(0,0,r,-PI,0);c.stroke();
      }
      for(let j=-4;j<=4;j++){
        c.save();c.rotate(j*.295);
        polygon(c,'#135564',-3,-122,0,-45,3,-122,0,-129);
        c.restore();
      }
      polygon(c,'#347985',-5,-101,0,-119,5,-101,0,-84);
      c.restore();
    }
  }
  for(let y=0;y<h;y+=2){
    c.fillStyle='rgba(0,20,36,.12)';c.fillRect(0,y,w,1);
  }
  for(let i=0;i<19500;i++){
    c.fillStyle=i<125?'rgba(246,192,103,.42)':i%2?'rgba(91,210,215,.15)':'rgba(0,27,45,.28)';
    c.fillRect(rand()*w,rand()*h,rand()*2.2+.65,i<125?2:1.55);
  }
}
// Panorama seen beyond the mullions. Depth comes from the eye-dependent
// projection of this strip, the independent airship layer and the actual frame.
function metropolis(c,w,h){
  const rand=mulberry32(CFG.seed+1);
  c.fillStyle=gradient(c,0,h,'#419cd1','#82dfea','#ffe5ab','#ffa66d','#b27598');
  c.fillRect(0,0,w,h);
  for(let i=0;i<26;i++){
    const x=rand()*w,y=35+rand()*248,span=40+rand()*125;
    const g=gradient(c,y-41,y+8,'#fffada','#fff3d4','#ffcbac');
    c.globalAlpha=.55+rand()*.39;
    // A single silhouette keeps the overlapping cloud scallops opaque.
    c.fillStyle=g;c.beginPath();
    for(let j=0;j<7;j++){
      const u=x+(j-3)*span*.218,r=span*(j===3?.255:.183);
      c.moveTo(u-r,y);
      c.ellipse(u,y,r,(5+rand()*39)*(1-Math.abs(j-3)/4),0,PI,TAU);
    }
    c.moveTo(x+span,y);c.ellipse(x,y,span,5,0,0,TAU);
    c.fill();
    oval(c,x+span*.43,y+8,span*.59,1.18,'#ffecbc');
  }
  c.globalAlpha=1;
  const sun=c.createRadialGradient(984,242,30,984,242,218);
  sun.addColorStop(0,'#fffde6');sun.addColorStop(.38,'#ffec9db7');sun.addColorStop(1,'#ffb25f00');
  c.fillStyle=sun;c.fillRect(750,0,500,485);
  oval(c,984,242,39,39,'#ffffe9');
  for(let layer=0;layer<3;layer++){
    const [main,shade,trim]=[
      ['#cc94a1','#b789a6','#f6b49b'],['#836e98','#686793','#ffb47c'],['#385779','#234466','#eba66d']
    ][layer];
    let x=-42;
    while(x<w){
      const size=12+rand()*(26+layer*16);
      const y=332+layer*55-rand()*(92+layer*32)+Math.max(0,66-Math.abs(x-984)*.6);
      c.fillStyle=main;c.fillRect(x,y,size,h-y);
      c.fillStyle=shade;c.fillRect(x,y,size*.24,h-y);
      c.fillStyle=trim;c.fillRect(x+size-2,y,2,h-y);
      if(rand()<.68){
        c.fillStyle=main;c.fillRect(x+size*.14,y-11,size*.72,12);
        c.fillStyle=shade;c.fillRect(x+size*.24,y-17,size*.52,9);
        if(rand()<.65){
          polygon(c,main,x+size*.27,y-16,x+size*.5,y-37,x+size*.73,y-16);
          c.fillStyle=trim;c.fillRect(x+size*.5,y-51,1.5,36);
        }
      }
      for(let u=x+size*.29;u<x+size-4;u+=6) {
        c.fillStyle=shade;c.fillRect(u,y+5,3,h-y);
        for(let v=y+6;v<h;v+=11) if(rand()<.47){
          c.fillStyle=rand()<.4?'#ffe9a7':'#ffb866';c.fillRect(u,v,2.4,6);
        }
      }
      x+=size+rand()*4-2;
    }
    c.fillStyle=gradient(c,305,h,'#ffd3a600',layer<2?'#ffbf95bd':'#226188a1');
    c.fillRect(0,305,w,h-305);
  }
}
// A tiny red-cravatted otter flagship with a suspended observation saloon.
function flagship(c){
  const brass=gradient(c,40,179,'#fff9ab','#f4ac3e','#9c4725','#ffbd4f');
  polygon(c,'#884842',86,106,32,28,95,37,173,88,103,166,45,177);
  polygon(c,'#e53f41',94,99,51,43,87,51,142,100,99,150,62,165);
  for(const x of [183,288]){
    c.fillStyle='#684141';c.fillRect(x,169,6,43);
  }
  polygon(c,'#163960',144,196,347,196,319,226,194,226);
  c.fillStyle='#ffae3c';c.fillRect(144,194,205,6);
  for(let i=0;i<7;i++)oval(c,191+i*20,211,6,7,'#fff7b2');
  oval(c,263,105,193,85,brass);
  oval(c,263,105,181,79,gradient(c,25,180,'#c7ffff','#2abfbb','#056083','#163359'));
  c.lineWidth=7;c.strokeStyle=brass;
  for(const [x,r] of [[169,43],[352,46]]){
    c.beginPath();c.ellipse(x,105,r,75,0,0,TAU);c.stroke();
  }
  c.fillStyle=brass;c.fillRect(66,98,395,10);
  oval(c,264,103,81,80,brass);oval(c,264,103,73,71,'#063b5d');
  for(const x of [215,313]){
    oval(c,x,79,19,21,'#e78a46');oval(c,x,79,11,12,'#703332');
  }
  oval(c,264,110,59,54,gradient(c,60,158,'#f9a345','#b14b20'));
  for(const s of [-1,1]){
    oval(c,264+s*27,101,7,10,'#391529');
    oval(c,262+s*27,97,2.9,3.8,'#fff');
    oval(c,264+s*15,125,23,17,'#ffe3ae');
    polygon(c,'#ed293f',264,160,264+s*30,145,264+s*30,176);
  }
  oval(c,264,114,14,9,'#351426');oval(c,264,160,10,10,'#f54143');
}
const vertexShader=`
  varying vec3 p;
  #include <fog_pars_vertex>
  void main(){
    p=(modelMatrix*vec4(position,1.)).xyz;
    vec4 mvPosition=viewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
  }`;
const output=`
    gl_FragColor=sRGBTransferEOTF(vec4(max(rgb,vec3(0.)),1.));
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;
const common=`
  varying vec3 p;
  #include <fog_pars_fragment>
  float bell(float v){return exp(-v*v);}
  float line(float d,float w){
    float aa=max(.0001,fwidth(d)*.62);
    return 1.-smoothstep(w-aa,w+aa,abs(d));
  }`;
function surface(T,uniforms,fragmentShader){
  return new T.ShaderMaterial({fog:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),...uniforms},
    vertexShader,fragmentShader:common+fragmentShader+output});
}
function enamelFloor(T,root){
  const cloth=paintedMap(T,512,512,jacquard,true);
  cloth.anisotropy=4;
  const mat=surface(T,{cloth:{value:cloth}},`
    uniform sampler2D cloth;
    void main(){
      vec2 q=p.xz-vec2(0.,3.4), d=abs(q);
      vec3 V=normalize(cameraPosition-p);
      vec3 tile=texture2D(cloth,q*.41667).rgb;
      float edge=min(7.86-d.x,7.56-d.y);
      float r=length(q);
      // Fold eight octants to form an inlaid compass rose.
      float petalWidth=min(min(d.x,d.y),abs(d.x-d.y)*.707107);
      float petal=petalWidth*3.27+r;
      float star=line(petal-2.42,.03)+line(petal-2.23,.019);
      float diamond=line(abs(r-2.828)+petalWidth*.35,.055);
      float crest=line(r-2.95,.027)+line(r-3.08,.012)+line(r-2.71,.016)
                 +star*smoothstep(.43,.64,r)+diamond+line(r-.573,.035)+line(r-.415,.015);
      float border=line(edge,.04)+line(edge-.125,.016)+line(edge+.12,.012);
      float studs=abs(fract((d.x+d.y+edge)*1.25)-.5);
      border+=line(studs*.8+abs(edge-.27),.049);
      float metal=min(1.,border+crest*.432);
      vec3 rgb=mix(vec3(.022,.14,.196),tile,smoothstep(-.4,.15,edge)*.87);
      float shimmer=.58+.22*sin(1.7*p.x+.51*p.z)+.2*V.y;
      rgb=mix(rgb,vec3(.886,.587,.25)*shimmer,metal);
      // Soft backlight through the arcade and its brushed reflection.
      float window=bell((q.x-1.76)*.175)*smoothstep(-6.,11.,p.z);
      float stripe=bell((q.x-.43*q.y-1.22)*.39)+.63*bell((q.x-.43*q.y+2.65)*.54);
      rgb*=.86+.25*stripe+.12*window;
      rgb+=vec3(.114,.112,.063)*stripe*window;
      float reflection=bell((p.x-3.*V.x)*.24)*max(0.,-V.z)*smoothstep(-4.,10.,p.z);
      rgb+=vec3(.32,.33,.23)*reflection*(.42+.55*tile.g);
      float side=8.24-abs(p.x), end=11.4-p.z;
      float lamp=bell((mod(p.z+.5,5.)-2.5)*.84)*bell((side-.69)*.71);
      rgb+=vec3(.32,.166,.045)*lamp;
      rgb*=.26+.74*smoothstep(-.27,.85,min(min(side,end),p.z+7.82));
      // A faint wavy grain continues into the clear strip at the chests.
      rgb+=vec3(.008,.015,.021)*(tile.r+tile.g)*smoothstep(0.,.6,-edge);
      // Cabinet contact shadows, confined to the three plinth footprints.
      vec2 foot=abs(vec2(mod(p.x+2.425,4.85)-2.425,p.z+5.85))-vec2(1.28,.72);
      float shadow=length(max(foot,vec2(0.)));
      rgb*=1.-.77*bell(shadow*3.1)*(1.-smoothstep(6.6,7.1,abs(p.x)));
  `);
  const plane=new T.PlaneGeometry(20,22).rotateX(-PI/2);
  for(let i=0;i<4;i++)plane.attributes.position.setY(i,0);
  const mesh=new T.Mesh(plane,mat);
  mesh.name='Silk and brass marquetry';mesh.position.z=2;root.add(mesh);
}
function glass(T,root,time,edition){
  const sky=paintedMap(T,2304,576,(c)=>{c.scale(1.125,1.125);metropolis(c,2048,512);}),ship=paintedMap(T,512,256,flagship);
  const mat=surface(T,{sky:{value:sky},ship:{value:ship},time,edition},`
    uniform sampler2D sky, ship;
    uniform float time,edition;
    void main(){
      vec3 eye=p-cameraPosition;
      vec2 ray=eye.xy/max(.25,eye.z);
      vec2 coord=vec2(-p.x,p.y)+vec2(-ray.x,ray.y)*3.7;
      // Ease into the panorama ends at grazing angles, avoiding a wrap seam.
      float excess=max(0.,abs(coord.x)-11.);
      coord.x=sign(coord.x)*(min(11.,abs(coord.x))+excess/(1.+excess/7.));
      vec2 uv=coord/vec2(37.,9.25)+vec2(.5,.189);
      vec3 rgb=texture2D(sky,uv).rgb;
      rgb=mix(rgb,vec3(.116,.38,.694),smoothstep(.88,1.8,uv.y));
      vec2 pos=vec2(-p.x,p.y)+vec2(-ray.x,ray.y)*2.1;
      pos-=vec2(1.15*sin(.114*time+edition*.54),3.12+.128*sin(.55*time));
      vec4 dirigible=texture2D(ship,pos/vec2(2.94,1.47)+.5);
      rgb=mix(rgb,dirigible.rgb,dirigible.a*.96);
      float edge=min(5.12-length(vec2(p.x,max(p.y-4.65,0.))),p.y-.89);
      // Individually tinted crown panes.
      vec2 crown=vec2(abs(p.x),max(0.,p.y-4.65));
      float radius=length(crown);
      float angle=atan(crown.y,crown.x+.001);
      float facet=cos(angle*12.);
      vec3 tint=mix(vec3(.095,.655,.785),vec3(.427,.851,.914),.5+.5*facet);
      tint=mix(tint,vec3(1.,.772,.36),step(4.84,radius));
      rgb=mix(rgb,tint,.41*smoothstep(3.59,3.72,radius));
      float streak=p.x+.47*p.y;
      rgb+=vec3(.103,.133,.16)*(.81*bell((streak-1.41)*2.)+.5*bell((streak+2.41)*4.));
      rgb=mix(vec3(.073,.33,.46),rgb,.78+.22*smoothstep(.03,.46,edge));
  `);
  const outline=new T.Shape();
  outline.moveTo(-CFG.radius,CFG.sill);
  outline.lineTo(CFG.radius,CFG.sill);
  outline.absarc(0,CFG.spring,CFG.radius,0,PI);
  outline.closePath();
  const pane=new T.Mesh(new T.ShapeGeometry(outline,36).rotateY(PI),mat);
  pane.position.set(0,0,CFG.zGlass);pane.name='Aerie above the capital';root.add(pane);
}
// Display RGB, luster. Values >1 denote internally lit glass.
const deep=[.024,.105,.17,.075], ink=[.032,.176,.242,.158],blue=[.034,.31,.414,.207],
  teal=[.036,.49,.543,.238], bronze=[.678,.337,.098,.81], gold=[1,.66,.197,.96],
  edge=[1,.837,.41,.98], honey=[1,.757,.203,2], aqua=[.15,.88,1,3];
function castMetal(T){
  const mat=surface(T,{},`
    varying vec3 n;
    varying vec4 pigment;
    void main(){
      vec3 N=normalize(n),V=normalize(cameraPosition-p);
      vec3 R=reflect(-V,N);
      float m=min(1.,pigment.a),gilt=smoothstep(.42,.7,m);
      float ax=abs(p.x);
      float periodic=mod(p.z+.5,5.)-2.5;
      float lamp=min(length(vec3(ax-8.51,p.y-1.42,periodic)),
                     length(vec3(ax-5.67,p.y-2.21,p.z-11.54)));
      float under=smoothstep(0.,.75,p.y);
      float bright=.78+.33*N.y+.104*N.x-.076*N.z;
      float stripe=R.y+.28*R.x;
      float ref=.55*bell((stripe-.59)*6.)+.51*bell((stripe-.45)*22.)
               +.37*bell((stripe+.38)*8.)+.411*bell((R.x+.65)*8.);
      float light=.18*bell((ax-5.18)*.584)*smoothstep(8.,12.,p.z);
      float variation=.096*cos(2.1*p.z+1.6*p.x+3.46*p.y);
      vec3 rgb=pigment.rgb*(bright+light+variation+gilt*(.26*R.y-.06));
      rgb+=m*mix(vec3(.58,.91,1.),vec3(1.,.817,.49),gilt)*ref;
      rgb+=gilt*vec3(.11,.34,.34)*smoothstep(.94,1.56,rgb.r);
      rgb*=.76+.24*under;
      if(pigment.a>3.5){
        float base=p.z>11. ? floor((p.y-.644)/1.295)*1.295+.648 : .764;
        float row=fract((p.y-base)/.213+.0002);
        // Rolled specular peaks, warm metal at the foot and cool occlusion.
        float lobe=.59+.137*N.y+.13*R.y+.086*N.x;
        float high=bell((R.y+.14*R.z-.57)*4.7);
        float sheen=.225*ref+.147*high+.155*bell((stripe-.195)*14.);
        float flash=bell((.61*R.x+.74*R.z-.17*R.y)*6.);
        sheen+=.19*flash;
        float ao=.58+.42*smoothstep(0.,.39,row)*(1.-.24*smoothstep(.868,.996,row));
        rgb=pigment.rgb*(lobe+.18+.65*variation)+vec3(1.,.916,.51)*sheen;
        rgb*=mix(ao,1.,smoothstep(.76,1.,N.y));
        rgb+=vec3(.11,.185,.213)*smoothstep(1.,1.43,rgb.r);
        if(p.z>11.)rgb*=.871+.17*(1.-smoothstep(11.65,11.9,p.z));
        rgb+=vec3(.11,.076,.031)*bell((row-.83)*14.)*(1.-smoothstep(.76,1.,N.y));
        if(N.y>.96)rgb+=vec3(.081,.102,.16)*bell((stripe-.43)*2.1);
      }
      if(p.z>11.34 && ax>5.85 && ax<8.76 && p.y<7.02) {
        float dy=mod(p.y-.645,1.295);
        float recess=smoothstep(11.79,12.41,p.z);
        rgb*=1.-recess*(.31+.51*bell((dy-1.23)*2.12));
        rgb*=1.-.52*bell(dy*15.)*smoothstep(11.68,11.87,p.z);
        rgb+=vec3(.19,.084,.013)*bell((dy-.85)*3.)*recess;
      }
      rgb+=vec3(.056,.116,.17)*(1.-gilt)*bell((p.y-2.56)*.58);
      rgb+=vec3(.51,.21,.03)*bell(lamp*1.25);
      rgb*=.52+.48*smoothstep(.0,.21,p.y);
      rgb*=.58+.42*smoothstep(.15,.87,lamp);
      if(pigment.a>1.5 && pigment.a<3.5) {
        float core=max(0.,dot(N,V));
        rgb=pigment.rgb+vec3(.3,.218,.441)*core;
        if(pigment.a<2.5)rgb+=vec3(.02,.056,.17)*bell(lamp*3.1);
      }
  `);
  mat.vertexShader='attribute vec4 finish;varying vec3 n; varying vec4 pigment;\n'+vertexShader.replace('p=(modelMatrix',
    'n=mat3(modelMatrix)*normal; pigment=finish; pigment.a*=4.; p=(modelMatrix');
  return mat;
}
window.createGallery=function createGallery(T){
  const root=new T.Group(), time={value:0}, edition={value:1};
  root.name="Baron's gallery";
  enamelFloor(T,root);glass(T,root,time,edition);
  const material=castMetal(T),points=[],normals=[],colors=[],index=[],lamps=[];
  let frame=new T.Matrix4();
  const v=new T.Vector3(),n=new T.Vector3();
  function place(x,y,z,ry,fn,rz=0){
    const was=frame;
    frame=frame.clone().multiply(new T.Matrix4().makeTranslation(x,y,z))
      .multiply(new T.Matrix4().makeRotationY(ry)).multiply(new T.Matrix4().makeRotationZ(rz));
    fn();frame=was;
  }
  function stamp(geo,paint,x,y,z){
    const {position:p,normal:a}=geo.attributes,first=points.length/3;
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i);v.x+=x;v.y+=y;v.z+=z;v.applyMatrix4(frame);
      n.fromBufferAttribute(a,i).transformDirection(frame);
      points.push(v.x,v.y,v.z);normals.push(Math.round(127*n.x),Math.round(127*n.y),Math.round(127*n.z));
      colors.push(Math.round(paint[0]*255),Math.round(paint[1]*255),Math.round(paint[2]*255),Math.round(paint[3]*63.75));
    }
    if(geo.index)for(const i of geo.index.array)index.push(i+first);
    else for(let j=0;j<p.count;j++)index.push(first+j);
  }
  function flush(name){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setAttribute('normal',new T.Int8BufferAttribute(normals,3,true));
    g.setAttribute('finish',new T.Uint8BufferAttribute(colors,4,true));
    g.setIndex(index);
    const mesh=new T.Mesh(g,material);mesh.name=name;root.add(mesh);
    points.length=normals.length=colors.length=index.length=0;
  }
  function box(mat,x,y,z,w,h,d){
    stamp(new T.BoxGeometry(w,h,d),mat,x,y,z);
  }
  function cylinder(mat,x,y,z,r0,r1,h,segments=24){
    stamp(new T.CylinderGeometry(r1,r0,h,segments),mat,x,y,z);
  }
  // Mitred bars. The three cross sections give a broad sloped wall and
  // a narrow bevel for a second highlight. Bottom is seated on its shelf.
  function ingot(x,y,z,w,h,d,mat){
    const b=.036, levels=[[0,0],[h-b,.051],[h,.084]];
    const outlines=levels.map(([dy,inset])=>{
      const a=w/2-inset,k=d/2-inset,r=.035;
      return [[-a+r,k],[a-r,k],[a,k-r],[a,-k+r],[a-r,-k],[-a+r,-k],[-a,-k+r],[-a,k-r]]
        .map(([u,v])=>[u,dy,v]);
    });
    const pos=[];
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      for(let layer=0;layer<2;layer++){
        const a=outlines[layer],b=outlines[layer+1];
        pos.push(...a[i],...a[j],...b[j],...a[i],...b[j],...b[i]);
      }
      pos.push(0,h,0,...outlines[2][i],...outlines[2][j]);
      pos.push(0,0,0,...outlines[0][j],...outlines[0][i]);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.computeVertexNormals();stamp(g,mat,x,y,z);
    // The Mint's lozenge punched in the top, two polished shoulders.
    const die=new T.OctahedronGeometry(1).scale(.098,.003,.124);
    stamp(die,bronze,x,y+h+.001,z);
    stamp(new T.OctahedronGeometry(1).scale(.067,.003,.09),gold,x,y+h+.004,z);
  }
  function bullion(x,y,z,count,levels,spacing){
    for(let row=0;row<levels;row++){
      const len=count-row;
      for(let i=0;i<len;i++){
        const u=(i-(len-1)/2)*spacing;
        place(x+u,y+.213*row,z+.018*cos(13*i+row),.054*sin(i*7+row*2+y),()=>{
          ingot(0,0,0,spacing-.018,.213,.54,(row+i)%3?[1,.631,.126,4]:[1,.722,.213,4]);
        });
      }
    }
  }
  function jewel(mat,x,y,z,r,h){
    const g=new T.OctahedronGeometry(1).scale(r,h,r*.41);
    stamp(g,mat,x,y,z);
  }
  function lamp(x,y,z,scale){
    place(x,y,z,0,()=>{
      frame.scale(new T.Vector3(scale,scale,scale));
      lamps.push(new T.Vector3(0,.64,0).applyMatrix4(frame));
      cylinder(bronze,0,.063,0,.324,.315,.126);
      cylinder(gold,0,.169,0,.313,.183,.105);
      cylinder(blue,0,.253,0,.208,.27,.112);
      cylinder(edge,0,.331,0,.289,.292,.068);
      cylinder(honey,0,.651,0,.204,.248,.592);
      for(let i=0;i<6;i++){
        place(0,0,0,TAU*i/6,()=>{
          box(bronze,0,.648,.224,.036,.614,.056);
          jewel(gold,0,.389,.262,.074,.142);
        });
      }
      cylinder(edge,0,.887,0,.251,.254,.023);
      cylinder(bronze,0,1.021,0,.257,.231,.036);
      cylinder(gold,0,.964,0,.29,.26,.083);
      cylinder(blue,0,1.042,0,.26,.117,.103);
      cylinder(edge,0,1.132,0,.127,.072,.098);
      stamp(new T.SphereGeometry(.067,12,8),gold,0,1.189,0);
    });
  }
  // Every cabinet is backed with dark lacquer; recesses behind each shelf
  // and a hairline under each brass lip give contact without shadow maps.
  function cabinet(){
    box(deep,0,3.8,.18,2.77,7.6,.34);
    for(const s of [-1,1]){
      box(blue,s*1.334,3.78,.687,.19,7.56,1.225);
      box(gold,s*1.334,3.78,1.314,.084,7.56,.058);
    }
    for(let i=0;i<5;i++){
      const y=.53+i*1.295;
      box(ink,0,y+.61,.44,2.48,1.27,.168);
      box(bronze,0,y+1.153,.732,2.51,.062,.36);
      box(honey,0,y+1.119,.734,2.07,.024,.069);
      for(const s of [-1,1]){
        box(gold,s*1.319,y+.036,1.363,.188,.169,.103);
        jewel(bronze,s*1.319,y+.036,1.417,.075,.075);
      }
      box(blue,0,y,.855,2.75,.194,1.13);
      box(gold,0,y+.017,1.438,2.774,.068,.04);
      box(deep,0,y+.106,.937,2.542,.025,.89);
      bullion(0,y+.118,.963,4,i%2?2:3,.605);
    }
    for(const [y,w,h,m] of [[.23,2.89,.44,blue],[.103,2.94,.085,gold],[7.058,2.856,.245,gold],
      [7.415,2.926,.504,teal],[7.741,3,.175,gold],[7.962,2.36,.3,ink],[8.216,1.584,.245,blue]]){
      box(m,0,y,.771,w,h,m===gold?1.491:1.43);
    }
    jewel(gold,0,7.44,1.53,.357,.612);
    jewel(aqua,0,7.44,1.679,.232,.391);
  }
  function archBand(mat,r,width,z,depth,steps=64){
    const a=CFG.spring;
    const g=new T.CylinderGeometry(r,r,depth,steps,1,true,-PI/2,PI).rotateX(-PI/2);
    g.scale(-1,1,1); // Inward-facing soffit
    for(let i=0;i<g.attributes.normal.count;i++){
      const n=g.attributes.normal;
      n.setXYZ(i,-n.getX(i),-n.getY(i),-n.getZ(i));
    }
    stamp(g,mat,0,a,z-depth*.5);
    stamp(new T.RingGeometry(r,r+width,steps,1,0,PI),mat,0,a,z);
    for(const s of [-1,1])box(mat,s*(r+width/2),a/2,z-depth*.5,width,a,depth);
  }
  // The Baron's harbour telescope. Local +Z points into the room.
  function telescope(){
    // Three tapered legs, each seated on its own brass foot.
    for(let i=0;i<3;i++){
      place(0,0,0,TAU*i/3+PI/2,()=>{
        cylinder(bronze,-.39,.047,0,.066,.059,.093);
        place(-.199,.457,0,0,()=>{
          cylinder(ink,0,0,0,.044,.061,.913,14);
          cylinder(edge,0,.18,0,.064,.064,.062,14);
          cylinder(gold,0,-.289,0,.054,.054,.064,14);
        },-.411);
      });
    }
    cylinder(bronze,0,.892,0,.115,.151,.117,20);
    cylinder(edge,0,.958,0,.159,.159,.059,20);
    cylinder(blue,0,1.053,0,.095,.075,.16,18);
    // Axis towards the rising sun, raised nine degrees.
    place(0,1.174,0,PI-.986,()=>{
      frame.multiply(new T.Matrix4().makeRotationX(-PI/2-.168));
      place(0,0,0,0,()=>{
        for(const [a,b,r,end,m] of [
          [-.711,-.682,.197,.224,bronze],[-.682,-.612,.224,.224,edge],
          [-.612,-.517,.221,.214,ink],[-.517,-.476,.218,.218,gold],
          [-.476,.139,.208,.16,teal],[.139,.218,.189,.189,bronze],
          [.214,.241,.179,.172,edge],[.241,.493,.122,.115,gold],
          [.493,.545,.131,.131,ink],[.545,.714,.078,.073,bronze],
          [.714,.762,.113,.113,gold],[.762,.81,.116,.094,deep],
          [.811,.814,.067,.067,aqua],[-.719,-.711,.175,.175,aqua]
        ])cylinder(m,0,(a+b)*.5,0,r,end,b-a,24);
        for(const y of [-.38,-.342,-.084,.022,.104,.414,.454]){
          const r=y>.35?.125:.179-.077*y;
          cylinder(edge,0,y,0,r,r,.016,24);
        }
        place(0,0,0,0,()=>{
          cylinder(gold,0,0,0,.121,.121,.466,24);
          for(const s of [-1,1]){
            cylinder(ink,0,s*.237,0,.089,.089,.026,16);
            cylinder(gold,0,s*.264,0,.055,.055,.036,10);
          }
        },PI/2);
      });
    });
  }
  function clerestory(){
    const a=CFG.spring;
    place(-2.616,1,.781,0,telescope);
    box(ink,0,6.8,.042,20,13.6,.073);
    archBand(deep,5.05,.72,.69,.58);
    archBand(gold,5.057,.122,.74,.34);
    archBand(teal,5.208,.38,.776,.31);
    archBand(edge,5.545,.074,.817,.14);
    for(const [r,w] of [[4.84,.062],[3.64,.114],[3.493,.052]]){
      archBand(bronze,r,w,.459,.262);
      archBand(gold,r,w*.51,.484,.038);
    }
    for(let i=0;i<12;i++){
      place(0,a,0,0,()=>{
        box(bronze,4.249,0,.411,1.235,.032,.05);
        jewel(gold,4.234,0,.443,.45,.138);
        jewel(aqua,4.234,0,.631,.285,.068);
      },(i+.5)*PI/12);
    }
    for(let i=1;i<12;i++){
      const angle=i*PI/12;
      place(0,a,0,0,()=>{
        box(bronze,4.35,0,.39,1.524,.083,.176);
        box(edge,4.35,0,.497,1.524,.032,.048);
        jewel(gold,5.382,0,.838,.166,.233);
        jewel(aqua,5.382,0,.923,.077,.124);
      },angle);
    }
    for(const s of [-1,1]){
      for(const x of [1.737,4.234]){
        const h=a+Math.sqrt((x>4?4.88:3.58)**2-x*x);
        box(ink,x*s,h/2,.346,.113,h,.275);
        box(gold,x*s,h/2,.506,.053,h,.058);
      }
      for(const x of [1.737,4.234]){
        jewel(bronze,x*s,1.27,.53,.225,.496);
        jewel(edge,x*s,1.27,.628,.124,.324);
      }
      place(s*7.33,0,0,0,cabinet);
      box(blue,s*5.569,.87,1.01,.79,1.74,1.01);
      box(gold,s*5.569,1.708,1.01,.857,.107,1.126);
      box(ink,s*5.569,.933,1.531,.614,1.264,.071);
      box(teal,s*5.569,.933,1.577,.466,1.106,.037);
      jewel(gold,s*5.569,.926,1.614,.227,.54);
      jewel(aqua,s*5.569,.926,1.711,.123,.334);
      lamp(s*5.569,1.76,1.103,.94);
      for(let j=0;j<4;j++){
        const high=11.65-j*.58;
        box(j%2?teal:blue,s*(5.999+j*.708),high*.5,.249,.627,high,.269);
        box(gold,s*(5.999+j*.708),high*.5,.408,.064,high-.48,.076);
      }
    }
    for(const [y,h,d,m] of [[.395,.79,1.415,ink],[.158,.085,1.468,gold],[.721,.187,1.48,blue],
      [.838,.071,1.531,edge],[.927,.118,1.59,teal],[11.68,.17,1.17,bronze],[12.15,.77,1.406,blue],[12.625,.13,1.53,gold]]){
      box(m,0,y,d/2,y>10?20:11.264,h,d);
    }
    for(const z of [.213,1.335,1.425]){
      box(gold,0,.989,z,10.48,.014,.028);
    }
    box(blue,0,.992,.795,10.163,.015,.943);
    for(const s of [-1,1]){
      box(gold,s*5.045,1.003,.825,.055,.014,1.05);
    }
    for(let i=-5;i<=5;i++){
      const x=i*.978;
      box(blue,x,.433,1.434,.842,.376,.052);
      jewel(gold,x,.433,1.472,.126,.136);
    }
    for(let i=-3;i<=3;i++){
      const y=11.021-.019*i*i;
      box(blue,i*.52,y,.376,.449,2*(11.73-y),.486);
      box(gold,i*.52,y,.642,.069,2*(11.68-y),.069);
    }
    jewel(gold,0,10.204,.78,.586,.963);
    jewel(aqua,0,10.204,1.026,.321,.588);
  }
  // Gallery length follows local X. All relief sits beyond |x| = 8.19.
  function dado(){
    for(const [y,h,d,m] of [[.106,.212,1.81,ink],[.195,.044,1.815,gold],[.389,.342,1.615,blue],
      [.61,.109,1.704,teal],[.67,.045,1.725,edge],[.722,.067,1.69,ink]]){
      box(m,0,y,d/2,21.04,h,d);
    }
    // A recessed tray and a continuous rim around the long stacks.
    box(deep,0,.755,1.189,20.23,.015,.875);
    box(gold,0,.768,1.649,20.16,.037,.051);
    for(let i=-10;i<=10;i++){
      box(ink,i,.389,1.624,.862,.224,.05);
      for(const s of [-1,1])box(teal,i+s*.245,.39,1.659,.188,.046,.023);
      jewel(i%5?bronze:edge,i,.39,1.655,.132,.093);
    }
    for(let i=-2;i<2;i++){
      bullion(2.5+5*i,.764,1.293,4,i%2?2:3,.697);
    }
    for(const x of [-5,0,5]){
      lamp(x,.763,1.451,1.035);
    }
  }
  place(0,0,13,PI,clerestory);
  flush('Panoramic arcade and bullion cabinets');
  for(const s of [-1,1]){
    place(10*s,0,2,-s*PI/2,dado);
    flush(s>0?'East bullion rail':'West bullion rail');
  }
  // Soft contact impressions beneath each display and the pedestal lamps.
  const aoPos=[],aoUv=[],aoIx=[];
  function pool(x,y,z,rx,rz){
    const first=aoPos.length/3;
    for(const [u,v] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
      aoPos.push(x+rx*u,y,z+rz*v);aoUv.push(u,v);
    }
    aoIx.push(first,first+1,first+2,first,first+2,first+3);
  }
  pool(2.616,1.001,12.219,.622,.439);
  for(const s of [-1,1]){
    for(let i=0;i<5;i++)pool(s*7.33,.652+1.295*i,12.036,1.32,.42);
    for(let i=-2;i<2;i++)pool(s*8.712,.766,4.5+5*i,.351,1.6);
    for(const z of [-3,2,7])pool(s*8.56,.767,z,.415,.426);
  }
  const aoGeo=new T.BufferGeometry();
  aoGeo.setIndex(aoIx);
  aoGeo.setAttribute('position',new T.Float32BufferAttribute(aoPos,3));
  aoGeo.setAttribute('uv',new T.Float32BufferAttribute(aoUv,2));
  const contact=new T.Mesh(aoGeo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 q;
      void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 q;
      void main(){vec2 a=abs(q);
        gl_FragColor=vec4(.019,.024,.064,.83*(1.-smoothstep(.39,1.,max(a.x,a.y))));}`
  }));
  contact.name='Inventory contact';root.add(contact);
  const halos=new T.BufferGeometry(), centers=[],offsets=[],faces=[];
  for(const c of lamps){
    const k=centers.length/3;
    for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      centers.push(c.x,c.y,c.z);offsets.push(x,y);
    }
    faces.push(k,k+1,k+2,k,k+2,k+3);
  }
  halos.setAttribute('position',new T.Float32BufferAttribute(centers,3));
  halos.setAttribute('uv',new T.Float32BufferAttribute(offsets,2));halos.setIndex(faces);
  const glow=new T.Mesh(halos,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 q;
      void main(){
        q=uv;vec4 v=modelViewMatrix*vec4(position,1.);
        v.xy+=uv*.96;v.z+=.287;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`varying vec2 q;
      void main(){
        float r=dot(q,q);
        gl_FragColor=vec4(1.,.448,.121,.332*exp(-5.4*r)+.167*exp(-13.8*r));
      }`
  }));
  glow.name='Amber lantern glow';root.add(glow);
  // Absolute time, room index only offsets the airship along its flight.
  return {root,update(t,room=1){time.value=t;edition.value=room;}};
};
})();
