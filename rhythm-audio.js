// v1.0.3: measured source offsets in the published sound-bank.json (seconds).
// Keep original attack waveforms at 1x; reschedule the individual recorded strokes.
// No claim of reproducing a traditional player's exact microtiming.
const DRUM_ATTACKS={
 'j1-strong':[.037], 'j1-medium':[.039], 'j1-soft':[.041],
 'j2-strong':[.041,.130], 'j2-medium':[.041,.185], 'j2-soft':[.041,.130],
 'j3-strong':[.041], 'j3-medium':[.041], 'j3-soft':[.041],
 'j4-strong':[.041,.436,.720,.980], 'j4-medium':[.041,.502,.782,1.058], 'j4-soft':[.050,.366,.626,.890],
 'j5-strong':[.035], 'j5-medium':[.037], 'j5-soft':[.041],
 'j6-strong':[.041], 'j6-medium':[.039], 'j6-soft':[.041]
};
function drumSlices(id,unit,bufferDuration,available=Infinity){
 const offsets=DRUM_ATTACKS[id];if(!offsets||!Number.isFinite(unit)||unit<=0||offsets.some(o=>o>=bufferDuration))return [{delay:0,offset:0,length:bufferDuration,fade:false}];
 const span=Math.min(available,unit*(id.startsWith('j4-')?2:1));
 if(id.startsWith('j4-')){
  const gap=span/4;return offsets.map((offset,k)=>({delay:k*gap,offset,length:Math.min(gap,bufferDuration-offset),fade:true}));
 }
 if(id.startsWith('j2-')){
  const gap=Math.min(.045,span*.28);
  return [{delay:0,offset:offsets[0],length:Math.min(gap,offsets[1]-offsets[0]-.004,bufferDuration-offsets[0]),fade:true},{delay:gap,offset:offsets[1],length:Math.min(Math.max(.01,span-gap),bufferDuration-offsets[1]),fade:true}];
 }
 return [{delay:0,offset:offsets[0],length:Math.min(1.2,bufferDuration-offsets[0]),fade:true}];
}
function eventSlices(id,kind,bufferDuration,duration=0,unit=0,available=Infinity){
 if(kind==='drums'&&unit>0)return drumSlices(id,unit,bufferDuration,available);
 return [{delay:0,offset:0,length:duration>0?Math.min(duration,bufferDuration):bufferDuration,fade:duration>0&&duration<bufferDuration}];
}
function scheduleSlice(ctx,out,buffer,at,slice,volume,onVoice){
 if(slice.length<=0)return;
 const node=ctx.createBufferSource(),gain=ctx.createGain(),time=at+slice.delay;
 node.buffer=buffer;node.connect(gain);gain.connect(out);
 const v=Math.max(0,Math.min(1,volume));gain.gain.setValueAtTime(v,time);
 if(slice.fade){const end=time+slice.length;gain.gain.setValueAtTime(v,Math.max(time,end-Math.min(.025,slice.length*.22)));gain.gain.linearRampToValueAtTime(0,end);}
 node.onended=()=>{node.disconnect();gain.disconnect();};if(onVoice)onVoice(node,gain);
 node.start(time,slice.offset,slice.length);
 return node;
}
