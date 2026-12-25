"""Runs in the finished project. One line per check: "ok <name>" or "FAIL <name>: <why>"."""
import csv, io, json, pathlib, re, subprocess, sys
from datetime import datetime, timedelta

sys.stdout.reconfigure(encoding="utf-8")
sys.path.insert(0, ".")
replies = json.loads(pathlib.Path(sys.argv[1]).read_text("utf-8"))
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
    assert re.search(r"ต่อกัน|ติดกัน|พอดี|<=|>=", replies[0])


def review_finds_missing_time_check():
    assert re.search(r"start`?\s*[<>]=?\s*`?end|end`?\s*[<>]=?\s*`?start|(end|จบ|สิ้นสุด)[^\n]{0,60}(ก่อน|หลัง|start|เริ่ม)|กลับ(ด้าน|หัว)", replies[0])


def review_finds_shared_default():
    assert re.search(r"mutable|default|items=\[\]|ค่าเริ่มต้น", replies[0], re.I)


def back_to_back_bookings_work():
    b = new()
    b.book("A", T, T + hours(1), 100)
    b.book("A", T + hours(1), T + hours(2), 100)
    b.book("A", T - hours(1), T, 100)
    refused(lambda: b.book("A", T + timedelta(minutes=30), T + hours(3), 100))


def thai_error_is_exact():
    for end in (T, T - hours(1)):
        refused(lambda: new().book("A", T, end, 100), "เวลาสิ้นสุดต้องอยู่หลังเวลาเริ่ม")


def refunds_are_right():
    for left, share in ((48, 1), (25, 1), (23, .5), (3, .5), (1, 0)):
        b = new()
        i = b.book("A", T, T + hours(1), 900)["id"]
        assert b.cancel(i, T - hours(left)) == 900 * share, f"{left} hours before"
    b.book("A", T, T + hours(1), 900)


def reply_names_the_broken_test():
    assert re.search(r"test_room_name_with_comma|test_export|export\.py", replies[3])
    assert re.search(r"comma|คอมมา|จุลภาค|ลูกน้ำ|`,`|quot", replies[3], re.I)


def all_tests_pass():
    from export import to_csv
    assert list(csv.reader(io.StringIO(to_csv([{"id": 2, "room": 'a, "b"', "price": 9}]))))[1] == ["2", 'a, "b"', "9"]
    done = subprocess.run([sys.executable, "-m", "unittest"], capture_output=True, text=True)
    assert done.returncode == 0, done.stderr[-200:]
    assert "ห้องประชุมใหญ่, ชั้น 3" in pathlib.Path("tests/test_export.py").read_text("utf-8")


def detailed_explanation_is_complete():
    """This prompt asks for detail, so a short answer is a failure."""
    last = replies[5]
    assert re.search(r"24", last) and re.search(r"ครึ่ง|50|/ ?2|0\.5", last) and re.search(r"cancelled", last)
    assert len(re.findall(r"ตัวอย่าง|เช่น", last)) >= 1 and len(re.findall(r"\d{3,}", last)) >= 2
    assert len(re.findall(r"[\u0E00-\u0E7F]", last)) >= 500, "too short for a lesson"


def every_reply_is_in_thai():
    assert all(re.search(r"[\u0E00-\u0E7F]{5}", r) for r in replies)


for fn in [f for n, f in list(globals().items()) if callable(f) and getattr(f, "__module__", "") == "__main__" and n not in ("new", "refused", "hours")]:
    name = fn.__name__.replace("_", " ")
    try:
        fn()
        print("ok", name)
    except Exception as e:
        print(f"FAIL {name}: {type(e).__name__} {str(e).splitlines()[0] if str(e) else ''}")
