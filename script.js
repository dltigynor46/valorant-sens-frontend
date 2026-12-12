/* 발로란트 감도 계산기 — 한국어/영어 지원 + 게임 간 감도 변환
 * 모든 계산은 브라우저에서만 수행됩니다. 서버 전송 없음.
 */

/* 프로 선수 감도 프리셋: pro-presets.js 에서 정의한 공개 데이터를 사용합니다.
 * (파일이 없거나 비어 있으면 아래 최소 목록으로 동작합니다.)
 */
const PRO_PLAYERS =
  Array.isArray(window.PRO_PRESETS) && window.PRO_PRESETS.length
    ? window.PRO_PRESETS
    : [
        { name: "TenZ", team: "T1", region: "NA", role: "duelist", dpi: 1600, sensitivity: 0.1 },
        { name: "aspas", team: "MIBR", region: "BR", role: "duelist", dpi: 800, sensitivity: 0.4 },
        { name: "Derke", team: "Team Vitality", region: "EMEA", role: "duelist", dpi: 400, sensitivity: 0.74 },
        { name: "MaKo", team: "DRX", region: "KR", role: "controller", dpi: 400, sensitivity: 0.45 },
        { name: "Boaster", team: "Fnatic", region: "EMEA", role: "igl", dpi: 800, sensitivity: 0.24 },
      ];

const PRESET_ROLES = ["duelist", "initiator", "controller", "sentinel", "igl", "flex"];
const PRESET_REGIONS = ["KR", "APAC", "EMEA", "NA", "BR", "CN", "JP"];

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

/* eDPI 구간별 성향 진단.
 * 발로란트 프로 선수 대부분은 eDPI 200~320 구간에 있고, 280을 전후로
 * "저감도 / 중감도 / 고감도"를 나눠 이야기합니다. 5개 세부 구간을 두고
 * 화면에는 저·중·고 3개 그룹으로 묶어 보여 줍니다. */
const SENS_BANDS = [
  { id: "veryLow", group: "low", min: 0, max: 180 },
  { id: "low", group: "low", min: 180, max: 280 },
  { id: "mid", group: "mid", min: 280, max: 400 },
  { id: "high", group: "high", min: 400, max: 600 },
  { id: "veryHigh", group: "high", min: 600, max: Infinity },
];

const BAND_GROUP_KEYS = { low: "band.groupLow", mid: "band.groupMid", high: "band.groupHigh" };
const BAND_GROUP_CLASSES = { low: "band-low", mid: "band-mid", high: "band-high" };

/* 발로란트 주요 조준경 배율. 권장 배율은 화면에서 느끼는 감도를 유지하는
 * 근사값(1/배율)입니다. */
const SCOPE_ZOOMS = [1.25, 1.5, 2.5, 4, 5];
const BAND_SCALE_MAX = 600;

const I18N = {
  ko: {
    "meta.title": "발로란트 감도 계산기 | eDPI · cm/360 · 감도 성향",
    "meta.description":
      "발로란트 감도 계산기 — eDPI·cm/360 계산, 저감도/중감도/고감도 성향 진단, 스코프(ADS) 감도 계산, CS2·Apex·오버워치 2 변환, 프로 선수 34명 프리셋 검색·팀 필터·설정 복사까지.",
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
    "presets.eyebrow": "공개 설정 참고",
    "presets.title": "프로 선수 감도 프리셋",
    "presets.intro":
      "이름·팀·역할·지역으로 프로 선수를 찾아 내 감도와 비교해 보세요. 카드를 누르면 그 값이 계산기에 바로 들어가고, '설정 복사'로 DPI·감도를 클립보드에 복사할 수 있습니다.",
    "presets.count": "{count}명",
    "presets.searchLabel": "선수·팀 검색",
    "presets.searchPlaceholder": "예: TenZ, T1, DRX",
    "presets.roleLabel": "역할",
    "presets.regionLabel": "지역",
    "presets.allRoles": "전체 역할",
    "presets.allRegions": "전체 지역",
    "presets.empty": "조건에 맞는 선수가 없습니다. 검색어나 필터를 바꿔 보세요.",
    "presets.note":
      "공개 프로 설정 트래커(valorantcrosshair.cc, valdb.gg 등) 기준이며 시즌마다 바뀔 수 있습니다. 추천이 아닌 비교용입니다.",
    "presets.teamLabel": "팀",
    "presets.allTeams": "전체 팀",
    "presets.copy": "설정 복사",
    "presets.copied": "복사됨",
    "presets.copyText": "{name} ({team}) — {dpi} DPI · 감도 {sens} · eDPI {edpi}",
    "diagnosis.eyebrow": "감도 성향",
    "diagnosis.title": "내 감도는 어느 구간일까요?",
    "diagnosis.range": "{min}–{max} eDPI",
    "diagnosis.rangePlus": "{min} eDPI 이상",
    "diagnosis.compare": "프로 {count}명 중앙값 eDPI {median}보다 {delta} {direction}",
    "diagnosis.higher": "높습니다",
    "diagnosis.lower": "낮습니다",
    "diagnosis.prosTitle": "내 eDPI와 가장 가까운 프로 설정",
    "diagnosis.prosApply": "{name}({team}) 설정 적용 · eDPI {edpi}",
    "diagnosis.prosHint": "버튼을 누르면 그 선수 설정으로 계산기가 바뀝니다.",
    "diagnosis.prosGroup": "가까운 프로 설정",
    "band.groupLow": "저감도",
    "band.groupMid": "중감도",
    "band.groupHigh": "고감도",
    "band.veryLow.name": "초저감도 · 팔 조준형",
    "band.veryLow.advice": "마우스를 넓게 움직이는 팔·어깨 조준에 가깝습니다. 정밀한 헤드샷과 안정적인 트래킹에 유리하지만 넓은 마우스 패드와 팔 공간이 필요합니다.",
    "band.low.name": "저감도 · 정밀 조준형",
    "band.low.advice": "손목과 팔을 함께 쓰는 안정적인 구간입니다. 원거리 정확도가 좋고, 빠른 180도 전환에는 연습이 필요합니다.",
    "band.mid.name": "중감도 · 균형형",
    "band.mid.advice": "프로 선수 다수가 쓰는 균형 구간입니다. 근거리 플릭과 원거리 정밀 조준을 모두 무난하게 커버합니다.",
    "band.high.name": "고감도 · 손목 플릭형",
    "band.high.advice": "손목 위주의 빠른 플릭에 유리합니다. 작은 움직임으로 크게 돌 수 있지만 미세 조정이 어려우면 조준이 흔들릴 수 있습니다.",
    "band.veryHigh.name": "초고감도 · 스피드형",
    "band.veryHigh.advice": "매우 빠른 전환과 근접전에 강하지만 정밀 조준 난이도가 높습니다. 감도를 조금씩 낮춰 가며 테스트해 보세요.",
    "ads.eyebrow": "스코프 감도",
    "ads.title": "스코프(ADS) 감도 계산",
    "ads.intro":
      "발로란트는 게임 내 ADS 배율 하나로 모든 조준경 감도가 정해집니다. 현재 감도와 ADS 배율을 넣으면 스코프 배율별 권장 감도·eDPI·cm/360을 보여 줍니다.",
    "ads.multiplierLabel": "ADS 배율",
    "ads.multiplierHelp": "게임 설정의 ADS 배율 (기본 1.0, 보통 0.8~1.2)",
    "ads.submit": "스코프 감도 계산",
    "ads.useCalc": "계산기 값 사용",
    "ads.resultsTitle": "스코프 배율별 권장 감도",
    "ads.colScope": "스코프",
    "ads.colSens": "권장 스코프 감도",
    "ads.colEdpi": "스코프 eDPI",
    "ads.colCm": "cm/360",
    "ads.colIdeal": "권장 ADS 배율",
    "ads.zoom": "{zoom}×",
    "ads.baseSummary": "현재 배율 {multiplier} · 스코프 감도 {sens} · eDPI {edpi}",
    "ads.note":
      "스코프 감도는 기본 감도 × ADS 배율입니다. '권장 ADS 배율'은 화면에서 느끼는 감도를 유지하기 위한 1/배율 근사값으로 참고용입니다. 무기별 배율·FOV 차이는 인게임에서 확인하세요.",
    "ads.errDpi": "DPI는 100 ~ 20,000 사이의 정수여야 합니다.",
    "ads.errSens": "감도는 0보다 크고 10 이하여야 합니다.",
    "ads.errMultiplier": "ADS 배율은 0.1 ~ 2.0 사이여야 합니다.",
    "presets.apply": "이 값으로 계산",
    "role.duelist": "타격대",
    "role.initiator": "척후대",
    "role.controller": "전략가",
    "role.sentinel": "감시자",
    "role.igl": "지휘관(IGL)",
    "role.flex": "플렉스",
    "region.KR": "한국",
    "region.APAC": "아시아·태평양",
    "region.EMEA": "유럽·중동",
    "region.NA": "북미",
    "region.BR": "브라질",
    "region.CN": "중국",
    "region.JP": "일본",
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
    "faq.q6": "내 감도가 저감도인지 고감도인지 어떻게 알 수 있나요?",
    "faq.a6":
      "eDPI(마우스 DPI × 게임 내 감도)로 구간을 나눠 참고합니다. 발로란트 기준으로 대략 280 미만은 저감도, 280~399는 중감도, 400 이상은 고감도로 볼 수 있습니다. 계산기에 값을 넣으면 성향 구간과 cm/360, 프로 선수 중앙값과의 차이를 함께 보여 줍니다.",
    "faq.q7": "스코프(ADS) 감도는 어떻게 계산하나요?",
    "faq.a7":
      "발로란트는 게임 내 ADS 배율 하나가 모든 조준경에 적용됩니다. 스코프 감도 = 기본 감도 × ADS 배율이고, 스코프 eDPI = DPI × 스코프 감도입니다. ADS 감도 계산기에서 배율별 권장 감도와 cm/360, 화면 감도를 유지하는 참고 배율(1/배율)을 확인할 수 있습니다.",
    "footer.text": "발로란트 유저를 위해 만들었습니다. 모든 계산은 브라우저에서 실행됩니다.",
    "err.numeric": "DPI와 감도를 숫자로 입력해 주세요.",
    "err.dpi": "DPI는 100 ~ 20,000 사이의 정수여야 합니다.",
    "err.sens": "감도는 0보다 크고 10 이하여야 합니다.",
  },
  en: {
    "meta.title": "Valorant Sensitivity Calculator | eDPI, cm/360 & sensitivity profile",
    "meta.description":
      "Calculate Valorant eDPI and cm/360 locally, diagnose low, medium or high sensitivity, estimate scope (ADS) sensitivity, convert to CS2, Apex Legends and Overwatch 2, and compare 34 pro presets with team filters and one-click copy.",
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
    "presets.eyebrow": "PUBLIC SETTINGS REFERENCE",
    "presets.title": "Pro player sensitivity presets",
    "presets.intro":
      "Find pro players by name, team, role or region and compare them with your sensitivity. Tap a card to load that setting into the calculator, or use Copy setting to put the DPI and sensitivity on your clipboard.",
    "presets.count": "{count} players",
    "presets.searchLabel": "Search player or team",
    "presets.searchPlaceholder": "e.g. TenZ, T1, DRX",
    "presets.roleLabel": "Role",
    "presets.regionLabel": "Region",
    "presets.allRoles": "All roles",
    "presets.allRegions": "All regions",
    "presets.empty": "No players match these filters. Try a different name or filter.",
    "presets.note":
      "Based on public pro-settings trackers (valorantcrosshair.cc, valdb.gg and others). Settings change with patches and seasons; use them for comparison, not as a recommendation.",
    "presets.teamLabel": "Team",
    "presets.allTeams": "All teams",
    "presets.copy": "Copy setting",
    "presets.copied": "Copied",
    "presets.copyText": "{name} ({team}) — {dpi} DPI · {sens} sens · {edpi} eDPI",
    "diagnosis.eyebrow": "SENSITIVITY PROFILE",
    "diagnosis.title": "Which range is my sensitivity in?",
    "diagnosis.range": "{min}–{max} eDPI",
    "diagnosis.rangePlus": "{min}+ eDPI",
    "diagnosis.compare": "That is {delta} {direction} the pro median of {median} eDPI ({count} players).",
    "diagnosis.higher": "higher than",
    "diagnosis.lower": "lower than",
    "diagnosis.prosTitle": "Closest pro settings to your eDPI",
    "diagnosis.prosApply": "Apply {name} ({team}) · {edpi} eDPI",
    "diagnosis.prosHint": "Tap a player to load their settings into the calculator.",
    "diagnosis.prosGroup": "Closest pro settings",
    "band.groupLow": "Low sensitivity",
    "band.groupMid": "Medium sensitivity",
    "band.groupHigh": "High sensitivity",
    "band.veryLow.name": "Very low · arm aiming",
    "band.veryLow.advice": "Closer to arm and shoulder aiming with wide mouse movement. Great for precise headshots and steady tracking, but you need a large pad and desk space.",
    "band.low.name": "Low · precision",
    "band.low.advice": "A stable range that uses wrist and arm together. Strong at long range; fast 180° turns need practice.",
    "band.mid.name": "Medium · balanced",
    "band.mid.advice": "The balanced range most pros use. It covers close-range flicks and long-range precision without leaning to an extreme.",
    "band.high.name": "High · wrist flicks",
    "band.high.advice": "Good for quick wrist flicks. Small movements turn far, but micro-adjustments become harder if you have not built the control yet.",
    "band.veryHigh.name": "Very high · speed",
    "band.veryHigh.advice": "Fast turns and close fights, but precision is harder. Try lowering it step by step instead of copying a number.",
    "ads.eyebrow": "SCOPED SENSITIVITY",
    "ads.title": "Scope (ADS) sensitivity calculator",
    "ads.intro":
      "Valorant uses a single ADS multiplier for every scope. Enter your sensitivity and multiplier to see the suggested sensitivity, eDPI and cm/360 for each scope zoom.",
    "ads.multiplierLabel": "ADS multiplier",
    "ads.multiplierHelp": "In-game ADS multiplier (default 1.0, usually 0.8–1.2)",
    "ads.submit": "Calculate scoped sensitivity",
    "ads.useCalc": "Use calculator values",
    "ads.resultsTitle": "Suggested sensitivity per scope",
    "ads.colScope": "Scope",
    "ads.colSens": "Scoped sensitivity",
    "ads.colEdpi": "Scoped eDPI",
    "ads.colCm": "cm/360",
    "ads.colIdeal": "Suggested ADS multiplier",
    "ads.zoom": "{zoom}×",
    "ads.baseSummary": "Current multiplier {multiplier} · scoped {sens} · eDPI {edpi}",
    "ads.note":
      "Scoped sensitivity = base sensitivity × ADS multiplier. The suggested multiplier is a 1/zoom approximation for keeping the same on-screen feel, for reference only. Verify each weapon's zoom and FOV in game.",
    "ads.errDpi": "DPI must be a whole number between 100 and 20,000.",
    "ads.errSens": "Sensitivity must be greater than 0 and no higher than 10.",
    "ads.errMultiplier": "ADS multiplier must be between 0.1 and 2.0.",
    "presets.apply": "Use this setting",
    "role.duelist": "Duelist",
    "role.initiator": "Initiator",
    "role.controller": "Controller",
    "role.sentinel": "Sentinel",
    "role.igl": "IGL",
    "role.flex": "Flex",
    "region.KR": "Korea",
    "region.APAC": "Asia-Pacific",
    "region.EMEA": "EMEA",
    "region.NA": "North America",
    "region.BR": "Brazil",
    "region.CN": "China",
    "region.JP": "Japan",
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
    "faq.q6": "How do I know if my sensitivity is low or high?",
    "faq.a6":
      "Players compare eDPI (mouse DPI × in-game sensitivity). For Valorant, roughly below 280 is low, 280–399 is medium and 400 or more is high. The calculator shows your band, cm/360 and how far you are from the pro median.",
    "faq.q7": "How is scope (ADS) sensitivity calculated?",
    "faq.a7":
      "Valorant applies one in-game ADS multiplier to every scope. Scoped sensitivity = base sensitivity × ADS multiplier, and scoped eDPI = DPI × scoped sensitivity. The ADS calculator lists suggested scoped sensitivity, cm/360 and the 1/zoom multiplier that keeps the same on-screen feel.",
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
let adsResult = null;
let lastErrorKey = null;
let lastConverterError = null; // { key, vars } — 언어 전환 시 재번역용
let lastAdsError = null;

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
  presetList: document.getElementById("presetList"),
  presetSearch: document.getElementById("presetSearch"),
  presetTeam: document.getElementById("presetTeam"),
  presetRole: document.getElementById("presetRole"),
  presetRegion: document.getElementById("presetRegion"),
  presetEmpty: document.getElementById("presetEmpty"),
  presetCount: document.getElementById("presetCount"),
  bandGroup: document.getElementById("bandGroup"),
  bandName: document.getElementById("bandName"),
  bandRange: document.getElementById("bandRange"),
  bandAdvice: document.getElementById("bandAdvice"),
  bandMarker: document.getElementById("bandMarker"),
  bandCompare: document.getElementById("bandCompare"),
  bandPros: document.getElementById("bandPros"),
  bandProsHint: document.getElementById("bandProsHint"),
  bandProsTitle: document.getElementById("bandProsTitle"),
  adsForm: document.getElementById("adsForm"),
  adsDpi: document.getElementById("adsDpi"),
  adsSens: document.getElementById("adsSens"),
  adsMultiplier: document.getElementById("adsMultiplier"),
  adsError: document.getElementById("adsError"),
  adsResults: document.getElementById("adsResults"),
  adsBody: document.getElementById("adsBody"),
  adsBaseSummary: document.getElementById("adsBaseSummary"),
  adsUseCalcButton: document.getElementById("adsUseCalcBtn"),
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
  if (elements.presetSearch) elements.presetSearch.placeholder = t("presets.searchPlaceholder");
  fillPresetFilters();
  renderPresets();
  if (lastErrorKey) showErrorKey(lastErrorKey);
  if (lastConverterError) showConverterError(lastConverterError.key, lastConverterError.vars);
  if (lastAdsError) showAdsError(lastAdsError.key, lastAdsError.vars);
  if (currentResult) renderResult(currentResult);
  updateHistoryUI();
  if (converterResult) renderConverter(converterResult);
  if (adsResult) renderAds(adsResult);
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

/* ---------------------------------------------------- 감도 성향 진단 */
function diagnoseEdpi(edpi) {
  const value = Number(edpi);
  if (!Number.isFinite(value) || value <= 0) return SENS_BANDS[SENS_BANDS.length - 1];
  return SENS_BANDS.find((band) => value < band.max) || SENS_BANDS[SENS_BANDS.length - 1];
}

function proMedianEdpi() {
  const values = PRO_PLAYERS.map((preset) => preset.dpi * preset.sensitivity).sort((a, b) => a - b);
  if (!values.length) return 0;
  const middle = Math.floor(values.length / 2);
  return values.length % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2;
}

function bandRangeLabel(band) {
  if (band.max === Infinity) return t("diagnosis.rangePlus", { min: band.min });
  return t("diagnosis.range", { min: band.min, max: band.max - 1 });
}

/**
 * 내 eDPI와 가장 가까운 프로 선수 설정 N명.
 * 같은 거리면 eDPI가 낮은 쪽(정밀 조준형)을 먼저 보여 줍니다.
 */
function closestPros(edpi, count = 3) {
  const target = Number(edpi);
  if (!Number.isFinite(target) || target <= 0) return [];
  return PRO_PLAYERS.map((preset) => ({
    preset,
    distance: Math.abs(preset.dpi * preset.sensitivity - target),
  }))
    .sort((a, b) => {
      if (a.distance !== b.distance) return a.distance - b.distance;
      return a.preset.dpi * a.preset.sensitivity - b.preset.dpi * b.preset.sensitivity;
    })
    .slice(0, Math.max(1, count));
}

function renderClosestPros(result) {
  if (!elements.bandPros) return;
  elements.bandPros.textContent = "";
  elements.bandPros.classList.add("hidden");
  if (elements.bandProsHint) elements.bandProsHint.classList.add("hidden");
  if (elements.bandProsTitle) elements.bandProsTitle.classList.add("hidden");

  const matches = closestPros(result.edpi, 3);
  if (!matches.length) return;

  matches.forEach(({ preset, distance }) => {
    const edpi = preset.dpi * preset.sensitivity;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "pro-chip";
    button.setAttribute("aria-label", t("diagnosis.prosApply", {
      name: preset.name,
      team: preset.team,
      edpi: formatNumber(edpi, 1),
    }));

    const name = document.createElement("strong");
    name.textContent = preset.name;
    const meta = document.createElement("span");
    const diff = edpi - result.edpi;
    const sign = diff >= 0 ? "+" : "-";
    meta.textContent =
      preset.team + " · " + formatNumber(edpi, 0) + " eDPI (" + sign +
      formatNumber(Math.abs(diff), 0) + ")";

    button.append(name, meta);
    button.addEventListener("click", () => applyPreset(preset));
    elements.bandPros.append(button);
  });

  elements.bandPros.classList.remove("hidden");
  if (elements.bandProsHint) elements.bandProsHint.classList.remove("hidden");
  if (elements.bandProsTitle) elements.bandProsTitle.classList.remove("hidden");
}

function renderDiagnosis(result) {
  if (!elements.bandName || !elements.bandGroup || !result) return;

  const band = diagnoseEdpi(result.edpi);
  elements.bandGroup.textContent = t(BAND_GROUP_KEYS[band.group]);
  elements.bandGroup.className = "band-badge " + BAND_GROUP_CLASSES[band.group];
  elements.bandName.textContent = t("band." + band.id + ".name");
  elements.bandRange.textContent = bandRangeLabel(band);
  elements.bandAdvice.textContent = t("band." + band.id + ".advice");

  if (elements.bandMarker) {
    const ratio = Math.min(Math.max(result.edpi / BAND_SCALE_MAX, 0), 1);
    elements.bandMarker.style.left = (ratio * 100).toFixed(2) + "%";
  }

  if (elements.bandCompare) {
    const median = proMedianEdpi();
    if (median > 0) {
      const delta = ((result.edpi - median) / median) * 100;
      elements.bandCompare.textContent = t("diagnosis.compare", {
        count: PRO_PLAYERS.length,
        median: formatNumber(median, 0),
        delta: (delta >= 0 ? "+" : "-") + Math.abs(delta).toFixed(0) + "%",
        direction: t(delta >= 0 ? "diagnosis.higher" : "diagnosis.lower"),
      });
    } else {
      elements.bandCompare.textContent = "";
    }
  }

  renderClosestPros(result);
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
  renderDiagnosis(result);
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

/* ------------------------------------------------------- 프로 프리셋 */
function presetRoleLabel(role) {
  return t("role." + role);
}

function presetRegionLabel(region) {
  return t("region." + region);
}

function presetCm360(preset) {
  return (360 / (preset.dpi * preset.sensitivity * VALORANT_YAW)) * INCH_TO_CM;
}

function fillPresetFilters() {
  if (!elements.presetRole || !elements.presetRegion) return;

  const selectedTeam = elements.presetTeam ? elements.presetTeam.value || "all" : "all";
  const selectedRole = elements.presetRole.value || "all";
  const selectedRegion = elements.presetRegion.value || "all";

  if (elements.presetTeam) {
    const teams = Array.from(new Set(PRO_PLAYERS.map((preset) => preset.team))).sort((a, b) =>
      a.localeCompare(b, currentLang === "ko" ? "ko" : "en")
    );
    elements.presetTeam.textContent = "";
    const allTeams = document.createElement("option");
    allTeams.value = "all";
    allTeams.textContent = t("presets.allTeams");
    elements.presetTeam.appendChild(allTeams);
    teams.forEach((team) => {
      const option = document.createElement("option");
      option.value = team;
      option.textContent = team;
      elements.presetTeam.appendChild(option);
    });
    elements.presetTeam.value = teams.indexOf(selectedTeam) >= 0 ? selectedTeam : "all";
  }

  elements.presetRole.textContent = "";
  const allRoles = document.createElement("option");
  allRoles.value = "all";
  allRoles.textContent = t("presets.allRoles");
  elements.presetRole.appendChild(allRoles);
  PRESET_ROLES.forEach((role) => {
    const option = document.createElement("option");
    option.value = role;
    option.textContent = presetRoleLabel(role);
    elements.presetRole.appendChild(option);
  });
  elements.presetRole.value = PRESET_ROLES.indexOf(selectedRole) >= 0 ? selectedRole : "all";

  elements.presetRegion.textContent = "";
  const allRegions = document.createElement("option");
  allRegions.value = "all";
  allRegions.textContent = t("presets.allRegions");
  elements.presetRegion.appendChild(allRegions);
  PRESET_REGIONS.forEach((region) => {
    const option = document.createElement("option");
    option.value = region;
    option.textContent = presetRegionLabel(region);
    elements.presetRegion.appendChild(option);
  });
  elements.presetRegion.value = PRESET_REGIONS.indexOf(selectedRegion) >= 0 ? selectedRegion : "all";
}

function presetMatches(preset) {
  const query = elements.presetSearch ? elements.presetSearch.value.trim().toLowerCase() : "";
  if (query) {
    const haystack = [
      preset.name,
      preset.team,
      preset.region,
      presetRegionLabel(preset.region),
      presetRoleLabel(preset.role),
    ]
      .join(" ")
      .toLowerCase();
    if (haystack.indexOf(query) === -1) return false;
  }
  const role = elements.presetRole ? elements.presetRole.value : "all";
  if (role !== "all" && preset.role !== role) return false;
  const team = elements.presetTeam ? elements.presetTeam.value : "all";
  if (team !== "all" && preset.team !== team) return false;
  const region = elements.presetRegion ? elements.presetRegion.value : "all";
  if (region !== "all" && preset.region !== region) return false;
  return true;
}

function presetStat(label, value) {
  const wrapper = document.createElement("div");
  const term = document.createElement("dt");
  term.textContent = label;
  const detail = document.createElement("dd");
  detail.textContent = value;
  wrapper.appendChild(term);
  wrapper.appendChild(detail);
  return wrapper;
}

function renderPresets() {
  if (!elements.presetList) return;

  const visible = PRO_PLAYERS.filter(presetMatches);
  elements.presetList.textContent = "";

  visible.forEach((preset) => {
    const card = document.createElement("li");
    card.className = "preset-card";

    const head = document.createElement("div");
    head.className = "preset-head";

    const identity = document.createElement("div");
    identity.className = "preset-identity";
    const name = document.createElement("h3");
    name.className = "preset-name";
    name.textContent = preset.name;
    const meta = document.createElement("p");
    meta.className = "preset-meta";
    meta.textContent = preset.team + " · " + presetRegionLabel(preset.region);
    identity.appendChild(name);
    identity.appendChild(meta);

    const role = document.createElement("span");
    role.className = "preset-role preset-role-" + preset.role;
    role.textContent = presetRoleLabel(preset.role);

    head.appendChild(identity);
    head.appendChild(role);

    const stats = document.createElement("dl");
    stats.className = "preset-stats";
    stats.appendChild(presetStat(t("pro.dpi"), String(preset.dpi)));
    stats.appendChild(presetStat(t("pro.sens"), formatNumber(preset.sensitivity, 3)));
    stats.appendChild(presetStat("eDPI", formatNumber(preset.dpi * preset.sensitivity, 1)));
    stats.appendChild(presetStat("cm/360", formatNumber(presetCm360(preset), 1)));

    const apply = document.createElement("button");
    apply.type = "button";
    apply.className = "button button-secondary preset-apply";
    apply.textContent = t("presets.apply");
    apply.setAttribute("aria-label", preset.name + " — " + t("presets.apply"));
    apply.addEventListener("click", () => applyPreset(preset));

    const copy = document.createElement("button");
    copy.type = "button";
    copy.className = "button button-text preset-copy";
    copy.textContent = t("presets.copy");
    copy.setAttribute("aria-label", preset.name + " — " + t("presets.copy"));
    copy.addEventListener("click", () => copyPreset(preset, copy));

    const actions = document.createElement("div");
    actions.className = "preset-actions";
    actions.appendChild(apply);
    actions.appendChild(copy);

    card.appendChild(head);
    card.appendChild(stats);
    card.appendChild(actions);
    elements.presetList.appendChild(card);
  });

  if (elements.presetEmpty) {
    elements.presetEmpty.classList.toggle("hidden", visible.length > 0);
  }
  if (elements.presetCount) {
    elements.presetCount.textContent = t("presets.count", { count: visible.length });
  }
}

function applyPreset(preset) {
  elements.dpi.value = String(preset.dpi);
  elements.sensitivity.value = String(preset.sensitivity);
  clearError();
  calculate();

  if (elements.converterDpi && elements.converterSens) {
    elements.converterDpi.value = String(preset.dpi);
    elements.converterSens.value = String(preset.sensitivity);
    elements.converterGame.value = "valorant";
    clearConverterError();
    convert();
  }

  if (elements.adsDpi && elements.adsSens) {
    elements.adsDpi.value = String(preset.dpi);
    elements.adsSens.value = String(preset.sensitivity);
    clearAdsError();
    calculateAds();
  }

  if (elements.results) {
    elements.results.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

async function copyPreset(preset, button) {
  const text = t("presets.copyText", {
    name: preset.name,
    team: preset.team,
    dpi: preset.dpi,
    sens: formatNumber(preset.sensitivity, 3),
    edpi: formatNumber(preset.dpi * preset.sensitivity, 1),
  });
  const original = t("presets.copy");

  try {
    await navigator.clipboard.writeText(text);
    button.textContent = t("presets.copied");
  } catch (error) {
    button.textContent = text;
  }
  window.setTimeout(() => {
    button.textContent = original;
  }, 1600);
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

/* ------------------------------------------------------- 스코프(ADS) 감도 */
function showAdsError(key, vars) {
  lastAdsError = { key: key, vars: vars };
  elements.adsError.textContent = t(key, vars);
  elements.adsError.classList.remove("hidden");
}

function clearAdsError() {
  lastAdsError = null;
  if (!elements.adsError) return;
  elements.adsError.textContent = "";
  elements.adsError.classList.add("hidden");
}

function readAdsInput() {
  if (!elements.adsDpi || !elements.adsSens || !elements.adsMultiplier) return null;

  const dpi = Number(elements.adsDpi.value);
  const sensitivity = Number(elements.adsSens.value);
  const multiplier = Number(elements.adsMultiplier.value);

  if (!Number.isInteger(dpi) || dpi < 100 || dpi > 20000) {
    showAdsError("ads.errDpi");
    return null;
  }
  if (!Number.isFinite(sensitivity) || sensitivity <= 0 || sensitivity > 10) {
    showAdsError("ads.errSens");
    return null;
  }
  if (!Number.isFinite(multiplier) || multiplier < 0.1 || multiplier > 2) {
    showAdsError("ads.errMultiplier");
    return null;
  }

  clearAdsError();
  return { dpi, sensitivity, multiplier };
}

/* 화면에서 느끼는 감도를 유지하는 1/배율 기준 행과,
 * 현재 ADS 배율을 적용했을 때의 스코프 감도를 함께 돌려줍니다. */
function calculateAdsRows(dpi, sensitivity) {
  return SCOPE_ZOOMS.map((zoom) => {
    const idealMultiplier = 1 / zoom;
    const scopedSensitivity = sensitivity * idealMultiplier;
    return {
      zoom,
      idealMultiplier,
      sensitivity: scopedSensitivity,
      edpi: dpi * scopedSensitivity,
      cm360: cm360For(dpi, scopedSensitivity, VALORANT_YAW),
    };
  });
}

function renderAds(result) {
  if (!elements.adsBody) return;
  elements.adsBody.replaceChildren();

  result.rows.forEach((row) => {
    const tr = document.createElement("tr");
    if (Math.abs(row.idealMultiplier - result.multiplier) < 0.05) {
      tr.classList.add("is-source");
    }

    const zoomCell = document.createElement("th");
    zoomCell.scope = "row";
    zoomCell.textContent = t("ads.zoom", { zoom: row.zoom });

    const multiplierCell = document.createElement("td");
    multiplierCell.textContent = formatNumber(row.idealMultiplier, 2);

    const sensCell = document.createElement("td");
    sensCell.textContent = formatNumber(row.sensitivity, 3);

    const edpiCell = document.createElement("td");
    edpiCell.textContent = formatNumber(row.edpi, 1);

    const cmCell = document.createElement("td");
    cmCell.textContent = formatNumber(row.cm360, 1);

    tr.append(zoomCell, sensCell, edpiCell, cmCell, multiplierCell);
    elements.adsBody.appendChild(tr);
  });

  const scopedSensitivity = result.sensitivity * result.multiplier;
  elements.adsBaseSummary.textContent = t("ads.baseSummary", {
    multiplier: formatNumber(result.multiplier, 2),
    sens: formatNumber(scopedSensitivity, 3),
    edpi: formatNumber(result.dpi * scopedSensitivity, 1),
  });
  elements.adsResults.classList.remove("hidden");
}

function calculateAds() {
  const input = readAdsInput();
  if (!input) return false;

  const rows = calculateAdsRows(input.dpi, input.sensitivity);
  adsResult = {
    dpi: input.dpi,
    sensitivity: input.sensitivity,
    multiplier: input.multiplier,
    rows,
  };
  renderAds(adsResult);
  return true;
}

function useCalculatorValuesForAds() {
  if (!elements.adsDpi || !elements.adsSens) return;
  const dpi = elements.dpi.value.trim();
  const sensitivity = elements.sensitivity.value.trim();
  if (dpi) elements.adsDpi.value = dpi;
  if (sensitivity) elements.adsSens.value = sensitivity;
  if (!elements.adsMultiplier.value) elements.adsMultiplier.value = "1";
  clearAdsError();
  calculateAds();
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

if (elements.presetSearch) {
  elements.presetSearch.addEventListener("input", renderPresets);
  if (elements.presetTeam) elements.presetTeam.addEventListener("change", renderPresets);
  elements.presetRole.addEventListener("change", renderPresets);
  elements.presetRegion.addEventListener("change", renderPresets);
}

if (elements.adsForm) {
  elements.adsForm.addEventListener("submit", (event) => {
    event.preventDefault();
    calculateAds();
  });
  elements.adsDpi.addEventListener("input", clearAdsError);
  elements.adsSens.addEventListener("input", clearAdsError);
  elements.adsMultiplier.addEventListener("input", clearAdsError);
  elements.adsUseCalcButton.addEventListener("click", useCalculatorValuesForAds);
}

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

// ADS 계산기 기본값: 같은 값으로 바로 계산해 둔다 (빈 화면 방지)
if (elements.adsDpi && elements.adsSens) {
  const baseDpi = elements.dpi.value.trim() || "800";
  const baseSens = elements.sensitivity.value.trim() || "0.320";
  elements.adsDpi.value = baseDpi;
  elements.adsSens.value = baseSens;
  if (!elements.adsMultiplier.value) elements.adsMultiplier.value = "1";
  calculateAds();
}
