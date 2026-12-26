import json
import pathlib

MENU = json.loads((pathlib.Path(__file__).parent / "menu.json").read_text("utf-8"))


def find(code):
    for item in MENU:
        if item["code"] == code:
            return item
    raise KeyError(f"ไม่มีเมนู {code}")
