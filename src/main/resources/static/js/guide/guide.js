(() => {
    const languageSelect = document.querySelector('#guide-language');
    const pdfButton = document.querySelector('#guide-pdf-btn');
    const cards = document.querySelector('#gcards');
    const steps = document.querySelector('#steps');
    const phase = document.querySelector('#phase');

    const dataUrl = new URL(
        '../../data/guide-data.json',
        document.currentScript.src
    );

    const types = [
        { id: 'quake', icon: 'quake' },
        { id: 'tsunami', icon: 'alert' },
        { id: 'typhoon', icon: 'typhoon' },
        { id: 'rain', icon: 'rain' }
    ];

    let guideData = {};
    let language = 'ko';
    // 공통 헤더에서 선택한 언어를 기본값으로 사용
    const siteLanguage = window.JSafeI18n?.getLanguage();
    if (siteLanguage) languageSelect.value = siteLanguage;
    document.addEventListener('jsafe:languagechange', event => {
        const lang = event.detail?.language;
        if (!['ko','ja','en','zh'].includes(lang)) return;
        languageSelect.value = lang;
        if (guideData[lang]) {
            language = lang;
            renderGuide();
        }
    });
    let selected = 'quake';

    function escapeHtml(value) {
        return String(value).replace(/[&<>"']/g,
            char => '&#' + char.charCodeAt(0) + ';');
    }

    // 재난 가이드 화면 출력
    function renderGuide() {
        const data = guideData[language];
        const guide = data.guides[selected];

        document.querySelector('#guide-title').textContent =
            data.title;

        document.querySelector('#guide-description').textContent =
            data.description;

			pdfButton.textContent = data.pdf + ' ↓';
			pdfButton.disabled = false;

        // 재난 선택 카드
        cards.innerHTML = types.map(type => `
            <button type="button" class="gc"
                    data-id="${type.id}"
                    aria-pressed="${type.id === selected}">
                ${ic(type.icon)}
                <b>${escapeHtml(data.guides[type.id].label)}</b>
            </button>
        `).join('');

        // 핵심 행동요령
        steps.innerHTML = guide.phases[1].map((text, i) => `
            <div>
                <b>${escapeHtml(data.summary)} ${i + 1}</b>
                ${escapeHtml(text)}
            </div>
        `).join('');

        // 발생 전, 중, 후 행동요령
        phase.innerHTML = guide.phases.map((items, i) => `
            <div>
                <h4>
                    <i>${i + 1}</i>
                    ${escapeHtml(data.phaseTitles[i])}
                </h4>
                <ul>
                    ${items.map(text =>
                        `<li>${escapeHtml(text)}</li>`
                    ).join('')}
                </ul>
            </div>
        `).join('');

        // 공식 안전정보 안내
        let notice = document.querySelector('#guide-notice');

        if (!notice) {
            notice = document.createElement('p');
            notice.id = 'guide-notice';
            phase.after(notice);
        }

        notice.textContent = data.notice + ' ';

        const source = document.createElement('a');
        source.href = 'https://www.jma.go.jp/jma/indexe.html';
        source.textContent = 'JMA';
        source.target = '_blank';
        source.rel = 'noopener noreferrer';
        notice.append(source);
    }

    // 재난 선택 이벤트
    cards.addEventListener('click', event => {
        const button = event.target.closest('[data-id]');
        if (!button) return;
        selected = button.dataset.id;
        renderGuide();
    });

    // 언어 변경 이벤트
    languageSelect.addEventListener('change', event => {
        if (!guideData[event.target.value]) return;
        language = event.target.value;
        renderGuide();
    });

	// PDF 다운로드 이벤트
	pdfButton.addEventListener('click', () => {

	    window.location.href =
	        '/api/pdf/guide?language=' + encodeURIComponent(language);

	});
	
    // JSON 데이터 불러오기
    fetch(dataUrl)
        .then(response => {
            if (!response.ok) {
                throw new Error('Guide data loading failed');
            }
            return response.json();
        })
        .then(data => {
            guideData = data;
            language = guideData[languageSelect.value]
                ? languageSelect.value : 'ko';
            renderGuide();
        })
        .catch(error => {
            console.error('재난 가이드 로딩 실패:', error);
            phase.textContent = '가이드 정보를 불러오지 못했습니다.';
        });
})();