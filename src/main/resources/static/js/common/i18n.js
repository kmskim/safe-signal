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

    // Phase 2: page UI strings. Keys are the original UI phrases, not database values.
    // No HTML injection; never translate inputs, identifiers, stored data or user/AI content.
    let uiPatterns = [];
    const textMemory = new WeakMap(), attrMemory = new WeakMap();
    const UI_ROOT = 'main, #authdlg, #toast, #mode-toggle, #jsafe-alert-dialog, head title, .current-marker';
    const SKIP = 'script, style, svg, canvas, textarea, [contenteditable], [data-i18n], [data-i18n-lines], ' +
        '#action, #p-name, #p-av, #mm-name, #p-fcode, #my-code, #p-lang, #m-lang option, ' +
        '#f-join select[name="lang"] option, .fa-name, .fa-code, .fl-nm > b, .fl-av, ' +
        '.d-name, #detail dd:nth-of-type(2), #rtxt b, .srow > span > b, ' +
        '.mm-list .nm b, .mm-route-card b, .tcard small, .tcard .ti, ' +
        '#geo-list [data-i], .leaflet-popup, .leaflet-tooltip, .map-pin, ' +
        '#p-meta [data-private], #jsafe-alert-title[data-live], #jsafe-alert-area[data-live], #jsafe-alert-body[data-live]';
    function escapeRegExp(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
    function compileUiPatterns() {
        uiPatterns = Object.entries(dictionary?.uiPatterns || {}).map(([source, translated]) => {
            const slots = [];
            const parts = source.split(/(\{\d+\})/g);
            const regex = parts.map(part => {
                const match = /^\{(\d+)\}$/.exec(part);
                if (!match) return escapeRegExp(part);
                const n = Number(match[1]);
                if (slots.includes(n)) return '\\' + (slots.indexOf(n) + 1);
                slots.push(n);
				return source === '{0} 기준'
				? '([^·]+?)'
				: '([\\s\\S]+?)';
            }).join('');
            return {regex:new RegExp('^'+regex+'$'), slots, translated};
        }).sort((a,b) => b.regex.source.length-a.regex.source.length);
    }
    function uiPhrase(value, split = false) {
        if (typeof value !== 'string' || !value.trim() || paintedLanguage !== language || !dictionary) return value;
        const key = value.trim(), lookup = dictionary.ui || {};
        const normalized = key.replace(/\s+/g,' ');
        let result;
        if (Object.hasOwn(lookup,key)) result = lookup[key];
        else if (Object.hasOwn(lookup,normalized)) result = lookup[normalized];
        else {
            for (const {regex, slots, translated} of uiPatterns) {
                const m = regex.exec(key);
                if (m) {
                    result = translated.replace(/\{(\d+)\}/g, (_,n)=>m[slots.indexOf(Number(n))+1] ?? '');
                    break;
                }
            }
        }
        // Composed labels (distance, occupancy, safety times), not arbitrary user input.
        if (result === undefined && split && key.startsWith('· ')) {
            const tail=key.slice(2), translated=uiPhrase(tail,true);
            if (tail!==translated) result='· '+translated;
        }
        if (result === undefined && split && key.includes(' · ')) {
            const items = key.split(' · ');
            const translated = items.map(part => uiPhrase(part));
            if (translated.some((part,i)=>part!==items[i])) result = translated.join(' · ');
        }
        if (result === undefined && /^(✓|✕) /.test(key)) {
            const remainder = uiPhrase(key.slice(2),split);
            if (remainder!==key.slice(2)) result = key.slice(0,2)+remainder;
        }
        if (result === undefined) return value;
        return value.slice(0,value.indexOf(key)) + result + value.slice(value.indexOf(key)+key.length);
    }
    function inUi(el) {
        if (!el || !el.closest(UI_ROOT) || el.closest(SKIP)) return false;
        if (el.closest('.leaflet-container') && !el.closest('.current-marker')) return false;
        // Alerts from the real feed are already localized on the server; don't reinterpret them.
        if (el.closest('.emg-strip, .home-alert-box') &&
            document.body.dataset.uiLiveAlert === 'true' &&
            (el.matches('[data-active-title], [data-active-description], .emg-strip b, .emg-strip span'))) return false;
        return true;
    }
    function localizeText(node) {
        const el = node.parentElement;
        if (!inUi(el)) return;
        // The profile email and user/DB names are never translated as phrases.
        if (el.id === 'p-meta' && node.textContent.includes('@')) return;
        const old = textMemory.get(node);
        const original = old && old.last === node.textContent ? old.original : node.textContent;
        if (!original.trim()) return;
        // Keep option values stable, even if the source option used implicit text as its value.
        if (el.tagName === 'OPTION' && !el.hasAttribute('value') && uiPhrase(original)!==original) el.setAttribute('value',el.value);
        if (el.tagName === 'OPTION' && el.hasAttribute('data-ui-region-ko')) return;
        if ((el.id==='tr-name' || el.matches('.tcard b')) &&
            !['신주쿠구','시부야구','미나토구','다이토구 (아사쿠사)','여행지를 선택하세요'].includes(original.trim())) return;
        const rendered = uiPhrase(original,true);
        textMemory.set(node,{original,last:rendered});
        if (node.textContent !== rendered) node.textContent = rendered;
    }
    function localizeAttrs(el) {
        if (!inUi(el)) return;
        if (el.tagName === 'OPTION' && el.hasAttribute('data-ui-region-ko')) {
            const label = el.getAttribute('data-ui-region-'+language) || el.getAttribute('data-ui-region-ko');
            if (label && el.textContent !== label) el.textContent = label;
        }
        const records = attrMemory.get(el) || {};
        for (const attr of ['placeholder','aria-label','title','alt']) {
            if (attr==='aria-label' && el.hasAttribute('data-i18n-aria')) continue;
            if (!el.hasAttribute(attr)) continue;
            const current = el.getAttribute(attr), prior = records[attr];
            const original = prior && prior.last === current ? prior.original : current;
            const rendered = uiPhrase(original);
            records[attr] = {original,last:rendered};
            if (current !== rendered) el.setAttribute(attr,rendered);
        }
        attrMemory.set(el,records);
    }
    function localizeTree(root) {
        if (root.nodeType === 3) { localizeText(root); return; }
        if (root.nodeType !== 1 && root.nodeType !== 9) return;
        if (root.nodeType===1 && !inUi(root) && !root.querySelector(UI_ROOT)) return;
        if (root.nodeType===1) localizeAttrs(root);
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
            acceptNode(n) {
                if (n.nodeType===1 && n.matches(SKIP)) return NodeFilter.FILTER_REJECT;
                if (n.nodeType===1 && n.matches('.leaflet-container')) return NodeFilter.FILTER_REJECT;
                return NodeFilter.FILTER_ACCEPT;
            }
        });
        let n;
        while ((n=walker.nextNode())) {
            if (n.nodeType===3) localizeText(n); else localizeAttrs(n);
        }
    }
    function localizePages() {
        if (paintedLanguage!==language || !dictionary) return;
        document.querySelectorAll(UI_ROOT).forEach(localizeTree);
        const mode = document.querySelector('#mode-toggle');
        if (mode) {
            const label = uiPhrase(mode.getAttribute('aria-pressed')==='true' ? '긴급 모드 해제' : '긴급 모드 시연');
            const span=mode.querySelector('span');
            if (span && span.textContent!==label) span.textContent=label;
            if (mode.getAttribute('aria-label')!==label) mode.setAttribute('aria-label',label);
        }
        document.documentElement.style.setProperty('--jsafe-map-open-label',JSON.stringify(uiPhrase('지도 열기')));
    }
    function watchPageUi() {
        const observer = new MutationObserver(records => {
            if (paintedLanguage!==language || !dictionary) return;
            for (const r of records) {
                if (r.type==='characterData') localizeText(r.target);
                else if (r.type==='attributes') localizeAttrs(r.target);
                else for (const n of r.addedNodes) if (n.isConnected) localizeTree(n);
            }
        });
        observer.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,
            attributeFilter:['placeholder','aria-label','title','alt']});
        document.addEventListener('jsafe:mode',e=>{
            document.body.dataset.uiLiveAlert=String(e.detail?.on && e.detail?.alert?.demo===false);
            const live=e.detail?.on && e.detail?.alert?.demo===false;
            for (const id of ['jsafe-alert-title','jsafe-alert-area','jsafe-alert-body']) {
                const el=document.getElementById(id);
                if (el) el.toggleAttribute('data-live',live);
            }
            localizePages();
        });
    }

    function paint() {
        const now = document.getElementById('js-lang-now');
        if (now) now.textContent = NAMES[language];
        document.querySelectorAll('#js-lang-menu [data-lang]').forEach(b => {
            b.setAttribute('aria-checked', String(b.dataset.lang === language));
        });
        if (paintedLanguage !== language || !dictionary) return;
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const text = el.closest?.('#mode-toggle') && el.closest('#mode-toggle').getAttribute('aria-pressed')==='true'
                ? uiPhrase('긴급 모드 해제') : t(el.dataset.i18n);
            if (typeof text === 'string' && el.textContent!==text) el.textContent = text;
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
            compileUiPatterns();
            paint();
            localizePages();
            document.dispatchEvent(new CustomEvent('jsafe:i18nready',{detail:{language:lang}}));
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
    window.JSafeI18n = Object.freeze({getLanguage:()=>language,t,ui:uiPhrase,setLanguage:choose});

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
        watchPageUi();
        document.getElementById('f-join')?.addEventListener('reset',()=>setTimeout(()=>{
            const select=document.querySelector('#f-join select[name="lang"]');
            if(select) select.value=language;
        },0));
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
