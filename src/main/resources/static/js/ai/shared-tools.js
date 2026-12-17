/* 공통 UI: 모든 페이지에 같은 우측 도구와 알림 모달을 생성합니다. */
(() => {
  const q=(s,root=document)=>root.querySelector(s);
  const icon=n=>`<svg aria-hidden="true" viewBox="0 0 24 24"><use href="#${n}"></use></svg>`;
  const safe=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  const root=document.createElement('div');root.id='jsafe-tools';
  root.innerHTML=`<aside class="quick-rail" aria-label="안전 도구">
    <button type="button" data-open-tool="ai" aria-haspopup="dialog">${icon('chat')}<span>AI 도우미</span></button>
    <button type="button" data-open-tool="cards" aria-haspopup="dialog">${icon('globe')}<span>의사소통</span></button>
  </aside>
  <dialog class="quick-dialog" id="quick-dialog" aria-labelledby="quick-title"><div class="quick-head"><div><small>J-Safe</small><h2 id="quick-title"></h2></div><button class="quick-close" type="button" aria-label="닫기">${icon('close')}</button></div>
    <section id="quick-ai" class="quick-content" hidden><p class="quick-note">AI 답변 시연 · Gemini 및 실제 위치 미연동</p><div class="quick-log" id="quick-log" role="log" aria-live="polite"><div class="quick-msg assistant">안녕하세요. 재난 상황에서 궁금한 내용을 입력하거나 아래 예시 질문을 눌러보세요.</div></div>
      <div class="quick-suggest"><button type="button">대피소 찾기</button><button type="button">도움 요청 일본어</button><button type="button">재난 정보 확인</button></div>
      <form id="quick-ask"><input id="quick-input" placeholder="궁금한 내용을 입력하세요" aria-label="AI 질문" maxlength="500" required><button type="submit" aria-label="질문 보내기">${icon('send')}</button></form>
    </section>
    <section id="quick-cards" class="quick-content" hidden><p class="quick-note">필요한 문장을 선택해 보여주거나 일본어 음성으로 들려주세요.</p><div class="quick-filters" id="quick-card-filters"></div><div class="quick-card-list" id="quick-card-list"></div></section>
  </dialog>
  <dialog id="jsafe-alert-dialog" class="alert-popup" aria-labelledby="jsafe-alert-title"><div class="alert-top"><span class="alert-symbol">${icon('alert')}</span><button type="button" class="alert-close" aria-label="알림 닫기">${icon('close')}</button></div><div class="alert-inner"><span class="alert-kicker" id="jsafe-alert-kicker">긴급 알림 · 시연</span><h2 id="jsafe-alert-title"></h2><p class="alert-area" id="jsafe-alert-area"></p><p id="jsafe-alert-body"></p><div class="alert-demo-note" id="jsafe-alert-note">실제 재난이 아닙니다. API 연동 전 화면 시연입니다.</div><div class="alert-actions"><a href="${document.documentElement.dataset.shelterUrl}">대피소 지도 보기 ${icon('arrow')}</a><button type="button" class="alert-confirm">알림 확인</button></div></div></dialog>`;
  document.body.append(root);
  const dlg=q('#quick-dialog'), alert=q('#jsafe-alert-dialog'), rail=q('.quick-rail');
  let lastTrigger=null;
  function openTool(type,trigger){
    if(type!=='ai'&&type!=='cards')return;
    lastTrigger=trigger||q(`[data-open-tool="${type}"]`);
    q('#quick-title').textContent=type==='ai'?'AI 재난 도우미':'일본어 의사소통 카드';
    q('#quick-ai').hidden=type!=='ai';q('#quick-cards').hidden=type!=='cards';
    if(!dlg.open)dlg.showModal();
  }
  rail.addEventListener('click',e=>{const b=e.target.closest('[data-open-tool]');if(b)openTool(b.dataset.openTool,b)});
  q('.quick-close').onclick=()=>dlg.close();
  dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
  dlg.addEventListener('close',()=>{try{window.speechSynthesis?.cancel();lastTrigger?.focus({preventScroll:true})}catch(e){}});
  const log=q('#quick-log');
  function say(question){
    const answer=question.includes('일본어')?'도와주세요: たすけてください. 의사소통 도구에서 일본어 문장을 더 확인할 수 있어요.':question.includes('대피소')?'지도 · 대피소에서 주변 시설 검색과 선택 기능을 확인할 수 있어요. 현재 시설과 경로는 시연 데이터예요.':question.includes('재난')||question.includes('지진')?'재난 가이드에서 유형별 행동요령을 확인할 수 있어요. 현재 AI와 실시간 알림 API는 연결되지 않았으므로 실제 재난 정보는 공식 안내를 확인하세요.':'현재는 시연용 응답입니다. 실제 AI API 연동 후 질문에 맞는 답변을 받을 수 있어요.';
    log.insertAdjacentHTML('beforeend',`<div class="quick-msg mine">${safe(question)}</div><div class="quick-msg assistant">${safe(answer)}${question.includes('대피소')?` <a href="${document.documentElement.dataset.shelterUrl}">지도 열기 →</a>`:''}</div>`);log.scrollTop=log.scrollHeight;
  }
  q('.quick-suggest').onclick=e=>{const b=e.target.closest('button');if(b)say(b.textContent)};
  q('#quick-ask').onsubmit=e=>{e.preventDefault();const input=q('#quick-input'),v=input.value.trim();if(v){say(v);input.value='';input.focus()}};
  const cards=[['긴급','도와주세요','たすけてください','tasukete kudasai'],['대피','대피소는 어디예요?','ひなんじょは どこですか','hinanjo wa doko desu ka'],['의료','다쳤어요. 병원에 가고 싶어요','けがを しました。びょういんに いきたいです','kega o shimashita. byōin ni ikitai desu'],['소통','한국어를 할 수 있는 사람이 있나요?','かんこくごを はなせる ひとは いますか','kankokugo o hanaseru hito wa imasu ka'],['생활','물과 음식이 필요해요','みずと たべものが ひつようです','mizu to tabemono ga hitsuyō desu'],['연락','휴대폰을 충전할 수 있나요?','けいたいを じゅうでん できますか','keitai o jūden dekimasu ka'],['교통','전철은 언제 다시 다녀요?','でんしゃは いつ うごきますか','densha wa itsu ugokimasu ka']];
  let filter='전체';
  function drawCards(){q('#quick-card-filters').innerHTML=['전체',...cards.map(c=>c[0])].map(c=>`<button type="button" data-card-filter="${c}" aria-pressed="${c===filter}">${c}</button>`).join('');q('#quick-card-list').innerHTML=cards.map((c,i)=>({c,i})).filter(({c})=>filter==='전체'||c[0]===filter).map(({c,i})=>`<article class="quick-phrase"><small>${c[0]}</small><p>${c[1]}</p><strong lang="ja">${c[2]}</strong><span>${c[3]}</span><button type="button" data-speak="${i}" aria-label="일본어로 듣기">${icon('sound')}</button></article>`).join('');}
  q('#quick-card-filters').onclick=e=>{const b=e.target.closest('[data-card-filter]');if(b){filter=b.dataset.cardFilter;drawCards()}};
  q('#quick-card-list').onclick=e=>{const b=e.target.closest('[data-speak]');if(!b)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(cards[+b.dataset.speak][2]);u.lang='ja-JP';u.rate=.9;speechSynthesis.speak(u)}catch(e){b.setAttribute('title','이 브라우저에서는 음성 지원이 없어요')}};
  drawCards();
  // 미래 API 연결 지점: 검증된 재난 데이터를 이 함수 또는 이벤트로 전달.
  // API·백그라운드 푸시·권한/지역 필터링은 별도 서버 구현 필요.
  const mode=q('#mode-toggle');let active=null;
  const demo=window.JSafeDisasters.demoAlert;
  function setMode(on,data){
    active=on?(data||demo):null;
    document.body.classList.toggle('emergency',on);
    if(mode){mode.setAttribute('aria-pressed',String(on));q('span',mode).textContent=on?'긴급 모드 해제':'긴급 모드 시연';mode.setAttribute('aria-label',on?'긴급 모드 해제':'긴급 모드 시연')}
    document.querySelectorAll('[data-emg]').forEach(e=>e.hidden=!on);
    if(on){document.querySelectorAll('[data-active-title]').forEach(e=>e.textContent=active.title);document.querySelectorAll('[data-active-description]').forEach(e=>e.textContent=active.description);document.querySelectorAll('.emg-strip').forEach(e=>{q('b',e).textContent=active.title;q('span',e).textContent=active.demo?'실제 재난 정보가 아닙니다.':active.area});}
    try{if(on)sessionStorage.setItem('jsafe-active-alert',JSON.stringify(active));else sessionStorage.removeItem('jsafe-active-alert')}catch(e){}
    document.dispatchEvent(new CustomEvent('jsafe:mode',{detail:{on,alert:active}}));
  }
  function showDisasterAlert(data=demo){
    const normalized={title:String(data.title||'긴급 재난 알림'),area:String(data.area||'지역 정보 없음'),description:String(data.description||'추가 정보 확인 필요'),demo:data.demo!==false};
    setMode(true,normalized);
    q('#jsafe-alert-title').textContent=normalized.title;q('#jsafe-alert-area').textContent=normalized.area;q('#jsafe-alert-body').textContent=normalized.description;q('#jsafe-alert-kicker').textContent=normalized.demo?'긴급 알림 · 시연':'긴급 재난 알림';q('#jsafe-alert-note').hidden=!normalized.demo;
    if(dlg.open)dlg.close();if(!alert.open)alert.showModal();
  }
  mode?.addEventListener('click',()=>{if(active){if(alert.open)alert.close();setMode(false)}else showDisasterAlert(demo)});
  q('.alert-close').onclick=q('.alert-confirm').onclick=()=>alert.close();
  alert.addEventListener('click',e=>{if(e.target===alert)alert.close()});
  document.addEventListener('click',e=>{if(e.target.closest('[data-show-alert]'))showDisasterAlert(active||demo)});
  window.JSafe={...(window.JSafe||{}),showDisasterAlert,openTool};
  window.addEventListener('jsafe:disaster',e=>showDisasterAlert(e.detail||demo));
  try{const a=JSON.parse(sessionStorage.getItem('jsafe-active-alert')||'null');if(a)setMode(true,a)}catch(e){}
  if(location.hash==='#ai'||location.hash==='#cards')openTool(location.hash.slice(1));
})();
