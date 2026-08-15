"""
train_model.py — Standalone training script for the Customer Churn Prediction model.

Usage:
    python train_model.py

Downloads the Telco Customer Churn dataset, preprocesses it, trains a
RandomForestClassifier (with XGBoost as an alternative), evaluates the model,
and saves model.pkl and preprocessor.pkl to ./model/
"""

import os
import sys
import io
import urllib.request
import pandas as pd
import numpy as np
import joblib
from pathlib import Path
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, classification_report

# ─── Paths ───────────────────────────────────────────────────────────────────
BASE_DIR = Path(__file__).resolve().parent
MODEL_DIR = BASE_DIR / "model"
MODEL_DIR.mkdir(parents=True, exist_ok=True)
MODEL_PATH = MODEL_DIR / "model.pkl"
PREPROCESSOR_PATH = MODEL_DIR / "preprocessor.pkl"

# ─── Dataset ─────────────────────────────────────────────────────────────────
DATASET_URL = (
    "https://raw.githubusercontent.com/IBM/telco-customer-churn-on-icp4d/"
    "master/data/Telco-Customer-Churn.csv"
)
LOCAL_CSV = BASE_DIR / "WA_Fn-UseC_-Telco-Customer-Churn.csv"

# ─── Feature Definitions ─────────────────────────────────────────────────────
NUMERIC_FEATURES = ["tenure", "MonthlyCharges", "TotalCharges"]

CATEGORICAL_FEATURES = [
    "gender", "Partner", "Dependents", "PhoneService", "MultipleLines",
    "InternetService", "OnlineSecurity", "OnlineBackup", "DeviceProtection",
    "TechSupport", "StreamingTV", "StreamingMovies", "Contract",
    "PaperlessBilling", "PaymentMethod",
]

BINARY_FEATURES = ["SeniorCitizen"]   # already numeric (0/1)

ALL_FEATURES = NUMERIC_FEATURES + BINARY_FEATURES + CATEGORICAL_FEATURES
TARGET = "Churn"


def load_data() -> pd.DataFrame:
    """Load dataset from local file or download from GitHub."""
    if LOCAL_CSV.exists():
        print(f"[INFO] Loading dataset from local file: {LOCAL_CSV}")
        df = pd.read_csv(LOCAL_CSV)
    else:
        print(f"[INFO] Downloading dataset from: {DATASET_URL}")
        try:
            req = urllib.request.Request(DATASET_URL, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=30) as resp:
                content = resp.read().decode("utf-8")
            df = pd.read_csv(io.StringIO(content))
            # Cache locally for future runs
            df.to_csv(LOCAL_CSV, index=False)
            print(f"[INFO] Dataset saved to: {LOCAL_CSV}")
        except Exception as e:
            print(f"[ERROR] Could not download dataset: {e}")
            print("[HINT] Place WA_Fn-UseC_-Telco-Customer-Churn.csv in the backend/ directory.")
            sys.exit(1)
    return df


def preprocess_data(df: pd.DataFrame):
    """Clean and split into X / y."""
    df = df.copy()

    # Drop customer ID
    if "customerID" in df.columns:
        df.drop(columns=["customerID"], inplace=True)

    # TotalCharges has spaces where value is missing (new customers with tenure=0)
    df["TotalCharges"] = pd.to_numeric(df["TotalCharges"], errors="coerce")
    df["TotalCharges"] = df["TotalCharges"].fillna(df["TotalCharges"].median())

    # Encode target
    df[TARGET] = (df[TARGET].str.strip().str.lower() == "yes").astype(int)

    X = df[ALL_FEATURES]
    y = df[TARGET]
    return X, y


def build_preprocessor() -> ColumnTransformer:
    """Build a ColumnTransformer for numeric and categorical features."""
    numeric_pipeline = Pipeline(steps=[("scaler", StandardScaler())])
    categorical_pipeline = Pipeline(
        steps=[("onehot", OneHotEncoder(handle_unknown="ignore", sparse_output=False))]
    )
    preprocessor = ColumnTransformer(
        transformers=[
            ("num", numeric_pipeline, NUMERIC_FEATURES + BINARY_FEATURES),
            ("cat", categorical_pipeline, CATEGORICAL_FEATURES),
        ]
    )
    return preprocessor


def train(X_train, y_train, preprocessor, scale_pos_weight: float = 1.0):
    """Try XGBoost first; fall back to RandomForest.

    Parameters
    ----------
    scale_pos_weight : float
        Ratio of negative-to-positive samples in the training set.
        Passed directly to XGBClassifier to up-weight the minority class
        (churners) and improve recall.  Computed as:
            (# No-Churn samples) / (# Churn samples)
    """
    X_train_proc = preprocessor.fit_transform(X_train)

    # Attempt XGBoost
    try:
        from xgboost import XGBClassifier
        print(f"[INFO] Training XGBoostClassifier  (scale_pos_weight={scale_pos_weight:.4f}) ...")
        model = XGBClassifier(
            n_estimators=300,
            max_depth=6,
            learning_rate=0.05,
            subsample=0.8,
            colsample_bytree=0.8,
            eval_metric="logloss",
            scale_pos_weight=scale_pos_weight,   # <-- class-imbalance correction
            random_state=42,
        )
    except ImportError:
        print("[INFO] XGBoost not available -- training RandomForestClassifier ...")
        model = RandomForestClassifier(
            n_estimators=300,
            max_depth=None,
            min_samples_split=5,
            class_weight="balanced",             # equivalent fallback for RF
            random_state=42,
            n_jobs=-1,
        )

    model.fit(X_train_proc, y_train)
    return model


def evaluate(model, preprocessor, X_test, y_test):
    """Print classification metrics."""
    X_test_proc = preprocessor.transform(X_test)
    y_pred = model.predict(X_test_proc)

    acc  = accuracy_score(y_test, y_pred)
    prec = precision_score(y_test, y_pred, zero_division=0)
    rec  = recall_score(y_test, y_pred, zero_division=0)
    f1   = f1_score(y_test, y_pred, zero_division=0)

    print("\n" + "=" * 50)
    print("  MODEL EVALUATION")
    print("=" * 50)
    print(f"  Accuracy  : {acc:.4f}")
    print(f"  Precision : {prec:.4f}")
    print(f"  Recall    : {rec:.4f}")
    print(f"  F1 Score  : {f1:.4f}")
    print("=" * 50)
    print("\nDetailed Classification Report:")
    print(classification_report(y_test, y_pred, target_names=["No Churn", "Churn"]))


def save_artifacts(model, preprocessor):
    """Persist model and preprocessor to disk."""
    joblib.dump(model, MODEL_PATH)
    joblib.dump(preprocessor, PREPROCESSOR_PATH)
    print(f"\n[INFO] Model saved      -> {MODEL_PATH}")
    print(f"[INFO] Preprocessor saved -> {PREPROCESSOR_PATH}")


def main():
    print("\n=== Customer Churn Model Training ===\n")

    df = load_data()
    print(f"[INFO] Dataset shape: {df.shape}")

    X, y = preprocess_data(df)
    print(f"[INFO] Features: {X.shape[1]}  |  Target distribution:\n{y.value_counts().to_string()}")

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    print(f"[INFO] Train size: {len(X_train)}  |  Test size: {len(X_test)}")

    # Compute scale_pos_weight = (# negative samples) / (# positive samples)
    # in the training set, so XGBoost up-weights the minority churn class.
    neg  = int((y_train == 0).sum())
    pos  = int((y_train == 1).sum())
    spw  = neg / pos
    print(f"[INFO] Class counts in train  ->  No-Churn: {neg}  |  Churn: {pos}")
    print(f"[INFO] scale_pos_weight = {neg}/{pos} = {spw:.4f}")

    preprocessor = build_preprocessor()
    model = train(X_train, y_train, preprocessor, scale_pos_weight=spw)
    evaluate(model, preprocessor, X_test, y_test)
    save_artifacts(model, preprocessor)

    print("\n[DONE] Training complete!\n")


if __name__ == "__main__":
    main()
