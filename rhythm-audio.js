// v1.0.4: shared onset-aware audio timing. Analysis of the 258 published samples.
// Offsets for compound janggu attacks in the published bank (seconds, before transient).
const DRUM_COMPOUND={
 'j2-strong':[.044,.137], 'j2-medium':[.044,.185], 'j2-soft':[.042,.132],
 'j4-strong':[.042,.433,.722,.977,1.197,1.406],
 'j4-medium':[.042,.504,.783,1.048,1.326,1.549,1.769],
 'j4-soft':[.042,.355,.615,.880,1.126,1.348,1.530]
};
const TIMING_CACHE=new WeakMap();
const DRUM_MIX_BOOST=1.25;
function mixGain(kind,volume){return volume*(kind==='drums'?DRUM_MIX_BOOST:1);}
function onsetOffset(buffer){
 if(!buffer||typeof buffer.getChannelData!=='function')return 0;
 if(TIMING_CACHE.has(buffer))return TIMING_CACHE.get(buffer);
 const rate=buffer.sampleRate,hop=Math.max(1,Math.round(rate*.001)),ch=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i)),count=Math.floor(buffer.length/hop);
 const env=new Float32Array(count);let peak=0;
 for(let k=0;k<count;k++){let power=0;for(const a of ch)for(let i=k*hop;i<(k+1)*hop;i++)power+=a[i]*a[i];const v=Math.sqrt(power/(hop*ch.length));env[k]=v;if(v>peak)peak=v;}
 const threshold=Math.max(peak*.025,1e-5);let onset=0;
 for(let k=0;k<count;k++){if(env[k]<threshold)continue;let n=0;for(let j=k;j<Math.min(k+5,count);j++)if(env[j]>=threshold)n++;if(n>=3){onset=k*hop/rate;break;}}
 const offset=Math.max(0,onset-.004);TIMING_CACHE.set(buffer,offset);return offset;
}
function eventSlices(id,kind,buffer,duration=0,unit=0,available=Infinity){
 const dur=buffer.duration,first=onsetOffset(buffer),left=Math.max(0,dur-first);
 if(kind==='drums'){
  const span=Math.min(available,Math.max(.001,unit||60/82/3)*(id.startsWith('j4-')?2:1)),compound=DRUM_COMPOUND[id];
  // Even single-hit samples are onset aligned. Residual decay is not a new attack.
  const bass=id.startsWith('j1-')||id.startsWith('j3-')?1.12:1;
  if(compound&&compound.length>1&&compound.every(o=>o<dur)&&span>0){
   const offsets=[first,...compound.slice(1)];
   if(id.startsWith('j2-')){
    const gap=Math.min(.035,span*.25);
    return [{delay:0,offset:first,length:Math.max(0,Math.min(gap,offsets[1]-first-.004,left)),fade:true,gain:1},{delay:gap,offset:offsets[1],length:Math.min(span-gap,dur-offsets[1]),fade:true,gain:1}];
   }
   // Keep all identifiable roll attacks, including the quieter late ones. Preserve relative spacing.
   const sourceSpan=offsets[offsets.length-1]-first+(offsets[offsets.length-1]-offsets[offsets.length-2]);
   const times=offsets.map(o=>(o-first)/sourceSpan*span);
   return offsets.map((offset,k)=>({delay:times[k],offset,length:Math.max(0,Math.min((times[k+1]??span)-times[k],(offsets[k+1]??dur)-offset,dur-offset)),fade:true,gain:1}));
  }
  const maxTail=id.startsWith('j1-')||id.startsWith('j3-')?.85:.38;
  return [{delay:0,offset:first,length:Math.min(left,maxTail,compound?span:Infinity),fade:true,gain:bass}];
 }
 // Repeated plucks and rolled ornaments may contain later attacks. Do not let those attacks
 // escape into the next onset or section. Other notes keep natural ringing unless explicitly gated.
 const multi=/-repeat$|-roll$/.test(id),limit=Math.min(duration>0?duration:Infinity,multi?available:Infinity);
 const length=Math.min(left,limit);
 return [{delay:0,offset:first,length,fade:length<left,gain:1}];
}
function scheduleSlice(ctx,out,buffer,at,slice,volume,onVoice){
 if(slice.length<=0)return;
 const node=ctx.createBufferSource(),gain=ctx.createGain(),time=at+slice.delay;
 node.buffer=buffer;node.connect(gain);gain.connect(out);
 const v=Math.max(0,Math.min(1,volume))*(slice.gain||1);gain.gain.setValueAtTime(v,time);
 if(slice.fade){const end=time+slice.length;gain.gain.setValueAtTime(v,Math.max(time,end-Math.min(.025,slice.length*.22)));gain.gain.linearRampToValueAtTime(0,end);}
 node.onended=()=>{node.disconnect();gain.disconnect();};if(onVoice)onVoice(node,gain);
 node.start(time,slice.offset,slice.length);return node;
}
// Advance on the audio clock only. A timer underrun must not shift the entire rhythm or
// dispatch a burst of late notes. Report the failure and stop instead.
function transportLate(next,now){return next<now+.004;}
