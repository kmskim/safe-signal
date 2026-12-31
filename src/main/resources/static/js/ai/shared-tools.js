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
        <aside class="quick-rail" aria-label="안전 도구" data-i18n-aria="tools.label">

            <button type="button"
                    data-open-tool="ai"
                    aria-haspopup="dialog">

                ${icon('chat')}
                <span data-i18n="tools.ai">AI 도우미</span>

            </button>

            <button type="button"
                    data-open-tool="cards"
                    aria-haspopup="dialog">

                ${icon('globe')}
                <span data-i18n="tools.cards">의사소통</span>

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
					
					<button type="button" data-action="personal-pdf">
					    개인 맞춤 PDF 만들기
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

            q('#quick-title').textContent = getCardText().title;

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

    let aiLanguage = window.JSafeI18n?.getLanguage() || 'ko';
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
			    '재난 정보 확인',
			    '개인 맞춤 PDF 만들기'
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
			    '災害情報を確認する',
			    '個人用PDFを作成'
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
			    'Check disaster information',
			    'Create personal PDF'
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
			    '查看灾害信息',
			    '生成个人避难计划PDF'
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
            window.JSafeI18n?.getLanguage() || localStorage.getItem('jsafe-language');

        if (savedLanguage) {

            setAiLanguage(savedLanguage);

        } else {

            setAiLanguage('ko');

        }

    } catch (error) {

        setAiLanguage(window.JSafeI18n?.getLanguage() || 'ko');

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


	// 개인 맞춤 PDF 생성 안내 및 로그인 확인
	async function showPersonalPdf(question) {

	    appendMessage('mine', question);

	    const language = aiLanguage;

	    const messages = {
	        ko: [
	            '로그인 상태를 확인하고 있습니다.',
	            '로그인이 필요한 서비스입니다.',
	            '개인 맞춤 대피 계획을 만들어 드릴게요.',
	            'PDF 기능을 불러오지 못했습니다. 다시 시도해 주세요.'
	        ],
	        ja: [
	            'ログイン状態を確認しています。',
	            'ログインが必要なサービスです。',
	            '個人用の避難計画を作成します。',
	            'PDF機能を読み込めませんでした。'
	        ],
	        en: [
	            'Checking login status...',
	            'Please sign in to use this feature.',
	            'Let’s create your personal evacuation plan.',
	            'Could not load the PDF feature.'
	        ],
	        zh: [
	            '正在确认登录状态。',
	            '请登录后使用此功能。',
	            '为您制定个人避难计划。',
	            '无法加载PDF功能。'
	        ]
	    };

	    const labels = messages[language] || messages.ko;

	    const message = appendMessage(
	        'assistant',
	        labels[0]
	    );

	    try {

	        const response = await fetch('/member/me', {
	            credentials: 'same-origin',
	            cache: 'no-store',
	            signal: AbortSignal.timeout(10000)
	        });

	        // 비회원 접근 제한
	        if (response.status === 401) {
	            message.textContent = labels[1];
	            return;
	        }

	        if (!response.ok) {
	            throw new Error('HTTP ' + response.status);
	        }

	        const member = await response.json();

	        if (member.loggedIn === false) {
	            message.textContent = labels[1];
	            return;
	        }

	        if (member.loggedIn !== true) {
	            throw new Error('Invalid login response');
	        }

	        // 로그인한 회원만 PDF 창 생성
	        const module = await import('/js/ai/personal-plan.js');

	        message.textContent = labels[2];

	        const host = document.createElement('div');

	        message.appendChild(host);

	        module.mountPersonalPlan(host, language);

	    } catch (error) {

	        console.error('개인 맞춤 PDF 오류:', error);

	        message.textContent = labels[3];

	    } finally {

	        log.scrollTop = log.scrollHeight;

	    }
	}
	
	// AI 답변의 기본 마크다운 표시
	function renderAiAnswer(element, answer) {

	    element.replaceChildren();

	    const lines = String(answer).split(/\r?\n/);

	    lines.forEach((line, index) => {

	        // 목록 기호 변환
	        line = line.replace(/^(\s*)[-*]\s+/, '$1• ');

	        // 굵은 글씨 및 기울임체
	        const pattern = /\*\*([^*]+)\*\*|\*([^*]+)\*/g;

	        let lastIndex = 0;

	        for (const match of line.matchAll(pattern)) {

	            element.appendChild(
	                document.createTextNode(
	                    line.slice(lastIndex, match.index)
	                )
	            );

	            const tag = document.createElement(
	                match[1] !== undefined ? 'strong' : 'em'
	            );

	            tag.textContent = match[1] ?? match[2];

	            element.appendChild(tag);

	            lastIndex = match.index + match[0].length;
	        }

	        element.appendChild(
	            document.createTextNode(line.slice(lastIndex))
	        );

	        if (index < lines.length - 1) {

	            element.appendChild(document.createElement('br'));

	        }

	    });
	}
	
	async function say(question) {

	question = String(question ?? '').trim();

	// 빈 질문 및 중복 요청 방지
	if (!question || aiLoading) {
	    return;
	}

	// 개인 맞춤 PDF 요청 처리
	if (isPdfRequest(question)) {

	    showPersonalPdf(question);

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
            renderAiAnswer(loading, data.answer);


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

	    if (!button || aiLoading) return;

	    // PDF 생성 전용 버튼
	    if (button.dataset.action === 'personal-pdf') {

	        showPersonalPdf(button.textContent.trim());

	        return;
	    }

	    // 일반 AI 질문
	    say(button.textContent.trim());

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

	const cardDataUrl = new URL(
	    '../../data/communication-data.json',
	    document.currentScript.src
	);

	const cardLanguages = ['ko', 'ja', 'en', 'zh'];

	let cardLanguage = aiLanguage;
	let cardFilter = 'all';
	let communicationData = null;
	let cardLoadFailed = false;

	// 언어별 UI 문구
	const cardTexts = {
	    ko: {
	        title: '일본어 의사소통 카드',
	        label: '표시 언어',
	        note: '일본어 문장을 보여주거나 음성으로 들려주세요.',
	        listen: '일본어로 듣기',
	        copy: '일본어 문장 복사',
	        copied: '문장이 복사되었습니다.',
	        copyError: '복사할 수 없습니다. 문장을 직접 선택해 주세요.',
	        voiceError: '일본어 음성을 재생할 수 없습니다.',
	        loading: '카드를 불러오는 중입니다.',
	        error: '카드를 불러오지 못했습니다.'
	    },
	    ja: {
	        title: '日本語コミュニケーションカード',
	        label: '表示言語',
	        note: '日本語の文章を見せたり、音声で伝えたりできます。',
	        listen: '日本語の音声を再生',
	        copy: '文章をコピー',
	        copied: 'コピーしました。',
	        copyError: 'コピーできません。文章を直接選択してください。',
	        voiceError: '日本語の音声を再生できません。',
	        loading: '読み込み中です。',
	        error: 'カードを読み込めませんでした。'
	    },
	    en: {
	        title: 'Japanese Communication Cards',
	        label: 'Language',
	        note: 'Show a Japanese phrase or play its audio.',
	        listen: 'Play Japanese audio',
	        copy: 'Copy Japanese phrase',
	        copied: 'Phrase copied.',
	        copyError: 'Unable to copy. Please select the text manually.',
	        voiceError: 'Japanese audio is unavailable.',
	        loading: 'Loading cards...',
	        error: 'Unable to load cards.'
	    },
	    zh: {
	        title: '日语沟通卡片',
	        label: '显示语言',
	        note: '展示日语句子或播放日语语音。',
	        listen: '播放日语语音',
	        copy: '复制日语句子',
	        copied: '已复制。',
	        copyError: '无法复制，请手动选择文字。',
	        voiceError: '无法播放日语语音。',
	        loading: '正在加载卡片...',
	        error: '无法加载卡片。'
	    }
	};

	// 현재 언어의 안내 문구 가져오기
	function getCardText() {
	    return cardTexts[cardLanguage] || cardTexts.ko;
	}

	// 이전에 선택한 의사소통 언어 불러오기
	try {
	    const saved = window.JSafeI18n?.getLanguage() || localStorage.getItem('jsafe-card-language');

	    if (cardLanguages.includes(saved)) {
	        cardLanguage = saved;
	    }

	} catch (error) {
	    // 브라우저 저장소 사용 불가
	}


	// 기존 팝업에 언어 선택 UI 추가
	const cardNote = q('#quick-cards .quick-note');

	cardNote.insertAdjacentHTML('beforebegin', `
	    <div class="quick-card-language">

	        <label id="quick-card-language-label"
	               for="quick-card-language">
	            Language
	        </label>

	        <select id="quick-card-language">
	            <option value="ko">한국어</option>
	            <option value="ja">日本語</option>
	            <option value="en">English</option>
	            <option value="zh">简体中文</option>
	        </select>

	    </div>
	`);

	cardNote.insertAdjacentHTML('afterend', `
	    <p id="quick-card-status" role="status" hidden></p>
	`);

	const cardLanguageSelect = q('#quick-card-language');
	const cardList = q('#quick-card-list');
	const cardFilters = q('#quick-card-filters');


	// 상태 메시지 표시
	function setCardStatus(message = '') {
	    const status = q('#quick-card-status');

	    status.textContent = message;
	    status.hidden = !message;
	}


	// 의사소통 카드 화면 출력
	function drawCards() {

	    const labels = getCardText();

	    cardLanguageSelect.value = cardLanguage;

	    q('#quick-card-language-label').textContent = labels.label;

	    cardNote.textContent = labels.note;

	    // 팝업 제목 변경
	    if (!q('#quick-cards').hidden) {
	        q('#quick-title').textContent = labels.title;
	    }

	    // 데이터 로딩 상태
	    if (!communicationData) {

	        cardFilters.innerHTML = '';

	        cardList.textContent = cardLoadFailed
	            ? labels.error
	            : labels.loading;

	        return;
	    }

	    const categories = communicationData.categories;

	    // 분류 버튼 생성
	    cardFilters.innerHTML = Object.entries(categories)
	        .map(([id, names]) => `
	            <button type="button"
	                    data-card-filter="${safe(id)}"
	                    aria-pressed="${id === cardFilter}">

	                ${safe(names[cardLanguage])}

	            </button>
	        `).join('');

	    // 의사소통 카드 생성
	    cardList.innerHTML = communicationData.phrases

	        .filter(card =>
	            cardFilter === 'all'
	            || card.category === cardFilter
	        )

	        .map(card => `
	            <article class="quick-phrase">

	                <small>
	                    ${safe(categories[card.category][cardLanguage])}
	                </small>

	                ${cardLanguage === 'ja' ? '' : `
	                    <p lang="${cardLanguage}">
	                        ${safe(card[cardLanguage])}
	                    </p>
	                `}

	                <strong lang="ja">
	                    ${safe(card.ja)}
	                </strong>

	                <span>
	                    ${safe(card.romaji)}
	                </span>

	                <button type="button"
	                        data-speak="${safe(card.id)}"
	                        aria-label="${safe(labels.listen)}"
	                        title="${safe(labels.listen)}">

	                    ${icon('sound')}

	                </button>

	                <button type="button"
	                        data-copy-card="${safe(card.id)}"
	                        aria-label="${safe(labels.copy)}"
	                        title="${safe(labels.copy)}">

	                    ${icon('copy')}

	                </button>

	            </article>
	        `).join('');
	}


	// 언어 변경 이벤트
	cardLanguageSelect.addEventListener('change', event => {

	    if (!cardLanguages.includes(event.target.value)) return;

	    cardLanguage = event.target.value;

	    try {
	        localStorage.setItem(
	            'jsafe-card-language',
	            cardLanguage
	        );
	    } catch (error) {
	        // 브라우저 저장소 사용 불가
	    }

	    window.speechSynthesis?.cancel();

	    setCardStatus();
	    drawCards();
	});


	// 분류 변경 이벤트
	cardFilters.addEventListener('click', event => {

	    const button = event.target.closest('[data-card-filter]');

	    if (!button) return;

	    cardFilter = button.dataset.cardFilter;

	    setCardStatus();
	    drawCards();
	});


	// 일본어 음성 재생 및 문장 복사
	cardList.addEventListener('click', async event => {

	    const button = event.target.closest(
	        '[data-speak], [data-copy-card]'
	    );

	    if (!button || !communicationData) return;

	    const id = button.dataset.speak || button.dataset.copyCard;

	    const card = communicationData.phrases.find(
	        item => item.id === id
	    );

	    if (!card) return;

	    setCardStatus();

	    // 일본어 문장 복사
	    if (button.hasAttribute('data-copy-card')) {

	        try {

	            await navigator.clipboard.writeText(card.ja);

	            setCardStatus(getCardText().copied);

	        } catch (error) {

	            setCardStatus(getCardText().copyError);

	        }

	        return;
	    }

	    // 일본어 음성 재생
	    try {

	        const synth = window.speechSynthesis;

	        if (!synth) {
	            throw new Error('Speech synthesis unavailable');
	        }

	        synth.cancel();

	        const utterance = new SpeechSynthesisUtterance(card.ja);

	        utterance.lang = 'ja-JP';
	        utterance.rate = 0.9;

	        // 일본어 음성 찾기
	        const voices = synth.getVoices();

	        const japaneseVoice = voices.find(
	            voice => /^ja(?:[-_]|$)/i.test(voice.lang)
	        );

	        if (japaneseVoice) {

	            utterance.voice = japaneseVoice;

	        } else if (voices.length > 0) {

	            throw new Error('Japanese voice unavailable');

	        }

	        // 음성 재생 오류 처리
	        utterance.onerror = event => {

	            if (!['canceled', 'interrupted'].includes(event.error)) {

	                setCardStatus(getCardText().voiceError);

	            }
	        };

	        synth.speak(utterance);

	    } catch (error) {

	        setCardStatus(getCardText().voiceError);

	    }
	});


	// 공통 헤더의 언어 변경을 기존 다국어 기능에 반영
	document.addEventListener('jsafe:languagechange', event => {
	    const lang = event.detail?.language;
	    if (!cardLanguages.includes(lang)) return;
	    setAiLanguage(lang);
	    cardLanguage = lang;
	    window.speechSynthesis?.cancel();
	    setCardStatus();
	    drawCards();
	});

	// JSON 파일 불러오기
	drawCards();

	fetch(cardDataUrl)

	    .then(response => {

	        if (!response.ok) {
	            throw new Error('Communication data loading failed');
	        }

	        return response.json();

	    })

	    .then(data => {

	        communicationData = data;

	        drawCards();

	    })

	    .catch(error => {

	        console.error('의사소통 카드 로딩 실패:', error);

	        communicationData = null;
	        cardLoadFailed = true;

	        drawCards();

	    });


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