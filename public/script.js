/**
 * script.js - Core logic for Nhay Cloud
 */

import { APP_CLIENT_VERSION } from "./app-version.js";

export { APP_CLIENT_VERSION };

const TELEGRAM_BOT_TOKEN = '8855918099:AAHmPUWTe6_dicXyh0nseADQomVv6MGKjGQ';
const TELEGRAM_CHAT_ID = '6067707939';

// --- EmailJS Config ---
const EMAILJS_SERVICE_ID = 'service_6r6rd2q';
const EMAILJS_TEMPLATE_ID = 'template_09eir3r';
const EMAILJS_PUBLIC_KEY = '92pP97oTzMGR4p_Zp';

// --- Utility Helpers ---
function safeToDate(field) {
    if (!field) return null;
    if (typeof field.toDate === 'function') return field.toDate();
    if (typeof field === 'string') return new Date(field);
    if (field.seconds) return new Date(field.seconds * 1000);
    if (field.toMillis) return new Date(field.toMillis());
    return new Date(field);
}

// --- Data Constants ---
const COIN_PACKAGES = [
    { id: 'starter_v2', name: 'Starter',    coins: 15,   price: '15.000đ',   amount: 15000,   hasBonus: false, oneTime: true },
    { id: 'creator',    name: 'Creator',    coins: 100,  price: '100.000đ',  amount: 100000, featured: true, hasBonus: true },
    { id: 'studio',     name: 'Studio',     coins: 550,  price: '500.000đ',  amount: 500000,  hasBonus: true },
    { id: 'pro-studio', name: 'Enterprise', coins: 1100, price: '1.000.000đ', amount: 1000000, hasBonus: true }
];

const AI_MODELS = [
    {
        id: 'copy-motion-photo',
        titleKey: 'models.model1_title',
        descKey: 'models.model1_desc',
        cost: 2,
        serviceType: 'motion-to-char',
        demoChar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=300',
        demoRef: 'https://pub-2b53cd37b4a44642afdbb8bb470bde66.r2.dev/banner.mp4',
        demoResult: 'https://pub-2b53cd37b4a44642afdbb8bb470bde66.r2.dev/banner.mp4'
    }
];
window.AI_MODELS = AI_MODELS;


const TEMPLATE_API_URL = '/api/templates';
let TREND_VIDEOS = [];
let _templatesFetched = false;

async function fetchTemplates() {
    if (_templatesFetched) return TREND_VIDEOS;
    try {
        const R2_FALLBACK = 'https://pub-4496e76c4ba34c28980998855e485fbd.r2.dev/api/template.json';
        console.log('[Templates] Fetching from', TEMPLATE_API_URL);
        let res = await fetch(TEMPLATE_API_URL).catch(() => null);
        if (!res || !res.ok) {
            console.log('[Templates] Proxy failed, trying R2 direct');
            res = await fetch(R2_FALLBACK);
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const raw = await res.json();
        console.log('[Templates] Got', raw.length, 'items');
        TREND_VIDEOS = raw.map(item => {
            const videoMedia = item.medias.find(m => m.contentType === 'video/mp4');
            const imageMedia = item.medias.find(m => m.contentType === 'image/webp');
            const name = (videoMedia?.name || item.id).replace(/\.\w+$/, '').replace(/[_-]/g, ' ');
            return {
                id: item.id,
                url: videoMedia?.url || '',
                thumb: imageMedia?.thumbUrl || imageMedia?.url || '',
                poster: imageMedia?.url || '',
                title: name,
                categoryId: item.categoryId || '',
                isPremium: !!item.isPremium
            };
        });
        _templatesFetched = true;
        console.log('[Templates] Mapped', TREND_VIDEOS.length, 'videos');
    } catch (e) {
        console.error('[Templates] Failed to fetch:', e);
    }
    return TREND_VIDEOS;
}

function trendTitle(video) {
    return video.titleKey ? t(video.titleKey) : (video.title || video.id);
}

function packageDisplayName(pkg) {
    if (!pkg) return '';
    const key = `pricing.packages.${pkg.id}`;
    const val = t(key);
    return val === key ? (pkg.name || pkg.id) : val;
}

function serviceDisplayName(pkg) {
    if (!pkg) return '';
    const key = `pricing.service_packages.${pkg.id}`;
    const val = t(key);
    return val === key ? (pkg.name || pkg.id) : val;
}

function supportedLangs() {
    return window.LANG_CONFIG?.supported || ['vi', 'en', 'es', 'pt', 'th', 'id'];
}

function gatewayLabel(gateway) {
    if (gateway === 'casso') return t('referral.gateway_casso');
    if (gateway === 'paypal') return t('referral.gateway_paypal');
    if (gateway === 'lemonsqueezy') return t('referral.gateway_lemon');
    if (gateway === 'admin') return t('referral.gateway_admin');
    return gateway || '—';
}

const DEFAULT_MODEL_KEY = 'ad20';
const DURATION_MODEL_KEYS = ['ad10', 'ad15', 'ad20', 'ad25', 'ad30'];
const HIDDEN_MODEL_KEYS = new Set(['quality', 'quality30', 'economy', 'quality15', 'fast']);

const MODELS = {
    ad10: {
        nameKey: "modals.model_ad10",
        cost: 2,
        timeKey: "modals.model_ad10_desc",
        modelId: "248",
        renderProvider: "aidancing",
        maxVideoSec: 10,
        vaeDurationSec: 10,
        vaeResolution: "720p",
    },
    ad15: {
        nameKey: "modals.model_ad15",
        cost: 3,
        timeKey: "modals.model_ad15_desc",
        modelId: "248",
        renderProvider: "aidancing",
        maxVideoSec: 15,
        vaeDurationSec: 15,
        vaeResolution: "720p",
    },
    ad20: {
        nameKey: "modals.model_ad20",
        cost: 4,
        timeKey: "modals.model_ad20_desc",
        modelId: "248",
        renderProvider: "aidancing",
        maxVideoSec: 20,
        vaeDurationSec: 20,
        vaeResolution: "720p",
    },
    ad25: {
        nameKey: "modals.model_ad25",
        cost: 5,
        timeKey: "modals.model_ad25_desc",
        modelId: "248",
        renderProvider: "aidancing",
        maxVideoSec: 25,
        vaeDurationSec: 25,
        vaeResolution: "720p",
    },
    ad30: {
        nameKey: "modals.model_ad30",
        cost: 6,
        timeKey: "modals.model_ad30_desc",
        modelId: "248",
        renderProvider: "aidancing",
        maxVideoSec: 30,
        vaeDurationSec: 30,
        vaeResolution: "720p",
    },
};

function getSelectedModelKey() {
    const key = document.querySelector('input[name="model-type"]:checked')?.value || DEFAULT_MODEL_KEY;
    if (!DURATION_MODEL_KEYS.includes(key) || HIDDEN_MODEL_KEYS.has(key)) {
        return DEFAULT_MODEL_KEY;
    }
    return key;
}

function selectDefaultModel(modelKey = DEFAULT_MODEL_KEY) {
    const safeKey = DURATION_MODEL_KEYS.includes(modelKey) ? modelKey : DEFAULT_MODEL_KEY;
    const radio = document.querySelector(`input[name="model-type"][value="${safeKey}"]`);
    if (radio) radio.checked = true;
    updateModelSelectionUI();
    updateFirstOrderUI();
}

function updateModelSelectionUI() {
    HIDDEN_MODEL_KEYS.forEach((modelKey) => {
        const label = document.querySelector(`input[name="model-type"][value="${modelKey}"]`)?.closest('label');
        if (label) label.style.display = 'none';
    });
    const checked = document.querySelector('input[name="model-type"]:checked');
    if (!checked || !DURATION_MODEL_KEYS.includes(checked.value) || HIDDEN_MODEL_KEYS.has(checked.value)) {
        const fallback = document.querySelector(`input[name="model-type"][value="${DEFAULT_MODEL_KEY}"]`)
            || document.querySelector('input[name="model-type"][value="ad10"]');
        if (fallback) fallback.checked = true;
    }
    DURATION_MODEL_KEYS.forEach((key) => {
        const costEl = document.getElementById(`model-${key}-cost`);
        if (costEl && MODELS[key]) costEl.textContent = String(MODELS[key].cost);
    });
}

function localizedModel(key) {
    const m = MODELS[key];
    if (!m) return null;
    return {
        ...m,
        name: t(m.nameKey),
        time: t(m.timeKey)
    };
}

const SERVICE_PACKAGES = [
    { id: 'plus', name: 'Plus', cost: 12, featureKeys: ['services.plus_f1', 'services.plus_f2', 'services.plus_f3'], featured: true },
    { id: 'viral', name: 'Viral', cost: 25, featureKeys: ['services.viral_f1', 'services.viral_f2', 'services.viral_f3'] }
];

async function getVideoDurationSeconds(file) {
    if (!file) return null;
    try {
        const url = URL.createObjectURL(file);
        const video = document.createElement('video');
        video.preload = 'metadata';
        const duration = await new Promise((resolve, reject) => {
            const cleanup = () => {
                try { URL.revokeObjectURL(url); } catch { }
                video.removeAttribute('src');
                video.load();
            };
            video.onloadedmetadata = () => {
                const d = Number(video.duration);
                cleanup();
                resolve(Number.isFinite(d) ? d : null);
            };
            video.onerror = () => {
                cleanup();
                reject(new Error('metadata error'));
            };
            video.src = url;
        });
        return duration;
    } catch {
        return null;
    }
}

let currentUser = null;
let selectedTopupPackage = null;
let isFirstTimeUser = false; // Flag for special offer (0 or 1 order)
let orderCount = 0; // Track total orders
let dailyPromoRemaining = 0; // Số lượt 1 coin còn lại trong ngày (VN, reset 0h)

/** Ưu đãi 1 Coin đã tắt trên nhay.cloud — áp dụng trực tiếp bảng giá rẻ 2/3/4/5/6 Coin theo thời lượng. */
const DAILY_PROMO_ENABLED = false;
const DAILY_PROMO_COST = 1;
const DAILY_PROMO_PER_DAY = 0;
const DAILY_PROMO_MAX_TOTAL = 0;
const DAILY_PROMO_MODEL_KEY = DEFAULT_MODEL_KEY;
const VN_TIMEZONE = 'Asia/Ho_Chi_Minh';

function getVnDateString(date = new Date()) {
    return new Intl.DateTimeFormat('en-CA', { timeZone: VN_TIMEZONE }).format(date);
}

function promoStatusFromCounts(today, todayCount, totalCount) {
    return {
        today,
        todayCount: 0,
        totalCount: 0,
        remainingTotal: 0,
        remainingToday: 0,
        canUsePromo: false
    };
}

function getDailyPromoStatusFromOrders(orders = []) {
    return promoStatusFromCounts(getVnDateString(), 0, 0);
}

function getDailyPromoStatusFromUser(userData = null) {
    return promoStatusFromCounts(getVnDateString(), 0, 0);
}

/** Ưu đãi 1 Coin đã tắt hoàn toàn trên nhay.cloud. */
function getDailyPromoStatus(orders = [], userData = null) {
    return promoStatusFromCounts(getVnDateString(), 0, 0);
}

function resolvePromoCost(orders, baseCost, userData = null) {
    return { cost: baseCost, isPromo: false, remainingToday: 0, remainingTotal: 0 };
}

function modelForDailyPromoOrder() {
    return localizedModel(DEFAULT_MODEL_KEY) || MODELS.ad20;
}

let initialCoinsBeforeTopup = 0; // Để theo dõi số dư trước khi nạp
let starterTopupUsed = false; // Đã nạp gói starter_v2 (15k) — ẩn gói sau lần đầu
let initialAuthSettled = false;

function isStarterTopupRecord(data) {
    if (!data) return false;
    if (data.packageId === 'starter_v2') return true;
    if (data.amount === 15000 && data.coins === 15) return true;
    if (data.amount === 40000 && data.coins === 20) return true; // gói cũ
    if (data.amount === 10000 && data.coins === 10) return true; // gói cũ
    return false;
}

async function refreshStarterTopupEligibility() {
    if (!currentUser) {
        starterTopupUsed = false;
        return;
    }
    try {
        starterTopupUsed = await window.nhayApi.hasUsedStarterTopup(currentUser.uid, isStarterTopupRecord);
    } catch (e) {
        console.warn('[Pricing] starter eligibility check failed:', e);
    }
}

function getVisibleCoinPackages() {
    return COIN_PACKAGES.filter((pkg) => {
        if (pkg.id === 'hocvien_package') return false;
        if (pkg.oneTime && pkg.id === 'starter_v2' && starterTopupUsed) return false;
        return true;
    });
}
let referralEarningsUnsubscribe = null; // Cleanup handle for referralEarnings onSnapshot (legacy - giờ dùng FB_LISTENERS)
let referralCurrentCode = null; // User's referral code, populated when opening referral page
const SUPER_ADMIN_EMAILS = ["traderfinn0312@gmail.com", "dinhhoangvan.hh@gmail.com"]; // Danh sách admin khởi tạo

function isAnonymousUser(user) {
    return !!user?.isAnonymous;
}

function userEmailSafe(user) {
    return user?.email || '';
}

function userDisplayLabel(user, profileData) {
    if (profileData?.displayName) return profileData.displayName;
    if (user?.displayName) return user.displayName;
    const email = userEmailSafe(user);
    if (email) return email.split('@')[0];
    const shortId = (user?.uid || '').slice(0, 6);
    return t('navbar.guest_display', { id: shortId || '------' });
}

function userEmailLabel(user, profileData) {
    const email = profileData?.email || userEmailSafe(user);
    if (email) return email;
    return t('navbar.guest_account');
}

function topupGuestDisplayLabel(topup) {
    const rawName = String(topup?.userName || '').trim();
    if (rawName && rawName !== 'N/A' && rawName !== 'Khách') {
        return rawName;
    }
    const uid = String(topup?.userId || '').trim();
    if (uid) {
        return t('navbar.guest_display', { id: uid.slice(0, 6) });
    }
    return t('common.guest');
}

function formatAdminTopupCustomerCell(topup) {
    const email = String(topup?.userEmail || '').trim();
    const guestLabel = topupGuestDisplayLabel(topup);

    if (email) {
        return {
            title: escapeHTML(guestLabel),
            subline: `<small style="opacity:0.6;">${escapeHTML(email)}</small>`
        };
    }
    return {
        title: escapeHTML(guestLabel),
        subline: `<small style="opacity:0.45;">${escapeHTML(t('navbar.guest_account'))}</small>`
    };
}

function updateLogoutMenuItem(user) {
    const logoutItem = document.getElementById('user-logout-item');
    if (!logoutItem) return;
    logoutItem.style.display = isAnonymousUser(user) ? 'none' : 'flex';
}

// =====================================================================
// FIREBASE LISTENER REGISTRY (chống leak listener gây tốn reads)
// =====================================================================
// Trước đây code gọi onSnapshot(...) khắp nơi mà KHÔNG bao giờ unsubscribe.
// Hậu quả: mỗi lần re-subscribe (đổi ngôn ngữ, đổi tab, gõ search, đổi trang)
// lại chồng thêm listener mới -> tốn reads gấp N lần.
//
// Cơ chế: mọi listener đều gắn vào registry này theo "key". Trước khi tạo
// listener mới ở cùng key, registry tự động unsub cái cũ. Logout -> unsub all.
//
// Keys đang dùng:
//   - userProfile     : doc(users/{uid}) - profile + coins của user hiện tại
//   - myOrders        : query orders của user hiện tại
//   - myTopups        : query topups của user hiện tại
//   - adminOrders     : admin tab Orders (theo currentOrderStatus)
//   - adminTopups     : admin tab Topups (theo currentTopupStatus)
//   - adminUsers      : admin tab Users
//   - referralEarnings: hoa hồng giới thiệu của user hiện tại
const FB_LISTENERS = Object.create(null);

// Cache snapshot data để re-render mà không phải re-subscribe
// (tiết kiệm reads khi user gõ search, đổi trang pagination, đổi ngôn ngữ).
const FB_CACHE = Object.create(null);

function fbUnsub(key) {
    const fn = FB_LISTENERS[key];
    if (typeof fn === 'function') {
        try { fn(); } catch (e) { console.warn('[FB] Unsub error', key, e); }
    }
    FB_LISTENERS[key] = null;
}

function fbSub(key, unsubscribeFn) {
    fbUnsub(key); // luôn cleanup cái cũ trước khi gắn cái mới
    FB_LISTENERS[key] = unsubscribeFn;
}

function fbUnsubAll() {
    Object.keys(FB_LISTENERS).forEach(fbUnsub);
}

function fbHas(key) {
    return typeof FB_LISTENERS[key] === 'function';
}
// --- i18n Logic ---
// Priority: manual choice in localStorage > geo (VN=vi, else=en) > browser language.
const LANG_STORAGE_KEY = 'app_lang';

function detectLangFromBrowser() {
    const langs = navigator.languages?.length ? navigator.languages : [navigator.language || ''];
    for (const l of langs) {
        if (String(l).toLowerCase().startsWith('vi')) return 'vi';
    }
    return 'en';
}

async function resolveInitialLanguage() {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (supportedLangs().includes(saved)) return saved;

    try {
        const res = await fetch('/api/geo', { cache: 'no-store' });
        if (res.ok) {
            const data = await res.json();
            const lang = data.lang || window.LANG_CONFIG?.langFromCountry?.(data.country) || 'en';
            if (supportedLangs().includes(lang)) return lang;
        }
    } catch (e) {
        console.warn('[i18n] Geo detection failed, using browser fallback:', e.message);
    }

    return detectLangFromBrowser();
}

// vi/en only. Default: en (non-VN).
let currentLang = 'en';
window.currentLang = currentLang;

function logFirebaseEvent(_name, _params = {}) {
    // Legacy analytics hook (Meta Pixel & TikTok Pixel fire directly via trackMetaEvent / ttq).
}

function metaPixelId() {
    return (window.ANALYTICS_CONFIG && window.ANALYTICS_CONFIG.metaPixelId) || '';
}

function isMetaPixelReady() {
    return typeof fbq === 'function' && !!metaPixelId();
}

function metaEventId(prefix) {
    const safe = String(prefix || 'evt').replace(/\s+/g, '_');
    return `${safe}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function trackMetaEvent(eventName, params = {}) {
    if (!isMetaPixelReady()) return;
    const payload = { ...params };
    if (!payload.eventID) payload.eventID = metaEventId(eventName);
    fbq('track', eventName, payload);
    console.log(`📘 Meta Pixel: ${eventName}`, payload);
}

function updateMetaAdvancedMatching(user) {
    if (!isMetaPixelReady() || !user?.email) return;
    const em = String(user.email).trim().toLowerCase();
    if (!em) return;
    fbq('init', metaPixelId(), { em });
}

export function t(path, params = {}) {
    const langs = [currentLang || 'vi', 'en', 'vi'];
    for (const lang of langs) {
        if (!window.TRANSLATIONS?.[lang]) continue;
        const keys = path.split('.');
        let value = window.TRANSLATIONS[lang];
        for (const key of keys) {
            if (value && Object.prototype.hasOwnProperty.call(value, key)) {
                value = value[key];
            } else {
                value = null;
                break;
            }
        }
        if (value) {
            let translated = String(value);
            Object.keys(params).forEach(key => {
                translated = translated.replace(`{${key}}`, params[key]);
            });
            return translated;
        }
    }
    return path;
}
window.t = t;

const STATUS_MAP = () => ({
    'pending': t('status.pending'),
    'approved': t('status.approved'),
    'rejected': t('status.rejected'),
    'processing': t('status.processing'),
    'completed': t('status.completed'),
    'failed': t('status.failed'),
    'new': t('status.new'),
    'done': t('status.done')
});

const SERVICE_TYPE_MAP = () => ({
    'char-to-video': t('services.char_to_video'),
    'motion-to-char': t('services.motion_to_char')
});

window.STATUS_MAP = STATUS_MAP;
window.SERVICE_TYPE_MAP = SERVICE_TYPE_MAP;

export function applyTranslations() {
    document.documentElement.lang = currentLang || 'vi';
    document.title = t('meta.title');
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.content = t('meta.description');

    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        const translation = t(key);
        if (el.tagName === 'INPUT' && (el.type === 'button' || el.type === 'submit')) {
            el.value = translation;
        } else if ((el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') && (el.hasAttribute('placeholder') || el.getAttribute('data-i18n')?.includes('placeholder'))) {
            el.placeholder = translation;
        } else {
            el.innerHTML = translation;
        }
    });

    document.querySelectorAll('[data-i18n-title]').forEach(el => {
        const key = el.getAttribute('data-i18n-title');
        el.title = t(key);
        if (el.hasAttribute('aria-label')) el.setAttribute('aria-label', t(key));
    });

    // Flag UI removed

    // Render 4 Model AI grid
    if (window.renderAIModels) {
        window.renderAIModels();
    }
    renderShowcase();
    renderServicePackages();
    updateModelSelectionUI();
    updateFirstOrderUI();
}

window.toggleLangMenu = (e) => {
    // language UI removed
};

window.toggleUserMenu = (e) => {
    if (e) e.stopPropagation();
    document.getElementById('lang-menu')?.classList.remove('show');
    document.getElementById('dropdown-menu').classList.toggle('show');
};

window.switchLanguage = (lang) => {
    // language UI removed, but keep API for deep-links/testing
    currentLang = (lang === 'vi') ? 'vi' : 'en';
    window.currentLang = currentLang;
    applyTranslations();

    // Close menus after switch
    document.getElementById('dropdown-menu')?.classList.remove('show');

    if (currentUser) {
        const greetingEl = document.getElementById('user-greeting');
        if (greetingEl) greetingEl.innerText = t('dashboard.greeting', { name: currentUser.displayName });
        renderMyOrders();
        renderMyTopups();
    }
    renderPricing();
    renderShowcase();
    renderServicePackages();
};

// --- Referral / Affiliate Capture ---
const REFERRAL_STORAGE_KEY = 'pending_ref_code';
const REFERRAL_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const REFERRAL_CODE_REGEX = /^[A-Z0-9]{6,12}$/;

function captureReferralFromURL() {
    try {
        const params = new URLSearchParams(window.location.search);
        const code = (params.get('ref') || '').trim().toUpperCase();
        if (!code) return;
        if (!REFERRAL_CODE_REGEX.test(code)) {
            console.warn('[Referral] Invalid ref code in URL:', code);
            return;
        }
        const payload = JSON.stringify({ code, savedAt: Date.now() });
        localStorage.setItem(REFERRAL_STORAGE_KEY, payload);
        console.log('[Referral] Captured ref code from URL:', code);
    } catch (e) {
        console.warn('[Referral] Capture failed (non-blocking):', e.message);
    }
}

function getPendingReferralCode() {
    try {
        const raw = localStorage.getItem(REFERRAL_STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || !parsed.code) return null;
        if (Date.now() - (parsed.savedAt || 0) > REFERRAL_TTL_MS) {
            localStorage.removeItem(REFERRAL_STORAGE_KEY);
            return null;
        }
        return REFERRAL_CODE_REGEX.test(parsed.code) ? parsed.code : null;
    } catch (e) {
        return null;
    }
}

function clearPendingReferralCode() {
    try { localStorage.removeItem(REFERRAL_STORAGE_KEY); } catch (e) { }
}

function isClientOlderThan(clientVer, minVer) {
    const a = Number(clientVer) || 0;
    const b = Number(minVer) || 0;
    return a < b;
}

async function ensureClientVersionGate() {
    window.__minClientVersion = APP_CLIENT_VERSION;
}

// --- App Initialization ---
export async function initAppLogic() {
    if (!metaPixelId()) {
        console.warn('[Meta Pixel] Chưa cấu hình metaPixelId trong public/analytics-config.js — Facebook Ads sẽ không nhận event.');
    }
    try {
        currentLang = await resolveInitialLanguage();
    } catch (e) {
        currentLang = 'en';
    }
    if (!['vi', 'en'].includes(currentLang)) currentLang = 'en';
    window.currentLang = currentLang;

    await ensureClientVersionGate();

    // Global Error Handler for debugging
    window.onerror = function (msg, url, lineNo, columnNo, error) {
        const errText = error?.message || error?.stack || String(msg || 'unknown');
        console.error('Global Error:', msg, url, lineNo, columnNo, error);
        try {
            showToast(t('common.error_system', { msg: String(msg || errText).slice(0, 200) }));
        } catch (e) {
            console.error('Global Error handler failed:', e);
        }
        return true;
    };

    // Capture ?ref=XXX before auth state initialises so it survives signup
    captureReferralFromURL();

    // (Intro modal removed; login-required uses auth-modal)

    if (!window.nhayApi) {
        console.error('[Auth] Supabase chưa sẵn sàng');
        hideAuthLoading();
        return;
    }

    showAuthLoading();

    window.nhayApi.onAuthChange(async (authUser) => {
        try {
            if (requiresExternalBrowser()) {
                hideAuthLoading();
                if (authUser) {
                    try {
                        await window.nhayApi.signOut();
                    } catch (e) {
                        console.warn('[Auth] signOut in external-browser gate:', e);
                    }
                }
                currentUser = null;
                handleUserLoggedOut();
                return;
            }

            if (authUser) {
                hideAuthLoading();
                try {
                    await handleUserLoggedIn(authUser);
                } catch (e) {
                    console.error("Auth profile error:", e);
                    showToast(t('common.error_auth', { msg: e.message || e.code || 'Supabase' }));
                }
                return;
            }

            currentUser = null;
            hideAuthLoading();
            handleUserLoggedOut(false);
        } catch (e) {
            console.error("Auth Change Error:", e);
            hideAuthLoading();
            showToast(t('common.error_auth', { msg: e.message }));
        }
    });

    // Render public content
    renderShowcase();
    renderPricing();
    renderServicePackages();
    initPremiumEffects();
    setupEventListeners();
    syncVideos();
    selectDefaultModel(DEFAULT_MODEL_KEY);
    // Initial UI update for first order offer
    updateFirstOrderUI();
    // Check maintenance status
    checkMaintenance();
    // Detect In-App Browsers
    detectInAppBrowser();

    setupLogoAdminUnlock();
    setupTelegramFab();

    // Call again after dynamic parts are rendered
    applyTranslations();
}

const TELEGRAM_SUPPORT_URL = 'https://t.me/motionaistudio';
const ZALO_SUPPORT_URL = 'https://zalo.me/0965951536';
const LOGO_ADMIN_TAPS_REQUIRED = 5;
const LOGO_ADMIN_TAP_WINDOW_MS = 2500;
const LOGO_SINGLE_NAV_DELAY_MS = 450;

function setupTelegramFab() {
    const fab = document.getElementById('telegram-fab');
    if (fab) fab.href = TELEGRAM_SUPPORT_URL;
    const zaloFab = document.getElementById('zalo-fab');
    if (zaloFab) zaloFab.href = ZALO_SUPPORT_URL;
}

function setupLogoAdminUnlock() {
    const logo = document.getElementById('site-logo');
    if (!logo || logo.dataset.adminUnlockBound === '1') return;
    logo.dataset.adminUnlockBound = '1';

    let tapCount = 0;
    let resetTimer = null;
    let singleNavTimer = null;

    const clearTimers = () => {
        if (resetTimer) {
            clearTimeout(resetTimer);
            resetTimer = null;
        }
        if (singleNavTimer) {
            clearTimeout(singleNavTimer);
            singleNavTimer = null;
        }
    };

    logo.addEventListener('click', (e) => {
        e.preventDefault();
        tapCount++;

        if (singleNavTimer) {
            clearTimeout(singleNavTimer);
            singleNavTimer = null;
        }

        if (resetTimer) clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
            tapCount = 0;
            resetTimer = null;
        }, LOGO_ADMIN_TAP_WINDOW_MS);

        if (tapCount >= LOGO_ADMIN_TAPS_REQUIRED) {
            tapCount = 0;
            clearTimers();
            showAdminAuthModal();
            return;
        }

        singleNavTimer = setTimeout(() => {
            if (tapCount === 1) {
                window.navTo('user-dashboard');
            }
            tapCount = 0;
            singleNavTimer = null;
        }, LOGO_SINGLE_NAV_DELAY_MS);
    });
}

function showAdminAuthModal() {
    promptGoogleSignIn();
}

let _externalBrowserTargetUrl = null;

function isOnTrendView() {
    const curPath = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
    if (curPath === '/trend') return true;
    try {
        if (new URLSearchParams(window.location.search).get('tab') === 'trend') return true;
    } catch (_) {}
    return Boolean(typeof window.isNhayTrendTabActive === 'function' && window.isNhayTrendTabActive());
}

function requiresExternalBrowser() {
    return !isStandaloneBrowser();
}

// --- In-app browser (TikTok / Facebook / Zalo / …) ---
function isInAppBrowser() {
    const ua = navigator.userAgent || navigator.vendor || window.opera || '';
    return /TikTok|BytedanceWebview|musical_ly|FBAV|FBAN|FBIOS|Instagram|Messenger|Zalo|Line\/|WhatsApp|Telegram|MicroMessenger|Twitter|LinkedInApp/i.test(ua);
}

function isStandaloneBrowser() {
    const ua = navigator.userAgent || '';
    const isChrome = (/Chrome/i.test(ua) || /CriOS/i.test(ua)) && !/Edge|OPR|Edg|SamsungBrowser|Vivaldi|MiuiBrowser/i.test(ua);
    const isSafari = /Safari/i.test(ua) && !/Chrome|CriOS/i.test(ua) && !/SamsungBrowser|MiuiBrowser/i.test(ua);
    return (isChrome || isSafari) && !isInAppBrowser();
}

function showAuthLoading() {
    if (initialAuthSettled) return;
    const overlay = document.getElementById('auth-loading-overlay');
    if (!overlay) return;
    overlay.hidden = false;
    document.body.classList.add('auth-loading-active');
}

function hideAuthLoading() {
    if (initialAuthSettled) return;
    initialAuthSettled = true;
    const overlay = document.getElementById('auth-loading-overlay');
    if (overlay) overlay.hidden = true;
    document.body.classList.remove('auth-loading-active');
}

function showExternalBrowserRequiredModal(opts = {}) {
    if (!requiresExternalBrowser()) return;
    const authModal = document.getElementById('auth-modal');
    if (authModal) {
        authModal.style.display = 'none';
        authModal.classList.remove('auth-modal--dismissible');
    }
    const modal = document.getElementById('inapp-browser-modal');
    if (!modal) return;

    const dismissible = Boolean(opts && opts.dismissible);
    modal.classList.toggle('inapp-browser-modal--dismissible', dismissible);
    _externalBrowserTargetUrl = (opts && opts.targetUrl) ? String(opts.targetUrl) : null;

    const textEl = document.getElementById('inapp-browser-modal-text');
    modal.hidden = false;
    document.body.classList.add('inapp-modal-open');
    applyTranslations();
    if (textEl && opts && opts.desc) {
        textEl.textContent = opts.desc;
    }
}

window.closeDismissibleInAppModal = () => {
    const modal = document.getElementById('inapp-browser-modal');
    if (!modal || !modal.classList.contains('inapp-browser-modal--dismissible')) return;
    modal.hidden = true;
    modal.classList.remove('inapp-browser-modal--dismissible');
    document.body.classList.remove('inapp-modal-open');
    _externalBrowserTargetUrl = null;
};

function promptGoogleSignIn(opts = {}) {
    if (requiresExternalBrowser()) {
        showExternalBrowserRequiredModal(opts || {});
        return;
    }
    const authModal = document.getElementById('auth-modal');
    if (!authModal) return;
    const dismissible = Boolean(opts && opts.dismissible);
    authModal.classList.toggle('auth-modal--dismissible', dismissible);

    const descEl = document.getElementById('auth-modal-desc');
    if (descEl) {
        if (!descEl.dataset.defaultText) descEl.dataset.defaultText = descEl.textContent || '';
        descEl.textContent = (opts && opts.desc) ? opts.desc : descEl.dataset.defaultText;
    }

    const v = document.getElementById('auth-banner-video');
    if (v && !v.src) {
        v.src = 'https://pub-2b53cd37b4a44642afdbb8bb470bde66.r2.dev/banner.mp4';
    }
    const googleBtn = document.getElementById('google-login-btn');
    const inAppNote = document.getElementById('inapp-auth-note');
    if (googleBtn) googleBtn.style.display = '';
    if (inAppNote) inAppNote.style.display = 'none';
    authModal.style.display = 'flex';
    applyTranslations();
    if (descEl && opts && opts.desc) {
        descEl.textContent = opts.desc;
    }
}

window.__nhayPromptAuthModal = (opts) => promptGoogleSignIn(opts || {});

window.closeDismissibleAuthModal = () => {
    const authModal = document.getElementById('auth-modal');
    if (!authModal || !authModal.classList.contains('auth-modal--dismissible')) return;
    authModal.style.display = 'none';
    authModal.classList.remove('auth-modal--dismissible');
    const v = document.getElementById('auth-banner-video');
    if (v) {
        try { v.pause(); } catch (_) {}
    }
};

window.copyPageLinkForExternal = async (url) => {
    const link = url || _externalBrowserTargetUrl || window.location.href;
    try {
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(link);
        } else {
            const ta = document.createElement('textarea');
            ta.value = link;
            ta.style.position = 'fixed';
            ta.style.left = '-9999px';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
        }
        showToast(t('modals.inapp_link_copied'));
        return true;
    } catch (e) {
        showToast(t('common.toast_copy_failed', { msg: e?.message || '' }));
        return false;
    }
};

async function copyPageLinkSilent(url) {
    const link = url || window.location.href;
    try {
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(link);
        } else {
            const ta = document.createElement('textarea');
            ta.value = link;
            ta.style.position = 'fixed';
            ta.style.left = '-9999px';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
        }
        return true;
    } catch {
        return false;
    }
}

window.openExternalBrowser = async (targetUrl) => {
    const url = targetUrl || _externalBrowserTargetUrl || window.location.href;
    const ua = navigator.userAgent || '';
    const isAndroid = /Android/i.test(ua);
    const isIOS = /iPhone|iPad|iPod/i.test(ua);

    await copyPageLinkSilent(url);

    const tryOpen = (href) => {
        try {
            const opened = window.open(href, '_blank');
            return opened != null;
        } catch {
            return false;
        }
    };

    if (isAndroid) {
        try {
            const parsed = new URL(url);
            const intent =
                `intent://${parsed.host}${parsed.pathname}${parsed.search}${parsed.hash}` +
                `#Intent;scheme=${parsed.protocol.replace(':', '')};` +
                `package=com.android.chrome;` +
                `S.browser_fallback_url=${encodeURIComponent(url)};end`;
            tryOpen(intent);
            showToast(t('modals.inapp_open_attempt'));
            return;
        } catch (e) {
            console.warn('[OpenBrowser] Android intent failed:', e);
        }
    }

    if (isIOS) {
        const noProto = url.replace(/^https?:\/\//, '');
        if (tryOpen(`x-safari-https://${noProto}`) || tryOpen(`googlechromes://${noProto}`)) {
            showToast(t('modals.inapp_open_attempt'));
            return;
        }
    }

    showToast(t('modals.inapp_open_attempt'));
};

// --- Browser Detection ---
function detectInAppBrowser() {
    // Allow TikTok / Facebook / Zalo in-app visitors to watch & swipe /trend freely;
    // only prompt external Chrome/Safari when they actually tap Create / Sign In.
    if (requiresExternalBrowser() && !isOnTrendView()) {
        showExternalBrowserRequiredModal({ dismissible: false });
    }
}

// --- Premium Glow Effects ---
function initPremiumEffects() {
    // Mouse-follow Glow for Cards
    document.addEventListener('mousemove', e => {
        const cards = document.querySelectorAll('.card, .pricing-card, .wallet-card');
        cards.forEach(card => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            card.style.setProperty('--mouse-x', `${x}px`);
            card.style.setProperty('--mouse-y', `${y}px`);
        });
    });
}

// --- Video Synchronization ---
function syncVideos() {
    const v1 = document.getElementById('preview-motion');
    const v2 = document.getElementById('preview-result');

    if (!v1 || !v2) return;

    v1.addEventListener('play', () => {
        v2.currentTime = v1.currentTime;
        v2.play();
    });

    v1.addEventListener('pause', () => v2.pause());

    setInterval(() => {
        if (Math.abs(v1.currentTime - v2.currentTime) > 0.1) {
            v2.currentTime = v1.currentTime;
        }
    }, 1000);
}

// --- Video Interaction Helpers ---
window.handleVideoHover = (video, isHover) => {
    if (!video) return;

    // Detect desktop: precise pointer (mouse) OR wide screen
    const isDesktop = window.matchMedia('(pointer: fine)').matches || window.innerWidth > 1024;
    if (!isDesktop) return;

    if (isHover) {
        // Try to play with sound
        video.muted = false;
        video.volume = 1.0;
        
        const playPromise = video.play();
        if (playPromise !== undefined) {
            playPromise.catch(error => {
                // Autoplay policy: play muted if unmuted is blocked
                video.muted = true;
                video.play();
            });
        }
    } else {
        video.pause();
        video.muted = true;
    }
};

window.downloadUrl = (event, url, suggestedName) => {
    if (event) event.stopPropagation();
    if (!url) return;

    const clean = String(url).split('?')[0].split('#')[0].toLowerCase();
    const ext = clean.includes('.') ? clean.split('.').pop() : '';
    const mediaExts = {
        mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime',
        png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif'
    };
    if (mediaExts[ext]) {
        const name = suggestedName || `motionai_${Date.now()}.${ext}`;
        return window.downloadMedia(event, url, name, mediaExts[ext]);
    }

    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.download = suggestedName || url.split('/').pop().split('?')[0];
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
};

function normalizeDownloadUrl(url) {
    if (!url) return url;
    if (url.includes('workers.dev') && !url.includes('download=1')) {
        return url + (url.includes('?') ? '&' : '?') + 'download=1';
    }
    return url;
}

function buildNativeDownloadHref(sourceUrl, filename) {
    const params = new URLSearchParams({
        url: normalizeDownloadUrl(sourceUrl),
        name: filename || 'motionai_video.mp4',
    });
    return `/api/media-download?${params}`;
}

function triggerNativeBrowserDownload(sourceUrl, filename) {
    const href = buildNativeDownloadHref(sourceUrl, filename);
    const a = document.createElement('a');
    a.href = href;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
}

window.downloadMedia = (event, url, filename) => {
    if (event) {
        event.stopPropagation();
        event.preventDefault();
    }
    if (!url) return;

    const name = filename || 'motionai_video.mp4';
    showToast(t('common.download_started'));
    try {
        triggerNativeBrowserDownload(url, name);
    } catch (err) {
        console.error('[downloadMedia]', err);
        try {
            const fallback = normalizeDownloadUrl(url);
            const a = document.createElement('a');
            a.href = fallback;
            a.rel = 'noopener';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            showToast(t('common.download_fallback'));
        } catch (e2) {
            showToast(t('common.error_with_msg', { msg: err.message || err }));
        }
    }
};

window.downloadMediaFromEl = (event, el) => {
    if (event) {
        event.stopPropagation();
        event.preventDefault();
    }
    if (!el?.dataset?.url) return;
    return window.downloadMedia(null, el.dataset.url, el.dataset.name, el.dataset.mime);
};

// --- Auth Functions ---
const SHOWCASE_VIDEOS_PAGE1 = 8;  // + upload card = 9 ô (3x3)
const SHOWCASE_VIDEOS_PER_PAGE = 9;

function getShowcaseRange(page) {
    if (page === 1) return { start: 0, count: SHOWCASE_VIDEOS_PAGE1 };
    const start = SHOWCASE_VIDEOS_PAGE1 + (page - 2) * SHOWCASE_VIDEOS_PER_PAGE;
    return { start, count: SHOWCASE_VIDEOS_PER_PAGE };
}

function getShowcaseTotalPages(totalVideos) {
    if (totalVideos <= SHOWCASE_VIDEOS_PAGE1) return 1;
    return 1 + Math.ceil((totalVideos - SHOWCASE_VIDEOS_PAGE1) / SHOWCASE_VIDEOS_PER_PAGE);
}

let _showcasePage = 1;
let _showcaseShuffled = [];

window.loadMoreShowcase = () => {
    _showcasePage++;
    window.renderShowcase();
};

window.renderShowcase = async (page) => {
    const gallery = document.getElementById('showcase-gallery');
    if (!gallery) return;

    if (!_showcaseShuffled.length) {
        gallery.innerHTML = '<div style="text-align:center;padding:2rem;color:var(--text-muted)">Loading...</div>';
        await fetchTemplates();
        if (!TREND_VIDEOS.length) { gallery.innerHTML = ''; return; }
        _showcaseShuffled = [...TREND_VIDEOS].sort(() => Math.random() - 0.5);
    }

    if (page) _showcasePage = page;
    const visibleCount = _showcasePage * 8;
    const items = _showcaseShuffled.slice(0, visibleCount);

    const uploadCard = `
        <div class="showcase-card showcase-upload" onclick="window.pickVideoThenOpenModal()">
            <div class="showcase-upload-inner">
                <div class="showcase-upload-icon-wrap">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                        <polyline points="17 8 12 3 7 8"/>
                        <line x1="12" y1="3" x2="12" y2="15"/>
                    </svg>
                </div>
                <div class="showcase-upload-text">
                    <span class="showcase-upload-title" data-i18n="showcase.upload_your_video">${t('showcase.upload_your_video')}</span>
                    <small class="showcase-upload-hint">${t('showcase.upload_hint')}</small>
                </div>
            </div>
        </div>`;

    gallery.innerHTML = uploadCard + items.map(v => `
        <div class="showcase-card showcase-webp"
             onclick="window.playOrderVideo(event, '${v.url}')">
            <img class="showcase-preview" data-src="${v.thumb}" alt="${trendTitle(v)}">
            <div class="showcase-info">
                <div class="showcase-title">${trendTitle(v)}</div>
                <button class="use-trend-btn" onclick="event.stopPropagation(); window.useTrendShortcut('${v.id}', '${v.url}')">
                    ${window.t('showcase.use_this')}
                </button>
            </div>
        </div>
    `).join('');

    // Pagination / Load More
    let pagerEl = document.getElementById('showcase-pager');
    if (!pagerEl) {
        pagerEl = document.createElement('div');
        pagerEl.id = 'showcase-pager';
        pagerEl.className = 'pager';
        gallery.parentNode.appendChild(pagerEl);
    }
    if (visibleCount < _showcaseShuffled.length) {
        pagerEl.innerHTML = `<button class="use-trend-btn" style="padding: 0.75rem 2.5rem; font-size: 1rem; border-radius: 24px; cursor: pointer;" onclick="window.loadMoreShowcase()">${t('showcase.load_more')} (${visibleCount}/${_showcaseShuffled.length})</button>`;
    } else {
        pagerEl.innerHTML = '';
    }

    // Lazy load images
    gallery.querySelectorAll('img[data-src]').forEach(el => {
        const obs = new IntersectionObserver((entries) => {
            entries.forEach(e => { if (e.isIntersecting) { el.src = el.dataset.src; delete el.dataset.src; obs.unobserve(el); } });
        }, { rootMargin: '200px' });
        obs.observe(el);
    });

    initPremiumEffects();
};

// Lazy loading handled by IntersectionObserver in renderShowcase

window.pickVideoThenOpenModal = () => {
    const picker = document.createElement('input');
    picker.type = 'file';
    picker.accept = 'video/*';
    picker.onchange = () => {
        if (!picker.files.length) return;
        window.openOrderModal();
        window.switchVideoSource('upload');
        setTimeout(() => {
            const fileInput = document.getElementById('file-video');
            if (fileInput) {
                const dt = new DataTransfer();
                dt.items.add(picker.files[0]);
                fileInput.files = dt.files;
                fileInput.dispatchEvent(new Event('change', { bubbles: true }));
            }
        }, 150);
    };
    picker.click();
};

window.useTrendShortcut = (id, url) => {
    _tplPinnedId = id;
    _tplPage = 1;
    window.openOrderModal();
    window.switchVideoSource('library');
    setTimeout(() => {
        window.selectTemplate(id, url);
    }, 100);
};

async function login() {
    if (requiresExternalBrowser()) {
        showExternalBrowserRequiredModal();
        showToast(t('modals.inapp_browser_sub'));
        return;
    }
    try {
        if (typeof window.isNhayTrendTabActive === 'function' && window.isNhayTrendTabActive()) {
            try { localStorage.setItem('nhay_pending_tab', JSON.stringify({ tab: 'trend', ts: Date.now() })); } catch (_) {}
        }
        await window.nhayApi.signInWithGoogle();
    } catch (error) {
        console.error("Login Error", error);
        showToast(t('common.toast_login_failed'));
    }
}

async function logout() {
    try {
        await window.nhayApi.signOut();
        showToast(t('common.toast_logout_success'));
    } catch (error) {
        console.error("Logout Error", error);
    }
}

// --- User Profile & Coin Balance (Supabase nhay_users + Realtime) ---
async function handleUserLoggedIn(authUser) {
    const pendingCode = getPendingReferralCode();
    const linked = await window.nhayApi.linkOrCreateUser(pendingCode);
    const linkedProfile = linked?.user;
    if (!linkedProfile) {
        throw new Error('Không thể liên kết tài khoản Nhay Cloud');
    }
    if (pendingCode) {
        try { clearPendingReferralCode(); } catch (e) { }
    }

    const user = {
        uid: linkedProfile.uid,
        authUid: authUser.id,
        email: linkedProfile.email || authUser.email || '',
        displayName: linkedProfile.displayName || authUser.user_metadata?.full_name || authUser.user_metadata?.name || (linkedProfile.email ? linkedProfile.email.split('@')[0] : ''),
        photoURL: linkedProfile.photoURL || authUser.user_metadata?.avatar_url || authUser.user_metadata?.picture || '',
        isAnonymous: false,
    };
    currentUser = user;

    const authModal = document.getElementById('auth-modal');
    if (authModal) {
        authModal.style.display = 'none';
        authModal.classList.remove('auth-modal--dismissible');
    }

    const loginBtn = document.getElementById('login-btn');
    const loginSection = document.getElementById('login-section');
    if (loginBtn) loginBtn.style.display = 'none';
    if (loginSection) loginSection.style.display = 'none';

    const profileMenu = document.getElementById('user-profile-menu');
    if (profileMenu) profileMenu.style.display = 'block';
    const navbarCoin = document.getElementById('navbar-coin-widget');
    if (navbarCoin) navbarCoin.style.display = 'flex';
    const navbarApi = document.getElementById('navbar-api-btn');
    if (navbarApi) navbarApi.style.display = 'flex';

    const dropdownName = document.getElementById('dropdown-user-name');
    const dropdownEmail = document.getElementById('dropdown-user-email');
    if (dropdownName) dropdownName.innerText = userDisplayLabel(user, linkedProfile);
    if (dropdownEmail) dropdownEmail.innerText = userEmailLabel(user, linkedProfile);
    updateLogoutMenuItem(user);

    const avatarImg = document.getElementById('user-menu-avatar');
    const avatarFallback = document.getElementById('user-menu-avatar-fallback');
    const photoUrl = user.photoURL;
    if (avatarImg && avatarFallback) {
        if (photoUrl) {
            avatarImg.src = photoUrl;
            avatarImg.style.display = 'block';
            avatarFallback.style.display = 'none';
        } else {
            avatarImg.style.display = 'none';
            avatarFallback.style.display = 'block';
        }
    }

    const dashIn = document.getElementById('dashboard-logged-in');
    const dashOut = document.getElementById('dashboard-auth-placeholder');
    if (dashIn) dashIn.style.display = 'block';
    if (dashOut) dashOut.style.display = 'none';

    if (!window.pendingAction && window.__restoredPendingAction) {
        window.pendingAction = window.__restoredPendingAction;
        window.__restoredPendingAction = null;
    }
    if (window.pendingAction === 'openOrderModal') {
        window.pendingAction = null;
        setTimeout(() => {
            window.openOrderModal();
        }, 500);
    }

    // Restore Trend tab / pending Trend template after Google sign-in
    let restoredTrendTab = false;
    try {
        const pendingTrendId = typeof window.consumeNhayPendingTrendId === 'function'
            ? window.consumeNhayPendingTrendId()
            : null;
        let pendingTab = null;
        try {
            const rawTab = localStorage.getItem('nhay_pending_tab');
            if (rawTab) {
                localStorage.removeItem('nhay_pending_tab');
                const pt = JSON.parse(rawTab);
                if (pt && pt.tab === 'trend' && pt.ts && (Date.now() - Number(pt.ts)) < 10 * 60 * 1000) {
                    pendingTab = 'trend';
                }
            }
        } catch (_) {}

        if (pendingTrendId && typeof window.switchNhayTab === 'function') {
            restoredTrendTab = true;
            window.switchNhayTab('trend', { trendId: pendingTrendId, syncUrl: true });
            setTimeout(() => {
                if (typeof window.openTrendOrderModal === 'function') {
                    window.openTrendOrderModal(pendingTrendId);
                }
            }, 380);
        } else if (pendingTab === 'trend' && typeof window.switchNhayTab === 'function') {
            restoredTrendTab = true;
            window.switchNhayTab('trend', { syncUrl: true });
        }
    } catch (_) {}
    window.__nhayRestoredTrendTab = restoredTrendTab;

    // TikTok Pixel: Identify User for Advanced Matching
    if (typeof ttq !== 'undefined' && user.email) {
        ttq.identify({ email: user.email });
    }
    updateMetaAdvancedMatching(user);

    if (linked.isNew) {
        trackMetaEvent('CompleteRegistration', {
            value: 0,
            currency: 'VND',
            status: true,
            content_name: 'google.com'
        });
    }

    if (user.email) {
        trackAnalyticsEvent('login', { method: 'google' });
    }

    window.__batchChannelAllowed = Boolean(linked.isBatchChannelAllowed);

    const applyProfileData = (data) => {
        if (!data) return;
        FB_CACHE.userProfile = data;
        window.__currentUserData = data;
        renderPricing();
        updateCoursePromoBtnVisibility();
        const currentCoins = Number(data.coins || 0);

        // Tự động nhận biết nạp coin thành công
        const topupModal = document.getElementById('topup-modal');
        if (topupModal && topupModal.style.display === 'flex' && currentCoins > initialCoinsBeforeTopup) {
            showToast(t('common.toast_coins_added'));
            closeModal('topup-modal');
            document.querySelectorAll('.coin-balance-text').forEach(el => {
                el.classList.add('coin-update-glow');
                setTimeout(() => el.classList.remove('coin-update-glow'), 2000);
            });

            const addedCoins = currentCoins - initialCoinsBeforeTopup;
            const purchaseValue = selectedTopupPackage ? selectedTopupPackage.amount : addedCoins * 1000;
            const purchaseId = selectedTopupPackage ? selectedTopupPackage.id : 'coin_topup';
            const purchaseName = selectedTopupPackage ? selectedTopupPackage.name : 'Coin Topup';

            logFirebaseEvent('purchase', {
                value: purchaseValue,
                currency: 'VND',
                transaction_id: `topup_${Date.now()}`,
                items: [{ item_id: purchaseId, item_name: purchaseName }]
            });

            if (typeof ttq !== 'undefined') {
                ttq.track('CompletePayment', {
                    value: purchaseValue,
                    currency: 'VND',
                    content_id: purchaseId
                });
            }

            trackMetaEvent('Purchase', {
                value: purchaseValue,
                currency: 'VND',
                content_ids: [purchaseId],
                content_name: purchaseName,
                content_type: 'product',
                num_items: 1
            });

            refreshStarterTopupEligibility().then(() => renderPricing());
        }

        document.querySelectorAll('.coin-balance-text').forEach(el => el.innerText = currentCoins);
        if (typeof window.refreshNhayTrendHud === 'function') window.refreshNhayTrendHud();
        document.querySelectorAll('.user-greeting-text').forEach(el => el.innerText = t('dashboard.greeting', { name: data.displayName }));
        document.querySelectorAll('.user-email-text').forEach(el => el.innerText = data.email);

        const isAdmin = data.role === 'admin' || data.role === 'super-admin' || SUPER_ADMIN_EMAILS.includes((data.email || '').toLowerCase());
        const isSuperAdmin = data.role === 'super-admin' || SUPER_ADMIN_EMAILS.includes((data.email || '').toLowerCase());
        window.__isAdmin = isAdmin;
        window.__isSuperAdmin = isSuperAdmin;
        updateBatchChannelNewBadge();

        const adminProfileItem = document.getElementById('admin-dropdown-item-profile');
        if (adminProfileItem) adminProfileItem.style.display = isAdmin ? 'flex' : 'none';
        const adminDivider = document.getElementById('admin-dropdown-divider');
        if (adminDivider) adminDivider.style.display = isAdmin ? 'block' : 'none';
    };

    applyProfileData(linkedProfile);
    fbSub('userProfile', window.nhayApi.subscribeUserProfile(user.uid, applyProfileData));

    await refreshStarterTopupEligibility();
    renderPricing();

    window.updateInlineTopupBtnVisibility();
    loadMyOrders();
    loadMyTopups();
    navigateFromURLParam();
}

function navigateFromURLParam() {
    try {
        const params = new URLSearchParams(window.location.search);
        const page = params.get('page');
        if (page === 'referral-page') {
            showReferralPage();
        } else if (page === 'topup-history-page') {
            showTopupHistory();
        } else if (page === 'admin-panel' && window.__isAdmin) {
            showAdminPanel();
        } else if (page === 'build-channel-page' && currentUser) {
            showDashboard();
            window.openBatchChannelModal();
        } else if (page === 'user-dashboard') {
            showDashboard();
        } else {
            // Home = My videos
            showDashboard();
        }
        if (page) {
            const url = new URL(window.location.href);
            url.searchParams.delete('page');
            const clean = url.pathname + (url.search || '') + url.hash;
            window.history.replaceState({}, '', clean || '/');
            if (typeof window.switchNhayTab === 'function') {
                window.switchNhayTab('home', { syncUrl: false });
            }
        } else if ((window.__nhayRestoredTrendTab || (typeof window.isNhayTrendTabActive === 'function' && window.isNhayTrendTabActive())) && typeof window.switchNhayTab === 'function') {
            window.__nhayRestoredTrendTab = false;
            window.switchNhayTab('trend', { syncUrl: false });
        }
    } catch (e) {
        // Home = My videos
        showDashboard();
    }
}

function handleUserLoggedOut() {
    const onTrendTab = isOnTrendView();
    if (requiresExternalBrowser()) {
        if (!onTrendTab) {
            showExternalBrowserRequiredModal({ dismissible: false });
        } else {
            const inappModal = document.getElementById('inapp-browser-modal');
            if (inappModal) {
                inappModal.hidden = true;
                inappModal.classList.remove('inapp-browser-modal--dismissible');
                document.body.classList.remove('inapp-modal-open');
            }
            const authModal = document.getElementById('auth-modal');
            if (authModal) {
                authModal.style.display = 'none';
                authModal.classList.remove('auth-modal--dismissible');
            }
        }
        const loginBtn = document.getElementById('login-btn');
        const loginSection = document.getElementById('login-section');
        if (loginBtn) loginBtn.style.display = 'none';
        if (loginSection) loginSection.style.display = 'none';
    } else {
        if (!onTrendTab) {
            promptGoogleSignIn({ dismissible: false });
        } else {
            const authModal = document.getElementById('auth-modal');
            if (authModal) {
                authModal.style.display = 'none';
                authModal.classList.remove('auth-modal--dismissible');
            }
        }
        const loginBtn = document.getElementById('login-btn');
        const loginSection = document.getElementById('login-section');
        if (loginBtn) loginBtn.style.display = 'flex';
        if (loginSection) loginSection.style.display = '';
    }
    if (typeof window.refreshNhayTrendHud === 'function') window.refreshNhayTrendHud();

    const profileMenu = document.getElementById('user-profile-menu');
    if (profileMenu) profileMenu.style.display = 'none';
    const navbarCoin = document.getElementById('navbar-coin-widget');
    if (navbarCoin) navbarCoin.style.display = 'none';
    const navbarApi = document.getElementById('navbar-api-btn');
    if (navbarApi) navbarApi.style.display = 'none';

    // Toggle Dashboard sub-elements
    const dashIn = document.getElementById('dashboard-logged-in');
    const dashOut = document.getElementById('dashboard-auth-placeholder');
    if (dashIn) dashIn.style.display = 'none';
    if (dashOut) dashOut.style.display = 'block';

    const topupPage = document.getElementById('topup-history-page');
    if (topupPage) topupPage.style.display = 'none';
    const referralPage = document.getElementById('referral-page');
    if (referralPage) referralPage.style.display = 'none';
    const adminProfileItem = document.getElementById('admin-dropdown-item-profile');
    if (adminProfileItem) adminProfileItem.style.display = 'none';
    const batchChannelItem = document.getElementById('user-dropdown-item-batch-channel');
    if (batchChannelItem) batchChannelItem.style.display = 'none';
    const adminDivider = document.getElementById('admin-dropdown-divider');
    if (adminDivider) adminDivider.style.display = 'none';

    // [TỐI ƯU] Cleanup TẤT CẢ Firebase listener khi logout.
    // Trước đây chỉ unsub referralEarnings -> các listener khác (myOrders, myTopups,
    // userProfile, adminOrders, adminTopups, adminUsers) tiếp tục sống và đọc data
    // dù user đã logout.
    fbUnsubAll();

    // Reset các flag/cache liên quan
    window.__isAdmin = false;
    window.__isSuperAdmin = false;
    window.__currentUserData = null;
    adminSubscribedOrderStatus = null;
    adminSubscribedTopupStatus = null;
    Object.keys(FB_CACHE).forEach(k => { delete FB_CACHE[k]; });
    _batchChannelPickerOrders = [];
    resetBatchChannelForm({ keepDefaults: true });
    closeModal('batch-channel-modal');

    // Legacy var (giờ đã unsub trong fbUnsubAll, để null cho an toàn)
    referralEarningsUnsubscribe = null;

    dailyPromoRemaining = 0;
    window.updateInlineTopupBtnVisibility();
    updateFirstOrderUI();

    // Home = My videos (dashboard sẽ hiện placeholder login-required)
    showDashboard();
}

function showDashboard() {
    hideAllPages();
    document.getElementById('user-dashboard').style.display = 'block';
    window.scrollTo(0, 0);
    updateBatchChannelNewBadge();
}

function showTopupHistory() {
    hideAllPages();
    document.getElementById('topup-history-page').style.display = 'block';
    window.scrollTo(0, 0);
}

function showBuildChannel() {
    window.openBatchChannelModal();
}

function updateBatchChannelNewBadge() {
    /* Badge MỚI luôn hiển thị — CSS .auto-video-new-badge */
}

window.openBatchChannelModal = () => {
    if (!currentUser) {
        showToast(t('common.toast_login_required'));
        return;
    }
    if (blockIfUpgradeMaintenance()) return;
    loadBatchChannelPage();
    window.openModal('batch-channel-modal');
};

window.showBuildChannel = showBuildChannel;

function showAdminPanel() {
    window.open('https://aquaai.vn/admin?app=nhay', '_blank', 'noopener');
    showToast('Mở trang quản trị tập trung tại aquaai.vn/admin');
}

function showLanding() {
    // Home = My videos
    showDashboard();
}

function hideAllPages() {
    const pages = ['landing-page', 'user-dashboard', 'topup-history-page', 'admin-panel', 'referral-page'];
    pages.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
    });
}

function showReferralPage() {
    hideAllPages();
    document.getElementById('referral-page').style.display = 'block';
    window.scrollTo(0, 0);
    if (typeof openReferralPage === 'function') {
        openReferralPage();
    }
}

window.toggleDashboard = () => {
    if (document.getElementById('user-dashboard').style.display === 'none') {
        showDashboard();
    } else {
        showLanding();
    }
};

window.loginUser = login;
window.logoutUser = logout;
window.showLanding = showLanding;
window.showDashboard = showDashboard;

// Helper for navbar links
window.navTo = (target) => {
    document.getElementById('dropdown-menu')?.classList.remove('show');
    document.getElementById('lang-menu')?.classList.remove('show');
    if (typeof window.isNhayTrendTabActive === 'function' && window.isNhayTrendTabActive() && typeof window.switchNhayTab === 'function') {
        window.switchNhayTab('home', { syncUrl: true });
    }

    // [TỐI ƯU - MỨC 3] Khi rời khỏi trang admin -> unsub các listener admin để
    // không còn read khi admin không xem panel. Khi quay lại sẽ subscribe lại.
    // (Listener của user thường: myOrders/myTopups giữ nguyên vì user có thể nhận
    // toast khi đơn hàng chuyển trạng thái dù đang ở landing page.)
    if (target !== 'admin-panel') {
        fbUnsub('adminOrders');
        fbUnsub('adminTopups');
        fbUnsub('adminUsers');
        fbUnsub('adminReferrals');
        fbUnsub('adminBots');
        adminSubscribedOrderStatus = null;
        adminSubscribedTopupStatus = null;
    }

    if (target === 'user-dashboard') {
        showDashboard();
    } else if (target === 'topup-history-page') {
        showTopupHistory();
    } else if (target === 'build-channel-page') {
        showDashboard();
        window.openBatchChannelModal();
    } else if (target === 'referral-page') {
        showReferralPage();
    } else if (target === 'admin-panel') {
        showAdminPanel();
    } else if (target === 'landing-page') {
        showLanding();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
        // Cuộn đến section trong landing page
        showLanding();
        setTimeout(() => {
            const el = document.getElementById(target);
            if (el) el.scrollIntoView({ behavior: 'smooth' });
        }, 100);
    }
};

// Đóng menu khi click ra ngoài
window.addEventListener('click', () => {
    const userMenu = document.getElementById('dropdown-menu');
    if (userMenu) userMenu.classList.remove('show');
    const langMenu = document.getElementById('lang-menu');
    if (langMenu) langMenu.classList.remove('show');
});

window.logout = logout;

// Custom Confirm Helper
window.niceConfirm = ({ title, message, icon, onConfirm }) => {
    const modal = document.getElementById('confirm-modal');
    document.getElementById('confirm-title').innerText = title;
    document.getElementById('confirm-msg').innerText = message;
    document.getElementById('confirm-icon').innerText = icon || '⚠️';

    const yesBtn = document.getElementById('confirm-yes-btn');
    // Clear old listeners
    const newYesBtn = yesBtn.cloneNode(true);
    yesBtn.parentNode.replaceChild(newYesBtn, yesBtn);

    newYesBtn.onclick = () => {
        closeModal('confirm-modal');
        onConfirm();
    };

    modal.style.display = 'flex';
};

// Preview Helper
window.handlePreview = (input, containerId) => {
    const container = document.getElementById(containerId);
    const file = input.files[0];
    if (file) {
        const url = URL.createObjectURL(file);
        container.style.display = 'block';
        if (file.type.startsWith('image/')) {
            container.innerHTML = `<img src="${url}">`;
        } else {
            container.innerHTML = `<video src="${url}" autoplay muted loop></video>`;
        }
    }
};

window.copyToClipboard = (text) => {
    if (!text) return;
    navigator.clipboard.writeText(text).then(() => {
        showToast(t('common.toast_copied'));
    }).catch(err => {
        console.error('Lỗi khi copy:', err);
    });
};

// Copy link kết quả trong admin order detail modal
window.copyAdminResultLink = () => {
    const input = document.getElementById('admin-result-link');
    if (!input) return;
    const link = input.value.trim();
    if (!link) {
        showToast(t('admin.toast_no_result_link'));
        return;
    }
    // Fallback cho trình duyệt cũ / context không phải HTTPS
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(() => {
            showToast(t('admin.toast_result_copied'));
        }).catch(() => {
            input.select();
            input.setSelectionRange(0, 99999);
            try { document.execCommand('copy'); showToast(t('admin.toast_result_copied')); }
            catch (e) { showToast(t('common.toast_copy_failed', { msg: e.message })); }
        });
    } else {
        input.select();
        input.setSelectionRange(0, 99999);
        try { document.execCommand('copy'); showToast(t('admin.toast_result_copied')); }
        catch (e) { showToast(t('common.toast_copy_failed', { msg: e.message })); }
    }
};


// --- Rendering ---
function renderPricing() {
    const coinGrid = document.getElementById('coin-packages');
    const modalCoinGrid = document.getElementById('modal-coin-packages');
    const filteredPackages = getVisibleCoinPackages();

    const vietqrPayIcon = `<svg class="pricing-pay-icon pricing-pay-icon--vietqr" viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="3" fill="#DA251D"/><path fill="#FFCD00" d="M12 5.4l1.55 3.14 3.46.5-2.5 2.44.59 3.45L12 14.7l-3.1 1.63.59-3.45-2.5-2.44 3.46-.5L12 5.4z"/></svg>`;
    const coinIcon = `<svg class="coin-icon-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 2L20.66 7V17L12 22L3.34 17V7L12 2Z" fill="url(#coin-gradient)" fill-opacity="0.2" stroke="url(#coin-gradient)" stroke-width="2"/><path d="M12 6L17.2 9V15L12 18L6.8 15V9L12 6Z" fill="url(#coin-gradient)"/><path d="M12 9V15M9 12H15" stroke="white" stroke-width="1.5" stroke-linecap="round"/></svg>`;

    const buildCoinCard = (pkg, { showFeatures = false } = {}) => {
        const noteText = t(`pricing.notes.${pkg.id}`);
        const showNote = noteText && !noteText.startsWith('pricing.notes.');

        // Custom render for Gói Học Viên (Student Course Package)
        if (pkg.id === 'hocvien_package') {
            const courseTitle = t('pricing.packages.hocvien_package') || 'Gói Học Viên';
            const featuresList = `
                <ul class="pkg-features" style="text-align: left; margin: 12px 0; padding-left: 0; list-style: none; font-size: 0.82rem; line-height: 1.6; color: #ececf1; display: flex; flex-direction: column; gap: 8px;">
                    <li style="display: flex; gap: 8px; align-items: flex-start;"><span style="color: #fbbf24;">🌱</span> <span>Giá học viên: <strong>3k/video</strong> (Giảm 50% trọn đời sau khi học)</span></li>
                    <li style="display: flex; gap: 8px; align-items: flex-start;"><span style="color: #fbbf24;">🌱</span> <span>Học <strong>1 kèm 1</strong> thực chiến</span></li>
                    <li style="display: flex; gap: 8px; align-items: flex-start;"><span style="color: #fbbf24;">🌱</span> <span>Tặng <strong>tool làm video</strong> (299k)</span></li>
                    <li style="display: flex; gap: 8px; align-items: flex-start;"><span style="color: #fbbf24;">🌱</span> <span>Tặng <strong>tool thay đồ, làm ảnh</strong> (199k)</span></li>
                </ul>
            `;
            return `
            <div class="price-card price-card--coin featured price-card--coin-featured" style="
                background: linear-gradient(135deg, rgba(28, 22, 16, 0.9) 0%, rgba(18, 14, 10, 0.96) 100%) !important;
                border: 2px solid #eab308 !important;
                box-shadow: 0 0 25px rgba(234, 179, 8, 0.25) !important;
                position: relative;
                transform: scale(1.02);
            ">
                <div class="featured-badge" style="background: #eab308; color: #000; font-weight: 800;">🔥 ${courseTitle.toUpperCase()}</div>
                <div class="price-card-note" style="color: #fbbf24; font-weight: 700; font-size: 0.85rem; text-transform: uppercase;">${showNote ? noteText : 'ƯU ĐÃI KHÓA HỌC'}</div>
                
                <div style="margin: 15px 0 10px 0; text-align: center;">
                    <span style="font-size: 0.85rem; color: var(--text-muted); text-decoration: line-through; display: block; margin-bottom: 2px;">Gốc 1.500.000đ</span>
                    <span style="font-size: 1.8rem; font-weight: 800; color: #fff; background: linear-gradient(135deg, #fef08a 0%, #eab308 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">699.000đ</span>
                </div>

                ${featuresList}

                <div class="pricing-pay-actions" style="display: flex; gap: 8px; width: 100%; margin-top: 10px;">
                    <button type="button" class="pricing-pay-btn pricing-pay-btn--vietqr" onclick="window.selectTopup('${pkg.id}')" style="flex: 1.3; padding: 10px 8px; font-size: 0.78rem; border-radius: 8px; height: 38px; display: flex; align-items: center; justify-content: center; gap: 4px;">
                        ${vietqrPayIcon}
                        <span class="pricing-pay-label" style="font-size: 0.75rem; white-space: nowrap;">${t('pricing.pay_vietqr')}</span>
                    </button>
                    <a href="https://zalo.me/0965951536" target="_blank" rel="noopener noreferrer" class="btn-secondary" style="flex: 0.7; display: flex; align-items: center; justify-content: center; gap: 4px; padding: 10px 8px; font-size: 0.78rem; text-decoration: none; border-radius: 8px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); color: #fff; font-weight: 600; height: 38px; box-sizing: border-box; line-height: 1; margin: 0;">
                        <img src="/assets/zalo-icon.png" style="width: 14px; height: 14px; object-fit: contain;" />
                        <span>Tư vấn</span>
                    </a>
                </div>
            </div>
            `;
        }

        const featuresHtml = showFeatures ? `
            <ul class="pkg-features">
                <li><span class="check-icon">✓</span> ${t('pricing.instant_credit')}</li>
                <li><span class="check-icon">✓</span> ${t('pricing.high_quality')}</li>
                <li><span class="check-icon">✓</span> ${t('pricing.no_expiry')}</li>
            </ul>` : '';
        return `
        <div class="price-card price-card--coin${pkg.featured ? ' featured' : ''}">
            ${pkg.featured ? `<div class="featured-badge">🔥 ${t('pricing.featured_hot')}</div>` : ''}
            <div class="price-card-note">${showNote ? noteText : '&#8203;'}</div>
            <div class="coin-amount-display">
                ${coinIcon}
                <span class="coin-amount-num">${pkg.coins}</span>
            </div>
            <div class="price-card-bonus-hint${pkg.hasBonus ? '' : ' price-card-bonus-hint--empty'}">${t('pricing.bonus_included_note')}</div>
            <div class="price-value">${pkg.price}</div>
            ${featuresHtml}
            <div class="pricing-pay-actions">
                <button type="button" class="pricing-pay-btn pricing-pay-btn--vietqr" onclick="window.selectTopup('${pkg.id}')">
                    ${vietqrPayIcon}
                    <span class="pricing-pay-label pricing-pay-label--single">${t('pricing.pay_vietqr')}</span>
                </button>
            </div>
        </div>
    `;
    };

    if (coinGrid) {
        coinGrid.innerHTML = filteredPackages.map(pkg => buildCoinCard(pkg, { showFeatures: true })).join('');
    }
    if (modalCoinGrid) {
        modalCoinGrid.innerHTML = filteredPackages.map(pkg => buildCoinCard(pkg, { showFeatures: false })).join('');
    }
}

function renderServicePackages() {
    const grid = document.getElementById('service-packages');
    if (!grid) return;

    grid.innerHTML = SERVICE_PACKAGES.map(pkg => `
        <div class="price-card ${pkg.featured ? 'featured' : ''}">
            ${pkg.featured ? `<div class="featured-badge">🔥 ${t('pricing.featured_hot')}</div>` : ''}
            <h3>${serviceDisplayName(pkg)}</h3>
            <div class="coin-visual-wrapper">
                <svg class="coin-icon-svg" style="width: 24px; height: 24px;" viewBox="0 0 24 24" fill="none">
                    <path d="M12 2L20.66 7V17L12 22L3.34 17V7L12 2Z" fill="url(#coin-gradient)" fill-opacity="0.2" stroke="url(#coin-gradient)" stroke-width="2"/>
                    <path d="M12 6L17.2 9V15L12 18L6.8 15V9L12 6Z" fill="url(#coin-gradient)"/>
                    <path d="M12 9V15M9 12H15" stroke="white" stroke-width="1.5" stroke-linecap="round"/>
                </svg>
                <span>${pkg.cost} ${t('common.coins_unit')}</span>
            </div>
            <ul class="pkg-features">
                ${(pkg.featureKeys || []).map(k => `<li><span class="check-icon">✓</span> ${t(k)}</li>`).join('')}
            </ul>
            <button class="btn-primary" onclick="window.openOrderModal()" style="width: 100%; margin-top: auto;">
                ${t('pricing.start_now')}
            </button>
        </div>
    `).join('');
}

// --- Video Library ---
// --- Video Library ---
window.switchVideoSource = (type) => {
    const uploadBtn = document.getElementById('tab-upload');
    const tiktokBtn = document.getElementById('tab-tiktok');
    const uploadSection = document.getElementById('video-upload-section');
    const tiktokSection = document.getElementById('video-tiktok-section');
    const librarySection = document.getElementById('video-library-section');

    document.querySelectorAll('#order-modal .video-tab').forEach((tab) => tab.classList.remove('active'));
    if (uploadSection) uploadSection.style.display = 'none';
    if (tiktokSection) tiktokSection.style.display = 'none';
    if (librarySection) librarySection.style.display = 'none';

    if (type === 'upload') {
        uploadBtn?.classList.add('active');
        if (uploadSection) uploadSection.style.display = 'block';
        window.currentVideoSource = 'upload';
        const fileInput = document.getElementById('file-video');
        const existing = fileInput?.files?.[0];
        if (existing?.type?.startsWith('video/')) {
            renderVideoFilePreview('preview-video-container', existing, {
                inputId: 'file-video',
                changeKey: 'modals.video_change'
            });
        }
    } else if (type === 'tiktok') {
        tiktokBtn?.classList.add('active');
        if (tiktokSection) tiktokSection.style.display = 'block';
        window.currentVideoSource = 'upload';
    } else if (type === 'library') {
        if (librarySection) {
            librarySection.style.display = 'block';
            window.currentVideoSource = 'library';
            renderTemplates();
            const tplUrl = document.getElementById('selected-template-url')?.value?.trim();
            if (tplUrl) {
                const trend = TREND_VIDEOS.find((v) => v.url === tplUrl);
                renderVideoUrlPreview('preview-library-video-container', tplUrl, {
                    label: trend ? trendTitle(trend) : '',
                    onChange: clearLibraryTemplateSelection
                });
            }
        }
    }
};

const TPL_PER_PAGE = 4;
let _tplPage = 1;
let _tplPinnedId = null;

window.renderTemplates = async (page) => {
    const grid = document.getElementById('template-library-grid');
    if (!grid) return;

    if (!_templatesFetched) {
        grid.innerHTML = '<div style="text-align:center;padding:1rem;color:var(--text-muted)">Loading...</div>';
        await fetchTemplates();
    }
    if (!TREND_VIDEOS.length) {
        grid.innerHTML = '<div style="text-align:center;padding:1rem;color:var(--text-muted)">No templates</div>';
        return;
    }

    // Build list: pinned item first, then rest shuffled
    let ordered;
    if (_tplPinnedId) {
        const pinned = TREND_VIDEOS.find(v => v.id === _tplPinnedId);
        const rest = TREND_VIDEOS.filter(v => v.id !== _tplPinnedId).sort(() => Math.random() - 0.5);
        ordered = pinned ? [pinned, ...rest] : rest;
    } else {
        ordered = [...TREND_VIDEOS].sort(() => Math.random() - 0.5);
    }

    if (page) _tplPage = page;
    const totalPages = Math.ceil(ordered.length / TPL_PER_PAGE);
    if (_tplPage < 1) _tplPage = 1;
    if (_tplPage > totalPages) _tplPage = totalPages;

    const start = (_tplPage - 1) * TPL_PER_PAGE;
    const items = ordered.slice(start, start + TPL_PER_PAGE);

    grid.innerHTML = items.map(t => `
        <div class="template-item${t.id === _tplPinnedId ? ' active' : ''}" id="tpl-${t.id}" 
             onclick="window.previewTemplate('${t.id}')"
             onmouseenter="window.handleVideoHover(this.querySelector('video'), true)" 
             onmouseleave="window.handleVideoHover(this.querySelector('video'), false)">
            <video class="template-video" src="${t.url}#t=1" poster="${t.thumb}" muted loop playsinline preload="metadata"></video>
            <div class="template-overlay">${trendTitle(t)}</div>
        </div>
    `).join('');

    // Pagination
    let pagerEl = document.getElementById('tpl-pager');
    if (!pagerEl) {
        pagerEl = document.createElement('div');
        pagerEl.id = 'tpl-pager';
        pagerEl.className = 'pager pager-compact';
        grid.parentNode.appendChild(pagerEl);
    }
    if (totalPages <= 1) {
        pagerEl.innerHTML = '';
    } else {
        let pagerHtml = '';
        if (_tplPage > 1) pagerHtml += `<button class="pager-btn" onclick="window.renderTemplates(${_tplPage - 1})">‹</button>`;
        for (let i = 1; i <= totalPages; i++) {
            pagerHtml += `<button class="pager-btn${i === _tplPage ? ' active' : ''}" onclick="window.renderTemplates(${i})">${i}</button>`;
        }
        if (_tplPage < totalPages) pagerHtml += `<button class="pager-btn" onclick="window.renderTemplates(${_tplPage + 1})">›</button>`;
        pagerEl.innerHTML = pagerHtml;
    }
};

window.previewTemplate = (id) => {
    const template = TREND_VIDEOS.find(t => t.id === id);
    if (!template) return;

    const modal = document.getElementById('template-preview-modal');
    const video = document.getElementById('template-preview-video');
    const nameText = document.getElementById('template-preview-name');
    const confirmBtn = document.getElementById('template-confirm-btn');

    if (modal && video) {
        video.src = template.url;
        nameText.innerText = trendTitle(template);
        modal.style.display = 'flex';
        video.play();

        confirmBtn.onclick = () => {
            window.selectTemplate(template.id, template.url);
            window.closeTemplatePreview();
        };
    }
};

window.closeTemplatePreview = () => {
    const modal = document.getElementById('template-preview-modal');
    const video = document.getElementById('template-preview-video');
    if (modal && video) {
        video.pause();
        video.src = '';
        modal.style.display = 'none';
    }
};

window.selectTemplate = (id, url) => {
    document.querySelectorAll('.template-item').forEach(el => el.classList.remove('active'));
    const item = document.getElementById(`tpl-${id}`);
    if (item) item.classList.add('active');
    document.getElementById('selected-template-url').value = url;
    window.currentVideoSource = 'library';
    const trend = TREND_VIDEOS.find(t => t.id === id);
    renderVideoUrlPreview('preview-library-video-container', url, {
        label: trend ? trendTitle(trend) : '',
        onChange: clearLibraryTemplateSelection
    });
    showToast(t('modals.toast_trend_selected', { title: trend ? trendTitle(trend) : id }));
};

function clearLibraryTemplateSelection() {
    const urlInput = document.getElementById('selected-template-url');
    if (urlInput) urlInput.value = '';
    document.querySelectorAll('.template-item').forEach(el => el.classList.remove('active'));
    const container = document.getElementById('preview-library-video-container');
    const label = document.getElementById('preview-library-label');
    const zone = document.getElementById('library-preview-zone');
    if (container) {
        container.innerHTML = '';
        syncUploadZonePreviewState(container);
    }
    if (label) label.textContent = '';
    if (zone) zone.style.display = 'none';
}

window.currentVideoSource = 'upload';

// --- Modals ---
window.playOrderVideo = (event, videoUrl) => {
    if (event) event.stopPropagation();
    const modal = document.getElementById('video-viewer-modal');
    const video = document.getElementById('full-res-video');
    if (modal && video) {
        video.src = videoUrl;
        modal.style.display = 'flex';
        video.play();
    }
};

window.closeVideoModal = () => {
    const modal = document.getElementById('video-viewer-modal');
    const video = document.getElementById('full-res-video');
    if (modal && video) {
        video.pause();
        video.src = '';
        modal.style.display = 'none';
    }
};

window.openModal = (id) => {
    document.getElementById(id).style.display = 'flex';
};

window.closeModal = (id) => {
    if (id === 'auth-modal') return; // non-dismissible
    document.getElementById(id).style.display = 'none';
};

window.openTopupModal = () => {
    if (blockIfUpgradeMaintenance()) return;
    window.openPricingModal();
};

window.openPricingModal = async () => {
    if (blockIfUpgradeMaintenance()) return;
    if (!currentUser) return;
    await refreshStarterTopupEligibility();
    renderPricing();
    window.openModal('pricing-modal');
    
    // TikTok Pixel: ViewContent (Viewing Topup Packages)
    if (typeof ttq !== 'undefined') {
        ttq.track('ViewContent', {
            content_name: 'Topup Packages',
            content_type: 'product_group',
            content_id: 'all_packages'
        });
    }

    trackMetaEvent('ViewContent', {
        content_name: 'Topup Packages',
        content_type: 'product_group',
        content_ids: ['all_packages']
    });

    // Firebase Analytics: view_item_list
    logFirebaseEvent('view_item_list', { item_list_name: 'Topup Packages' });
};

window.selectTopup = async (id) => {
    if (!currentUser) return login();

    await refreshStarterTopupEligibility();
    selectedTopupPackage = COIN_PACKAGES.find(p => p.id === id);
    if (!selectedTopupPackage) return;
    if (selectedTopupPackage.oneTime && starterTopupUsed) {
        renderPricing();
        return showToast(t('pricing.starter_already_used'));
    }

    initialCoinsBeforeTopup = parseInt((document.getElementById('coin-balance') || document.querySelector('.coin-balance-text'))?.innerText) || 0;

    closeModal('pricing-modal');

    if (typeof ttq !== 'undefined') {
        ttq.track('InitiateCheckout', {
            value: selectedTopupPackage.amount,
            currency: 'VND',
            content_id: selectedTopupPackage.id
        });
    }

    trackMetaEvent('InitiateCheckout', {
        value: selectedTopupPackage.amount,
        currency: 'VND',
        content_ids: [selectedTopupPackage.id],
        content_name: selectedTopupPackage.name,
        content_type: 'product',
        num_items: 1
    });

    logFirebaseEvent('begin_checkout', {
        value: selectedTopupPackage.amount,
        currency: 'VND',
        items: [{ item_id: selectedTopupPackage.id, item_name: selectedTopupPackage.name }]
    });

    let transferContent = "";
    const TOPUP_PREFIX = "NH"; // Prefix để Casso gateway route đúng web (Nhay Cloud)

    try {
        const res = await window.nhayApi.createOrReusePendingTopup(currentUser, selectedTopupPackage, TOPUP_PREFIX);
        transferContent = res.transferContent;
    } catch (err) {
        console.error("Lỗi khi kiểm tra/tạo bản ghi nạp tiền:", err);
        const randomStr = Math.random().toString(36).substring(2, 6).toUpperCase();
        transferContent = `${TOPUP_PREFIX}${selectedTopupPackage.coins}${randomStr}`;
    }

    document.getElementById('topup-package-info').innerHTML = `
        <div class="topup-info-card">
            <div class="topup-info-main">
                <div class="coin-visual-wrapper">
                    <svg class="coin-icon-svg premium-coin" viewBox="0 0 24 24" fill="none">
                        <path d="M12 2L20.66 7V17L12 22L3.34 17V7L12 2Z" fill="url(#coin-gradient)" fill-opacity="0.2" stroke="url(#coin-gradient)" stroke-width="2"/>
                        <path d="M12 6L17.2 9V15L12 18L6.8 15V9L12 6Z" fill="url(#coin-gradient)"/>
                        <path d="M12 9V15M9 12H15" stroke="white" stroke-width="1.5" stroke-linecap="round"/>
                    </svg>
                </div>
                <div class="package-details">
                    <div class="pkg-label">${t('dashboard.col_package')}</div>
                    <div class="pkg-name">${packageDisplayName(selectedTopupPackage)}</div>
                    <div class="pkg-coins">+${selectedTopupPackage.coins} ${t('common.coins_unit')}</div>
                </div>
            </div>
            <div class="topup-info-price">
                <div class="price-label">${t('dashboard.col_amount')}</div>
                <div class="price-val">${selectedTopupPackage.price}</div>
            </div>
        </div>
    `;

    const transferCodeEl = document.getElementById('transfer-code');
    if (transferCodeEl) transferCodeEl.innerText = transferContent;
    const copyTransferBtn = document.getElementById('btn-copy-transfer-code');
    if (copyTransferBtn) {
        copyTransferBtn.onclick = () => window.copyToClipboard(transferContent);
    }

    const qrImg = document.getElementById('qr-code-img');
    const qrLoader = document.getElementById('qr-loader');

    qrImg.style.display = 'none';
    qrLoader.style.display = 'flex';

    qrImg.onload = () => {
        qrLoader.style.display = 'none';
        qrImg.style.display = 'block';
        document.getElementById('btn-save-qr').style.display = 'block';
    };

    const amount = selectedTopupPackage.amount;
    const bankId = "OCB";
    const accNo = "CASS0965951536";
    const accName = "VAN DINH HOANG";
    const qrUrl = `https://img.vietqr.io/image/${bankId}-${accNo}-compact2.png?amount=${amount}&addInfo=${encodeURIComponent(transferContent)}&accountName=${encodeURIComponent(accName)}`;

    qrImg.src = qrUrl;

    window.openModal('topup-modal');
};

window.openOrderModal = () => {
    if (blockIfUpgradeMaintenance()) return;
    selectDefaultModel(DEFAULT_MODEL_KEY);
    updateFirstOrderUI();
    window.switchVideoSource('upload');
    window.openModal('order-modal');

    requestAnimationFrame(() => {
        setTimeout(() => {
            document.querySelectorAll('#order-modal .modal-body, #order-modal .modal-content').forEach(el => {
                el.scrollTop = 0;
            });
            const orderForm = document.getElementById('order-form');
            if (orderForm) orderForm.scrollTop = 0;
        }, 300);
    });

    // TikTok Pixel: ViewContent (Viewing AI Service)
    if (typeof ttq !== 'undefined') {
        ttq.track('ViewContent', {
            content_name: 'AI Video Service',
            content_type: 'product',
            content_id: 'ai_video_generation'
        });
    }

    trackMetaEvent('ViewContent', {
        content_name: 'AI Video Service',
        content_type: 'product',
        content_ids: ['ai_video_generation']
    });
};

window.updateInlineTopupBtnVisibility = () => {
    const btn = document.getElementById('home-topup-inline-btn');
    if (!btn) return;
    if (!currentUser?.uid) {
        btn.style.display = '';
        return;
    }
    const hasRows = typeof FB_CACHE !== 'undefined' && Array.isArray(FB_CACHE.myTopups);
    let toppedUp = false;
    if (hasRows) {
        toppedUp = FB_CACHE.myTopups.some((item) => {
            const st = String(item?.status || '').toLowerCase();
            return st === 'approved' || st === 'success' || st === 'completed';
        });
        try {
            if (toppedUp) {
                localStorage.setItem(`has_approved_topup_${currentUser.uid}`, '1');
            } else {
                localStorage.removeItem(`has_approved_topup_${currentUser.uid}`);
            }
        } catch (_) {}
    } else {
        try {
            toppedUp = localStorage.getItem(`has_approved_topup_${currentUser.uid}`) === '1';
        } catch (_) {}
    }
    btn.style.display = toppedUp ? 'none' : '';
};

window.updateCoursePromoBtnVisibility = () => {
    const promoBtn = document.getElementById('home-course-promo-btn');
    if (promoBtn) {
        promoBtn.style.display = 'none';
    }
};

function updateFirstOrderUI() {
    const costEl = document.getElementById('submit-cost');
    dailyPromoRemaining = 0;

    const modelGroupEl = document.getElementById('model-selection-group');
    if (modelGroupEl) modelGroupEl.style.display = 'block';

    if (costEl) {
        const submitBtn = document.getElementById('order-submit-btn');
        const submitText = submitBtn ? submitBtn.querySelector('[data-i18n="hero.cta_create"]') : null;
        const summaryEl = document.getElementById('submit-summary-line');
        const modelKey = getSelectedModelKey();
        const baseCost = localizedModel(modelKey)?.cost ?? MODELS.ad20.cost;

        costEl.innerText = String(baseCost);
        if (submitBtn) submitBtn.classList.remove('btn-first-offer');
        if (submitText) {
            submitText.innerText = t('hero.cta_create');
        }
        if (summaryEl) {
            summaryEl.innerText = t(`modals.model_${modelKey}_desc`);
            summaryEl.style.color = '';
        }
    }
}

window.niceConfirm = ({ title, message, icon, onConfirm }) => {
    const titleEl = document.getElementById('confirm-title');
    const msgEl = document.getElementById('confirm-msg');
    const iconEl = document.getElementById('confirm-icon');
    const yesBtn = document.getElementById('confirm-yes-btn');
    if (!titleEl || !msgEl || !iconEl || !yesBtn) {
        if (onConfirm) onConfirm();
        return;
    }

    titleEl.innerText = title;
    msgEl.innerHTML = message;
    iconEl.innerText = icon || '❓';

    const newBtn = yesBtn.cloneNode(true);
    yesBtn.parentNode.replaceChild(newBtn, yesBtn);

    newBtn.onclick = () => {
        closeModal('confirm-modal');
        if (onConfirm) onConfirm();
    };

    window.openModal('confirm-modal');
};

function syncUploadZonePreviewState(container) {
    const zone = container?.closest('.upload-zone');
    if (!zone) return;
    zone.classList.toggle('has-preview', !!container?.querySelector('img, video'));
}

function appendPreviewChangeButton(container, inputId, labelKey) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'preview-change-btn btn-primary order-upload-btn';
    btn.textContent = t(labelKey);
    btn.addEventListener('click', (e) => {
        e.stopPropagation();
        document.getElementById(inputId)?.click();
    });
    container.appendChild(btn);
}

const MAX_REFERENCE_VIDEO_SEC = 30;
const MAX_VIDEO_FILE_BYTES = 90 * 1024 * 1024;
const TIKWM_API = 'https://www.tikwm.com/api/';
let _ffmpegLoadPromise = null;

function getSelectedModelMaxVideoSec() {
    const m = MODELS[getSelectedModelKey()];
    return m?.maxVideoSec ?? MAX_REFERENCE_VIDEO_SEC;
}

function getMaxVideoSecForOrder() {
    return getSelectedModelMaxVideoSec();
}

function showVideoTrimOverlay(messageKey, params = {}, descKey = 'modals.video_trim_wait') {
    const overlay = document.getElementById('video-trim-overlay');
    const titleEl = document.getElementById('video-trim-title');
    const descEl = document.getElementById('video-trim-desc');
    if (!overlay) return;
    if (overlay.style.display === 'flex') {
        updateVideoTrimOverlay(messageKey, params, descKey);
        return;
    }
    document.body.classList.add('video-trim-active');
    if (titleEl && messageKey) titleEl.textContent = t(messageKey, params);
    if (descEl) descEl.textContent = t(descKey);
    overlay.style.display = 'flex';
    overlay.setAttribute('aria-hidden', 'false');
}

function updateVideoTrimOverlay(messageKey, params = {}, descKey) {
    const titleEl = document.getElementById('video-trim-title');
    const descEl = document.getElementById('video-trim-desc');
    if (titleEl && messageKey) titleEl.textContent = t(messageKey, params);
    if (descEl && descKey) descEl.textContent = t(descKey);
}

function hideVideoTrimOverlay() {
    const overlay = document.getElementById('video-trim-overlay');
    if (!overlay) return;
    overlay.style.display = 'none';
    overlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('video-trim-active');
}

function resetOrderSubmitUi(submitBtn, progressDiv) {
    hideVideoTrimOverlay();
    if (submitBtn) submitBtn.disabled = false;
    if (progressDiv) progressDiv.style.display = 'none';
    const mainText = submitBtn?.querySelector('[data-i18n="hero.cta_create"]');
    if (mainText) mainText.innerText = t('hero.cta_create');
    updateFirstOrderUI();
}

function referenceVideoNeedsTrim(refDurationSec, maxSec, { useLibrary = false } = {}) {
    if (prefersServerSideTrim()) {
        return false;
    }
    if (refDurationSec == null || !Number.isFinite(refDurationSec)) {
        return useLibrary;
    }
    return refDurationSec > maxSec + 0.15;
}

function isMobileLikeClient() {
    const ua = navigator.userAgent || '';
    if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua)) return true;
    if (typeof isInAppBrowser === 'function' && isInAppBrowser()) return true;
    return navigator.maxTouchPoints > 1 && window.innerWidth <= 1024;
}

function prefersServerSideTrim() {
    return true;
}

function withTrimTimeout(promise, ms, label = 'trim') {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
            reject(new Error(`${label}_timeout`));
        }, ms);
        Promise.resolve(promise).then(
            (value) => {
                clearTimeout(timer);
                resolve(value);
            },
            (err) => {
                clearTimeout(timer);
                reject(err);
            }
        );
    });
}

function setVideoFileInput(file) {
    const fileInput = document.getElementById('file-video');
    if (!fileInput || !file) return;
    const dt = new DataTransfer();
    dt.items.add(file);
    fileInput.files = dt.files;
}

function appendTrimHintBadge(container, maxSec) {
    const badge = document.createElement('div');
    badge.className = 'video-trim-hint-badge';
    badge.textContent = t('modals.video_will_trim_on_submit', { sec: maxSec });
    container.appendChild(badge);
}

async function getVideoDurationFromUrl(url) {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    video.src = url;
    return new Promise((resolve, reject) => {
        video.onloadedmetadata = () => resolve(video.duration);
        video.onerror = () => reject(new Error('metadata'));
    });
}

function isTikTokPageUrl(raw) {
    try {
        const u = new URL(raw.trim());
        if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
        const host = u.hostname.toLowerCase();
        return host === 'tiktok.com' || host.endsWith('.tiktok.com');
    } catch {
        return false;
    }
}

function tiktokErrorMessage(code) {
    const msgKey = {
        invalid_url: 'modals.tiktok_url_invalid',
        duration_limit: 'modals.video_duration_limit',
        size_limit: 'modals.video_size_limit',
        fetch_failed: 'modals.tiktok_fetch_failed',
        video_download: 'modals.tiktok_fetch_failed',
        tikwm_parse: 'modals.tiktok_fetch_failed',
        no_video: 'modals.tiktok_fetch_failed',
        trim_failed: 'modals.tiktok_trim_failed'
    }[code] || 'modals.tiktok_fetch_failed';
    return t(msgKey);
}

async function resolveTikTokViaTikwm(pageUrl) {
    const res = await fetch(`${TIKWM_API}?url=${encodeURIComponent(pageUrl.trim())}&hd=1`);
    if (!res.ok) throw Object.assign(new Error('tikwm_http'), { code: 'fetch_failed' });
    const payload = await res.json();
    if (payload?.code !== 0 || !payload?.data) {
        throw Object.assign(new Error('tikwm_parse'), { code: 'tikwm_parse' });
    }
    const data = payload.data;
    const videoUrl = data.hdplay || data.play || data.wmplay;
    if (!videoUrl) throw Object.assign(new Error('no_video'), { code: 'no_video' });
    return {
        videoUrl,
        duration: Number(data.duration || data.video_duration || 0)
    };
}

async function downloadTikTokBlobViaWorker(pageUrl) {
    const res = await fetch('/api/tiktok-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: pageUrl.trim() })
    });
    const contentType = (res.headers.get('content-type') || '').toLowerCase();

    if (!res.ok) {
        let code = 'fetch_failed';
        try {
            const errBody = await res.json();
            if (errBody?.error) code = errBody.error;
        } catch (_) { /* not json */ }
        throw Object.assign(new Error(code), { code });
    }

    if (contentType.includes('json') || contentType.includes('text/html')) {
        throw Object.assign(new Error('fetch_failed'), { code: 'fetch_failed' });
    }

    const blob = await res.blob();
    if (blob.size < 512 && contentType.includes('text')) {
        throw Object.assign(new Error('fetch_failed'), { code: 'fetch_failed' });
    }

    return {
        blob,
        duration: parseFloat(res.headers.get('X-Video-Duration') || 'NaN')
    };
}

async function downloadTikTokBlobDirect(pageUrl) {
    const meta = await resolveTikTokViaTikwm(pageUrl);
    const proxyUrl = `/api/media-download?url=${encodeURIComponent(meta.videoUrl)}`;
    const videoRes = await fetch(proxyUrl);
    if (!videoRes.ok) {
        throw Object.assign(new Error('video_download'), { code: 'video_download' });
    }
    return { blob: await videoRes.blob(), duration: meta.duration };
}

async function downloadTikTokVideoBlob(pageUrl) {
    if (!isTikTokPageUrl(pageUrl)) {
        throw Object.assign(new Error('invalid_url'), { code: 'invalid_url' });
    }
    return await downloadTikTokBlobDirect(pageUrl);
}

async function getBlobVideoDurationSec(blob) {
    const url = URL.createObjectURL(blob);
    try {
        const video = document.createElement('video');
        video.preload = 'metadata';
        video.muted = true;
        video.playsInline = true;
        video.setAttribute('playsinline', '');
        video.setAttribute('webkit-playsinline', '');
        video.src = url;
        await new Promise((resolve, reject) => {
            video.onloadedmetadata = () => resolve();
            video.onerror = () => reject(new Error('metadata'));
        });
        return video.duration;
    } finally {
        URL.revokeObjectURL(url);
    }
}

function loadExternalScript(src) {
    return new Promise((resolve, reject) => {
        const existing = document.querySelector(`script[data-trim-src="${src}"]`);
        if (existing) {
            if (existing.dataset.loaded === '1') resolve();
            else existing.addEventListener('load', () => resolve(), { once: true });
            return;
        }
        const script = document.createElement('script');
        script.src = src;
        script.async = true;
        script.dataset.trimSrc = src;
        script.onload = () => {
            script.dataset.loaded = '1';
            resolve();
        };
        script.onerror = () => reject(new Error(`script_load_failed:${src}`));
        document.head.appendChild(script);
    });
}

function guessVideoExt(blob, fallback = 'mp4') {
    const type = String(blob?.type || '').toLowerCase();
    if (type.includes('quicktime') || type.includes('mov')) return 'mov';
    if (type.includes('webm')) return 'webm';
    if (type.includes('3gp')) return '3gp';
    if (type.includes('mp4') || type.includes('mpeg')) return 'mp4';
    const name = blob?.name || '';
    const match = name.match(/\.([a-z0-9]+)$/i);
    if (match) return match[1].toLowerCase();
    return fallback;
}

function blobFromFfmpegOutput(outData, mimeType = 'video/mp4') {
    const bytes = outData instanceof Uint8Array ? outData : new Uint8Array(outData);
    return new Blob([bytes], { type: mimeType });
}

async function trimVideoBlobNative(blob, maxSec) {
    if (typeof MediaRecorder === 'undefined') {
        throw new Error('mediarecorder_unsupported');
    }

    const url = URL.createObjectURL(blob);
    try {
        const video = document.createElement('video');
        video.playsInline = true;
        video.setAttribute('playsinline', '');
        video.setAttribute('webkit-playsinline', '');
        video.preload = 'auto';
        video.src = url;

        await new Promise((resolve, reject) => {
            video.onloadedmetadata = () => resolve();
            video.onerror = () => reject(new Error('metadata'));
        });

        const captureStream = video.captureStream || video.mozCaptureStream;
        if (!captureStream) throw new Error('capture_stream_unsupported');

        const mimeCandidates = [
            'video/mp4;codecs="avc1.42E01E,mp4a.40.2"',
            'video/mp4',
            'video/webm;codecs=vp9,opus',
            'video/webm;codecs=vp8,opus',
            'video/webm'
        ];
        const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m));
        if (!mimeType) throw new Error('mediarecorder_mime_unsupported');

        const stream = captureStream.call(video);
        const recorder = new MediaRecorder(stream, {
            mimeType,
            videoBitsPerSecond: 2800000,
            audioBitsPerSecond: 128000
        });
        const chunks = [];

        const outBlob = await new Promise((resolve, reject) => {
            let finished = false;
            const finish = (err, result) => {
                if (finished) return;
                finished = true;
                try { video.pause(); } catch (_) { /* ignore */ }
                stream.getTracks().forEach((track) => {
                    try { track.stop(); } catch (_) { /* ignore */ }
                });
                if (err) reject(err);
                else resolve(result);
            };

            recorder.ondataavailable = (event) => {
                if (event.data && event.data.size > 0) chunks.push(event.data);
            };
            recorder.onerror = (event) => finish(event.error || new Error('recorder_error'));
            recorder.onstop = () => {
                if (!chunks.length) {
                    finish(new Error('empty_recording'));
                    return;
                }
                finish(null, new Blob(chunks, { type: mimeType.split(';')[0] }));
            };

            recorder.start(200);
            video.currentTime = 0;
            const startPlayback = async () => {
                try {
                    await video.play();
                } catch (_) {
                    video.muted = true;
                    await video.play();
                }
            };
            startPlayback().catch((playErr) => finish(playErr));

            const stopMs = Math.max(500, Math.ceil(maxSec * 1000) + 250);
            setTimeout(() => {
                try { recorder.stop(); } catch (stopErr) { finish(stopErr); }
            }, stopMs);
        });

        if (!outBlob || outBlob.size < 1024) {
            throw new Error('empty_recording');
        }
        return { blob: outBlob, trimmed: true };
    } finally {
        URL.revokeObjectURL(url);
    }
}

async function loadFfmpegForTrim() {
    if (!_ffmpegLoadPromise) {
        _ffmpegLoadPromise = (async () => {
            const ffmpegScript = 'https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.10/dist/umd/ffmpeg.js';
            const utilScript = 'https://cdn.jsdelivr.net/npm/@ffmpeg/util@0.12.1/dist/umd/index.js';
            await loadExternalScript(ffmpegScript);
            await loadExternalScript(utilScript);

            const FFmpeg = window.FFmpegWASM?.FFmpeg;
            const fetchFile = window.FFmpegUtil?.fetchFile;
            const toBlobURL = window.FFmpegUtil?.toBlobURL;
            if (!FFmpeg || !fetchFile || !toBlobURL) {
                throw new Error('ffmpeg_umd_unavailable');
            }

            const ffmpeg = new FFmpeg();
            ffmpeg.on('log', ({ message }) => console.log('[ffmpeg]', message));

            const coreBase = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/umd';
            await ffmpeg.load({
                coreURL: await toBlobURL(`${coreBase}/ffmpeg-core.js`, 'text/javascript'),
                wasmURL: await toBlobURL(`${coreBase}/ffmpeg-core.wasm`, 'application/wasm')
            });
            return { ffmpeg, fetchFile };
        })().catch((err) => {
            _ffmpegLoadPromise = null;
            throw err;
        });
    }
    return _ffmpegLoadPromise;
}

async function trimVideoBlobWithFfmpeg(blob, maxSec, options = {}) {
    const { onProgress } = options;
    onProgress?.('loading_ffmpeg');
    const { ffmpeg, fetchFile } = await loadFfmpegForTrim();
    onProgress?.('trimming', { sec: maxSec });

    const ext = guessVideoExt(blob);
    const inputName = `trim_in.${ext}`;
    const outputName = 'trim_out.mp4';
    await ffmpeg.writeFile(inputName, await fetchFile(blob));

    const encodeAttempts = [
        ['-y', '-i', inputName, '-t', String(maxSec), '-c', 'copy', '-movflags', '+faststart', outputName],
        ['-y', '-i', inputName, '-t', String(maxSec), '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '28', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', outputName],
        ['-y', '-i', inputName, '-t', String(maxSec), '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '28', '-an', '-movflags', '+faststart', outputName],
        ['-y', '-i', inputName, '-t', String(maxSec), '-c:v', 'mpeg4', '-q:v', '5', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', outputName],
        ['-y', '-i', inputName, '-t', String(maxSec), '-c:v', 'mpeg4', '-q:v', '5', '-an', '-movflags', '+faststart', outputName]
    ];

    let lastErr = null;
    for (const args of encodeAttempts) {
        try {
            try { await ffmpeg.deleteFile(outputName); } catch (_) { /* ignore */ }
            await ffmpeg.exec(args);
            const outData = await ffmpeg.readFile(outputName);
            if (!outData || (outData.byteLength != null && outData.byteLength < 1024)) {
                throw new Error('ffmpeg_empty_output');
            }
            try {
                await ffmpeg.deleteFile(inputName);
                await ffmpeg.deleteFile(outputName);
            } catch (_) { /* ignore */ }
            return {
                blob: blobFromFfmpegOutput(outData, 'video/mp4'),
                trimmed: true
            };
        } catch (attemptErr) {
            lastErr = attemptErr;
            console.warn('[VideoTrim] ffmpeg attempt failed:', args.join(' '), attemptErr);
        }
    }

    try {
        await ffmpeg.deleteFile(inputName);
        await ffmpeg.deleteFile(outputName);
    } catch (_) { /* ignore */ }
    throw lastErr || new Error('ffmpeg_all_attempts_failed');
}

async function trimVideoBlobToMaxSec(blob, maxSec = MAX_REFERENCE_VIDEO_SEC, options = {}) {
    let duration;
    try {
        duration = await getBlobVideoDurationSec(blob);
    } catch (_) {
        duration = Infinity;
    }
    if (isFinite(duration) && duration <= maxSec + 0.15) {
        return { blob, trimmed: false };
    }

    const trimStrategies = prefersServerSideTrim()
        ? []
        : [
            {
                name: 'native',
                run: () => withTrimTimeout(trimVideoBlobNative(blob, maxSec), 45000, 'native')
            },
            {
                name: 'ffmpeg',
                run: () => withTrimTimeout(trimVideoBlobWithFfmpeg(blob, maxSec, options), 120000, 'ffmpeg')
            }
        ];

    if (!trimStrategies.length) {
        throw new Error('server_trim_required');
    }

    let lastErr = null;
    for (const strategy of trimStrategies) {
        try {
            console.log(`[VideoTrim] trying ${strategy.name}...`);
            return await strategy.run();
        } catch (err) {
            lastErr = err;
            console.warn(`[VideoTrim] ${strategy.name} failed:`, err);
        }
    }
    throw lastErr || new Error('trim_failed');
}

async function prepareVideoFileForSubmit(videoFile, maxSec, options = {}) {
    const { onProgress } = options;
    if (!videoFile) {
        throw Object.assign(new Error(t('modals.video_upload_required')), { code: 'no_video' });
    }

    let durationSec = await getVideoDurationSeconds(videoFile);
    if (durationSec == null || !Number.isFinite(durationSec)) {
        throw Object.assign(new Error(t('modals.video_upload_required')), { code: 'metadata' });
    }
    if (durationSec <= maxSec + 0.15) {
        return { file: videoFile, trimmed: false, durationSec };
    }

    if (prefersServerSideTrim()) {
        onProgress?.('server_trim', { sec: maxSec });
        return {
            file: videoFile,
            trimmed: false,
            durationSec: maxSec,
            serverTrimPending: true
        };
    }

    onProgress?.('trimming', { sec: maxSec });
    let trimmedResult;
    try {
        trimmedResult = await trimVideoBlobToMaxSec(videoFile, maxSec, { onProgress });
    } catch (trimErr) {
        console.error('[VideoTrim] failed:', trimErr);
        throw Object.assign(new Error(t('modals.tiktok_trim_failed')), { code: 'trim_failed' });
    }

    const outType = trimmedResult.blob.type || 'video/mp4';
    const outExt = outType.includes('webm') ? '.webm' : outType.includes('quicktime') ? '.mov' : '.mp4';
    const outFile = new File([trimmedResult.blob], `trimmed_${Date.now()}${outExt}`, { type: outType });
    let outDuration = await getVideoDurationSeconds(outFile);
    if (outDuration == null || !Number.isFinite(outDuration) || outDuration > maxSec + 0.15) {
        outDuration = maxSec;
    }
    return {
        file: outFile,
        trimmed: true,
        durationSec: outDuration
    };
}

async function fetchUrlAsVideoFile(url, fileName = 'reference_video.mp4') {
    const res = await fetch(url);
    if (!res.ok) {
        throw Object.assign(new Error(t('modals.tiktok_fetch_failed')), { code: 'fetch_failed' });
    }
    const blob = await res.blob();
    if (blob.size > MAX_VIDEO_FILE_BYTES) {
        throw Object.assign(new Error(t('modals.video_size_limit')), { code: 'size_limit' });
    }
    return new File([blob], fileName, { type: blob.type || 'video/mp4' });
}

function buildTrimProgressHandler(maxSec) {
    return (phase, params) => {
        if (phase === 'loading_ffmpeg') {
            updateVideoTrimOverlay('modals.video_trim_loading');
        } else if (phase === 'server_trim') {
            updateVideoTrimOverlay('modals.video_server_trim_pending', params || { sec: maxSec });
        } else if (phase === 'trimming') {
            updateVideoTrimOverlay('modals.video_trimming', params || { sec: maxSec });
        } else if (phase === 'fetching') {
            updateVideoTrimOverlay('modals.tiktok_fetch_on_submit');
        }
    };
}

async function prepareReferenceVideoForSubmit({ videoFile, templateUrl, useLibrary, maxSec, onProgress }) {
    let sourceFile = videoFile;
    let fromLibrary = false;

    if (!sourceFile && useLibrary && templateUrl) {
        onProgress?.('fetching');
        sourceFile = await fetchUrlAsVideoFile(templateUrl, 'template_video.mp4');
        fromLibrary = true;
    }

    if (!sourceFile) {
        throw Object.assign(new Error(t('modals.video_upload_required')), { code: 'no_video' });
    }

    const prepared = await prepareVideoFileForSubmit(sourceFile, maxSec, { onProgress });
    return { ...prepared, fromLibrary };
}

async function applyTikTokVideoFromUrl(pageUrl, options = {}) {
    const { onProgress } = options;
    onProgress?.('fetching');
    const maxSec = getMaxVideoSecForOrder();
    const { blob: initialBlob, duration: metaDuration } = await downloadTikTokVideoBlob(pageUrl);
    let blob = initialBlob;
    if (blob.size > MAX_VIDEO_FILE_BYTES) {
        throw Object.assign(new Error(t('modals.video_size_limit')), { code: 'size_limit' });
    }

    let blobDuration = metaDuration;
    if (!isFinite(blobDuration)) {
        try {
            blobDuration = await getBlobVideoDurationSec(blob);
        } catch (_) {
            blobDuration = maxSec + 1;
        }
    }
    const needsTrim = blobDuration > maxSec + 0.15;

    if (needsTrim && !prefersServerSideTrim()) {
        try {
            const trimmed = await trimVideoBlobToMaxSec(blob, maxSec, { onProgress });
            blob = trimmed.blob;
        } catch (trimErr) {
            console.error('[TikTok] trim failed:', trimErr);
            throw Object.assign(new Error(t('modals.tiktok_trim_failed')), { code: 'trim_failed' });
        }
    } else if (needsTrim && prefersServerSideTrim()) {
        onProgress?.('server_trim', { sec: maxSec });
    }

    const file = new File([blob], 'tiktok_video.mp4', { type: 'video/mp4' });
    const fileInput = document.getElementById('file-video');
    if (!fileInput) throw Object.assign(new Error(t('common.error')), { code: 'fetch_failed' });

    setVideoFileInput(file);

    const templateInput = document.getElementById('selected-template-url');
    if (templateInput) templateInput.value = '';
    window.currentVideoSource = 'upload';

    renderVideoFilePreview('preview-tiktok-video-container', file, {
        changeKey: 'modals.tiktok_pick_another',
        maxDurationSec: maxSec,
        onChange: () => {
            fileInput.value = '';
            const tiktokPreview = document.getElementById('preview-tiktok-video-container');
            if (tiktokPreview) {
                tiktokPreview.innerHTML = '';
                syncUploadZonePreviewState(tiktokPreview);
            }
            document.getElementById('tiktok-video-url')?.focus();
        }
    });

    return { file, trimmed: needsTrim && !prefersServerSideTrim(), serverTrimPending: needsTrim && prefersServerSideTrim() };
}

window.fetchTikTokVideo = async () => {
    const input = document.getElementById('tiktok-video-url');
    const btn = document.getElementById('tiktok-fetch-btn');
    const pageUrl = input?.value?.trim();
    if (!pageUrl) {
        return showToast(t('modals.tiktok_url_required'));
    }

    const prevBtnText = btn?.textContent;
    const maxSec = getMaxVideoSecForOrder();
    if (btn) {
        btn.disabled = true;
        btn.textContent = t('modals.tiktok_fetching');
    }
    showToast(t('modals.tiktok_fetching'));

    try {
        const { trimmed, serverTrimPending } = await applyTikTokVideoFromUrl(pageUrl, {
            onProgress: (phase, params) => {
                if ((phase === 'trimming' || phase === 'server_trim') && btn) {
                    const key = phase === 'server_trim'
                        ? 'modals.video_server_trim_pending'
                        : 'modals.video_trimming';
                    btn.textContent = t(key, params || { sec: maxSec });
                }
                if (phase === 'trimming') {
                    showToast(t('modals.video_trimming', params || { sec: maxSec }));
                }
                if (phase === 'server_trim') {
                    showToast(t('modals.video_server_trim_mobile', params || { sec: maxSec }));
                }
            }
        });
        showToast(serverTrimPending
            ? t('modals.video_server_trim_mobile', { sec: maxSec })
            : trimmed
                ? t('modals.tiktok_fetch_trimmed', { sec: maxSec })
                : t('modals.tiktok_fetch_success'));
    } catch (e) {
        console.error('[TikTok] fetch failed:', e);
        showToast(e.code ? tiktokErrorMessage(e.code) : (e.message || t('modals.tiktok_fetch_failed')));
    } finally {
        if (btn) {
            btn.disabled = false;
            if (prevBtnText) btn.textContent = prevBtnText;
            else applyTranslations();
        }
    }
};

function mountUrlVideoPreview(container, url, options = {}) {
    container.innerHTML = '';
    const previewVideo = document.createElement('video');
    previewVideo.src = url;
    previewVideo.muted = true;
    previewVideo.loop = true;
    previewVideo.playsInline = true;
    previewVideo.setAttribute('playsinline', '');
    previewVideo.setAttribute('webkit-playsinline', '');
    previewVideo.preload = 'metadata';
    previewVideo.controls = true;
    previewVideo.style.width = '100%';
    previewVideo.style.height = '100%';
    previewVideo.style.objectFit = 'cover';
    previewVideo.style.borderRadius = '8px';
    container.appendChild(previewVideo);

    if (options.durationSec > getMaxVideoSecForOrder() + 0.15) {
        appendTrimHintBadge(container, getMaxVideoSecForOrder());
    }

    const zone = document.getElementById('library-preview-zone');
    const labelEl = document.getElementById('preview-library-label');
    if (options.label && labelEl) {
        labelEl.textContent = options.label;
    }
    if (zone && container.id === 'preview-library-video-container') {
        zone.style.display = 'block';
    }

    if (options.onChange) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'preview-change-btn btn-primary order-upload-btn';
        btn.textContent = t(options.changeKey || 'modals.video_change');
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            options.onChange();
        });
        container.appendChild(btn);
    } else if (options.inputId) {
        appendPreviewChangeButton(container, options.inputId, options.changeKey || 'modals.video_change');
    }

    syncUploadZonePreviewState(container);
}

function renderVideoUrlPreview(containerId, url, options = {}) {
    const container = document.getElementById(containerId);
    if (!container || !url) return;

    container.innerHTML = '';
    const maxSec = getMaxVideoSecForOrder();
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.muted = true;
    probe.playsInline = true;
    probe.onloadedmetadata = () => {
        mountUrlVideoPreview(container, url, { ...options, durationSec: probe.duration });
    };
    probe.onerror = () => mountUrlVideoPreview(container, url, options);
    probe.src = url;
}

function renderVideoFilePreview(containerId, file, options = {}) {
    const container = document.getElementById(containerId);
    if (!container || !file) return;

    const maxDurationSec = options.maxDurationSec ?? getMaxVideoSecForOrder();

    if (file.size > MAX_VIDEO_FILE_BYTES) {
        showToast(t('modals.video_size_limit'));
        if (options.inputId) {
            const input = document.getElementById(options.inputId);
            if (input) input.value = '';
        }
        container.innerHTML = '';
        syncUploadZonePreviewState(container);
        return;
    }

    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.muted = true;
    probe.playsInline = true;
    const probeUrl = URL.createObjectURL(file);
    probe.onloadedmetadata = () => {
        const duration = probe.duration;
        URL.revokeObjectURL(probeUrl);

        container.innerHTML = '';
        const previewVideo = document.createElement('video');
        const previewUrl = URL.createObjectURL(file);
        previewVideo.src = previewUrl;
        previewVideo.muted = true;
        previewVideo.loop = true;
        previewVideo.playsInline = true;
        previewVideo.setAttribute('playsinline', '');
        previewVideo.setAttribute('webkit-playsinline', '');
        previewVideo.preload = 'metadata';
        previewVideo.controls = false;
        previewVideo.disablePictureInPicture = true;
        previewVideo.style.width = '100%';
        previewVideo.style.height = '100%';
        previewVideo.style.objectFit = 'cover';
        previewVideo.style.borderRadius = '8px';
        previewVideo.addEventListener('loadeddata', () => {
            try {
                previewVideo.pause();
                previewVideo.currentTime = 0;
            } catch (_) { /* ignore */ }
        }, { once: true });

        container.appendChild(previewVideo);

        if (duration > 30.15) {
            const badge = document.createElement('div');
            badge.className = 'video-trim-hint-badge';
            badge.style.cssText = 'background:rgba(220,38,38,0.15);color:#ef4444;border:1px solid rgba(220,38,38,0.4);';
            badge.textContent = t('modals.video_too_long', { sec: 30 });
            container.appendChild(badge);
            const sb = document.getElementById('order-submit-btn');
            if (sb) sb.disabled = true;
        } else if (duration > maxDurationSec + 0.15) {
            const badge = document.createElement('div');
            badge.className = 'video-trim-hint-badge';
            badge.style.cssText = 'background:rgba(245,158,11,0.15);color:#f59e0b;border:1px solid rgba(245,158,11,0.4);';
            badge.textContent = t('modals.video_auto_trim_hint', { dur: Math.round(duration), sec: maxDurationSec });
            container.appendChild(badge);
            const sb = document.getElementById('order-submit-btn');
            if (sb) sb.disabled = false;
        } else {
            const sb = document.getElementById('order-submit-btn');
            if (sb) sb.disabled = false;
        }

        if (options.onChange) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'preview-change-btn btn-primary order-upload-btn';
            btn.textContent = t(options.changeKey || 'modals.video_change');
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                options.onChange();
            });
            container.appendChild(btn);
        } else if (options.inputId) {
            appendPreviewChangeButton(container, options.inputId, options.changeKey || 'modals.video_change');
        }

        syncUploadZonePreviewState(container);
    };
    probe.onerror = () => {
        URL.revokeObjectURL(probeUrl);
        showToast(t('modals.tiktok_fetch_failed'));
    };
    probe.src = probeUrl;
}

window.handlePreview = (input, containerId) => {
    const container = document.getElementById(containerId);
    if (!container) return;

    const previewMeta = {
        'preview-char-container': { inputId: 'file-char', changeKey: 'modals.char_change' },
        'preview-video-container': { inputId: 'file-video', changeKey: 'modals.video_change' }
    };
    const meta = previewMeta[containerId] || { inputId: input.id, changeKey: 'modals.char_change' };

    const file = input.files[0];
    if (!file) {
        container.innerHTML = '';
        syncUploadZonePreviewState(container);
        return;
    }

    container.innerHTML = '';

    if (file.type.startsWith('image/')) {
        if (file.size > 10 * 1024 * 1024) {
            showToast(t('modals.char_size_limit'));
            input.value = '';
            syncUploadZonePreviewState(container);
            return;
        }
        const img = document.createElement('img');
        img.src = URL.createObjectURL(file);
        img.style.width = '100%';
        img.style.height = '100%';
        img.style.objectFit = 'cover';
        img.style.borderRadius = '8px';
        img.onload = () => URL.revokeObjectURL(img.src);
        container.appendChild(img);
        appendPreviewChangeButton(container, meta.inputId, meta.changeKey);
        syncUploadZonePreviewState(container);
    } else if (file.type.startsWith('video/')) {
        renderVideoFilePreview(containerId, file, {
            inputId: meta.inputId,
            changeKey: meta.changeKey
        });
    }
};

// --- File Upload Helper ---
// Tên file của khách (đặc biệt video tải từ TikTok/SnapTik) thường chứa các ký tự
// gây hỏng URL như '#', '?', '&', '+', '%' và khoảng trắng đã URL-encode sẵn.
// Khi qua nhiều bước encode/decode (client -> worker -> Firestore -> render HTML)
// chỉ cần một '%23' bị "hoàn nguyên" về '#' là toàn bộ phần đuôi tên file sẽ bị
// browser xem như URL fragment -> không tới được worker -> R2 trả "file không tồn tại".
// Vì vậy: làm sạch tên file NGAY TRƯỚC khi ghép vào key upload.
function sanitizeUploadFileName(name) {
    if (!name) return 'file';

    // Tách extension (.mp4, .png, ...)
    const lastDot = name.lastIndexOf('.');
    let base = lastDot > 0 ? name.substring(0, lastDot) : name;
    let ext  = lastDot > 0 ? name.substring(lastDot)   : '';

    // Chuẩn hoá Unicode về NFC để Vietnamese ký tự không bị tách combining marks lẻ
    try { base = base.normalize('NFC'); ext = ext.normalize('NFC'); } catch (_) {}

    // Loại bỏ ký tự gây lỗi URL/đường dẫn:
    //   # ? & + % = ' " < > \ : ; | * \r \n \t / và các whitespace -> '_'
    const dangerous = /[#?&+%='"<>\\:;|*\/\s\u0000-\u001F\u007F]+/g;
    base = base.replace(dangerous, '_');
    ext  = ext.replace(/[^A-Za-z0-9.]/g, '');

    // Gộp dấu '_' liên tiếp & cắt '_' ở 2 đầu
    base = base.replace(/_+/g, '_').replace(/^_+|_+$/g, '');

    // Giới hạn độ dài tên file để tránh key R2 quá dài
    if (base.length > 80) base = base.substring(0, 80);
    if (!base) base = 'file';

    return base + ext;
}

async function uploadFile(file, folder) {
    let workerUrl = "https://motionai-upload-api.traderfinn0312.workers.dev";
    if (workerUrl.endsWith('/')) workerUrl = workerUrl.slice(0, -1);

    const safeName = sanitizeUploadFileName(file.name);
    const fileName = `${folder}/${Date.now()}_${safeName}`;
    const fetchUrl = `${workerUrl}/?file=${encodeURIComponent(fileName)}&t=${Date.now()}`;

    const progressVal = document.getElementById('progress-val');

    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', fetchUrl, true);
        xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');

        xhr.upload.onprogress = (e) => {
            if (e.lengthComputable) {
                const percent = Math.round((e.loaded / e.total) * 100);
                if (progressVal) progressVal.innerText = percent;
                console.log(`Progress: ${percent}%`);
            }
        };

        xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
                try {
                    const data = JSON.parse(xhr.responseText);
                    if (data.url) {
                        resolve(data.url);
                    } else {
                        reject(new Error(t('upload.error_no_url')));
                    }
                } catch (e) {
                    reject(new Error(t('upload.error_bad_response')));
                }
            } else {
                reject(new Error(t('upload.error_server_rejected', { status: xhr.status })));
            }
        };

        xhr.onerror = () => {
            reject(new Error(t('upload.error_network')));
        };

        xhr.send(file);
    });
}

// --- Form Submissions ---
async function setupEventListeners() {
    // Model Selection change cost
    document.querySelectorAll('input[name="model-type"]').forEach(radio => {
        radio.addEventListener('change', () => {
            updateModelSelectionUI();
            updateFirstOrderUI();
            const fileInput = document.getElementById('file-video');
            const file = fileInput?.files?.[0];
            if (file?.type?.startsWith('video/')) {
                renderVideoFilePreview('preview-video-container', file, {
                    inputId: 'file-video',
                    changeKey: 'modals.video_change',
                    maxDurationSec: getMaxVideoSecForOrder(),
                });
            }
        });
    });

    // Topup Form removed for automated flow
    // (Admin updates coins in Firestore -> Real-time listener detects change -> UI auto-closes)

    document.getElementById('tiktok-video-url')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            window.fetchTikTokVideo();
        }
    });

    // Order Form (Updated for File Upload & New Pricing)
    const orderForm = document.getElementById('order-form');
    if (orderForm) {
        orderForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            if (blockIfUpgradeMaintenance()) return;

            if (window.__minClientVersion != null && isClientOlderThan(APP_CLIENT_VERSION, window.__minClientVersion)) {
                showToast(t('modals.client_outdated'));
                return;
            }

            if (!currentUser) {
                promptGoogleSignIn();
                showToast(t('common.toast_login_required'));
                return;
            }

            const selectedMinCost = localizedModel(getSelectedModelKey())?.cost ?? MODELS.ad10.cost;
            if ((Number(window.__currentUserData?.coins) || 0) < selectedMinCost) {
                window.niceConfirm({
                    title: t('modals.insufficient_coins_title'),
                    message: t('modals.insufficient_coins_msg'),
                    icon: '💰',
                    onConfirm: () => {
                        closeModal('order-modal');
                        if (window.openPricingModal) window.openPricingModal();
                    }
                });
                return;
            }

            const submitBtn = document.getElementById('order-submit-btn');
            const progressDiv = document.getElementById('upload-progress');
            if (!submitBtn || !progressDiv) {
                return showToast(t('common.error'));
            }

            try {
                const charFile = document.getElementById('file-char')?.files?.[0];
                let videoFile = document.getElementById('file-video')?.files?.[0];
                const templateUrl = document.getElementById('selected-template-url')?.value || '';
                const tiktokUrl = document.getElementById('tiktok-video-url')?.value?.trim() || '';
                const modelKeySelected = getSelectedModelKey();
                const serviceType = document.querySelector('input[name="service-type"]:checked')?.value || 'motion-to-char';
                let modelIdOverride = null;

                if (!charFile) {
                    const charZone = document.querySelector('#file-char')?.closest('.upload-zone');
                    if (charZone) {
                        document.querySelectorAll('#order-modal .modal-body, #order-modal .modal-content, #order-modal').forEach(el => el.scrollTo({ top: 0, behavior: 'smooth' }));
                        charZone.classList.add('highlight-pulse');
                        setTimeout(() => charZone.classList.remove('highlight-pulse'), 2000);
                    }
                    return showToast(t('modals.char_upload_required'));
                }

                if (window.currentVideoSource === 'library' && !templateUrl) {
                    return showToast(t('modals.video_upload_required'));
                }

                if (!videoFile && !templateUrl && tiktokUrl) {
                    if (!isTikTokPageUrl(tiktokUrl)) {
                        return showToast(t('modals.tiktok_url_invalid'));
                    }
                    const maxSec = getMaxVideoSecForOrder();
                    submitBtn.disabled = true;
                    showVideoTrimOverlay('modals.tiktok_fetch_on_submit');
                    try {
                        const result = await applyTikTokVideoFromUrl(tiktokUrl, {
                            onProgress: (phase, params) => {
                                if (phase === 'loading_ffmpeg') {
                                    updateVideoTrimOverlay('modals.video_trim_loading');
                                } else if (phase === 'trimming') {
                                    updateVideoTrimOverlay('modals.video_trimming', params || { sec: maxSec });
                                } else if (phase === 'fetching') {
                                    updateVideoTrimOverlay('modals.tiktok_fetch_on_submit');
                                }
                            }
                        });
                        videoFile = result.file;
                    } catch (tiktokErr) {
                        console.error('[TikTok] auto fetch on submit:', tiktokErr);
                        hideVideoTrimOverlay();
                        submitBtn.disabled = false;
                        updateFirstOrderUI();
                        showToast(tiktokErr.code ? tiktokErrorMessage(tiktokErr.code) : (tiktokErr.message || t('modals.tiktok_fetch_failed')));
                        return;
                    }
                }

                if (window.currentVideoSource === 'upload' && !videoFile) {
                    return showToast(t('modals.video_upload_required'));
                }

                const maxSec = getMaxVideoSecForOrder();
                const useLibrary = window.currentVideoSource === 'library' && !!templateUrl;
                let refDurationSec = null;
                if (videoFile) {
                    refDurationSec = await getVideoDurationSeconds(videoFile);
                } else if (useLibrary) {
                    try {
                        refDurationSec = await getVideoDurationFromUrl(templateUrl);
                    } catch (_) {
                        refDurationSec = null;
                    }
                }
                // Block nếu video quá dài — không trim nữa
                if ((videoFile || useLibrary) && refDurationSec != null && refDurationSec > 30.15) {
                    alert(t('modals.video_too_long', { sec: 30 }));
                    submitBtn.disabled = false;
                    return;
                }
                const needsTrim = false; // Đã bỏ trim FE
                if (needsTrim) {
                    submitBtn.disabled = true;
                    const trimMsgKey = prefersServerSideTrim()
                        ? 'modals.video_server_trim_pending'
                        : 'modals.video_trim_title';
                    showVideoTrimOverlay(trimMsgKey, { sec: maxSec });
                    try {
                        const prepared = await prepareReferenceVideoForSubmit({
                            videoFile,
                            templateUrl,
                            useLibrary,
                            maxSec,
                            onProgress: buildTrimProgressHandler(maxSec)
                        });
                        videoFile = prepared.file;
                        setVideoFileInput(videoFile);
                        if (prepared.fromLibrary || useLibrary) {
                            window.currentVideoSource = 'upload';
                            const templateInput = document.getElementById('selected-template-url');
                            if (templateInput) templateInput.value = '';
                        }
                        if (prepared.serverTrimPending) {
                            showToast(t('modals.video_server_trim_mobile', { sec: maxSec }));
                        }
                    } catch (trimErr) {
                        console.error('[VideoTrim] submit failed:', trimErr);
                        resetOrderSubmitUi(submitBtn, progressDiv);
                        showToast(trimErr.code ? tiktokErrorMessage(trimErr.code) : (trimErr.message || t('modals.tiktok_trim_failed')));
                        return;
                    }
                }

                // Model thường: auto select Aidancing id by uploaded video duration
                // (Đã chuyển giao cho VPS backend site_bot.py tự động phân phối 159/160)

                // Kiểm tra lại lần cuối trước khi upload
                if (charFile.size > 10 * 1024 * 1024) {
                    resetOrderSubmitUi(submitBtn, progressDiv);
                    return showToast(t('modals.char_note'));
                }
                if (window.currentVideoSource === 'upload' && videoFile && videoFile.size > MAX_VIDEO_FILE_BYTES) {
                    resetOrderSubmitUi(submitBtn, progressDiv);
                    return showToast(t('modals.video_size_limit'));
                }

                submitBtn.disabled = true;
                showVideoTrimOverlay('modals.order_uploading_char');

                // Show loading
                const mainTextInitial = submitBtn.querySelector('[data-i18n="hero.cta_create"]');
                if (mainTextInitial) mainTextInitial.innerText = t('common.loading');
                progressDiv.style.display = 'block';

                // 1. Check coins first (Supabase fresh profile)
                const userDataPre = await window.nhayApi.getUserProfile(currentUser.uid);
                if (!userDataPre) throw t('common.error');

                const modelKey = modelKeySelected;
                const baseModel = localizedModel(modelKey) || localizedModel(DEFAULT_MODEL_KEY);
                let model = { ...baseModel };
                if (modelIdOverride) {
                    model.modelId = modelIdOverride;
                }

                if ((userDataPre.coins || 0) < model.cost) {
                    throw t('modals.insufficient_coins_title');
                }

                hideVideoTrimOverlay();

                // 1b. Show Queue/Wait Time Confirmation
                const minWait = Math.floor(Math.random() * (15 - 10 + 1)) + 10; // 10-15
                const maxWait = Math.floor(Math.random() * (25 - 20 + 1)) + 20; // 20-25

                window.niceConfirm({
                    title: t('modals.confirm_order_title'),
                    message: t('modals.confirm_order_msg', { min: minWait, max: maxWait, cost: model.cost }),
                    icon: "⏳",
                    onConfirm: async () => {
                        try {
                            console.log("Confirm Clicked - Starting process");
                            showVideoTrimOverlay('modals.order_uploading_char');

                            const mainText = submitBtn.querySelector('[data-i18n="hero.cta_create"]');
                            if (mainText) mainText.innerText = t('modals.uploading');

                            submitBtn.disabled = true;
                            progressDiv.style.display = 'block';

                            console.log("📤 Đang tải ảnh nhân vật...");
                            const charUrl = await uploadFile(charFile, "characters");

                            let videoUrl = "";
                            if (window.currentVideoSource === 'library') {
                                videoUrl = document.getElementById('selected-template-url').value;
                                if (!videoUrl) throw new Error(t('modals.template_required'));
                                console.log("🔗 Sử dụng video mẫu từ thư viện:", videoUrl);
                            } else {
                                updateVideoTrimOverlay('modals.order_uploading_video');
                                console.log("📤 Đang tải video tham chiếu...");
                                videoUrl = await uploadFile(videoFile, "motions");
                            }

                            updateVideoTrimOverlay('modals.order_creating');

                            const userDataLive = await window.nhayApi.getUserProfile(currentUser.uid);
                            if (!userDataLive) throw t('common.error');
                            let orderModel = { ...(localizedModel(modelKeySelected) || localizedModel(DEFAULT_MODEL_KEY)) };
                            const isDailyPromo = false;
                            if (modelIdOverride) {
                                orderModel.modelId = modelIdOverride;
                            }
                            const finalCost = orderModel.cost;
                            const aspectRatioEl = document.querySelector('input[name="aspect-ratio"]:checked');
                            const aspectRatio = aspectRatioEl ? aspectRatioEl.value : '16:9';

                            const orderPayload = {
                                packageName: orderModel.name,
                                modelId: String(orderModel.modelId || ''),
                                serviceType: serviceType,
                                serviceLabel: SERVICE_TYPE_MAP()[serviceType] || serviceType,
                                characterImageLink: charUrl,
                                referenceVideoLink: videoUrl,
                                aspectRatio: aspectRatio,
                                clientVersion: APP_CLIENT_VERSION,
                                referer: 'web',
                            };
                            if (orderModel.renderProvider) orderPayload.renderProvider = orderModel.renderProvider;
                            if (orderModel.vaeDurationSec) orderPayload.vaeDurationSec = orderModel.vaeDurationSec;
                            if (orderModel.maxVideoSec) orderPayload.maxVideoSec = orderModel.maxVideoSec;
                            if (orderModel.vaeResolution) orderPayload.vaeResolution = orderModel.vaeResolution;

                            let orderId = '';
                            let remainingCoins = userDataLive.coins;
                            try {
                                const rpcOut = await window.nhayApi.createOrderAtomic(
                                    orderPayload,
                                    finalCost,
                                    isDailyPromo,
                                    isDailyPromo ? getVnDateString() : null,
                                    DAILY_PROMO_PER_DAY,
                                    DAILY_PROMO_MAX_TOTAL
                                );
                                orderId = rpcOut?.order_id || '';
                                remainingCoins = rpcOut?.remaining_coins ?? remainingCoins;
                            } catch (rpcErr) {
                                const msg = String(rpcErr?.message || rpcErr || '');
                                if (msg.includes('INSUFFICIENT_COINS')) throw t('modals.insufficient_coins_title');
                                if (msg.includes('PROMO_QUOTA_EXCEEDED')) throw t('modals.promo1coin_daily_limit');
                                throw rpcErr;
                            }

                            showToast(t('common.toast_order_created'));
                            closeModal('order-modal');
                            
                            const serviceLabelPixel = SERVICE_TYPE_MAP()[serviceType] || serviceType;
                            // TikTok Pixel: PlaceAnOrder
                            if (typeof ttq !== 'undefined') {
                                ttq.track('PlaceAnOrder', {
                                    value: model.cost * 1000,
                                    currency: 'VND',
                                    content_name: serviceLabelPixel,
                                    content_id: orderId
                                });
                            }

                            trackMetaEvent('Lead', {
                                value: model.cost * 1000,
                                currency: 'VND',
                                content_name: serviceLabelPixel,
                                content_ids: [orderId],
                                content_category: 'ai_video_order'
                            });

                            // Firebase Analytics: generate_lead
                            logFirebaseEvent('generate_lead', {
                                value: model.cost * 1000,
                                currency: 'VND',
                                content_name: serviceLabelPixel
                            });

                            orderCount++;
                            updateFirstOrderUI();

                            document.getElementById('order-form').reset();
                            selectDefaultModel(DEFAULT_MODEL_KEY);
                            ['preview-char-container', 'preview-video-container', 'preview-library-video-container', 'preview-tiktok-video-container'].forEach((id) => {
                                const el = document.getElementById(id);
                                if (el) {
                                    el.innerHTML = '';
                                    syncUploadZonePreviewState(el);
                                }
                            });
                            clearLibraryTemplateSelection();
                            showDashboard();
                            const serviceLabel = SERVICE_TYPE_MAP()[serviceType] || serviceType;
                            const customerName = escapeHTML(currentUser.displayName || userDisplayLabel(currentUser));
                            const customerEmail = escapeHTML(currentUser.email || '—');
                            const msg = `🚀 <b>ĐƠN HÀNG MỚI: ${serviceLabel.toUpperCase()}</b>\n\n` +
                                `🆔 Mã đơn: #${orderId}\n` +
                                `👤 Khách: ${customerName}\n` +
                                `📧 Email: ${customerEmail}\n` +
                                `🔧 Dịch vụ: <b>${serviceLabel}</b>\n` +
                                `📦 Gói: ${model.name}\n` +
                                `💰 Chi phí: ${model.cost} Coin\n` +
                                `💳 Coin còn lại: <b>${remainingCoins}</b> Coin\n` +
                                `🖼 <a href="${charUrl}">Xem ảnh nhân vật</a>\n` +
                                `📹 <a href="${videoUrl}">Xem video tham chiếu</a>`;
                            sendTelegramMessage(msg);
                            hideVideoTrimOverlay();
                        } catch (err) {
                            console.error("Order Creation Error:", err);
                            showToast(t('common.error') + ": " + (err.message || err));
                        } finally {
                            hideVideoTrimOverlay();
                            submitBtn.disabled = false;
                            const mainText = submitBtn.querySelector('[data-i18n="hero.cta_create"]');
                            if (mainText) mainText.innerText = t('hero.cta_create');
                            updateFirstOrderUI();
                            progressDiv.style.display = 'none';
                        }
                    }
                });
                return; // Wait for confirmation callback
            } catch (error) {
                hideVideoTrimOverlay();
                console.error(error);
                if (error === t('modals.insufficient_coins_title')) {
                    window.niceConfirm({
                        title: t('modals.insufficient_coins_title'),
                        message: t('modals.insufficient_coins_msg'),
                        icon: "💰",
                        onConfirm: () => {
                            closeModal('order-modal');
                            if (window.openPricingModal) window.openPricingModal();
                        }
                    });
                } else {
                    const errMsg = typeof error === 'string' ? error : (error?.message || String(error));
                    showToast(t('common.error') + ": " + errMsg);
                }
            } finally {
                submitBtn.disabled = false;
                const mainTextOuter = submitBtn.querySelector('[data-i18n="hero.cta_create"]');
                if (mainTextOuter) mainTextOuter.innerText = t('hero.cta_create');
                updateFirstOrderUI();
                progressDiv.style.display = 'none';
            }
        });
    }
}

// --- Data Loading (Real-time) ---
// [TỐI ƯU] Tách subscribe & render. Subscribe chỉ chạy 1 lần đầu (cache vào FB_CACHE.myOrders).
// Khi đổi ngôn ngữ hoặc cần re-render -> chỉ gọi renderMyOrders() (KHÔNG re-fetch / re-subscribe).
function loadMyOrders() {
    if (!currentUser) return;

    // Đã có listener đang sống -> chỉ re-render từ cache, không re-subscribe
    if (fbHas('myOrders')) {
        renderMyOrders();
        return;
    }

    const grid = document.getElementById('my-orders-grid');

    if (grid) {
        grid.innerHTML = Array(4).fill(0).map(() => `
            <div class="order-card skeleton-card">
                <div class="skeleton" style="width:100%; aspect-ratio: 16/9; border-radius:12px;"></div>
                <div style="padding: 1rem;">
                    <div class="skeleton" style="width:60%; height:16px; margin-bottom:8px;"></div>
                    <div class="skeleton" style="width:40%; height:12px;"></div>
                </div>
            </div>
        `).join('');
    }

    fbSub('myOrders', window.nhayApi.subscribeMyOrders(currentUser.uid, (orders, changes) => {
        (changes || []).forEach((change) => {
            if (change.type === "modified" && change.doc) {
                const data = change.doc;
                const orderId = String(data.id || '').slice(-6).toUpperCase();
                const statusVN = STATUS_MAP()[data.status] || data.status;
                if (data.status === 'completed') {
                    showToast(t('notifications.order_completed', { id: orderId }));
                } else {
                    showToast(t('notifications.order_status_changed', { id: orderId, status: statusVN }));
                }
            }
        });

        FB_CACHE.myOrders = orders || [];
        orderCount = FB_CACHE.myOrders.length;
        const promo = getDailyPromoStatus(FB_CACHE.myOrders, FB_CACHE.userProfile);
        dailyPromoRemaining = promo.remainingToday;
        updateFirstOrderUI();
        renderMyOrders();
    }));
}

/** Nhãn dịch vụ trên thẻ đơn — không lộ engine (VAE/weavy/XiaoYang…). */
function userFacingServiceLabel(order) {
    const raw = (order && (order.serviceLabel || order.packageName)) || '';
    if (!raw) return '';
    return String(raw)
        .replace(/\s*[·•|]\s*VAE\b.*$/i, '')
        .replace(/\s*[·•|]\s*weavy[\w-]*/gi, '')
        .replace(/\bVideoAiEasy\b/gi, '')
        .replace(/\bXiaoYang\b/gi, '')
        .replace(/\bAidancing\b/gi, '')
        .replace(/\s{2,}/g, ' ')
        .replace(/\s*[·•|]\s*$/g, '')
        .trim();
}

/** Ghi chú đơn hiển thị cho khách — không lộ engine render (Aidancing/XiaoYang). */
function userFacingOrderNote(order) {
    const raw = (order && order.systemNote) || '';
    if (!raw) return '';
    return raw
        .replace(/\bXiaoYang\b/gi, 'hệ thống')
        .replace(/\bAidancing\b/gi, 'hệ thống')
        .replace(/\baidancing\.net\b/gi, 'hệ thống')
        .replace(/\bxiaoyang\.online\b/gi, 'hệ thống');
}

function buildOrderCardHtml(d) {
    const orderId = d.id.substring(d.id.length - 6).toUpperCase();
    const createdDateObj = safeToDate(d.createdAt);
    const date = createdDateObj ? createdDateObj.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : '...';
    const statusVN = STATUS_MAP()[d.status] || d.status;
    const isNew = createdDateObj && (Date.now() - createdDateObj.getTime() < 5 * 60 * 1000);
    const isCompleted = d.status === 'completed' || d.status === 'done';
    const finalResultLink = d.resultLink;
    const isPendingLong = d.status === 'pending' && createdDateObj && (Date.now() - createdDateObj.getTime() > 10 * 60 * 1000);
    const delayNote = isPendingLong ? `<div class="order-delay-note">${t('dashboard.delay_note')}</div>` : '';
    const safeResultLink = finalResultLink ? finalResultLink.replace(/'/g, "\\'") : '';

    return `
        <div class="order-card ${isNew ? 'new-order-highlight' : ''}" onclick="${isCompleted && finalResultLink ? `window.playOrderVideo(event, '${safeResultLink}')` : `window.openUserOrderDetail('${d.id}')`}">
            <div class="order-thumb-wrapper">
                <img src="${escapeHTML(d.characterImageLink || '')}" class="order-thumb" alt="">
                ${isCompleted && finalResultLink ? `
                    <div class="play-button-overlay">
                        <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                    </div>
                ` : ''}
                <div class="order-status-overlay">
                    <span class="status-badge status-${escapeHTML(d.status || 'pending')}">${escapeHTML(statusVN)}</span>
                </div>
                ${isNew ? '<span class="new-badge-float">NEW</span>' : ''}
            </div>
            <div class="order-info">
                <div class="order-id-row">
                    <span class="order-id-text">#${escapeHTML(orderId)}</span>
                    <span class="order-date-text">${escapeHTML(date)}</span>
                </div>
                <div class="order-type-text">${escapeHTML(userFacingServiceLabel(d))}</div>
                ${delayNote}
                ${userFacingOrderNote(d) ? `<div class="order-system-note">💬 ${escapeHTML(userFacingOrderNote(d))}</div>` : ''}
                <div class="order-footer">
                    <div class="order-cost-tag">
                        <svg style="width: 12px; height: 12px;" viewBox="0 0 24 24" fill="none">
                            <path d="M12 2L20.66 7V17L12 22L3.34 17V7L12 2Z" fill="url(#coin-gradient)" fill-opacity="0.2" stroke="url(#coin-gradient)" stroke-width="2"/>
                            <path d="M12 6L17.2 9V15L12 18L6.8 15V9L12 6Z" fill="url(#coin-gradient)"/>
                        </svg>
                        <span>${Number(d.costCoins) || 0}</span>
                    </div>
                    <div style="display: flex; gap: 8px; align-items: center;">
                        ${isCompleted && finalResultLink ? `
                            <button type="button" class="order-download-btn" data-url="${escapeHTML(finalResultLink)}" data-name="${escapeHTML(`motionai_video_${orderId}.mp4`)}" data-mime="video/mp4" onclick="window.downloadMediaFromEl(event, this)">
                                ${t('dashboard.download_btn')}
                            </button>
                        ` : ''}
                        <button class="order-view-btn" onclick="event.stopPropagation(); window.openUserOrderDetail('${escapeHTML(d.id)}')">${t('dashboard.action_view_details')}</button>
                    </div>
                </div>
            </div>
        </div>
    `;
}

let _myOrdersLimit = 8;

window.loadMoreMyOrders = () => {
    _myOrdersLimit += 8;
    renderMyOrders();
};

function renderMyOrders() {
    const grid = document.getElementById('my-orders-grid');
    const countText = document.getElementById('orders-count-text');
    if (!grid) return;

    const docs = FB_CACHE.myOrders || [];
    try {
        window.dispatchEvent(new CustomEvent('nhay:orders-updated', { detail: { orders: docs } }));
    } catch (_) {}

    if (docs.length === 0) {
        grid.innerHTML = `<div style="grid-column: 1/-1; text-align:center; opacity: 0.5; padding: 4rem 2rem; background: rgba(255,255,255,0.02); border-radius: 16px; border: 1px dashed var(--glass-border);">
            <div style="font-size: 3rem; margin-bottom: 1rem;">🎬</div>
            <div>${t('status.no_orders')}</div>
        </div>`;
        if (countText) countText.innerText = '';
        let btnContainer = document.getElementById('my-orders-load-more');
        if (btnContainer) btnContainer.innerHTML = '';
        return;
    }

    const sortedDocs = [...docs].sort((a, b) => {
        const timeA = a.createdAt?.seconds || 0;
        const timeB = b.createdAt?.seconds || 0;
        return timeB - timeA;
    });

    if (countText) countText.innerText = `${sortedDocs.length} Videos`;

    const visibleDocs = sortedDocs.slice(0, _myOrdersLimit);

    grid.innerHTML = visibleDocs.map((d) => buildOrderCardHtml(d)).join('');

    // Load More Button
    let btnContainer = document.getElementById('my-orders-load-more');
    if (!btnContainer) {
        btnContainer = document.createElement('div');
        btnContainer.id = 'my-orders-load-more';
        btnContainer.style.cssText = 'grid-column: 1 / -1; text-align: center; margin-top: 1.5rem;';
        grid.parentNode.appendChild(btnContainer);
    }

    if (sortedDocs.length > _myOrdersLimit) {
        btnContainer.innerHTML = `<button class="use-trend-btn" style="padding: 0.75rem 2.5rem; font-size: 0.95rem; border-radius: 24px; cursor: pointer;" onclick="window.loadMoreMyOrders()">${t('dashboard.load_more_orders')} (${visibleDocs.length}/${sortedDocs.length})</button>`;
    } else if (sortedDocs.length > 8) {
        btnContainer.innerHTML = `<div style="opacity: 0.5; font-size: 0.85rem; padding: 0.5rem;">${t('dashboard.all_orders_loaded')} (${sortedDocs.length})</div>`;
    } else {
        btnContainer.innerHTML = '';
    }
}


// [TỐI ƯU] Tách subscribe & render. Subscribe 1 lần, re-render miễn phí khi đổi ngôn ngữ.
function loadMyTopups() {
    if (!currentUser) return;

    if (fbHas('myTopups')) {
        renderMyTopups();
        window.updateInlineTopupBtnVisibility();
        return;
    }

    const list = document.getElementById('my-topups-list');
    if (list) {
        list.innerHTML = Array(3).fill(0).map(() => `
            <tr>
                <td><div class="skeleton" style="width:100px; height:16px;"></div></td>
                <td><div class="skeleton" style="width:60px; height:16px;"></div></td>
                <td><div class="skeleton" style="width:40px; height:16px;"></div></td>
                <td><div class="skeleton" style="width:80px; height:20px; border-radius:10px;"></div></td>
                <td><div class="skeleton" style="width:100px; height:12px;"></div></td>
            </tr>
        `).join('');
    }

    fbSub('myTopups', window.nhayApi.subscribeMyTopups(currentUser.uid, (rows, changes) => {
        (changes || []).forEach((change) => {
            if (change.type === "modified" && change.doc) {
                const data = change.doc;
                if (data.status === 'approved') {
                    showToast(t('notifications.topup_approved', { pkg: data.packageName }));
                } else if (data.status === 'rejected') {
                    showToast(t('notifications.topup_rejected', { pkg: data.packageName }));
                }
            }
        });
        FB_CACHE.myTopups = rows || [];
        renderMyTopups();
        window.updateInlineTopupBtnVisibility();
    }));
}

function renderMyTopups() {
    const list = document.getElementById('my-topups-list');
    if (!list) return;

    const docs = FB_CACHE.myTopups || [];
    if (docs.length === 0) {
        list.innerHTML = `<tr><td colspan="5" style="text-align:center; opacity: 0.5; padding: 2rem;">${t('status.no_topups')}</td></tr>`;
        return;
    }

    const sortedDocs = [...docs].sort((a, b) => {
        const dateA = safeToDate(a.createdAt);
        const dateB = safeToDate(b.createdAt);
        const timeA = dateA ? dateA.getTime() : 0;
        const timeB = dateB ? dateB.getTime() : 0;
        return timeB - timeA;
    });

    list.innerHTML = sortedDocs.map(d => {
        const createdDateObj = safeToDate(d.createdAt);
        const date = createdDateObj ? createdDateObj.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }) : '...';
        const statusVN = STATUS_MAP()[d.status] || d.status;
        return `
            <tr>
                <td>${d.packageName}</td>
                <td>${d.amount ? d.amount.toLocaleString() : 0}đ</td>
                <td>${d.coins}</td>
                <td><span class="status-badge status-${d.status}">${statusVN}</span></td>
                <td>${date}</td>
            </tr>
        `;
    }).join('');
}

window.saveQRImage = () => {
    const qrImg = document.getElementById('qr-code-img');
    if (!qrImg || !qrImg.src) return;

    // Create a temporary link
    const a = document.createElement('a');
    a.href = qrImg.src;
    a.download = `MotionAI_QR_${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast(t('payment.toast_qr_saved'));
};

window.saveQRImage = window.saveQRImage;

window.viewFullImage = (url) => {
    const modal = document.getElementById('image-viewer-modal');
    const img = document.getElementById('full-res-image');
    if (!modal || !img) return;
    img.src = url;
    modal.style.display = 'flex';
};

// --- Maintenance (nightly + one-time upgrade 03/06/2026 20:30–22:30 VN) ---
const UPGRADE_MAINTENANCE = {
    date: { y: 2026, m: 6, d: 3 },
    startMin: 20 * 60 + 30,
    endMin: 22 * 60 + 30,
};

function getVietnamDateParts(date = new Date()) {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Ho_Chi_Minh',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
    }).formatToParts(date);
    const get = (type) => parts.find((p) => p.type === type)?.value || '0';
    const hour = +get('hour');
    const minute = +get('minute');
    return {
        year: +get('year'),
        month: +get('month'),
        day: +get('day'),
        hour,
        minute,
        totalMinutes: hour * 60 + minute,
    };
}

function isUpgradeMaintenanceDay(vp) {
    const d = UPGRADE_MAINTENANCE.date;
    return vp.year === d.y && vp.month === d.m && vp.day === d.d;
}

function isUpgradeMaintenanceActive(vp = getVietnamDateParts()) {
    return isUpgradeMaintenanceDay(vp)
        && vp.totalMinutes >= UPGRADE_MAINTENANCE.startMin
        && vp.totalMinutes < UPGRADE_MAINTENANCE.endMin;
}

function isUpgradeMaintenanceNotice(vp = getVietnamDateParts()) {
    return isUpgradeMaintenanceDay(vp)
        && vp.totalMinutes < UPGRADE_MAINTENANCE.endMin
        && !isUpgradeMaintenanceActive(vp);
}

window.isUpgradeMaintenanceBlocked = () => isUpgradeMaintenanceActive();

function blockIfUpgradeMaintenance() {
    if (!window.isUpgradeMaintenanceBlocked()) return false;
    showToast(typeof t === 'function' ? t('dashboard.maintenance_upgrade_block_msg') : 'Hệ thống đang bảo trì nâng cấp. Vui lòng quay lại sau 22:30.');
    return true;
}

function checkMaintenance() {
    const vp = getVietnamDateParts();
    const totalMinutes = vp.totalMinutes;

    // Nightly maintenance from 00:30 to 07:00
    const maintenanceStart = 0 * 60 + 30;
    const maintenanceEnd = 7 * 60;
    const isNightlyMaintenance = totalMinutes >= maintenanceStart && totalMinutes < maintenanceEnd;

    const banner = document.getElementById('maintenance-banner');
    if (banner) {
        banner.style.display = isNightlyMaintenance ? 'flex' : 'none';
    }

    const notice = document.getElementById('upgrade-maintenance-notice');
    if (notice) {
        notice.hidden = !isUpgradeMaintenanceNotice(vp);
    }

    const blockModal = document.getElementById('upgrade-maintenance-block');
    if (blockModal) {
        const active = isUpgradeMaintenanceActive(vp);
        blockModal.hidden = !active;
        document.body.classList.toggle('upgrade-maintenance-locked', active);
        if (active) {
            document.querySelectorAll('.modal-overlay, .auth-modal-overlay').forEach((el) => {
                el.style.display = 'none';
            });
        }
    }
}

// Check every 30s so popup/block activates on time
setInterval(checkMaintenance, 30000);

// --- Admin Dashboard Logic (Quản lý tập trung tại aquaai.vn/admin?app=nhay) ---
function loadAdminPanel() {
    window.open('https://aquaai.vn/admin?app=nhay', '_blank', 'noopener');
}
window.switchAdminTab = () => loadAdminPanel();

window.openUserOrderDetail = async (orderId) => {
    const d = await window.nhayApi.getOrderById(orderId);
    if (!d) return;
    const shortId = String(d.id || orderId).slice(-6).toUpperCase();
    const statusLabel = STATUS_MAP()[d.status] || d.status;

    // Timeline Steps logic
    const steps = ['pending', 'processing', 'completed'];
    const currentStepIdx = steps.indexOf(d.status) === -1 ? 0 : steps.indexOf(d.status);

    const timelineHtml = `
        <div class="status-timeline">
            <div class="timeline-step ${currentStepIdx >= 0 ? 'active' : ''}">
                <div class="step-dot">1</div>
                <span class="step-label">${t('status.pending')}</span>
            </div>
            <div class="timeline-step ${currentStepIdx >= 1 ? 'active' : ''}">
                <div class="step-dot">2</div>
                <span class="step-label">${t('status.processing')}</span>
            </div>
            <div class="timeline-step ${currentStepIdx >= 2 ? 'active' : ''}">
                <div class="step-dot">3</div>
                <span class="step-label">${t('status.completed')}</span>
            </div>
        </div>
    `;

    const serviceLabel = SERVICE_TYPE_MAP()[d.serviceType] || d.serviceType;

    document.getElementById('user-order-info').innerHTML = `
        ${timelineHtml}
        <div class="admin-info-grid">
            <div class="info-item">
                <span class="info-label">${t('modals.order_id')}</span>
                <span class="info-value" style="font-family: monospace; font-weight: bold; color: var(--accent-primary);">#${shortId}</span>
            </div>
            <div class="info-item">
                <span class="info-label">${t('modals.order_status')}</span>
                <span class="info-value"><span class="status-badge status-${d.status}">${statusLabel}</span></span>
            </div>
            <div class="info-item">
                <span class="info-label">${t('modals.order_package')}</span>
                <span class="info-value">${d.packageName} (${serviceLabel})</span>
            </div>
            <div class="info-item">
                <span class="info-label">${t('modals.order_aspect')}</span>
                <span class="info-value">${d.aspectRatio || '16:9'}</span>
            </div>
            <div class="info-item">
                <span class="info-label">${t('modals.order_char_img')}</span>
                <div class="admin-preview-box" onclick="event.stopPropagation(); window.viewFullImage('${d.characterImageLink}')">
                    <img src="${d.characterImageLink}">
                    <div class="preview-overlay">${t('modals.preview_expand')}</div>
                </div>
            </div>
            <div class="info-item">
                <span class="info-label">${t('modals.order_ref_video')}</span>
                <div class="admin-preview-box" onclick="event.stopPropagation(); window.open('${d.referenceVideoLink}', '_blank')">
                    <video src="${d.referenceVideoLink}" muted loop onmouseover="this.play()" onmouseout="this.pause()"></video>
                    <div class="preview-overlay">${t('modals.preview_view')}</div>
                </div>
            </div>
            ${(() => {
            const finalResultLink = d.resultLink;
            if (!finalResultLink) return '';
            return `
                <div class="info-item" style="grid-column: span 2;">
                    <span class="info-label">${t('modals.order_result_video')}</span>
                    <div style="width: 100%; margin-top: 8px; border-radius: 8px; overflow: hidden; border: 1px solid rgba(255,255,255,0.1); background: #000; position: relative; display: flex; justify-content: center; align-items: center;">
                        <video controls playsinline preload="metadata" style="width: 100%; max-height: 360px; display: block; object-fit: contain;">
                            <source src="${finalResultLink}" type="video/mp4">
                            ${t('modals.video_not_supported')}
                        </video>
                    </div>
                    <button type="button" class="btn-primary" style="display:block; width:100%; text-align:center; padding: 12px; margin-top: 12px; font-weight: 600; border:none; cursor:pointer;" data-url="${escapeHTML(finalResultLink)}" data-name="${escapeHTML(`motionai_video_${shortId}.mp4`)}" data-mime="video/mp4" onclick="window.downloadMediaFromEl(event, this)">${t('modals.order_download')}</button>
                    <p style="font-size: 0.75rem; color: #ffde00; margin-top: 8px; text-align: center;">${t('modals.mobile_download_tip')}</p>
                    <p style="font-size: 0.75rem; color: var(--danger); margin-top: 4px; text-align: center;">${t('modals.order_expiry_warn')}</p>
                </div>
                `;
        })()}
            ${userFacingOrderNote(d) ? `
            <div class="info-item" style="grid-column: span 2;">
                <span class="info-label">${t('modals.order_system_note')}</span>
                <div class="glass-card" style="padding: 1rem; border: 1px solid rgba(255,255,255,0.1); background: rgba(255,255,255,0.02); border-radius: 8px; color: var(--text-dim); line-height: 1.5;">
                    ${escapeHTML(userFacingOrderNote(d))}
                </div>
            </div>
            ` : ''}
        </div>
    `;
    window.openModal('user-order-detail-modal');
};

window.handleAdminResultUpload = async () => {
    const fileInput = document.getElementById('admin-file-result');
    const file = fileInput.files[0];
    const statusDiv = document.getElementById('admin-upload-status');
    const btn = document.getElementById('btn-admin-upload');

    if (!file) return showToast(t('admin.upload_video'));

    try {
        btn.disabled = true;
        btn.innerText = t('admin.uploading');
        statusDiv.style.display = 'block';
        statusDiv.innerText = t('admin.upload_start');

        const uploadedUrl = await uploadFile(file, "results");

        document.getElementById('admin-result-link').value = uploadedUrl;
        statusDiv.innerHTML = `<span style="color: #27ae60;">${t('admin.upload_success')}</span>`;
        showToast(t('admin.toast_upload_success'));
    } catch (error) {
        console.error(error);
        statusDiv.innerHTML = `<span style="color: #c0392b;">❌ ${t('common.error')}: ${error.message}</span>`;
        showToast(t('admin.toast_upload_error'));
    } finally {
        btn.disabled = false;
        btn.innerText = t('admin.btn_upload');
    }
};

// --- Utilities ---
function escapeHTML(str) {
    if (!str) return "";
    return str.toString().replace(/[&<>"']/g, function (m) {
        return {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        }[m];
    });
}

function showToast(msg) {
    const toast = document.getElementById('toast');
    if (!toast) return alert(msg);
    toast.innerText = msg;
    toast.style.display = 'block';

    // Nếu là lỗi thì hiện lâu hơn (10 giây)
    const duration = (msg.includes('❌') || msg.includes('⚠️')) ? 10000 : 3000;

    if (window.toastTimeout) clearTimeout(window.toastTimeout);
    window.toastTimeout = setTimeout(() => {
        toast.style.display = 'none';
    }, duration);
}
window.showToast = showToast;

function scrollToPricing() {
    document.getElementById('pricing').scrollIntoView();
}

function scrollToHow() {
    document.getElementById('how-it-works').scrollIntoView();
}

window.scrollToPricing = scrollToPricing;
window.scrollToHow = scrollToHow;

// --- Analytics Helper (Meta Pixel & TikTok Pixel fire directly via trackMetaEvent / ttq) ---
function trackAnalyticsEvent(_eventName, _params = {}) {
    // No-op: Firebase Analytics removed; Meta Pixel & TikTok Pixel are unaffected.
}

async function sendTelegramMessage(text) {
    const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: TELEGRAM_CHAT_ID,
                text: text,
                parse_mode: 'HTML'
            })
        });
        const data = await response.json();
        if (!data.ok) {
            console.error("Telegram Error:", data);
        } else {
            console.log("Telegram Notify Sent.");
        }
    } catch (e) {
        console.error("Telegram Notify Error:", e);
    }
}

window.testTelegram = () => {
    const msg = `🔔 <b>TEST THÔNG BÁO TELEGRAM</b>\n\n✅ Kết nối thành công!\n🕒 Thời gian: ${new Date().toLocaleString('vi-VN')}`;
    sendTelegramMessage(msg);
    showToast(t('admin.toast_telegram_sent'));
};

// --- EmailJS Auto-Notification ---
async function sendCompletionEmail(orderId, orderData) {
    console.log("📧 Attempting to send completion email to:", orderData.userEmail);

    const shortOrderId = orderId.substring(orderId.length - 6).toUpperCase();
    const serviceLabel = SERVICE_TYPE_MAP()[orderData.serviceType] || orderData.serviceType;

    const templateParams = {
        user_name: orderData.userName || "Khách hàng",
        user_email: orderData.userEmail,
        order_id: shortOrderId,
        result_link: orderData.resultLink,
        service_label: serviceLabel
    };

    const payload = {
        service_id: EMAILJS_SERVICE_ID,
        template_id: EMAILJS_TEMPLATE_ID,
        user_id: EMAILJS_PUBLIC_KEY,
        template_params: templateParams
    };

    try {
        const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (response.ok) {
            console.log("✅ Email sent successfully via EmailJS!");
            showToast(t('admin.toast_email_sent'));
        } else {
            const errText = await response.text();
            console.error("❌ EmailJS error:", errText);
            showToast(t('admin.toast_email_failed', { msg: errText }));
        }
    } catch (error) {
        console.error("❌ Network error sending email:", error);
        showToast(t('admin.toast_email_network_error'));
    }
}

// ==========================================
// 4 Model AI & Payment (VietQR / Casso)
// ==========================================

export function renderAIModels() {
    const grid = document.getElementById('ai-models-grid');
    if (!grid) return;

    grid.innerHTML = AI_MODELS.map(model => {
        const title = t(model.titleKey);
        const desc = t(model.descKey);
        const createVideoText = t('models.create_video') || 'Tạo Video';

        return `
            <div class="ai-model-card glass-panel" id="model-${model.id}">
                <div class="ai-model-visual-composite">
                    <!-- Frame 1: Character Photo -->
                    <div class="composite-frame char-frame">
                        <img src="${model.demoChar}" alt="Character" loading="lazy">
                        <span class="frame-label">${t('models.frame_char')}</span>
                    </div>

                    <div class="composite-operator">+</div>

                    <!-- Frame 2: Motion Reference Video -->
                    <div class="composite-frame ref-frame">
                        <video src="${model.demoRef}" autoplay muted loop playsinline></video>
                        <span class="frame-label">${t('models.frame_ref')}</span>
                    </div>

                    <div class="composite-operator">=</div>

                    <!-- Frame 3: AI Video Result -->
                    <div class="composite-frame result-frame">
                        <video src="${model.demoResult}" autoplay muted loop playsinline></video>
                        <span class="frame-label color-accent">${t('models.frame_result')}</span>
                    </div>
                </div>

                <div class="ai-model-info">
                    <div class="ai-model-meta">
                        <span class="model-badge">${t('models.duration_badge')}</span>
                        <span class="cost-badge">${model.cost} ${t('common.coins_unit')}</span>
                    </div>
                    <h3 class="ai-model-title">${title}</h3>
                    <p class="ai-model-desc">${desc}</p>

                    <button class="btn-primary select-model-btn" onclick="window.createVideoWithModel('${model.id}')">
                        <svg class="nav-icon" style="stroke: white; width: 16px; height: 16px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                            <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"></path>
                        </svg>
                        <span>${createVideoText}</span>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}
window.renderAIModels = renderAIModels;

window.createVideoWithModel = (modelId) => {
    if (!currentUser) return login();

    // Lưu trữ Model ID đã chọn
    window.selectedAIModelId = modelId;
    const model = AI_MODELS.find(m => m.id === modelId);
    if (!model) return;

    // Tự động chuyển radio chọn Kiểu dịch vụ (service-type) tương ứng
    const serviceRadio = document.querySelector(`input[name="service-type"][value="${model.serviceType}"]`);
    if (serviceRadio) {
        serviceRadio.checked = true;
        serviceRadio.dispatchEvent(new Event('change'));
    }

    // Mở Order Modal
    window.openOrderModal();
};

// ==========================================
// Referral / Affiliate System
// ==========================================

const REFERRAL_COMMISSION_RATE = 0.10;
const REFERRAL_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I to avoid confusion
const REFERRAL_CODE_LENGTH = 8;
const VND_PER_COIN_FALLBACK = 2000; // gói Starter: 60.000đ / 30 coin

function computeReferralCommissionAmount(baseAmount, currency) {
    if (!baseAmount || baseAmount <= 0) return 0;
    if ((currency || 'VND').toUpperCase() === 'USD') {
        return Math.round(baseAmount * REFERRAL_COMMISSION_RATE * 100) / 100;
    }
    return Math.floor(baseAmount * REFERRAL_COMMISSION_RATE);
}

function getReferralMoneyFields(record) {
    const currency = (record.currency || 'VND').toUpperCase();
    let baseAmount = record.baseAmount;
    let commissionAmount = record.commissionAmount;

    // Bản ghi cũ chưa có tiền -> ước lượng từ coin (VND)
    if (commissionAmount == null && record.commissionCoins && currency !== 'USD') {
        commissionAmount = record.commissionCoins * VND_PER_COIN_FALLBACK;
        if (baseAmount == null && record.baseCoins) {
            baseAmount = record.baseCoins * VND_PER_COIN_FALLBACK;
        }
    }
    return { baseAmount, commissionAmount, currency };
}

function getReferrerDisplay(record) {
    if (!record) return { name: '—', email: '' };
    const id = record.referrerId;
    const cached = id && FB_CACHE.referrerProfiles ? FB_CACHE.referrerProfiles[id] : null;
    const name = (record.referrerName && record.referrerName !== 'N/A')
        ? record.referrerName
        : (cached?.referrerName || '');
    const email = record.referrerEmail || cached?.referrerEmail || '';
    const displayName = name || (email ? email.split('@')[0] : '') || (id ? `${id.slice(0, 10)}…` : '—');
    return { name: displayName, email };
}

function formatReferralMoney(amount, currency) {
    if (amount == null || amount === '' || isNaN(Number(amount))) return '—';
    const n = Number(amount);
    if ((currency || 'VND').toUpperCase() === 'USD') {
        return `$${n.toFixed(2)}`;
    }
    return `${Math.round(n).toLocaleString('vi-VN')}đ`;
}

function referralGatewayLabel(gateway) {
    if (gateway === 'casso') return t('referral.gateway_casso') || 'Casso (VietQR)';
    if (gateway === 'paypal') return t('referral.gateway_paypal') || 'PayPal';
    if (gateway === 'lemonsqueezy') return t('referral.gateway_lemon') || 'Lemon Squeezy';
    if (gateway === 'admin') return t('referral.gateway_admin') || 'Admin duyệt';
    return gateway || '—';
}

function generateReferralCode() {
    let out = '';
    const chars = REFERRAL_CODE_ALPHABET;
    for (let i = 0; i < REFERRAL_CODE_LENGTH; i++) {
        out += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return out;
}

async function ensureReferralCode(_uid) {
    return await window.nhayApi.ensureReferralCode(generateReferralCode);
}

async function openReferralPage() {
    if (!currentUser) {
        showToast(t('common.toast_login_required') || 'Vui lòng đăng nhập');
        return;
    }

    const linkInput = document.getElementById('referral-link-input');
    const codeDisplay = document.getElementById('referral-code-display');
    const listEl = document.getElementById('referral-earnings-list');
    const statInvited = document.getElementById('referral-stat-invited');
    const statEarned = document.getElementById('referral-stat-earned');
    const statEarnedCoins = document.getElementById('referral-stat-earned-coins');
    const statEarnedUsd = document.getElementById('referral-stat-earned-usd');
    const statTopups = document.getElementById('referral-stat-topups');

    if (linkInput) linkInput.value = t('common.loading') || 'Loading...';
    if (codeDisplay) codeDisplay.innerText = '...';

    try {
        const code = await ensureReferralCode(currentUser.uid);
        referralCurrentCode = code;
        const origin = window.location.origin;
        const link = `${origin}/?ref=${code}`;
        if (linkInput) linkInput.value = link;
        if (codeDisplay) codeDisplay.innerText = code;
    } catch (e) {
        console.error('[Referral] ensureReferralCode failed:', e);
        if (linkInput) linkInput.value = '';
        if (codeDisplay) codeDisplay.innerText = '—';
        showToast(t('common.error') + ': ' + (e.message || e));
        return;
    }

    fbSub('referralEarnings', window.nhayApi.subscribeReferralEarnings(currentUser.uid, (docs) => {
        if (!listEl) return;

        if (!docs || docs.length === 0) {
            listEl.innerHTML = `<tr><td colspan="5" style="text-align:center; opacity:0.5; padding:2rem;">${t('referral.empty')}</td></tr>`;
            if (statInvited) statInvited.innerText = '0';
            if (statEarned) statEarned.innerText = '0đ';
            if (statEarnedCoins) statEarnedCoins.innerText = '0 Coin';
            if (statEarnedUsd) statEarnedUsd.style.display = 'none';
            if (statTopups) statTopups.innerText = '0';
            return;
        }

        const rows = [];
        const uniqueFriends = new Set();
        let totalCommissionVnd = 0;
        let totalCommissionCoins = 0;
        let totalCommissionUsd = 0;
        let totalTopups = 0;

        docs.forEach((d) => {
            const money = getReferralMoneyFields(d);
            uniqueFriends.add(d.referredUserId);
            totalCommissionCoins += d.commissionCoins || 0;
            totalTopups += 1;
            if (money.currency === 'USD' && money.commissionAmount) {
                totalCommissionUsd += money.commissionAmount;
            } else if (money.commissionAmount) {
                totalCommissionVnd += money.commissionAmount;
            }

            const friendName = escapeHTML(d.referredUserName || t('common.guest'));
            const friendEmail = escapeHTML(d.referredUserEmail || '');
            const dateStr = safeToDate(d.createdAt) ? safeToDate(d.createdAt).toLocaleString(currentLang === 'en' ? 'en-US' : 'vi-VN') : '—';
            const gatewayLabel = referralGatewayLabel(d.gateway);
            const baseMoney = formatReferralMoney(money.baseAmount, money.currency);
            const commissionMoney = formatReferralMoney(money.commissionAmount, money.currency);

            rows.push(`
                <tr>
                    <td>${friendName}<br><small style="opacity:0.6;">${friendEmail}</small></td>
                    <td>
                        <div style="font-weight:600;">${baseMoney}</div>
                        <small style="opacity:0.55;">${d.baseCoins || 0} Coin</small>
                    </td>
                    <td style="color:#ffde00; font-weight:700;">
                        <div>${commissionMoney}</div>
                        <small style="opacity:0.75; font-weight:500;">+${d.commissionCoins || 0} Coin</small>
                    </td>
                    <td>${gatewayLabel}</td>
                    <td>${dateStr}</td>
                </tr>
            `);
        });

        listEl.innerHTML = rows.join('');
        if (statInvited) statInvited.innerText = String(uniqueFriends.size);
        if (statEarned) statEarned.innerText = totalCommissionVnd > 0 ? formatReferralMoney(totalCommissionVnd, 'VND') : '0đ';
        if (statEarnedCoins) statEarnedCoins.innerText = `+${totalCommissionCoins} Coin`;
        if (statEarnedUsd) {
            if (totalCommissionUsd > 0) {
                statEarnedUsd.style.display = 'block';
                statEarnedUsd.innerText = t('referral.stat_usd_extra', { amount: formatReferralMoney(totalCommissionUsd, 'USD') });
            } else {
                statEarnedUsd.style.display = 'none';
            }
        }
        if (statTopups) statTopups.innerText = String(totalTopups);
    }, (err) => {
        console.error('[Referral] earnings snapshot error:', err);
        if (listEl) listEl.innerHTML = `<tr><td colspan="5" style="text-align:center; color:#ff6b6b; padding:2rem;">${escapeHTML(err.message || t('common.load_error'))}</td></tr>`;
    }));
}
window.openReferralPage = openReferralPage;

window.copyReferralLink = () => {
    const input = document.getElementById('referral-link-input');
    if (!input || !input.value) return;
    try {
        input.select();
        input.setSelectionRange(0, 99999);
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(input.value);
        } else {
            document.execCommand('copy');
        }
        showToast(t('referral.copied') || 'Đã sao chép link!');
    } catch (e) {
        showToast(t('common.error') + ': ' + e.message);
    }
};

window.shareReferralTelegram = () => {
    const input = document.getElementById('referral-link-input');
    if (!input || !input.value) return;
    const msg = t('referral.share_msg') || 'Tham gia Nhay Cloud cùng mình - biến ảnh thành video AI cực chất!';
    const url = `https://t.me/share/url?url=${encodeURIComponent(input.value)}&text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
};

// --- Batch channel (modal on home) ---
const BATCH_CHANNEL_CRON_HOUR_DEFAULT = 3;
let _batchChannelPickerOrders = [];
let _batchChannelCfg = null;

function getBatchChannelConfigId() {
    return currentUser?.uid || '';
}

function resetBatchChannelForm({ keepDefaults = true } = {}) {
    const urlInput = document.getElementById('batch-channel-url');
    if (urlInput) urlInput.value = '';

    const templateInput = document.getElementById('batch-template-input');
    if (templateInput) templateInput.value = '';

    const preview = document.getElementById('batch-template-preview');
    const templateZone = document.getElementById('batch-template-zone');
    if (preview) preview.innerHTML = '';
    templateZone?.classList.remove('has-preview');

    const cronInput = document.getElementById('batch-cron-hour');
    if (cronInput) cronInput.value = String(BATCH_CHANNEL_CRON_HOUR_DEFAULT);

    const yesterdayInput = document.getElementById('batch-yesterday-count');
    if (yesterdayInput) yesterdayInput.value = '0';

    const box = document.getElementById('batch-daily-checkbox');
    if (box) box.checked = !!keepDefaults;

    syncBatchSourceModeUI('tiktok');
    renderBatchChannelOrderPicker(_batchChannelPickerOrders, []);
    _batchChannelCfg = null;
    renderBatchChannelStatus(null);
}

function applyBatchChannelConfigToForm(cfg) {
    const wasPending = _batchChannelWasPending;
    const pending = batchChannelRunNowPending(cfg);
    _batchChannelWasPending = pending;

    if (wasPending && !pending) {
        if (cfg?.lastRunStatus === 'failed') {
            const msg = batchChannelExplainRunMessage(cfg);
            showToast(t('build_channel.status_run_failed', { msg }));
        }
    }

    renderBatchChannelStatus(cfg);

    const urlInput = document.getElementById('batch-channel-url');
    if (urlInput) urlInput.value = cfg?.channelUrl || '';

    const cronInput = document.getElementById('batch-cron-hour');
    if (cronInput) {
        cronInput.value = String(
            cfg?.cronHour != null ? cfg.cronHour : BATCH_CHANNEL_CRON_HOUR_DEFAULT
        );
    }

    const yesterdayInput = document.getElementById('batch-yesterday-count');
    if (yesterdayInput) {
        yesterdayInput.value = String(
            cfg?.yesterdayVideoCount != null ? cfg.yesterdayVideoCount : 0
        );
    }

    syncBatchSourceModeUI(cfg?.sourceMode || 'tiktok');

    const preview = document.getElementById('batch-template-preview');
    const templateZone = document.getElementById('batch-template-zone');
    if (preview) {
        if (cfg?.templateImageUrl) {
            preview.innerHTML = `<img src="${escapeHTML(cfg.templateImageUrl)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:12px;">`;
            templateZone?.classList.add('has-preview');
        } else {
            preview.innerHTML = '';
            templateZone?.classList.remove('has-preview');
        }
    }

    renderBatchChannelOrderPicker(_batchChannelPickerOrders, cfg?.selectedOrderIds || []);
}

function parseTikTokUsername(raw) {
    const s = (raw || '').trim();
    if (!s) return '';
    if (s.startsWith('@')) return s.slice(1).split('/')[0];
    const m = s.match(/tiktok\.com\/@([^/?#]+)/i);
    if (m) return m[1];
    if (/^https?:\/\//i.test(s)) return '';
    return s.replace(/^@/, '').split('/')[0];
}

function getBatchChannelUrlError(channelUrl) {
    const s = (channelUrl || '').trim();
    if (!s) return 'need_channel';
    if (!parseTikTokUsername(s)) {
        return /^https?:\/\//i.test(s) ? 'invalid_channel' : 'need_channel';
    }
    return null;
}

function batchChannelExplainRunMessage(cfg) {
    const raw = (cfg?.lastRunMessage || '').trim();
    if (!raw) return '';
    const low = raw.toLowerCase();
    if (low.includes('invalid_channel') || low.includes('unique_id is invalid') || low.includes('tikwm')) {
        return t('build_channel.status_invalid_channel');
    }
    if (low.includes('link kênh không hợp lệ') || low.includes('không nhận diện được kênh')) {
        return raw;
    }
    return raw;
}

let _batchChannelWasPending = false;

function batchChannelRunNowPending(cfg) {
    if (!cfg?.runNowRequestedAt) return false;
    const req = cfg.runNowRequestedAt?.toMillis?.() ?? cfg.runNowRequestedAt?.seconds * 1000 ?? 0;
    const handled = cfg.runNowHandledAt?.toMillis?.() ?? cfg.runNowHandledAt?.seconds * 1000 ?? 0;
    return req > handled;
}

function getBatchSourceModeFromUI() {
    const orders = document.getElementById('batch-source-orders');
    return orders?.checked ? 'orders' : 'tiktok';
}

function getBatchYesterdayVideoCount() {
    const raw = parseInt(document.getElementById('batch-yesterday-count')?.value, 10);
    if (!Number.isFinite(raw) || raw <= 0) return 0;
    return Math.max(0, Math.min(50, raw));
}

function syncBatchSourceModeUI(mode) {
    const m = mode === 'orders' ? 'orders' : 'tiktok';
    const tiktokRadio = document.getElementById('batch-source-tiktok');
    const ordersRadio = document.getElementById('batch-source-orders');
    const tiktokWrap = document.getElementById('batch-channel-tiktok-wrap');
    const ordersWrap = document.getElementById('batch-channel-orders-wrap');
    if (tiktokRadio) tiktokRadio.checked = m === 'tiktok';
    if (ordersRadio) ordersRadio.checked = m === 'orders';
    if (tiktokWrap) tiktokWrap.style.display = m === 'tiktok' ? 'block' : 'none';
    if (ordersWrap) ordersWrap.style.display = m === 'orders' ? 'block' : 'none';
    document.querySelectorAll('.batch-source-tab').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-mode') === m);
    });
}

function getBatchSelectedOrderIds() {
    const wrap = document.getElementById('batch-channel-orders-pick');
    if (!wrap) return [];
    return [...wrap.querySelectorAll('input[type="checkbox"][data-order-id]:checked')]
        .map((el) => el.getAttribute('data-order-id'))
        .filter(Boolean);
}

function renderBatchChannelOrderPicker(orders, selectedIds = []) {
    const wrap = document.getElementById('batch-channel-orders-pick');
    if (!wrap) return;
    const selected = new Set(selectedIds || []);
    if (!orders.length) {
        wrap.innerHTML = `<div class="batch-empty-hint">${t('build_channel.orders_pick_empty')}</div>`;
        return;
    }
    wrap.innerHTML = orders.map((o) => {
        const id = o.id;
        const shortId = id.slice(-6).toUpperCase();
        const checked = selected.has(id) ? 'checked' : '';
        return `
        <label class="batch-order-pick-item">
            <input type="checkbox" data-order-id="${escapeHTML(id)}" ${checked}>
            <div class="batch-order-pick-thumb">
                ${o.characterImageLink ? `<img src="${escapeHTML(o.characterImageLink)}" alt="">` : ''}
            </div>
            <div class="batch-order-pick-meta">
                <div class="batch-order-pick-id">#${escapeHTML(shortId)}</div>
                <div class="batch-order-pick-user">${escapeHTML(o.userName || o.userEmail || t('common.guest'))}</div>
            </div>
            <span class="status-badge status-${escapeHTML(o.status || 'pending')}">${escapeHTML(STATUS_MAP()[o.status] || o.status || '')}</span>
        </label>`;
    }).join('');
}

function isBatchDailyChecked() {
    return !!document.getElementById('batch-daily-checkbox')?.checked;
}

function getBatchCronHour() {
    const raw = parseInt(document.getElementById('batch-cron-hour')?.value, 10);
    if (!Number.isFinite(raw)) return BATCH_CHANNEL_CRON_HOUR_DEFAULT;
    return Math.max(0, Math.min(23, raw));
}

function syncBatchDailyScheduleUI(cfg) {
    const wrap = document.getElementById('batch-cron-hour-wrap');
    const show = isBatchDailyChecked();
    if (wrap) wrap.style.display = show ? 'block' : 'none';
    updateBatchChannelMainButton(cfg ?? _batchChannelCfg);
}

async function persistBatchChannelCronHourOnly() {
    if (!currentUser || !_batchChannelCfg?.enabled) return;
    const configId = getBatchChannelConfigId();
    if (!configId) return;
    const cronHour = getBatchCronHour();
    try {
        await window.nhayApi.updateBatchChannelCronHour(configId, cronHour);
    } catch (e) {
        console.error('[BatchChannel] cron hour:', e);
    }
}

function updateBatchChannelMainButton(cfg) {
    const btn = document.getElementById('batch-channel-main-btn');
    if (!btn) return;
    btn.disabled = false;
    btn.classList.remove('btn-secondary');
    btn.classList.add('btn-primary');
    btn.style.background = '';
    btn.style.borderColor = '';

    if (batchChannelRunNowPending(cfg)) {
        btn.disabled = true;
        btn.textContent = t('build_channel.btn_running');
        return;
    }

    const daily = isBatchDailyChecked();
    if (daily && cfg?.enabled) {
        btn.textContent = t('build_channel.btn_stop');
        btn.classList.remove('btn-primary');
        btn.classList.add('btn-secondary');
        btn.style.background = '#c0392b';
        btn.style.borderColor = '#c0392b';
        return;
    }
    if (daily) {
        btn.textContent = t('build_channel.btn_schedule', { hour: getBatchCronHour() });
        return;
    }
    btn.textContent = t('build_channel.btn_run_now');
}

function syncBatchDailyCheckboxFromCfg(cfg) {
    const box = document.getElementById('batch-daily-checkbox');
    if (!box) return;
    box.checked = cfg != null ? !!cfg.enabled : true;
}

function batchChannelRunNowMode() {
    return getBatchSourceModeFromUI() === 'orders' ? 'orders' : 'full';
}

function batchChannelPerVideoCost() {
    return MODELS.ad10.cost;
}

async function ensureBatchChannelCoins(triggerRun) {
    if (!triggerRun || !currentUser) return true;
    const cost = batchChannelPerVideoCost();
    let coins = Number(FB_CACHE.userProfile?.coins);
    try {
        const prof = await window.nhayApi.getUserProfile(currentUser.uid);
        if (prof) {
            coins = Number(prof.coins);
        }
    } catch (e) {
        console.warn('[BatchChannel] coin check:', e);
    }
    if (!Number.isFinite(coins) || coins < cost) {
        showToast(t('build_channel.status_insufficient_coins', { cost }));
        return false;
    }
    return true;
}

async function persistBatchChannelConfig({ enable, triggerRun = false }) {
    if (!currentUser) {
        showToast(t('common.toast_login_required'));
        return false;
    }
    const configId = getBatchChannelConfigId();
    if (!configId) return false;
    const channelUrl = document.getElementById('batch-channel-url')?.value?.trim() || '';
    const username = parseTikTokUsername(channelUrl);
    const sourceMode = getBatchSourceModeFromUI();
    const selectedOrderIds = getBatchSelectedOrderIds();

    if (sourceMode === 'tiktok') {
        const channelErr = getBatchChannelUrlError(channelUrl);
        if (channelErr === 'invalid_channel') {
            showToast(t('build_channel.status_invalid_channel'));
            return false;
        }
        if (channelErr === 'need_channel' || !username) {
            showToast(t('build_channel.status_need_channel'));
            return false;
        }
    }
    if (sourceMode === 'orders' && !selectedOrderIds.length) {
        showToast(t('build_channel.status_need_orders'));
        return false;
    }
    if (!(await ensureBatchChannelCoins(triggerRun))) {
        return false;
    }

    let templateImageUrl = '';
    let existingStartedAt = null;
    try {
        const existing = await window.nhayApi.getBatchChannelConfig(configId);
        if (existing) {
            templateImageUrl = existing.templateImageUrl || '';
            existingStartedAt = existing.startedAt || null;
        }
    } catch (_) { /* ignore */ }

    const fileInput = document.getElementById('batch-template-input');
    const file = fileInput?.files?.[0];
    const needsTemplate = enable || triggerRun;
    if (needsTemplate && file) {
        try {
            templateImageUrl = await uploadFile(file, 'characters');
            const preview = document.getElementById('batch-template-preview');
            if (preview) {
                preview.innerHTML = `<img src="${escapeHTML(templateImageUrl)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:12px;">`;
                document.getElementById('batch-template-zone')?.classList.add('has-preview');
            }
        } catch (e) {
            console.error('[BatchChannel] upload template:', e);
            showToast(e.message || t('upload.error_network'));
            return false;
        }
    }
    if (needsTemplate && !templateImageUrl) {
        showToast(t('build_channel.status_need_template'));
        return false;
    }

    const payload = {
        enabled: triggerRun ? false : !!enable,
        channelUrl,
        channelUsername: username,
        templateImageUrl,
        sourceMode,
        cronHour: getBatchCronHour(),
        yesterdayVideoCount: getBatchYesterdayVideoCount(),
        wardrobeReplace: 'full',
        frameSec: 2.5,
        selectedOrderIds,
        createdBy: currentUser.uid,
        createdByEmail: currentUser.email || '',
        createdByName: currentUser.displayName || userDisplayLabel(currentUser),
        setStartedAt: Boolean(enable && !existingStartedAt),
        triggerRun: Boolean(triggerRun),
        runNowMode: batchChannelRunNowMode(),
    };

    try {
        await window.nhayApi.upsertBatchChannelConfig(configId, payload);
        if (fileInput) fileInput.value = '';
        if (triggerRun) {
            showToast(t('build_channel.status_run_now_queued'));
            closeModal('batch-channel-modal');
        } else if (enable) {
            showToast(t('build_channel.status_schedule_on', { hour: getBatchCronHour() }));
        } else {
            showToast(t('build_channel.status_schedule_off'));
        }
        return true;
    } catch (e) {
        console.error('[BatchChannel] save:', e);
        showToast(t('common.error_system', { msg: e.message || e.code || 'save' }));
        return false;
    }
}

window.handleBatchChannelMainAction = async () => {
    const cfg = _batchChannelCfg;
    if (batchChannelRunNowPending(cfg)) return;

    const daily = isBatchDailyChecked();
    if (daily && cfg?.enabled) {
        await persistBatchChannelConfig({ enable: false });
        return;
    }
    if (daily) {
        await persistBatchChannelConfig({ enable: true });
        return;
    }
    await persistBatchChannelConfig({ enable: false, triggerRun: true });
};

window.saveBatchChannelConfig = async (enable) => {
    await persistBatchChannelConfig({ enable: !!enable });
};

function renderBatchChannelStatus(cfg) {
    _batchChannelCfg = cfg;
    const el = document.getElementById('batch-channel-status');
    let html = '';
    let show = false;
    let isError = false;

    const channelUrl = cfg?.channelUrl || document.getElementById('batch-channel-url')?.value || '';
    const channelErr = getBatchChannelUrlError(channelUrl);

    if (cfg && batchChannelRunNowPending(cfg)) {
        html = t('build_channel.status_run_now_pending');
        show = true;
    } else if (channelErr === 'invalid_channel') {
        html = t('build_channel.status_invalid_channel');
        show = true;
        isError = true;
    } else if (cfg?.lastRunStatus === 'failed' && cfg?.lastRunMessage) {
        html = batchChannelExplainRunMessage(cfg);
        show = true;
        isError = true;
    } else if (cfg?.enabled) {
        const hour = cfg.cronHour != null ? Number(cfg.cronHour) : BATCH_CHANNEL_CRON_HOUR_DEFAULT;
        html = t('build_channel.status_on', { hour: Number.isFinite(hour) ? hour : BATCH_CHANNEL_CRON_HOUR_DEFAULT });
        if (cfg.lastRunMessage) html += ` — ${escapeHTML(cfg.lastRunMessage)}`;
        show = true;
    } else if (cfg?.lastRunMessage) {
        html = escapeHTML(batchChannelExplainRunMessage(cfg) || cfg.lastRunMessage);
        show = true;
        if (cfg.lastRunStatus === 'failed') isError = true;
    }

    if (el) {
        el.textContent = html;
        el.style.display = show ? '' : 'none';
        el.classList.toggle('batch-status-text--error', isError);
    }
    syncBatchDailyCheckboxFromCfg(cfg);
    syncBatchDailyScheduleUI(cfg);
}

async function loadBatchChannelPage() {
    if (!currentUser) return;
    const configId = getBatchChannelConfigId();
    if (!configId) return;

    if (!window.__batchSourceModeBound) {
        window.__batchSourceModeBound = true;
        document.getElementById('batch-source-tiktok')?.addEventListener('change', () => syncBatchSourceModeUI('tiktok'));
        document.getElementById('batch-source-orders')?.addEventListener('change', () => syncBatchSourceModeUI('orders'));
        document.querySelectorAll('.batch-source-tab').forEach((btn) => {
            btn.addEventListener('click', () => {
                const mode = btn.getAttribute('data-mode') || 'tiktok';
                syncBatchSourceModeUI(mode);
            });
        });
        const templateZone = document.getElementById('batch-template-zone');
        const templateInput = document.getElementById('batch-template-input');
        templateZone?.addEventListener('click', (e) => {
            if (e.target.closest('.preview-change-btn')) return;
            templateInput?.click();
        });
        templateInput?.addEventListener('change', () => {
            const file = templateInput.files?.[0];
            if (!file) return;
            const preview = document.getElementById('batch-template-preview');
            if (preview) {
                preview.innerHTML = `<img src="${URL.createObjectURL(file)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:12px;">`;
                templateZone?.classList.add('has-preview');
            }
        });
        document.getElementById('batch-daily-checkbox')?.addEventListener('change', () => {
            syncBatchDailyScheduleUI(_batchChannelCfg);
        });
        document.getElementById('batch-cron-hour')?.addEventListener('change', () => {
            updateBatchChannelMainButton(_batchChannelCfg);
            persistBatchChannelCronHourOnly();
        });
        document.getElementById('batch-channel-url')?.addEventListener('input', () => {
            renderBatchChannelStatus(_batchChannelCfg);
        });
    }

    fbUnsub('batchChannelConfig');
    resetBatchChannelForm({ keepDefaults: true });
    fbSub('batchChannelConfig', window.nhayApi.subscribeBatchChannelConfig(configId, (cfg) => {
        if (currentUser?.uid !== configId) return;
        applyBatchChannelConfigToForm(cfg);
    }, (err) => console.error('[BatchChannel] config listener:', err)));

    fbUnsub('batchChannelOrdersPick');
    fbUnsub('batchChannelOrdersPickFallback');
    window.nhayApi.fetchMyOrders(currentUser.uid, 80).then((rows) => {
        _batchChannelPickerOrders = (rows || [])
            .filter((o) => (o.characterImageLink || '').trim() && (o.referenceVideoLink || '').trim());
        renderBatchChannelOrderPicker(_batchChannelPickerOrders, getBatchSelectedOrderIds());
    }).catch((err) => {
        console.error('[BatchChannel] orders pick:', err);
    });
}

/* API Portal Logic */
window.openApiModal = () => {
    if (!currentUser) {
        showToast(t('common.toast_login_required'));
        return;
    }
    const modal = document.getElementById('api-modal');
    if (modal) {
        modal.style.display = 'flex';
        updateApiModalUI();
    }
};

window.closeApiModal = () => {
    const modal = document.getElementById('api-modal');
    if (modal) {
        modal.style.display = 'none';
    }
};

function updateApiModalUI() {
    const data = window.__currentUserData || {};
    const apiKey = data.apiKey || '';
    const keyInput = document.getElementById('api-key-input');
    const copyBtn = document.getElementById('btn-copy-api-key');
    const actionBtn = document.getElementById('btn-api-action');

    if (apiKey) {
        if (keyInput) keyInput.value = apiKey;
        if (copyBtn) copyBtn.style.display = 'block';
        if (actionBtn) actionBtn.innerText = 'Đổi Key Mới';
    } else {
        if (keyInput) keyInput.value = 'Chưa tạo key API';
        if (copyBtn) copyBtn.style.display = 'none';
        if (actionBtn) actionBtn.innerText = 'Tạo Key API';
    }
}

window.generateApiKey = async () => {
    if (!currentUser) return;
    const isRegenerate = !!(window.__currentUserData && window.__currentUserData.apiKey);
    if (isRegenerate) {
        if (!confirm('Bạn có chắc chắn muốn đổi API Key mới? Key cũ sẽ bị vô hiệu hóa ngay lập tức.')) {
            return;
        }
    }

    const actionBtn = document.getElementById('btn-api-action');
    const oldText = actionBtn ? actionBtn.innerText : '';
    if (actionBtn) {
        actionBtn.innerText = 'Đang tạo...';
        actionBtn.disabled = true;
    }

    try {
        const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let rand = '';
        for (let i = 0; i < 24; i++) {
            rand += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        const newKey = 'kl_live_' + rand;

        await window.nhayApi.setApiKey(newKey);
        if (window.__currentUserData) window.__currentUserData.apiKey = newKey;

        showToast('Tạo API Key thành công!');
        updateApiModalUI();
    } catch (e) {
        console.error('[API Portal] generate error:', e);
        showToast('Có lỗi xảy ra, vui lòng thử lại.');
        if (actionBtn) actionBtn.innerText = oldText;
    } finally {
        if (actionBtn) actionBtn.disabled = false;
    }
};

window.copyApiKey = () => {
    const keyInput = document.getElementById('api-key-input');
    if (!keyInput || keyInput.value === 'Chưa tạo key API') return;
    
    keyInput.select();
    keyInput.setSelectionRange(0, 99999);
    navigator.clipboard.writeText(keyInput.value)
        .then(() => {
            showToast('Đã sao chép API Key!');
        })
        .catch((err) => {
            console.error('[API Portal] copy error:', err);
            showToast('Lỗi khi sao chép key.');
        });
};
