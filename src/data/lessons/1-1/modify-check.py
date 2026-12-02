# Automatic check for the Modify stage. Prints one line: __R__<name>:<1|0>,...
def _check(name, test):
    try:
        return name, bool(test())
    except Exception:
        return name, False

_results = [
    _check("tea5", lambda: next_words.get("tea") == 5),
    _check("coffee2", lambda: next_words.get("coffee") == 2),
    _check("best", lambda: best == "tea"),
]
print("__R__" + ",".join(f"{name}:{1 if ok else 0}" for name, ok in _results))
