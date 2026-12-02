# 1. Our tiny "training data": a short text
corpus = "i like coffee . i like tea . i like coffee"

# 2. Split the text into a list of words
#    ["i", "like", "coffee", ".", "i", ...]
words = corpus.split()

# 3. Count which word comes after which
#    counts["like"] will become {"coffee": 2, "tea": 1}
counts = {}
for current, nxt in zip(words, words[1:]):   # pairs: (i, like), (like, coffee), ...
    counts.setdefault(current, {})           # create an empty dict for a new word
    counts[current][nxt] = counts[current].get(nxt, 0) + 1   # add 1 to this pair

# 4. Turn the counts after "like" into probabilities
options = counts["like"]           # {"coffee": 2, "tea": 1}
total = sum(options.values())      # 2 + 1 = 3
for word, n in options.items():
    # n / total = probability, :.0% prints it as a percentage
    print(f"like -> {word}: {n / total:.0%}")
