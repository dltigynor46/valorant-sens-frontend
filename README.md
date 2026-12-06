# Valorant Sensitivity Calculator

발로란트 마우스 감도를 이해하기 위한 가볍고 개인정보 친화적인 계산기입니다.
모든 계산은 브라우저에서 실행되며, 핵심 기능에 백엔드가 필요하지 않습니다.

**Live:** <https://dltigynor46.github.io/valorant-sens-frontend/>

## 주요 기능

- **eDPI** (`DPI × 게임 내 감도`)와 **cm/360**(360° 회전에 필요한 마우스 이동 거리) 계산
- **감도 성향 진단** — eDPI 5단계 구간(초저감도·저감도·중감도·고감도·초고감도)을 저/중/고 3그룹으로 보여 주고, cm/360·프로 선수 중앙값과의 차이를 함께 표시
- **스코프(ADS) 감도 계산** — 기본 감도와 ADS 배율로 조준경 배율별 권장 감도·eDPI·cm/360 계산
- 현재 감도 주변 **±20% 시험 범위** 표시 — “정답”이 아니라 비교용
- **한국어 / 영어 UI** — 브라우저 언어 자동 감지, KO·EN 토글, 선택값 `localStorage` 저장
- **게임 간 감도 변환** — CS2, Apex Legends, Overwatch 2 ↔ VALORANT를 같은 cm/360 기준으로 환산
- 최근 10개 계산을 **현재 브라우저에만** 저장
- DPI·감도를 담은 **공유 링크** 생성 (`?dpi=800&sens=0.32&lang=ko`)
- 참고용 **프로 선수 감도 프리셋 34명** — 이름·팀 검색, 팀·역할·지역 필터, 카드를 누르면 계산기에 적용, **설정 복사** 버튼으로 클립보드 복사
- **검색 유입(SEO)** — canonical, OpenGraph/Twitter 카드, JSON-LD(WebApplication·FAQPage), `sitemap.xml`·`robots.txt`
- **수익화 설정 분리** — `monetization.config.js` 에 실제 AdSense/제휴 값을 넣을 때만 광고·배너가 표시되고, 비어 있으면 흔적도 남지 않음

## 계산 방식

```text
eDPI   = DPI × sensitivity
cm/360 = (360 / (eDPI × yaw)) × 2.54
```

`yaw`는 감도 1에서 마우스 1카운트당 회전 각도입니다.

ADS(스코프) 감도:

```text
스코프 감도     = sensitivity × ADS 배율
스코프 eDPI     = DPI × 스코프 감도
권장 ADS 배율   = 1 / 스코프 배율   (화면에서 느끼는 감도를 유지하는 근사값)
```

감도 구간(참고): eDPI 0–179 초저감도, 180–279 저감도, 280–399 중감도, 400–599 고감도, 600+ 초고감도.

| 게임 | yaw (°/count) | 비고 |
| --- | --- | --- |
| VALORANT | 0.07 | 커뮤니티 측정 |
| Counter-Strike 2 | 0.022 | 게임 파일 기준 |
| Apex Legends | 0.022 | CS2와 동일 (커뮤니티 측정) |
| Overwatch 2 | 0.0066 | 커뮤니티 측정 |

같은 DPI에서 감도를 변환하는 식은 `새 감도 = 기존 감도 × (기존 게임 yaw ÷ 새 게임 yaw)` 입니다.
예: `1600 DPI · 0.125` → eDPI 200.00, cm/360 65.31 cm, CS2 감도 0.398.

시험 범위는 입력 감도의 80% / 100% / 120%입니다. 개인화된 추천이나 과학적으로 검증된 값이 아니라 통제된 연습을 위한 출발점입니다.

## 실행

빌드 단계가 없습니다.

1. 이 저장소를 클론하거나 내려받습니다.
2. `index.html`을 최신 브라우저로 열거나, 아무 정적 웹 서버로 디렉터리를 서빙합니다.
3. DPI와 감도를 입력하고 **감도 계산하기**를 누릅니다.

## 배포

GitHub Pages, Vercel, Netlify 등 정적 호스팅이면 어디서든 동작합니다.
계산과 기록이 브라우저에만 있으므로 API 키·DB·서버 환경 변수가 필요 없습니다.

## 검증

```bash
pip install esprima
python check_frontend.py
```

다음을 확인합니다.

- JS 4개 파일(`script.js`, `pro-presets.js`, `monetization.config.js`, `monetization.js`) 문법 오류 없음 (esprima 파싱)
- `index.html` 태그 균형
- 한국어/영어 번역 키 148개가 서로 일치하고 모두 정의됨
- JS가 참조하는 DOM id가 HTML에 모두 존재
- 감도 구간 5단계가 빈틈·겹침 없이 이어지고(0 → 600+, 마지막은 Infinity), 구간별 문구가 정의됨
- ADS 계산기의 스코프 배율 목록과 계산 함수가 존재
- canonical·OG·Twitter·JSON-LD·`sitemap.xml`·`robots.txt` 존재와 값 일치
- 프로 프리셋 30명 이상, 이름 중복 없음, DPI/감도/역할/지역 값 유효
- 수익화 설정 기본값이 비어 있고, 가짜 AdSense ID·허위 제휴 링크가 없음
- 광고/제휴 코드가 페이지 본문(`index.html`·`script.js`·`pro-presets.js`)에 하드코딩되지 않음

## 프로 감도 프리셋 관리

선수 데이터는 `pro-presets.js` 의 `window.PRO_PRESETS` 배열에 있습니다.

```js
{ name: "TenZ", team: "T1", region: "NA", role: "duelist", dpi: 1600, sensitivity: 0.1 }
```

- `role`: `duelist` / `initiator` / `controller` / `sentinel` / `igl` / `flex`
- `region`: `KR` / `APAC` / `EMEA` / `NA` / `BR` / `CN` / `JP`

값은 [valorantcrosshair.cc](https://valorantcrosshair.cc/pro-edpi-list/) 프로 eDPI 목록(2026)을 기준으로 하고 valdb.gg·spikelab.pro·goatsetting.com 으로 교차 확인했습니다. 선수 설정은 시즌마다 바뀌므로 주기적으로 갱신하고, 화면에도 "참고용" 고지를 유지하세요. 수정 후 `python check_frontend.py` 로 형식을 검증합니다.

## 수익화 켜기

`monetization.config.js` 는 커밋되어 있지만 값은 모두 비어 있습니다. 실제 발급받은 값만 채우세요.

```js
window.MONETIZATION_CONFIG = {
  adsenseClientId: "ca-pub-1234567890123456", // 본인 AdSense 게시자 ID (16자리)
  adsenseSlotId: "1234567890",               // 광고 단위 ID
  affiliateBanner: {
    url: "https://...",        // 쿠팡 파트너스·아마존 등 제휴 링크 (https 필수)
    imageUrl: "",             // 배너 이미지 (선택)
    alt: "",
    label: "",
    disclosure: "",            // 비우면 기본 제휴 고지 문구 사용
  },
};
```

- 값이 비어 있거나 형식이 틀리면 `monetization.js` 가 아무 요소도 만들지 않아 광고 자리가 페이지에 남지 않습니다.
- AdSense ID는 `ca-pub-` + 숫자 16자리, 슬롯 ID는 숫자 8~12자리만 허용합니다.
- 제휴 링크는 `https://` 만 허용하고 `example.com` 같은 자리표시자는 거부합니다.
- **가짜 ID나 허위 제휴 링크를 넣지 마세요.** 광고 정책 위반·계정 정지로 이어질 수 있습니다.

## 다국어 문구 수정

화면 문구는 `index.html`의 `data-i18n="키"`(또는 `data-i18n-aria-label`)와
`script.js`의 `I18N.ko` / `I18N.en` 객체로 관리합니다. 두 언어에 같은 키가
있어야 하며, `python check_frontend.py`가 누락을 잡아 줍니다.

## 제품 원칙

광고와 제휴는 **설정 파일로만** 켜집니다. 저장소에는 실제 ID·링크가 들어 있지 않으며, 값이 없을 때는 빈 광고 영역이나 깨진 배너가 보이지 않습니다. 실제 목적지와 고지 문구가 준비된 뒤에만 값을 채우세요.

## 검색 노출(SEO)

- `https://dltigynor46.github.io/valorant-sens-frontend/sitemap.xml` 과 `robots.txt` 가 배포됩니다.
- [Google Search Console](https://search.google.com/search-console), [네이버 서치어드바이저](https://searchadvisor.naver.com)에 사이트를 등록하고 sitemap을 제출하면 색인이 빨라집니다.
- 페이지 내용(프리셋 등)을 크게 바꿨을 때는 `sitemap.xml` 의 `lastmod` 도 갱신하세요.
- 구조화 데이터(JSON-LD)의 FAQ 문구는 화면의 FAQ와 같게 유지해야 합니다. 문구를 바꿀 때 둘을 함께 수정하세요.

## 참고

- 변환은 **힙파이어(비조준) 기준**입니다. 조준경(ADS)은 별도의 ADS 계산기에서 다루며, 권장 배율은 1/배율 근사값입니다. FOV, 마우스 가속은 반영되지 않습니다.
- yaw 값 중 일부는 커뮤니티 측정값이므로 아주 근접한 참고값으로 다뤄 주세요.
- 현재 MVP는 정적 우선입니다. 향후 서버 기능을 위한 FastAPI 백엔드 저장소가 별도로 있지만, 계산기 UI는 그것에 의존하지 않습니다.
