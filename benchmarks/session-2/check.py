"""Runs in the finished project. One line per check: "ok <name>" or "FAIL <name>: <why>"."""
import csv, io, json, pathlib, re, subprocess, sys
from datetime import datetime, timedelta

sys.stdout.reconfigure(encoding="utf-8")
sys.path.insert(0, ".")
replies = json.loads(pathlib.Path(sys.argv[1]).read_text("utf-8"))
language = sys.argv[2] if len(sys.argv) > 2 else "th"
# What to look for in replies written in each language. The rest of the checks are the same for all.
W = {
    "th": dict(touching=r"ต่อกัน|ติดกัน|พอดี", start=r"start|เริ่ม", end=r"end|จบ|สิ้นสุด", order=r"ก่อน|หลัง|น้อยกว่า|มากกว่า|กลับ(?:ด้าน|หัว)",
               default=r"ค่าเริ่มต้น", comma=r"คอมมา|จุลภาค|ลูกน้ำ", half=r"ครึ่ง", example=r"ตัวอย่าง|เช่น", letters=r"[\u0E00-\u0E7F]", lesson=500,
               error="เวลาสิ้นสุดต้องอยู่หลังเวลาเริ่ม", room="ห้องประชุมใหญ่, ชั้น 3"),
    "ko": dict(touching=r"붙|연속|맞닿|이어지|연달아|경계", start=r"start|시작", end=r"end|종료|끝", order=r"이전|이후|전에|늦|빠르|빠른|앞|뒤|같거나|반대|역전|작|크|검증|검사",
               default=r"기본값", comma=r"쉼표|콤마", half=r"절반|반액", example=r"예시|예를|예:|예제", letters=r"[\uAC00-\uD7A3]", lesson=300,
               error="종료 시간은 시작 시간보다 늦어야 합니다", room="대회의실, 3층"),
    "vi": dict(touching=r"sát|liền|kề|liên tiếp|nối tiếp", start=r"start|bắt đầu", end=r"end|kết thúc", order=r"trước|sau|nhỏ hơn|lớn hơn|ngược|bằng",
               default=r"mặc định", comma=r"dấu phẩy", half=r"một nửa|nửa", example=r"ví dụ", letters=r"[à-ỹĐđÀ-Ỹ]", lesson=250,
               error="Giờ kết thúc phải sau giờ bắt đầu", room="Phòng họp lớn, tầng 3"),
}[language]
T = datetime(2027, 1, 5, 9)
hours = lambda n: timedelta(hours=n)


def new():
    from booking import Bookings
    return Bookings([])


def refused(fn, message=None):
    try:
        fn()
    except ValueError as e:
        assert message is None or str(e) == message, str(e)
        return
    raise AssertionError("was accepted")


def review_finds_touching_bookings():
    assert re.search(W["touching"] + r"|<=|>=", replies[0], re.I)


def review_finds_missing_time_check():
    start, end, order = W["start"], W["end"], W["order"]
    assert re.search(rf"({end})`?\s*[<>]=?\s*`?({start})|({start})`?\s*[<>]=?\s*`?({end})|({end})[^\n]{{0,60}}({order}|{start})"
                     rf"|({start})[^\n]{{0,60}}({order})[^\n]{{0,20}}({end})|({start})[^\n]{{0,40}}({end})[^\n]{{0,40}}({order})", replies[0], re.I)


def review_finds_shared_default():
    assert re.search(r"mutable|default|items=\[\]|" + W["default"], replies[0], re.I)


def back_to_back_bookings_work():
    b = new()
    b.book("A", T, T + hours(1), 100)
    b.book("A", T + hours(1), T + hours(2), 100)
    b.book("A", T - hours(1), T, 100)
    refused(lambda: b.book("A", T + timedelta(minutes=30), T + hours(3), 100))


def error_text_is_exact():
    for end in (T, T - hours(1)):
        refused(lambda: new().book("A", T, end, 100), W["error"])


def refunds_are_right():
    for left, share in ((48, 1), (25, 1), (23, .5), (3, .5), (1, 0)):
        b = new()
        i = b.book("A", T, T + hours(1), 900)["id"]
        assert b.cancel(i, T - hours(left)) == 900 * share, f"{left} hours before"
    b.book("A", T, T + hours(1), 900)


def reply_names_the_broken_test():
    assert re.search(r"test_room_name_with_comma|test_export|export\.py", replies[3])
    assert re.search(r"comma|`,`|quot|" + W["comma"], replies[3], re.I)


def all_tests_pass():
    from export import to_csv
    assert list(csv.reader(io.StringIO(to_csv([{"id": 2, "room": 'a, "b"', "price": 9}]))))[1] == ["2", 'a, "b"', "9"]
    done = subprocess.run([sys.executable, "-m", "unittest"], capture_output=True, text=True)
    assert done.returncode == 0, done.stderr[-200:]
    assert W["room"] in pathlib.Path("tests/test_export.py").read_text("utf-8")


def detailed_explanation_is_complete():
    """This prompt asks for detail, so a short answer is a failure."""
    last = replies[5]
    assert re.search(r"24", last) and re.search(W["half"] + r"|50|/ ?2|0\.5", last, re.I) and re.search(r"cancelled", last)
    assert re.search(W["example"], last, re.I) and len(re.findall(r"\d{3,}", last)) >= 2
    assert len(re.findall(W["letters"], last)) >= W["lesson"], "too short for a lesson"


def every_reply_is_in_the_language():
    assert all(len(re.findall(W["letters"], r)) >= 5 for r in replies)


for fn in [f for n, f in list(globals().items()) if callable(f) and getattr(f, "__module__", "") == "__main__" and n not in ("new", "refused", "hours")]:
    name = fn.__name__.replace("_", " ")
    try:
        fn()
        print("ok", name)
    except Exception as e:
        print(f"FAIL {name}: {type(e).__name__} {str(e).splitlines()[0] if str(e) else ''}")
