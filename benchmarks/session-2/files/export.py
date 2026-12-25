"""Exports bookings for the front desk, who open the file in Excel."""


def to_csv(items):
    lines = ["id,room,price"]
    for b in items:
        lines.append(f"{b['id']},{b['room']},{b['price']}")
    return "\n".join(lines) + "\n"
