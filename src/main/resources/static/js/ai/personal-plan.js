// J-Safe 개인 대피계획 UI: AI 채팅 말풍선 내부에서 실행하는 ES module
const MAP_MODULE = 'https://unpkg.com/maplibre-gl@6.23.1/dist/maplibre-gl.mjs';
const MAP_CSS = 'https://unpkg.com/maplibre-gl@6.23.1/dist/maplibre-gl.css';
const MAP_STYLE = 'https://tiles.openfreemap.org/styles/bright';
const copy = {
    ko: {
        shelter: '즐겨찾기 대피소', choose: '대피소를 선택하세요', loading: '불러오는 중...',
        origin: '출발 위치', saved: '마이페이지 저장 위치 사용', lat: '위도', lng: '경도',
        preview: '지도 생성', download: 'PDF 저장 ↓', ready: '대피소와 출발 위치를 선택하세요.',
        noFavorites: '즐겨찾기한 대피소가 없습니다. 대피소 지도에서 먼저 찜해 주세요.',
        login: '로그인 후 이용해 주세요.', favoritesError: '즐겨찾기를 불러오지 못했습니다.',
        locationError: '마이페이지의 저장 위치를 확인해 주세요.', locationReady: '저장 위치를 불러왔습니다.',
        chooseLocation: '올바른 위도와 경도를 입력해 주세요.', rendering: '지도 생성 중...',
        mapError: '지도 생성에 실패했습니다. 다시 시도해 주세요.', mapReady: '지도가 준비되었습니다.',
        saving: 'PDF 생성 중...', savedPdf: 'PDF 다운로드를 시작했습니다.', pdfError: 'PDF 생성에 실패했습니다.',
        legend: '파란색: 출발 위치 · 빨간색: 대피소', warning: '위치 참고용 지도입니다. 실제 대피 경로는 표시하지 않습니다.'
    },
    ja: {
        shelter: 'お気に入りの避難所', choose: '避難所を選択してください', loading: '読み込み中…',
        origin: '出発地点', saved: 'マイページの保存位置を使用', lat: '緯度', lng: '経度',
        preview: '地図を作成', download: 'PDF保存 ↓', ready: '避難所と出発地点を選択してください。',
        noFavorites: 'お気に入りの避難所がありません。地図から登録してください。',
        login: 'ログインしてご利用ください。', favoritesError: 'お気に入りを取得できませんでした。',
        locationError: 'マイページの保存位置を確認してください。', locationReady: '保存位置を取得しました。',
        chooseLocation: '有効な緯度と経度を入力してください。', rendering: '地図作成中…',
        mapError: '地図を作成できませんでした。もう一度お試しください。', mapReady: '地図が準備できました。',
        saving: 'PDF作成中…', savedPdf: 'PDFのダウンロードを開始しました。', pdfError: 'PDFの作成に失敗しました。',
        legend: '青：出発地点・赤：避難所', warning: '位置の参考用地図です。実際の避難経路は表示していません。'
    },
    en: {
        shelter: 'Saved shelter', choose: 'Choose a shelter', loading: 'Loading…',
        origin: 'Starting location', saved: 'Use saved profile location', lat: 'Latitude', lng: 'Longitude',
        preview: 'Generate map', download: 'Download PDF ↓', ready: 'Choose a shelter and starting location.',
        noFavorites: 'No saved shelters. Save a shelter from the shelter map first.',
        login: 'Please sign in first.', favoritesError: 'Could not load saved shelters.',
        locationError: 'Please check the saved location in your profile.', locationReady: 'Saved location loaded.',
        chooseLocation: 'Enter valid latitude and longitude values.', rendering: 'Generating map…',
        mapError: 'Could not generate the map. Please try again.', mapReady: 'Your map is ready.',
        saving: 'Generating PDF…', savedPdf: 'PDF download started.', pdfError: 'Could not generate the PDF.',
        legend: 'Blue: starting point · Red: shelter', warning: 'Location reference only. Actual evacuation routes are not shown.'
    },
    zh: {
        shelter: '收藏的避难所', choose: '请选择避难所', loading: '加载中…',
        origin: '出发地点', saved: '使用个人主页保存的位置', lat: '纬度', lng: '经度',
        preview: '生成地图', download: '保存PDF ↓', ready: '请选择避难所和出发地点。',
        noFavorites: '没有收藏的避难所。请先在地图上收藏。',
        login: '请登录后使用。', favoritesError: '无法加载收藏的避难所。',
        locationError: '请确认个人主页中保存的位置信息。', locationReady: '已加载保存的位置。',
        chooseLocation: '请输入有效的经纬度。', rendering: '正在生成地图…',
        mapError: '地图生成失败，请重试。', mapReady: '地图已准备就绪。',
        saving: '正在生成PDF…', savedPdf: '已开始下载PDF。', pdfError: 'PDF生成失败。',
        legend: '蓝色：出发地点 · 红色：避难所', warning: '地图仅供位置参考，不显示实际疏散路线。'
    }
};

function installStyles() {
    if (!document.getElementById('jsafe-inline-plan-style')) {
        const style = document.createElement('style');
        style.id = 'jsafe-inline-plan-style';
        style.textContent = `
            .quick-msg.assistant:has(.jsafe-plan){width:100%;box-sizing:border-box}
            .jsafe-plan{min-width:0;white-space:normal;margin-top:10px;color:#203b57;font-size:12px;line-height:1.5}
            .jsafe-plan *{box-sizing:border-box}
            .jsafe-plan form{display:grid;gap:8px;margin:0}
            .jsafe-plan label,.jsafe-plan .plan-label{display:block;font-weight:700;margin:0;font-size:12px;color:#203b57}
            .jsafe-plan input,.jsafe-plan select{display:block;width:100%;min-width:0;max-width:100%;margin:4px 0 0;padding:7px 8px;background:white;border:1px solid #d6e0e9;border-radius:8px;color:#203b57;font-size:12px!important}
            .jsafe-plan .plan-coords{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px}
            .jsafe-plan button{width:100%;border:0;border-radius:8px;padding:9px 8px;background:#203b57;color:white;font-size:12px!important;font-weight:700!important;margin:0;line-height:1.4}
            .jsafe-plan button.plan-secondary{background:#edf2f6;color:#203b57}
            .jsafe-plan button:disabled{opacity:.5;cursor:default}
            .jsafe-plan .plan-status{margin:8px 0;text-wrap:pretty;color:#52657c;overflow-wrap:anywhere;font-size:12px!important}
            .jsafe-plan .plan-preview{display:block;width:100%;height:auto;border:1px solid #dce1e6;border-radius:8px;margin:8px 0}
            .jsafe-plan .plan-preview[hidden],.jsafe-plan .plan-legend[hidden]{display:none!important}
            .jsafe-plan .plan-legend,.jsafe-plan .plan-warning{font-size:11px!important;color:#52657c;margin:6px 0}
            .jsafe-plan .plan-warning{margin-bottom:8px}
            .jsafe-plan .plan-download{margin-top:6px}
        `;
        document.head.append(style);
    }
    if (!Array.from(document.querySelectorAll('link[rel="stylesheet"]')).some(link => link.href.includes('maplibre-gl.css'))) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = MAP_CSS;
        document.head.append(link);
    }
}

let modulePromise;
function getMapLibre() {
    if (!modulePromise) modulePromise = import(MAP_MODULE).catch(error => { modulePromise = null; throw error; });
    return modulePromise;
}

function createMapImage(maplibregl, plan, signal) {
    return new Promise((resolve, reject) => {
        const container = document.createElement('div');
        // 고정 720x380 렌더링: PDF 서버에 원래와 동일한 1440x760 JPEG를 전달합니다.
        container.style.cssText = 'position:fixed;left:-10000px;top:0;width:720px;height:380px;pointer-events:none;';
        container.setAttribute('aria-hidden', 'true');
        document.body.append(container);
        let map, timer, finished = false;
        const cleanup = () => {
            clearTimeout(timer);
            signal.removeEventListener('abort', abort);
            try { if (map) map.remove(); } catch (_) {}
            container.remove();
        };
        const fail = error => { if (!finished) { finished = true; cleanup(); reject(error); } };
        const abort = () => fail(new DOMException('Aborted', 'AbortError'));
        if (signal.aborted) { abort(); return; }
        signal.addEventListener('abort', abort, { once: true });
        timer = setTimeout(() => fail(new Error('Map timeout')), 30000);
        try {
            const start = [Number(plan.startLng), Number(plan.startLat)];
            const target = [Number(plan.targetLng), Number(plan.targetLat)];
            if (![...start, ...target].every(Number.isFinite) || [plan.startLng, plan.startLat, plan.targetLng, plan.targetLat].some(v => v == null || v === '')) throw new Error('Invalid coordinates');
            map = new maplibregl.Map({
                container, style: MAP_STYLE,
                bounds: new maplibregl.LngLatBounds(start, start).extend(target),
                fitBoundsOptions: { padding: 65, maxZoom: 17 }, interactive: false,
                pixelRatio: 2, canvasContextAttributes: { preserveDrawingBuffer: true }
            });
            map.on('error', event => fail(event.error || new Error('Map error')));
            map.on('load', () => {
                if (finished) return;
                try {
                    map.addSource('locations', { type: 'geojson', data: {
                        type: 'FeatureCollection', features: [
                            {type:'Feature', properties:{color:'#236ECD',radius:8}, geometry:{type:'Point',coordinates:start}},
                            {type:'Feature', properties:{color:'#B42A34',radius:12}, geometry:{type:'Point',coordinates:target}}
                        ]
                    }});
                    map.addLayer({id:'location-markers',type:'circle',source:'locations', paint:{
                        'circle-radius':['get','radius'], 'circle-color':['get','color'],
                        'circle-stroke-width':3, 'circle-stroke-color':'#FFFFFF'
                    }});
                    map.once('idle', () => {
                        if (finished) return;
                        try {
                            const canvas = document.createElement('canvas');
                            canvas.width = 1440; canvas.height = 760;
                            const ctx = canvas.getContext('2d');
                            ctx.drawImage(map.getCanvas(), 0, 0, 1440, 760);
                            ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.fillRect(0,712,1440,48);
                            ctx.fillStyle = '#333333'; ctx.font = '20px sans-serif';
                            ctx.fillText('OpenFreeMap | © OpenMapTiles | © OpenStreetMap contributors',16,736);
                            ctx.fillText('openstreetmap.org/copyright',16,756);
                            canvas.toBlob(blob => {
                                if (finished) return;
                                if (!blob || blob.size > 900000) { fail(new Error('Invalid map image')); return; }
                                finished = true; cleanup(); resolve(blob);
                            }, 'image/jpeg', .85);
                        } catch (error) { fail(error); }
                    });
                } catch (error) { fail(error); }
            });
        } catch (error) { fail(error); }
    });
}

// host는 shared-tools.js의 AI 답변 안에 추가된 div입니다.
export function mountPersonalPlan(host, language = 'ko') {
    language = Object.hasOwn(copy, language) ? language : 'ko';
    const t = copy[language];
    installStyles();
    host.classList.add('jsafe-plan');
    // 문구는 위의 고정된 사전에서만 가져오고 서버 응답은 textContent/Option으로 출력합니다.
    host.innerHTML = `
        <form>
            <label>${t.shelter}<select required disabled></select></label>
            <span class="plan-label">${t.origin}</span>
            <button class="plan-secondary" data-role="location" type="button" disabled>${t.saved}</button>
            <div class="plan-coords">
                <label>${t.lat}<input data-role="lat" type="number" step="any" min="-90" max="90" required></label>
                <label>${t.lng}<input data-role="lng" type="number" step="any" min="-180" max="180" required></label>
            </div>
            <button type="submit" data-role="preview" disabled>${t.preview}</button>
        </form>
        <p class="plan-status" role="status">${t.loading}</p>
        <p class="plan-legend" hidden>${t.legend}</p>
        <img class="plan-preview" hidden alt="${t.legend}">
        <p class="plan-warning">${t.warning}</p>
        <button class="plan-download" data-role="download" type="button" disabled>${t.download}</button>`;
    const q = selector => host.querySelector(selector);
    const form = q('form'), select = q('select'), lat = q('[data-role="lat"]'), lng = q('[data-role="lng"]');
    const locationButton = q('[data-role="location"]'), previewButton = q('[data-role="preview"]');
    const download = q('[data-role="download"]'), status = q('.plan-status'), preview = q('.plan-preview'), legend = q('.plan-legend');
    let prepared = null, previewUrl = null, revision = 0, operation = null, ready = false, saving = false;
    let locating = false, locationRequest = 0;
    select.add(new Option(t.loading, ''));
    const report = message => { status.textContent = message; };
    const sync = () => {
        previewButton.disabled = !ready || !select.value || !lat.value.trim() || !lng.value.trim() || !!operation || locating || saving;
        download.disabled = !prepared || saving || locating;
        locationButton.disabled = !ready || locating || saving;
    };
    const invalidate = () => {
        revision++; prepared = null;
        if (operation) { operation.abort(); operation = null; }
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        previewUrl = null; preview.removeAttribute('src'); preview.hidden = true; legend.hidden = true;
        sync();
    };
    form.addEventListener('input', () => { locationRequest++; invalidate(); report(t.ready); });
    select.addEventListener('change', sync);
    const getJson = async (url, options, message) => {
        const response = await fetch(url, { credentials:'same-origin', cache:'no-store', ...options });
        if (response.status === 401 || response.status === 403) throw new Error(t.login);
        if (!response.ok) throw new Error(message + ' (' + response.status + ')');
        return response.json();
    };
	// 즐겨찾기 대피소 목록 불러오기
	(async () => {
	    select.disabled = true;
	    lat.disabled = true;
	    lng.disabled = true;
	    try {
	        const favorites = await getJson(
	            '/api/me/favorites',
	            { signal: AbortSignal.timeout(10000) },
	            t.favoritesError
	        );

	        if (!Array.isArray(favorites)) {
	            throw new Error(t.favoritesError);
	        }
	        select.replaceChildren(new Option(t.choose, ''));

	        // 즐겨찾기한 대피소가 없는 경우
	        if (favorites.length === 0) {
	            select.replaceChildren(
	                new Option(t.noFavorites, '')
	            );
	            report(t.noFavorites);
	            return;
	        }

	        // 즐겨찾기 대피소 목록 출력
	        for (const shelter of favorites) {
	            if (shelter && shelter.id != null
	                    && shelter.name != null) {
	                select.add(
	                    new Option(
	                        String(shelter.name),
	                        String(shelter.id)
	                    )
	                );
	            }
	        }

	        ready = select.options.length > 1;

	        if (!ready) {
	            throw new Error(t.favoritesError);
	        }
	        report(t.ready);
			
	    } catch (error) {
	        console.error('대피소 조회 실패:', error);
	        const message = error.message === t.login
	            ? t.login
	            : t.favoritesError;
	        select.replaceChildren(new Option(message, ''));
	        report(message);
			
	    } finally {
	        select.disabled = !ready;
	        lat.disabled = !ready;
	        lng.disabled = !ready;
	        sync();
	    }
	})();
	
	
    locationButton.addEventListener('click', async () => {
        if (locating || saving) return;
        const request = ++locationRequest;
        locating = true; sync(); report(t.loading);
        try {
            const data = await getJson('/member/info', {}, t.locationError);
            if (!data.loggedIn) throw new Error(t.login);
            const loc = data.myLocation;
            if (!loc || loc.lat == null || loc.lng == null || String(loc.lat).trim() === '' || String(loc.lng).trim() === '') throw new Error(t.locationError);
            const a = Number(loc.lat), b = Number(loc.lng);
            if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(a)>90 || Math.abs(b)>180 || a===0 || b===0) throw new Error(t.locationError);
            // 기존 마이페이지 기본 위치 처리 유지
            if (Math.abs(a-35.658514)<.000001 && Math.abs(b-139.70133)<.000001) throw new Error(t.locationError);
            if (request !== locationRequest) return;
            invalidate(); lat.value = a; lng.value = b; report(t.locationReady);
        } catch (error) { if (request === locationRequest) report(error.message === t.login ? t.login : t.locationError); }
        finally { locating = false; sync(); }
    });
    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (!ready || !select.value || operation || locating || saving) return;
        if (!form.reportValidity()) return;
        const a = Number(lat.value), b = Number(lng.value);
        if (!Number.isFinite(a) || !Number.isFinite(b) || !lat.value.trim() || !lng.value.trim() || Math.abs(a)>90 || Math.abs(b)>180) { report(t.chooseLocation); return; }
        invalidate(); const version = revision; const controller = new AbortController(); operation = controller; sync();
        const params = new URLSearchParams({shelterId:select.value,startLat:lat.value,startLng:lng.value,language});
        report(t.rendering);
        try {
            const plan = await getJson('/api/pdf/personal-plan', {method:'POST',body:params,signal:controller.signal}, t.mapError);
            if (version !== revision) return;
            const maplibregl = await getMapLibre();
            if (version !== revision) return;
            const image = await createMapImage(maplibregl, plan, controller.signal);
            if (version !== revision) return;
            prepared = {params,image}; previewUrl = URL.createObjectURL(image); preview.src = previewUrl;
            preview.hidden = false; legend.hidden = false; report(t.mapReady);
        } catch (error) {
            if (version === revision && error.name !== 'AbortError') report(error.message === t.login ? t.login : t.mapError);
        } finally {
            if (operation === controller) {operation = null; sync();}
        }
    });
    download.addEventListener('click', async () => {
        if (!prepared || saving) return;
        const selected = prepared; saving = true; sync(); report(t.saving);
        const fields = [select,lat,lng]; fields.forEach(field => field.disabled=true);
        try {
            const formData = new FormData();
            for (const [key,value] of selected.params) formData.append(key,value);
            formData.append('map',selected.image,'map.jpg');
            const response = await fetch('/api/pdf/personal',{method:'POST',body:formData,credentials:'same-origin'});
            if (response.status === 401 || response.status === 403) throw new Error(t.login);
            if (!response.ok) throw new Error(t.pdfError);
            const blob = await response.blob();
            if (!response.headers.get('Content-Type')?.toLowerCase().includes('application/pdf') || !blob.size) throw new Error(t.pdfError);
            const url = URL.createObjectURL(blob), link = document.createElement('a');
            link.href = url; link.download = 'J-Safe-Personal-Plan.pdf'; document.body.append(link); link.click(); link.remove();
            setTimeout(() => URL.revokeObjectURL(url), 30000);
            report(t.savedPdf);
        } catch (error) { report(error.message === t.login ? t.login : t.pdfError); }
        finally { fields.forEach(field=>field.disabled=false); saving=false; sync(); }
    });
}
