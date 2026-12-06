"""프론트엔드 정적 검증: JS 문법, i18n, DOM id, SEO 태그, 프로 프리셋, 수익화 설정.

실행: python check_frontend.py
"""

from __future__ import annotations

import json
import re
import sys
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path

import esprima

ROOT = Path(__file__).resolve().parent
CANONICAL = "https://dltigynor46.github.io/valorant-sens-frontend/"

HTML = (ROOT / "index.html").read_text(encoding="utf-8")
JS = (ROOT / "script.js").read_text(encoding="utf-8")
PRESETS_JS = (ROOT / "pro-presets.js").read_text(encoding="utf-8")
CONFIG_JS = (ROOT / "monetization.config.js").read_text(encoding="utf-8")
MONETIZATION_JS = (ROOT / "monetization.js").read_text(encoding="utf-8")

ROLES = {"duelist", "initiator", "controller", "sentinel", "igl", "flex"}
REGIONS = {"KR", "APAC", "EMEA", "NA", "BR", "CN", "JP"}
MIN_PRESETS = 30


def fail(message: str) -> None:
    print("FAIL:", message)
    sys.exit(1)


def parse_js(label: str, source: str) -> dict:
    try:
        return esprima.parseScript(source).toDict()
    except Exception as exc:  # noqa: BLE001
        fail(f"{label} 문법 오류: {exc}")


def walk(node):
    """esprima AST(dict/list)를 재귀 순회한다."""
    if isinstance(node, dict):
        yield node
        for value in node.values():
            yield from walk(value)
    elif isinstance(node, list):
        for value in node:
            yield from walk(value)


# 1) JS 문법 ---------------------------------------------------------------
tree = parse_js("script.js", JS)
parse_js("pro-presets.js", PRESETS_JS)
parse_js("monetization.config.js", CONFIG_JS)
parse_js("monetization.js", MONETIZATION_JS)
print("OK: JS 4개 파일 문법")


# 2) HTML 구조 (여는/닫는 태그 균형) --------------------------------------
VOID = {
    "area", "base", "br", "col", "embed", "hr", "img", "input",
    "link", "meta", "param", "source", "track", "wbr",
}


class Balance(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.stack: list[str] = []
        self.errors: list[str] = []

    def handle_starttag(self, tag, attrs):
        if tag not in VOID:
            self.stack.append(tag)

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        if not self.stack:
            self.errors.append(f"닫는 태그만 있음: </{tag}>")
            return
        if self.stack[-1] != tag:
            self.errors.append(f"태그 불일치: 기대 </{self.stack[-1]}> 인데 </{tag}>")
            if tag in self.stack:
                while self.stack and self.stack.pop() != tag:
                    pass
            return
        self.stack.pop()


parser = Balance()
parser.feed(HTML)
if parser.errors:
    fail("; ".join(parser.errors))
if parser.stack:
    fail(f"닫히지 않은 태그: {parser.stack}")
print("OK: index.html 태그 균형")


# 3) I18N 키 일치 ---------------------------------------------------------
def find_object(node, name):
    if isinstance(node, dict):
        if node.get("type") == "VariableDeclarator" and node.get("id", {}).get("name") == name:
            return node["init"]
        for value in node.values():
            found = find_object(value, name)
            if found:
                return found
    elif isinstance(node, list):
        for value in node:
            found = find_object(value, name)
            if found:
                return found
    return None


i18n_node = find_object(tree, "I18N")
if not i18n_node or i18n_node.get("type") != "ObjectExpression":
    fail("I18N 객체를 찾지 못했습니다")

lang_keys: dict[str, set[str]] = {}


def key_name(node):
    return node.get("value") or node.get("name")


for prop in i18n_node["properties"]:
    lang = key_name(prop["key"])
    keys = {key_name(p["key"]) for p in prop["value"]["properties"]}
    lang_keys[lang] = keys

if set(lang_keys) != {"ko", "en"}:
    fail(f"언어 키가 ko/en 이 아님: {sorted(lang_keys)}")
if lang_keys["ko"] != lang_keys["en"]:
    only_ko = sorted(lang_keys["ko"] - lang_keys["en"])
    only_en = sorted(lang_keys["en"] - lang_keys["ko"])
    fail(f"ko/en 키 불일치 ko만={only_ko} en만={only_en}")

used_keys = set(re.findall(r'data-i18n(?:-aria-label|-placeholder)?="([^"]+)"', HTML))
js_keys = set(re.findall(r'\bt\("([a-zA-Z0-9_]+(?:\.[a-zA-Z0-9_]+)*)"', JS))
js_keys |= set(re.findall(r'"(err\.[a-zA-Z]+|share\.[a-zA-Z]+|history\.[a-zA-Z]+|converter\.[a-zA-Z]+)"', JS))
js_keys |= {f"role.{role}" for role in ROLES}
js_keys |= {f"region.{region}" for region in REGIONS}

missing = sorted((used_keys | js_keys) - lang_keys["ko"])
if missing:
    fail(f"정의되지 않은 i18n 키: {missing}")
unused = sorted(lang_keys["ko"] - used_keys - js_keys)
print(f"OK: i18n 키 {len(lang_keys['ko'])}개 (미사용 후보: {unused or '없음'})")


# 4) getElementById 대상이 HTML에 존재 -----------------------------------
ids = set(re.findall(r'\bid="([^"]+)"', HTML))
referenced = set(re.findall(r'getElementById\("([^"]+)"\)', JS))
missing_ids = sorted(referenced - ids)
if missing_ids:
    fail(f"HTML에 없는 id 참조: {missing_ids}")
print(f"OK: JS가 참조하는 id {len(referenced)}개 모두 존재")


# 5) SEO: canonical / OG / Twitter / JSON-LD / sitemap / robots ----------
for required in (
    f'<link rel="canonical" href="{CANONICAL}">',
    f'<meta property="og:url" content="{CANONICAL}">',
    '<meta property="og:type" content="website">',
    '<meta property="og:title"',
    '<meta property="og:description"',
    '<meta property="og:site_name"',
    '<meta name="twitter:card"',
    '<meta name="twitter:title"',
    '<meta name="twitter:description"',
    '<meta name="robots" content="index,follow',
):
    if required not in HTML:
        fail(f"SEO 태그 누락: {required}")

ld_blocks = re.findall(
    r'<script type="application/ld\+json">(.*?)</script>', HTML, flags=re.DOTALL
)
if not ld_blocks:
    fail("JSON-LD 구조화 데이터가 없습니다")
try:
    ld_data = json.loads(ld_blocks[0])
except json.JSONDecodeError as exc:
    fail(f"JSON-LD 파싱 실패: {exc}")
types = {
    item.get("@type")
    for item in ld_data.get("@graph", [])
    if isinstance(item, dict)
}
if "WebApplication" not in types:
    fail(f"JSON-LD 에 WebApplication 이 없습니다: {types}")
if "FAQPage" not in types:
    fail(f"JSON-LD 에 FAQPage 가 없습니다: {types}")

sitemap_path = ROOT / "sitemap.xml"
if not sitemap_path.exists():
    fail("sitemap.xml 이 없습니다")
sitemap_root = ET.parse(sitemap_path).getroot()
namespace = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
locs = [node.text for node in sitemap_root.findall("sm:url/sm:loc", namespace)]
if locs != [CANONICAL]:
    fail(f"sitemap.xml 의 loc 가 canonical 과 다릅니다: {locs}")
lastmods = [node.text for node in sitemap_root.findall("sm:url/sm:lastmod", namespace)]
if not lastmods or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", lastmods[0] or ""):
    fail(f"sitemap.xml 의 lastmod 가 올바르지 않습니다: {lastmods}")

robots_path = ROOT / "robots.txt"
if not robots_path.exists():
    fail("robots.txt 가 없습니다")
robots = robots_path.read_text(encoding="utf-8")
if f"Sitemap: {CANONICAL}sitemap.xml" not in robots:
    fail("robots.txt 에 sitemap 주소가 없습니다")
if "Disallow: /" in robots:
    fail("robots.txt 가 전체를 차단하고 있습니다")
print("OK: SEO 태그·JSON-LD·sitemap·robots")


# 6) 프로 프리셋 데이터 ---------------------------------------------------
def find_presets(node):
    for item in walk(node):
        if item.get("type") != "AssignmentExpression":
            continue
        left = item.get("left", {})
        if (
            left.get("type") == "MemberExpression"
            and left.get("object", {}).get("name") == "window"
            and left.get("property", {}).get("name") == "PRO_PRESETS"
            and item.get("right", {}).get("type") == "ArrayExpression"
        ):
            return item["right"]
    return None


presets_node = find_presets(parse_js("pro-presets.js", PRESETS_JS))
if not presets_node:
    fail("pro-presets.js 에서 window.PRO_PRESETS 배열을 찾지 못했습니다")

presets = []
for element in presets_node["elements"]:
    if element.get("type") != "ObjectExpression":
        fail("PRO_PRESETS 항목이 객체가 아닙니다")
    record = {}
    for prop in element["properties"]:
        name = key_name(prop["key"])
        value_node = prop["value"]
        record[name] = value_node.get("value")
    presets.append(record)

if len(presets) < MIN_PRESETS:
    fail(f"프로 프리셋이 {len(presets)}명뿐입니다 (최소 {MIN_PRESETS}명)")

names = [preset.get("name", "") for preset in presets]
if len({name.lower() for name in names}) != len(names):
    fail("프로 프리셋에 중복 선수가 있습니다")
for preset in presets:
    label = preset.get("name", "?")
    if not re.fullmatch(r"[A-Za-z0-9가-힣_. -]{2,20}", label):
        fail(f"선수 이름이 올바르지 않습니다: {label!r}")
    if preset.get("role") not in ROLES:
        fail(f"{label}: role 이 올바르지 않습니다 ({preset.get('role')!r})")
    if preset.get("region") not in REGIONS:
        fail(f"{label}: region 이 올바르지 않습니다 ({preset.get('region')!r})")
    if not isinstance(preset.get("team"), str) or not preset["team"].strip():
        fail(f"{label}: team 이 비어 있습니다")
    dpi = preset.get("dpi")
    sens = preset.get("sensitivity")
    if not isinstance(dpi, (int, float)) or int(dpi) != dpi or not 100 <= dpi <= 20000:
        fail(f"{label}: dpi 가 올바르지 않습니다 ({dpi!r})")
    if not isinstance(sens, (int, float)) or not 0 < sens <= 5:
        fail(f"{label}: sensitivity 가 올바르지 않습니다 ({sens!r})")
print(f"OK: 프로 프리셋 {len(presets)}명 (역할 {len(ROLES)}종, 지역 {len(REGIONS)}종)")


# 7) 수익화 설정: 가짜 ID·허위 제휴 링크 금지 ----------------------------
def find_config(node):
    for item in walk(node):
        if item.get("type") != "AssignmentExpression":
            continue
        left = item.get("left", {})
        if (
            left.get("type") == "MemberExpression"
            and left.get("object", {}).get("name") == "window"
            and left.get("property", {}).get("name") == "MONETIZATION_CONFIG"
            and item.get("right", {}).get("type") == "ObjectExpression"
        ):
            return item["right"]
    return None


config_node = find_config(parse_js("monetization.config.js", CONFIG_JS))
if not config_node:
    fail("monetization.config.js 에서 window.MONETIZATION_CONFIG 를 찾지 못했습니다")

config: dict = {}
for prop in config_node["properties"]:
    name = key_name(prop["key"])
    node = prop["value"]
    if node.get("type") == "ObjectExpression":
        config[name] = {key_name(p["key"]): p["value"].get("value") for p in node["properties"]}
    else:
        config[name] = node.get("value")

for required_key in ("adsenseClientId", "adsenseSlotId", "affiliateBanner"):
    if required_key not in config:
        fail(f"수익화 설정에 {required_key} 가 없습니다")

banner = config.get("affiliateBanner") or {}
for required_key in ("url", "imageUrl", "alt", "label", "disclosure"):
    if required_key not in banner:
        fail(f"affiliateBanner 에 {required_key} 가 없습니다")

PLACEHOLDER = re.compile(r"x{4,}|0{8,}|example\.com|placeholder|your-|test-", re.IGNORECASE)


def check_value(field: str, value) -> None:
    if value in (None, ""):
        return
    if not isinstance(value, str):
        fail(f"{field} 는 문자열이어야 합니다")
    if PLACEHOLDER.search(value):
        fail(f"{field} 에 예시/가짜 값이 들어 있습니다: {value!r}")


check_value("adsenseClientId", config.get("adsenseClientId"))
check_value("adsenseSlotId", config.get("adsenseSlotId"))

client_id = config.get("adsenseClientId") or ""
slot_id = config.get("adsenseSlotId") or ""
if client_id and not re.fullmatch(r"ca-pub-\d{16}", client_id):
    fail(f"adsenseClientId 형식이 아닙니다: {client_id!r}")
if slot_id and not re.fullmatch(r"\d{8,12}", slot_id):
    fail(f"adsenseSlotId 형식이 아닙니다: {slot_id!r}")
if bool(client_id) != bool(slot_id):
    fail("adsenseClientId 와 adsenseSlotId 는 둘 다 비우거나 둘 다 채워야 합니다")

for key in ("url", "imageUrl"):
    check_value(f"affiliateBanner.{key}", banner.get(key))
    value = banner.get(key) or ""
    if value and not value.startswith("https://"):
        fail(f"affiliateBanner.{key} 는 https:// 로 시작해야 합니다: {value!r}")

for banned in ("ca-pub-", "adsbygoogle", "googlesyndication", "amzn.to", "partners.coupang.com"):
    if banned.lower() in (HTML + JS + PRESETS_JS).lower():
        fail(f"광고/제휴 코드가 페이지 본문에 하드코딩되어 있습니다: {banned}")
print("OK: 수익화 설정 (기본값 비어 있음, 가짜 ID·허위 링크 없음)")


# 8) 수익화 슬롯·스크립트 연결 -------------------------------------------
for element_id in ("adSlot", "affiliateSlot"):
    pattern = re.compile(rf'<aside id="{element_id}"[^>]*\bhidden\b')
    if not pattern.search(HTML):
        fail(f"수익화 슬롯 #{element_id} 가 hidden 상태로 존재하지 않습니다")
for script in ("pro-presets.js", "script.js", "monetization.config.js", "monetization.js"):
    if f'{script}?v=' not in HTML:
        fail(f"index.html 에 {script} 스크립트가 연결되지 않았습니다")
print("OK: 수익화 슬롯·스크립트 연결")

# 9) 감도 성향 진단·ADS 감도 계산기 -------------------------------------
SENS_BAND_IDS = ["veryLow", "low", "mid", "high", "veryHigh"]
band_block = re.search(r"const SENS_BANDS = \[(.*?)\];", JS, re.DOTALL)
if not band_block:
    fail("script.js 에 SENS_BANDS 정의가 없습니다")
bands = re.findall(
    r'id: "(\w+)", group: "(\w+)", min: (\d+), max: (Infinity|\d+)',
    band_block.group(1),
)
if [band[0] for band in bands] != SENS_BAND_IDS:
    fail(f"감도 구간 id 가 예상과 다릅니다: {[band[0] for band in bands]}")
if {band[1] for band in bands} != {"low", "mid", "high"}:
    fail(f"감도 구간 그룹이 low/mid/high 가 아닙니다: {bands}")
previous_max = 0
for band_id, _group, minimum, maximum in bands:
    if int(minimum) != previous_max:
        fail(f"감도 구간이 끊겼거나 겹칩니다: {band_id} min={minimum} (이전 max={previous_max})")
    previous_max = None if maximum == "Infinity" else int(maximum)
if previous_max is not None:
    fail("마지막 감도 구간의 max 는 Infinity 여야 합니다")
for band_id in SENS_BAND_IDS:
    for suffix in ("name", "advice"):
        key = f"band.{band_id}.{suffix}"
        if key not in lang_keys["ko"]:
            fail(f"감도 구간 문구가 없습니다: {key}")
for key in ("band.groupLow", "band.groupMid", "band.groupHigh", "diagnosis.compare", "diagnosis.range"):
    if key not in lang_keys["ko"]:
        fail(f"감도 진단 i18n 키가 없습니다: {key}")
if "function diagnoseEdpi" not in JS or "function proMedianEdpi" not in JS:
    fail("감도 진단 함수(diagnoseEdpi / proMedianEdpi)가 없습니다")

scope_block = re.search(r"const SCOPE_ZOOMS = \[([^\]]+)\]", JS)
if not scope_block:
    fail("SCOPE_ZOOMS 정의가 없습니다")
zooms = [part.strip() for part in scope_block.group(1).split(",") if part.strip()]
if zooms != ["1.25", "1.5", "2.5", "4", "5"]:
    fail(f"스코프 배율 목록이 예상과 다릅니다: {zooms}")
for key in ("ads.submit", "ads.colScope", "ads.colIdeal", "ads.errMultiplier", "ads.baseSummary"):
    if key not in lang_keys["ko"]:
        fail(f"ADS 계산 i18n 키가 없습니다: {key}")
for element_id in ("adsForm", "adsMultiplier", "adsResults", "adsBody", "presetTeam", "bandName"):
    if f'id="{element_id}"' not in HTML:
        fail(f"index.html 에 #{element_id} 가 없습니다")
if "function calculateAds" not in JS or "function renderDiagnosis" not in JS:
    fail("ADS/감도 진단 렌더링 함수가 없습니다")
print("OK: 감도 구간 5단계·ADS 계산기·팀 필터")

print("\nALL CHECKS PASSED")
