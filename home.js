// Decorative silent demonstration of the 12 subbeats of gutgeori.
(() => {
 const cells=[...document.querySelectorAll('[data-motion-step]')],dots=[...document.querySelectorAll('[data-motion-dot]')],pos=document.getElementById('motion-position'),toggle=document.getElementById('motion-toggle');
 if(cells.length!==12||dots.length!==12||!pos||!toggle)return;
 const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');let enabled=!reduce.matches,index=0,timer=null;
 function paint(){cells.forEach((el,i)=>el.classList.toggle('is-active',i===index));dots.forEach((el,i)=>el.classList.toggle('is-active',i===index));pos.textContent=(Math.floor(index/3)+1)+'박 · '+(index%3+1)+'소박';}
 function sync(){clearInterval(timer);timer=null;toggle.textContent=enabled?'Ⅱ 멈춤':'▶ 움직임';toggle.setAttribute('aria-label',enabled?'정간 모션 일시정지':'정간 모션 시작');if(enabled&&!document.hidden)timer=setInterval(()=>{index=(index+1)%12;paint();},500);}
 toggle.addEventListener('click',()=>{enabled=!enabled;sync();});document.addEventListener('visibilitychange',sync);
 const onPreference=e=>{if(e.matches){enabled=false;sync();}};if(reduce.addEventListener)reduce.addEventListener('change',onPreference);else if(reduce.addListener)reduce.addListener(onPreference);
 paint();sync();
})();
