import unittest
from datetime import datetime

from booking import Bookings


class BookingTest(unittest.TestCase):
    def test_overlap_is_refused(self):
        b = Bookings([])
        b.book("A", datetime(2027, 1, 5, 9), datetime(2027, 1, 5, 11), 400)
        with self.assertRaises(ValueError):
            b.book("A", datetime(2027, 1, 5, 10), datetime(2027, 1, 5, 12), 400)

    def test_other_room_is_free(self):
        b = Bookings([])
        b.book("A", datetime(2027, 1, 5, 9), datetime(2027, 1, 5, 11), 400)
        self.assertEqual(b.book("B", datetime(2027, 1, 5, 9), datetime(2027, 1, 5, 11), 400)["room"], "B")
