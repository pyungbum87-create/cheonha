// 북·함성·칼 소리를 코드로 만든다. (소리 파일 없음)
export class SoundPlayer{
  #c=null;#roar=null;on=true;
  unlock(){if(this.#c){this.#c.resume?.();return;}try{const A=window.AudioContext||window.webkitAudioContext;const c=this.#c=new A();this.out=c.createGain();this.out.gain.value=.5;this.out.connect(c.destination);
    const b=this.noise=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const mk=(f,q)=>{const s=c.createBufferSource(),g=c.createGain(),l=c.createBiquadFilter();s.buffer=b;s.loop=true;l.type='bandpass';l.frequency.value=f;l.Q.value=q;g.gain.value=0;s.connect(l).connect(g).connect(this.out);s.start();return g;};this.#roar=mk(520,1.3);this.hoof=mk(90,1.1);}catch(e){this.#c=null;}}
  toggle(){this.on=!this.on;if(this.out)this.out.gain.value=this.on?.5:0;return this.on;}
  crowd(fight,run){if(!this.#c)return;const t=this.#c.currentTime,w=.8+Math.sin(t*2.3)*.2;this.#roar.gain.setTargetAtTime(fight*.22*w,t,.4);this.hoof.gain.setTargetAtTime(run*.7*(.7+.3*Math.abs(Math.sin(t*9))),t,.15);}
  drum(v=1,when=0){if(!this.#c)return;const c=this.#c,t=c.currentTime+when,o=c.createOscillator(),g=c.createGain();o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(42,t+.25);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+.6);o.connect(g).connect(this.out);o.start(t);o.stop(t+.65);}
  drums(){[0,.32,.5,.95].forEach((w,i)=>this.drum(.9-i*.1,w));}
  hit(f,q,v,d){if(!this.#c)return;const c=this.#c,t=c.currentTime,s=c.createBufferSource(),l=c.createBiquadFilter(),g=c.createGain();s.buffer=this.noise;l.type='bandpass';l.frequency.value=f*(.9+Math.random()*.2);l.Q.value=q;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(l).connect(g).connect(this.out);s.start(t,Math.random());s.stop(t+d);}
  slash(){this.hit(1400,.8,.5,.18);} clash(){this.hit(3400,9,1.4,.3);this.hit(300,1,.7,.15);} arrows(){this.hit(2300,1.5,.12,.9);}
}
