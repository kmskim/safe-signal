// One site-wide language preference; existing page-specific text dictionaries remain independent.
(() => {
    if (window.JSafeI18n) return;
    const NAMES = Object.freeze({ko:'한국어', ja:'日本語', en:'English', zh:'简体中文'});
    const KEY = 'jsafe-lang', GUEST_KEY = 'jsafe-lang-guest-choice';
    const valid = lang => typeof lang === 'string' && Object.hasOwn(NAMES, lang);
    const read = (storage, key) => { try { return window[storage].getItem(key); } catch (_) { return null; } };
    const write = (storage, key, value) => { try { value == null ? window[storage].removeItem(key) : window[storage].setItem(key, value); } catch (_) {} };
    const dataRoot = new URL('../../data/i18n/', document.currentScript.src);
    let guestChoice = read('sessionStorage', GUEST_KEY);
    if (!valid(guestChoice)) guestChoice = null;
    let language = guestChoice || read('localStorage', KEY);
    if (!valid(language)) language = 'ko';
    let dictionary = null, paintedLanguage = null, paintVersion = 0;
    let memberChoice = null, loggedIn = null, syncVersion = 0, tail = Promise.resolve();
    let status = null;
    const cache = new Map();
    const originalNames = new WeakMap();

    const t = (key, fallback) => {
        let value = dictionary;
        for (const part of key.split('.')) {
            if (!value || !Object.hasOwn(value, part)) return fallback;
            value = value[part];
        }
        return value ?? fallback;
    };
    const rootLanguage = () => {
        document.documentElement.lang = language === 'zh' ? 'zh-CN' : language;
        document.documentElement.dataset.lang = language;
    };
    rootLanguage(); // before other page scripts read document.documentElement.lang

    function paint() {
        const now = document.getElementById('js-lang-now');
        if (now) now.textContent = NAMES[language];
        document.querySelectorAll('#js-lang-menu [data-lang]').forEach(b => {
            b.setAttribute('aria-checked', String(b.dataset.lang === language));
        });
        if (paintedLanguage !== language || !dictionary) return;
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const text = t(el.dataset.i18n);
            if (typeof text === 'string') el.textContent = text;
        });
        document.querySelectorAll('[data-i18n-lines]').forEach(el => {
            const lines = t(el.dataset.i18nLines);
            // Preserve the existing <br>, punctuation span and CSS; only replace the text nodes.
            const nodes = Array.from(el.childNodes).filter(n => n.nodeType === 3 && n.textContent.trim());
            if (Array.isArray(lines) && lines.length === nodes.length)
                nodes.forEach((node,i) => { node.textContent = lines[i]; });
        });
        document.querySelectorAll('[data-i18n-aria]').forEach(el => {
            const text = t(el.dataset.i18nAria);
            if (typeof text === 'string') el.setAttribute('aria-label', text);
        });
        // Existing auth scripts replace these buttons at login/logout; don't rewrite their event logic.
        for (const [selector, key] of [
            ['#auth-area [data-auth="login"]','common.login'],
            ['#auth-area [data-auth="join"]','common.join'],
            ['#auth-area button#logout','common.logout']
        ]) {
            document.querySelectorAll(selector).forEach(el => {
                const text = t(key);
                if (typeof text === 'string') el.textContent = text;
            });
        }
        document.querySelectorAll('#auth-area .auth-user').forEach(el => {
            for (const node of el.childNodes) {
                if (node.nodeType !== 3) continue;
                if (!originalNames.has(node)) originalNames.set(node,node.textContent);
                const original = originalNames.get(node);
                if (original.endsWith('님')) node.textContent = original.slice(0,-1) + t('common.memberSuffix','님');
            }
        });
    }
    function warn(key, fallback) {
        if (!status) return;
        status.textContent = t(key, fallback);
        status.hidden = false;
    }
    function clearWarning() { if (status) { status.hidden = true; status.textContent = ''; } }

    function loadDictionary(lang) {
        if (!cache.has(lang)) {
            cache.set(lang,fetch(new URL(lang + '.json', dataRoot),{cache:'no-cache',credentials:'same-origin'})
                .then(r => { if (!r.ok) throw new Error('Translation HTTP ' + r.status); return r.json(); })
                .catch(e => {cache.delete(lang);throw e;}));
        }
        return cache.get(lang);
    }
    async function apply(lang) {
        if (!valid(lang)) return;
        const changed = language !== lang;
        language = lang;
        rootLanguage();
        write('localStorage',KEY,lang);
        const version = ++paintVersion;
        paint();
        const joinLang = document.querySelector('#f-join select[name="lang"]');
        if (joinLang) joinLang.value = lang;
        if (changed) document.dispatchEvent(new CustomEvent('jsafe:languagechange',{detail:{language:lang}}));
        try {
            const data = await loadDictionary(lang);
            if (version !== paintVersion) return;
            dictionary = data; paintedLanguage = lang;
            paint();
        } catch (error) {
            if (version !== paintVersion) return;
            console.error('[J-Safe i18n] Translation load failed:',error);
            warn('common.loadError','언어 정보를 불러오지 못했습니다.');
        }
    }
    const csrf = () => {
        const token = document.querySelector('meta[name="_csrf"]')?.content;
        const header = document.querySelector('meta[name="_csrf_header"]')?.content;
        return token && header ? {[header]:token} : {};
    };
    // Serialize language saves. The latest selection wins even when clicked repeatedly.
    function scheduleSync() {
        const version = ++syncVersion;
        tail = tail.catch(() => {}).then(async () => {
            if (version !== syncVersion) return;
            try {
                const r = await fetch('/member/language',{
                    cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(10000)
                });
                if (!r.ok) throw new Error('Language HTTP ' + r.status);
                const data = await r.json();
                if (version !== syncVersion) return;
                if (data.loggedIn === false) {
                    loggedIn = false; memberChoice = null;
                    return;
                }
                if (data.loggedIn !== true || !valid(data.lang)) throw new Error('Invalid language response');
                loggedIn = true;
                const desired = memberChoice || guestChoice;
                if (!desired) {
                    if (language !== data.lang) await apply(data.lang);
                    return;
                }
                if (desired !== data.lang) {
                    const saved = await fetch('/member/language',{
                        method:'POST',credentials:'same-origin',keepalive:true,
                        headers:{'Content-Type':'application/json',...csrf()},
                        body:JSON.stringify({lang:desired}),signal:AbortSignal.timeout(10000)
                    });
                    if (!saved.ok || (await saved.json()).ok !== true) throw new Error('Language save failed');
                }
                if (version !== syncVersion) return;
                memberChoice = null;
                guestChoice = null;
                write('sessionStorage',GUEST_KEY,null);
                clearWarning();
            } catch (error) {
                if (version !== syncVersion) return;
                console.error('[J-Safe i18n] Language preference sync failed:',error);
                if (memberChoice || guestChoice) warn('common.saveError','언어 변경 내용을 회원정보에 저장하지 못했습니다.');
            }
        });
    }
    function choose(lang) {
        if (!valid(lang)) return;
        clearWarning();
        if (loggedIn === true) memberChoice = lang;
        else {
            guestChoice = lang;
            write('sessionStorage',GUEST_KEY,lang);
        }
        void apply(lang);
        scheduleSync();
    }
    window.JSafeI18n = Object.freeze({getLanguage:()=>language,t,setLanguage:choose});

    function init() {
        const btn = document.getElementById('js-lang-btn');
        const menu = document.getElementById('js-lang-menu');
        const box = document.getElementById('js-lang');
        if (btn && menu && box) {
            status = document.createElement('p');
            status.className = 'js-lang-status'; status.setAttribute('role','status'); status.hidden = true;
            box.append(status);
            const open = on => {menu.hidden = !on;btn.setAttribute('aria-expanded',String(on));};
            btn.addEventListener('click',e => {e.stopPropagation();open(menu.hidden);});
            menu.addEventListener('click',e => {
                const b = e.target.closest('[data-lang]');
                if (!b) return;
                open(false);choose(b.dataset.lang);btn.focus();
            });
            document.addEventListener('click',e=>{if(!e.target.closest('#js-lang'))open(false);});
            document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){open(false);btn.focus();}});
        }
        void apply(language);
        scheduleSync();
    }
    // Register before page scripts perform asynchronous login checks.
    document.addEventListener('auth', event => {
        if (event.detail === null) { loggedIn = false; memberChoice = null; }
        paint(); scheduleSync();
    });
    window.addEventListener('storage', event => {
        if (event.key === KEY && valid(event.newValue) && !memberChoice && !guestChoice) {
            if (loggedIn === true) scheduleSync();
            else void apply(event.newValue);
        }
    });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true});
    else init();
})();
