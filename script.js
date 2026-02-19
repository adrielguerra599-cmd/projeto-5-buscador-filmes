const moviesDiv = document.getElementById("movies");
const searchInput = document.getElementById("search");
const clearBtn = document.getElementById("clearBtn");
const statusEl = document.getElementById("status");

const favoritesList = document.getElementById("favoritesList");
const favoritesEmpty = document.getElementById("favoritesEmpty");
const favCount = document.getElementById("favCount");

const resultsTitle = document.getElementById("resultsTitle");
const resultsCount = document.getElementById("resultsCount");

const STORAGE_KEY = "favorites_tvmaze";

// ===== Util =====
function safePoster(show) {
  return show?.image?.medium || show?.image?.original || "";
}

function safeYear(show) {
  const p = show?.premiered;
  return p ? String(p).slice(0, 4) : "—";
}

function safeRating(show) {
  const r = show?.rating?.average;
  return (r === null || r === undefined) ? "—" : r;
}

function setStatus(text) {
  statusEl.textContent = text;
  statusEl.style.display = "block";
}

function hideStatus() {
  statusEl.style.display = "none";
}

// Debounce (para não spammar requisição)
function debounce(fn, delay = 400) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), delay);
  };
}

// ===== Favoritos =====
let favorites = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

function isFavorite(id) {
  return favorites.some(f => f.id === id);
}

function saveFavorites() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
  renderFavorites();
}

function toggleFavorite(show) {
  if (isFavorite(show.id)) {
    favorites = favorites.filter(f => f.id !== show.id);
  } else {
    favorites.push(show);
  }
  saveFavorites();
}

// ===== Render =====
function showMovies(shows) {
  moviesDiv.innerHTML = "";

  if (!Array.isArray(shows) || shows.length === 0) {
    setStatus("Nenhum resultado encontrado.");
    resultsCount.textContent = "0";
    return;
  }

  hideStatus();
  resultsCount.textContent = String(shows.length);

  shows.forEach((show) => {
    const card = document.createElement("article");
    card.className = "card";
    card.dataset.id = show.id;

    const poster = safePoster(show);
    const year = safeYear(show);
    const rating = safeRating(show);

    card.innerHTML = `
      <div class="heart ${isFavorite(show.id) ? "isFav" : ""}" title="Favoritar">❤</div>
      ${
        poster
          ? `<img class="poster" src="${poster}" alt="Poster de ${show.name}">`
          : `<div class="poster" style="display:grid;place-items:center;color:rgba(255,255,255,0.5);">Sem imagem</div>`
      }
      <div class="card__body">
        <h3 class="card__title">${show.name}</h3>
        <div class="card__meta">${year} • Nota: ${rating}</div>
      </div>
    `;

    // Clique no coração (não abre nada, só salva)
    card.querySelector(".heart").addEventListener("click", (e) => {
      e.stopPropagation();
      toggleFavorite(show);
      // Atualiza visual do coração imediatamente
      e.currentTarget.classList.toggle("isFav");
    });

    moviesDiv.appendChild(card);
  });
}

function renderFavorites() {
  favoritesList.innerHTML = "";
  favCount.textContent = String(favorites.length);

  if (favorites.length === 0) {
    favoritesEmpty.style.display = "block";
    return;
  }

  favoritesEmpty.style.display = "none";

  favorites.forEach((show) => {
    const item = document.createElement("div");
    item.className = "favItem";
    item.dataset.id = show.id;

    const poster = safePoster(show);

    item.innerHTML = `
      ${
        poster
          ? `<img src="${poster}" alt="Poster de ${show.name}">`
          : `<div style="height:170px;display:grid;place-items:center;color:rgba(255,255,255,0.5);">Sem imagem</div>`
      }
      <div class="favRemove" title="Remover">✕</div>
    `;

    item.querySelector(".favRemove").addEventListener("click", (e) => {
      e.stopPropagation();
      favorites = favorites.filter(f => f.id !== show.id);
      saveFavorites();

      // Atualiza corações dos cards visíveis sem recarregar tudo
      document.querySelectorAll(`.card[data-id="${show.id}"] .heart`)
        .forEach(h => h.classList.remove("isFav"));
    });

    favoritesList.appendChild(item);
  });
}

// ===== API =====
async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function getPopular() {
  resultsTitle.textContent = "Populares";
  setStatus("Carregando...");

  try {
    const data = await fetchJson("https://api.tvmaze.com/shows");
    // pega só os primeiros 25 para ficar leve
    showMovies(data.slice(0, 25));
  } catch (err) {
    setStatus("Erro ao carregar. Verifique sua internet e tente novamente.");
    resultsCount.textContent = "0";
  }
}

async function searchShows(query) {
  resultsTitle.textContent = `Resultados: "${query}"`;
  setStatus("Buscando...");

  try {
    const data = await fetchJson(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(query)}`);
    const shows = data.map(item => item.show);
    showMovies(shows);
  } catch (err) {
    setStatus("Erro na busca. Tente novamente.");
    resultsCount.textContent = "0";
  }
}

// ===== Eventos =====
const onSearch = debounce(async () => {
  const query = searchInput.value.trim();

  if (query.length >= 3) {
    await searchShows(query);
  } else {
    await getPopular();
  }
}, 450);

searchInput.addEventListener("input", onSearch);

clearBtn.addEventListener("click", async () => {
  searchInput.value = "";
  searchInput.focus();
  await getPopular();
});

// ===== Start =====
renderFavorites();
getPopular();
