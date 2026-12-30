(function () {
  const POLL_MS = 5000;               // 5초마다 새 알림 확인
  const SHOW_UNREAD_ON_LOAD = true;   // 페이지를 열 때 안 읽은 알림도 알림창으로 띄울지 (false면 새로 오는 것만)

  const I18N = {
    ko: { confirm: '확인', head: '재난 알림', mag: '규모', more: '다른 알림 {n}건 대기 중', sev: { 1: '정보', 2: '주의', 3: '위험' } },
    zh: { confirm: '确认', head: '灾害通知', mag: '震级', more: '还有 {n} 条待确认', sev: { 1: '信息', 2: '注意', 3: '危险' } },
    ja: { confirm: '確認', head: '災害通知', mag: 'マグニチュード', more: '他に {n} 件あります', sev: { 1: '情報', 2: '注意', 3: '危険' } },
    en: { confirm: 'OK', head: 'Disaster Alert', mag: 'Magnitude', more: '{n} more pending', sev: { 1: 'Info', 2: 'Caution', 3: 'Danger' } }
  };
  const htmlLang = (document.documentElement.lang || 'ko').slice(0, 2).toLowerCase();
  let T = I18N[htmlLang] || I18N.ko;

  // 서버가 알려준 회원 언어로 버튼, 라벨 언어를 맞춤
  function adoptLang(list) {
    const found = list.find(a => a.lang && I18N[a.lang]);
    if (found) T = I18N[found.lang];
  }

  let lastId = 0;
  let timerId = null;

  const listEl = document.getElementById('alert-list');    // 없는 페이지도 있음
  const badgeEl = document.getElementById('alert-badge');

  // ---------- 공통 ----------
  async function api(url, options) {
    const res = await fetch(url, options);
    if (res.status === 401) { stopPolling(); throw new Error('401'); }
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  }

  function stopPolling() {
    if (timerId) { clearInterval(timerId); timerId = null; }
  }

  async function refreshBadge() {
    if (!badgeEl) return;
    const data = await api('/api/alerts/unread-count');
    badgeEl.textContent = data.count;
    badgeEl.style.display = data.count > 0 ? 'inline-block' : 'none';
  }

  function detailText(a) {
	if (a.detail) return a.detail;      // ← 추가
    const mag = a.magnitude != null ? ' / ' + T.mag + ' ' + a.magnitude : '';
    return String(a.occurredAt ?? '').replace('T', ' ') + mag;
  }

  // ---------- 목록 (alert-list가 있는 페이지만) ----------
  function makeItem(a) {
    const li = document.createElement('li');
    li.dataset.id = a.alertId;
    li.className = 'sev' + a.severity + (a.readYn === 'N' ? ' unread' : '');

    const head = document.createElement('strong');
    head.textContent = '[' + (T.sev[a.severity] || T.sev[1]) + '] ' + a.title;
    const detail = document.createElement('div');
    detail.textContent = detailText(a);

    li.append(head, detail);
    li.addEventListener('click', async () => {
      try {
        await api(`/api/alerts/${a.alertId}/read`, { method: 'POST' });
        li.classList.remove('unread');
        refreshBadge();
      } catch (e) { console.error('읽음 처리 실패', e); }
    });
    return li;
  }

  function markListItemRead(alertId) {
    const li = listEl && listEl.querySelector('li[data-id="' + alertId + '"]');
    if (li) li.classList.remove('unread');
  }

  // ---------- 알림창 (확인 누를 때까지 유지) ----------
  const queue = [];          // 대기 중인 알림
  const seen = new Set();    // 이미 큐에 넣은 알림 (중복 방지)
  let showing = null;        // 지금 화면에 떠 있는 알림
  let overlay, dialog, mSev, mHead, mTitle, mDetail, mMore, mBtn;

  function buildModal() {
    if (overlay) return;
    overlay = document.createElement('div');
    overlay.id = 'alert-modal-overlay';

    dialog = document.createElement('div');
    dialog.className = 'alert-dialog';
    dialog.setAttribute('role', 'alertdialog');
    dialog.setAttribute('aria-modal', 'true');

    const head = document.createElement('div');
    head.className = 'ad-head';
    mSev = document.createElement('span'); mSev.className = 'ad-sev';
    mHead = document.createElement('span');
    head.append(mSev, mHead);

    mTitle = document.createElement('div'); mTitle.className = 'ad-title';
    mDetail = document.createElement('div'); mDetail.className = 'ad-detail';
    mMore = document.createElement('div'); mMore.className = 'ad-more';
    mBtn = document.createElement('button'); mBtn.type = 'button'; mBtn.className = 'ad-confirm';
    mBtn.textContent = T.confirm;
    mBtn.addEventListener('click', confirmCurrent);

    // Tab 키로 버튼 밖으로 나가지 못하게 (확인만 누를 수 있음)
    dialog.addEventListener('keydown', e => { if (e.key === 'Tab') { e.preventDefault(); mBtn.focus(); } });

    dialog.append(head, mTitle, mDetail, mMore, mBtn);
    overlay.append(dialog);
    document.body.append(overlay);
  }

  function updateMore() {
    if (!mMore) return;
    mMore.textContent = queue.length > 0 ? T.more.replace('{n}', queue.length) : '';
  }

  function renderModal(a) {
    buildModal();
    dialog.className = 'alert-dialog sev' + a.severity;
    mSev.textContent = T.sev[a.severity] || T.sev[1];
    mHead.textContent = T.head;
    mTitle.textContent = a.title;
    mDetail.textContent = detailText(a);
    updateMore();
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
    mBtn.disabled = false;
    mBtn.focus();
  }

  function closeModal() {
    if (overlay) overlay.classList.remove('open');
    document.body.style.overflow = '';
  }

  function enqueue(a) {
    if (seen.has(a.alertId)) return;
    seen.add(a.alertId);
    queue.push(a);
    if (!showing) showNext(); else updateMore();
  }

  function showNext() {
    if (queue.length === 0) {
      showing = null;
      closeModal();
      onQueueEmpty();
      return;
    }
    showing = queue.shift();
    renderModal(showing);
  }

  async function confirmCurrent() {
    const a = showing;
    if (!a) return;
    mBtn.disabled = true;
    try {
      await api(`/api/alerts/${a.alertId}/read`, { method: 'POST' });
      markListItemRead(a.alertId);
      refreshBadge();
    } catch (e) {
      console.error('읽음 처리 실패 (다음에 다시 뜰 수 있음)', e);
    }
    onConfirmed(a);
    showNext();
  }

  // 나중에 채울 자리
  function onConfirmed(alert) {
    // TODO 2번: 확인을 누르면 비상연락처 알림창 띄우기
  }
  function onQueueEmpty() {
    // TODO 3번: 알림을 전부 확인하면 친구 페이지로 이동
  }

  // ---------- 시작과 폴링 ----------
  async function init() {
    try {
      const alerts = await api('/api/alerts?limit=20');       // 최신순
	  adoptLang(alerts);                                       // ← 추가
      if (listEl) alerts.forEach(a => listEl.append(makeItem(a)));
      if (alerts.length > 0) lastId = Math.max(...alerts.map(a => a.alertId));
      await refreshBadge();
      if (SHOW_UNREAD_ON_LOAD) alerts.filter(a => a.readYn === 'N').forEach(enqueue);
    } catch (e) {
      if (e.message === '401') return;     // 로그인 안 했으면 아무것도 안 함
      console.error('초기 로딩 실패', e);
    }
    timerId = setInterval(poll, POLL_MS);
  }

  async function poll() {
    try {
      const fresh = await api(`/api/alerts/new?afterId=${lastId}`);   // 최신순
	  adoptLang(fresh);                                                 // ← 추가
	        if (fresh.length === 0) return;
      lastId = Math.max(lastId, ...fresh.map(a => a.alertId));
      if (listEl) fresh.slice().reverse().forEach(a => listEl.prepend(makeItem(a)));
      fresh.forEach(enqueue);
      refreshBadge();
    } catch (e) {
      if (e.message !== '401') console.error('알림 확인 실패', e);
    }
  }

  init();
})();