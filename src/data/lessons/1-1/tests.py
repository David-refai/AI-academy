# Automatic checks for predict_next. Must print one line:
#   __R__<name>:<1|0>,...   (names match "tests" in exercise.<lang>.json)
def _check(name, test):
    try:
        return name, bool(test())
    except Exception:
        return name, False

_results = [
    _check("like", lambda: predict_next(counts, "like") == "coffee"),
    _check("in", lambda: predict_next(counts, "in") == "the"),
    _check("the", lambda: predict_next(counts, "the") == "morning"),
    _check("unknown", lambda: predict_next(counts, "banana") is None),
]
print("__R__" + ",".join(f"{name}:{1 if ok else 0}" for name, ok in _results))
