/* ─────────────────────────────────────────────────────────────
 * 수익화 설정 (직접 채워 넣는 파일)
 *
 * 아래 값이 비어 있으면 사이트에는 광고도 제휴 배너도 전혀 표시되지 않습니다.
 * 값은 반드시 본인이 실제로 발급받은 것만 넣으세요. 예시/가짜 ID를 넣으면
 * 광고 정책 위반이 될 수 있습니다.
 *
 * AdSense: https://adsense.google.com → 사이트 추가 → 광고 단위 만들기
 *   adsenseClientId 예: ca-pub- + 16자리 숫자
 *   adsenseSlotId   예: 10자리 숫자
 *
 * 제휴: 쿠팡 파트너스·아마존 어소시에이트 등에서 받은 링크를 넣으세요.
 *   affiliateBanner.url 이 https:// 로 시작해야 표시됩니다.
 * ───────────────────────────────────────────────────────────── */
window.MONETIZATION_CONFIG = {
  // Google AdSense
  adsenseClientId: "",
  adsenseSlotId: "",

  // 제휴 배너
  affiliateBanner: {
    url: "",
    imageUrl: "",
    alt: "",
    label: "",
    disclosure: "",
  },
};
