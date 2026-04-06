const API_KEY = '529138f777c24aeba3990818260703';

// DOM refs
const heroTemp      = document.getElementById('heroTemp');
const heroLocation  = document.getElementById('heroLocation');
const heroDatetime  = document.getElementById('heroDatetime');
const heroCondition = document.getElementById('heroCondition');
const searchForm    = document.getElementById('searchForm');
const searchInput   = document.getElementById('searchInput');
const saveBtn       = document.getElementById('saveBtn');
const cardsGrid     = document.getElementById('cardsGrid');
const cardsCount    = document.getElementById('cardsCount');
const emptyState    = document.getElementById('emptyState');
const toast         = document.getElementById('toast');

// State
let currentWeather = null;   // data for the currently displayed search result
let savedCards = JSON.parse(localStorage.getItem('weatherCards') || '[]');

// ── Toast ──────────────────────────────────────────────
let toastTimer;
function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
}

// ── Fetch weather ──────────────────────────────────────
async function fetchWeather(location) {
    const url = `https://api.weatherapi.com/v1/current.json?key=${API_KEY}&q=${encodeURIComponent(location)}&aqi=no`;
    try {
        const res = await fetch(url);
        const data = await res.json();
        if (data.error) {
            showToast('❌ Location not found');
            return null;
        }
        return data;
    } catch (err) {
        showToast('❌ Network error');
        return null;
    }
}

// ── Update Hero display ────────────────────────────────
function updateHero(data) {
    heroTemp.textContent      = `${Math.round(data.current.temp_c)}°`;
    heroLocation.textContent  = data.location.name + ', ' + data.location.country;
    heroDatetime.textContent  = formatDatetime(data.location.localtime);
    heroCondition.textContent = data.current.condition.text;
    currentWeather = data;
    saveBtn.disabled = false;
}

function formatDatetime(str) {
    const [date, time] = str.split(' ');
    const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    const d = new Date(date);
    return `${time}  •  ${days[d.getDay()]} ${date}`;
}

// ── Search ─────────────────────────────────────────────
searchForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const q = searchInput.value.trim();
    if (!q) return;
    const data = await fetchWeather(q);
    if (data) updateHero(data);
});

// ── Save Card ──────────────────────────────────────────
saveBtn.addEventListener('click', () => {
    if (!currentWeather) return;

    const id = currentWeather.location.name + '_' + currentWeather.location.country;
    const already = savedCards.find(c => c.id === id);
    if (already) {
        showToast('📌 Already saved!');
        return;
    }

    const card = {
        id,
        location: currentWeather.location.name + ', ' + currentWeather.location.country,
        temp: Math.round(currentWeather.current.temp_c),
        condition: currentWeather.current.condition.text,
        time: formatDatetime(currentWeather.location.localtime),
        savedAt: Date.now()
    };

    savedCards.push(card);
    persistCards();
    renderCard(card);
    updateCount();
    showToast(`✅ Saved ${currentWeather.location.name}`);
});

// ── Render single card ─────────────────────────────────
function renderCard(card) {
    // Hide empty state
    emptyState.style.display = 'none';

    const el = document.createElement('div');
    el.className = 'weather-card';
    el.dataset.id = card.id;
    el.innerHTML = `
        <div class="weather-card__header">
            <div class="weather-card__location">${card.location}</div>
            <button class="weather-card__delete" title="Delete card" onclick="deleteCard('${card.id}', this)">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
                    <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
                </svg>
            </button>
        </div>
        <div class="weather-card__temp">${card.temp}°</div>
        <div class="weather-card__condition">${card.condition}</div>
        <div class="weather-card__time">${card.time}</div>
        <div class="weather-card__glow"></div>
    `;
    cardsGrid.appendChild(el);
}

// ── Delete Card ────────────────────────────────────────
function deleteCard(id, btn) {
    const el = cardsGrid.querySelector(`[data-id="${CSS.escape(id)}"]`);
    if (!el) return;

    // Animate out
    el.style.transition = 'opacity 0.25s, transform 0.25s';
    el.style.opacity = '0';
    el.style.transform = 'scale(0.88)';

    setTimeout(() => {
        el.remove();
        savedCards = savedCards.filter(c => c.id !== id);
        persistCards();
        updateCount();
        if (savedCards.length === 0) emptyState.style.display = '';
        showToast('🗑️ Card removed');
    }, 260);
}

// ── Helpers ────────────────────────────────────────────
function persistCards() {
    localStorage.setItem('weatherCards', JSON.stringify(savedCards));
}

function updateCount() {
    const n = savedCards.length;
    cardsCount.textContent = n === 1 ? '1 card' : `${n} cards`;
}

function renderAllCards() {
    savedCards.forEach(renderCard);
    updateCount();
    if (savedCards.length > 0) emptyState.style.display = 'none';
}

// ── Init ───────────────────────────────────────────────
(async () => {
    const data = await fetchWeather('Dhaka');
    if (data) updateHero(data);
    renderAllCards();
})();
