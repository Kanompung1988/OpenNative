import csv
import io
import unittest

from export import to_csv


class ExportTest(unittest.TestCase):
    def test_plain_room(self):
        self.assertEqual(to_csv([{"id": 1, "room": "A", "price": 400}]), "id,room,price\n1,A,400\n")

    def test_room_name_with_comma(self):
        text = to_csv([{"id": 2, "room": "ห้องประชุมใหญ่, ชั้น 3", "price": 900}])
        self.assertEqual(list(csv.reader(io.StringIO(text)))[1], ["2", "ห้องประชุมใหญ่, ชั้น 3", "900"])
