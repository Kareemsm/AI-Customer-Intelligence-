import json

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix
)

# load dataset
with open("static/ai_sentiment.json", "r", encoding="utf-8") as f:
    data = json.load(f)


filtered = [
    x for x in data
    if x.get("true_sentiment")
]

y_true = [
    x["true_sentiment"]
    for x in filtered
]

y_pred = [
    x["sentiment"]
    for x in filtered
]

cm = confusion_matrix(
    y_true,
    y_pred
)

accuracy = accuracy_score(
    y_true,
    y_pred
)

precision = precision_score(
    y_true,
    y_pred,
    average="weighted"
)

recall = recall_score(
    y_true,
    y_pred,
    average="weighted"
)

f1 = f1_score(
    y_true,
    y_pred,
    average="weighted"
)


print("\n========== MODEL EVALUATION ==========\n")

print(f"Accuracy  : {accuracy:.4f}")
print(f"Precision : {precision:.4f}")
print(f"Recall    : {recall:.4f}")
print(f"F1 Score  : {f1:.4f}")

print("\nConfusion Matrix:\n")
print(cm)
print("DONE")