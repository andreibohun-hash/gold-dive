/* Screen-space sparks, the crosshair and the cinematic matte. */
(function(){
'use strict';
const {clamp,smooth,step,ease,mix,TAU,PI}=GoldArt;
const {sin,cos,min,max,hypot}=Math;
window.createEffects=function(canvas,log){
  const c=canvas.getContext('2d',{alpha:true});
  const css=getComputedStyle(document.documentElement);
  const gold=css.getPropertyValue('--gold').trim(),ink=css.getPropertyValue('--black').trim();
  let W=CFG.W,H=880,ratio=1,list=[],seed=0,shade,foot;
  function resize(wide,h,w,height){
    W=wide;H=h;canvas.width=w;canvas.height=height;
    ratio=w/W;c.setTransform(ratio,0,0,height/H,0,0);
    shade=c.createRadialGradient(W/2,H*.41,min(W,H)*.22,W/2,H*.46,max(W,H)*.65);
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
          const cx=W/2+b.dx*(310+b.k*165)*u,cy=y-(550+420*b.r)*u+1550*u*u;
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

  function reticle(t,g,v){
    if(isWin(g))return;
    c.save();c.translate(W/2,H/2);
    const hot=v.aim>=0,impact=Math.max(0,1-(t-v.pickAt)/.19);
    const radius=(hot?10:7)+(v.reduced?0:impact*5);
    c.globalAlpha=hot?1:.84;
    c.beginPath();c.arc(0,0,radius,0,TAU);
    c.lineWidth=5;c.strokeStyle='#021325b8';c.stroke();
    c.lineWidth=hot?2.45:1.75;c.strokeStyle='#fffff3';c.stroke();
    c.beginPath();c.arc(0,0,1.95,0,TAU);
    c.lineWidth=1.5;c.strokeStyle='#022232';c.stroke();c.fillStyle='#fffee6';c.fill();
    c.restore();
  }
  function draw(view,t,g,v,mode){
    c.clearRect(0,0,W,H);
    if(view==='intro'||view==='title'){
      c.fillStyle=shade;c.fillRect(0,0,W,H);
      if(view==='title'){
        c.fillStyle=foot;c.fillRect(0,H*.68,W,H*.32);
        const turn=(t+2.35)%3.88;
        if(turn<.86&&!v.reduced&&H>W)flash(W*.724,H*.158,14*sin(turn/.86*PI),turn*1.38);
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

        c.globalAlpha=.6;c.fillStyle=shade;c.fillRect(0,0,W,H);c.globalAlpha=1;
        reticle(t,g,v);
      }
      ageFX(t);
    }
  }
  return {resize,reset,start,draw};
};
})();
