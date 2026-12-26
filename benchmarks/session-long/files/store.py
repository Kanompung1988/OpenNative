import json

from orders import Order


def save(orders, path):
    with open(path, "w") as f:
        json.dump([o.__dict__ for o in orders], f)


def load(path):
    with open(path) as f:
        return [Order(**o) for o in json.load(f)]
