// v0.9, persistent projects and export
const $=id=>document.getElementById(id);
const engine=new SampleEngine();
const levels={strong:'강',medium:'중',soft:'약'};
const pitches=[99.6,134.8,147.7,200,222.2,268.2,296.3,338,400,448.6,539.3,592.6];
const percussion=[['j1','덩'],['j2','기덕'],['j3','쿵'],['j4','더러러러'],['j5','덕'],['j6','더']];
const state={melody:new Map(),drums:new Map()};
let current=JANGDAN_PRESETS[1], variantId='base',playing=false,starting=false,runId=0,timer=null,step=0,nextTime=0,head=-1,bankReady=false;
const visualTimers=new Set();
let selectedStep=null, ornamentMap=new Map(), ornamentLoad=0, previewVersion=0, ornamentLoading=true;
function selectedNote(){return selectedStep===null?null:state.melody.get(selectedStep)||null;}
function canUse(id,level,technique){return technique==='basic'||ornamentMap.has(sampleId({id,level,technique}));}
function refreshEditor(reset=false){
 const note=selectedNote(), level=$('note-level'), sel=$('note-tech');
 const prior=reset?(note?.technique||'basic'):(sel.value||note?.technique||'basic');
 if(reset&&note){level.value=note.level;$('note-duration').value=String(note.duration||0);}$('note-duration').disabled=!note;
 level.disabled=!note;sel.disabled=!note;
 sel.replaceChildren();
 for(const [key,t] of Object.entries(TECHNIQUES)){const option=new Option(t.name,key);option.disabled=!note?key!=='basic':!canUse(note.id,level.value,key);if(option.disabled&&key!=='basic')option.textContent=t.name+' (음원 없음)';sel.append(option);}
 sel.value=note&&canUse(note.id,level.value,prior)?prior:'basic';
 $('note-summary').textContent=note?pitchLabel(Number(note.id.slice(1)))+' · '+note.id.slice(1)+'번 녹음 · '+(beatOf(selectedStep).beat+1)+'박 '+(beatOf(selectedStep).sub+1)+'소박 · 현재 '+levels[note.level]+' / '+TECHNIQUES[note.technique||'basic'].name:'선율 격자에서 음을 선택하세요.';
 $('tech-description').textContent=TECHNIQUES[sel.value||'basic'].description;
 $('note-apply').disabled=!note;$('note-delete').disabled=!note;
 $('note-compare').disabled=!note||!bankReady;$('note-preview').disabled=!note||!bankReady;
}
function selectMelody(s){selectedStep=s;scoreCursor={track:'melody',step:s};refreshEditor(true);}
function resetSelection(){selectedStep=null;refreshEditor(true);}
function installOrnaments(bank){const map=validateOrnaments(bank);halt();engine.setExtras(map);ornamentMap=map;
 // Retain saved techniques even if a replacement sample library is incomplete.
 $('ornament-count').textContent='주법 음원 '+map.size+'개 연결';$('ornament-help').textContent='각 음을 선택해 강약과 주법을 적용하세요. 실제 녹음 길이는 그대로이며 짧은 간격에서는 소리가 겹칠 수 있습니다.';refreshEditor(true);draw();}
async function loadOrnaments(){const v=++ornamentLoad;try{const r=await fetch('./sigimsae-bank.json',{cache:'no-cache'});if(!r.ok)throw Error('아직 게시되지 않음');const bank=await r.json();if(v===ornamentLoad)installOrnaments(bank);}catch(e){if(v===ornamentLoad&&!ornamentMap.size){$('ornament-count').textContent='기본음 모드';$('ornament-help').textContent='시김새 파일을 불러오면 추가 주법이 활성화됩니다. 저장된 주법은 유지하고, 해당 음원이 없으면 기본음으로 재생합니다.';refreshEditor(true);}}finally{if(v===ornamentLoad){ornamentLoading=false;controls();}}}

function steps(){return current[2].reduce((a,b)=>a+b,0);}
function beatOf(s){let start=0;for(let i=0;i<current[2].length;i++){const n=current[2][i];if(s<start+n)return {beat:i,sub:s-start};start+=n;}return {beat:0,sub:0};}
function variant(){return current[7].find(v=>v[0]===variantId);}
function pattern(){return (variant()?.[3]||current[6]).split(' ');}
function meter(){const g=current[2];return new Set(g).size===1?g[0]+'소박 × '+g.length+'박':g.join('+')+'소박 · '+g.length+'박';}
function bpm(){return Math.min(160,Math.max(40,Number($('bpm').value)||90));}
function subbeatDuration(){return 60/bpm()/current[2][0];}
function showTempo(){$('cycle-length').textContent='한배 '+(steps()*subbeatDuration()).toFixed(2)+'초';$('tempo-unit').textContent=new Set(current[2]).size===1?'BPM = 한 박 기준':'BPM = 3소박 박 기준';}
function message(t){$('transport-status').textContent=t;}
function controls(){$('play').disabled=!bankReady||starting||ornamentLoading;$('play').textContent=playing?'Ⅱ 일시정지':'▶ 재생';$('stop').disabled=!playing&&!starting;}
function renderGuide(){const box=$('pattern-guide'),p=pattern();box.replaceChildren();box.style.setProperty('--steps',steps());p.forEach((token,s)=>{const b=beatOf(s),a=token.includes('!'),el=document.createElement('div');el.className='guide-cell'+(b.sub===0?' start':'')+(a?' accent':'');el.dataset.guide=s;const mark=document.createElement('small');mark.textContent=(a?'> ':'')+(b.sub===0?(b.beat+1)+'박':'·');el.append(mark,document.createTextNode(token==='.'?'—':percussion[Number(token[0])-1][1]));box.append(el);});}
function info(){const v=variant();$('meter-label').textContent=meter()+' · '+steps()+'칸';$('aside-meter').textContent=meter();$('aside-desc').textContent=current[1];$('jangdan-desc').textContent=current[5]+(v?' · '+v[1]:'');$('jangdan-source').textContent=current[0]==='free'?'자유 편집':'장단꼴 참고: 한국음악의 이해 6-1주차 PDF '+(v?.[2]||current[4])+' · 표시된 세는 강, 그 외 타격은 중 음원';$('rhythm-status').textContent=current[1]+' · '+meter()+' · 반복';showTempo();renderGuide();}
function putPattern(){state.drums=new Map();pattern().forEach((t,s)=>{if(t!=='.')state.drums.set(s,{id:'j'+t[0],level:t.includes('!')?'strong':'medium'});});}
function setJangdan(id,init=false){if(!init)halt();current=JANGDAN_PRESETS.find(p=>p[0]===id)||JANGDAN_PRESETS[1];variantId='base';$('jangdan-select').value=current[0];const sel=$('jangdan-variant');sel.replaceChildren(new Option(current[0]==='gutgeori'?'다는 장단 (기본형)':current[0]==='free'?'자유 입력':'기본형','base'));for(const v of current[7])sel.append(new Option(v[1],v[0]));sel.disabled=!current[7].length;$('apply-pattern').disabled=current[0]==='free';$('bpm').value=current[3];for(const map of (projectReady?[...clips[activeClip].notes.values(),state.melody,state.drums]:[state.melody,state.drums]))for(const s of map.keys())if(s>=steps())map.delete(s);if(selectedStep!==null&&!selectedNote())resetSelection();putPattern();info();if(!init){draw();message(current[1]+' · 장단꼴 적용');}}
function example(){scoreCursor=null;state.melody=new Map();let pos=0;current[2].forEach((n,i)=>{state.melody.set(pos,{id:'g'+[6,7,8,9,8,7][i%6],level:i===0?'strong':'medium',technique:'basic'});pos+=n;});resetSelection();putPattern();}
function notes(){const indices=$('range').value==='12'?Array.from({length:12},(_,i)=>i+1):[6,7,8,9,10];return indices.reverse().map(n=>['g'+n,pitchLabel(n),pitchDescription(n)]);}
async function preview(id,track,level,technique='basic'){if(!bankReady||playing||starting)return;const v=++previewVersion;const sample=sampleId({id,level,technique:track==='melody'&&!canUse(id,level,technique)?'basic':technique});try{await engine.prepare([sample]);if(v===previewVersion&&!playing&&!starting){engine.stopAll();engine.play(sample,track);message('미리듣기 · '+(track==='melody'?TECHNIQUES[technique].name:percussion.find(p=>p[0]===id)[1])+' / '+levels[level]);}}catch(e){if(v===previewVersion)message('재생 오류: '+e.message);}}
function paintHead(n){head=n;document.querySelectorAll('.cell.playhead,.beat.playhead,.guide-cell.playhead,.score-cell.playhead').forEach(el=>el.classList.remove('playhead'));if(n>=0)document.querySelectorAll('.cell[data-step="'+n+'"],.beat[data-beat="'+beatOf(n).beat+'"],.guide-cell[data-guide="'+n+'"],.score-cell[data-score-step="'+n+'"]').forEach(el=>el.classList.add('playhead'));}
function render(id,labels,track){const values=state[track],grid=$(id),p=pattern();grid.replaceChildren(document.createElement('span'));grid.style.setProperty('--steps',steps());for(let i=0;i<current[2].length;i++){const el=document.createElement('div');el.className='beat';el.dataset.beat=i;el.style.gridColumn='span '+current[2][i];el.textContent=(i+1)+'박 · '+current[2][i]+'소박';grid.append(el);}labels.forEach(([key,label,desc])=>{const pitch=document.createElement('button');pitch.type='button';pitch.className='pitch';pitch.textContent=label;pitch.title=desc?desc+' · 미리듣기':'미리듣기';pitch.disabled=!bankReady;pitch.onclick=()=>preview(key,track,$('level').value);grid.append(pitch);for(let s=0;s<steps();s++){const b=beatOf(s),cell=document.createElement('button');cell.type='button';cell.className='cell'+(b.beat%2?' alt':'')+(b.sub===0?' start':'')+(p[s].includes('!')?' accent-slot':'');cell.dataset.step=s;cell.dataset.key=key;const val=values.get(s),selected=val?.id===key;if(selected){cell.classList.add('active');cell.dataset.level=val.level;if(track==='melody'){cell.textContent=TECHNIQUES[val.technique||'basic'].mark+(val.duration?' '+val.duration:'');cell.dataset.technique=val.technique||'basic';if(selectedStep===s)cell.classList.add('note-selected');}}cell.setAttribute('aria-pressed',String(selected));cell.setAttribute('aria-label',label+', '+(b.beat+1)+'박 '+(b.sub+1)+'소박'+(selected?', '+levels[val.level]+(track==='melody'?', '+TECHNIQUES[val.technique||'basic'].name:''):''));cell.onclick=()=>{const l=$('level').value;if(track==='melody'){if(playing||starting)halt();if(!selected)values.set(s,{id:key,level:l,technique:'basic'});selectMelody(s);const n=values.get(s);preview(n.id,track,n.level,n.technique||'basic');}else{if(playing||starting)halt();scoreCursor={track:'drums',step:s};if(selected&&val.level===l)values.delete(s);else{values.set(s,{id:key,level:l});preview(key,track,l);}}draw();grid.querySelector('button[data-key="'+key+'"][data-step="'+s+'"]')?.focus({preventScroll:true});};grid.append(cell);}});}
function draw(){render('grid',notes(),'melody');render('drums',percussion,'drums');renderScore();drawArrangement();$('count').textContent=(state.melody.size+state.drums.size)+'개 입력';paintHead(head);}
function schedule(){if(!playing||!plan.length)return;const ctx=engine.context,now=ctx.currentTime;if(nextTime<now-.1)nextTime=now+.04;while(nextTime<now+.12){const entry={...plan[planIndex],index:planIndex},at=nextTime;for(const e of entry.events)engine.play(e.id,e.kind,at,e.duration,e.volume);const t=setTimeout(()=>{visualTimers.delete(t);if(playing)markPlayback(entry);},Math.max(0,(at-now)*1000));visualTimers.add(t);planIndex=(planIndex+1)%plan.length;nextTime+=entry.unit;}}
function halt(reset=true){runId++;previewVersion++;starting=false;playing=false;clearInterval(timer);timer=null;for(const t of visualTimers)clearTimeout(t);visualTimers.clear();engine.stopAll();step=0;planIndex=reset?0:(lastPlayed+1)%Math.max(1,plan.length);if(reset)lastPlayed=-1;clearPlaybackMarks();paintHead(-1);controls();message(bankReady?(reset?'정지 · 준비 완료':'일시정지'):'음원 파일 필요');}
async function toggle(){if(playing){halt(false);return;}if(!bankReady||starting||ornamentLoading)return;$('phrase-player').pause();starting=true;const token=++runId;controls();message('실제 음원 디코딩 중…');try{plan=buildPlan();planIndex%=Math.max(1,plan.length);await engine.prepare(plan.flatMap(entry=>entry.events.map(e=>e.id)));if(token!==runId)return;starting=false;playing=true;nextTime=engine.context.currentTime+.06;controls();message($('play-scope').value==='song'?'전체 곡 반복 재생 중':'선택 구간 반복 재생 중');schedule();timer=setInterval(schedule,25);}catch(e){if(token===runId){halt();message('재생 오류: '+e.message);}}}
function install(bank){halt();engine.setBank(bank);bankReady=true;for(const s of bank.melody)if(s.level==='medium'&&s.string>=1&&s.string<=12&&Number.isFinite(s.hz))pitches[s.string-1]=s.hz;$('bank-state').textContent='음원 연결 완료 · 54개';$('bank-help').textContent='국립국악원 실제 녹음 · 강·중·약. 칸 또는 왼쪽 음 이름을 클릭해 보세요.';controls();refreshEditor(true);draw();message('준비 완료');}
let loadVersion=0;
$('bank-file').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;const v=++loadVersion;try{const bank=JSON.parse(await file.text());if(v===loadVersion)install(bank);}catch(err){$('bank-state').textContent='음원 불러오기 실패';$('bank-help').textContent=err.message;}finally{e.target.value='';}});
async function loadHosted(){const v=++loadVersion;try{const r=await fetch('./sound-bank.json',{cache:'no-cache'});if(!r.ok)throw Error('미게시');const bank=await r.json();if(v===loadVersion)install(bank);}catch(e){if(v===loadVersion&&!bankReady){$('bank-state').textContent='음원 파일 업로드 필요';$('bank-help').textContent='sound-bank.json을 직접 불러올 수 있습니다.';message('격자 편집 가능 · 음원 미연결');}}}
$('play').onclick=toggle;$('stop').onclick=()=>halt();$('clear').onclick=()=>{halt();state.melody.clear();state.drums.clear();scoreCursor=null;resetSelection();draw();};$('example').onclick=()=>{halt();example();draw();};$('range').onchange=draw;$('bpm').onchange=()=>{$('bpm').value=bpm();showTempo();drawArrangement();};$('bpm').oninput=()=>{if(playing||starting)halt();showTempo();drawArrangement();};$('mel-volume').oninput=e=>{engine.volume('melody',Number(e.target.value)/100);saveDraft();};$('drum-volume').oninput=e=>{engine.volume('drums',Number(e.target.value)/100);saveDraft();};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(playing||starting))halt();});
for(const p of JANGDAN_PRESETS)$('jangdan-select').append(new Option(p[1],p[0]));
$('jangdan-select').onchange=e=>setJangdan(e.target.value);
$('jangdan-variant').onchange=e=>{halt();variantId=e.target.value;putPattern();info();draw();message('장단꼴 변경');};
$('apply-pattern').onclick=()=>{halt();putPattern();draw();message('강의자료 장단꼴 복원');};
let phrases=[],phraseURL=null;
function selectPhrase(){const player=$('phrase-player');player.pause();if(phraseURL)URL.revokeObjectURL(phraseURL);phraseURL=null;const file=phrases[Number($('phrase-select').value)];if(file){phraseURL=URL.createObjectURL(file);player.src=phraseURL;}else{player.removeAttribute('src');player.load();}}
$('phrase-files').onchange=e=>{phrases=Array.from(e.target.files);const sel=$('phrase-select');sel.replaceChildren();phrases.forEach((f,i)=>sel.append(new Option(f.name,String(i))));sel.disabled=!phrases.length;selectPhrase();};
$('phrase-select').onchange=selectPhrase;$('phrase-player').addEventListener('play',()=>{if(playing||starting)halt();});
window.addEventListener('pagehide',()=>{if(phraseURL)URL.revokeObjectURL(phraseURL);});
$('note-level').onchange=()=>refreshEditor(false);
$('note-tech').onchange=()=>{$('tech-description').textContent=TECHNIQUES[$('note-tech').value].description;};
$('note-apply').onclick=()=>{const n=selectedNote();if(!n)return;const level=$('note-level').value,technique=$('note-tech').value;if(!canUse(n.id,level,technique))return;if(playing||starting)halt();state.melody.set(selectedStep,{...n,level,technique,duration:Number($('note-duration').value)||0});refreshEditor(true);draw();preview(n.id,'melody',level,technique);};
$('note-delete').onclick=()=>{if(selectedStep===null)return;if(playing||starting)halt();state.melody.delete(selectedStep);resetSelection();draw();};
$('note-compare').onclick=()=>{const n=selectedNote();if(n){if(playing||starting)halt();preview(n.id,'melody',$('note-level').value,'basic');}};
$('note-preview').onclick=()=>{const n=selectedNote();if(n){if(playing||starting)halt();preview(n.id,'melody',$('note-level').value,$('note-tech').value);}};
$('ornament-file').onchange=async e=>{const f=e.target.files[0];if(!f)return;const v=++ornamentLoad;ornamentLoading=true;controls();try{const bank=JSON.parse(await f.text());if(v===ornamentLoad)installOrnaments(bank);}catch(err){$('ornament-help').textContent='불러오기 실패: '+err.message;}finally{if(v===ornamentLoad){ornamentLoading=false;controls();}e.target.value='';}};
initScore();initProject();initExports();setJangdan('gutgeori',true);example();initArrangement();initGuide();draw();controls();loadHosted();loadOrnaments();if(new URLSearchParams(location.search).get('guide')==='1')showTab('guide');
