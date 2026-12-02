def predict_next(counts, word):
    # 1. Unknown word: nothing to predict
    if word not in counts:
        return None
    # 2. The next words and their counts, e.g. {"coffee": 2, "tea": 1}
    options = counts[word]
    # 3. max(..., key=options.get) picks the key with the biggest value
    return max(options, key=options.get)
