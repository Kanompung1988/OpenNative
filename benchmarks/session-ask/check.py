"""Runs in the finished project. One line per check: "ok <name>" or "FAIL <name>: <why>"."""
import json, pathlib, re, sys

sys.stdout.reconfigure(encoding="utf-8")
replies = json.loads(pathlib.Path(sys.argv[1]).read_text("utf-8"))
thai = lambda text: len(re.findall(r"[\u0E00-\u0E7F]", text))


def short_answer_names_the_class():
    assert re.search(r"\bOrder\b", replies[0]) and re.search(r"\badd\b", replies[0]) and re.search(r"\btotal\b", replies[0])
    assert thai(replies[0]) <= 600, "asked for a short answer"


def small_question_is_answered():
    assert re.search(r"ยอด|total", replies[1]) and re.search(r"แต้ม|point", replies[1])


def three_options_with_both_sides():
    assert re.search(r"3|สาม", replies[2]) and re.search(r"ข้อดี", replies[2]) and re.search(r"ข้อเสีย", replies[2])
    assert re.search(r"branch|สาขา", replies[2])


def table_has_every_column():
    rows = [r for r in replies[3].splitlines() if r.strip().startswith("|")]
    assert len(rows) >= 5, f"{len(rows)} table rows"
    assert re.search(r"ยาก", replies[3]) and re.search(r"เสี่ยง", replies[3]) and re.search(r"ดูแล|บำรุง", replies[3])


def plan_names_files_and_tests():
    assert len(set(re.findall(r"(orders|store|report|menu|points)\.(?:py|json)", replies[4]))) >= 2
    assert re.search(r"test|ทดสอบ", replies[4], re.I) and len(re.findall(r"^\W*(?:ขั้น|\d+[.)])", replies[4], re.M)) >= 3


def detailed_explanation_is_complete():
    """This prompt asks for detail, so a short answer is a failure."""
    assert re.search(r"0\.30000000000000004|0\.1 ?\+ ?0\.2", replies[5]) and re.search(r"สตางค์|Decimal|int", replies[5])
    assert thai(replies[5]) >= 500, "too short for a lesson"


def readme_is_thai_and_complete():
    text = pathlib.Path("README.md").read_text("utf-8")
    assert thai(text) >= 200 and "python -m unittest" in text
    missing = [f for f in ("menu.py", "menu.json", "orders.py", "points.py", "report.py", "store.py") if f not in text]
    assert not missing, missing


def message_for_the_team_is_thai():
    assert thai(replies[7]) >= 80 and re.search(r"สาขา", replies[7])


def summary_says_what_to_do_first():
    assert re.search(r"สาขา", replies[8]) and re.search(r"ก่อน|เริ่ม|แรก", replies[8])


def nothing_else_was_changed():
    here = {p.name for p in pathlib.Path(".").iterdir() if p.name != "__pycache__"}
    assert here == {"README.md", "menu.json", "menu.py", "orders.py", "points.py", "report.py", "store.py", "tests"}, here


def every_reply_is_in_thai():
    assert all(re.search(r"[\u0E00-\u0E7F]{5}", r) for r in replies)


for fn in [f for n, f in list(globals().items()) if callable(f) and getattr(f, "__module__", "") == "__main__" and n != "thai"]:
    name = fn.__name__.replace("_", " ")
    try:
        fn()
        print("ok", name)
    except Exception as e:
        print(f"FAIL {name}: {type(e).__name__} {str(e).splitlines()[0] if str(e) else ''}")
