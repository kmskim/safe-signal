/* 재난 API 확정 시 이 파일의 id / label / icon / 기본 수신값을 교체하고
   API의 재난 코드를 이 id로 매핑하세요. 현재는 시연용 임시 분류입니다. */
window.JSafeDisasters = {
  types: [
    {id:'quake',label:'지진',icon:'quake',defaultOn:true},
    {id:'tsunami',label:'쓰나미',icon:'alert',defaultOn:true},
    {id:'rain',label:'호우',icon:'rain',defaultOn:true},
    {id:'typhoon',label:'태풍',icon:'typhoon',defaultOn:true},
    {id:'fire',label:'화재',icon:'fire',defaultOn:false},
    {id:'snow',label:'폭설',icon:'alert',defaultOn:false},
    {id:'heat',label:'열사병',icon:'alert',defaultOn:false}
  ],
  demoAlert:{title:'지진 긴급 알림 예시',area:'도쿄도 · 신주쿠구 (예시)',description:'재난 API에서 긴급 알림이 도착했을 때 표시되는 화면입니다. 현재는 시연이며 실제 재난이 아닙니다.',demo:true}
};
