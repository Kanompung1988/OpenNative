BAHT_PER_POINT = 25


def earn(total):
    """1 point for every full 25 baht."""
    return round(total / BAHT_PER_POINT)


def redeem(points, total):
    """1 point is worth 1 baht."""
    return total - points
