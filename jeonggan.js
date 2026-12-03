// v0.7 educational jeonggan onset editor.
// Source: 3-2 PDF pp.4,5,10,11,17,19; 4-1 PDF pp.6,9,11–13.
// Pitch measured from medium-strength basic sample via autocorrelation, 0.10–0.70s, resampled 16kHz.
const MEASURED_HZ=[99.66,134.66,147.84,199.90,221.71,268.30,296.76,337.09,400.04,446.92,539.38,593.32];
const YUL=[['黃','황종'],['大','대려'],['太','태주'],['夾','협종'],['姑','고선'],['仲','중려'],['蕤','유빈'],['林','임종'],['夷','이칙'],['南','남려'],['無','무역'],['應','응종']];
const WESTERN=['C','D♭','D','E♭','E','F','G♭','G','A♭','A','B♭','B'];
const LOW_GLYPHS={'黃':'僙','太':'㑀','林':'㑣','南':'㑲'};
const HIGH_GLYPHS={'黃':'潢','太':'汰','林':'淋','南':'湳','仲':'㳞','姑':'沽'};
const mod=(n,m)=>((n%m)+m)%m;
function yulFor(n,reference='C'){
 const hz=MEASURED_HZ[n-1];if(!hz)throw Error('Unknown string');
 const measured=12*Math.log2(hz/MEASURED_HZ[5]),semi=Math.round(measured),relative=semi-(reference==='Eb'?3:0),oct=Math.floor(relative/12),[han,ko]=YUL[mod(relative,12)];
 const prefix=oct===-2?'하배':oct===-1?'배':oct===1?'청':oct===2?'중청':'';
 const glyph=oct===-2?'('+han+')':oct===-1?(LOW_GLYPHS[han]||'亻'+han):oct===1?(HIGH_GLYPHS[han]||'氵'+han):oct===2?'氵氵'+han:han;
 return {glyph,name:prefix+ko,hz,cents:Math.round((measured-semi)*100),western:WESTERN[mod(semi,12)]+(4+Math.floor(semi/12)),oct};
}
let scoreCursor=null;
function pitchLabel(n){const y=yulFor(n,$('score-reference').value);return $('score-label').value==='string'?n+'번':$('score-label').value==='hangul'?y.name:y.glyph;}
function scoreName(id,track){return track==='melody'?pitchLabel(Number(id.slice(1))):percussion.find(p=>p[0]===id)?.[1]||id;}
function pitchDescription(n){const y=yulFor(n,$('score-reference').value);return n+'번 녹음 · '+y.name+' (근사) · '+y.hz.toFixed(2)+' Hz';}
function scorePosition(s){const b=beatOf(s);return (b.beat+1)+'박 '+(b.sub+1)+'소박';}
function scoreFocus(track,s){scoreCursor={track,step:s};if(track==='melody'){if(state.melody.has(s))selectMelody(s);else resetSelection();}draw();}
function renderScoreTrack(track){
 const root=$(track==='melody'?'score-melody':'score-drums'),vertical=$('score-direction').value==='vertical';root.className='score-strip'+(vertical?' vertical':'');root.replaceChildren();let s=0;
 current[2].forEach((count,i)=>{
  const beat=document.createElement('div');beat.className='jeonggan';beat.style.setProperty('--sub',count);beat.dataset.beatIndex=i;
  const label=document.createElement('span');label.className='jeonggan-label';label.textContent=(i+1)+'박';beat.append(label);
  const cells=document.createElement('div');cells.className='jeonggan-cells';
  for(let j=0;j<count;j++,s++){
   const at=s,note=state[track].get(at),el=document.createElement('button');el.type='button';el.className='score-cell';el.dataset.scoreStep=at;el.dataset.track=track;
   if(note){el.classList.add('has-note');el.dataset.level=note.level;const label=document.createElement('span');label.className='score-symbol';label.textContent=scoreName(note.id,track);el.append(label);if(track==='melody'&&note.technique&&note.technique!=='basic'){const mark=document.createElement('small');mark.textContent=TECHNIQUES[note.technique].mark;el.append(mark);}if(track==='melody'&&note.duration){const len=document.createElement('small');len.textContent=note.duration+'소박';el.append(len);}}
   else el.textContent='·';
   if(track==='drums'&&pattern()[at]?.includes('!'))el.classList.add('score-accent');
   const sel=scoreCursor?.track===track&&scoreCursor?.step===at;if(sel)el.classList.add('score-selected');
   el.setAttribute('aria-pressed',String(sel));el.setAttribute('aria-label',(track==='melody'?'가야금 ':'장구 ')+scorePosition(at)+' '+(note?(track==='melody'?pitchDescription(Number(note.id.slice(1))):scoreName(note.id,track))+' '+levels[note.level]:'새 발음 없음'));
   el.onclick=()=>{scoreFocus(track,at);root.querySelector('button[data-score-step="'+at+'"]')?.focus({preventScroll:true});};cells.append(el);
  }
  beat.append(cells);root.append(beat);
 });
}
function renderScorePicker(){
 const picker=$('score-pick'),cursor=scoreCursor;if(cursor&&cursor.step>=steps())scoreCursor=null;
 if(!scoreCursor){picker.replaceChildren();picker.disabled=true;$('score-apply').disabled=true;$('score-remove').disabled=true;$('score-selection').textContent='편집할 칸을 선택하세요.';return;}
 const {track,step:s}=scoreCursor,note=state[track].get(s);
 const list=track==='melody'?Array.from({length:12},(_,i)=>['g'+(i+1),pitchLabel(i+1)+' · '+pitchDescription(i+1)]):percussion;
 picker.replaceChildren(...list.map(([id,label])=>new Option(label,id)));picker.value=note?.id||(track==='melody'?'g6':'j1');picker.disabled=false;$('score-apply').disabled=false;$('score-remove').disabled=!note;
 $('score-selection').textContent=(track==='melody'?'가야금':'장구')+' · '+scorePosition(s)+' · '+(note?scoreName(note.id,track):'새 발음 없음');
 $('score-edit-help').textContent=track==='melody'?'기존 음의 주법은 같은 음을 유지할 때 보존됩니다. 다른 음으로 바꾸면 기본음으로 입력됩니다. 아래 편집기에서 강약과 주법을 변경할 수 있습니다.':'새 타격의 강약은 입력 세기를 따릅니다. 장단꼴 복원으로 기본 반주를 되돌릴 수 있습니다.';
}
function renderPitchTable(){const body=$('pitch-table');body.replaceChildren();for(let n=1;n<=12;n++){const y=yulFor(n,$('score-reference').value),row=document.createElement('tr');for(const x of [n+'번',y.hz.toFixed(2),y.western,y.glyph,y.name,(y.cents>0?'+':'')+y.cents+'¢']){const td=document.createElement('td');td.textContent=x;row.append(td);}body.append(row);}}
function scoreView(){const v=$('score-view').value;$('score-content').hidden=v==='grid';for(const id of ['melody-grid-heading','melody-grid-wrap','drum-grid-heading','drum-grid-wrap'])$(id).hidden=v==='score';}
function renderScore(){if(scoreCursor?.step>=steps())scoreCursor=null;$('score-meter').textContent=current[1]+' · '+current[2].length+'정간';renderScoreTrack('melody');renderScoreTrack('drums');renderScorePicker();renderPitchTable();scoreView();}
function initScore(){
 $('score-view').onchange=()=>{scoreView();saveDraft();};$('score-direction').onchange=draw;$('score-label').onchange=()=>{refreshEditor(true);draw();};$('score-reference').onchange=()=>{refreshEditor(true);draw();};
 $('score-apply').onclick=()=>{if(!scoreCursor)return;const {track,step:s}=scoreCursor,id=$('score-pick').value;const old=state[track].get(s);if(!id)return;if(playing||starting)halt();const note=old?.id===id?old:{id,level:$('level').value,...(track==='melody'?{technique:'basic'}:{})};state[track].set(s,note);if(track==='melody'){if(![6,7,8,9,10].includes(Number(id.slice(1))))$('range').value='12';selectMelody(s);}draw();preview(id,track,note.level,note.technique||'basic');};
 $('score-remove').onclick=()=>{if(!scoreCursor)return;const {track,step:s}=scoreCursor;if(playing||starting)halt();state[track].delete(s);if(track==='melody')resetSelection();draw();};
}
