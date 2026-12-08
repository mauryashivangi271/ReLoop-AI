"""Educational k-nearest-neighbor model trained on simulated resale data."""
import math
import random
from functools import lru_cache

CATEGORIES = {"Electronics": .30, "Laptops": .27, "Fashion": .35,
              "Furniture": .18, "Books": .20, "Other": .25}
CONDITIONS = {"Like New": .90, "Excellent": .80, "Good": .65, "Fair": .45}

def features(category, condition, age, original):
    return category, CONDITIONS[condition], math.log1p(age) / math.log(61), math.log(original) / 12

def distance(a, b):
    return (0 if a[0] == b[0] else 1.2) + 8*(a[1]-b[1])**2 + 3*(a[2]-b[2])**2 + .7*(a[3]-b[3])**2

def predict_ratio(rows, x):
    neighbors = sorted((distance(x, f), y) for f, y in rows)[:15]
    weights = [1/(.02+d) for d, _ in neighbors]
    return sum(w*y for w, (_, y) in zip(weights, neighbors))/sum(weights)

@lru_cache(maxsize=1)
def train():
    rng = random.Random(42)
    rows = []
    for i in range(1440):
        cat = rng.choice(list(CATEGORIES)); cond = rng.choice(list(CONDITIONS))
        age = rng.randint(0, 60); original = math.exp(rng.uniform(math.log(100), math.log(250000)))
        ratio = CONDITIONS[cond]*(1-CATEGORIES[cat])**(age/12)
        ratio = max(.015, min(.98, ratio*rng.uniform(.78, 1.22)))
        rows.append((features(cat, cond, age, original), ratio))
    rng.shuffle(rows)
    training, test = rows[:1152], rows[1152:]
    errors = [abs(predict_ratio(training, f)-y) for f,y in test]
    return training, {"training_rows":len(training), "test_rows":len(test),
                      "mae_percentage_points":round(100*sum(errors)/len(errors),2),
                      "data_source":"Synthetic educational dataset", "algorithm":"Weighted K-nearest neighbors (k=15)"}

def estimate(category, condition, age, original):
    rows, metrics = train()
    ratio = predict_ratio(rows, features(category, condition, age, original))
    price = min(round(original), max(1, round(original*ratio)))
    return {"suggested_price":price, **metrics}
