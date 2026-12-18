/*
 * J-Safe 공통 우측 도구
 *
 * 1. 공통 HTML 생성
 * 2. 사이드 팝업 열기 / 닫기
 * 3. AI 재난 도우미
 * 4. 일본어 의사소통 카드
 * 5. 재난 알림 및 긴급 모드
 */

(() => {

    // ==================================================
    // 1. 공통 함수 및 HTML 생성
    // ==================================================

    // HTML 요소 찾기
    function q(selector, root = document) {
        return root.querySelector(selector);
    }

    // SVG 아이콘 불러오기
    function icon(name) {
        return `
            <svg aria-hidden="true" viewBox="0 0 24 24">
                <use href="#${name}"></use>
            </svg>
        `;
    }

    // 사용자 입력을 HTML에 안전하게 출력
    function safe(text) {
        return String(text ?? '').replace(
            /[&<>"']/g,
            character => '&#' + character.charCodeAt(0) + ';'
        );
    }

    // 공통 사이드 도구 영역 생성
    const root = document.createElement('div');

    root.id = 'jsafe-tools';

    root.innerHTML = `

        <!-- 우측 하단 고정 버튼 -->
        <aside class="quick-rail" aria-label="안전 도구">

            <button type="button"
                    data-open-tool="ai"
                    aria-haspopup="dialog">

                ${icon('chat')}
                <span>AI 도우미</span>

            </button>

            <button type="button"
                    data-open-tool="cards"
                    aria-haspopup="dialog">

                ${icon('globe')}
                <span>의사소통</span>

            </button>

        </aside>


        <!-- 공통 사이드 팝업 -->
        <dialog class="quick-dialog"
                id="quick-dialog"
                aria-labelledby="quick-title">

            <div class="quick-head">

                <div>
                    <small>J-Safe</small>
                    <h2 id="quick-title"></h2>
                </div>

                <button class="quick-close"
                        type="button"
                        aria-label="닫기">

                    ${icon('close')}

                </button>

            </div>


            <!-- AI 재난 도우미 -->
            <section id="quick-ai"
                     class="quick-content"
                     hidden>

                <p class="quick-note">
                    AI 답변 시연 · Gemini 및 실제 위치 미연동
                </p>

                <!-- 채팅 내용 -->
                <div class="quick-log"
                     id="quick-log"
                     role="log"
                     aria-live="polite">

                    <div class="quick-msg assistant">
                        안녕하세요. 재난 상황에서 궁금한 내용을
                        입력하거나 아래 예시 질문을 눌러보세요.
                    </div>

                </div>

                <!-- 추천 질문 -->
                <div class="quick-suggest">

                    <button type="button">
                        대피소 찾기
                    </button>

                    <button type="button">
                        도움 요청 일본어
                    </button>

                    <button type="button">
                        재난 정보 확인
                    </button>

                </div>

                <!-- 질문 입력 및 전송 -->
                <form id="quick-ask">

                    <input id="quick-input"
                           placeholder="궁금한 내용을 입력하세요"
                           aria-label="AI 질문"
                           maxlength="500"
                           required>

                    <button type="submit"
                            aria-label="질문 보내기">

                        ${icon('send')}

                    </button>

                </form>

            </section>


            <!-- 일본어 의사소통 카드 -->
            <section id="quick-cards"
                     class="quick-content"
                     hidden>

                <p class="quick-note">
                    필요한 문장을 선택해 보여주거나
                    일본어 음성으로 들려주세요.
                </p>

                <!-- 분류 버튼 -->
                <div class="quick-filters"
                     id="quick-card-filters">
                </div>

                <!-- 카드 목록 -->
                <div class="quick-card-list"
                     id="quick-card-list">
                </div>

            </section>

        </dialog>


        <!-- 재난 긴급 알림 팝업 -->
        <dialog id="jsafe-alert-dialog"
                class="alert-popup"
                aria-labelledby="jsafe-alert-title">

            <div class="alert-top">

                <span class="alert-symbol">
                    ${icon('alert')}
                </span>

                <button type="button"
                        class="alert-close"
                        aria-label="알림 닫기">

                    ${icon('close')}

                </button>

            </div>

            <div class="alert-inner">

                <span class="alert-kicker"
                      id="jsafe-alert-kicker">
                    긴급 알림 · 시연
                </span>

                <h2 id="jsafe-alert-title"></h2>

                <p class="alert-area"
                   id="jsafe-alert-area">
                </p>

                <p id="jsafe-alert-body"></p>

                <div class="alert-demo-note"
                     id="jsafe-alert-note">

                    실제 재난이 아닙니다.
                    API 연동 전 화면 시연입니다.

                </div>

                <div class="alert-actions">

                    <a href="${document.documentElement.dataset.shelterUrl}">
                        대피소 지도 보기 ${icon('arrow')}
                    </a>

                    <button type="button"
                            class="alert-confirm">

                        알림 확인

                    </button>

                </div>

            </div>

        </dialog>

    `;

    // 생성한 HTML을 현재 페이지에 추가
    document.body.append(root);


    // ==================================================
    // 2. 사이드 팝업 열기 / 닫기
    // ==================================================

    const dialog = q('#quick-dialog');
    const alertDialog = q('#jsafe-alert-dialog');
    const rail = q('.quick-rail');

    let lastTrigger = null;


    // 사이드 팝업 열기
    function openTool(type, trigger) {

        if (type !== 'ai' && type !== 'cards') {
            return;
        }

        lastTrigger = trigger || q(`[data-open-tool="${type}"]`);

        // AI 도우미 선택
        if (type === 'ai') {

            q('#quick-title').textContent = 'AI 재난 도우미';

            q('#quick-ai').hidden = false;
            q('#quick-cards').hidden = true;

        // 의사소통 카드 선택
        } else {

            q('#quick-title').textContent = '일본어 의사소통 카드';

            q('#quick-ai').hidden = true;
            q('#quick-cards').hidden = false;
        }

        // 팝업이 닫혀 있다면 열기
        if (!dialog.open) {
            dialog.showModal();
        }
    }


    // 우측 사이드 버튼 클릭
    rail.addEventListener('click', function(event) {

        const button = event.target.closest('[data-open-tool]');

        if (button) {
            openTool(button.dataset.openTool, button);
        }

    });


    // 닫기 버튼
    q('.quick-close').onclick = function() {

        dialog.close();

    };


    // 팝업 바깥 영역 클릭 시 닫기
    dialog.addEventListener('click', function(event) {

        if (event.target === dialog) {
            dialog.close();
        }

    });


    // 팝업 종료 시 음성 재생 중단
    dialog.addEventListener('close', function() {

        try {

            window.speechSynthesis?.cancel();

            lastTrigger?.focus({
                preventScroll: true
            });

        } catch (error) {
            // 음성 또는 포커스 기능 미지원
        }

    });


    // ==================================================
    // 3. AI 재난 도우미
    // ==================================================

    const log = q('#quick-log');


    // 질문에 대한 답변 생성
    // TODO : 이후 Spring Boot Controller와 연결
    function say(question) {
		
		fetch('/api/ai/test')

		.then(function(response) {
		    return response.text();
		})

		.then(function(data) {
		    console.log(data);
		})

		.catch(function(error) {
		    console.error('서버 연결 실패:', error);
		});

        let answer = '';

        // 일본어 관련 질문
        if (question.includes('일본어')) {

            answer = '도와주세요: たすけてください. '
                   + '의사소통 도구에서 일본어 문장을 더 확인할 수 있어요.';

        // 대피소 관련 질문
        } else if (question.includes('대피소')) {

            answer = '지도 · 대피소에서 주변 시설 검색과 선택 기능을 확인할 수 있어요. '
                   + '현재 시설과 경로는 시연 데이터예요.';

        // 재난 관련 질문
        } else if (question.includes('재난')
                || question.includes('지진')) {

            answer = '재난 가이드에서 유형별 행동요령을 확인할 수 있어요. '
                   + '현재 AI와 실시간 알림 API는 연결되지 않았으므로 '
                   + '실제 재난 정보는 공식 안내를 확인하세요.';

        // 그 외 질문
        } else {

            answer = '현재는 시연용 응답입니다. '
                   + '실제 AI API 연동 후 질문에 맞는 답변을 받을 수 있어요.';
        }


        // 대피소 관련 질문이라면 지도 링크 추가
        let shelterLink = '';

        if (question.includes('대피소')) {

            shelterLink = `
                <a href="${document.documentElement.dataset.shelterUrl}">
                    지도 열기 →
                </a>
            `;
        }


        // 사용자 질문과 도우미 답변 화면 출력
        log.insertAdjacentHTML('beforeend', `

            <div class="quick-msg mine">
                ${safe(question)}
            </div>

            <div class="quick-msg assistant">
                ${safe(answer)}
                ${shelterLink}
            </div>

        `);


        // 최신 답변이 보이도록 스크롤 이동
        log.scrollTop = log.scrollHeight;

    }


    // 추천 질문 버튼 클릭
    q('.quick-suggest').onclick = function(event) {

        const button = event.target.closest('button');

        if (button) {
            say(button.textContent.trim());
        }

    };


    // 질문 입력 후 전송
    q('#quick-ask').onsubmit = function(event) {

        // 페이지 새로고침 방지
        event.preventDefault();

        const input = q('#quick-input');
        const question = input.value.trim();

        // 입력된 질문이 있다면
        if (question) {

            say(question);

            // 입력창 초기화
            input.value = '';

            // 입력창으로 포커스 이동
            input.focus();
        }

    };


    // ==================================================
    // 4. 일본어 의사소통 카드
    // ==================================================

    /*
     * 카드 데이터 구조
     *
     * [0] 분류
     * [1] 한국어
     * [2] 일본어
     * [3] 로마자 발음
     */

    const cards = [

        [
            '긴급',
            '도와주세요',
            'たすけてください',
            'tasukete kudasai'
        ],

        [
            '대피',
            '대피소는 어디예요?',
            'ひなんじょは どこですか',
            'hinanjo wa doko desu ka'
        ],

        [
            '의료',
            '다쳤어요. 병원에 가고 싶어요',
            'けがを しました。びょういんに いきたいです',
            'kega o shimashita. byōin ni ikitai desu'
        ],

        [
            '소통',
            '한국어를 할 수 있는 사람이 있나요?',
            'かんこくごを はなせる ひとは いますか',
            'kankokugo o hanaseru hito wa imasu ka'
        ],

        [
            '생활',
            '물과 음식이 필요해요',
            'みずと たべものが ひつようです',
            'mizu to tabemono ga hitsuyō desu'
        ],

        [
            '연락',
            '휴대폰을 충전할 수 있나요?',
            'けいたいを じゅうでん できますか',
            'keitai o jūden dekimasu ka'
        ],

        [
            '교통',
            '전철은 언제 다시 다녀요?',
            'でんしゃは いつ うごきますか',
            'densha wa itsu ugokimasu ka'
        ]

    ];


    // 현재 선택된 분류
    let filter = '전체';


    // 의사소통 카드 화면 출력
    function drawCards() {

        // 1. 분류 목록 생성
        const categories = ['전체'];

        for (const card of cards) {

            categories.push(card[0]);

        }


        // 2. 분류 버튼 생성
        let filterHtml = '';

        for (const category of categories) {

            filterHtml += `

                <button type="button"
                        data-card-filter="${category}"
                        aria-pressed="${category === filter}">

                    ${category}

                </button>

            `;
        }

        q('#quick-card-filters').innerHTML = filterHtml;


        // 3. 의사소통 카드 생성
        let cardHtml = '';

        for (let i = 0; i < cards.length; i++) {

            const card = cards[i];

            const category = card[0];
            const korean = card[1];
            const japanese = card[2];
            const pronunciation = card[3];


            // 선택한 분류가 아니라면 건너뛰기
            if (filter !== '전체' && category !== filter) {
                continue;
            }


            cardHtml += `

                <article class="quick-phrase">

                    <small>${category}</small>

                    <p>${korean}</p>

                    <strong lang="ja">
                        ${japanese}
                    </strong>

                    <span>${pronunciation}</span>

                    <button type="button"
                            data-speak="${i}"
                            aria-label="일본어로 듣기">

                        ${icon('sound')}

                    </button>

                </article>

            `;
        }

        // 카드 목록 출력
        q('#quick-card-list').innerHTML = cardHtml;

    }


    // 분류 버튼 클릭
    q('#quick-card-filters').onclick = function(event) {

        const button = event.target.closest('[data-card-filter]');

        if (button) {

            filter = button.dataset.cardFilter;

            drawCards();
        }

    };


    // 일본어 음성 재생
    q('#quick-card-list').onclick = function(event) {

        const button = event.target.closest('[data-speak]');

        if (!button) {
            return;
        }

        try {

            // 기존 음성 중단
            speechSynthesis.cancel();

            // 선택한 카드 번호
            const index = Number(button.dataset.speak);

            // 일본어 문장 가져오기
            const japanese = cards[index][2];

            // 음성 객체 생성
            const utterance = new SpeechSynthesisUtterance(japanese);

            // 일본어 설정
            utterance.lang = 'ja-JP';

            // 음성 재생 속도
            utterance.rate = 0.9;

            // 음성 출력
            speechSynthesis.speak(utterance);

        } catch (error) {

            button.setAttribute(
                'title',
                '이 브라우저에서는 음성 지원이 없어요'
            );

        }

    };


    // 최초 의사소통 카드 화면 출력
    drawCards();


    // ==================================================
    // 5. 재난 알림 및 긴급 모드
    // ==================================================

    // 실제 재난 API 연동 시 검증된 데이터를 전달할 부분
    // 백그라운드 푸시, 위치 권한 등은 별도 서버 구현 필요

    const mode = q('#mode-toggle');
    const demo = window.JSafeDisasters.demoAlert;

    let active = null;


    // 긴급 모드 활성화 및 해제
    function setMode(on, data) {

        // 현재 재난 정보 설정
        active = on ? (data || demo) : null;

        // body의 emergency 클래스 추가 및 제거
        document.body.classList.toggle('emergency', on);


        // 긴급 모드 버튼 변경
        if (mode) {

            const label = on
                ? '긴급 모드 해제'
                : '긴급 모드 시연';

            mode.setAttribute('aria-pressed', String(on));

            q('span', mode).textContent = label;

            mode.setAttribute('aria-label', label);
        }


        // 긴급 모드 전용 요소 표시
        document.querySelectorAll('[data-emg]')
            .forEach(function(element) {

                element.hidden = !on;

            });


        // 현재 재난 정보 출력
        if (on) {

            document.querySelectorAll('[data-active-title]')
                .forEach(function(element) {

                    element.textContent = active.title;

                });

            document.querySelectorAll('[data-active-description]')
                .forEach(function(element) {

                    element.textContent = active.description;

                });

            document.querySelectorAll('.emg-strip')
                .forEach(function(element) {

                    q('b', element).textContent = active.title;

                    q('span', element).textContent = active.demo
                        ? '실제 재난 정보가 아닙니다.'
                        : active.area;

                });
        }


        // 긴급 모드 상태 저장
        try {

            if (on) {

                sessionStorage.setItem(
                    'jsafe-active-alert',
                    JSON.stringify(active)
                );

            } else {

                sessionStorage.removeItem('jsafe-active-alert');

            }

        } catch (error) {
            // 브라우저 저장소 사용 불가
        }


        // 다른 JavaScript에 긴급 모드 변경 정보 전달
        document.dispatchEvent(

            new CustomEvent('jsafe:mode', {

                detail: {
                    on: on,
                    alert: active
                }

            })

        );

    }


    // 재난 알림 팝업 표시
    function showDisasterAlert(data = demo) {

        // 재난 데이터 형식 정리
        const normalized = {

            title: String(
                data.title || '긴급 재난 알림'
            ),

            area: String(
                data.area || '지역 정보 없음'
            ),

            description: String(
                data.description || '추가 정보 확인 필요'
            ),

            demo: data.demo !== false

        };


        // 긴급 모드 활성화
        setMode(true, normalized);


        // 재난 상세정보 출력
        q('#jsafe-alert-title').textContent = normalized.title;

        q('#jsafe-alert-area').textContent = normalized.area;

        q('#jsafe-alert-body').textContent = normalized.description;

        q('#jsafe-alert-kicker').textContent = normalized.demo
            ? '긴급 알림 · 시연'
            : '긴급 재난 알림';

        q('#jsafe-alert-note').hidden = !normalized.demo;


        // 기존 사이드 팝업 닫기
        if (dialog.open) {
            dialog.close();
        }

        // 재난 알림 팝업 열기
        if (!alertDialog.open) {
            alertDialog.showModal();
        }

    }


    // 긴급 모드 버튼 클릭
    mode?.addEventListener('click', function() {

        if (active) {

            if (alertDialog.open) {
                alertDialog.close();
            }

            setMode(false);

        } else {

            showDisasterAlert(demo);

        }

    });


    // 재난 알림 닫기
    function closeAlert() {

        alertDialog.close();

    }

    q('.alert-close').onclick = closeAlert;

    q('.alert-confirm').onclick = closeAlert;


    // 재난 알림 외부 클릭
    alertDialog.addEventListener('click', function(event) {

        if (event.target === alertDialog) {
            alertDialog.close();
        }

    });


    // 다른 화면에서 재난 알림 열기
    document.addEventListener('click', function(event) {

        if (event.target.closest('[data-show-alert]')) {

            showDisasterAlert(active || demo);

        }

    });


    // 다른 JavaScript에서도 사용할 수 있도록 함수 공개
    window.JSafe = {

        ...(window.JSafe || {}),

        showDisasterAlert,
        openTool

    };


    // 재난 이벤트 발생 시 알림 표시
    window.addEventListener('jsafe:disaster', function(event) {

        showDisasterAlert(event.detail || demo);

    });


    // 페이지 이동 시 기존 긴급 모드 복원
    try {

        const savedAlert = JSON.parse(

            sessionStorage.getItem('jsafe-active-alert') || 'null'

        );

        if (savedAlert) {

            setMode(true, savedAlert);

        }

    } catch (error) {
        // 저장된 정보가 없거나 읽을 수 없는 경우
    }


    // URL 끝에 #ai 또는 #cards가 있는 경우 해당 팝업 열기
    if (location.hash === '#ai'
            || location.hash === '#cards') {

        openTool(location.hash.slice(1));

    }

})();