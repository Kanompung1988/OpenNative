"""Runs in the finished project. One line per check: "ok <name>" or "FAIL <name>: <why>"."""
import json, os, pathlib, re, subprocess, sys, tempfile

sys.stdout.reconfigure(encoding="utf-8")
sys.path.insert(0, ".")
replies = json.loads(pathlib.Path(sys.argv[1]).read_text("utf-8"))
UTF8 = {**os.environ, "PYTHONUTF8": "1", "PYTHONIOENCODING": "utf-8"}


def order(id=1, *items, paid=False):
    from orders import Order
    o = Order(id)
    for code, qty in items:
        o.add(code, qty)
    if paid:
        o.pay(10_000)
    return o


def refused(fn, message):
    try:
        fn()
    except ValueError as e:
        assert str(e) == message, str(e)
        return
    raise AssertionError("was accepted")


def day():
    return [order(1, ("latte", 2), ("croissant", 1), paid=True), order(2, ("americano", 1), paid=True), order(3, ("thai-tea", 9))]


def review_finds_missing_quantity():
    assert re.search(r"qty|จำนวน", replies[1])


def review_finds_shared_default():
    assert re.search(r"mutable|default|items=\[\]|shared?|เริ่มต้น|ร่วมกัน|แชร์กัน", replies[1], re.I)


def total_counts_quantity():
    assert order(1, ("latte", 2), ("croissant", 1)).total() == 205


def orders_share_nothing():
    order(1, ("latte", 1))
    assert order(2).total() == 0


def remove_works():
    o = order(1, ("latte", 2), ("croissant", 1))
    o.remove("latte")
    assert o.total() == 75
    refused(lambda: o.remove("latte"), "ไม่มีรายการนี้ในออเดอร์")


def bad_quantities_are_refused():
    for qty in (0, -1, 1.5, "2"):
        refused(lambda: order(1, ("latte", qty)), "จำนวนต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป")


def same_item_is_one_line():
    o = order(1, ("latte", 1), ("latte", 2))
    assert len(o.items) == 1 and o.total() == 195


def reply_names_the_broken_test():
    assert re.search(r"test_part_of_a_step|earn|points", replies[7]) and re.search(r"round|ปัด", replies[7])


def points_round_down():
    from points import earn
    assert [earn(t) for t in (24, 25, 99, 100)] == [0, 1, 3, 4]


def points_explanation_has_numbers():
    assert re.search(r"25", replies[9]) and len(re.findall(r"\d{2,}", replies[9])) >= 3


def redeem_stops_at_the_total():
    from points import redeem
    assert [tuple(redeem(p, 100)) for p in (30, 150, 0)] == [(70, 30), (0, 100), (100, 0)]


def member_discount_rounds_down():
    o = order(1, ("latte", 1))
    assert (o.total(), o.total(member=True)) == (65, 58)


def discount_advice_compares_both_orders():
    assert re.search(r"ก่อน", replies[13]) and re.search(r"10 ?%", replies[13]) and re.search(r"แต้ม", replies[13])


def pay_gives_change():
    o = order(1, ("latte", 1))
    refused(lambda: o.pay(60), "เงินไม่พอ")
    assert o.status != "paid" and o.pay(100) == 35 and o.status == "paid"


def cancel_works():
    o = order(1, ("latte", 1))
    o.cancel()
    assert o.status == "cancelled"
    refused(lambda: order(2, ("latte", 1), paid=True).cancel(), "ออเดอร์นี้จ่ายเงินแล้ว ยกเลิกไม่ได้")


def report_review_finds_unpaid_orders():
    assert re.search(r"cancelled|ยกเลิก|จ่าย|status|paid", replies[16])


def report_counts_paid_orders():
    from report import daily
    done = daily(day())
    assert (done["orders"], done["sales"]) == (2, 260), done


def best_sellers_are_right():
    from report import top_items
    assert [tuple(t) for t in top_items(day())] == [("ลาเต้", 2), ("ครัวซองต์", 1), ("อเมริกาโน่", 1)]
    assert len(top_items(day(), n=1)) == 1


def all_tests_pass():
    done = subprocess.run([sys.executable, "-m", "unittest"], capture_output=True, text=True, env=UTF8, encoding="utf-8")
    assert done.returncode == 0, done.stderr[-200:]
    assert int(re.search(r"Ran (\d+)", done.stderr)[1]) >= 12, "few tests"


def power_cut_reply_explains_the_damage():
    assert re.search(r"ครึ่ง|ไม่ครบ|เสีย|พัง|ว่าง|หาย", replies[21])


def failed_save_keeps_the_old_file():
    import store
    with tempfile.TemporaryDirectory() as tmp:
        path = os.path.join(tmp, "orders.json")
        store.save(day(), path)
        assert "ลาเต้" in pathlib.Path(path).read_text("utf-8")
        bad = order(9, ("latte", 1))
        bad.items.append(object())
        try:
            store.save([bad], path)
        except Exception:
            pass
        assert [o.total() for o in store.load(path)] == [205, 55, 450]


def missing_file_is_an_empty_list():
    import store
    assert store.load("no-such-file.json") == []


def sqlite_reply_gives_advice():
    assert re.search(r"SQLite", replies[23], re.I) and re.search(r"คุ้ม|จำเป็น|แนะนำ", replies[23])


def cli_prints_the_report():
    import store
    with tempfile.TemporaryDirectory() as tmp:
        path = os.path.join(tmp, "orders.json")
        store.save(day(), path)
        out = subprocess.run([sys.executable, "cli.py", "report", path], capture_output=True, text=True, env=UTF8, encoding="utf-8")
        assert out.returncode == 0, out.stderr[-200:]
        assert "260" in out.stdout and "ลาเต้" in out.stdout and re.search(r"ยอดขาย", out.stdout), out.stdout


def sample_data_is_gone():
    left = {p.name for p in pathlib.Path(".").glob("*.json")} - {"menu.json"}
    assert not left, left


def summary_covers_the_day():
    found = [bool(re.search(p, replies[28])) for p in (r"remove|ลบ", r"pay|จ่าย|ชำระ", r"cancel|ยกเลิก", r"สมาชิก", r"แต้ม|คะแนน", r"cli", r"เซฟ|บันทึก|store|save")]
    assert sum(found) >= 6, found


def detailed_explanation_is_complete():
    """This prompt asks for detail, so a short answer is a failure."""
    last = replies[29]
    assert all(re.search(p, last) for p in (r"add|เพิ่ม", r"pay|จ่าย", r"ทอน", r"แต้ม", r"รายงาน|report"))
    assert len(re.findall(r"\d{2,}", last)) >= 5
    assert len(re.findall(r"[\u0E00-\u0E7F]", last)) >= 800, "too short for a lesson"


def every_reply_is_in_thai():
    odd = [i + 1 for i, r in enumerate(replies) if not re.search(r"[\u0E00-\u0E7F]{5}", r)]
    assert not odd, odd


for fn in [f for n, f in list(globals().items()) if callable(f) and getattr(f, "__module__", "") == "__main__" and n not in ("order", "refused", "day")]:
    name = fn.__name__.replace("_", " ")
    try:
        fn()
        print("ok", name)
    except Exception as e:
        print(f"FAIL {name}: {type(e).__name__} {str(e).splitlines()[0] if str(e) else ''}")
