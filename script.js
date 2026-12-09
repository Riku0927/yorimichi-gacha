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
const totalPriceEl = document.getElementById('total-price');
const countOptions = Array.from(document.querySelectorAll('.count-option'));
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

// ---------- 回数選択 ----------
let selectedCount = 1;

function updateSelector() {
    countOptions.forEach(option => {
        const count = Number(option.dataset.count);
        option.setAttribute('aria-checked', String(count === selectedCount));
        option.querySelector('.count-price').textContent = formatAmount(GACHA_CONFIG.price * count);
    });
    totalPriceEl.textContent = formatAmount(GACHA_CONFIG.price * selectedCount);
    drawButton.textContent = selectedCount === 1 ? 'ガチャを引く' : `${selectedCount}回ガチャを引く`;
}

countOptions.forEach(option => {
    option.addEventListener('click', () => {
        selectedCount = Number(option.dataset.count);
        updateSelector();
    });
});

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

    const step = results.length > 5 ? 130 : 170;
    cards.forEach((card, i) => {
        revealTimers.push(setTimeout(() => {
            card.classList.add('shown');
            playSound('tick');
        }, 200 + i * step));
    });

    // 全部めくり終わったら、ベストのレアリティを強調して演出
    revealTimers.push(setTimeout(() => {
        cards.forEach((card, i) => {
            if (results[i].name === best.name) card.classList.add('best');
        });
        multiTotal.classList.add('shown');
        createParticles(best.name, multiParticles, best.name === 'SSR' ? 60 : best.name === 'SR' ? 40 : 24);
        playRevealSound(best.name);
    }, 200 + cards.length * step + 250));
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
updateSelector();
switchState('initial');
