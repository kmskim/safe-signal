(function () {
  const POLL_MS = 5000;   // 5초마다 확인
  const SEVERITY_TEXT = { 1: '정보', 2: '주의', 3: '위험' };

  let lastId = 0;
  let timerId = null;

  // 페이지에 없을 수도 있는 요소들 (없으면 null)
  const listEl = document.getElementById('alert-list');
  const badgeEl = document.getElementById('alert-badge');
  const toastEl = document.getElementById('alert-toast');

  function makeItem(a) {
    const li = document.createElement('li');
    li.dataset.id = a.alertId;
    li.className = 'sev' + a.severity + (a.readYn === 'N' ? ' unread' : '');

    const head = document.createElement('strong');
    head.textContent = '[' + (SEVERITY_TEXT[a.severity] || '정보') + '] ' + a.title;

    const detail = document.createElement('div');
    const mag = a.magnitude != null ? ' / 규모 ' + a.magnitude : '';
    detail.textContent = String(a.occurredAt ?? '').replace('T', ' ') + mag;

    li.append(head, detail);
    li.addEventListener('click', () => markRead(a.alertId, li));
    return li;
  }

  async function api(url, options) {
    const res = await fetch(url, options);
    if (res.status === 401) {          // 로그인 안 한 상태: 조용히 멈춤
      stopPolling();
      throw new Error('401');
    }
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

  async function markRead(alertId, li) {
    await api(`/api/alerts/${alertId}/read`, { method: 'POST' });
    li.classList.remove('unread');
    refreshBadge();
  }

  function showToast(a) {
    if (!toastEl) return;
    toastEl.textContent = '새 재난 알림: ' + a.title;
    toastEl.style.display = 'block';
    setTimeout(() => { toastEl.style.display = 'none'; }, 4000);
  }

  async function init() {
    try {
      const alerts = await api('/api/alerts?limit=20');
      if (listEl) alerts.forEach(a => listEl.append(makeItem(a)));
      if (alerts.length > 0) lastId = Math.max(...alerts.map(a => a.alertId));
      await refreshBadge();
    } catch (e) {
      if (e.message === '401') return;       // 로그인 안 했으면 폴링 시작 안 함
      console.error('초기 로딩 실패', e);
    }
    timerId = setInterval(poll, POLL_MS);
  }

  async function poll() {
    try {
      const fresh = await api(`/api/alerts/new?afterId=${lastId}`);
      if (fresh.length === 0) return;
      lastId = Math.max(lastId, ...fresh.map(a => a.alertId));
      if (listEl) fresh.slice().reverse().forEach(a => listEl.prepend(makeItem(a)));
      showToast(fresh[0]);                   // 가장 최신 알림으로 토스트
      refreshBadge();
    } catch (e) {
      if (e.message !== '401') console.error('알림 확인 실패', e);
    }
  }

  init();
})();