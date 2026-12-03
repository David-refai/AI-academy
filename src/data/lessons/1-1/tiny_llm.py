# 1. What the model learned from texts: after each word,
#    which words came next, and how many times.
counts = {
    "i": {"like": 8, "drink": 2},
    "like": {"coffee": 11, "tea": 6, "water": 2, "milk": 1},
    "coffee": {"in": 9, "with": 6},
    "in": {"the": 12},
    "the": {"morning": 10, "evening": 3},
}

def predict_next(counts, word):
    # 2. A word the model never saw: nothing comes next
    if word not in counts:
        return None
    # 3. The next words and their counts, e.g. {"coffee": 11, "tea": 6, ...}
    options = counts[word]
    # 4. key=options.get: compare the counts, return the WORD
    return max(options, key=options.get)

# 5. Write a sentence, one word at a time (the loop from the simulation)
sentence = "i"
word = "i"
for step in range(5):
    word = predict_next(counts, word)
    if word is None:   # nothing comes next: the sentence is over
        break
    sentence = sentence + " " + word
print(sentence)
