
// 긴급 모드는 로그인 후 지도에서만: 비로그인 첫 화면에서는 인트로를 그대로 보여 줌
(function(){
  const b=document.body, emgOn=()=>{try{return !!sessionStorage.getItem('jsafe-active-alert')}catch(e){return false}};
  const sync=()=>{const on=b.classList.contains('logged')&&emgOn();b.classList.toggle('emergency',on);document.querySelectorAll('[data-emg]').forEach(e=>e.hidden=!on);};
  sync();document.addEventListener('auth',()=>setTimeout(sync,0));
})();
