// ガチャ設定
const GACHA_CONFIG = {
    price: 1000,
    rarities: [
        { name: 'SSR', amount: 10000, probability: 0.04 },
        { name: 'SR', amount: 5000, probability: 0.12 },
        { name: 'R', amount: 2500, probability: 0.24 },
        { name: 'N2', amount: 1000, probability: 0.20 },
        { name: 'N', amount: 500, probability: 0.40 }
    ]
};

// 累積確率テーブルを生成
const cumulativeProbabilities = GACHA_CONFIG.rarities.reduce((acc, rarity, index) => {
    const previousTotal = index > 0 ? acc[index - 1] : 0;
    acc.push(previousTotal + rarity.probability);
    return acc;
}, []);

// サウンド設定
let isMuted = localStorage.getItem('gacha_muted') === 'true';
const audioContext = new (window.AudioContext || window.webkitAudioContext)();

// 要素取得
const initialState = document.getElementById('initial-state');
const animationState = document.getElementById('animation-state');
const resultState = document.getElementById('result-state');
const multiResultState = document.getElementById('multi-result-state');
const drawButton = document.getElementById('draw-button');
const skipButton = document.getElementById('skip-button');
const drawAgainButton = document.getElementById('draw-again-button');
const multiAgainButton = document.getElementById('multi-again-button');
const muteButton = document.getElementById('mute-button');
const rarityBadge = document.querySelector('.rarity-badge');
const amountValue = document.querySelector('.amount-value');
const particles = document.querySelector('.particles');
const spinChip = document.getElementById('spin-chip');
const animLabel = document.getElementById('anim-label');
const countInput = document.getElementById('count-input');
const countMinus = document.getElementById('count-minus');
const countPlus = document.getElementById('count-plus');
const themeToggle = document.getElementById('theme-toggle');
const resultGrid = document.getElementById('result-grid');
const multiTitle = document.getElementById('multi-title');
const multiBestBadge = document.getElementById('multi-best-badge');
const multiTotal = document.getElementById('multi-total');
const multiTotalValue = document.getElementById('multi-total-value');
const multiParticles = document.getElementById('multi-particles');

// ミュートボタンの初期状態設定
if (isMuted) {
    muteButton.classList.add('muted');
}

// 暗号学的に安全な乱数生成
function getSecureRandom() {
    const array = new Uint32Array(1);
    crypto.getRandomValues(array);
    return array[0] / (0xFFFFFFFF + 1);
}

// ガチャ抽選（1回分。複数回でも各回は独立・同じ確率）
function drawGacha() {
    const random = getSecureRandom();

    for (let i = 0; i < cumulativeProbabilities.length; i++) {
        if (random < cumulativeProbabilities[i]) {
            return GACHA_CONFIG.rarities[i];
        }
    }

    // フォールバック（通常は到達しない）
    return GACHA_CONFIG.rarities[GACHA_CONFIG.rarities.length - 1];
}

// デバッグモード: URLクエリで固定レアリティ
function getDebugRarity() {
    const params = new URLSearchParams(window.location.search);
    const debug = params.get('debug');
    if (debug) {
        const rarity = GACHA_CONFIG.rarities.find(r => r.name.toLowerCase() === debug.toLowerCase());
        if (rarity) return rarity;
    }
    return null;
}

// 効果音生成
function playSound(type) {
    if (isMuted) return;
    
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    switch (type) {
        case 'draw':
            oscillator.frequency.setValueAtTime(400, audioContext.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(800, audioContext.currentTime + 0.1);
            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.2);
            break;
            
        case 'reveal-ssr':
            oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(1200, audioContext.currentTime + 0.3);
            gainNode.gain.setValueAtTime(0.4, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.5);
            break;
            
        case 'reveal-sr':
            oscillator.frequency.setValueAtTime(600, audioContext.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(900, audioContext.currentTime + 0.25);
            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.4);
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.4);
            break;
            
        case 'tick':
            oscillator.type = 'triangle';
            oscillator.frequency.setValueAtTime(700, audioContext.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(950, audioContext.currentTime + 0.05);
            gainNode.gain.setValueAtTime(0.12, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.09);
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.09);
            break;

        case 'reveal':
            oscillator.frequency.setValueAtTime(500, audioContext.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(700, audioContext.currentTime + 0.2);
            gainNode.gain.setValueAtTime(0.25, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.3);
            break;
    }
}

// パーティクル生成（ロゴの黒・白・赤から展開した色）
const PARTICLE_COLORS = {
    'SSR': ['#e43810', '#f0481f', '#f8f8f8', '#ff7a55'],
    'SR': ['#f8f8f8', '#ffffff', '#e43810', '#d9d4d4'],
    'R': ['#cfcaca', '#f8f8f8', '#a39e9e'],
    'N2': ['#8f8a8a', '#a39e9e', '#cfcaca'],
    'N': ['#6e6868', '#8f8a8a', '#4a4545']
};

function createParticles(rarity, container = particles, countOverride = null) {
    container.innerHTML = '';

    if (isNewYearTheme()) {
        createNewYearConfetti(container);
        return;
    }

    const particleCount = countOverride || (rarity === 'SSR' ? 50 : rarity === 'SR' ? 30 : 20);
    const colorSet = PARTICLE_COLORS[rarity] || PARTICLE_COLORS['N'];

    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle' + (i % 3 === 0 ? ' diamond' : '');
        particle.style.left = `${Math.random() * 100}%`;
        particle.style.top = `${Math.random() * 100}%`;
        particle.style.background = colorSet[Math.floor(Math.random() * colorSet.length)];
        particle.style.animationDelay = `${Math.random() * 0.5}s`;
        particle.style.animationDuration = `${1.5 + Math.random()}s`;
        container.appendChild(particle);
    }
}

// 演出チップのグロー色（ベストレアリティ）
function setChipGlow(rarity) {
    spinChip.className = 'chip chip-spin tier-' + rarity.toLowerCase();
}

// 金額をフォーマット
function formatAmount(amount) {
    return amount.toLocaleString('ja-JP') + ' Y$';
}

// 状態切り替え
function switchState(newState) {
    initialState.classList.add('hidden');
    animationState.classList.add('hidden');
    resultState.classList.add('hidden');
    multiResultState.classList.add('hidden');

    switch (newState) {
        case 'initial':
            initialState.classList.remove('hidden');
            break;
        case 'animation':
            animationState.classList.remove('hidden');
            break;
        case 'result':
            resultState.classList.remove('hidden');
            break;
        case 'multi':
            multiResultState.classList.remove('hidden');
            break;
    }
}

// ---------- 回数入力 ----------
const COUNT_MIN = 1;
const COUNT_MAX = 100;
let selectedCount = 1;

// 全角数字→半角
function toHalfWidthDigits(str) {
    return str.replace(/[０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0));
}

// 入力値を 1〜100 の整数に丸める（数字以外・小数点以下・空・0 は切り捨て/下限へ）
function parseCount(raw) {
    const digits = toHalfWidthDigits(String(raw)).split('.')[0].replace(/[^0-9]/g, '');
    if (digits === '') return null;
    const n = parseInt(digits, 10);
    if (!Number.isFinite(n)) return null;
    return Math.min(COUNT_MAX, Math.max(COUNT_MIN, n));
}

function updatePriceAndButton() {
    drawButton.textContent = selectedCount === 1 ? 'ガチャを引く' : `${selectedCount}回ガチャを引く`;
    countMinus.disabled = selectedCount <= COUNT_MIN;
    countPlus.disabled = selectedCount >= COUNT_MAX;
}

function setCount(n, writeInput = true) {
    selectedCount = Math.min(COUNT_MAX, Math.max(COUNT_MIN, n));
    if (writeInput) countInput.value = String(selectedCount);
    updatePriceAndButton();
}

// 入力中: 小数点以降は切り捨て、数字以外を除く。有効な数値ならリアルタイムで合計を更新
countInput.addEventListener('input', () => {
    const half = toHalfWidthDigits(countInput.value);
    const cleaned = half.split(/[.．]/)[0].replace(/[^0-9]/g, '');
    if (cleaned !== countInput.value) countInput.value = cleaned;
    if (cleaned === '') return; // 入力途中の空欄は確定時に戻す
    const n = parseInt(cleaned, 10);
    if (n > COUNT_MAX) {
        selectedCount = COUNT_MAX;
        countInput.value = String(COUNT_MAX);
    } else if (n >= COUNT_MIN) {
        selectedCount = n;
    }
    // 0 はまだ確定しない（確定時に 1 へ）
    updatePriceAndButton();
});

function commitCountInput() {
    const n = parseCount(countInput.value);
    // 空欄（全消去）は既定の 1 に戻す
    setCount(n === null ? COUNT_MIN : n, true);
}

countInput.addEventListener('blur', commitCountInput);
countInput.addEventListener('change', commitCountInput);
countInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        commitCountInput();
        countInput.blur();
    } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        commitCountInput();
        setCount(selectedCount + 1);
    } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        commitCountInput();
        setCount(selectedCount - 1);
    }
});
countInput.addEventListener('focus', () => countInput.select());

countMinus.addEventListener('click', () => {
    commitCountInput();
    setCount(selectedCount - 1);
});
countPlus.addEventListener('click', () => {
    commitCountInput();
    setCount(selectedCount + 1);
});

// 長押しで連続増減
function attachHoldRepeat(button, delta) {
    let holdTimer = null;
    let repeatTimer = null;
    const stop = () => {
        clearTimeout(holdTimer);
        clearInterval(repeatTimer);
        holdTimer = null;
        repeatTimer = null;
    };
    button.addEventListener('pointerdown', () => {
        holdTimer = setTimeout(() => {
            repeatTimer = setInterval(() => {
                setCount(selectedCount + delta);
            }, 80);
        }, 450);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => button.addEventListener(ev, stop));
}
attachHoldRepeat(countMinus, -1);
attachHoldRepeat(countPlus, 1);

// ---------- ガチャ実行 ----------
let currentResults = [];
let currentBest = null;
let animationTimeout = null;
let chipGlowTimeout = null;
let revealTimers = [];

function clearTimers() {
    clearTimeout(animationTimeout);
    clearTimeout(chipGlowTimeout);
    animationTimeout = null;
    chipGlowTimeout = null;
    revealTimers.forEach(clearTimeout);
    revealTimers = [];
}

// 最高レアリティ（金額が最大のもの）
function getBest(results) {
    return results.reduce((best, r) => (r.amount > best.amount ? r : best), results[0]);
}

function executeGacha() {
    commitCountInput();
    clearTimers();

    // 抽選（各回独立）
    const debugRarity = getDebugRarity();
    currentResults = Array.from({ length: selectedCount }, () => debugRarity || drawGacha());
    currentBest = getBest(currentResults);

    // iOS/Chrome の AudioContext は操作後でないと再生されない
    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }

    // 効果音
    playSound('draw');

    // 演出状態へ
    animLabel.textContent = selectedCount === 1 ? '' : `${selectedCount} DRAWS`;
    spinChip.className = 'chip chip-spin';
    switchState('animation');

    // 1.5秒後にチップのグローでベストレアリティを示唆
    chipGlowTimeout = setTimeout(() => {
        setChipGlow(currentBest.name);
    }, 1500);

    // 3秒後に結果表示（SSRは確定演出風に少し長め）
    const delay = currentBest.name === 'SSR' ? 3500 : 3000;
    animationTimeout = setTimeout(() => {
        showResult();
    }, delay);
}

function playRevealSound(rarityName) {
    if (rarityName === 'SSR') {
        playSound('reveal-ssr');
    } else if (rarityName === 'SR') {
        playSound('reveal-sr');
    } else {
        playSound('reveal');
    }
}

// 結果表示
function showResult() {
    clearTimers();
    if (currentResults.length === 1) {
        showSingleResult(currentResults[0]);
    } else {
        showMultiResult(currentResults, currentBest);
    }
}

function showSingleResult(result) {
    playRevealSound(result.name);

    rarityBadge.textContent = result.name;
    rarityBadge.className = 'rarity-badge ' + result.name.toLowerCase();

    amountValue.textContent = formatAmount(result.amount);

    createParticles(result.name);

    switchState('result');
}

function showMultiResult(results, best) {
    const total = results.reduce((sum, r) => sum + r.amount, 0);

    multiTitle.textContent = `${results.length}回ガチャ結果`;

    // グリッド密度（枚数に応じて列数・カードサイズを変える）
    const density = results.length <= 10 ? 's' : results.length <= 30 ? 'm' : results.length <= 60 ? 'l' : 'xl';
    resultGrid.dataset.density = density;
    multiBestBadge.textContent = best.name;
    multiBestBadge.className = 'rarity-badge-sm ' + best.name.toLowerCase();
    multiTotalValue.textContent = formatAmount(total);
    multiTotal.classList.remove('shown');
    multiParticles.innerHTML = '';

    // 1回ずつカードをめくる
    resultGrid.innerHTML = '';
    const cards = results.map((result) => {
        const card = document.createElement('div');
        const tier = result.name.toLowerCase();
        card.className = 'result-card tier-' + tier;
        card.innerHTML =
            `<span class="rarity-badge-sm ${tier}">${result.name}</span>` +
            `<span class="card-amount">${result.amount.toLocaleString('ja-JP')}<small>Y$</small></span>`;
        resultGrid.appendChild(card);
        return card;
    });

    switchState('multi');

    // めくり演出: 少数は1枚ずつ、多数はまとめて（バッチ）めくり、100回でも約2.5秒で終わる
    const n = cards.length;
    let batchSize = 1;
    let step = 170;
    if (n > 10) {
        step = 60;
        batchSize = Math.ceil(n / 40); // 最大40ステップ
    } else if (n > 5) {
        step = 130;
    }
    const batchCount = Math.ceil(n / batchSize);
    for (let b = 0; b < batchCount; b++) {
        const from = b * batchSize;
        const to = Math.min(n, from + batchSize);
        revealTimers.push(setTimeout(() => {
            for (let i = from; i < to; i++) cards[i].classList.add('shown');
            playSound('tick');
        }, 200 + b * step));
    }

    // 全部めくり終わったら、ベストのレアリティを強調して演出
    revealTimers.push(setTimeout(() => {
        cards.forEach((card, i) => {
            if (results[i].name === best.name) card.classList.add('best');
        });
        multiTotal.classList.add('shown');
        createParticles(best.name, multiParticles, best.name === 'SSR' ? 60 : best.name === 'SR' ? 40 : 24);
        playRevealSound(best.name);
    }, 200 + batchCount * step + 250));
}

// スキップ
function skipAnimation() {
    if (animationTimeout) {
        clearTimeout(animationTimeout);
        animationTimeout = null;
    }
    showResult();
}

// イベントリスナー
drawButton.addEventListener('click', executeGacha);
skipButton.addEventListener('click', skipAnimation);

function backToInitial() {
    clearTimers();
    switchState('initial');
}

drawAgainButton.addEventListener('click', backToInitial);
multiAgainButton.addEventListener('click', backToInitial);

muteButton.addEventListener('click', () => {
    isMuted = !isMuted;
    localStorage.setItem('gacha_muted', isMuted);
    muteButton.classList.toggle('muted', isMuted);
});

// 初期状態
setCount(1);
switchState('initial');

// ---------- テーマ（お正月） ----------
// ?theme=newyear で有効。画面右下の「お正月」ボタンでも切り替え（選択はブラウザに保存）
const THEME_NEWYEAR = 'newyear';

function isNewYearTheme() {
    return document.body.classList.contains('theme-newyear');
}

function readStoredTheme() {
    try {
        return localStorage.getItem('gacha_theme');
    } catch (e) {
        return null;
    }
}

function storeTheme(theme) {
    try {
        if (theme === THEME_NEWYEAR) {
            localStorage.setItem('gacha_theme', THEME_NEWYEAR);
        } else {
            localStorage.removeItem('gacha_theme');
        }
    } catch (e) {
        /* プライベートモード等では保存しない */
    }
}

function applyTheme(theme) {
    const on = theme === THEME_NEWYEAR;
    document.body.classList.toggle('theme-newyear', on);
    if (themeToggle) {
        themeToggle.setAttribute('aria-pressed', String(on));
        themeToggle.textContent = on ? '通常' : 'お正月';
        themeToggle.title = on ? '通常デザインに戻す' : 'お正月デザインに切り替え';
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', on ? '#1a0f0d' : '#121010');

    const url = new URL(window.location.href);
    if (on) {
        url.searchParams.set('theme', THEME_NEWYEAR);
    } else {
        url.searchParams.delete('theme');
    }
    history.replaceState(null, '', url.pathname + url.search + url.hash);
}

(function initTheme() {
    const param = new URLSearchParams(window.location.search).get('theme');
    let theme = null;
    if (param !== null) {
        // URLパラメータが最優先。指定されたテーマを保存する
        theme = param.toLowerCase() === THEME_NEWYEAR ? THEME_NEWYEAR : null;
        storeTheme(theme);
    } else {
        theme = readStoredTheme();
    }
    applyTheme(theme);
})();

if (themeToggle) themeToggle.addEventListener('click', () => {
    const next = isNewYearTheme() ? null : THEME_NEWYEAR;
    applyTheme(next);
    storeTheme(next);
});

// 金の紙吹雪（お正月テーマ）
function createNewYearConfetti(container) {
    const colors = ['#d4af37', '#f2d98a', '#b8892b', '#f8f8f8', '#e43810'];
    const count = 46;
    for (let i = 0; i < count; i++) {
        const piece = document.createElement('div');
        const shape = i % 4;
        piece.className = 'confetti' + (shape === 1 ? ' round' : shape === 2 ? ' diamond' : '');
        piece.style.left = `${Math.random() * 100}%`;
        piece.style.background = colors[Math.floor(Math.random() * colors.length)];
        piece.style.animationDelay = `${Math.random() * 0.9}s`;
        piece.style.animationDuration = `${1.8 + Math.random() * 1.4}s`;
        piece.style.setProperty('--drift', `${(Math.random() - 0.5) * 80}px`);
        piece.style.setProperty('--spin', `${Math.random() * 720 - 360}deg`);
        container.appendChild(piece);
    }
}
