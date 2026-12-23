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

    function q(selector, root = document) {
        return root.querySelector(selector);
    }

    function icon(name) {
        return `
            <svg aria-hidden="true" viewBox="0 0 24 24">
                <use href="#${name}"></use>
            </svg>
        `;
    }

    function safe(text) {

        return String(text ?? '').replace(
            /[&<>"']/g,
            character => '&#' + character.charCodeAt(0) + ';'
        );

    }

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

                <p class="quick-note" id="quick-ai-note">
                    Gemini AI · 실시간 재난 및 위치 정보 미연동
                </p>


                <!-- 채팅 내용 -->
                <div class="quick-log"
                     id="quick-log"
                     role="log"
                     aria-live="polite">

                    <div class="quick-msg assistant quick-language-prompt">

                        <p lang="ko">
                            안녕하세요! J-Safe입니다.<br>
                            어떤 언어로 도와드릴까요?
                        </p>

                        <p class="quick-language-caption" lang="en">
                            Which language do you prefer?
                        </p>

                        <div class="quick-language-options"
                             id="quick-language-options">

                            <button type="button"
                                    data-lang="ko"
                                    aria-pressed="false">
                                한국어
                            </button>

                            <button type="button"
                                    data-lang="ja"
                                    aria-pressed="false">
                                日本語
                            </button>

                            <button type="button"
                                    data-lang="en"
                                    aria-pressed="false">
                                English
                            </button>

                            <button type="button"
                                    data-lang="zh"
                                    aria-pressed="false">
                                简体中文
                            </button>

                        </div>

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


                <!-- 질문 입력 -->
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

                <div class="quick-filters"
                     id="quick-card-filters">
                </div>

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

                    <a href="${document.documentElement.dataset.shelterUrl || '#'}">

                        대피소 지도 보기
                        ${icon('arrow')}

                    </a>

                    <button type="button"
                            class="alert-confirm">

                        알림 확인

                    </button>

                </div>

            </div>

        </dialog>

    `;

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

        lastTrigger = trigger ||
            q(`[data-open-tool="${type}"]`);


        if (type === 'ai') {

            q('#quick-title').textContent = getAiText().title;

            q('#quick-ai').hidden = false;
            q('#quick-cards').hidden = true;

        } else {

            q('#quick-title').textContent = '일본어 의사소통 카드';

            q('#quick-ai').hidden = true;
            q('#quick-cards').hidden = false;

        }


        if (!dialog.open) {

            dialog.showModal();

        }

    }


    // 사이드 버튼 클릭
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


    // 팝업 외부 클릭
    dialog.addEventListener('click', function(event) {

        if (event.target === dialog) {

            dialog.close();

        }

    });


    // 팝업 종료
    dialog.addEventListener('close', function() {

        try {

            window.speechSynthesis?.cancel();

            lastTrigger?.focus({
                preventScroll: true
            });

        } catch (error) {

            // 음성 및 포커스 기능 미지원

        }

    });


    // ==================================================
    // 3. AI 재난 도우미
    // ==================================================

    const log = q('#quick-log');
    const aiInput = q('#quick-input');

    const languageOptions = q('#quick-language-options');

    let aiLanguage = 'ko';
    let aiLoading = false;


    // 언어별 안내 문구
    const aiTexts = {

        ko: {

            title: 'AI 재난 도우미',

            greeting:
                '한국어로 안내해 드릴게요. 무엇을 도와드릴까요?',

            note:
                'Gemini AI · 실시간 재난 및 위치 정보 미연동 · 개인정보 입력 금지',

            placeholder:
                '궁금한 내용을 입력하세요',

            send: '질문 보내기',

            suggestions: [
                '대피소 찾기',
                '도움 요청 일본어',
                '재난 정보 확인'
            ],

            loading:
                '답변을 생성하고 있습니다...',

            error:
                'AI 응답을 받지 못했습니다. 잠시 후 다시 시도해 주세요.',

            timeout:
                '응답 시간이 초과되었습니다.',

            map:
                '대피소 지도 보기 →'

        },


        ja: {

            title: 'AI 防災アシスタント',

            greeting:
                '日本語でご案内します。どのようなご相談ですか？',

            note:
                'Gemini AI · リアルタイム災害・位置情報は未連携 · 個人情報の入力禁止',

            placeholder:
                '質問を入力してください',

            send: '質問を送信',

            suggestions: [
                '避難所を探す',
                '助けを求める日本語',
                '災害情報を確認する'
            ],

            loading:
                '回答を生成しています...',

            error:
                '回答を取得できませんでした。しばらくしてからお試しください。',

            timeout:
                '応答がタイムアウトしました。',

            map:
                '避難所マップを見る →'

        },


        en: {

            title: 'AI Disaster Assistant',

            greeting:
                'I will assist you in English. How can I help?',

            note:
                'Gemini AI · No live disaster or location data · Do not enter personal information',

            placeholder:
                'Type your question',

            send: 'Send question',

            suggestions: [
                'Find a shelter',
                'Ask for help in Japanese',
                'Check disaster information'
            ],

            loading:
                'Generating an answer...',

            error:
                'The AI could not respond. Please try again later.',

            timeout:
                'The request timed out.',

            map:
                'Open shelter map →'

        },


        zh: {

            title: 'AI 防灾助手',

            greeting:
                '我将使用中文为您提供帮助。请问您需要什么帮助？',

            note:
                'Gemini AI · 未接入实时灾害及位置信息 · 请勿输入个人信息',

            placeholder:
                '请输入您的问题',

            send: '发送问题',

            suggestions: [
                '寻找避难所',
                '用日语求助',
                '查看灾害信息'
            ],

            loading:
                '正在生成回答...',

            error:
                '未能获得 AI 回复，请稍后重试。',

            timeout:
                '请求超时，请稍后重试。',

            map:
                '查看避难所地图 →'

        }

    };


    // 현재 선택 언어 가져오기
    function getAiText() {

        return aiTexts[aiLanguage] || aiTexts.ko;

    }


    // 채팅 말풍선 추가
    function appendMessage(type, message) {

        const element = document.createElement('div');

        element.className = 'quick-msg ' + type;

        element.textContent = message;

        log.appendChild(element);

        log.scrollTop = log.scrollHeight;

        return element;

    }


    // 언어 설정 변경
    function setAiLanguage(language, showGreeting = false) {

        if (!['ko', 'ja', 'en', 'zh'].includes(language)) {

            language = 'ko';

        }

        aiLanguage = language;

        const labels = getAiText();


        // 안내 문구 변경
        q('#quick-ai-note').textContent = labels.note;

        aiInput.placeholder = labels.placeholder;

        aiInput.setAttribute(
            'aria-label',
            labels.placeholder
        );

        q('#quick-ask button').setAttribute(
            'aria-label',
            labels.send
        );


        // 추천 질문 변경
        q('.quick-suggest')
            .querySelectorAll('button')
            .forEach(function(button, index) {

                button.textContent =
                    labels.suggestions[index];

            });


        // 선택 언어 버튼 표시
        languageOptions
            .querySelectorAll('button')
            .forEach(function(button) {

                button.setAttribute(
                    'aria-pressed',
                    String(button.dataset.lang === language)
                );

            });


        // AI 팝업 제목 변경
        if (!q('#quick-ai').hidden) {

            q('#quick-title').textContent = labels.title;

        }


        // 언어 선택 후 첫인사
        if (showGreeting) {

            appendMessage(
                'assistant',
                labels.greeting
            );

            try {

                localStorage.setItem(
                    'jsafe-language',
                    aiLanguage
                );

            } catch (error) {

                // 브라우저 저장소 사용 불가

            }

            aiInput.focus();

        }

    }


    // 이전에 선택한 언어 불러오기
    try {

        const savedLanguage =
            localStorage.getItem('jsafe-language');

        if (savedLanguage) {

            setAiLanguage(savedLanguage);

        } else {

            setAiLanguage('ko');

        }

    } catch (error) {

        setAiLanguage('ko');

    }


    // 언어 선택 버튼 클릭
    languageOptions.addEventListener('click', function(event) {

        const button = event.target.closest('[data-lang]');

        if (!button || aiLoading) {

            return;

        }

        setAiLanguage(
            button.dataset.lang,
            true
        );

    });


    // AI 질문 및 답변 처리
	// PDF 요청 여부 확인
	function isPdfRequest(question) {

	    return /pdf|피디에프/i.test(question)

	        && /보내|받|만들|생성|저장|다운로드|줘|download|send|create|ください|作成|保存|下载|生成|发送/i.test(question);

	}


	// 테스트 PDF 다운로드 안내
	function showDemoPdf(question) {

	    // 사용자 질문 출력
	    appendMessage('mine', question);

	    // 언어별 PDF 안내 문구
	    const messages = {

	        ko: [
	            '테스트용 안전 가이드 PDF입니다.',
	            'PDF 다운로드'
	        ],

	        ja: [
	            'テスト用の防災ガイドPDFです。',
	            'PDFをダウンロード'
	        ],

	        en: [
	            'Here is your demo safety guide.',
	            'Download PDF'
	        ],

	        zh: [
	            '这是测试版安全指南PDF。',
	            '下载PDF'
	        ]

	    };

	    const labels = messages[aiLanguage] || messages.ko;


	    // AI 안내 말풍선 생성
	    const message = appendMessage(
	        'assistant',
	        labels[0]
	    );


	    // PDF 다운로드 버튼 생성
	    const download = document.createElement('a');

	    download.className = 'quick-pdf-download';

		download.href =
		'/api/pdf/demo?language='
		+ encodeURIComponent(aiLanguage);

	    download.download = 'J-Safe-Guide.pdf';

	    download.textContent = labels[1] + ' ↓';


	    // 말풍선에 버튼 추가
	    message.appendChild(download);

	    log.scrollTop = log.scrollHeight;

	}
	
		async function say(question) {
	
		question = String(question ?? '').trim();
	
		if (!question || aiLoading) {
	
		    return;
	
		}
	
		// PDF 요청이면 다운로드 기능 실행
		if (isPdfRequest(question)) {
	
		    showDemoPdf(question);
	
		    return;
	
		}
	
		aiLoading = true;

        const labels = getAiText();

        const language = aiLanguage;


        // 중복 전송 방지
        const controls = document.querySelectorAll(
            '#quick-ask input, ' +
            '#quick-ask button, ' +
            '.quick-suggest button, ' +
            '#quick-language-options button'
        );

        controls.forEach(function(control) {

            control.disabled = true;

        });


        // 사용자 질문 출력
        appendMessage(
            'mine',
            question
        );


        // AI 로딩 메시지
        const loading = appendMessage(
            'assistant',
            labels.loading
        );

        loading.classList.add('quick-msg-loading');


        // 무한 로딩 방지
        const abortController = new AbortController();

        const timeout = setTimeout(function() {

            abortController.abort();

        }, 35000);


        try {

            // Spring Boot 서버에 질문 전송
            const response = await fetch('/api/ai/chat', {

                method: 'POST',

                headers: {
                    'Content-Type': 'application/json'
                },

                body: JSON.stringify({
                    message: question,
                    language: language
                }),

                signal: abortController.signal

            });


            // 서버 응답 확인
            if (!response.ok) {

                throw new Error(
                    'HTTP 오류: ' + response.status
                );

            }


            // 서버의 JSON 답변 받기
            const data = await response.json();


            // 빈 답변 확인
            if (typeof data?.answer !== 'string'
                    || !data.answer.trim()) {

                throw new Error(
                    '서버 응답에 answer 데이터가 없습니다.'
                );

            }


            // AI 답변 출력
            loading.textContent = data.answer;


            // 대피소 관련 질문에는 지도 링크 추가
            const shelterUrl =
                document.documentElement.dataset.shelterUrl;

            const shelterQuestion =
                /대피소|避難所|避难所|shelter/i.test(question);

            if (shelterQuestion && shelterUrl) {

                const link = document.createElement('a');

                link.href = shelterUrl;

                link.textContent = labels.map;

                loading.appendChild(
                    document.createElement('br')
                );

                loading.appendChild(link);

            }

        } catch (error) {

            console.error(
                'AI 응답 오류:',
                error
            );

            if (error.name === 'AbortError') {

                loading.textContent = labels.timeout;

            } else {

                loading.textContent = labels.error;

            }

        } finally {

            clearTimeout(timeout);

            loading.classList.remove(
                'quick-msg-loading'
            );

            aiLoading = false;


            // 입력 및 버튼 잠금 해제
            controls.forEach(function(control) {

                control.disabled = false;

            });

            log.scrollTop = log.scrollHeight;


            if (dialog.open && !q('#quick-ai').hidden) {

                aiInput.focus({
                    preventScroll: true
                });

            }

        }

    }


    // 추천 질문 버튼 클릭
    q('.quick-suggest').onclick = function(event) {

        const button = event.target.closest('button');

        if (button && !aiLoading) {

            say(button.textContent.trim());

        }

    };


    // 질문 입력 후 전송
    q('#quick-ask').onsubmit = function(event) {

        event.preventDefault();

        const question = aiInput.value.trim();

        if (question && !aiLoading) {

            aiInput.value = '';

            say(question);

        }

    };


    // ==================================================
    // 4. 일본어 의사소통 카드
    // ==================================================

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


    // 현재 선택한 분류
    let filter = '전체';


    // 의사소통 카드 화면 출력
    function drawCards() {

        const categories = [
            '전체',
            ...new Set(cards.map(card => card[0]))
        ];

        let filterHtml = '';


        // 분류 버튼 생성
        for (const category of categories) {

            filterHtml += `

                <button type="button"
                        data-card-filter="${safe(category)}"
                        aria-pressed="${category === filter}">

                    ${safe(category)}

                </button>

            `;

        }

        q('#quick-card-filters').innerHTML = filterHtml;


        // 카드 화면 생성
        let cardHtml = '';

        for (let i = 0; i < cards.length; i++) {

            const card = cards[i];

            const category = card[0];
            const korean = card[1];
            const japanese = card[2];
            const pronunciation = card[3];


            if (filter !== '전체' && category !== filter) {

                continue;

            }


            cardHtml += `

                <article class="quick-phrase">

                    <small>
                        ${safe(category)}
                    </small>

                    <p>
                        ${safe(korean)}
                    </p>

                    <strong lang="ja">
                        ${safe(japanese)}
                    </strong>

                    <span>
                        ${safe(pronunciation)}
                    </span>

                    <button type="button"
                            data-speak="${i}"
                            aria-label="일본어로 듣기">

                        ${icon('sound')}

                    </button>

                </article>

            `;

        }

        q('#quick-card-list').innerHTML = cardHtml;

    }


    // 분류 버튼 클릭
    q('#quick-card-filters').onclick = function(event) {

        const button =
            event.target.closest('[data-card-filter]');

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

            speechSynthesis.cancel();

            const index = Number(button.dataset.speak);

            const japanese = cards[index][2];

            const utterance =
                new SpeechSynthesisUtterance(japanese);

            utterance.lang = 'ja-JP';

            utterance.rate = 0.9;

            speechSynthesis.speak(utterance);

        } catch (error) {

            button.setAttribute(
                'title',
                '이 브라우저에서는 음성 지원이 없어요.'
            );

        }

    };


    // 최초 의사소통 카드 출력
    drawCards();


    // ==================================================
    // 5. 재난 알림 및 긴급 모드
    // ==================================================

    const mode = q('#mode-toggle');


    // 재난 시연 데이터
    const demo = window.JSafeDisasters?.demoAlert || {

        title: '긴급 알림 · 시연',

        area: '시연 데이터',

        description:
            '실제 재난 정보가 아닌 화면 시연입니다.',

        demo: true

    };


    let active = null;


    // 긴급 모드 활성화 및 해제
    function setMode(on, data) {

        active = on ? (data || demo) : null;

        document.body.classList.toggle(
            'emergency',
            on
        );


        // 긴급 모드 버튼 변경
        if (mode) {

            const label = on
                ? '긴급 모드 해제'
                : '긴급 모드 시연';

            mode.setAttribute(
                'aria-pressed',
                String(on)
            );

            const modeLabel = q('span', mode);

            if (modeLabel) {

                modeLabel.textContent = label;

            }

            mode.setAttribute(
                'aria-label',
                label
            );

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

                    const title = q('b', element);

                    const description = q('span', element);

                    if (title) {

                        title.textContent = active.title;

                    }

                    if (description) {

                        description.textContent = active.demo

                            ? '실제 재난 정보가 아닙니다.'

                            : active.area;

                    }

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

                sessionStorage.removeItem(
                    'jsafe-active-alert'
                );

            }

        } catch (error) {

            // 브라우저 저장소 사용 불가

        }


        // 다른 JavaScript에 재난 상태 전달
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


        setMode(true, normalized);


        // 재난 상세 정보
        q('#jsafe-alert-title').textContent =
            normalized.title;

        q('#jsafe-alert-area').textContent =
            normalized.area;

        q('#jsafe-alert-body').textContent =
            normalized.description;

        q('#jsafe-alert-kicker').textContent =
            normalized.demo
                ? '긴급 알림 · 시연'
                : '긴급 재난 알림';

        q('#jsafe-alert-note').hidden =
            !normalized.demo;


        // 기존 팝업 닫기
        if (dialog.open) {

            dialog.close();

        }


        // 재난 팝업 열기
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


    // 알림 외부 영역 클릭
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


    // 다른 JavaScript에서도 함수 사용
    window.JSafe = {

        ...(window.JSafe || {}),

        showDisasterAlert,

        openTool

    };


    // 재난 이벤트 발생 시 알림 표시
    window.addEventListener('jsafe:disaster', function(event) {

        showDisasterAlert(event.detail || demo);

    });


    // 페이지 이동 시 긴급 모드 복원
    try {

        const savedAlert = JSON.parse(

            sessionStorage.getItem(
                'jsafe-active-alert'
            ) || 'null'

        );

        if (savedAlert) {

            setMode(true, savedAlert);

        }

    } catch (error) {

        // 저장된 정보가 없거나 읽을 수 없는 경우

    }


    // URL에 #ai 또는 #cards가 있는 경우
    if (location.hash === '#ai'
            || location.hash === '#cards') {

        openTool(location.hash.slice(1));

    }

})();