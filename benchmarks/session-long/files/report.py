def daily(orders):
    return {"orders": len(orders), "sales": sum(o.total() for o in orders)}
