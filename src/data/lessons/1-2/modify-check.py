# Automatic check for the Modify stage. Prints one line: __R__<name>:<1|0>,...
def _check(name, test):
    try:
        return name, bool(test())
    except Exception:
        return name, False

_results = [
    _check("temp1", lambda: temperature == 1),
    _check("counts", lambda: counts["like"] == {"coffee": 11, "tea": 6, "water": 2, "milk": 1}),
]
print("__R__" + ",".join(f"{name}:{1 if ok else 0}" for name, ok in _results))
