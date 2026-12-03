import random

# 1. What the model learned from texts (the same counts as lesson 2.1)
counts = {
    "i": {"like": 8, "drink": 2},
    "like": {"coffee": 11, "tea": 6, "water": 2, "milk": 1},
    "coffee": {"in": 9, "with": 6},
    "in": {"the": 12},
    "the": {"morning": 10, "evening": 3},
}

def predict_next(counts, word, temperature):
    # 2. A word the model never saw: nothing comes next
    if word not in counts:
        return None
    # 3. The next words and their counts, e.g. {"coffee": 11, "tea": 6, ...}
    options = counts[word]
    # 4. Temperature 0 is handled first, before any division
    if temperature == 0:
        return max(options, key=options.get)
    # 5. Raise each count to the power 1/temperature
    words = list(options)   # ["coffee", "tea", "water", "milk"]
    weights = []
    for w in words:
        weights.append(options[w] ** (1 / temperature))
    # 6. Draw one word, using the weights
    return random.choices(words, weights=weights)[0]

def write_sentence(temperature):
    sentence = "i"
    word = "i"
    for step in range(5):
        word = predict_next(counts, word, temperature)
        if word is None:   # nothing comes next: the sentence is over
            break
        sentence = sentence + " " + word
    return sentence

# 7. Five sentences at the same temperature
temperature = 0
for n in range(5):
    print(write_sentence(temperature))
