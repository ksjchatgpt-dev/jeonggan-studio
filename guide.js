// v1.0 original educational examples and optional onboarding.
const DEMOS=[
  {
    "id": "spring",
    "title": "봄을 걷는 소리",
    "subtitle": "세마치 · 3소박 3박",
    "desc": "세 박의 흐름을 느끼고 가야금의 기본음을 바꿔 보세요.",
    "tempo": 96,
    "clips": [
      [
        "semachi",
        "base",
        [
          [
            0,
            6
          ],
          [
            3,
            7
          ],
          [
            6,
            8
          ]
        ]
      ],
      [
        "semachi",
        "variation",
        [
          [
            0,
            9
          ],
          [
            2,
            8
          ],
          [
            3,
            7
          ],
          [
            6,
            6
          ]
        ]
      ],
      [
        "semachi",
        "base",
        [
          [
            0,
            6
          ],
          [
            3,
            8
          ],
          [
            5,
            9
          ],
          [
            6,
            10
          ]
        ]
      ],
      [
        "semachi",
        "base",
        [
          [
            0,
            9
          ],
          [
            3,
            7
          ],
          [
            6,
            6
          ]
        ]
      ]
    ]
  },
  {
    "id": "wave",
    "title": "물결의 시김새",
    "subtitle": "굿거리 · 농현과 추성",
    "desc": "같은 음도 주법에 따라 달라지는 소리를 비교해 보세요.",
    "tempo": 72,
    "clips": [
      [
        "gutgeori",
        "base",
        [
          [
            0,
            6
          ],
          [
            3,
            8
          ],
          [
            6,
            7
          ],
          [
            9,
            6
          ]
        ]
      ],
      [
        "gutgeori",
        "base",
        [
          [
            0,
            6,
            "shallow"
          ],
          [
            3,
            8,
            "deep"
          ],
          [
            6,
            7,
            "rise"
          ],
          [
            9,
            6
          ]
        ]
      ],
      [
        "gutgeori",
        "base",
        [
          [
            0,
            9
          ],
          [
            3,
            8,
            "break"
          ],
          [
            6,
            7,
            "shallow"
          ],
          [
            9,
            8
          ]
        ]
      ],
      [
        "gutgeori",
        "ending",
        [
          [
            0,
            9
          ],
          [
            3,
            8
          ],
          [
            6,
            7
          ],
          [
            9,
            6,
            "shallow"
          ]
        ]
      ]
    ]
  },
  {
    "id": "cross",
    "title": "엇갈리는 발걸음",
    "subtitle": "엇모리 → 자진모리 · 두 선율",
    "desc": "길이가 다른 박을 느끼고 두 가야금 트랙과 장단 전환을 체험하세요.",
    "tempo": 92,
    "clips": [
      [
        "eotmori",
        "base",
        [
          [
            0,
            6
          ],
          [
            3,
            8
          ],
          [
            5,
            9
          ],
          [
            8,
            7
          ]
        ],
        [
          [
            2,
            2
          ],
          [
            7,
            4
          ]
        ]
      ],
      [
        "eotmori",
        "base",
        [
          [
            0,
            8
          ],
          [
            3,
            9
          ],
          [
            5,
            10
          ],
          [
            8,
            9
          ]
        ],
        [
          [
            2,
            4
          ],
          [
            7,
            5
          ]
        ]
      ],
      [
        "jajinmori",
        "base",
        [
          [
            0,
            6
          ],
          [
            3,
            7
          ],
          [
            6,
            8
          ],
          [
            9,
            9
          ]
        ],
        [
          [
            2,
            2
          ],
          [
            8,
            4
          ]
        ]
      ],
      [
        "jajinmori",
        "base",
        [
          [
            0,
            10
          ],
          [
            3,
            9
          ],
          [
            6,
            7
          ],
          [
            9,
            6
          ]
        ],
        [
          [
            2,
            4
          ],
          [
            8,
            2
          ]
        ]
      ]
    ]
  }
];
const GUIDE_STEPS=[
 ['1. 장단을 골라 보세요','장단 설정 탭에서 세마치, 굿거리 등 원하는 장단을 선택합니다. 장구 반주와 격자의 박·소박이 함께 바뀝니다.','rhythm'],
 ['2. 칸에 소리를 놓으세요','작곡 탭의 가야금 격자에서 음 하나를 클릭하세요. 세로는 음높이, 가로는 시간입니다. 장구 격자는 타격음을 입력합니다.','compose'],
 ['3. 같은 음을 다르게 연주해 보세요','입력된 가야금 음을 선택하고 오른쪽 음 편집창에서 농현이나 추성, 강약, 음 길이를 설정한 뒤 적용하세요. 기본음 듣기와 주법 듣기로 비교할 수 있습니다.','compose'],
 ['4. 정간보로 읽고 곡을 연결하세요','작곡 화면을 정간보로 전환해 율명과 구음을 살펴보세요. 위의 장단 연결 영역에서 구간을 추가하고 트랙 관리에서 악기를 겹칠 수 있습니다.','compose'],
 ['5. 재생하고 간직하세요','상단 재생으로 전체 곡을 듣고, 저장 · 내보내기에서 JSON 프로젝트, WAV 음악, PNG 또는 SVG 악보를 저장하세요.','project']
];
let guideIndex=0;
function makeDemo(id){
 const demo=DEMOS.find(d=>d.id===id);if(!demo)throw Error('예제곡 없음');
 const ts=[{id:'m1',kind:'melody',name:'가야금 1',volume:.82,mute:false},{id:'d1',kind:'drums',name:'장구 1',volume:.8,mute:false}];
 if(id==='cross')ts.push({id:'m2',kind:'melody',name:'가야금 2',volume:.48,mute:false});
 const cs=demo.clips.map(([preset,variant,mel,second],i)=>{
  const p=JANGDAN_PRESETS.find(p=>p[0]===preset),v=p[7].find(v=>v[0]===variant);
  const drum=(v?.[3]||p[6]).split(' ').flatMap((token,step)=>token==='.'?[]:[[step,{id:'j'+token[0],level:token.includes('!')?'strong':'medium'}]]);
  const notes=(ns)=>ns.map(([step,n,tech])=>[step,{id:'g'+n,level:'medium',technique:tech||'basic',duration:0}]);
  const map=[['m1',notes(mel)],['d1',drum]];if(id==='cross')map.push(['m2',notes(second||[])]);
  return {id:'c'+(i+1),preset,variant,tempo:id==='cross'&&preset==='jajinmori'?116:demo.tempo,notes:map};
 });
 return {format:'jeonggan-studio',version:2,title:demo.title,tracks:ts,clips:cs,activeClip:0,activeTracks:{melody:'m1',drums:'d1'},mix:{melody:.85,drums:.5},view:{reference:'C',label:'hanja',direction:'horizontal',mode:'grid',range:'5'}};
}
function freshProject(){const obj=makeDemo('spring');obj.title='나의 국악 곡';obj.clips=[{id:'c1',preset:'gutgeori',variant:'base',tempo:82,notes:[['m1',[]],['d1',[]]]}];return obj;}
async function openDemo(id,autoplay=false){const status=$('demo-feedback');try{const obj=makeDemo(id);checkProject(obj);if(!confirm('예제곡으로 현재 프로젝트를 바꿀까요? 실행 취소로 복구할 수 있습니다. 중요한 작업은 JSON으로 백업하세요.'))return;saveDraft();applySnapshot(obj);$('play-scope').value='song';saveDraft();showTab('compose');window.scrollTo(0,0);message('예제곡 · '+obj.title);if(status)status.textContent='';if(autoplay){if(!bankReady){message('예제곡은 열렸지만 기본 음원이 아직 연결되지 않았습니다. 음원 연결 후 재생해 주세요.');return;}if(ornamentLoading){message('시김새 음원 연결 중입니다. 연결 완료 후 재생을 눌러 주세요.');return;}await toggle();}else message('예제곡 · '+obj.title+' · 재생 버튼으로 들어 보세요.');}catch(e){const msg='예제곡 불러오기 실패: '+e.message;if(status)status.textContent=msg;message(msg);console.error(e);}}
function drawGuide(){const [title,desc]=GUIDE_STEPS[guideIndex];$('guide-progress').textContent=(guideIndex+1)+' / '+GUIDE_STEPS.length;$('guide-title').textContent=title;$('guide-description').textContent=desc;$('guide-prev').disabled=guideIndex===0;$('guide-next').textContent=guideIndex===GUIDE_STEPS.length-1?'처음으로':'다음 →';}
function initGuide(){
 const root=$('demo-list');for(const demo of DEMOS){const card=document.createElement('article');card.className='demo-card';const cap=document.createElement('small');cap.textContent=demo.subtitle;const title=document.createElement('h4');title.textContent=demo.title;const desc=document.createElement('p');desc.textContent=demo.desc;const btn=document.createElement('button');btn.type='button';btn.textContent='예제곡 열기';btn.onclick=()=>openDemo(demo.id);const play=document.createElement('button');play.type='button';play.textContent='▶ 열고 재생';play.onclick=()=>openDemo(demo.id,true);card.append(cap,title,desc,btn,play);root.append(card);}
 $('guide-prev').onclick=()=>{guideIndex=Math.max(0,guideIndex-1);drawGuide();};$('guide-next').onclick=()=>{guideIndex=(guideIndex+1)%GUIDE_STEPS.length;drawGuide();};$('guide-go').onclick=()=>showTab(GUIDE_STEPS[guideIndex][2]);
 $('open-guide').onclick=()=>showTab('guide');$('welcome-guide').onclick=()=>{showTab('guide');dismissWelcome();};$('welcome-close').onclick=dismissWelcome;
 $('new-project').onclick=()=>{if(!confirm('빈 프로젝트를 만들까요? 현재 곡은 실행 취소로 복원할 수 있습니다.'))return;saveDraft();const obj=freshProject();if(easyReady&&studioMode==='easy'){const p=JANGDAN_PRESETS.find(p=>p[0]==='gutgeori');obj.clips[0].notes[1][1]=p[6].split(' ').flatMap((t,s)=>t==='.'?[]:[[s,{id:'j'+t[0],level:t.includes('!')?'strong':'medium'}]]);}applySnapshot(obj);saveDraft();showTab('compose');message(easyReady&&studioMode==='easy'?'새 프로젝트 · 장구 반주 위에 선율을 놓아 보세요.':'새 프로젝트 · 빈 격자에서 시작');};
 try{$('welcome-panel').hidden=localStorage.getItem('jeonggan-welcome-v1')==='seen';}catch(e){}
 drawGuide();
}
function dismissWelcome(){$('welcome-panel').hidden=true;try{localStorage.setItem('jeonggan-welcome-v1','seen');}catch(e){}}
