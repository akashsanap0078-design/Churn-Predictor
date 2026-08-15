"""
eval_metrics.py — Load the saved model and compute test-set metrics.
Run from the backend/ directory:
    python eval_metrics.py
"""

import joblib
import pandas as pd
from pathlib import Path
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    classification_report,
)

BASE_DIR          = Path(__file__).resolve().parent
MODEL_PATH        = BASE_DIR / "model" / "model.pkl"
PREPROCESSOR_PATH = BASE_DIR / "model" / "preprocessor.pkl"
CSV_PATH          = BASE_DIR / "WA_Fn-UseC_-Telco-Customer-Churn.csv"

# ── 1. File verification ──────────────────────────────────────────────────────
print("\n=== Artifact File Check ===")
for path in (MODEL_PATH, PREPROCESSOR_PATH, CSV_PATH):
    exists = path.exists()
    size   = f"{path.stat().st_size:,} bytes" if exists else "MISSING"
    status = "[OK]" if exists else "[MISSING]"
    print(f"  {status:<10}  {path.name:<25}  {size}")

# ── 2. Load artefacts ─────────────────────────────────────────────────────────
model        = joblib.load(MODEL_PATH)
preprocessor = joblib.load(PREPROCESSOR_PATH)
print(f"\nModel type : {type(model).__name__}")

# ── 3. Reproduce the same train/test split used during training ───────────────
df = pd.read_csv(CSV_PATH)
print(f"Dataset    : {df.shape[0]:,} rows × {df.shape[1]} columns")

df.drop(columns=["customerID"], inplace=True, errors="ignore")
df["TotalCharges"] = pd.to_numeric(df["TotalCharges"], errors="coerce")
df["TotalCharges"].fillna(df["TotalCharges"].median(), inplace=True)
df["Churn"] = (df["Churn"].str.strip().str.lower() == "yes").astype(int)

NUMERIC_FEATURES     = ["tenure", "MonthlyCharges", "TotalCharges"]
BINARY_FEATURES      = ["SeniorCitizen"]
CATEGORICAL_FEATURES = [
    "gender", "Partner", "Dependents", "PhoneService", "MultipleLines",
    "InternetService", "OnlineSecurity", "OnlineBackup", "DeviceProtection",
    "TechSupport", "StreamingTV", "StreamingMovies", "Contract",
    "PaperlessBilling", "PaymentMethod",
]
ALL_FEATURES = NUMERIC_FEATURES + BINARY_FEATURES + CATEGORICAL_FEATURES

X = df[ALL_FEATURES]
y = df["Churn"]

_, X_test, _, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)
print(f"Test set   : {len(X_test):,} samples  (20 %, stratified, seed=42)\n")

# ── 4. Predict & evaluate ─────────────────────────────────────────────────────
X_test_proc = preprocessor.transform(X_test)
y_pred      = model.predict(X_test_proc)

acc  = accuracy_score(y_test, y_pred)
prec = precision_score(y_test, y_pred, zero_division=0)
rec  = recall_score(y_test, y_pred, zero_division=0)
f1   = f1_score(y_test, y_pred, zero_division=0)

print("=" * 54)
print("  MODEL EVALUATION  —  held-out 20 % test set")
print("=" * 54)
print(f"  Accuracy  : {acc:.4f}   ({acc*100:.2f} %)")
print(f"  Precision : {prec:.4f}   ({prec*100:.2f} %)")
print(f"  Recall    : {rec:.4f}   ({rec*100:.2f} %)")
print(f"  F1 Score  : {f1:.4f}   ({f1*100:.2f} %)")
print("=" * 54)

print("\nDetailed Classification Report:")
print(classification_report(y_test, y_pred, target_names=["No Churn", "Churn"]))
