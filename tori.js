// v1.0.5: source-based tori guidance. Movable solfege is distinct from yul.
// I. Lee, Korean Music, week 5, sections on four regional tori and score analysis.
const TORI={
 free:{name:'자유 창작',region:'',scale:'자유롭게 사용',end:'제한 없음',rule:'원하는 음과 주법을 자유롭게 선택하세요.',roles:{},phrase:[],source:''},
 gyeong:{name:'경토리',region:'서울·경기·충청 일부',scale:'솔·라·도·레·미 / 라·도·레·미·솔',end:'강의자료에 특정 종지음 명시 없음',rule:'순차진행이 많고 가락이 유연합니다. 굵은 떨림이나 꺾기는 두드러지지 않습니다.',roles:{4:['솔','순차진행'],5:['라','순차진행'],6:['도','순차진행'],7:['레','순차진행'],8:['미','순차진행'],9:['솔','높은 솔']},phrase:[[4,'basic'],[5,'basic'],[6,'basic'],[7,'basic'],[8,'basic'],[7,'basic'],[6,'basic']],source:'5주차 경토리·악보로 토리 찾기',anchor:'도 = 6번 녹음 (C4 근방)',limit:'예시의 끝음은 창작 선택이며 경토리 전체의 고정 종지음이 아닙니다.'},
 menari:{name:'메나리토리',region:'함경·강원·경상',scale:'미·솔·라·도·레',end:'미 (라→솔→미 하행)',rule:'올라갈 때 미→라→도→레로 솔을 건너뛰기도 하고, 내려올 때 레→도→라→솔→미로 흐릅니다.',roles:{8:['미','특징적 끝음'],9:['솔','하행 연결음'],10:['라','하행 시작음'],11:['도','구성음'],12:['레','구성음']},phrase:[[8,'basic'],[10,'basic'],[11,'basic'],[12,'basic'],[11,'basic'],[10,'basic'],[9,'basic'],[8,'basic']],source:'5주차 메나리토리·악보로 토리 찾기',anchor:'도 = 11번 녹음 (C5 근방)',limit:'실제 성악의 미세 음정과 장식은 재현하지 않습니다.'},
 yukjabaegi:{name:'육자배기토리',region:'전라·충청 일부',scale:'미·라·시(도)',end:'미로 끝나는 경우가 많음',rule:'미는 굵게 떨고, 라는 곧게 내며, 도에서 시로 꺾어 내립니다.',roles:{4:['미','굵게 떠는 음','deep'],6:['라','곧게 내는 음','basic'],7:['시','꺾어 내리는 도착음']},phrase:[[4,'deep'],[6,'basic'],[7,'basic'],[6,'basic'],[4,'deep']],source:'5주차 육자배기토리·악보로 토리 찾기',anchor:'도 = E♭4 근방의 가상 기준 (직접 녹음 없음)',limit:'현 음원은 미·라·시의 상대 음정만 근사할 수 있습니다. 도(E♭4) 기본음이 없고 꺾기+농현 녹음의 도→시 음정은 미검증이므로 정확한 꺾기로 자동 적용하지 않습니다. 깊은 농현은 성악의 굵은 떨림을 간접 체험하는 가야금 주법입니다.'},
 susimga:{name:'수심가토리',region:'황해·평안',scale:'레·미·솔·라·도 / 라·도·레·미·솔',end:'레로 끝나는 경우가 많음',rule:'대표 음구조에서 라를 콧소리로 가늘게 떨며 레로 마칩니다. 자료는 다른 음구조의 미 떨림과 비교표의 레·라 떨림도 언급합니다.',roles:{7:['레','특징적 끝음'],8:['미','구성음'],9:['솔','구성음'],10:['라','가늘게 떠는 음','shallow'],11:['도','구성음']},phrase:[[7,'basic'],[8,'basic'],[9,'basic'],[10,'shallow'],[11,'basic'],[10,'shallow'],[9,'basic'],[7,'basic']],source:'5주차 수심가토리·악보로 토리 찾기·정리',anchor:'도 = 11번 녹음 (C5 근방)',limit:'얕은 농현은 가는 떨림의 기악적 비교 예시입니다. 콧소리와 성악 발성은 가야금으로 재현할 수 없습니다. 이 예시는 라 떨림·레 종지형만 다룹니다.'}
};
let selectedTori='free',toriReady=false;
function validTori(id){return typeof id==='string'&&Object.hasOwn(TORI,id)?id:'free';}
function toriRole(n){return TORI[selectedTori].roles[n]||null;}
function toriRows(base){if(selectedTori==='free')return base;return [...new Set([...Object.keys(TORI[selectedTori].roles).map(Number),...state.melody.values()].map(v=>typeof v==='number'?v:Number(v.id.slice(1))))];}
function toriPitchText(n){const role=toriRole(n);return role?role[0]+' · '+role[1]:selectedTori==='free'?'':'추천 음역 밖';}
function changeTori(id){selectedTori=validTori(id);draw();message('선율 안내 · '+TORI[selectedTori].name+' (기존 음 유지)');}
function toriExample(){
 const t=TORI[selectedTori];if(!t.phrase.length)return;
 if(state.melody.size&&!confirm('현재 구간의 선택 가야금 선율만 토리 연습 가락으로 바꿀까요? 실행 취소로 복원할 수 있습니다.'))return;
 if(t.phrase.length>steps()){message('이 구간은 예제에 필요한 소박이 부족합니다. 더 긴 장단을 선택하세요.');return;}
 halt();state.melody.clear();const count=t.phrase.length;
 t.phrase.forEach(([n,tech],i)=>{const at=Math.floor(i*steps()/count),next=Math.floor((i+1)*steps()/count);const use=canUse('g'+n,'medium',tech)?tech:'basic';state.melody.set(at,{id:'g'+n,level:'medium',technique:use,duration:0});});
 resetSelection();draw();message(t.name+' · 창작 연습 가락 (전통 민요 채보 아님)');
}
function toriApply(){
 const note=selectedNote(),role=note&&toriRole(Number(note.id.slice(1))),tech=role?.[2];if(!note||!tech||!canUse(note.id,note.level,tech))return;
 halt();state.melody.set(selectedStep,{...note,technique:tech});refreshEditor(true);draw();preview(note.id,'melody',note.level,tech);
}
function renderTori(){
 if(!toriReady)return;
 const t=TORI[selectedTori],note=selectedNote(),role=note&&toriRole(Number(note.id.slice(1))),tech=role?.[2],available=!!(note&&tech&&canUse(note.id,note.level,tech));
 const count=[...state.melody.values()].filter(n=>!toriRole(Number(n.id.slice(1)))).length;
 for(const prefix of ['easy','pro']){
  $(prefix+'-tori').value=selectedTori;
  $(prefix+'-tori-info').textContent=selectedTori==='free'?t.rule:t.region+' · '+t.rule;
  $(prefix+'-tori-scale').textContent=selectedTori==='free'?'': '구성음: '+t.scale+' / 끝음: '+t.end+' / '+t.anchor;
  const roles=$(prefix+'-tori-roles');roles.replaceChildren();
  for(const [n,v] of Object.entries(t.roles)){const el=document.createElement('span');el.className='tori-role';el.textContent=v[0]+' ('+n+'번) · '+v[1];roles.append(el);}
  $(prefix+'-tori-limit').textContent=selectedTori==='free'?'':t.limit+' 출처: '+t.source+' (이지예, KAIST 2026-2).'+(count?' 현재 '+count+'개 음이 추천 음역 밖에 있지만 삭제하지 않습니다.':'');
  $(prefix+'-tori-example').disabled=selectedTori==='free'||steps()<t.phrase.length;
  $(prefix+'-tori-apply').disabled=!available;
  $(prefix+'-tori-note').textContent=selectedTori==='free'?'':!note?'음 하나를 선택하면 권장 주법을 확인할 수 있습니다.':role?role[0]+' · '+role[1]+(tech?(available?' · '+TECHNIQUES[tech].name+' 적용 가능':' · 현재 강약에 해당하는 '+TECHNIQUES[tech].name+' 음원이 없거나 로딩 중'):' · 자동 주법 추천 없음'):'추천 음역 밖의 음입니다. 그대로 유지할 수 있습니다.';
 }
}
function initTori(){toriReady=true;for(const prefix of ['easy','pro']){const sel=$(prefix+'-tori');sel.replaceChildren(...Object.entries(TORI).map(([id,t])=>new Option(t.name,id)));sel.onchange=e=>changeTori(e.target.value);$(prefix+'-tori-example').onclick=toriExample;$(prefix+'-tori-apply').onclick=toriApply;}renderTori();}
