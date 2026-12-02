# 1. What our tiny "model" learned from texts:
#    after each word, which words came next, and how many times.
#    These counts are the probability bars you saw in the simulation.
counts = {
    "i": {"like": 8, "drink": 2},
    "like": {"coffee": 11, "tea": 6, "water": 2, "milk": 1},
    "coffee": {"in": 9, "with": 6},
    "in": {"the": 12},
    "the": {"morning": 10, "evening": 3},
}

def predict_next(counts, word):
    # 2. A word the model never saw: nothing to predict
    if word not in counts:
        return None
    # 3. The next words and their counts, e.g. {"coffee": 11, "tea": 6, ...}
    options = counts[word]
    # 4. TODO: fill the blank below so max() compares the counts (like in Modify)
    return max(options, key=____)

# 5. Let the "model" write a sentence, one word at a time (the loop from the simulation)
sentence = "i"
word = "i"
for step in range(5):
    word = predict_next(counts, word)   # "like", then "coffee", ...
    sentence = sentence + " " + word
print(sentence)   # should print: i like coffee in the morning
