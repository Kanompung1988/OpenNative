import unittest

from orders import Order


class OrderTest(unittest.TestCase):
    def test_one_item(self):
        order = Order(1, [])
        order.add("latte")
        self.assertEqual(order.total(), 65)

    def test_unknown_item(self):
        with self.assertRaises(KeyError):
            Order(2, []).add("matcha")
