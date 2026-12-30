/* A tiny foley stage. Bursts, pitched resonators and the vault impulse response
   are synthesized locally on the first gesture. No samples or network audio. */
(function(){
'use strict';
window.createSound=function(log,offline=null){
  let scrubbing=false,ac,master,bus,reverb,noise,live=true,rnd=mulberry32(279),lastPick=-1;
  const panLimit=x=>Math.max(-1,Math.min(1,x));
  const active=new Set();
  function unlock(){
    const C=window.AudioContext||window.webkitAudioContext;
    if(!C)return;
    try{
      if(!ac){
        ac=offline||new C({latencyHint:'interactive'});
        const comp=ac.createDynamicsCompressor();
        comp.threshold.value=-16;comp.knee.value=12;comp.ratio.value=5;
        comp.attack.value=.004;comp.release.value=.13;
        master=ac.createGain();master.gain.value=live?.75:0;
        master.connect(comp);comp.connect(ac.destination);
        bus=ac.createGain();bus.connect(master);
        const ir=ac.createBuffer(2,Math.floor(ac.sampleRate*.78),ac.sampleRate);
        for(let j=0;j<2;j++){
          const a=ir.getChannelData(j);
          for(let i=0;i<a.length;i++)a[i]=(2*rnd()-1)*Math.pow(1-i/a.length,3)*(i>ac.sampleRate*.031?1:.024);
        }
        const conv=ac.createConvolver();conv.buffer=ir;
        reverb=ac.createGain();reverb.gain.value=.27;
        bus.connect(conv);conv.connect(reverb);reverb.connect(master);
        noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
        const a=noise.getChannelData(0);
        for(let j=0;j<a.length;j++)a[j]=rnd()*2-1;
      }
      if(!offline&&(ac.state==='suspended'||ac.state==='interrupted'))ac.resume().catch(()=>{});
    }catch(err){console.warn('WebAudio',err);}
  }
  function output(node,t,d,volume,attack=.003,pan=0){
    const env=ac.createGain();
    env.gain.setValueAtTime(.00001,t);
    env.gain.exponentialRampToValueAtTime(Math.max(.00002,volume),t+attack);
    env.gain.exponentialRampToValueAtTime(.00001,t+d);
    node.connect(env);
    if(pan&&ac.createStereoPanner){
      const p=ac.createStereoPanner();p.pan.value=panLimit(pan);
      env.connect(p);p.connect(bus);
    }else env.connect(bus);
  }
  function track(source,t,d){
    active.add(source);
    source.onended=()=>{active.delete(source);source.disconnect();};
    source.start(t);source.stop(t+d+.016);
  }
  function osc(t,f,final,d,volume,wave='sine',attack=.003,pan=0){
    const n=ac.createOscillator();n.type=wave;
    n.frequency.setValueAtTime(f,t);n.frequency.exponentialRampToValueAtTime(final,t+d);
    output(n,t,d,volume,attack,pan);track(n,t,d);
  }
  function air(t,f,end,d,volume,Q=.72,attack=.012,pan=0,mode='bandpass'){
    const n=ac.createBufferSource(),bp=ac.createBiquadFilter();n.buffer=noise;n.loop=d>.98;
    bp.type=mode;bp.Q.value=Q;bp.frequency.setValueAtTime(f,t);bp.frequency.exponentialRampToValueAtTime(end,t+d);
    n.playbackRate.value=.83+.27*rnd();
    n.connect(bp);output(bp,t,d,volume,attack,pan);track(n,t,d);
  }
  // Two close, slightly detuned body modes plus a short irregular rim transient.
  function ping(t,f,amp=1,p=0){
    if(!offline&&active.size>105)return;
    const ring=.93+rnd()*.38;
    const notes=[[1,.39,.072],[1.016,.26,.033],[2.43,.165,.048],[3.77,.102,.018]];
    for(const [rel,d,a] of notes)osc(t,rel*f,rel*f*.996,d*ring,amp*a,'sine',.0013,p);
    air(t,5670,1630,.087,.134*amp,.92,.001,p);
  }
  function knock(t,f,s=1){
    osc(t,f,f*.35,.206,.17*s,'sine',.002);
    osc(t,f*.71,f*.38,.116,.13*s,'triangle');
    air(t,615,160,.12,.19*s,.9,.002);
  }
  function chime(t,f,vol=1,pan=0){
    osc(t,f,f*1.001,1.28,.074*vol,'sine',.008,pan);
    osc(t+.005,f*2.013,f*2.011,.68,.039*vol,'sine',.005,pan);
    osc(t,f*3.06,f*3,.127,.013*vol,'sine',.004,pan);
  }
  function rain(t,count,d,amp){
    for(let i=0;i<count;i++){
      const u=(i+rnd())/count;
      ping(t+u*d,840+1160*rnd(),(1-u*.58)*amp,rnd()*1.64-.82);
    }
  }
  // Original short orchestral cue. Each voicing belongs to an action rather
  // than an audio timeline, so skipping the film also cuts cleanly on iOS.
  const partials={
    horn:[0,1,.71,.37,.26,.136,.092,.057,.036,.023,.012,.007],
    pizz:[0,1,.43,.324,.12,.028,.061,.084,.013,.028,.012,.018,.02],
    reed:[0,1,.136,.52,.021,.143,.014,.041,.013,.005],
    bow:[0,1,.49,.316,.171,.189,.174,.075,.105,.07,.08,.063,.071,.037,.054,.03,.021]
  };
  const waves={};
  function voice(t,note,d,amp,instrument,pan=0){
    const freq=440*2**((note-69)/12);
    if(!waves[instrument]){
      const harm=partials[instrument];
      waves[instrument]=ac.createPeriodicWave(new Float32Array(harm.length),new Float32Array(harm));
    }
    const parts=instrument==='bow'?2:1;
    const onset={bow:.138,horn:.053,reed:.021,pizz:.004}[instrument];
    const a=Math.min(onset,d*.25);
    for(let i=0;i<parts;i++){
      const n=ac.createOscillator(),env=ac.createGain(),filter=ac.createBiquadFilter();
      n.setPeriodicWave(waves[instrument]);
      n.frequency.value=freq*(parts>1?(i?.9968:1.0032):1);
      const short=instrument==='pizz';
      n.detune.setValueAtTime(short?22:instrument==='horn'?-31:-4,t);
      n.detune.linearRampToValueAtTime(0,t+a*1.7);
      n.detune.linearRampToValueAtTime(short?-7:4,t+d);
      filter.type='lowpass';filter.Q.value=.52;
      filter.frequency.setValueAtTime(freq*(short?8:2.6),t);
      filter.frequency.exponentialRampToValueAtTime(freq*(instrument==='bow'?7.1:5),t+a);
      filter.frequency.exponentialRampToValueAtTime(freq*(short?1.12:2.42),t+d);
      const gain=amp/Math.sqrt(parts);
      env.gain.setValueAtTime(.00001,t);
      env.gain.linearRampToValueAtTime(gain,t+a);
      if(!short)env.gain.linearRampToValueAtTime(gain*.76,t+d*.65);
      env.gain.exponentialRampToValueAtTime(.00008,t+d);
      n.connect(filter);filter.connect(env);
      if(ac.createStereoPanner){
        const p=ac.createStereoPanner();p.pan.value=panLimit(pan+(parts===2?(i?.32:-.32):0));
        env.connect(p);p.connect(bus);
      }else env.connect(bus);
      track(n,t,d);
    }
  }
  function section(t,notes,d,gain,instrument){
    notes.forEach((v,i)=>voice(t+i*.005,v,d,gain*(i?1:1.21),instrument,(i/notes.length-.46)*.74));
  }
  function score(t,key,stroke){
    const pluck=(offset,note,level=.115,side=0)=>voice(t+offset,note,.44,level,'pizz',side);
    switch(key){
    case 'diveReady':
      section(t,[45,52,59,64],.61,.045,'bow');
      pluck(0,45,.22);pluck(.187,59,.13,-.29);pluck(.327,64,.1,.26);
      break;
    case 'spring':
      section(t,[38,45,54,61],.8,.071,'horn');
      section(t+.068,[64,69,76],1.02,.049,'bow');
      pluck(.13,71,.091,-.44);pluck(.212,76,.088,.26);pluck(.282,78,.073,.51);
      break;
    case 'hang':
      section(t,[59,66,73,78],.761,.046,'bow');
      voice(t+.045,82,.61,.039,'reed',.12);break;
    case 'swoop':
      pluck(.021,74,.089,-.24);pluck(.134,66,.125);pluck(.234,57,.16,.12);break;
    case 'splash':
      section(t,[35,42,50],.782,.092,'horn');break;
    case 'surface':
      pluck(0,43,.219);section(t+.082,[59,66,71],.386,.052,'reed');
      pluck(.308,74,.095,.35);break;
    case 'swim':{
      const k=stroke||0,bass=[43,40,45][k],chord=[[54,59,62],[55,59,66],[55,61,64]][k];
      pluck(0,bass,.182,-.22);
      section(t+.09,chord,.303,.052,'reed');
      if(k<2){
        pluck(.347,bass+12,.14,.12);pluck(.49,chord[2]+12,.087,-.31);
        section(t+.635,chord,.236,.04,'horn');
      }
      break;
    }
    case 'toss':
      section(t,[42,52,59,64],.64,.045,'bow');pluck(.011,54,.164);
      pluck(.092,61,.132,.16);pluck(.179,71,.12,-.36);break;
    case 'match':
      section(t+.31,[38,45,57,61,66],.64,.063,'horn');
      section(t+.382,[69,76,78],.87,.043,'bow');break;
    case 'prize':
      section(t,[43,50,59],.84,.077,'horn');section(t+.07,[62,71,76,81],1.37,.041,'bow');
      pluck(.304,79,.082,.41);break;
    }
  }
  function play(name,data={}){
    if(!ac||!live||ac.state==='closed')return;
    const t=ac.currentTime+.004+(offline?data.at||0:0),pan=data.pan||0;
    log('sound',name);
    if(scrubbing)return;
    score(t,name,data.stroke);
    switch(name){
    case 'tap':
      osc(t,505,812,.085,.066,'triangle');
      osc(t+.022,840,703,.098,.041);break;
    case 'diveReady':
      knock(t,146,1.4);
      air(t,120,1360,.7,.33,.84,.325);
      osc(t,175,89,.53,.133,'triangle',.11);
      osc(t+.055,350,196,.48,.07,'sine',.09);break;
    case 'spring':
      osc(t,126,673,.295,.178,'triangle',.009);
      osc(t+.037,238,630,.35,.052);
      air(t,145,2400,.68,.36,1.33,.16,-.18);
      air(t+.064,680,148,.49,.42,.71,.043);
      knock(t,196,.72);break;
    case 'hang':
      chime(t,987.77,.68,.26);chime(t+.072,1479.98,.49,-.12);
      air(t,3350,1670,.63,.091,1.2,.091);break;
    case 'swoop':
      air(t,3230,182,.669,.38,1.05,.34);
      osc(t,663,96,.592,.073,'sine',.11,-.18);
      osc(t+.014,310,64,.513,.06,'triangle',.105);break;
    case 'splash':
      knock(t,115,2.4);
      air(t,530,102,.715,.84,.55,.018);
      air(t+.025,4430,816,1.14,.36,1.21,.06);
      osc(t+.008,131,41,.86,.27);
      rain(t+.014,18,.89,.87);
      break;
    case 'surface':
      air(t,243,1626,.4,.32,.96,.08);
      osc(t,183,661,.194,.088,'sine',.03);
      rain(t+.064,7,.34,.47);break;
    case 'swim':
      air(t,940,380,.31,.26,1.12,.071,pan);
      rain(t+.066,4,.27,.39);break;
    case 'toss':
      air(t,308,2654,.437,.24,1,.072);
      rain(t+.03,11,.5,.5);
      chime(t+.17,880,.77);break;
    case 'match':
      air(t,278,2812,.58,.41,1.1,.19);
      osc(t,120,390,.47,.12,'triangle',.19);
      ping(t+.32,1082,1.1);break;
    case 'deal':
      knock(t,171,.72);rain(t,11,.409,.43);break;
    case 'grab': {
      const touch=t-lastPick;
      if(touch<.026)break;
      lastPick=t;
      const base=[1114,1407,852][data.type||0],n=data.n||1;
      const f=base*Math.pow(2,Math.min(n-1,15)/25);
      ping(t,f,.83,pan);
      osc(t,f*.24,f*.48,.139,.087,'sine',.003,pan);
      for(let j=1;j<Math.min(4,data.amount||1);j++)ping(t+j*.03,f*(1+j*.077),.59,pan);
      break;
    }
    case 'full':
      chime(t,889,.7,-.14);chime(t+.08,1333,.45,.2);break;
    case 'step':
      air(t,360+rnd()*80,132,.13,.073,1.08,.009,pan);
      if(data.coins){
        air(t+.013,2350,1408,.125,.032,1.26,.012,pan);
        ping(t+.024,736+rnd()*572,.12,pan);
        if(rnd()<.48)ping(t+.057,860+rnd()*648,.082,pan);
      }
      break;
    case 'slide':
      air(t+.07,1860,973,.38,.081,1.36,.114);
      for(let j=0;j<Math.min(5,data.n);j++)ping(t+.15+j*.033,780+rnd()*640,.2,rnd()-.5);
      break;
    case 'throw':
      air(t,381,2158,.304,.265,1.24,.058,pan);
      osc(t,265,607,.25,.067,'sine',.014,pan);break;
    case 'clink':
      ping(t,850+rnd()*460,.51,pan);
      osc(t,408,176,.087,.067,'triangle',.001,pan);break;
    case 'bank':
      knock(t,207,.91);
      chime(t,598+(data.type||0)*89,.88,pan);
      if(data.n>=7)chime(t+.065,1196+(data.type||0)*178,.52,pan);break;
    case 'wrong':
      osc(t,284,141,.161,.121,'triangle');osc(t+.103,195,114,.18,.083,'triangle');break;
    case 'undo':
      air(t,2100,300,.22,.174,.79,.05);
      osc(t,718,372,.14,.088,'sine',.01);break;
    case 'seal':
      knock(t,151,1.46);knock(t+.065,387,.74);
      chime(t+.072,[988,1175,1319][data.type],.85,pan);
      break;
    case 'lock':
      knock(t,158,1.49);
      for(let i=0;i<5;i++)knock(t+.08*i,320+i*43,.45);
      air(t+.06,240,2898,.8,.44,1,.29);
      break;
    case 'prize':
      knock(t,150,1.41);
      for(const [i,f] of [392,493.88,587.33,783.99,1174.66].entries())chime(t+.059*i,f,.95,i*.16-.32);
      rain(t+.187,12,.87,.45);break;
    }
  }
  function stop(){
    if(!ac)return;
    for(const s of active){try{s.stop(ac.currentTime+.004);}catch{}}
    active.clear();
  }
  function mute(off){
    live=!off;
    if(master)master.gain.setTargetAtTime(live?.75:0,ac.currentTime,.015);
    if(off)stop();
  }
  function suspend(){if(ac&&ac.state==='running')ac.suspend().catch(()=>{});}
  return {unlock,play,mute,stop,suspend,scrub(value){scrubbing=value;},status:()=>({state:ac?.state||'locked',enabled:live,voices:active.size})};
};
})();
