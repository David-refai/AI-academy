# Automatic check for the Modify stage. Prints one line: __R__<name>:<1|0>,...
def _check(name, test):
    try:
        return name, bool(test())
    except Exception:
        return name, False

_results = [
    _check("tea12", lambda: counts["like"].get("tea") == 12),
    _check("coffee11", lambda: counts["like"].get("coffee") == 11),
    _check("sentence", lambda: sentence == "i like tea"),
]
print("__R__" + ",".join(f"{name}:{1 if ok else 0}" for name, ok in _results))
