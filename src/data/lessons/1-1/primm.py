# 1. What a tiny "model" learned from texts:
#    after the word "like", it saw "coffee" 2 times and "tea" 1 time
next_words = {"coffee": 2, "tea": 1}

# 2. Pick the next word with the biggest count
best = max(next_words, key=next_words.get)   # compares 2 and 1

print(best)
