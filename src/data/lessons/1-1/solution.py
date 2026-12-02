def predict_next(counts, word):
    # 1. A word the model never saw: nothing to predict
    if word not in counts:
        return None
    # 2. The next words and their counts, e.g. {"coffee": 11, "tea": 6, ...}
    options = counts[word]
    # 3. key=options.get makes max() compare the counts (11, 6, 2, 1)
    #    and return the WORD with the biggest count: "coffee"
    return max(options, key=options.get)
