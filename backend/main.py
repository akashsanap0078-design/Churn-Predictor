"""
main.py — FastAPI application for Customer Churn Prediction.

Endpoints:
    GET  /health          → health check
    POST /predict         → single-customer churn prediction
    POST /predict-batch   → batch churn prediction via CSV upload

Run with:
    uvicorn main:app --reload --port 8000
"""

import io
import os
from pathlib import Path
from typing import Any, Dict, List, Literal

import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# ─── Paths ────────────────────────────────────────────────────────────────────
BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH       = BASE_DIR / "model" / "model.pkl"
PREPROCESSOR_PATH = BASE_DIR / "model" / "preprocessor.pkl"

# ─── App Setup ────────────────────────────────────────────────────────────────
app = FastAPI(
    title="Customer Churn Prediction API",
    description="Predicts telecom customer churn using a trained ML model.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Load Artifacts at Startup ────────────────────────────────────────────────
_model = None
_preprocessor = None


def get_model():
    global _model, _preprocessor
    if _model is None:
        if not MODEL_PATH.exists() or not PREPROCESSOR_PATH.exists():
            raise HTTPException(
                status_code=503,
                detail=(
                    "Model artifacts not found. "
                    "Please run `python train_model.py` first."
                ),
            )
        _model = joblib.load(MODEL_PATH)
        _preprocessor = joblib.load(PREPROCESSOR_PATH)
    return _model, _preprocessor


# ─── Request Schema ───────────────────────────────────────────────────────────
class CustomerData(BaseModel):
    tenure: float = Field(..., ge=0, description="Number of months the customer has stayed")
    MonthlyCharges: float = Field(..., ge=0, description="Monthly charge amount")
    TotalCharges: float = Field(..., ge=0, description="Total amount charged")
    SeniorCitizen: Literal[0, 1] = Field(..., description="1 if senior citizen, 0 otherwise")

    gender: Literal["Male", "Female"]
    Partner: Literal["Yes", "No"]
    Dependents: Literal["Yes", "No"]
    PhoneService: Literal["Yes", "No"]
    MultipleLines: Literal["Yes", "No", "No phone service"]
    InternetService: Literal["DSL", "Fiber optic", "No"]
    OnlineSecurity: Literal["Yes", "No", "No internet service"]
    OnlineBackup: Literal["Yes", "No", "No internet service"]
    DeviceProtection: Literal["Yes", "No", "No internet service"]
    TechSupport: Literal["Yes", "No", "No internet service"]
    StreamingTV: Literal["Yes", "No", "No internet service"]
    StreamingMovies: Literal["Yes", "No", "No internet service"]
    Contract: Literal["Month-to-month", "One year", "Two year"]
    PaperlessBilling: Literal["Yes", "No"]
    PaymentMethod: Literal[
        "Electronic check",
        "Mailed check",
        "Bank transfer (automatic)",
        "Credit card (automatic)",
    ]

    model_config = {
        "json_schema_extra": {
            "example": {
                "tenure": 12,
                "MonthlyCharges": 65.5,
                "TotalCharges": 786.0,
                "SeniorCitizen": 0,
                "gender": "Male",
                "Partner": "Yes",
                "Dependents": "No",
                "PhoneService": "Yes",
                "MultipleLines": "No",
                "InternetService": "Fiber optic",
                "OnlineSecurity": "No",
                "OnlineBackup": "No",
                "DeviceProtection": "No",
                "TechSupport": "No",
                "StreamingTV": "No",
                "StreamingMovies": "No",
                "Contract": "Month-to-month",
                "PaperlessBilling": "Yes",
                "PaymentMethod": "Electronic check",
            }
        }
    }


# ─── Response Schema ──────────────────────────────────────────────────────────
class PredictionResponse(BaseModel):
    churn_prediction: Literal["Yes", "No"]
    churn_probability: float


# ─── Feature Order (must match train_model.py) ────────────────────────────────
NUMERIC_FEATURES     = ["tenure", "MonthlyCharges", "TotalCharges"]
BINARY_FEATURES      = ["SeniorCitizen"]
CATEGORICAL_FEATURES = [
    "gender", "Partner", "Dependents", "PhoneService", "MultipleLines",
    "InternetService", "OnlineSecurity", "OnlineBackup", "DeviceProtection",
    "TechSupport", "StreamingTV", "StreamingMovies", "Contract",
    "PaperlessBilling", "PaymentMethod",
]
ALL_FEATURES = NUMERIC_FEATURES + BINARY_FEATURES + CATEGORICAL_FEATURES

# ─── Allowed Category Values (mirrors the training data vocabulary) ───────────
# Any value not in these sets will be caught before reaching the preprocessor,
# because OneHotEncoder(handle_unknown='ignore') silently zeroes unknown values
# and would produce garbage predictions without this guard.
VALID_CATEGORIES: Dict[str, List[str]] = {
    "gender":           ["Male", "Female"],
    "Partner":          ["Yes", "No"],
    "Dependents":       ["Yes", "No"],
    "PhoneService":     ["Yes", "No"],
    "MultipleLines":    ["Yes", "No", "No phone service"],
    "InternetService":  ["DSL", "Fiber optic", "No"],
    "OnlineSecurity":   ["Yes", "No", "No internet service"],
    "OnlineBackup":     ["Yes", "No", "No internet service"],
    "DeviceProtection": ["Yes", "No", "No internet service"],
    "TechSupport":      ["Yes", "No", "No internet service"],
    "StreamingTV":      ["Yes", "No", "No internet service"],
    "StreamingMovies":  ["Yes", "No", "No internet service"],
    "Contract":         ["Month-to-month", "One year", "Two year"],
    "PaperlessBilling": ["Yes", "No"],
    "PaymentMethod":    [
        "Electronic check",
        "Mailed check",
        "Bank transfer (automatic)",
        "Credit card (automatic)",
    ],
}


def validate_categories(row: Dict[str, Any]) -> List[str]:
    """
    Check every categorical column in *row* against VALID_CATEGORIES.

    Returns a list of human-readable violation strings.
    An empty list means the row is clean.

    Example violation:
        'Contract: got "Three year", expected one of: Month-to-month, One year, Two year'
    """
    violations: List[str] = []
    for col, allowed in VALID_CATEGORIES.items():
        val = row.get(col)
        if val not in allowed:
            allowed_str = ", ".join(allowed)
            violations.append(
                f'{col}: got "{val}", expected one of: {allowed_str}'
            )
    return violations


# ─── Endpoints ────────────────────────────────────────────────────────────────
@app.get("/health", summary="Health check")
def health():
    return {"status": "ok", "message": "Churn Prediction API is running."}


@app.post("/predict", response_model=PredictionResponse, summary="Predict customer churn")
def predict(customer: CustomerData):
    model, preprocessor = get_model()

    # Build input DataFrame in the correct feature order
    data = {
        "tenure":          [customer.tenure],
        "MonthlyCharges":  [customer.MonthlyCharges],
        "TotalCharges":    [customer.TotalCharges],
        "SeniorCitizen":   [customer.SeniorCitizen],
        "gender":          [customer.gender],
        "Partner":         [customer.Partner],
        "Dependents":      [customer.Dependents],
        "PhoneService":    [customer.PhoneService],
        "MultipleLines":   [customer.MultipleLines],
        "InternetService": [customer.InternetService],
        "OnlineSecurity":  [customer.OnlineSecurity],
        "OnlineBackup":    [customer.OnlineBackup],
        "DeviceProtection":[customer.DeviceProtection],
        "TechSupport":     [customer.TechSupport],
        "StreamingTV":     [customer.StreamingTV],
        "StreamingMovies": [customer.StreamingMovies],
        "Contract":        [customer.Contract],
        "PaperlessBilling":[customer.PaperlessBilling],
        "PaymentMethod":   [customer.PaymentMethod],
    }

    # Guard: Pydantic Literal fields already enforce valid values for the
    # single-predict endpoint, but run the same check defensively so any
    # future schema loosening doesn't silently produce garbage predictions.
    row_dict = {k: v[0] for k, v in data.items()}
    violations = validate_categories(row_dict)
    if violations:
        raise HTTPException(
            status_code=422,
            detail={
                "message": "One or more fields contain values the model was not trained on.",
                "invalid_fields": violations,
            },
        )

    df = pd.DataFrame(data)[ALL_FEATURES]

    try:
        X_proc = preprocessor.transform(df)
        prob = float(model.predict_proba(X_proc)[0][1])
        label = "Yes" if prob >= 0.5 else "No"
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction error: {str(e)}")

    return PredictionResponse(
        churn_prediction=label,
        churn_probability=round(prob, 4),
    )


# ─── Batch Prediction Endpoint ────────────────────────────────────────────────
REQUIRED_COLUMNS = set(ALL_FEATURES)


@app.post("/predict-batch", summary="Batch predict churn from a CSV file upload")
async def predict_batch(file: UploadFile = File(...)) -> Dict[str, Any]:
    """
    Accept a multipart CSV upload, run the churn model on every row, and
    return a JSON object with:
      - results: list of customer objects with predictions appended
      - skipped_rows: list of {row, reason} for any malformed rows
      - summary: {total, processed, skipped, high_risk_count, high_risk_pct}
    """
    # 1. Read the uploaded CSV into memory
    if not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Uploaded file must be a .csv file.")

    contents = await file.read()
    try:
        df_raw = pd.read_csv(io.StringIO(contents.decode("utf-8")))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Could not parse CSV: {str(e)}")

    # 2. Validate required columns
    present_cols = set(df_raw.columns.tolist())
    missing = REQUIRED_COLUMNS - present_cols
    if missing:
        missing_sorted = sorted(missing)
        raise HTTPException(
            status_code=422,
            detail={
                "message": "CSV is missing required columns.",
                "missing_columns": missing_sorted,
            },
        )

    # 3. Load model artifacts
    model, preprocessor = get_model()

    # 4. Process rows, skipping bad ones gracefully
    results: List[Dict[str, Any]] = []
    skipped_rows: List[Dict[str, Any]] = []

    for idx, row in df_raw.iterrows():
        row_number = int(idx) + 2  # 1-indexed, +1 for header row
        try:
            # Build a single-row DataFrame in the correct feature order
            row_data = {feat: [row[feat]] for feat in ALL_FEATURES}
            row_df = pd.DataFrame(row_data)

            # Coerce numeric columns
            for col in NUMERIC_FEATURES:
                row_df[col] = pd.to_numeric(row_df[col], errors="raise")
            for col in BINARY_FEATURES:
                row_df[col] = pd.to_numeric(row_df[col], errors="raise").astype(int)

            # Guard: reject rows with unknown category values before they
            # reach OneHotEncoder(handle_unknown='ignore'), which would
            # silently zero the feature and produce garbage predictions.
            cat_violations = validate_categories(row.to_dict())
            if cat_violations:
                raise ValueError(
                    "Unknown category value(s): " + "; ".join(cat_violations)
                )

            X_proc = preprocessor.transform(row_df)
            prob = float(model.predict_proba(X_proc)[0][1])
            label = "Yes" if prob >= 0.5 else "No"

            # Build result dict: all original fields + predictions
            record: Dict[str, Any] = row.to_dict()
            record["churn_prediction"] = label
            record["churn_probability"] = round(prob, 4)
            results.append(record)

        except Exception as exc:
            skipped_rows.append({
                "row": row_number,
                "reason": str(exc),
            })

    # 5. Compute summary stats
    total = len(df_raw)
    processed = len(results)
    high_risk = [r for r in results if r["churn_probability"] >= 0.70]
    high_risk_pct = round(len(high_risk) / processed * 100, 1) if processed > 0 else 0.0

    return {
        "results": results,
        "skipped_rows": skipped_rows,
        "summary": {
            "total": total,
            "processed": processed,
            "skipped": len(skipped_rows),
            "high_risk_count": len(high_risk),
            "high_risk_pct": high_risk_pct,
        },
    }
