# Training text (already done for you)
corpus = "i like coffee . i like tea . we like coffee . coffee is hot"
words = corpus.split()

# Count which word comes after which (same as the example)
counts = {}
for current, nxt in zip(words, words[1:]):
    counts.setdefault(current, {})
    counts[current][nxt] = counts[current].get(nxt, 0) + 1

# counts["like"] is now {"coffee": 2, "tea": 1}

def predict_next(counts, word):
    # TODO 1: if the word was never seen (not in counts), return None
    # TODO 2: get the dict of next words for this word
    # TODO 3: return the next word with the highest count
    pass

# Try it: this should print "coffee"
print(predict_next(counts, "like"))
