// v0.9 project snapshots, local persistence and bounded edit history.
const PROJECT_KEY='jeonggan-studio-project-v09', LEGACY_KEY='jeonggan-studio-draft-v08';
let past=[],future=[],lastSnapshot=null,lastKey='',restoringProject=false,storageFailed=false;
const HISTORY_LIMIT=60;
function snapshot(){
 syncClip();
 return {format:'jeonggan-studio',version:2,tori:selectedTori,title:$('project-title').value.trim().slice(0,80)||'나의 국악 곡',tracks:tracks.map(t=>({...t})),clips:clips.map(c=>({id:c.id,preset:c.preset[0],variant:c.variant,tempo:c.tempo,notes:[...c.notes].map(([id,map])=>[id,[...map].sort((a,b)=>a[0]-b[0]).map(([s,n])=>[s,n.id.startsWith('g')?{id:n.id,level:n.level,technique:n.technique||'basic',duration:n.duration||0}:{id:n.id,level:n.level}])])})),activeClip,activeTracks:{...activeTracks},nextClip,nextTrack,mix:{melody:Number($('mel-volume').value)/100,drums:Number($('drum-volume').value)/100},view:{reference:$('score-reference').value,label:$('score-label').value,direction:$('score-direction').value,mode:$('score-view').value,range:$('range').value}};
}
function historyKey(obj){return JSON.stringify([obj.title,obj.tracks,obj.clips,obj.mix,obj.tori||'free']);}
function historyControls(){$('undo').disabled=!past.length;$('redo').disabled=!future.length;}
function saveDraft(){
 if(!projectReady||!clips.length||restoringProject)return;
 const obj=snapshot(),key=historyKey(obj);
 if(lastSnapshot&&key!==lastKey){past.push(lastSnapshot);if(past.length>HISTORY_LIMIT)past.shift();future=[];}
 lastSnapshot=obj;lastKey=key;historyControls();
 try{localStorage.setItem(PROJECT_KEY,JSON.stringify(obj));storageFailed=false;$('save-status').textContent='이 브라우저에 자동 저장됨';}
 catch(e){storageFailed=true;$('save-status').textContent='자동 저장 실패 · JSON으로 저장하세요';}
}
function checkProject(obj){
 const bad=msg=>{throw Error(msg);};
 if(!obj||!(obj.version===1||obj.version===2&&obj.format==='jeonggan-studio'))bad('지원하지 않는 프로젝트 형식');
 if(!Array.isArray(obj.tracks)||obj.tracks.length<2||obj.tracks.length>8||!Array.isArray(obj.clips)||!obj.clips.length||obj.clips.length>32)bad('트랙 또는 구간 개수 오류');
 const ids=new Set(),validTracks=obj.tracks.map(t=>{
  if(!t||typeof t.id!=='string'||!/^[a-z][0-9]{1,8}$/.test(t.id)||ids.has(t.id)||!['melody','drums'].includes(t.kind)||typeof t.name!=='string'||!Number.isFinite(t.volume)||t.volume<0||t.volume>1)bad('트랙 데이터 오류');ids.add(t.id);
  return {id:t.id,kind:t.kind,name:t.name.slice(0,28),volume:t.volume,mute:!!t.mute};
 });
 if(!validTracks.some(t=>t.kind==='melody')||!validTracks.some(t=>t.kind==='drums'))bad('가야금·장구 트랙이 각각 필요합니다.');
 const clipIds=new Set(),validClips=obj.clips.map(c=>{
  const p=c&&JANGDAN_PRESETS.find(p=>p[0]===c.preset);
  if(!p||typeof c.id!=='string'||!/^c[0-9]{1,8}$/.test(c.id)||clipIds.has(c.id)||!Number.isFinite(c.tempo)||c.tempo<40||c.tempo>160||!Array.isArray(c.notes)||!(c.variant==='base'||p[7].some(v=>v[0]===c.variant)))bad('구간 데이터 오류');
  clipIds.add(c.id);
  const maps=new Map(validTracks.map(t=>[t.id,new Map()])),seen=new Set();
  for(const pair of c.notes){
   if(!Array.isArray(pair)||pair.length!==2)bad('음 데이터 구조 오류');
   const [id,entries]=pair,t=validTracks.find(t=>t.id===id);
   if(!t||seen.has(id)||!Array.isArray(entries)||entries.length>clipSteps(p))bad('트랙별 음 데이터 오류');seen.add(id);
   for(const entry of entries){
    if(!Array.isArray(entry)||entry.length!==2)bad('음 구조 오류');
    const [s,n]=entry;
    if(!Number.isInteger(s)||s<0||s>=clipSteps(p)||maps.get(id).has(s)||!n||!['strong','medium','soft'].includes(n.level)||!(t.kind==='melody'?/^g(?:[1-9]|1[0-2])$/:/^j[1-6]$/).test(n.id))bad('음 위치 또는 음원 ID 오류');
    const note={id:n.id,level:n.level};
    if(t.kind==='melody'){note.technique=n.technique||'basic';note.duration=n.duration||0;if(!Object.hasOwn(TECHNIQUES,note.technique)||![0,1,2,3,4,6,8,12,24].includes(note.duration))bad('주법 또는 길이 오류');}
    maps.get(id).set(s,note);
   }
  }
  return {id:c.id,preset:p,variant:c.variant,tempo:c.tempo,notes:maps};
 });
 return {tracks:validTracks,clips:validClips};
}
function applySnapshot(obj){
 const v=checkProject(obj);halt();restoringProject=true;projectReady=false;
 try{
  selectedTori=validTori(obj.tori);tracks.splice(0,tracks.length,...v.tracks);clips=v.clips;activeClip=Math.max(0,Math.min(clips.length-1,Number.isInteger(obj.activeClip)?obj.activeClip:0));
  for(const kind of ['melody','drums'])activeTracks[kind]=tracks.find(t=>t.id===obj.activeTracks?.[kind]&&t.kind===kind)?.id||tracks.find(t=>t.kind===kind).id;
  nextClip=Math.max(1,...clips.map(c=>Number(c.id.slice(1))+1));nextTrack=Math.max(2,...tracks.map(t=>Number(t.id.slice(1))+1));
  $('project-title').value=typeof obj.title==='string'?(obj.title.trim().slice(0,80)||'나의 국악 곡'):'나의 국악 곡';
  for(const [kind,id,def] of [['melody','mel-volume',.85],['drums','drum-volume',.5]]){const n=obj.mix?.[kind],value=Number.isFinite(n)&&n>=0&&n<=1?n:def;$(id).value=String(Math.round(value*100));engine.volume(kind,value);}
  for(const [id,key,allowed,def] of [['score-reference','reference',['C','Eb'],'C'],['score-label','label',['hanja','hangul','string'],'hanja'],['score-direction','direction',['horizontal','vertical'],'horizontal'],['score-view','mode',['both','score','grid'],'grid'],['range','range',['5','12'],'5']])$(id).value=allowed.includes(obj.view?.[key])?obj.view[key]:def;
  switchClip(activeClip);projectReady=true;renderMixer();draw();
 }finally{projectReady=true;restoringProject=false;}
}
function restoreDraft(){
 let raw=null;
 try{raw=localStorage.getItem(PROJECT_KEY);}catch(e){}
 if(!raw){try{raw=sessionStorage.getItem(LEGACY_KEY);}catch(e){}}
 if(!raw)return;
 try{applySnapshot(JSON.parse(raw));message('저장된 프로젝트 복원');}catch(e){$('project-feedback').textContent='저장된 초안을 복원하지 못했습니다: '+e.message;}
}
function travelHistory(direction){
 if(!projectReady)return;const from=direction==='undo'?past:future,to=direction==='undo'?future:past;
 if(!from.length)return;const currentSnapshot=snapshot(),target=from.pop();to.push(currentSnapshot);if(to.length>HISTORY_LIMIT)to.shift();
 applySnapshot(target);lastSnapshot=snapshot();lastKey=historyKey(lastSnapshot);saveDraft();message(direction==='undo'?'실행 취소 완료':'다시 실행 완료');
}
function filename(suffix){return (snapshot().title.replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_').slice(0,70)||'jeonggan')+suffix;}
function downloadBlob(blob,name){const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
function exportProject(){downloadBlob(new Blob([JSON.stringify(snapshot(),null,2)],{type:'application/json'}),filename('.jeonggan.json'));$('project-feedback').textContent='프로젝트 파일 생성 완료';}
async function importProject(file){if(!file)return;try{if(file.size>5*1024*1024)throw Error('프로젝트 파일은 5 MB 이하만 지원합니다.');const obj=JSON.parse(await file.text());checkProject(obj);if(!confirm('현재 곡을 불러온 프로젝트로 바꿀까요? 실행 취소로 되돌릴 수 있습니다.'))return;saveDraft();applySnapshot(obj);saveDraft();$('project-feedback').textContent='프로젝트 불러오기 완료';}catch(e){$('project-feedback').textContent='불러오기 실패: '+e.message;}}
function initProject(){
 $('project-title').onchange=()=>{$('project-title').value=$('project-title').value.trim()||'나의 국악 곡';saveDraft();};
 $('undo').onclick=()=>travelHistory('undo');$('redo').onclick=()=>travelHistory('redo');
 $('save-project').onclick=exportProject;$('load-project').onchange=async e=>{try{await importProject(e.target.files[0]);}finally{e.target.value='';}};
 $('open-project').onclick=()=>showTab('project');
 document.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||e.altKey||e.target?.matches?.('input,textarea,select,[contenteditable=true]'))return;const k=e.key.toLowerCase();if(k==='z'||k==='y'){e.preventDefault();travelHistory(k==='y'||e.shiftKey?'redo':'undo');}});
 window.addEventListener('pagehide',saveDraft);historyControls();
}
