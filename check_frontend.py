"""프론트엔드 정적 검증: JS 문법, i18n 키 일치, DOM id 참조 일치."""

from __future__ import annotations

import re
import sys
from html.parser import HTMLParser
from pathlib import Path

import esprima

ROOT = Path(__file__).resolve().parent
HTML = (ROOT / "index.html").read_text(encoding="utf-8")
JS = (ROOT / "script.js").read_text(encoding="utf-8")


def fail(message: str) -> None:
    print("FAIL:", message)
    sys.exit(1)


# 1) JS 문법
try:
    tree = esprima.parseScript(JS).toDict()
except Exception as exc:  # noqa: BLE001
    fail(f"script.js 문법 오류: {exc}")
print("OK: script.js 문법")


# 2) HTML 구조 (여는/닫는 태그 균형)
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


# 3) I18N 키 일치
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

used_keys = set(re.findall(r'data-i18n(?:-aria-label)?="([^"]+)"', HTML))
used_keys |= set(re.findall(r'data-i18n="([^"]+)"', HTML))
js_keys = set(re.findall(r'\bt\("([a-zA-Z0-9._]+)"', JS))
js_keys |= set(re.findall(r'"(err\.[a-zA-Z]+|share\.[a-zA-Z]+|history\.[a-zA-Z]+|converter\.[a-zA-Z]+)"', JS))

missing = sorted((used_keys | js_keys) - lang_keys["ko"])
if missing:
    fail(f"정의되지 않은 i18n 키: {missing}")
unused = sorted(lang_keys["ko"] - used_keys - js_keys)
print(f"OK: i18n 키 {len(lang_keys['ko'])}개 (미사용 후보: {unused or '없음'})")


# 4) getElementById 대상이 HTML에 존재
ids = set(re.findall(r'\bid="([^"]+)"', HTML))
referenced = set(re.findall(r'getElementById\("([^"]+)"\)', JS))
missing_ids = sorted(referenced - ids)
if missing_ids:
    fail(f"HTML에 없는 id 참조: {missing_ids}")
print(f"OK: JS가 참조하는 id {len(referenced)}개 모두 존재")


# 5) 외부 스크립트/허위 광고 없음
for banned in ("adsbygoogle", "googlesyndication", "ca-pub-", "amzn.to", "affiliate"):
    if banned.lower() in (HTML + JS).lower():
        fail(f"금지된 광고/제휴 코드 발견: {banned}")
print("OK: 광고·제휴 코드 없음")

print("\nALL CHECKS PASSED")
