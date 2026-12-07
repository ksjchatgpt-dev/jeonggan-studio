// v1.0.2: two interfaces over the existing shared project, never duplicate note maps.
let studioMode='easy',studioTab='compose',easyReady=false,easyRhythmPreview=false,easyPreviewTimer=null,easyPreviewRun=0;
const EASY_RHYTHMS=[['semachi','세마치','세 박의 경쾌한 흐름'],['gutgeori','굿거리','네 박의 부드러운 흐름'],['jajinmori','자진모리','빠르고 흥겨운 흐름']];
const EASY_TECHS=[['basic','기본음','그대로 뜯는 소리'],['shallow','농현','음을 살짝 흔들어요'],['rise','추성','음을 밀어 올려요']];
function updateModeVisibility(){
 if(!easyReady)return;
 const isEasy=studioMode==='easy',isCompose=studioTab==='compose';
 document.body.classList.toggle('easy-mode',isEasy);
 $('mode-easy').setAttribute('aria-pressed',String(isEasy));$('mode-pro').setAttribute('aria-pressed',String(!isEasy));
 $('pro-timeline').hidden=isEasy;$('pro-tabs').hidden=isEasy;$('easy-workspace').hidden=!isEasy||!isCompose;$('pro-workspace').hidden=isEasy&&isCompose;$('easy-back').hidden=!isEasy||isCompose;
}
function setStudioMode(mode){
 if(!['easy','pro'].includes(mode))return;
 stopEasyRhythm();studioMode=mode;try{localStorage.setItem('jeonggan-studio-mode',mode);}catch(e){}
 showTab('compose');renderEasy();
}
function easyButton(label,desc,active,fn,disabled=false){const b=document.createElement('button');b.type='button';b.className='easy-option'+(active?' is-selected':'');b.disabled=disabled;b.setAttribute('aria-pressed',String(active));const title=document.createElement('strong');title.textContent=label;const caption=document.createElement('small');caption.textContent=desc;b.append(title,caption);b.onclick=fn;return b;}
function easyChangeRhythm(id){
 if(current[0]===id)return;const p=JANGDAN_PRESETS.find(p=>p[0]===id);if(!p)return;syncClip();
 const clip=clips[activeClip],newSize=clipSteps(p);
 if([...clip.notes.entries()].some(([id,map])=>id!==activeTracks.drums&&[...map.keys()].some(step=>step>=newSize))){
  $('easy-rhythm-warning').textContent='이 장단으로 바꾸면 일부 음이 잘립니다. 기존 음을 보호하기 위해 변경하지 않았어요. + 구간 추가 또는 전문 모드를 이용하세요.';return;
 }
 if(state.drums.size&&!confirm('현재 구간의 선택된 장구 반주를 새 장단의 기본형으로 바꿀까요? 다른 트랙과 선율은 그대로 유지됩니다.'))return;
 stopEasyRhythm();setJangdan(id);$('easy-rhythm-warning').textContent='장단과 선택 장구의 반주를 바꿨어요.';
}
function easyRestoreRhythm(){
 if(state.drums.size&&!confirm('현재 구간의 선택된 장구 반주를 기본 장단꼴로 바꿀까요?'))return;
 stopEasyRhythm();halt();variantId='base';$('jangdan-variant').value='base';info();putPattern();draw();message('기본 반주를 놓았어요.');
}
function easyAddClip(){
 if(clips.length>=32)return;stopEasyRhythm();halt();syncClip();const c=makeClip(current,false),drum=c.notes.get(activeTracks.drums);
 current[6].split(' ').forEach((t,s)=>{if(t!=='.')drum.set(s,{id:'j'+t[0],level:t.includes('!')?'strong':'medium'});});
 clips.splice(activeClip+1,0,c);switchClip(activeClip+1);message('새 구간을 추가했어요. 장단을 바꿔 보세요.');
}
function easySetNote(s,n,selectOnly=false){
 stopEasyRhythm();if(playing||starting)halt();
 const id='g'+n,old=state.melody.get(s);
 if(old?.id===id&&!selectOnly){state.melody.delete(s);if(selectedStep===s)resetSelection();if(scoreCursor?.track==='melody'&&scoreCursor.step===s)scoreCursor=null;draw();return;}
 if(old?.id!==id)state.melody.set(s,{id,level:old?.level||'medium',duration:old?.duration||0,technique:old?.technique&&canUse(id,old.level,old.technique)?old.technique:'basic'});
 selectMelody(s);draw();const note=state.melody.get(s);preview(note.id,'melody',note.level,note.technique||'basic');
}
function easySetTechnique(tech){
 const note=selectedNote();if(!note||!canUse(note.id,note.level,tech))return;stopEasyRhythm();if(playing||starting)halt();
 state.melody.set(selectedStep,{...note,technique:tech});refreshEditor(true);draw();preview(note.id,'melody',note.level,tech);
}
function easyFill(){if(selectedTori!=='free'){toriExample();return;}
 if(state.melody.size&&!confirm('현재 선택한 가야금 선율을 간단한 예시로 바꿀까요? 실행 취소로 복원할 수 있습니다.'))return;
 stopEasyRhythm();halt();state.melody.clear();let pos=0;current[2].forEach((n,i)=>{state.melody.set(pos,{id:'g'+[6,7,8,9,8,7][i%6],level:'medium',technique:'basic',duration:0});pos+=n;});resetSelection();draw();message('간단한 선율을 넣었어요.');
}
function easyClear(){if(!state.melody.size||!confirm('현재 구간의 선택 가야금 선율만 지울까요?'))return;stopEasyRhythm();halt();state.melody.clear();resetSelection();draw();}
function stopEasyRhythm(){easyPreviewRun++;clearTimeout(easyPreviewTimer);easyPreviewTimer=null;if(easyRhythmPreview){easyRhythmPreview=false;engine.stopAll();}if(easyReady){$('easy-listen-rhythm').textContent='장구 반주 듣기';easyControls();}}
async function listenEasyRhythm(){
 if(easyRhythmPreview){stopEasyRhythm();return;}if(!bankReady||!state.drums.size){message('먼저 기본 반주를 놓아 주세요.');return;}halt();const token=++easyPreviewRun;easyRhythmPreview=true;$('easy-listen-rhythm').textContent='반주 멈추기';easyControls();
 const hits=[...state.drums].map(([s,n])=>({s,id:sampleId(n)})),unit=subbeatDuration(),length=steps()*unit;
 try{await engine.prepare(hits.map(h=>h.id));if(token!==easyPreviewRun)return;const start=engine.context.currentTime+.10;for(const hit of hits)engine.play(hit.id,'drums',start+hit.s*unit,0,1,unit,Math.min(steps()-hit.s,...hits.filter(h=>h.s>hit.s).map(h=>h.s-hit.s))*unit);message('선택 장구 반주 미리듣기');easyPreviewTimer=setTimeout(()=>{if(token===easyPreviewRun){easyRhythmPreview=false;$('easy-listen-rhythm').textContent='장구 반주 듣기';easyControls();}},(length+1)*1000);}catch(e){if(token===easyPreviewRun){stopEasyRhythm();message('반주 듣기 오류: '+e.message);}}
}
function easyControls(){
 if(!easyReady)return;$('easy-play').disabled=!bankReady||starting||ornamentLoading;$('easy-play').textContent=playing?'Ⅱ 일시정지':'▶ 전체 곡 듣기';$('easy-stop').disabled=!playing&&!starting&&!easyRhythmPreview;
 $('easy-listen-rhythm').disabled=!bankReady||starting;$('easy-compare').disabled=!selectedNote()||!bankReady;$('easy-preview').disabled=!selectedNote()||!bankReady;
}
function paintEasyHead(n){if(!easyReady)return;document.querySelectorAll('.easy-cell.easy-head').forEach(el=>el.classList.remove('easy-head'));if(n>=0)document.querySelectorAll('.easy-cell[data-easy-step="'+n+'"]').forEach(el=>el.classList.add('easy-head'));}
function renderEasy(){
 if(!easyReady||!projectReady)return;
 const choices=$('easy-rhythm-choices');choices.replaceChildren(...EASY_RHYTHMS.map(([id,label,desc])=>easyButton(label,desc,current[0]===id,()=>easyChangeRhythm(id))));
 $('easy-rhythm-name').textContent=current[1]+' · '+meter();$('easy-rhythm-desc').textContent=current[5];$('easy-rhythm-warning').textContent='';
 const clipSelect=$('easy-clip');clipSelect.replaceChildren(...clips.map((c,i)=>new Option((i+1)+'구간 · '+c.preset[1],String(i))));clipSelect.value=String(activeClip);$('easy-add-clip').disabled=clips.length>=32;
 const melTracks=tracks.filter(t=>t.kind==='melody');$('easy-track').replaceChildren(...melTracks.map(t=>new Option(t.name,t.id)));$('easy-track').value=activeTracks.melody;$('easy-track-label').hidden=melTracks.length===1;
 $('easy-more-tracks').textContent=tracks.length>2?'나머지 트랙도 재생됩니다 · 전문 모드에서 편집':'';
 const used=[...state.melody.values()].map(n=>Number(n.id.slice(1))),ns=[...new Set([...toriRows([6,7,8,9,10]),...used])].sort((a,b)=>b-a);
 const grid=$('easy-grid');grid.replaceChildren(document.createElement('span'));grid.style.setProperty('--easy-steps',steps());
 for(let i=0;i<current[2].length;i++){const beat=document.createElement('div');beat.className='easy-beat';beat.style.gridColumn='span '+current[2][i];beat.textContent=(i+1)+'박';grid.append(beat);}
 for(const n of ns){const y=yulFor(n,'C'),pitch=document.createElement('button');pitch.type='button';pitch.className='easy-pitch';const role=toriRole(n);pitch.textContent=role?role[0]+' · '+n+'번':y.name;if(role)pitch.classList.add('tori-pitch');pitch.title=n+'번 녹음 · '+y.hz.toFixed(1)+' Hz'+(role?' · '+role[1]:'');pitch.disabled=!bankReady;pitch.onclick=()=>{stopEasyRhythm();if(playing||starting)halt();preview('g'+n,'melody','medium');};grid.append(pitch);
  for(let s=0;s<steps();s++){const b=beatOf(s),note=state.melody.get(s),active=note?.id==='g'+n,el=document.createElement('button');el.type='button';el.className='easy-cell'+(b.sub===0?' easy-beat-start':'')+(active?' has-note':'')+(active&&selectedStep===s?' easy-selected':'');el.dataset.easyStep=s;el.dataset.easyPitch=n;el.setAttribute('aria-pressed',String(active));el.setAttribute('aria-label',y.name+' '+(b.beat+1)+'박 '+(b.sub+1)+'소박'+(active?' 입력됨':''));el.textContent=active?(TECHNIQUES[note.technique||'basic'].mark||'●'):'';el.title=active?'클릭: 삭제 · Shift+클릭: 선택':'클릭: 입력';el.onclick=event=>{easySetNote(s,n,event.shiftKey);grid.querySelector('[data-easy-step="'+s+'"][data-easy-pitch="'+n+'"]')?.focus({preventScroll:true});};grid.append(el);}
 }
 const note=selectedNote();$('easy-note-label').textContent=note?yulFor(Number(note.id.slice(1)),'C').name+' · '+scorePosition(selectedStep)+' · '+TECHNIQUES[note.technique||'basic'].name:'위 격자에서 음을 선택하세요.';
 $('easy-techniques').replaceChildren(...EASY_TECHS.map(([tech,label,desc])=>easyButton(label,desc,!!note&&(note.technique||'basic')===tech,()=>easySetTechnique(tech),!note||!canUse(note.id,note.level,tech))));
 $('easy-tech-help').textContent=note?(EASY_TECHS.some(t=>t[0]===(note.technique||'basic'))?'다른 주법과 강약, 음 길이는 전문 모드에서 설정할 수 있어요.':'전문 모드에서 설정한 주법을 그대로 유지하고 있어요.'): '농현과 추성은 음원 연결 후 사용할 수 있습니다. 율명은 C 계열 근사 표기입니다.';
 $('easy-delete').disabled=!note;$('easy-clear').disabled=!state.melody.size;$('easy-song-info').textContent=clips.length+'구간 · '+tracks.length+'트랙 · 다른 모드에서도 같은 곡을 편집합니다.';easyControls();paintEasyHead(head);
}
function initEasy(){
 easyReady=true;try{if(localStorage.getItem('jeonggan-studio-mode')==='pro')studioMode='pro';}catch(e){}
 $('mode-easy').onclick=()=>setStudioMode('easy');$('mode-pro').onclick=()=>setStudioMode('pro');$('easy-back').onclick=()=>showTab('compose');$('easy-guide').onclick=()=>showTab('guide');$('easy-save').onclick=()=>showTab('project');$('easy-clip').onchange=e=>{stopEasyRhythm();switchClip(Number(e.target.value));};$('easy-track').onchange=e=>{stopEasyRhythm();switchTrack('melody',e.target.value);};$('easy-add-clip').onclick=easyAddClip;$('easy-restore-rhythm').onclick=easyRestoreRhythm;$('easy-listen-rhythm').onclick=listenEasyRhythm;$('easy-fill').onclick=easyFill;$('easy-clear').onclick=easyClear;$('easy-delete').onclick=()=>{stopEasyRhythm();$('note-delete').onclick();};$('easy-compare').onclick=()=>{stopEasyRhythm();if(playing||starting)halt();const n=selectedNote();if(n)preview(n.id,'melody',n.level,'basic');};$('easy-preview').onclick=()=>{stopEasyRhythm();if(playing||starting)halt();const n=selectedNote();if(n)preview(n.id,'melody',n.level,n.technique||'basic');};
 $('easy-play').onclick=()=>{stopEasyRhythm();if(!playing&&$('play-scope').value!=='song'){halt();$('play-scope').value='song';}toggle();};$('easy-stop').onclick=()=>{stopEasyRhythm();halt();};document.addEventListener('visibilitychange',()=>{if(document.hidden)stopEasyRhythm();});updateModeVisibility();renderEasy();
}
