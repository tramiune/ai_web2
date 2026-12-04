/**
 * trend-feed.js — Nhay Cloud TikTok-style Bottom Bar (Home / + / Trend)
 * + Full-Screen Vertical AI Trend Reel (/trend & /trend?id=<id>).
 *
 * Self-contained module for nhay.cloud (ai_web2).
 * Reuses window.TREND_TEMPLATES, window.openTrendOrderModal, window.openOrderModal,
 * window.openTopupModal, window.openAllTrendsModal from existing scripts.
 */
(function () {
    'use strict';

    const PENDING_TREND_KEY = 'nhay_pending_trend_id';
    const PENDING_TTL_MS = 10 * 60 * 1000;
    const SWIPE_GUIDE_SEEN_KEY = 'nhay_trend_swipe_guide_seen_v1';
    const MAX_INFINITE_CYCLES = 25;
    const INFINITE_APPEND_THRESHOLD = 5;
    // Landscape 16:9 templates on R2 (1280x736 / 1056x608) — only these use contain over ambient backdrop; portrait stays full-bleed cover
    const LANDSCAPE_TREND_IDS = new Set([227, 226, 225, 244, 229, 246, 231, 241]);

    let _activeTab = 'home'; // 'home' | 'trend'
    let _feedItems = [];
    let _catalogRankMap = new Map();
    let _cyclesAppended = 0;
    let _activeSlideIdx = 0;
    let _soundEnabled = true;
    let _userMuted = false;
    let _waitingFirstGestureForSound = false;
    let _justUnlockedSoundAt = 0;
    let _isPausedByUser = false;
    let _feedRendered = false;
    let _observer = null;
    let _swipeHintDismissed = false;
    let _swipeHintTimer = null;
    let _swipeHintShownAt = 0;
    let _modalWatchObserver = null;
    let _isModalCoveringFeed = false;
    let _prevCompletedIds = new Set();
    let _ordersBaselineReady = false;
    let _unreadCompletedCount = 0;

    // Single persistent never-detached <video> player (guarantees iOS Safari/Chrome keep sound ON across all swipes!)
    let _playerInitialized = false;
    let _playerSlideIdx = -1;
    let _playerUrl = '';
    let _playSeq = 0;
    let _scrollIdleTimer = null;
    let _preloadVideoEl = null;

    function isVi() {
        const lang = (window.currentLang || document.documentElement.lang || 'vi').toLowerCase();
        return lang.startsWith('vi');
    }

    function tr(vi, en) {
        return isVi() ? vi : en;
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function notify(msg) {
        if (typeof window.showToast === 'function') {
            window.showToast(msg);
            return;
        }
        let el = document.getElementById('trend-feed-fallback-toast');
        if (!el) {
            el = document.createElement('div');
            el.id = 'trend-feed-fallback-toast';
            el.style.cssText =
                'position:fixed;top:62px;left:50%;transform:translateX(-50%);z-index:100050;' +
                'background:rgba(10,14,26,0.95);color:#fff;padding:10px 18px;border-radius:999px;' +
                'border:1px solid rgba(0,242,254,0.5);font-size:0.84rem;font-weight:700;' +
                'box-shadow:0 10px 28px rgba(0,0,0,0.5);max-width:92vw;text-align:center;' +
                'pointer-events:none;transition:opacity .2s;';
            document.body.appendChild(el);
        }
        el.textContent = msg;
        el.style.display = 'block';
        el.style.opacity = '1';
        clearTimeout(el._t);
        el._t = setTimeout(() => {
            el.style.opacity = '0';
            setTimeout(() => { el.style.display = 'none'; }, 220);
        }, 2800);
    }

    function isTrendRoute() {
        const p = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
        if (p === '/trend') return true;
        try {
            const params = new URLSearchParams(window.location.search);
            return params.get('tab') === 'trend';
        } catch (_) {
            return false;
        }
    }

    function getDeepLinkTrendId() {
        try {
            const params = new URLSearchParams(window.location.search);
            const raw = params.get('id') || params.get('trend');
            const n = Number(raw);
            return Number.isFinite(n) && n > 0 ? n : null;
        } catch (_) {
            return null;
        }
    }

    function savePendingTrendId(trendId) {
        try {
            if (!trendId) {
                localStorage.removeItem(PENDING_TREND_KEY);
                return;
            }
            localStorage.setItem(PENDING_TREND_KEY, JSON.stringify({
                id: Number(trendId),
                ts: Date.now(),
            }));
        } catch (_) {}
    }

    function consumePendingTrendId() {
        try {
            const raw = localStorage.getItem(PENDING_TREND_KEY);
            if (!raw) return null;
            localStorage.removeItem(PENDING_TREND_KEY);
            const parsed = JSON.parse(raw);
            if (!parsed || !parsed.id || !parsed.ts) return null;
            if ((Date.now() - Number(parsed.ts)) > PENDING_TTL_MS) return null;
            return Number(parsed.id);
        } catch (_) {
            return null;
        }
    }

    function getCatalogCount() {
        return Array.isArray(window.TREND_TEMPLATES) ? window.TREND_TEMPLATES.length : 26;
    }

    function ensureCatalogRankMap() {
        if (_catalogRankMap.size > 0) return;
        const list = Array.isArray(window.TREND_TEMPLATES) ? window.TREND_TEMPLATES : [];
        list.forEach((item, i) => {
            _catalogRankMap.set(Number(item.id), i + 1);
        });
    }

    function shuffleArray(arr) {
        const out = arr.slice();
        for (let i = out.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = out[i];
            out[i] = out[j];
            out[j] = tmp;
        }
        return out;
    }

    function spreadLandscapeItems(list) {
        // Gently prevent 2 horizontal (16:9) clips back-to-back while keeping index 0 untouched
        for (let i = 1; i < list.length; i++) {
            if (LANDSCAPE_TREND_IDS.has(Number(list[i - 1].id)) && LANDSCAPE_TREND_IDS.has(Number(list[i].id))) {
                for (let j = i + 1; j < list.length; j++) {
                    if (!LANDSCAPE_TREND_IDS.has(Number(list[j].id))) {
                        const tmp = list[i];
                        list[i] = list[j];
                        list[j] = tmp;
                        break;
                    }
                }
            }
        }
        return list;
    }

    function createSmartShuffledCycle(prevLastId, forceFirstId) {
        const base = Array.isArray(window.TREND_TEMPLATES) ? window.TREND_TEMPLATES.slice() : [];
        if (!base.length) return [];
        ensureCatalogRankMap();

        if (forceFirstId) {
            const idx = base.findIndex((t) => Number(t.id) === Number(forceFirstId));
            if (idx >= 0) {
                const [pinned] = base.splice(idx, 1);
                const rest = shuffleArray(base);
                return spreadLandscapeItems([pinned, ...rest]);
            }
        }

        if (!prevLastId) {
            // Opening slide (no ?id=): pick randomly from full-bleed vertical portrait winners (1-photo or Top 3 Hot)
            const openers = base.filter((t) => {
                const id = Number(t.id);
                const rank = _catalogRankMap.get(id) || 99;
                return !LANDSCAPE_TREND_IDS.has(id) && (t.imageCount === 1 || rank <= 3);
            });
            const pool = openers.length ? openers : base;
            const chosen = pool[Math.floor(Math.random() * pool.length)];
            const chosenIdx = base.findIndex((t) => Number(t.id) === Number(chosen.id));
            if (chosenIdx >= 0) {
                const [first] = base.splice(chosenIdx, 1);
                const rest = shuffleArray(base);
                return spreadLandscapeItems([first, ...rest]);
            }
        }

        // Subsequent infinite cycles: full Fisher-Yates shuffle + never duplicate seam with prevLastId
        const cycle = shuffleArray(base);
        if (prevLastId && cycle.length > 1 && Number(cycle[0].id) === Number(prevLastId)) {
            const swapIdx = 1 + Math.floor(Math.random() * (cycle.length - 1));
            const tmp = cycle[0];
            cycle[0] = cycle[swapIdx];
            cycle[swapIdx] = tmp;
        }
        return spreadLandscapeItems(cycle);
    }

    function buildFeedItems() {
        return createSmartShuffledCycle(null, getDeepLinkTrendId());
    }

    function isUserLoggedIn() {
        return Boolean(window.__currentUserData && window.__currentUserData.uid);
    }

    function isAnyOverlayModalOpen() {
        const modalIds = [
            'trend-order-modal',
            'all-trends-modal',
            'order-modal',
            'topup-modal',
            'pricing-modal',
            'confirm-modal',
            'auth-modal',
            'video-viewer-modal',
            'template-preview-modal',
            'batch-channel-modal',
            'course-intro-modal',
        ];
        for (let i = 0; i < modalIds.length; i++) {
            const el = document.getElementById(modalIds[i]);
            if (!el) continue;
            if (el.hidden) continue;
            const style = window.getComputedStyle(el);
            if (style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity || '1') > 0) {
                return true;
            }
        }
        const inapp = document.getElementById('inapp-browser-modal');
        if (inapp && !inapp.hidden) return true;
        return false;
    }

    function soundIconSvg(on) {
        if (on) {
            return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
            </svg>`;
        }
        return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
            <line x1="23" y1="9" x2="17" y2="15"></line>
            <line x1="17" y1="9" x2="23" y2="15"></line>
        </svg>`;
    }

    function updateAllSoundButtons() {
        const view = document.getElementById('trend-feed-view');
        if (view) view.classList.toggle('is-sound-on', _soundEnabled);

        document.querySelectorAll('.trend-rail-btn--sound').forEach((btn) => {
            const circle = btn.querySelector('.trend-rail-btn__circle');
            const label = btn.querySelector('.trend-rail-btn__label');
            if (circle) circle.innerHTML = soundIconSvg(_soundEnabled);
            if (label) label.textContent = _soundEnabled ? tr('Đang bật', 'Sound') : tr('Tắt tiếng', 'Muted');
            btn.setAttribute('aria-pressed', _soundEnabled ? 'true' : 'false');
        });
    }

    function getSharedPlayer() {
        return document.getElementById('trend-shared-player');
    }

    function markActivePlayerReady() {
        const player = getSharedPlayer();
        const scroller = document.getElementById('trend-reel-scroller');
        if (!player || !scroller) return;
        if (_activeTab !== 'trend' || _playerSlideIdx !== _activeSlideIdx) return;
        if (player.readyState < 2) return;

        player.classList.add('is-ready');
        const activeSlide = scroller.querySelector(`.trend-reel-slide[data-slide-idx="${_activeSlideIdx}"]`);
        if (activeSlide) activeSlide.classList.add('is-video-ready');
    }

    function initSharedPlayer() {
        if (_playerInitialized) return;
        const player = getSharedPlayer();
        if (!player) return;
        _playerInitialized = true;

        player.loop = true;
        player.playsInline = true;
        player.setAttribute('playsinline', '');
        player.setAttribute('webkit-playsinline', '');
        player.preload = 'auto';

        const onReady = () => {
            markActivePlayerReady();
            // Resume automatically once buffered if playback was waiting on network load
            if (
                _activeTab === 'trend' &&
                !_isModalCoveringFeed &&
                !document.hidden &&
                !_isPausedByUser &&
                _playerSlideIdx === _activeSlideIdx &&
                player.paused
            ) {
                attemptPlaySharedPlayer();
            }
        };

        player.addEventListener('loadedmetadata', () => {
            if (player.videoWidth && player.videoHeight && _playerSlideIdx === _activeSlideIdx) {
                const isLand = player.videoWidth > player.videoHeight * 1.08;
                const layer = document.getElementById('trend-player-layer');
                if (layer) layer.classList.toggle('is-landscape', isLand);
                const scroller = document.getElementById('trend-reel-scroller');
                const activeSlide = scroller?.querySelector(`.trend-reel-slide[data-slide-idx="${_activeSlideIdx}"]`);
                if (activeSlide) activeSlide.classList.toggle('is-landscape', isLand);
            }
        });
        player.addEventListener('loadeddata', onReady);
        player.addEventListener('canplay', onReady);
        player.addEventListener('playing', markActivePlayerReady);
        player.addEventListener('timeupdate', () => {
            if (player.currentTime > 0.01) markActivePlayerReady();
        });
    }

    function warmPreloadNextSlide(centerIdx) {
        const nextItem = _feedItems[centerIdx + 1];
        if (!nextItem || !nextItem.videoUrl) return;
        if (!_preloadVideoEl) {
            _preloadVideoEl = document.createElement('video');
            _preloadVideoEl.muted = true;
            _preloadVideoEl.playsInline = true;
            _preloadVideoEl.preload = 'auto';
            _preloadVideoEl.setAttribute('aria-hidden', 'true');
            _preloadVideoEl.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;left:-9999px;top:-9999px;';
            document.body.appendChild(_preloadVideoEl);
        }
        if (_preloadVideoEl.getAttribute('data-url') !== nextItem.videoUrl) {
            _preloadVideoEl.setAttribute('data-url', nextItem.videoUrl);
            _preloadVideoEl.src = nextItem.videoUrl;
            try { _preloadVideoEl.load(); } catch (_) {}
        }
    }

    function attemptPlaySharedPlayer() {
        const player = getSharedPlayer();
        if (!player) return;

        const wantSound = _soundEnabled && !_userMuted;
        player.muted = !wantSound;
        if (wantSound) {
            try { player.volume = 1; } catch (_) {}
        }

        const seq = ++_playSeq;
        const p = player.play();
        if (p && typeof p.catch === 'function') {
            p.catch((err) => {
                if (seq !== _playSeq) return; // Ignore stale promise from an earlier slide
                const errName = err && err.name ? err.name : '';
                // Only fall back to muted on genuine NotAllowedError (never on AbortError during fast swipes!)
                if (errName === 'NotAllowedError' && !player.muted) {
                    _soundEnabled = false;
                    _waitingFirstGestureForSound = !_userMuted;
                    updateAllSoundButtons();
                    player.muted = true;
                    player.play().catch(() => {});
                }
            });
        }
    }

    function toggleSound(forceOn, isExplicitUserAction = true) {
        _soundEnabled = typeof forceOn === 'boolean' ? forceOn : !_soundEnabled;
        if (isExplicitUserAction) {
            _userMuted = !_soundEnabled;
        }
        if (_soundEnabled) {
            _waitingFirstGestureForSound = false;
        }
        updateAllSoundButtons();

        const player = getSharedPlayer();
        if (!player) return;
        player.muted = !_soundEnabled;
        if (_soundEnabled) {
            try { player.volume = 1; } catch (_) {}
        }
        if (_soundEnabled && _activeTab === 'trend' && !_isPausedByUser && !_isModalCoveringFeed) {
            const p = player.play();
            if (p && typeof p.catch === 'function') p.catch(() => {});
        }
    }

    function pauseAllFeedVideos() {
        const player = getSharedPlayer();
        if (player) {
            try { player.pause(); } catch (_) {}
        }
    }

    function syncVideoWindow(centerIdx) {
        const scroller = document.getElementById('trend-reel-scroller');
        const player = getSharedPlayer();
        if (!scroller || !player || !_feedItems.length) return;

        initSharedPlayer();
        const item = _feedItems[centerIdx];
        if (!item) return;

        const slides = scroller.querySelectorAll('.trend-reel-slide');
        let activeSlide = null;
        slides.forEach((slide) => {
            const idx = Number(slide.getAttribute('data-slide-idx'));
            if (idx === centerIdx) {
                activeSlide = slide;
            } else {
                slide.classList.remove('is-video-ready', 'is-paused');
            }
        });

        const isLandscape = LANDSCAPE_TREND_IDS.has(Number(item.id));
        const playerLayer = document.getElementById('trend-player-layer');
        if (playerLayer) playerLayer.classList.toggle('is-landscape', isLandscape);

        const urlChanged = _playerUrl !== item.videoUrl;
        if (urlChanged) {
            _playerUrl = item.videoUrl;
            _playerSlideIdx = centerIdx;
            _isPausedByUser = false;

            if (activeSlide) activeSlide.classList.remove('is-video-ready', 'is-paused');
            player.classList.remove('is-ready');

            const backdrop = document.getElementById('trend-player-backdrop');
            if (backdrop && item.posterUrl) {
                backdrop.src = item.posterUrl;
                backdrop.classList.add('is-visible');
            }

            player.src = item.videoUrl;
            try { player.currentTime = 0; } catch (_) {}
            warmPreloadNextSlide(centerIdx);
        } else {
            _playerSlideIdx = centerIdx;
            if (player.readyState >= 2) {
                markActivePlayerReady();
            }
        }

        if (_activeTab === 'trend' && !_isModalCoveringFeed && !document.hidden) {
            if (activeSlide) activeSlide.classList.remove('is-paused');
            _isPausedByUser = false;
            attemptPlaySharedPlayer();
        } else {
            try { player.pause(); } catch (_) {}
        }

        ensureInfiniteBuffer(centerIdx);
        updateHudCounter();
        updateDesktopArrows();
    }

    function updateHudCounter() {
        const el = document.getElementById('trend-feed-counter');
        if (!el) return;
        el.textContent = '';
    }

    function updateDesktopArrows() {
        const upBtn = document.getElementById('trend-arrow-up');
        const downBtn = document.getElementById('trend-arrow-down');
        if (upBtn) upBtn.disabled = _activeSlideIdx <= 0;
        if (downBtn) downBtn.disabled = _cyclesAppended >= MAX_INFINITE_CYCLES && _activeSlideIdx >= (_feedItems.length - 1);
    }

    function scrollToSlide(idx, smooth = true) {
        const scroller = document.getElementById('trend-reel-scroller');
        if (!scroller || !_feedItems.length) return;
        ensureInfiniteBuffer(idx);
        const clamped = Math.max(0, Math.min(_feedItems.length - 1, idx));
        const target = scroller.querySelector(`.trend-reel-slide[data-slide-idx="${clamped}"]`);
        if (target) {
            target.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
        }
    }

    function hasSeenSwipeGuide() {
        try {
            return localStorage.getItem(SWIPE_GUIDE_SEEN_KEY) === '1';
        } catch (_) {
            return false;
        }
    }

    function markSwipeGuideSeen() {
        try {
            localStorage.setItem(SWIPE_GUIDE_SEEN_KEY, '1');
        } catch (_) {}
    }

    function maybeShowFirstTimeSwipeGuide() {
        if (_swipeHintDismissed || hasSeenSwipeGuide()) return;
        if (_activeTab !== 'trend' || _isModalCoveringFeed || _feedItems.length <= 1) return;

        const hint = document.getElementById('trend-swipe-hint');
        if (!hint) return;

        const titleEl = hint.querySelector('.trend-swipe-hint__title');
        const subEl = hint.querySelector('.trend-swipe-hint__sub');
        if (titleEl) titleEl.textContent = tr('Vuốt lên để xem', 'Swipe up to watch');
        if (subEl) {
            const total = getCatalogCount();
            subEl.textContent = tr(
                `Trượt khám phá ${total} mẫu Trend AI`,
                `Scroll through ${total} AI trends`
            );
        }

        hint.classList.remove('is-hidden');
        hint.classList.add('is-visible');
        hint.setAttribute('aria-hidden', 'false');
        _swipeHintShownAt = Date.now();

        clearTimeout(_swipeHintTimer);
        _swipeHintTimer = setTimeout(() => {
            dismissSwipeHint(true);
        }, 6000);
    }

    function dismissSwipeHint(persist = true) {
        clearTimeout(_swipeHintTimer);
        _swipeHintTimer = null;

        const hint = document.getElementById('trend-swipe-hint');
        if (hint) {
            hint.classList.remove('is-visible');
            hint.classList.add('is-hidden');
            hint.setAttribute('aria-hidden', 'true');
        }

        if (persist) {
            _swipeHintDismissed = true;
            markSwipeGuideSeen();
        }
    }

    function updateFeedHudAuth() {
        const coinBtn = document.getElementById('trend-hud-coin-btn');
        const loginBtn = document.getElementById('trend-hud-login-btn');
        const coinVal = document.getElementById('trend-hud-coin-val');

        const loggedIn = isUserLoggedIn();
        if (coinBtn) coinBtn.style.display = loggedIn ? 'inline-flex' : 'none';
        if (loginBtn) loginBtn.style.display = loggedIn ? 'none' : 'inline-flex';
        if (coinVal && loggedIn) {
            coinVal.textContent = String(Number(window.__currentUserData?.coins ?? 0));
        }
    }

    function buildExternalTrendUrl(trendId) {
        try {
            const url = new URL(window.location.href);
            url.pathname = '/trend';
            url.searchParams.delete('tab');
            url.searchParams.delete('trend');
            if (trendId) {
                url.searchParams.set('id', String(trendId));
            }
            return url.toString();
        } catch (_) {
            return trendId
                ? `${window.location.origin}/trend?id=${trendId}`
                : `${window.location.origin}/trend`;
        }
    }

    function handleCreateTrendClick(item) {
        if (!item) return;

        // Track interest in Trend template
        try {
            if (typeof window.fbq === 'function') {
                window.fbq('track', 'ViewContent', {
                    content_name: item.titleVi,
                    content_ids: [String(item.id)],
                    content_type: 'ai_trend_template',
                    value: item.cost * 1000,
                    currency: 'VND',
                });
            }
        } catch (_) {}

        if (!isUserLoggedIn()) {
            savePendingTrendId(item.id);
            if (typeof window.__nhayPromptAuthModal === 'function') {
                window.__nhayPromptAuthModal({
                    dismissible: true,
                    targetUrl: buildExternalTrendUrl(item.id),
                    desc: tr(
                        `Đăng nhập Google 3 giây để tạo mẫu «${item.titleVi}» (${item.cost} Coin).`,
                        `Sign in with Google to create "${item.titleEn}" (${item.cost} Coins).`
                    ),
                });
            } else if (typeof window.loginUser === 'function') {
                window.loginUser();
            }
            return;
        }

        if (typeof window.openTrendOrderModal === 'function') {
            window.openTrendOrderModal(item.id);
        }
    }

    function flashShareSuccess(btnEl) {
        if (!btnEl) return;
        const circle = btnEl.querySelector('.trend-rail-btn__circle');
        const label = btnEl.querySelector('.trend-rail-btn__label');
        const origIcon = circle ? circle.innerHTML : '';
        const origLabel = label ? label.textContent : '';
        btnEl.classList.add('trend-rail-btn--copied');
        if (circle) {
            circle.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
        }
        if (label) label.textContent = tr('Đã copy', 'Copied');
        clearTimeout(btnEl._copyT);
        btnEl._copyT = setTimeout(() => {
            btnEl.classList.remove('trend-rail-btn--copied');
            if (circle && origIcon) circle.innerHTML = origIcon;
            if (label && origLabel) label.textContent = origLabel;
        }, 1800);
    }

    async function copyTrendShareLink(item, btnEl) {
        if (!item) return;
        const url = `${window.location.origin}/trend?id=${item.id}`;
        const title = isVi() ? item.titleVi : item.titleEn;
        const shareText = tr(`Tạo video AI "${title}" cực nhanh trên Nhay Cloud:`, `Create "${title}" AI video on Nhay Cloud:`);
        const okMsg = tr('🔗 Đã sao chép link mẫu Trend!', '🔗 Trend link copied!');

        // 1. Prefer native mobile share sheet (Zalo, Messenger, TikTok, Copy...) when available
        const isCoarsePointer = Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
        if (isCoarsePointer && typeof navigator.share === 'function') {
            try {
                await navigator.share({ title, text: shareText, url });
                return;
            } catch (err) {
                if (err && err.name === 'AbortError') return;
                // Fall through to clipboard copy if share sheet failed
            }
        }

        // 2. Copy to clipboard + guaranteed visual confirmation
        let copied = false;
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            try {
                await navigator.clipboard.writeText(url);
                copied = true;
            } catch (_) {}
        }
        if (!copied) {
            copied = fallbackCopy(url);
        }
        flashShareSuccess(btnEl);
        notify(copied ? okMsg : url);
    }

    function fallbackCopy(text) {
        try {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.setAttribute('readonly', '');
            ta.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0;';
            document.body.appendChild(ta);
            ta.focus();
            ta.select();
            ta.setSelectionRange(0, text.length);
            const ok = document.execCommand('copy');
            document.body.removeChild(ta);
            return Boolean(ok);
        } catch (_) {
            return false;
        }
    }

    function renderSlideHtml(item, idx) {
        const title = isVi() ? item.titleVi : item.titleEn;
        const desc = isVi()
            ? (item.descVi || `Chỉ cần tải ${item.imageCount} ảnh lên — AI tự tạo video bắt trend dài ${item.durationSec}s siêu mượt.`)
            : (item.descEn || `Upload ${item.imageCount} ${item.imageCount > 1 ? 'photos' : 'photo'} and generate this ${item.durationSec}s AI trend video in seconds.`);
        const imgText = isVi()
            ? `${item.imageCount} ảnh · ${item.durationSec}s`
            : `${item.imageCount} ${item.imageCount > 1 ? 'photos' : 'photo'} · ${item.durationSec}s`;
        const origRank = _catalogRankMap.get(Number(item.id)) || 99;
        const rankTag = origRank <= 6
            ? `<span class="trend-reel-tag trend-reel-tag--hot">HOT</span>`
            : '';
        const landscapeCls = LANDSCAPE_TREND_IDS.has(Number(item.id)) ? ' is-landscape' : '';
        const catalogCount = getCatalogCount();

        return `
            <article class="trend-reel-slide${landscapeCls}" data-slide-idx="${idx}" data-trend-id="${item.id}">
                <div class="trend-reel-media" data-action="toggle-play">
                    <img class="trend-reel-poster-bg" src="${item.posterUrl}" alt="" loading="${idx <= 2 ? 'eager' : 'lazy'}" decoding="async" aria-hidden="true">
                    <img class="trend-reel-poster" src="${item.posterUrl}" alt="${escapeHtml(title)}" loading="${idx <= 2 ? 'eager' : 'lazy'}" decoding="async">
                </div>

                <div class="trend-reel-scrim-top"></div>
                <div class="trend-reel-scrim-bottom"></div>

                <div class="trend-reel-pause-indicator" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>
                </div>

                <button type="button" class="trend-reel-unmute-chip" data-action="unmute">
                    <span class="trend-reel-unmute-chip__icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
                            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" fill-opacity="0.2"></polygon>
                            <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
                            <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
                        </svg>
                    </span>
                    <span>${tr('Chạm để bật âm thanh', 'Tap for sound')}</span>
                </button>

                <div class="trend-reel-rail">
                    <button type="button" class="trend-rail-btn trend-rail-btn--sound" data-action="toggle-sound" aria-label="${tr('Bật/tắt tiếng', 'Toggle sound')}">
                        <span class="trend-rail-btn__circle">${soundIconSvg(_soundEnabled)}</span>
                        <span class="trend-rail-btn__label">${_soundEnabled ? tr('Đang bật', 'Sound') : tr('Tắt tiếng', 'Muted')}</span>
                    </button>
                    <button type="button" class="trend-rail-btn" data-action="open-grid" aria-label="${tr(`Tất cả ${catalogCount} mẫu`, `All ${catalogCount} trends`)}">
                        <span class="trend-rail-btn__circle">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <rect x="3" y="3" width="7" height="7" rx="1.5"></rect>
                                <rect x="14" y="3" width="7" height="7" rx="1.5"></rect>
                                <rect x="3" y="14" width="7" height="7" rx="1.5"></rect>
                                <rect x="14" y="14" width="7" height="7" rx="1.5"></rect>
                            </svg>
                        </span>
                        <span class="trend-rail-btn__label">${catalogCount} ${tr('mẫu', 'all')}</span>
                    </button>
                    <button type="button" class="trend-rail-btn" data-action="share" aria-label="${tr('Chia sẻ link mẫu', 'Share trend link')}">
                        <span class="trend-rail-btn__circle">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <circle cx="18" cy="5" r="3"></circle>
                                <circle cx="6" cy="12" r="3"></circle>
                                <circle cx="18" cy="19" r="3"></circle>
                                <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
                                <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
                            </svg>
                        </span>
                        <span class="trend-rail-btn__label">${tr('Chia sẻ', 'Share')}</span>
                    </button>
                </div>

                <div class="trend-reel-footer">
                    <div class="trend-reel-meta">
                        ${rankTag}
                        <span class="trend-reel-tag">${imgText}</span>
                    </div>
                    <h2 class="trend-reel-title">${escapeHtml(title)}</h2>
                    <p class="trend-reel-desc" data-action="toggle-desc">${escapeHtml(desc)}</p>
                    <button type="button" class="trend-reel-cta" data-action="create">
                        <svg class="trend-reel-cta__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"></path>
                            <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z"></path>
                        </svg>
                        <span class="trend-reel-cta__text">${tr('Tạo video này', 'Create video')}</span>
                        <span class="trend-reel-cta__sep" aria-hidden="true">·</span>
                        <span class="trend-reel-cta__price">${item.cost} Coin</span>
                    </button>
                </div>
            </article>
        `;
    }

    function ensureInfiniteBuffer(centerIdx) {
        if (!_feedRendered || _cyclesAppended >= MAX_INFINITE_CYCLES) return;
        if (!_feedItems.length) return;
        if (centerIdx < _feedItems.length - INFINITE_APPEND_THRESHOLD) return;

        const scroller = document.getElementById('trend-reel-scroller');
        if (!scroller) return;

        const prevLastId = _feedItems[_feedItems.length - 1]?.id || null;
        const nextBatch = createSmartShuffledCycle(prevLastId, null);
        if (!nextBatch.length) return;

        const startIdx = _feedItems.length;
        _feedItems.push(...nextBatch);
        _cyclesAppended += 1;

        const html = nextBatch.map((item, offset) => renderSlideHtml(item, startIdx + offset)).join('');
        scroller.insertAdjacentHTML('beforeend', html);

        if (_observer) {
            for (let i = startIdx; i < _feedItems.length; i++) {
                const el = scroller.querySelector(`.trend-reel-slide[data-slide-idx="${i}"]`);
                if (el) _observer.observe(el);
            }
        }
        updateAllSoundButtons();
    }

    function renderFeedIfNeeded() {
        if (_feedRendered) return;
        const scroller = document.getElementById('trend-reel-scroller');
        if (!scroller) return;

        _feedItems = buildFeedItems();
        if (!_feedItems.length) return;
        _cyclesAppended = 1;

        scroller.innerHTML = _feedItems.map((item, idx) => renderSlideHtml(item, idx)).join('');

        // Event delegation inside scroller
        scroller.addEventListener('click', (e) => {
            const actionEl = e.target.closest('[data-action]');
            if (!actionEl) return;
            const slide = actionEl.closest('.trend-reel-slide');
            if (!slide) return;
            const idx = Number(slide.getAttribute('data-slide-idx'));
            const item = _feedItems[idx];
            const action = actionEl.getAttribute('data-action');
            dismissSwipeHint(true);

            if (action === 'toggle-play') {
                // If auto-muted on cold load, first tap turns sound ON instead of pausing!
                if (_waitingFirstGestureForSound && !_userMuted) {
                    _justUnlockedSoundAt = Date.now();
                    toggleSound(true, false);
                    return;
                }
                if (Date.now() - _justUnlockedSoundAt < 450) {
                    return;
                }
                const player = getSharedPlayer();
                if (!player || idx !== _activeSlideIdx) return;
                if (player.paused) {
                    _isPausedByUser = false;
                    slide.classList.remove('is-paused');
                    player.play().catch(() => {});
                } else {
                    _isPausedByUser = true;
                    slide.classList.add('is-paused');
                    player.pause();
                }
            } else if (action === 'toggle-desc') {
                e.stopPropagation();
                actionEl.classList.toggle('is-expanded');
            } else if (action === 'unmute') {
                e.stopPropagation();
                toggleSound(true);
            } else if (action === 'toggle-sound') {
                e.stopPropagation();
                toggleSound();
            } else if (action === 'open-grid') {
                e.stopPropagation();
                if (typeof window.openAllTrendsModal === 'function') {
                    window.openAllTrendsModal();
                }
            } else if (action === 'share') {
                e.stopPropagation();
                copyTrendShareLink(item, actionEl);
            } else if (action === 'create') {
                e.stopPropagation();
                handleCreateTrendClick(item);
            }
        });

        // Observe which slide is snapped in viewport
        _observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
                    const idx = Number(entry.target.getAttribute('data-slide-idx'));
                    if (Number.isFinite(idx) && idx !== _activeSlideIdx) {
                        _activeSlideIdx = idx;
                        dismissSwipeHint(true);
                        syncVideoWindow(_activeSlideIdx);
                    }
                }
            });
        }, {
            root: scroller,
            threshold: [0.6],
        });

        scroller.querySelectorAll('.trend-reel-slide').forEach((s) => _observer.observe(s));

        // Seamless poster reveal while actively dragging/scrolling + guaranteed settle sync
        let swipeTouchStartY = null;
        scroller.addEventListener('touchstart', (ev) => {
            if (ev.touches && ev.touches.length) {
                swipeTouchStartY = ev.touches[0].clientY;
            }
        }, { passive: true });
        scroller.addEventListener('touchmove', (ev) => {
            if (swipeTouchStartY !== null && ev.touches && ev.touches.length) {
                if (Math.abs(ev.touches[0].clientY - swipeTouchStartY) > 16) {
                    dismissSwipeHint(true);
                    swipeTouchStartY = null;
                }
            }
        }, { passive: true });
        scroller.addEventListener('scroll', () => {
            const slideH = scroller.clientHeight || 1;
            const offsetFromActive = Math.abs(scroller.scrollTop - (_activeSlideIdx * slideH));
            if (scroller.scrollTop > 18) {
                dismissSwipeHint(true);
            }
            if (offsetFromActive > 8) {
                scroller.classList.add('is-scrolling');
            }
            clearTimeout(_scrollIdleTimer);
            _scrollIdleTimer = setTimeout(() => {
                scroller.classList.remove('is-scrolling');
                const settled = Math.max(0, Math.min(_feedItems.length - 1, Math.round(scroller.scrollTop / slideH)));
                if (settled !== _activeSlideIdx) {
                    _activeSlideIdx = settled;
                    dismissSwipeHint(true);
                    syncVideoWindow(_activeSlideIdx);
                } else {
                    markActivePlayerReady();
                }
            }, 95);
        }, { passive: true });
        scroller.addEventListener('wheel', (ev) => {
            if (Math.abs(ev.deltaY) > 6) {
                dismissSwipeHint(true);
            }
        }, { passive: true });

        _feedRendered = true;
        updateAllSoundButtons();
        updateHudCounter();
        updateDesktopArrows();
    }

    function updateBottomBarState() {
        document.querySelectorAll('#app-bottom-nav .app-bottom-nav__tab').forEach((btn) => {
            const tab = btn.getAttribute('data-tab');
            const active = tab === _activeTab;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-current', active ? 'page' : 'false');
        });

        if (_activeTab === 'home') {
            _unreadCompletedCount = 0;
            refreshHomeOrderBadge();
        }
    }

    function updateUrlForTab(tab, pushHistory) {
        try {
            const url = new URL(window.location.href);
            const curPath = (url.pathname || '/').replace(/\/+$/, '') || '/';
            if (tab === 'trend') {
                url.searchParams.delete('tab');
                if (curPath !== '/trend') {
                    const nextUrl = '/trend' + (url.search || '');
                    if (pushHistory) window.history.pushState({ nhayTab: 'trend' }, '', nextUrl);
                    else window.history.replaceState({ nhayTab: 'trend' }, '', nextUrl);
                }
            } else {
                url.searchParams.delete('tab');
                url.searchParams.delete('id');
                url.searchParams.delete('trend');
                if (curPath === '/trend') {
                    const nextUrl = '/' + (url.search || '');
                    if (pushHistory) window.history.pushState({ nhayTab: 'home' }, '', nextUrl);
                    else window.history.replaceState({ nhayTab: 'home' }, '', nextUrl);
                }
            }
        } catch (_) {}
    }

    function switchNhayTab(tab, opts) {
        const options = opts || {};
        const nextTab = tab === 'trend' ? 'trend' : 'home';
        const view = document.getElementById('trend-feed-view');

        _activeTab = nextTab;
        document.body.classList.toggle('tab-trend-active', nextTab === 'trend');
        if (view) view.classList.toggle('is-active', nextTab === 'trend');
        updateBottomBarState();

        if (options.syncUrl !== false) {
            updateUrlForTab(nextTab, Boolean(options.pushHistory));
        }

        if (nextTab === 'trend') {
            // If guest had auth or in-app browser modal open when switching back to trend, dismiss it cleanly
            const authModal = document.getElementById('auth-modal');
            if (authModal && authModal.classList.contains('auth-modal--dismissible')) {
                authModal.style.display = 'none';
            }
            if (typeof window.closeDismissibleInAppModal === 'function') {
                window.closeDismissibleInAppModal();
            }

            renderFeedIfNeeded();
            updateFeedHudAuth();

            // When user taps into Trend tab (real user gesture), enable sound immediately unless they explicitly muted
            if (options.fromUserGesture && !_userMuted) {
                _soundEnabled = true;
                _waitingFirstGestureForSound = false;
                updateAllSoundButtons();
            }

            if (options.trendId) {
                const targetIdx = _feedItems.findIndex((t) => Number(t.id) === Number(options.trendId));
                if (targetIdx >= 0) {
                    _activeSlideIdx = targetIdx;
                    scrollToSlide(targetIdx, false);
                }
            }

            _isModalCoveringFeed = isAnyOverlayModalOpen();
            // Run synchronously inside click gesture so mobile Safari/Chrome allow unmuted playback immediately!
            syncVideoWindow(_activeSlideIdx);
            maybeShowFirstTimeSwipeGuide();
        } else {
            dismissSwipeHint(_swipeHintShownAt > 0 && (Date.now() - _swipeHintShownAt) > 1800);
            pauseAllFeedVideos();

            if (typeof window.showDashboard === 'function' && isUserLoggedIn()) {
                window.showDashboard();
            }

            // If user is NOT logged in and switches to Home, prompt Google login (normal Home behavior)
            if (!isUserLoggedIn() && typeof window.__nhayPromptAuthModal === 'function') {
                window.__nhayPromptAuthModal({ dismissible: false });
            }

            if (options.scrollToOrders) {
                setTimeout(() => {
                    const ordersGrid = document.getElementById('my-orders-grid');
                    if (ordersGrid) {
                        ordersGrid.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                }, 120);
            }
        }
    }

    function handleCenterCreateClick() {
        pauseAllFeedVideos();
        if (!isUserLoggedIn()) {
            window.pendingAction = 'openOrderModal';
            if (typeof window.__nhayPromptAuthModal === 'function') {
                window.__nhayPromptAuthModal({
                    dismissible: _activeTab === 'trend',
                    targetUrl: _activeTab === 'trend' ? buildExternalTrendUrl(_feedItems[_activeSlideIdx]?.id) : undefined,
                    desc: tr(
                        'Đăng nhập Google 3 giây để tạo video Copy chuyển động AI.',
                        'Sign in with Google to create a new AI motion video.'
                    ),
                });
            } else if (typeof window.loginUser === 'function') {
                window.loginUser();
            }
            return;
        }

        if (typeof window.openOrderModal === 'function') {
            window.openOrderModal();
        }
    }

    let _processingCount = 0;

    function refreshHomeOrderBadge() {
        const badge = document.getElementById('bottom-nav-home-badge');
        if (!badge) return;

        if (_unreadCompletedCount > 0 && _activeTab === 'trend') {
            badge.textContent = '✓';
            badge.classList.add('is-visible', 'is-ready');
            return;
        }
        badge.classList.remove('is-ready');
        if (_processingCount > 0) {
            badge.textContent = String(_processingCount);
            badge.classList.add('is-visible');
        } else {
            badge.textContent = '';
            badge.classList.remove('is-visible');
        }
    }

    function wireOrderSync() {
        // Track processing / newly completed orders for Home tab badge
        window.addEventListener('nhay:orders-updated', (ev) => {
            const orders = ev?.detail?.orders || [];
            let active = 0;
            const currentCompleted = new Set();

            orders.forEach((o) => {
                const st = String(o.status || '').toLowerCase();
                if (st === 'pending' || st === 'processing' || st === 'queued' || st === 'submitted') {
                    active++;
                } else if (st === 'completed' || st === 'done' || st === 'success') {
                    currentCompleted.add(o.id);
                    if (_ordersBaselineReady && !_prevCompletedIds.has(o.id) && _activeTab === 'trend') {
                        _unreadCompletedCount++;
                    }
                }
            });

            _processingCount = active;
            _prevCompletedIds = currentCompleted;
            _ordersBaselineReady = true;
            refreshHomeOrderBadge();
        });

        // Confirmed choice (2.a): Immediately switch to Home & scroll to orders when a Trend order succeeds
        window.addEventListener('nhay:trend-order-created', () => {
            if (_activeTab === 'trend') {
                switchNhayTab('home', { pushHistory: true, scrollToOrders: true });
            }
        });
    }

    function wireModalVideoPauseWatcher() {
        const checkModals = () => {
            const nowOpen = isAnyOverlayModalOpen();
            if (nowOpen === _isModalCoveringFeed) return;
            _isModalCoveringFeed = nowOpen;
            if (_activeTab !== 'trend') return;

            if (nowOpen) {
                dismissSwipeHint(false);
                pauseAllFeedVideos();
            } else {
                syncVideoWindow(_activeSlideIdx);
            }
        };

        _modalWatchObserver = new MutationObserver(checkModals);
        _modalWatchObserver.observe(document.body, {
            subtree: true,
            attributes: true,
            attributeFilter: ['style', 'hidden', 'class'],
        });

        document.addEventListener('visibilitychange', () => {
            if (_activeTab !== 'trend') return;
            if (document.hidden) pauseAllFeedVideos();
            else if (!_isModalCoveringFeed) syncVideoWindow(_activeSlideIdx);
        });
    }

    function wireKeyboardAndArrows() {
        document.getElementById('trend-arrow-up')?.addEventListener('click', () => {
            dismissSwipeHint();
            scrollToSlide(_activeSlideIdx - 1, true);
        });
        document.getElementById('trend-arrow-down')?.addEventListener('click', () => {
            dismissSwipeHint();
            scrollToSlide(_activeSlideIdx + 1, true);
        });

        document.addEventListener('keydown', (e) => {
            if (_activeTab !== 'trend' || _isModalCoveringFeed) return;
            if (e.key === 'ArrowDown' || e.key === 'PageDown') {
                e.preventDefault();
                dismissSwipeHint();
                scrollToSlide(_activeSlideIdx + 1, true);
            } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
                e.preventDefault();
                dismissSwipeHint();
                scrollToSlide(_activeSlideIdx - 1, true);
            }
        });
    }

    function wireHudAndBottomNav() {
        document.body.classList.add('has-bottom-nav');

        document.getElementById('bottom-tab-home')?.addEventListener('click', () => {
            switchNhayTab('home', { pushHistory: true });
        });

        document.getElementById('bottom-tab-trend')?.addEventListener('click', () => {
            switchNhayTab('trend', { pushHistory: true, fromUserGesture: true });
        });

        // On direct /trend cold load where autoplay-with-sound was blocked, auto-unmute on user's first tap/click
        const unlockSoundOnFirstGesture = (e) => {
            if (_activeTab !== 'trend' || !_waitingFirstGestureForSound || _userMuted) return;
            if (e.target && e.target.closest('[data-action="toggle-sound"]')) return;
            const player = getSharedPlayer();
            if (!player) return;

            _justUnlockedSoundAt = Date.now();
            _soundEnabled = true;
            _waitingFirstGestureForSound = false;
            updateAllSoundButtons();
            player.muted = false;
            try { player.volume = 1; } catch (_) {}
            const p = player.play();
            if (p && typeof p.catch === 'function') {
                p.catch((err) => {
                    if (err && err.name === 'NotAllowedError') {
                        _soundEnabled = false;
                        _waitingFirstGestureForSound = !_userMuted;
                        updateAllSoundButtons();
                        player.muted = true;
                        player.play().catch(() => {});
                    }
                });
            }
        };
        const feedViewEl = document.getElementById('trend-feed-view');
        if (feedViewEl) {
            feedViewEl.addEventListener('touchend', unlockSoundOnFirstGesture, { passive: true });
            feedViewEl.addEventListener('click', unlockSoundOnFirstGesture, true);
        }

        document.getElementById('bottom-tab-create')?.addEventListener('click', () => {
            handleCenterCreateClick();
        });

        document.getElementById('trend-hud-coin-btn')?.addEventListener('click', () => {
            if (typeof window.openTopupModal === 'function') window.openTopupModal();
        });

        document.getElementById('trend-hud-login-btn')?.addEventListener('click', () => {
            if (typeof window.__nhayPromptAuthModal === 'function') {
                window.__nhayPromptAuthModal({
                    dismissible: true,
                    targetUrl: buildExternalTrendUrl(_feedItems[_activeSlideIdx]?.id),
                });
            } else if (typeof window.loginUser === 'function') {
                window.loginUser();
            }
        });

        // Keep coin HUD synced with navbar coin balance updates
        const navCoin = document.getElementById('coin-balance');
        if (navCoin) {
            const coinObs = new MutationObserver(() => {
                const val = document.getElementById('trend-hud-coin-val');
                if (val) val.textContent = navCoin.textContent || '0';
                updateFeedHudAuth();
            });
            coinObs.observe(navCoin, { childList: true, characterData: true, subtree: true });
        }

        // Sync auth changes
        const tryAttachAuth = () => {
            if (!window.nhayApi || typeof window.nhayApi.onAuthChange !== 'function') return false;
            window.nhayApi.onAuthChange(() => {
                setTimeout(updateFeedHudAuth, 150);
                setTimeout(updateFeedHudAuth, 800);
            });
            return true;
        };
        if (!tryAttachAuth()) {
            let tries = 0;
            const t = setInterval(() => {
                tries++;
                if (tryAttachAuth() || tries > 30) clearInterval(t);
            }, 250);
        }

        // Browser Back / Forward sync
        window.addEventListener('popstate', () => {
            const target = isTrendRoute() ? 'trend' : 'home';
            if (target !== _activeTab) {
                switchNhayTab(target, { syncUrl: false });
            }
        });
    }

    function init() {
        wireHudAndBottomNav();
        wireOrderSync();
        wireModalVideoPauseWatcher();
        wireKeyboardAndArrows();

        // Check initial route (/trend or ?tab=trend)
        if (isTrendRoute()) {
            switchNhayTab('trend', { syncUrl: false });
        } else {
            updateBottomBarState();
        }
    }

    // Public helpers for script.js & trends-feature.js
    window.switchNhayTab = switchNhayTab;
    window.isNhayTrendTabActive = () => _activeTab === 'trend' || isTrendRoute();
    window.consumeNhayPendingTrendId = consumePendingTrendId;
    window.saveNhayPendingTrendId = savePendingTrendId;
    window.refreshNhayTrendHud = updateFeedHudAuth;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
