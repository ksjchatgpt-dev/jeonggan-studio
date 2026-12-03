// v0.9: offline audio mix and score image export; no server uploads.
function wavBlob(buffer){
 const ch=buffer.numberOfChannels,n=buffer.length,rate=buffer.sampleRate,bytes=n*ch*2,ab=new ArrayBuffer(44+bytes),v=new DataView(ab);
 const str=(at,s)=>{for(let i=0;i<s.length;i++)v.setUint8(at+i,s.charCodeAt(i));};
 str(0,'RIFF');v.setUint32(4,36+bytes,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,ch,true);v.setUint32(24,rate,true);v.setUint32(28,rate*ch*2,true);v.setUint16(32,ch*2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,bytes,true);
 const data=Array.from({length:ch},(_,i)=>buffer.getChannelData(i));
 let peak=0;for(const channel of data)for(let i=0;i<n;i++)peak=Math.max(peak,Math.abs(channel[i]));const gain=peak>0.99?.99/peak:1;
 let at=44;for(let i=0;i<n;i++)for(let c=0;c<ch;c++){const x=Math.max(-1,Math.min(1,data[c][i]*gain));v.setInt16(at,Math.round(x*(x<0?32768:32767)),true);at+=2;}
 return new Blob([ab],{type:'audio/wav'});
}
let exportingWav=false;
async function exportWav(){
 if(exportingWav)return;const feedback=$('export-feedback'),button=$('export-wav');
 if(!bankReady||ornamentLoading){feedback.textContent='음원 로딩이 완료된 뒤 다시 시도하세요.';return;}
 const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!Offline){feedback.textContent='이 브라우저는 WAV 렌더링을 지원하지 않습니다.';return;}
 const scope=$('export-scope').value,seq=buildPlan(scope),name=filename(scope==='clip'?'-구간.wav':'.wav'),mix={...engine.track},base=engine.bank,extras=engine.extras;
 const total=seq.reduce((a,e)=>a+e.unit,0);if(total>240){feedback.textContent='메모리 보호를 위해 한 번에 240초 이하만 WAV로 내보낼 수 있습니다. 선택 구간을 이용하세요.';return;}
 // Do not silently substitute a missing technique in exported audio.
 const chosen=scope==='clip'?[clips[activeClip]]:clips;
 for(const clip of chosen)for(const t of tracks.filter(t=>t.kind==='melody'&&!t.mute&&t.volume>0))for(const n of clip.notes.get(t.id).values())if(!canUse(n.id,n.level,n.technique||'basic')){feedback.textContent='사용한 시김새 음원이 누락되었습니다. 음원 탭에서 라이브러리를 다시 불러오세요.';return;}
 exportingWav=true;button.disabled=true;halt();$('phrase-player').pause();feedback.textContent='음원 디코딩 중…';
 try{
  await engine.prepare(seq.flatMap(e=>e.events.map(x=>x.id)));if(engine.bank!==base||engine.extras!==extras)throw Error('음원 라이브러리가 변경되었습니다.');
  const events=[];let time=0,end=total;for(const e of seq){for(const hit of e.events){const buffer=engine.buffers.get(hit.id);if(!buffer)throw Error('음원 없음: '+hit.id);const length=hit.duration>0?Math.min(hit.duration,buffer.duration):buffer.duration;events.push({...hit,buffer,time,length});end=Math.max(end,time+length);}time+=e.unit;}
  const rate=44100,ctx=new Offline(2,Math.max(1,Math.ceil((end+.1)*rate)),rate),comp=ctx.createDynamicsCompressor();comp.threshold.value=-9;comp.ratio.value=5;comp.connect(ctx.destination);
  const outs={};for(const kind of ['melody','drums']){const g=ctx.createGain();g.gain.value=mix[kind];g.connect(comp);outs[kind]=g;}
  for(const e of events){const node=ctx.createBufferSource(),g=ctx.createGain();node.buffer=e.buffer;g.gain.setValueAtTime(e.volume,e.time);node.connect(g);g.connect(outs[e.kind]);node.start(e.time);if(e.duration>0&&e.duration<e.buffer.duration){const stop=e.time+e.length;g.gain.setValueAtTime(e.volume,Math.max(e.time,stop-.025));g.gain.linearRampToValueAtTime(0,stop);node.stop(stop);}}
  feedback.textContent='WAV 렌더링 중…';const rendered=await ctx.startRendering();const blob=wavBlob(rendered);downloadBlob(blob,name);feedback.textContent='WAV 생성 완료 · '+(blob.size/1048576).toFixed(1)+' MB · 44.1 kHz / 16 bit / stereo';
 }catch(e){feedback.textContent='WAV 내보내기 실패: '+e.message;}finally{exportingWav=false;button.disabled=false;}
}
const xml=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[ch]));
function scoreImageModel(scope){
 const obj=snapshot(),chosen=scope==='clip'?[clips[activeClip]]:clips;
 const label=n=>{const y=yulFor(n,obj.view.reference);return obj.view.label==='string'?n+'번':obj.view.label==='hangul'?y.name:y.glyph;};
 const width=1260,cellW=43,left=180,margin=24;let y=100;const shapes=[];
 const rect=(x,y,w,h,fill,stroke='#b9b4a5',sw=1)=>shapes.push({type:'rect',x,y,w,h,fill,stroke,sw});
 const text=(x,y,value,size=14,fill='#28352f',anchor='start',weight=400)=>shapes.push({type:'text',x,y,value:String(value),size,fill,anchor,weight});
 text(margin,40,obj.title,26,'#24372f','start',700);text(margin,68,'JEONGGAN STUDIO · '+(scope==='clip'?'선택 구간':'전체 곡')+' · 황종 '+obj.view.reference+' 근사 표기 · 가로 발음 악보',13);
 for(const clip of chosen){
  const number=clips.indexOf(clip)+1,groups=clip.preset[2],variant=clip.preset[7].find(v=>v[0]===clip.variant);
  text(margin,y,'구간 '+number+' · '+clip.preset[1]+(variant?' / '+variant[1]:'')+' · '+clip.tempo+' BPM',17,'#24372f','start',700);y+=24;
  let pos=0;groups.forEach((count,i)=>{text(left+(pos+count/2)*cellW,y,(i+1)+'박',11,'#53665b','middle');pos+=count;});y+=9;
  for(const t of tracks){text(margin,y+27,t.name+(t.mute?' (음소거)':''),13,'#24372f','start',600);
   let step=0;for(const count of groups){const start=step;for(let j=0;j<count;j++,step++){
    const n=clip.notes.get(t.id).get(step),x=left+step*cellW,fill=n?(n.level==='strong'?'#e8d7aa':n.level==='soft'?'#edf0e7':'#d7e4d9'):'#faf8f1';
    rect(x,y,cellW,58,fill);const symbol=n?(t.kind==='melody'?label(Number(n.id.slice(1))):percussion.find(p=>p[0]===n.id)[1]):'·';
    text(x+cellW/2,y+22,symbol,symbol.length>4?9:symbol.length>2?11:17,'#26382f','middle',n?600:400);
    if(n){let details=levels[n.level];if(t.kind==='melody'){const tech=TECHNIQUES[n.technique||'basic'];if(tech.mark)details+=' '+tech.mark;if(n.duration)details+=' '+n.duration+'칸';}text(x+cellW/2,y+43,details,9,'#53665b','middle');}
   }rect(left+start*cellW,y,count*cellW,58,'none','#786b4a',1.8);}
   y+=62;
  }y+=25;
 }
 text(margin,y,'· = 새 발음 없음 | 주법 약호·길이는 작업실용 표시 | 전통 정간보의 완전한 기보가 아님',12);y+=20;text(margin,y,'음원 출처: 국립국악원 국악기 디지털 음원 · 공공누리 제1유형 · 강의자료: 한국음악의 이해 3–6주차',11);y+=24;
 return {width,height:y,shapes};
}
function svgScore(model){const {width,height,shapes}=model;return '<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'"><rect width="100%" height="100%" fill="#fffdf6"/><g font-family="Malgun Gothic, Noto Sans KR, sans-serif">'+shapes.map(s=>s.type==='rect'?'<rect x="'+s.x+'" y="'+s.y+'" width="'+s.w+'" height="'+s.h+'" fill="'+s.fill+'" stroke="'+s.stroke+'" stroke-width="'+s.sw+'"/>':'<text x="'+s.x+'" y="'+s.y+'" font-size="'+s.size+'" fill="'+s.fill+'" text-anchor="'+s.anchor+'" font-weight="'+s.weight+'">'+xml(s.value)+'</text>').join('')+'</g></svg>';}
function exportScoreSvg(){try{const scope=$('export-scope').value,model=scoreImageModel(scope);downloadBlob(new Blob([svgScore(model)],{type:'image/svg+xml;charset=utf-8'}),filename(scope==='clip'?'-구간-정간보.svg':'-정간보.svg'));$('export-feedback').textContent='정간보 SVG 이미지 생성 완료';}catch(e){$('export-feedback').textContent='이미지 생성 실패: '+e.message;}}
function exportScorePng(){try{const scope=$('export-scope').value,model=scoreImageModel(scope);if(model.height>8192){$('export-feedback').textContent='곡이 너무 길어 PNG로 저장할 수 없습니다. 전체 SVG 또는 선택 구간을 사용하세요.';return;}
 const canvas=document.createElement('canvas');canvas.width=model.width;canvas.height=model.height;const ctx=canvas.getContext('2d');if(!ctx)throw Error('캔버스 미지원');ctx.fillStyle='#fffdf6';ctx.fillRect(0,0,canvas.width,canvas.height);
 for(const s of model.shapes){if(s.type==='rect'){if(s.fill!=='none'){ctx.fillStyle=s.fill;ctx.fillRect(s.x,s.y,s.w,s.h);}ctx.strokeStyle=s.stroke;ctx.lineWidth=s.sw;ctx.strokeRect(s.x,s.y,s.w,s.h);}else{ctx.font=s.weight+' '+s.size+'px "Malgun Gothic","Noto Sans KR",sans-serif';ctx.fillStyle=s.fill;ctx.textAlign=s.anchor==='middle'?'center':'left';ctx.fillText(s.value,s.x,s.y);}}
 const name=filename(scope==='clip'?'-구간-정간보.png':'-정간보.png');canvas.toBlob(blob=>{if(blob){downloadBlob(blob,name);$('export-feedback').textContent='정간보 PNG 이미지 생성 완료';}else $('export-feedback').textContent='PNG 생성에 실패했습니다.';},'image/png');
 }catch(e){$('export-feedback').textContent='이미지 생성 실패: '+e.message;}}
function initExports(){$('export-wav').onclick=exportWav;$('export-svg').onclick=exportScoreSvg;$('export-png').onclick=exportScorePng;}
