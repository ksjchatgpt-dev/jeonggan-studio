// v0.1: visual input only. Audio and verified jangdan patterns are intentionally deferred.
const notes = ['南','林','仲','太','黃'];
const percussion = ['덩','쿵','덕'];
const state = { melody: new Map([[0,4],[2,3],[4,2],[6,1],[9,2],[10,3]]), drums: new Map() };
function render(id, labels, values) {
  const grid = document.getElementById(id); grid.replaceChildren();
  const blank = document.createElement('span'); grid.append(blank);
  for(let p=1;p<=4;p++){const head=document.createElement('div');head.className='beat';head.textContent=p+'박';grid.append(head);}
  labels.forEach((label,row)=>{const pitch=document.createElement('span');pitch.className='pitch';pitch.textContent=label;grid.append(pitch);
    for(let step=0;step<12;step++){const cell=document.createElement('button');cell.type='button';cell.className='cell'+(Math.floor(step/3)%2?' alt':'')+(step%3===0?' start':'')+(values.get(step)===row?' active':'');cell.setAttribute('aria-label',label+', '+(Math.floor(step/3)+1)+'박 '+(step%3+1)+'소박');cell.setAttribute('aria-pressed',String(values.get(step)===row));cell.addEventListener('click',()=>{if(values.get(step)===row) values.delete(step);else values.set(step,row);draw();const next=grid.querySelectorAll('button')[row*12+step];next.focus({preventScroll:true});});grid.append(cell);}
  });
}
function draw(){render('grid',notes,state.melody);render('drums',percussion,state.drums);document.getElementById('count').textContent=(state.melody.size+state.drums.size)+'개 입력';}
document.getElementById('clear').addEventListener('click',()=>{state.melody.clear();state.drums.clear();draw();});draw();
