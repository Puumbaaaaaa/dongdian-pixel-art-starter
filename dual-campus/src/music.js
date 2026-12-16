// 旧版 dongdiangu/audio-engine.js 的原曲、和弦和音色。仅在用户手势后启动。
export function music(){
  const key='dongdiangu_audio_muted_v1',button=document.getElementById('sound');
  let ctx,masterFilter,volume,timer,barIdx=0,muted=false,started=false;
  let rainGain,lastRain=-1,noise,steps=0,nextBird=0,quiet=false;
  try{muted=localStorage.getItem(key)==='1'}catch{}
  // Soft felt-piano / celesta pluck with gentle attack & natural tail
  function playWarmTone(freq, dur, vol = 0.06, delay = 0) {
    if (muted || !freq) return;
    const ac = ctx;
    if (!ac || !masterFilter) return;
    const t0 = ac.currentTime + delay;

    const osc1 = ac.createOscillator();
    const osc2 = ac.createOscillator();
    const gain = ac.createGain();
    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, t0);
    osc2.frequency.setValueAtTime(freq * 2, t0); // subtle warm overtone

    const subGain = ac.createGain();
    subGain.gain.value = 0.16;

    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    osc1.connect(gain);
    osc2.connect(subGain);
    subGain.connect(gain);
    gain.connect(masterFilter);

    osc1.start(t0);
    osc2.start(t0);
    osc1.stop(t0 + dur + 0.05);
    osc2.stop(t0 + dur + 0.05);
  }

  // Cozy 3/4 Winter Waltz chord progression (inspired by gentle Stardew winter celesta)
  // Cmaj7 -> Am7 -> Fmaj7 -> G6
  const WALTZ_BARS = [
    { bass: 130.81, chord: [261.63, 329.63, 392.00], mel: [523.25, 659.25, 783.99] },
    { bass: 130.81, chord: [261.63, 329.63, 392.00], mel: [783.99, 659.25, 0] },
    { bass: 110.00, chord: [220.00, 261.63, 329.63], mel: [659.25, 587.33, 523.25] },
    { bass: 110.00, chord: [220.00, 261.63, 329.63], mel: [440.00, 0,      523.25] },
    { bass: 174.61, chord: [261.63, 329.63, 349.23], mel: [587.33, 659.25, 523.25] },
    { bass: 174.61, chord: [261.63, 329.63, 349.23], mel: [440.00, 523.25, 0] },
    { bass: 196.00, chord: [246.94, 293.66, 392.00], mel: [587.33, 523.25, 493.88] },
    { bass: 196.00, chord: [246.94, 293.66, 392.00], mel: [392.00, 0,      0] },
  ];

  function playWaltzBar() {
    if (muted || !ctx || ctx.state !== 'running') return;
    const bar = WALTZ_BARS[barIdx % WALTZ_BARS.length];
    masterFilter.frequency.setTargetAtTime(quiet?800:1350,ctx.currentTime,.4);
    barIdx++;
    const beat = 0.52; // slow, relaxing 3/4 waltz tempo
    // Beat 1: warm soft bass
    playWarmTone(bar.bass, beat * 2.6, 0.055, 0);
    // Beat 2 & 3: gentle felt-piano accompaniment chord
    bar.chord.forEach((f) => {
      playWarmTone(f, beat * 1.1, 0.022, beat);
      playWarmTone(f, beat * 1.0, 0.018, beat * 2);
    });
    // Soft celesta melody notes
    bar.mel.forEach((f, i) => {
      if (f&&(!quiet||i!==1)) playWarmTone(quiet?f/2:f, beat * 1.45, quiet?.028:.042, beat * i);
    });
  }


  const levelSlider=document.getElementById('loudness');
  const master=()=>Number(levelSlider.value)/100;
  levelSlider.addEventListener('input',()=>{
    if(started&&ctx)volume.gain.setTargetAtTime(master(),ctx.currentTime,.02);
  });
  function sync(){
    button.dataset.state=muted?'off':started?'playing':'ready';
    button.title=muted||!started?'播放旧版东电谷音乐':'音乐静音';
    button.setAttribute('aria-label',button.title);
    button.setAttribute('aria-pressed',String(!muted&&started))
  }
  function stop(){
    clearInterval(timer);timer=null;
    if(ctx)volume.gain.setTargetAtTime(0,ctx.currentTime,.014);
    started=false;sync()
  }
  async function start(){
    if(muted||document.hidden||started)return;
    try{
      if(!ctx){
        ctx=new (window.AudioContext||window.webkitAudioContext)();
        masterFilter=ctx.createBiquadFilter();masterFilter.type='lowpass';
        masterFilter.frequency.value=1350;masterFilter.Q.value=.7;
        volume=ctx.createGain();masterFilter.connect(volume);volume.connect(ctx.destination)
        const hiss=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate);
        const data=hiss.getChannelData(0);
        for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
        const rain=ctx.createBufferSource(),band=ctx.createBiquadFilter();
        rain.buffer=hiss;rain.loop=true;band.type='lowpass';band.frequency.value=3900;
        rainGain=ctx.createGain();rainGain.gain.value=0;
        rain.connect(band);band.connect(rainGain);rainGain.connect(volume);rain.start();
        noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.12),ctx.sampleRate);
        const samples=noise.getChannelData(0);
        for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
      }
      await ctx.resume();
      if(muted||document.hidden||started)return;
      volume.gain.setTargetAtTime(master(),ctx.currentTime,.02);
      started=true;sync();playWaltzBar();timer=setInterval(playWaltzBar,1560)
    }catch{stop();button.title='当前浏览器无法播放音乐'}
  }
  button.onclick=()=>{
    muted=started;
    try{localStorage.setItem(key,muted?'1':'0')}catch{}
    if(muted)stop();else start()
  };
  const unlock=e=>{if(!e.target.closest?.('#sound')&&!muted&&!started)start()};
  window.addEventListener('pointerdown',unlock,true);window.addEventListener('keydown',unlock,true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else if(ctx)start()});
  sync();
  function cue(notes){
    if(started)notes.forEach((v,i)=>playWarmTone(v,.39,.042,.095*i))
  }
  function ambience(distance,mode,zone,passage,running,wx){
    quiet=mode==='night'||mode==='snow';
    if(!started||muted)return;
    const now=ctx.currentTime;
    const level=wx.rain*(passage?.017:.073);
    if(level!==lastRain){rainGain.gain.setTargetAtTime(level,now,.11);lastRain=level}
    if(wx.step){
      const drop=ctx.createBufferSource(),band=ctx.createBiquadFilter(),gain=ctx.createGain();
      drop.buffer=noise;band.type='bandpass';band.Q.value=1.2;
      band.frequency.setValueAtTime(1100,now);band.frequency.exponentialRampToValueAtTime(5200,now+.105);
      gain.gain.setValueAtTime(running?.21:.15,now);gain.gain.exponentialRampToValueAtTime(.001,now+.115);
      drop.connect(band);band.connect(gain);gain.connect(volume);drop.start()
    }
    steps+=distance;
    const step=running?36:28;
    if(steps>=step){
      steps%=step;
      const src=ctx.createBufferSource(),bp=ctx.createBiquadFilter(),g=ctx.createGain();
      src.buffer=noise;src.playbackRate.value=.88+Math.random()*.23;
      bp.type='bandpass';bp.frequency.value=mode==='snow'?1700:passage?490:zone.includes('track')?330:820;
      g.gain.setValueAtTime(running?.049:.032,now);g.gain.exponentialRampToValueAtTime(.0001,now+.095);
      src.connect(bp);bp.connect(g);g.connect(volume);src.start()
    }
    if(wx.rain>.3||now<nextBird||passage||mode==='snow')return;
    const pond=['xin-garden','xiyuan','triangle','ting','suyuan'].includes(zone);
    nextBird=now+(pond?3:8)+Math.random()*5;
    const pitch=(mode==='night'?3250:1900)+Math.random()*400;
    for(let i=0;i<(pond?3:2);i++){
      const o=ctx.createOscillator(),g=ctx.createGain(),t=now+i*.16;
      o.frequency.setValueAtTime(pitch-i*100,t);
      o.frequency.exponentialRampToValueAtTime(pitch*(quiet?1.03:1.38),t+.05);
      o.frequency.exponentialRampToValueAtTime(pitch*.91,t+.108);
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(quiet?.003:pond?.009:.005,t+.025);
      g.gain.exponentialRampToValueAtTime(.0001,t+.12);
      o.connect(g);g.connect(volume);o.start(t);o.stop(t+.13)
    }
  }
  function splash(){
    if(!started||muted)return;
    const t=ctx.currentTime;
    for(let i=0;i<4;i++){
      const src=ctx.createBufferSource(),g=ctx.createGain(),filter=ctx.createBiquadFilter(),a=t+.043*i;
      src.buffer=noise;src.playbackRate.value=.58+i*.27;
      filter.type='bandpass';filter.frequency.setValueAtTime(720+i*560,a);
      filter.frequency.exponentialRampToValueAtTime(4800,a+.13);
      g.gain.setValueAtTime(.09/(1+.45*i),a);g.gain.exponentialRampToValueAtTime(.001,a+.18);
      src.connect(filter);filter.connect(g);g.connect(volume);src.start(a)
    }
  }
  return {cue,ambience,splash}
}
