// Catalog names match NGC download labels. Short symbols are app-specific, not traditional notation.
const TECHNIQUES = {
 basic:{name:'기본음',mark:'',description:'현을 뜯어 자연스럽게 울리는 기본 소리.'},
 shallow:{name:'얕은 농현',mark:'얕',description:'비교적 얕은 음높이 흔들림을 더한 실제 농현 녹음.'},
 deep:{name:'깊은 농현',mark:'깊',description:'깊은 농현의 음높이 움직임을 담은 실제 녹음. 강 음원은 원본에 없습니다.'},
 break:{name:'꺾기+농현',mark:'꺾',description:'음을 꺾는 표현과 농현이 결합된 실제 녹음. 첫 음높이는 기본음과 다를 수 있습니다.'},
 rise:{name:'추성',mark:'추',description:'음을 밀어 올리는 실제 연주 녹음.'},
 repeat:{name:'연튕김',mark:'연',description:'현을 연이어 튕기는 실제 연주 주법.'},
 roll:{name:'굴림',mark:'굴',description:'굴림 주법으로 연주한 실제 녹음.'}
};
function sampleId(note){return note.id+'-'+note.level+(note.technique&&note.technique!=='basic'?'-'+note.technique:'');}
function validateOrnaments(bank){
 if(!bank||!Array.isArray(bank.samples)||!bank.samples.length)throw Error('시김새 음원 파일 형식이 올바르지 않습니다.');
 const map=new Map();
 for(const s of bank.samples){
  if(!Number.isInteger(s.string)||s.string<1||s.string>12||!['strong','medium','soft'].includes(s.level)||!Object.hasOwn(TECHNIQUES,s.technique)||s.technique==='basic'||s.id!==sampleId({id:'g'+s.string,level:s.level,technique:s.technique})||typeof s.data!=='string'||!s.data.length||map.has(s.id))throw Error('시김새 음원 ID 또는 데이터가 잘못되었습니다.');
  map.set(s.id,s);
 }
 return map;
}
