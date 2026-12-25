"""Meeting-room bookings, kept in memory."""
from datetime import datetime


class Bookings:
    def __init__(self, items=[]):
        self.items = items
        self.next_id = 1

    def book(self, room, start, end, price):
        for b in self.items:
            if b["room"] == room and start <= b["end"] and end >= b["start"]:
                raise ValueError("ห้องไม่ว่างในช่วงเวลานี้")
        booking = {"id": self.next_id, "room": room, "start": start, "end": end, "price": price, "status": "active"}
        self.next_id += 1
        self.items.append(booking)
        return booking

    def upcoming(self, now=datetime.now()):
        return [b for b in self.items if b["start"] > now]
