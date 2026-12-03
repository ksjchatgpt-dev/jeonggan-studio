// JEONGGAN STUDIO v0.4: real recorded samples, no synthesized fallback.
class SampleEngine {
  constructor(){this.context=null;this.bank=null;this.buffers=new Map();this.voices=new Set();this.ready=false;this.track={melody:.85,drums:.5};}
  setBank(bank){
    if(!bank||!Array.isArray(bank.melody)||!Array.isArray(bank.drums))throw Error('잘못된 라이브러리 형식');
    const all=[...bank.melody,...bank.drums], ids=new Set(all.map(s=>s.id));
    const expected=[...Array.from({length:12},(_,i)=>'g'+(i+1)),...Array.from({length:6},(_,i)=>'j'+(i+1))].flatMap(i=>['strong','medium','soft'].map(l=>i+'-'+l));
    if(expected.some(id=>!ids.has(id))||all.some(s=>typeof s.data!=='string'||!s.data.length)||ids.size!==all.length)throw Error('필요한 54개 음원이 누락되었거나 중복되었습니다.');
    this.stopAll();this.bank=bank;this.buffers.clear();this.ready=false;this.pending=null;
  }
  async unlock(){
    if(!this.bank)throw Error('음원 라이브러리가 필요합니다.');
    if(!this.context){const C=window.AudioContext||window.webkitAudioContext;if(!C)throw Error('이 브라우저는 Web Audio를 지원하지 않습니다.');this.context=new C();const compressor=this.context.createDynamicsCompressor();compressor.threshold.value=-9;compressor.ratio.value=5;compressor.connect(this.context.destination);this.out={};for(const k of ['melody','drums']){const gain=this.context.createGain();gain.gain.value=this.track[k];gain.connect(compressor);this.out[k]=gain;}}
    await this.context.resume();
    if(this.ready)return;
    if(!this.pending){const source=this.bank;const task=Promise.all([...source.melody,...source.drums].map(async s=>{const raw=atob(s.data);const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));return [s.id,await this.context.decodeAudioData(bytes.buffer)];})).then(pairs=>{if(this.bank!==source)throw Error('라이브러리가 변경되었습니다. 다시 시도해 주세요.');this.buffers=new Map(pairs);this.ready=true;}).finally(()=>{if(this.bank===source)this.pending=null;});this.pending=task;}
    return this.pending;
  }
  volume(track,value){this.track[track]=value;if(this.out)this.out[track].gain.setTargetAtTime(value,this.context.currentTime,.015);}
  play(id,track,when){if(!this.ready)return;const buffer=this.buffers.get(id);if(!buffer)return;const ctx=this.context;const node=ctx.createBufferSource();node.buffer=buffer;node.connect(this.out[track]);this.voices.add(node);node.onended=()=>{this.voices.delete(node);node.disconnect();};node.start(Math.max(ctx.currentTime,when??ctx.currentTime));}
  stopAll(){for(const node of this.voices){try{node.stop();}catch(e){}}this.voices.clear();}
}
window.SampleEngine=SampleEngine;
