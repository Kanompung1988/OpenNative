import unittest

from points import earn


class PointsTest(unittest.TestCase):
    def test_full_steps(self):
        self.assertEqual(earn(100), 4)

    def test_part_of_a_step_earns_nothing(self):
        self.assertEqual(earn(99), 3)
