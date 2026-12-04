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
const drawButton = document.getElementById('draw-button');
const skipButton = document.getElementById('skip-button');
const drawAgainButton = document.getElementById('draw-again-button');
const muteButton = document.getElementById('mute-button');
const rarityBadge = document.querySelector('.rarity-badge');
const amountValue = document.querySelector('.amount-value');
const particles = document.querySelector('.particles');
const capsuleBottom = document.querySelector('.capsule-bottom');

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

// ガチャ抽選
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

// パーティクル生成
function createParticles(rarity) {
    particles.innerHTML = '';
    
    const colors = {
        'SSR': ['#ff4757', '#ffa502', '#ff6348', '#ff7675'],
        'SR': ['#ffa502', '#ff7f00', '#ffd32a', '#ffbe76'],
        'R': ['#5f27cd', '#341f97', '#a55eea', '#8e44ad'],
        'N2': ['#48dbfb', '#0abde3', '#74b9ff', '#54a0ff'],
        'N': ['#95afc0', '#718093', '#a5b1c2', '#7f8fa6']
    };
    
    const particleCount = rarity === 'SSR' ? 50 : rarity === 'SR' ? 30 : 20;
    const colorSet = colors[rarity] || colors['N'];
    
    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        particle.style.left = `${Math.random() * 100}%`;
        particle.style.top = `${Math.random() * 100}%`;
        particle.style.background = colorSet[Math.floor(Math.random() * colorSet.length)];
        particle.style.animationDelay = `${Math.random() * 0.5}s`;
        particle.style.animationDuration = `${1.5 + Math.random()}s`;
        particles.appendChild(particle);
    }
}

// カプセルの色を設定
function setCapsuleColor(rarity) {
    const colors = {
        'SSR': 'linear-gradient(135deg, #ff4757 0%, #c40233 100%)',
        'SR': 'linear-gradient(135deg, #ffa502 0%, #ff7f00 100%)',
        'R': 'linear-gradient(135deg, #5f27cd 0%, #341f97 100%)',
        'N2': 'linear-gradient(135deg, #48dbfb 0%, #0abde3 100%)',
        'N': 'linear-gradient(135deg, #95afc0 0%, #718093 100%)'
    };
    capsuleBottom.style.background = colors[rarity] || colors['N'];
    capsuleBottom.style.animation = 'none';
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
    }
}

// ガチャ実行
let currentResult = null;
let animationTimeout = null;

async function executeGacha() {
    // 抽選
    const debugRarity = getDebugRarity();
    currentResult = debugRarity || drawGacha();
    
    // 効果音
    playSound('draw');
    
    // 演出状態へ
    switchState('animation');
    
    // 1.5秒後にカプセルの色を確定
    setTimeout(() => {
        setCapsuleColor(currentResult.name);
    }, 1500);
    
    // 3秒後に結果表示（SSRは確定演出風に少し長め）
    const delay = currentResult.name === 'SSR' ? 3500 : 3000;
    animationTimeout = setTimeout(() => {
        showResult();
    }, delay);
}

// 結果表示
function showResult() {
    // レアリティに応じた効果音
    if (currentResult.name === 'SSR') {
        playSound('reveal-ssr');
    } else if (currentResult.name === 'SR') {
        playSound('reveal-sr');
    } else {
        playSound('reveal');
    }
    
    // バッジとアニメーション設定
    rarityBadge.textContent = currentResult.name;
    rarityBadge.className = 'rarity-badge ' + currentResult.name.toLowerCase();
    
    // 金額表示
    amountValue.textContent = formatAmount(currentResult.amount);
    
    // パーティクル生成
    createParticles(currentResult.name);
    
    // 結果状態へ
    switchState('result');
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
drawAgainButton.addEventListener('click', () => {
    switchState('initial');
});

muteButton.addEventListener('click', () => {
    isMuted = !isMuted;
    localStorage.setItem('gacha_muted', isMuted);
    muteButton.classList.toggle('muted', isMuted);
});

// 初期状態
switchState('initial');
