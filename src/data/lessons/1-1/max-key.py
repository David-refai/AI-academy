# 1. How many times each word came after "like"
options = {"coffee": 2, "tea": 1}

# 2. max() on a dict looks at the KEYS: it compares the words as text
#    "tea" > "coffee" because "t" comes after "c" in the alphabet
print(max(options))                    # tea

# 3. key=options.get tells max() to compare something else:
#    for each key it calls options.get(key) -> 2 for "coffee", 1 for "tea"
#    and returns the KEY whose value is the biggest
print(max(options, key=options.get))   # coffee
