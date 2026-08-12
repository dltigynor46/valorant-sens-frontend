const PRO_PLAYERS = [
  { name: "TenZ", dpi: 800, sensitivity: 0.408 },
  { name: "Asuna", dpi: 800, sensitivity: 0.495 },
  { name: "Shroud", dpi: 450, sensitivity: 0.78 },
  { name: "K1ng", dpi: 1600, sensitivity: 0.17 },
  { name: "Derke", dpi: 800, sensitivity: 0.46 },
];

const VALORANT_YAW = 0.07;
const INCH_TO_CM = 2.54;
const HISTORY_KEY = "valorantSensHistory";
const MAX_HISTORY_ITEMS = 10;

let history = [];
let currentResult = null;

const elements = {
  form: document.getElementById("calculatorForm"),
  dpi: document.getElementById("dpi"),
  sensitivity: document.getElementById("sensitivity"),
  error: document.getElementById("formError"),
  results: document.getElementById("results"),
  edpi: document.getElementById("edpi"),
  cm360: document.getElementById("cm360"),
  psaLow: document.getElementById("psaLow"),
  psaAverage: document.getElementById("psaAverage"),
  psaHigh: document.getElementById("psaHigh"),
  proButton: document.getElementById("randomProBtn"),
  proSens: document.getElementById("proSens"),
  proName: document.getElementById("proName"),
  proDpi: document.getElementById("proDpi"),
  proSensitivity: document.getElementById("proSensitivity"),
  history: document.getElementById("history"),
  historyList: document.getElementById("historyList"),
  clearHistory: document.getElementById("clearHistoryBtn"),
  share: document.getElementById("share"),
  shareButton: document.getElementById("shareBtn"),
  shareCopied: document.getElementById("shareCopied"),
};

function formatNumber(value, digits) {
  return Number(value).toFixed(digits);
}

function calculateMetrics(dpi, sensitivity) {
  const edpi = dpi * sensitivity;
  const cm360 = (360 / (edpi * VALORANT_YAW)) * INCH_TO_CM;

  return {
    dpi,
    sensitivity,
    edpi,
    cm360,
    psaLow: sensitivity * 0.8,
    psaAverage: sensitivity,
    psaHigh: sensitivity * 1.2,
  };
}

function showError(message) {
  elements.error.textContent = message;
  elements.error.classList.remove("hidden");
}

function clearError() {
  elements.error.textContent = "";
  elements.error.classList.add("hidden");
}

function validateInput() {
  const dpi = Number(elements.dpi.value);
  const sensitivity = Number(elements.sensitivity.value);

  if (!Number.isFinite(dpi) || !Number.isFinite(sensitivity)) {
    showError("Enter a numeric DPI and Valorant sensitivity.");
    return null;
  }

  if (!Number.isInteger(dpi) || dpi < 100 || dpi > 20000) {
    showError("DPI must be a whole number between 100 and 20,000.");
    return null;
  }

  if (sensitivity <= 0 || sensitivity > 10) {
    showError("Sensitivity must be greater than 0 and no higher than 10.");
    return null;
  }

  clearError();
  return { dpi, sensitivity };
}

function loadHistory() {
  try {
    const stored = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    history = Array.isArray(stored) ? stored.slice(-MAX_HISTORY_ITEMS) : [];
  } catch {
    history = [];
  }
  updateHistoryUI();
}

function saveToHistory(result) {
  const record = {
    time: new Date().toLocaleString(),
    dpi: result.dpi,
    sensitivity: result.sensitivity,
    edpi: Number(formatNumber(result.edpi, 2)),
    cm360: Number(formatNumber(result.cm360, 2)),
  };

  history = [...history, record].slice(-MAX_HISTORY_ITEMS);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  updateHistoryUI();
}

function updateHistoryUI() {
  elements.historyList.replaceChildren();

  if (history.length === 0) {
    elements.history.classList.add("hidden");
    return;
  }

  history.slice().reverse().forEach((item) => {
    const listItem = document.createElement("li");
    listItem.textContent = `${item.time}: ${item.dpi} DPI × ${item.sensitivity} = ${item.edpi} eDPI (${item.cm360} cm/360)`;
    elements.historyList.appendChild(listItem);
  });

  elements.history.classList.remove("hidden");
}

function renderResult(result) {
  elements.edpi.textContent = formatNumber(result.edpi, 2);
  elements.cm360.textContent = formatNumber(result.cm360, 2);
  elements.psaLow.textContent = formatNumber(result.psaLow, 3);
  elements.psaAverage.textContent = formatNumber(result.psaAverage, 3);
  elements.psaHigh.textContent = formatNumber(result.psaHigh, 3);
  elements.results.classList.remove("hidden");
  elements.share.classList.remove("hidden");
}

function calculate({ saveHistory: shouldSaveHistory = true } = {}) {
  const input = validateInput();
  if (!input) return false;

  currentResult = calculateMetrics(input.dpi, input.sensitivity);
  renderResult(currentResult);

  if (shouldSaveHistory) {
    saveToHistory(currentResult);
  }

  return true;
}

function showRandomPro() {
  const pro = PRO_PLAYERS[Math.floor(Math.random() * PRO_PLAYERS.length)];
  const proEdpi = pro.dpi * pro.sensitivity;

  elements.proName.textContent = pro.name;
  elements.proDpi.textContent = pro.dpi;
  elements.proSensitivity.textContent = formatNumber(pro.sensitivity, 3);
  document.getElementById("proEdpi").textContent = formatNumber(proEdpi, 2);
  elements.proSens.classList.remove("hidden");
}

async function copyShareLink() {
  if (!currentResult) return;

  const url = new URL(window.location.href);
  url.search = "";
  url.searchParams.set("dpi", currentResult.dpi);
  url.searchParams.set("sens", currentResult.sensitivity);

  try {
    await navigator.clipboard.writeText(url.toString());
    elements.shareCopied.textContent = "Link copied.";
  } catch {
    elements.shareCopied.textContent = "Copy this URL: " + url.toString();
  }

  elements.shareCopied.classList.remove("hidden");
}

function initFromParams() {
  const params = new URLSearchParams(window.location.search);
  const dpi = params.get("dpi");
  const sensitivity = params.get("sens");

  if (dpi !== null && sensitivity !== null) {
    elements.dpi.value = dpi;
    elements.sensitivity.value = sensitivity;
    calculate({ saveHistory: false });
  }
}

elements.form.addEventListener("submit", (event) => {
  event.preventDefault();
  calculate();
});

elements.proButton.addEventListener("click", showRandomPro);
elements.shareButton.addEventListener("click", copyShareLink);
elements.clearHistory.addEventListener("click", () => {
  history = [];
  localStorage.removeItem(HISTORY_KEY);
  updateHistoryUI();
});

elements.dpi.addEventListener("input", clearError);
elements.sensitivity.addEventListener("input", clearError);

loadHistory();
initFromParams();
