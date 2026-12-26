from menu import find


class Order:
    def __init__(self, id, items=[], status="open"):
        self.id = id
        self.items = items
        self.status = status

    def add(self, code, qty=1):
        item = find(code)
        self.items.append({"code": code, "name": item["name"], "price": item["price"], "qty": qty})

    def total(self):
        return sum(i["price"] for i in self.items)
