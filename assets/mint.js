// Gold Dive • double-sided coin dies. Distances on a die are in radii, +v is north.
(function () {
  'use strict';
  const MINT = {
    resolution: 512,          // RG slope, B metal value, A recess depth
    half: .0725,              // world units
    reeds: 80,                // flutes around the barrel
    alloys: [                 // enamel shadow through polished metal to the softbox
      ['83300b','bb4b05','e77b03','ffa90a','ffca20','ffe455','fff69a','fffedc','ffffff'],
      ['224576','386a9f','5b88af','87b3d3','b4d7f0','daefff','e9fbff','ffffff','ffffff'],
      ['79213a','a12940','c53a43','ec5746','fa7855','ffa779','ffdcbb','fff1dd','ffffff']
    ]
  };
  const length2D = (x,y) => Math.sqrt(x*x+y*y);
  const clamp = x => Math.min(1, Math.max(0, x));
  function smooth(a, b, x) {
    const t = clamp((x-a)/(b-a));
    return t*t*(3-2*t);
  }

  // Rounded five-point punch. Fold the outline into one half-point.
  function star(x, y) {
    const a = Math.abs(Math.atan2(x,y)*5 / (2*Math.PI));
    const t = Math.abs(a - Math.round(a)) * (2*Math.PI/5);
    const r = Math.sqrt(x*x+y*y), u = r*Math.sin(t), v = r*Math.cos(t)-.632;
    const k = clamp((u*.193-v*.389)/(.193*.193+.389*.389));
    const dx = u-.193*k, dy = v+.389*k;
    return .053 - Math.sign(.389*u+.193*v)*Math.sqrt(dx*dx+dy*dy);
  }

  // Arch and straight flank of a valentine, joined on their common tangent.
  function heart(x, y) {
    x = Math.abs(x);
    y += .628;
    const nx = .777, ny = Math.sqrt(1-nx*nx);
    const radius = .309, cx = .301, cy = (radius+cx*nx)/ny;
    const along = x*ny+y*nx;
    if (along < .06*nx) return .06*ny-length2D(x,y-.06);
    const flank = y*ny-x*nx;
    // At the cleft the nearest point is the meeting of the two arcs.
    const rise = Math.sqrt(radius*radius-cx*cx);
    if (x<cx && cx*(y-cy) < rise*(cx-x)) {
      return Math.min(flank, length2D(x,y-cy-rise));
    }
    if (x>=cx && along < cx*ny+cy*nx) return flank;
    return radius-length2D(x-cx,y-cy);
  }

  // Four concave arcs catch the light like a little compass rose.
  function twinkle(x,y,r) {
    x = Math.abs(x); y = Math.abs(y)*.82;
    return .012 + length2D(Math.min(x-r,0),Math.min(y-r,0))-r-Math.max(0,x-r,y-r);
  }

  function moon(x,y) {
    const a = .546-length2D(x+.037,y+.018);
    const b = length2D(x-.236,y-.214)-.478;
    return Math.max(.062+Math.min(a,b), twinkle(x-.323,y-.235,.173),
      twinkle(x-.071,y-.458,.068));
  }

  // Shared turned border, satin sunburst bed and domed polished punch.
  function strikeDie(type, size) {
    const punch = [star,moon,heart][type];
    const heights = new Float32Array(size*size);
    const map = new Uint8Array(size*size*4);
    for (let j=0, p=0; j<size; j++) {
      const y = (j+.5)*2/size-1;
      for (let i=0; i<size; i++, p++) {
        const x = (i+.5)*2/size-1, r = Math.sqrt(x*x+y*y);
        let h, value;
        if (r > .784) {
          const ridge = smooth(.797,.853,r)*smooth(1.015,.95,r);
          const wire = smooth(.784,.799,r)*smooth(.817,.799,r);
          const groove = smooth(.926,.937,r)*smooth(.95,.937,r);
          h = .039*ridge+.011*wire-.005*groove;
          value = .045+.468*ridge+.35*wire-.26*groove;
        } else {
          const d = punch(x,y);
          const angle = Math.atan2(y,x);
          const ray = Math.cos(64*angle)*smooth(.36,.75,r);
          const pearl = length2D(r-.743, .743/40*Math.sin(20*angle)*2);
          const stud = smooth(.021,.002,pearl);
          const foot = smooth(-.015,.015,d);
          const crown = smooth(.007,type===1 && x>0 && y>0 ? .032 : .058,d);
          const hairline = smooth(.071,.081,d)*smooth(.095,.081,d);
          const relief = .018*foot+.022*crown-.00036*hairline;
          h = relief + (1-foot)*(.00035*ray + .009*stud);
          value = (.288+.024*ray-.146*smooth(.676,.794,r) + .36*stud)
            *(1-foot) - .245*smooth(-.087,.002,d)*(1-foot)
            + .26*foot+.385*crown-.041*hairline;
        }
        heights[p] = h;
        // Faint circular tooling marks and satin grain vanish into the mip chain.
        const grain = ((Math.imul((p ^ (p >>> 8)),0x5bd1e995) >>> 24)/255-.5);
        map[p*4+2] = clamp(value + grain*.018 + .005*Math.cos(538*r))*255;
        map[p*4+3] = clamp(1-h/.042)*255;
      }
    }
    // A very soft contact impression survives minification into the small mips.
    const delta = Math.round(size*.014);
    for (let j=1; j<size-1; j++) {
      for (let i=1; i<size-1; i++) {
        const p = i+j*size;
        const dx = (heights[p-1]-heights[p+1])*size*.25;
        const dy = (heights[p-size]-heights[p+size])*size*.25;
        const k = 1/Math.sqrt(1+dx*dx+dy*dy);
        const shade = j+delta<size && i>=delta
          ? Math.max(0,heights[p+delta*(size-1)]-heights[p]) : 0;
        map[p*4] = Math.round((.5+.5*dx*k)*255);
        map[p*4+1] = Math.round((.5+.5*dy*k)*255);
        map[p*4+2] = clamp(map[p*4+2]/255 - 2*shade + .085*k*(dy-dx))*255;
      }
    }
    return map;
  }

  function makeDie(T,type) {
    const n = MINT.resolution;
    const tex = new T.DataTexture(strikeDie(type,n),n,n);
    tex.generateMipmaps = true;
    tex.minFilter = T.LinearMipmapLinearFilter;
    tex.magFilter = T.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }

  // Keep the artist's hue progression in display space, sample in linear RGB.
  function goldsmithRamp(T, stops) {
    const data = new Uint8Array(256*4);
    const colors = stops.map(s => parseInt(s,16));
    for (let i=0; i<256; i++) {
      const u = i/255*(colors.length-1), j = Math.min(colors.length-2,Math.floor(u));
      for (let c=0; c<3; c++) {
        const a = (colors[j] >> (16-8*c)) & 255, b = (colors[j+1] >> (16-8*c)) & 255;
        data[i*4+c] = Math.round(a+(b-a)*(u-j));
      }
      data[i*4+3] = 255;
    }
    const ramp = new T.DataTexture(data,256,1);
    ramp.colorSpace = T.SRGBColorSpace;
    ramp.magFilter = ramp.minFilter = T.LinearFilter;
    ramp.needsUpdate = true;
    return ramp;
  }

  // The barrel and both caps have separate UV islands, one indexed draw.
  function turnBlank(T, low) {
    const n = low ? 20 : 48, half = MINT.half;
    const positions = [], normals = [], uvs = [], indices = [], surfaces = [];
    function add(x,y,z,nx,ny,nz,u,v,kind) {
      positions.push(x,y,z);
      normals.push(nx,ny,nz);
      uvs.push(u,v);
      surfaces.push(kind);
      return surfaces.length-1;
    }
    const radius = low ? .5 : .48;
    for (const sign of [1,-1]) {
      const center = add(0,sign*half,0,0,sign,0,.5,.5,low ? 0 : 1);
      for (let i=0; i<n; i++) {
        const t = i*Math.PI*2/n;
        const x = radius*Math.cos(t), z = -sign*radius*Math.sin(t);
        const uvRadius = low ? .96 : 1;
        const a = add(x,sign*half,z,0,sign,0,.5+x*uvRadius,.5-sign*z*uvRadius,low ? 0 : 1);
        indices.push(center,a,i===n-1 ? center+1 : a+1);
      }
    }
    const profile = low ? [[.5,half,0],[.5,-half,0]] : [
      [.48,half,.994],[.494,.067,.71],[.5,.053,0],
      [.5,-.053,0],[.494,-.067,-.71],[.48,-half,-.994]
    ];
    for (let j=0; j<profile.length; j++) {
      const [r,y,ny] = profile[j], rad = Math.sqrt(1-ny*ny);
      for (let i=0; i<=n; i++) {
        const t = (i%n)*Math.PI*2/n, x = Math.cos(t), z = -Math.sin(t);
        const a = add(x*r,y,z*r,rad*x,ny,rad*z,i/n,y/half,-1);
        if (j>0 && i>0) indices.push(a-n-2,a-1,a,a-n-2,a,a-n-1);
      }
    }
    const geo = new T.BufferGeometry();
    for (const [name,data,k] of [['position',positions,3],['normal',normals,3],['uv',uvs,2],['die',surfaces,1]]) {
      geo.setAttribute(name,new T.Float32BufferAttribute(data,k));
    }
    geo.setIndex(indices);
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    return geo;
  }

  const vertexShader = /* glsl */`
    attribute float die;
    varying vec3 vSurface, vT, vN, vView, vColor;
    void main() {
      mat4 world = modelMatrix;
      #ifdef USE_INSTANCING
        world = world * instanceMatrix;
      #endif
      vec4 pos = world * vec4(position,1.);
      vView = isOrthographic
        ? vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z)
        : cameraPosition-pos.xyz;
      vN = normalize(mat3(world)*normal);
      vec3 tangent = die<0. ? normalize(vec3(position.z,0.,-position.x)) : vec3(1.,0.,0.);
      vT = normalize(mat3(world)*tangent);
      vSurface = vec3(uv,die);
      vColor = vec3(1.);
      #ifdef USE_INSTANCING_COLOR
        vColor *= instanceColor;
      #endif
      gl_Position = projectionMatrix*viewMatrix*pos;
    }
  `;

  const fragmentShader = /* glsl */`
    uniform sampler2D stamp, alloy;
    varying vec3 vSurface, vT, vN, vView, vColor;

    // Vault in reflection space. Honey below the horizon, overhead softboxes,
    // a pair of tall diagonal strip lights and cool gaps between the lights.
    float softbox(float d, float width, float feather) {
      return 1.-smoothstep(width,width+feather,abs(d));
    }
    vec3 studio(vec3 N, vec3 V, float value, float polish) {
      vec3 R = reflect(-V,N);
      float a = dot(R,vec3(.84,.24,-.48));
      float b = dot(R,vec3(-.36,.74,.56));
      float sky = .058*R.y - .069*R.x;
      float warm = smoothstep(.08,.47,-R.y);
      float teal = softbox(R.y-.095,.035,.23);
      float panels = .09*softbox(a-.36,.09,.22) - .22*softbox(a+.22,.06,.24)
                   + .10*softbox(b+.47,.08,.28) - .18*softbox(b-.36,.06,.14);
      float lamps = .35*softbox(a-.473,.019,.045) + .24*softbox(a+.62,.014,.028)
                  + .33*softbox(b-.64,.023,.073) + .23*softbox(b+.18,.014,.045);
      float key = dot(N,vec3(-.42,.78,.46));
      float fresnel = 1.-clamp(dot(N,V),0.,1.);
      float l = sky + panels + lamps - .16*teal + warm*.038;
      float lighting = polish*l + .14*(key-.74) + .13*fresnel*fresnel;
      // Preserve silhouettes when a polished stamp faces a gap in the strips.
      float floorLight = smoothstep(.47,.59,value);
      float intensity = value + mix(lighting,max(lighting,-.108),floorLight);
      vec3 rgb = texture2D(alloy,vec2(intensity,.5)).rgb;
      rgb += teal*polish*vec3(.002,.04,.058);
      rgb += warm*polish*vec3(.061,.019,.001);
      return min(rgb,vec3(1.));
    }

    // Parallax for cinematic shots. Interpolate the first intersection of
    // the eye ray with the die. Gameplay-sized stamps use just one fetch.
    vec2 inset(vec2 st, vec2 offset, vec2 dx, vec2 dy) {
      float front = textureGrad(stamp,st,dx,dy).a;
      float z = 0.;
      for (int i=1;i<=6;i++) {
        float t = float(i)/6.;
        float back = textureGrad(stamp,st-t*offset,dx,dy).a-t;
        if (back<=0.) return st-offset*mix(z,t,front/max(.0001,front-back));
        front = back;
        z = t;
      }
      return st-offset;
    }

    void main() {
      vec3 N = normalize(vN), T = normalize(vT), B = cross(N,T), V = normalize(vView);
      vec2 uvDie = vSurface.xy;
      vec2 dx = dFdx(uvDie), dy = dFdy(uvDie);
      float value, polish;
      if (vSurface.z < -.5) {
        float u = uvDie.x * ${MINT.reeds}.;
        float y = abs(uvDie.y);
        float flute = (1.-smoothstep(.48,.64,y))*(1.-smoothstep(.23,.94,(abs(dx.x)+abs(dy.x))*${MINT.reeds}.));
        float wave = 6.2831853*u;
        float groove = smoothstep(.15,.98,cos(wave));
        N = normalize(N + T*sin(wave)*flute*.19);
        value = .337 + .147*smoothstep(.64,.94,y) - flute*(.22*groove-.05)
              + flute*.095*sin(wave)
              - .122*softbox(y-.63,.014,.048);
        polish = 1.07;
      } else {
        vec2 st = uvDie;
        float footprint = min(dot(dx,dx),dot(dy,dy));
        if (vSurface.z > .5 && footprint < .00004) {
          float depth = .018*(1.-smoothstep(.000015,.00004,footprint));
          vec2 offset = depth*vec2(dot(V,T),dot(V,B))/max(.34,dot(N,V));
          st = inset(st,offset,dx,dy);
        }
        vec4 relief = textureGrad(stamp,st,dx,dy);
        vec2 slope = relief.rg*2.-1.;
        vec2 p = uvDie-.5;
        float center = 1.-smoothstep(.16,.23,dot(p,p));
        N = normalize(N*sqrt(max(.025,1.-dot(slope,slope)))
                    + T*(slope.x+p.x*.47) + B*(slope.y+p.y*.47));
        value = relief.b - .029*center;
        polish = .27+.65*smoothstep(.23,.57,value)+.32*smoothstep(.08,.54,dot(slope,slope));
      }
      gl_FragColor = vec4(studio(N,V,value,polish)*vColor,1.);
      #include <colorspace_fragment>
    }
  `;

  window.createMint = function createMint(THREE) {
    const materials = MINT.alloys.map((stops,type) => new THREE.ShaderMaterial({
      name: ['Gold Star','Silver Moon','Rose Copper Heart'][type],
      uniforms: {
        stamp: { value: makeDie(THREE,type) },
        alloy: { value: goldsmithRamp(THREE,stops) }
      },
      vertexShader, fragmentShader
    }));
    return {
      geometry: turnBlank(THREE,false),
      lowGeometry: turnBlank(THREE,true),
      materials,
      update(t) {} // Reflection motion follows the camera and coin transforms.
    };
  };
})();
