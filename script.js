/* 발로란트 감도 계산기 — 한국어/영어 지원 + 게임 간 감도 변환
 * 모든 계산은 브라우저에서만 수행됩니다. 서버 전송 없음.
 */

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
const LANG_KEY = "valorantSensLang";
const MAX_HISTORY_ITEMS = 10;

/* 게임별 회전 계수(yaw, 감도 1에서 마우스 1카운트당 회전 각도).
 * Valorant 0.07 / CS2·Apex 0.022 / Overwatch 2 0.0066 (커뮤니티 측정값). */
const GAMES = {
  valorant: { name: "VALORANT", yaw: VALORANT_YAW, decimals: 3, maxSens: 10 },
  cs2: { name: "Counter-Strike 2", yaw: 0.022, decimals: 3, maxSens: 20 },
  apex: { name: "Apex Legends", yaw: 0.022, decimals: 3, maxSens: 20 },
  overwatch2: { name: "Overwatch 2", yaw: 0.0066, decimals: 2, maxSens: 100 },
};

const I18N = {
  ko: {
    "meta.title": "발로란트 감도 계산기 | eDPI · cm/360 · 게임 간 변환",
    "meta.description":
      "발로란트 eDPI와 cm/360을 브라우저에서 바로 계산하고, CS2·Apex·오버워치 2 감도로 변환하세요. 모든 계산은 기기 안에서만 이루어집니다.",
    "lang.label": "언어 변경",
    "header.eyebrow": "로컬 계산 · 개인정보 보호",
    "header.title": "발로란트 감도 계산기",
    "header.lede":
      "내 감도를 3초 만에 정리해 보세요. 값을 공유 링크로 만들기 전까지 모든 계산은 이 브라우저 안에서만 이루어집니다.",
    "calc.title": "감도 계산하기",
    "calc.intro": "마우스 DPI와 발로란트 게임 내 감도를 입력하세요. 예시는 800 DPI · 0.320입니다.",
    "calc.dpiLabel": "마우스 DPI",
    "calc.dpiHelp": "100 ~ 20,000 사이의 정수.",
    "calc.sensLabel": "발로란트 감도",
    "calc.sensHelp": "0보다 크고 10 이하인 숫자.",
    "calc.submit": "감도 계산하기",
    "results.eyebrow": "현재 설정",
    "results.title": "계산 결과",
    "results.privacy": "브라우저에서 계산됨",
    "results.edpiDesc": "마우스 DPI × 게임 내 감도.",
    "results.cmDesc": "한 바퀴(360°) 회전에 필요한 마우스 이동 거리(근사값).",
    "explore.title": "주변 값도 시험해 보세요",
    "explore.desc":
      "아래 값은 현재 감도의 ±20% 지점입니다. “정답”이 아니라 비교용이니 한 번에 하나씩 연습 모드에서 테스트해 보세요.",
    "explore.low": "낮은 값",
    "explore.current": "현재 값",
    "explore.high": "높은 값",
    "actions.label": "계산기 동작",
    "actions.proButton": "프로 감도 보기",
    "actions.shareButton": "공유 링크 복사",
    "share.copied": "링크를 복사했습니다.",
    "share.manual": "이 주소를 복사하세요: ",
    "pro.eyebrow": "참고용 예시",
    "pro.title": "프로 선수 설정",
    "pro.player": "선수",
    "pro.dpi": "DPI",
    "pro.sens": "감도",
    "pro.edpi": "eDPI",
    "pro.note": "비교용 예시이며 추천이 아닙니다. 선수 설정은 시즌마다 바뀔 수 있습니다.",
    "history.eyebrow": "브라우저에만 저장",
    "history.title": "최근 계산",
    "history.clear": "기록 지우기",
    "history.intro": "최근 10개 계산은 이 브라우저에만 저장됩니다.",
    "history.item": "{time} · {dpi} DPI × {sens} = {edpi} eDPI ({cm} cm/360)",
    "converter.eyebrow": "게임 간 감도 변환",
    "converter.title": "다른 게임 감도로 바꾸기",
    "converter.intro":
      "같은 손 움직임(cm/360)을 유지하도록 CS2, Apex Legends, 오버워치 2 감도를 계산합니다. DPI는 두 게임에서 동일하다고 가정합니다.",
    "converter.sourceLabel": "기준 게임",
    "converter.sensLabel": "게임 내 감도",
    "converter.submit": "변환하기",
    "converter.useCalc": "계산기 값 사용",
    "converter.resultsTitle": "같은 cm/360 기준 변환 결과",
    "converter.colGame": "게임",
    "converter.colSens": "감도",
    "converter.colEdpi": "eDPI",
    "converter.colCm": "cm/360",
    "converter.copy": "복사",
    "converter.copied": "복사됨",
    "converter.current": "현재",
    "converter.note":
      "힙파이어 기준 변환입니다. 조준경(ADS) 배율, 시야각(FOV), 마우스 가속은 반영되지 않으니 인게임에서 한 번 확인하세요. 오버워치 2 감도는 소수점 둘째 자리까지 입력됩니다.",
    "converter.errDpi": "DPI는 100 ~ 20,000 사이의 정수여야 합니다.",
    "converter.errSens": "감도는 0보다 커야 합니다.",
    "converter.errMax": "{game} 감도는 {max} 이하여야 합니다.",
    "faq.title": "숫자가 무슨 뜻인가요?",
    "faq.q1": "eDPI가 뭐예요?",
    "faq.a1":
      "eDPI(유효 DPI)는 마우스 DPI × 게임 내 감도입니다. 서로 다른 장비 설정을 같은 기준으로 비교할 수 있게 해 줍니다.",
    "faq.q2": "cm/360은 뭐예요?",
    "faq.a2":
      "게임에서 360° 회전에 필요한 마우스 이동 거리(센티미터)입니다. 값이 작을수록 손목을 조금만 움직여도 화면이 빨리 돕니다.",
    "faq.q3": "다른 게임 감도는 어떻게 변환하나요?",
    "faq.a3":
      "게임마다 마우스 1카운트당 회전 각도(yaw)가 다릅니다. 발로란트 0.07, CS2·Apex 0.022, 오버워치 2 0.0066을 기준으로 같은 cm/360이 되도록 환산합니다. 예: CS2 감도 1.0 = 발로란트 0.314 (같은 DPI).",
    "faq.q4": "제 값이 서버로 전송되나요?",
    "faq.a4":
      "아니요. 계산은 브라우저에서 이루어지며, 최근 기록도 직접 지우기 전까지 이 브라우저에만 남습니다.",
    "faq.q5": "프로 감도가 정답인가요?",
    "faq.a5":
      "아니요. 참고용 예시일 뿐입니다. 손 크기, 마우스 패드, 주 사용 무기에 따라 편한 값은 달라집니다.",
    "footer.text": "발로란트 유저를 위해 만들었습니다. 모든 계산은 브라우저에서 실행됩니다.",
    "err.numeric": "DPI와 감도를 숫자로 입력해 주세요.",
    "err.dpi": "DPI는 100 ~ 20,000 사이의 정수여야 합니다.",
    "err.sens": "감도는 0보다 크고 10 이하여야 합니다.",
  },
  en: {
    "meta.title": "Valorant Sensitivity Calculator | eDPI, cm/360 & cross-game conversion",
    "meta.description":
      "Calculate your Valorant eDPI and cm/360 locally in your browser, then convert your sensitivity to CS2, Apex Legends and Overwatch 2.",
    "lang.label": "Change language",
    "header.eyebrow": "LOCAL, PRIVATE CALCULATION",
    "header.title": "Valorant Sensitivity Calculator",
    "header.lede":
      "Understand your current setup in seconds. Your values stay in this browser unless you choose to share a link.",
    "calc.title": "Calculate your settings",
    "calc.intro": "Enter your mouse DPI and Valorant in-game sensitivity. Try 800 DPI and 0.320 if you need an example.",
    "calc.dpiLabel": "Mouse DPI",
    "calc.dpiHelp": "Whole number from 100 to 20,000.",
    "calc.sensLabel": "Valorant sensitivity",
    "calc.sensHelp": "Number greater than 0 and no higher than 10.",
    "calc.submit": "Calculate settings",
    "results.eyebrow": "YOUR CURRENT SETUP",
    "results.title": "Your results",
    "results.privacy": "Calculated locally",
    "results.edpiDesc": "Mouse DPI multiplied by your in-game sensitivity.",
    "results.cmDesc": "Approximate mouse travel for one full 360° turn.",
    "explore.title": "Explore, do not overfit",
    "explore.desc":
      "These are trial points at ±20% around your current setting, not a promise of a “perfect” sensitivity. Test one value at a time in real matches or practice.",
    "explore.low": "Lower trial",
    "explore.current": "Current value",
    "explore.high": "Higher trial",
    "actions.label": "Calculator actions",
    "actions.proButton": "See a pro setting",
    "actions.shareButton": "Copy share link",
    "share.copied": "Link copied.",
    "share.manual": "Copy this URL: ",
    "pro.eyebrow": "EXAMPLE SETTING",
    "pro.title": "A pro player’s setup",
    "pro.player": "Player",
    "pro.dpi": "DPI",
    "pro.sens": "Sensitivity",
    "pro.edpi": "eDPI",
    "pro.note": "This is an example for comparison, not a recommendation. Settings can change over time.",
    "history.eyebrow": "BROWSER-ONLY STORAGE",
    "history.title": "Recent calculations",
    "history.clear": "Clear history",
    "history.intro": "The latest 10 calculations are stored only in this browser.",
    "history.item": "{time} · {dpi} DPI × {sens} = {edpi} eDPI ({cm} cm/360)",
    "converter.eyebrow": "CROSS-GAME CONVERSION",
    "converter.title": "Match your sensitivity in another game",
    "converter.intro":
      "Keep the same physical mouse travel (cm/360) and see the equivalent sensitivity in CS2, Apex Legends and Overwatch 2. This assumes the same DPI in both games.",
    "converter.sourceLabel": "Current game",
    "converter.sensLabel": "In-game sensitivity",
    "converter.submit": "Convert",
    "converter.useCalc": "Use calculator values",
    "converter.resultsTitle": "Equivalent settings at the same cm/360",
    "converter.colGame": "Game",
    "converter.colSens": "Sensitivity",
    "converter.colEdpi": "eDPI",
    "converter.colCm": "cm/360",
    "converter.copy": "Copy",
    "converter.copied": "Copied",
    "converter.current": "current",
    "converter.note":
      "Hipfire conversion only. ADS/scope multipliers, field of view and mouse acceleration are not included — verify once in-game. Overwatch 2 accepts two decimal places.",
    "converter.errDpi": "DPI must be a whole number between 100 and 20,000.",
    "converter.errSens": "Sensitivity must be greater than 0.",
    "converter.errMax": "{game} sensitivity must be no higher than {max}.",
    "faq.title": "What do these numbers mean?",
    "faq.q1": "What is eDPI?",
    "faq.a1": "Effective DPI is mouse DPI multiplied by in-game sensitivity. It makes two setups easier to compare.",
    "faq.q2": "What is cm/360?",
    "faq.a2":
      "It estimates how many centimetres you move your mouse to rotate 360 degrees in-game. Lower values mean faster turns with less hand movement.",
    "faq.q3": "How does cross-game conversion work?",
    "faq.a3":
      "Each game turns the camera by a different angle per mouse count (yaw). Using Valorant 0.07, CS2/Apex 0.022 and Overwatch 2 0.0066, the converter keeps your cm/360 the same. Example: CS2 1.0 = Valorant 0.314 at the same DPI.",
    "faq.q4": "Are my values sent to a server?",
    "faq.a4": "No. Everything is calculated in your browser, and history stays here until you clear it.",
    "faq.q5": "Is a pro setting the right answer?",
    "faq.a5": "No. It is an example for comparison. Hand size, mousepad and main weapon all change what feels comfortable.",
    "footer.text": "Made for Valorant players. Calculations run locally in your browser.",
    "err.numeric": "Enter a numeric DPI and Valorant sensitivity.",
    "err.dpi": "DPI must be a whole number between 100 and 20,000.",
    "err.sens": "Sensitivity must be greater than 0 and no higher than 10.",
  },
};

let currentLang = "ko";
let history = [];
let currentResult = null;
let converterResult = null;
let lastErrorKey = null;
let lastConverterError = null; // { key, vars } — 언어 전환 시 재번역용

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
  proEdpi: document.getElementById("proEdpi"),
  history: document.getElementById("history"),
  historyList: document.getElementById("historyList"),
  clearHistory: document.getElementById("clearHistoryBtn"),
  share: document.getElementById("share"),
  shareButton: document.getElementById("shareBtn"),
  shareCopied: document.getElementById("shareCopied"),
  langButtons: Array.from(document.querySelectorAll(".lang-button")),
  converterForm: document.getElementById("converterForm"),
  converterGame: document.getElementById("converterGame"),
  converterDpi: document.getElementById("converterDpi"),
  converterSens: document.getElementById("converterSens"),
  converterError: document.getElementById("converterError"),
  converterResults: document.getElementById("converterResults"),
  converterBody: document.getElementById("converterBody"),
  converterCm360: document.getElementById("converterCm360"),
  useCalcButton: document.getElementById("useCalcBtn"),
  metaDescription: document.querySelector('meta[name="description"]'),
  ogTitle: document.querySelector('meta[property="og:title"]'),
  ogDescription: document.querySelector('meta[property="og:description"]'),
};

/* ------------------------------------------------------------------ i18n */
function t(key, vars) {
  const table = I18N[currentLang] || I18N.en;
  const template = table[key] || I18N.en[key] || key;
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name) =>
    Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match
  );
}

function detectLanguage() {
  const params = new URLSearchParams(window.location.search);
  const fromUrl = params.get("lang");
  if (fromUrl === "ko" || fromUrl === "en") return fromUrl;

  try {
    const stored = localStorage.getItem(LANG_KEY);
    if (stored === "ko" || stored === "en") return stored;
  } catch (error) {
    /* localStorage 사용 불가 시 브라우저 언어로 */
  }

  const browser = (navigator.language || "en").toLowerCase();
  return browser.startsWith("ko") ? "ko" : "en";
}

function applyLanguage(lang) {
  currentLang = lang === "en" ? "en" : "ko";
  document.documentElement.lang = currentLang;

  document.querySelectorAll("[data-i18n]").forEach((node) => {
    node.textContent = t(node.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-aria-label]").forEach((node) => {
    node.setAttribute("aria-label", t(node.dataset.i18nAriaLabel));
  });

  document.title = t("meta.title");
  if (elements.metaDescription) elements.metaDescription.setAttribute("content", t("meta.description"));
  if (elements.ogTitle) elements.ogTitle.setAttribute("content", t("meta.title"));
  if (elements.ogDescription) elements.ogDescription.setAttribute("content", t("meta.description"));

  elements.langButtons.forEach((button) => {
    button.setAttribute("aria-pressed", button.dataset.lang === currentLang ? "true" : "false");
  });

  try {
    localStorage.setItem(LANG_KEY, currentLang);
  } catch (error) {
    /* 저장 실패는 무시 */
  }

  // 동적으로 만들어진 문구 다시 그리기
  if (lastErrorKey) showErrorKey(lastErrorKey);
  if (lastConverterError) showConverterError(lastConverterError.key, lastConverterError.vars);
  if (currentResult) renderResult(currentResult);
  updateHistoryUI();
  if (converterResult) renderConverter(converterResult);
  updateShareFeedback();
}

elements.langButtons.forEach((button) => {
  button.addEventListener("click", () => applyLanguage(button.dataset.lang));
});

/* --------------------------------------------------------------- 계산 */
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

function cm360For(dpi, sensitivity, yaw) {
  return (360 / (dpi * sensitivity * yaw)) * INCH_TO_CM;
}

function convertAcrossGames(dpi, sensitivity, sourceKey) {
  const source = GAMES[sourceKey];
  const cm360 = cm360For(dpi, sensitivity, source.yaw);

  return Object.entries(GAMES).map(([key, game]) => {
    const converted = (sensitivity * source.yaw) / game.yaw;
    return {
      key,
      name: game.name,
      sensitivity: converted,
      edpi: dpi * converted,
      cm360,
      decimals: game.decimals,
      isSource: key === sourceKey,
    };
  });
}

function showErrorKey(key, vars) {
  lastErrorKey = key;
  elements.error.textContent = t(key, vars);
  elements.error.classList.remove("hidden");
}

function showError(message) {
  lastErrorKey = null;
  elements.error.textContent = message;
  elements.error.classList.remove("hidden");
}

function clearError() {
  lastErrorKey = null;
  elements.error.textContent = "";
  elements.error.classList.add("hidden");
}

function validateInput() {
  const dpi = Number(elements.dpi.value);
  const sensitivity = Number(elements.sensitivity.value);

  if (!Number.isFinite(dpi) || !Number.isFinite(sensitivity)) {
    showErrorKey("err.numeric");
    return null;
  }

  if (!Number.isInteger(dpi) || dpi < 100 || dpi > 20000) {
    showErrorKey("err.dpi");
    return null;
  }

  if (sensitivity <= 0 || sensitivity > 10) {
    showErrorKey("err.sens");
    return null;
  }

  clearError();
  return { dpi, sensitivity };
}

/* --------------------------------------------------------------- 기록 */
function formatTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value == null ? "" : String(value);
  return date.toLocaleString(currentLang === "ko" ? "ko-KR" : "en-US");
}

function loadHistory() {
  try {
    const stored = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    history = Array.isArray(stored) ? stored.slice(-MAX_HISTORY_ITEMS) : [];
  } catch (error) {
    history = [];
  }
  updateHistoryUI();
}

function saveToHistory(result) {
  const record = {
    ts: new Date().toISOString(),
    time: formatTime(new Date()),
    dpi: result.dpi,
    sensitivity: result.sensitivity,
    edpi: Number(formatNumber(result.edpi, 2)),
    cm360: Number(formatNumber(result.cm360, 2)),
  };

  history = [...history, record].slice(-MAX_HISTORY_ITEMS);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch (error) {
    /* 저장 실패는 무시 */
  }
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
    listItem.textContent = t("history.item", {
      time: item.ts ? formatTime(item.ts) : item.time,
      dpi: item.dpi,
      sens: item.sensitivity,
      edpi: item.edpi,
      cm: item.cm360,
    });
    elements.historyList.appendChild(listItem);
  });

  elements.history.classList.remove("hidden");
}

/* --------------------------------------------------------------- 결과 */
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
  elements.proEdpi.textContent = formatNumber(proEdpi, 2);
  elements.proSens.classList.remove("hidden");
}

/* --------------------------------------------------------------- 공유 */
function buildShareUrl() {
  if (!currentResult) return null;
  const url = new URL(window.location.href);
  url.search = "";
  url.searchParams.set("dpi", currentResult.dpi);
  url.searchParams.set("sens", currentResult.sensitivity);
  url.searchParams.set("lang", currentLang);
  return url.toString();
}

function updateShareFeedback() {
  // 문구가 언어에 따라 바뀌므로, 표시 중인 피드백을 다시 그립니다.
  if (elements.shareCopied.classList.contains("hidden")) return;
  const url = buildShareUrl();
  if (!url) return;
  if (elements.shareCopied.dataset.state === "manual") {
    elements.shareCopied.textContent = t("share.manual") + url;
  } else {
    elements.shareCopied.textContent = t("share.copied");
  }
}

async function copyShareLink() {
  const url = buildShareUrl();
  if (!url) return;

  try {
    await navigator.clipboard.writeText(url);
    elements.shareCopied.dataset.state = "copied";
    elements.shareCopied.textContent = t("share.copied");
  } catch (error) {
    elements.shareCopied.dataset.state = "manual";
    elements.shareCopied.textContent = t("share.manual") + url;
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

/* ------------------------------------------------------------- 변환기 */
function showConverterError(key, vars) {
  lastConverterError = { key: key, vars: vars };
  elements.converterError.textContent = t(key, vars);
  elements.converterError.classList.remove("hidden");
}

function clearConverterError() {
  lastConverterError = null;
  elements.converterError.textContent = "";
  elements.converterError.classList.add("hidden");
}

function readConverterInput() {
  const sourceKey = elements.converterGame.value;
  const game = GAMES[sourceKey];
  const dpi = Number(elements.converterDpi.value);
  const sensitivity = Number(elements.converterSens.value);

  if (!Number.isInteger(dpi) || dpi < 100 || dpi > 20000) {
    showConverterError("converter.errDpi");
    return null;
  }

  if (!Number.isFinite(sensitivity) || sensitivity <= 0) {
    showConverterError("converter.errSens");
    return null;
  }

  if (sensitivity > game.maxSens) {
    showConverterError("converter.errMax", { game: game.name, max: game.maxSens });
    return null;
  }

  clearConverterError();
  return { sourceKey, dpi, sensitivity };
}

function renderConverter(result) {
  elements.converterBody.replaceChildren();

  result.rows.forEach((row) => {
    const tr = document.createElement("tr");
    if (row.isSource) tr.classList.add("is-source");

    const gameCell = document.createElement("th");
    gameCell.scope = "row";
    gameCell.textContent = row.name;

    const sensCell = document.createElement("td");
    const sensText = document.createElement("span");
    sensText.className = "sens-value";
    sensText.textContent = formatNumber(row.sensitivity, row.decimals);
    sensCell.appendChild(sensText);

    const copyButton = document.createElement("button");
    copyButton.type = "button";
    copyButton.className = "button button-text copy-button";
    copyButton.textContent = t("converter.copy");
    copyButton.addEventListener("click", async () => {
      const text = formatNumber(row.sensitivity, row.decimals);
      try {
        await navigator.clipboard.writeText(text);
        copyButton.textContent = t("converter.copied");
      } catch (error) {
        copyButton.textContent = text;
      }
      window.setTimeout(() => {
        copyButton.textContent = t("converter.copy");
      }, 1500);
    });
    sensCell.appendChild(copyButton);

    if (row.isSource) {
      const badge = document.createElement("span");
      badge.className = "source-badge";
      badge.textContent = t("converter.current");
      sensCell.appendChild(badge);
    }

    const edpiCell = document.createElement("td");
    edpiCell.textContent = formatNumber(row.edpi, 2);

    const cmCell = document.createElement("td");
    cmCell.textContent = formatNumber(row.cm360, 2);

    tr.append(gameCell, sensCell, edpiCell, cmCell);
    elements.converterBody.appendChild(tr);
  });

  elements.converterCm360.textContent = formatNumber(result.cm360, 2);
  elements.converterResults.classList.remove("hidden");
}

function convert() {
  const input = readConverterInput();
  if (!input) return false;

  const rows = convertAcrossGames(input.dpi, input.sensitivity, input.sourceKey);
  converterResult = { dpi: input.dpi, sourceKey: input.sourceKey, cm360: rows[0].cm360, rows };
  renderConverter(converterResult);
  return true;
}

function useCalculatorValues() {
  const dpi = elements.dpi.value.trim();
  const sensitivity = elements.sensitivity.value.trim();
  if (dpi) elements.converterDpi.value = dpi;
  if (sensitivity) elements.converterSens.value = sensitivity;
  elements.converterGame.value = "valorant";
  clearConverterError();
}

/* --------------------------------------------------------------- 이벤트 */
elements.form.addEventListener("submit", (event) => {
  event.preventDefault();
  calculate();
});

elements.proButton.addEventListener("click", showRandomPro);
elements.shareButton.addEventListener("click", copyShareLink);
elements.clearHistory.addEventListener("click", () => {
  history = [];
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch (error) {
    /* 무시 */
  }
  updateHistoryUI();
});

elements.dpi.addEventListener("input", clearError);
elements.sensitivity.addEventListener("input", clearError);

elements.converterForm.addEventListener("submit", (event) => {
  event.preventDefault();
  convert();
});
elements.useCalcButton.addEventListener("click", useCalculatorValues);
elements.converterGame.addEventListener("change", clearConverterError);
elements.converterDpi.addEventListener("input", clearConverterError);
elements.converterSens.addEventListener("input", clearConverterError);

/* --------------------------------------------------------------- 초기화 */
applyLanguage(detectLanguage());
loadHistory();
initFromParams();

// 변환기 기본값: 공유 링크로 들어왔으면 그 값을, 아니면 800 DPI · 0.320
if (currentResult) {
  elements.converterDpi.value = currentResult.dpi;
  elements.converterSens.value = currentResult.sensitivity;
} else {
  if (!elements.converterDpi.value) elements.converterDpi.value = "800";
  if (!elements.converterSens.value) elements.converterSens.value = "0.320";
}
convert();
