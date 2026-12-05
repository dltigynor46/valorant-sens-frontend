/* 수익화 렌더러
 *
 * monetization.config.js 의 값이 올바르게 채워졌을 때만 광고/제휴 배너를 그립니다.
 * 값이 비어 있거나 형식이 틀리면 아무 요소도 만들지 않고, 컨테이너도 숨긴 채로 둡니다.
 */
(function () {
  "use strict";

  var config = window.MONETIZATION_CONFIG || {};
  var AD_CLIENT_PATTERN = /^ca-pub-\d{16}$/;
  var AD_SLOT_PATTERN = /^\d{8,12}$/;
  var ADSENSE_SCRIPT_ID = "adsbygoogle-js";

  function text(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  function isUsableHttpsUrl(value) {
    var raw = text(value);
    if (!raw) return false;
    if (/example\.com|placeholder|your-|test-/i.test(raw)) return false;
    try {
      var parsed = new URL(raw);
      return parsed.protocol === "https:";
    } catch (error) {
      return false;
    }
  }

  function loadAdSenseScript(clientId) {
    if (document.getElementById(ADSENSE_SCRIPT_ID)) return;
    var script = document.createElement("script");
    script.id = ADSENSE_SCRIPT_ID;
    script.async = true;
    script.crossOrigin = "anonymous";
    script.src =
      "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" +
      encodeURIComponent(clientId);
    document.head.appendChild(script);
  }

  function mountAdSense() {
    var clientId = text(config.adsenseClientId);
    var slotId = text(config.adsenseSlotId);
    if (!AD_CLIENT_PATTERN.test(clientId) || !AD_SLOT_PATTERN.test(slotId)) return;

    var container = document.getElementById("adSlot");
    if (!container) return;

    var unit = document.createElement("ins");
    unit.className = "adsbygoogle";
    unit.style.display = "block";
    unit.setAttribute("data-ad-client", clientId);
    unit.setAttribute("data-ad-slot", slotId);
    unit.setAttribute("data-ad-format", "auto");
    unit.setAttribute("data-full-width-responsive", "true");

    container.appendChild(unit);
    container.hidden = false;
    loadAdSenseScript(clientId);

    window.adsbygoogle = window.adsbygoogle || [];
    window.adsbygoogle.push({});
  }

  function mountAffiliateBanner() {
    var banner = config.affiliateBanner || {};
    if (!isUsableHttpsUrl(banner.url)) return;

    var container = document.getElementById("affiliateSlot");
    if (!container) return;

    var link = document.createElement("a");
    link.className = "affiliate-banner";
    link.href = text(banner.url);
    link.target = "_blank";
    link.rel = "sponsored noopener noreferrer";

    if (isUsableHttpsUrl(banner.imageUrl)) {
      var image = document.createElement("img");
      image.className = "affiliate-banner-image";
      image.src = text(banner.imageUrl);
      image.alt = text(banner.alt) || text(banner.label) || "제휴 배너";
      image.loading = "lazy";
      image.addEventListener("error", function () {
        image.remove();
      });
      link.appendChild(image);
    }

    var label = text(banner.label);
    if (label) {
      var title = document.createElement("span");
      title.className = "affiliate-banner-label";
      title.textContent = label;
      link.appendChild(title);
    }

    var disclosure = text(banner.disclosure) || "이 배너는 제휴 링크이며, 구매 시 일정 수수료를 받을 수 있습니다.";
    var note = document.createElement("small");
    note.className = "affiliate-banner-note";
    note.textContent = disclosure;

    container.appendChild(link);
    container.appendChild(note);
    container.hidden = false;
  }

  function init() {
    try {
      mountAdSense();
    } catch (error) {
      /* 광고 실패가 사이트 동작을 막지 않게 */
    }
    try {
      mountAffiliateBanner();
    } catch (error) {
      /* 배너 실패도 무시 */
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
