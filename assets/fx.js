/* Screen-space sparks, pickup arcs, touch language and the cinematic matte. */
(function(){
'use strict';
const {clamp,smooth,step,ease,mix,TAU,PI}=GoldArt;
const {sin,cos,min,max,hypot}=Math;
window.createEffects=function(canvas,log){
  const c=canvas.getContext('2d',{alpha:true}),W=CFG.W;
  const css=getComputedStyle(document.documentElement);
  const gold=css.getPropertyValue('--gold').trim(),ink=css.getPropertyValue('--black').trim();
  const glove=new Path2D('M-7 26 C-11 0 -12 -6 -5 -8 C2 -11 4 -5 5 1 L7 14 C9 8 17 10 18 15 Q26 12 29 20 C37 18 39 27 38 37 L35 50 Q34 55 30 55 L6 55 Q3 55 1 50 L-15 33 Q-21 25 -15 22 Q-11 20 -7 26Z');
  let H=880,ratio=1,list=[],seed=0,shade,foot;
  function resize(h,w,height){
    H=h;canvas.width=w;canvas.height=height;
    ratio=w/W;c.setTransform(ratio,0,0,height/H,0,0);
    shade=c.createRadialGradient(W/2,H*.41,W*.22,W/2,H*.46,H*.65);
    shade.addColorStop(0,'rgba(9,8,35,0)');shade.addColorStop(.64,'rgba(10,9,21,.09)');shade.addColorStop(1,'rgba(3,10,26,.45)');
    foot=c.createLinearGradient(0,H*.68,0,H);
    foot.addColorStop(0,'rgba(22,4,0,0)');foot.addColorStop(1,'rgba(37,12,4,.46)');
  }
  function flash(x,y,r,angle=0,col='#fffed1'){
    c.save();c.translate(x,y);c.rotate(angle);
    c.scale(r,r);c.fillStyle=col;
    c.beginPath();c.moveTo(0,-1.15);c.quadraticCurveTo(.1,-.1,.94,0);
    c.quadraticCurveTo(.1,.1,0,1.15);c.quadraticCurveTo(-.1,.1,-.94,0);
    c.quadraticCurveTo(-.1,-.1,0,-1.15);c.fill();c.restore();
  }
  function text(s,x,y,size,fill='#fff',stroke=ink,weight=4){
    c.font='1000 '+size+'px Vault, sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.lineJoin='round';c.lineWidth=weight;c.strokeStyle=stroke;c.strokeText(s,x,y+1);
    c.fillStyle=fill;c.fillText(s,x,y);
  }
  function ripple(x,y,r,col,a){
    c.save();c.globalAlpha*=a;c.lineWidth=2.65;c.strokeStyle=col;
    c.beginPath();c.ellipse(x,y,r,r*.79,0,0,TAU);c.stroke();c.restore();
  }
  function start(name,t,x,y,type=0,n=1,reduced=false){
    const rnd=mulberry32(751*(++seed)+type);
    const len={pick:.34,hit:.72,sealed:.62,wrong:.44,return:.41,lock:1.04,prize:2.33,full:.5}[name]||.51;
    const count=reduced?0:({pick:4,hit:12,sealed:20,wrong:0,return:4,lock:35,prize:72,full:7}[name]??0);
    const bits=[];
    for(let i=0;i<count;i++){
      const a=TAU*(i+rnd())/count;
      bits.push({a,k:rnd(),dx:cos(a),dy:sin(a),z:rnd()*TAU,r:rnd()});
    }
    const id=seed;
    list.push({name,id,t,x,y,type,n,len,bits});log('fx.start',name,{id});
  }
  function reset(){
    for(const f of list)log('fx.end',f.name,{id:f.id});
    list=[];c.clearRect(0,0,W,H);
  }
  function ageFX(t){
    for(let i=list.length-1;i>=0;i--){
      const f=list[i],p=step(f.t,f.t+f.len,t),{x,y,type,name,bits,n}=f;
      if(p>=1){log('fx.end',name,{id:f.id});list.splice(i,1);continue;}
      const col=METALS[type]?.color||gold;
      const impact=name==='hit',lock=name==='lock',pick=name==='pick',prize=name==='prize';
      c.save();
      if(name==='wrong'){
        c.globalAlpha=clamp(2-2*p);
        text('×',x+sin(p*30)*6,y-19*p,49,'#ff746c','#722423',5);
      }else if(prize){
        for(const [j,b] of bits.entries()){
          const u=clamp(p*1.35-b.r*.34);
          const cx=210+b.dx*(310+b.k*165)*u,cy=y-(550+420*b.r)*u+1550*u*u;
          c.save();c.translate(cx,cy);c.rotate(b.z+u*13);c.scale(1,cos(19*u+b.z));
          c.fillStyle=['#ffe081','#52eeff','#ff6548','#fff8c4','#70f261'][j%5];
          c.fillRect(-3,-6,6,12);c.restore();
        }
      }else{
        const radius=lock?196:impact?78:name==='sealed'?88:pick?49:57;
        const alpha=clamp((1-p)*2);
        ripple(x,y,(.39+.72*ease(p))*radius,col,(1-p)**2*.81);
        c.globalAlpha=alpha;
        for(const [j,b] of bits.entries()){
          const q=ease(p);
          const dx=b.dx*radius*(.4+.88*b.k)*q;
          const dy=b.dy*radius*q*(.5+.54*b.k)+(impact?-49*sin(p*PI):0)+32*p*p;
          flash(x+dx,y+dy,(3.2+b.r*(impact?8:4.5))*(1-p*.65),b.z+p*2.35,j%3===0?col:'#fffedd');
        }
        if(impact){
          const a=1+.22*sin(clamp(p*3)*PI);
          text('+'+n,x,y-37-47*ease(p),29*a,'#fffada',METALS[type].dark,5);
        }
      }
      c.restore();
    }
  }
  function gloveAt(x,y,scale){
    c.save();
    c.translate(x,y);c.rotate(-.27);c.scale(scale,scale);
    c.lineWidth=3.55;c.lineJoin='round';c.strokeStyle='#15364b';c.fillStyle='#fff9ec';
    c.shadowBlur=6*ratio;c.shadowColor='#00253f7a';c.shadowOffsetY=3*ratio;
    c.stroke(glove);c.fill(glove);c.shadowBlur=0;c.shadowOffsetY=0;
    c.beginPath();c.moveTo(1,46);c.lineTo(35,46);c.strokeStyle='#b8d5e0';c.stroke();
    c.restore();
  }
  function tutor(t,g,v,table){
    if(v.reduced||v.down||g.held.length||v.flights.length||v.auto||g.history.length||v.hasPlayed)return;
    const time=t-max(v.entered,v.idle);
    if(time<.85)return;
    const L=table.layout,pts=table.points;
    const options=legalMoves(g).filter(id=>g.coins[id].type===0);
    let best=null,dist=Infinity;
    for(const id of options){
      const o=pts[id],d=hypot(o.x-140,o.y-L.start-L.span*.59);
      if(d<dist){dist=d;best=o;}
    }
    if(!best)return;
    const x2=L.x[LEVELS[g.n-1].order.indexOf(0)],y2=L.bin;
    const u=(time-.85)%CFG.SILENCE;
    if(u>2.65)return;
    const a=clamp(u/.32)*clamp((2.65-u)/.48),p=smooth(step(.54,2.01,u));
    const x=mix(best.x,x2,p)-47*sin(PI*p),y=mix(best.y,y2,p);
    c.save();c.globalAlpha=a*.98;
    ripple(best.x,best.y,32+9*p,'#fff',1-p);
    if(u>.47){
      c.lineCap='round';
      c.beginPath();c.moveTo(best.x,best.y);
      for(let j=1;j<=33;j++){const f=p*j/33;c.lineTo(mix(best.x,x2,f)-47*sin(PI*f),mix(best.y,y2,f));}
      c.strokeStyle='#5b37088f';c.lineWidth=9;c.stroke();
      c.strokeStyle='#fff7bd';c.lineWidth=4;c.setLineDash([6,9]);c.stroke();c.setLineDash([]);
    }
    gloveAt(x,y,1-.16*sin(PI*clamp((u-.14)/.62)));c.restore();
  }
  function holding(t,g,v,table){
    const n=g.held.length;if(!n)return;
    const m=metal(g),L=table.layout,slot=LEVELS[g.n-1].order.indexOf(m);
    const x=L.x[slot],y=L.bin,s=sin(t*5.2);
    const top=table.stackPlace(v.hand,n-1,n,t,g.held.at(-1));
    const x0=top.x,y0=top.y;
    if(y0>L.gate+9){
      const f={at:0,slot,origins:[top]};
      c.save();
      const points=[];
      for(let j=0;j<=42;j++){
        const pos=table.airPoint(f,0,CFG.FLIGHT*j/42,L);
        if(hypot(pos.x-top.x,pos.y-top.y)>39)points.push(pos);
      }
      if(points.length){
        c.beginPath();c.moveTo(points[0].x,points[0].y);
        for(const z of points)c.lineTo(z.x,z.y);
        c.lineCap='round';c.lineJoin='round';
        c.globalAlpha=v.down?.25:.46;
        c.strokeStyle='#072034';c.lineWidth=7;c.stroke();
        c.globalAlpha=v.down?.76:.95;c.strokeStyle='#fff9bf';
        c.lineWidth=3.65;c.setLineDash([2.5,12]);c.lineDashOffset=-t*33;c.stroke();
      }
      c.restore();
      const y2=y+65+s*5;
      c.beginPath();c.moveTo(x-12,y2+7);c.lineTo(x,y2-4);c.lineTo(x+12,y2+7);
      c.lineCap='round';c.lineJoin='round';c.lineWidth=9;c.strokeStyle=ink;c.stroke();
      c.lineWidth=5;c.strokeStyle=METALS[m].color;c.stroke();
    }
    if(v.hover===m){
      c.save();
      c.shadowColor=METALS[m].color;c.shadowBlur=10*ratio;
      for(const sign of [-1,1]){
        for(let i=0;i<4;i++){
          const phase=(t*1.81+i*.25)%1,spread=sin(phase*PI)*11;
          const dir=sign*(49+spread);
          flash(x+dir*L.scale,y+32-111*phase,8.5*sin(PI*phase),t*2.35);
        }
      }
      c.restore();
    }
    const full=n===CFG.STACK;
    if(full&&!v.reduced){
      for(let i=0;i<4;i++){
        const a=t*3.46+i*PI*.5;
        const fy=y0+(v.hand.y-y0)*(.5+.43*sin(a));
        flash(x0+35*cos(a),fy,4.7+sin(a*3)*2.9,t*4.53);
      }
    }
    const bx=clamp(x0+27,29,W-29),by=max(L.top+27,y0-23);
    c.beginPath();c.arc(bx,by,17.4,0,TAU);
    c.fillStyle=full?'#25842b':ink;c.fill();c.lineWidth=2.7;
    c.strokeStyle=full?'#eeff96':METALS[m].color;c.stroke();
    text(String(n),bx,by+.35,19,'white',ink,2.3);
  }
  function draw(view,t,g,v,table,mode){
    c.clearRect(0,0,W,H);
    if(view==='intro'||view==='title'){
      c.fillStyle=shade;c.fillRect(0,0,W,H);
      if(view==='title'){
        c.fillStyle=foot;c.fillRect(0,H*.68,W,H*.32);
        const turn=(t+2.35)%3.88;
        if(turn<.86&&!v.reduced)flash(W*.724,H*.158,14*sin(turn/.86*PI),turn*1.38);
      }else{
        const fade=min(step(.03,.46,mode),step(6.6,6.1,mode));
        const b=H*.055*smooth(fade);
        c.fillStyle='#04121d';c.fillRect(0,0,W,b);c.fillRect(0,H-b,W,b);
        for(const pt of [2.26,6.56]){
          const a=clamp(1-Math.abs(mode-pt)/.142);
          if(a>0){
            c.globalAlpha=.31*a*a;c.fillStyle='#fff8bc';c.fillRect(0,0,W,H);c.globalAlpha=1;
          }
        }
      }
    }else{
      if(view==='game'){
        holding(t,g,v,table);tutor(t,g,v,table);
        if(Number.isFinite(v.keyboard)&&!g.held.length&&table.points[v.keyboard]){
          const p=table.points[v.keyboard];
          ripple(p.x,p.y,p.size*.52+4,'#fff9b8',1);
        }
      }
      ageFX(t);
    }
  }
  return {resize,reset,start,draw};
};
})();
