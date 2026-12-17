
{

$('#f-info').onsubmit=e=>{e.preventDefault();$('#p-name').textContent=$('#m-name').value.trim()||'여행자';$('#p-av').textContent=($('#m-name').value.trim()||'여')[0];toast('내 정보를 저장했어요')};
$('#f-loc').onchange=e=>{if(e.target.type=='checkbox')toast(e.target.checked?'켰어요':'껐어요')};
let pref=null;try{pref=JSON.parse(localStorage.getItem('jsafe-disaster-prefs')||'null')}catch(e){}
$('#disaster-prefs').innerHTML=JSafeDisasters.types.map(t=>`<label><input type="checkbox" value="${esc(t.id)}" ${((Array.isArray(pref)?pref.includes(t.id):t.defaultOn)?'checked':'')}>${esc(t.label)}</label>`).join('');
$('#f-alert').onsubmit=e=>{e.preventDefault();try{localStorage.setItem('jsafe-disaster-prefs',JSON.stringify([...$('#disaster-prefs').querySelectorAll('input:checked')].map(i=>i.value)))}catch(e){};toast('알림 설정을 저장했어요 (시연)')};
$('#bye-ok').onchange=e=>$('#bye').disabled=!e.target.checked;
$('#bye').onclick=()=>{toast('시연이라 실제로 탈퇴되지 않아요. 실제 구현은 DEL_YN = Y 로 처리해요')};

}
