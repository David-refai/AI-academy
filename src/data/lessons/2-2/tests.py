# Automatic checks for the Make stage. Prints one line: __R__<name>:<1|0>,...
# random.choices is replaced by a spy, so the checks see the weights instead of a random draw.
_seen = []
def _spy(population, weights=None, **kwargs):
    _seen.append((list(population), list(weights)))
    return [population[0]]
random.choices = _spy

def _shares(temperature):
    _seen.clear()
    predict_next(counts, "like", temperature)
    words, weights = _seen[-1]
    total = sum(weights)
    return {w: round(100 * x / total, 1) for w, x in zip(words, weights)}

def _check(name, test):
    try:
        return name, bool(test())
    except Exception:
        return name, False

_results = [
    _check("sharp", lambda: _shares(0.5)["coffee"] == 74.7),
    _check("flat", lambda: _shares(2)["coffee"] == 40.5),
    _check("one", lambda: _shares(1)["coffee"] == 55.0),
    _check("zero", lambda: predict_next(counts, "like", 0) == "coffee"),
]
print("__R__" + ",".join(f"{name}:{1 if ok else 0}" for name, ok in _results))
