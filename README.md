# ChurnGuard — Customer Churn Prediction App

An end-to-end ML web application that predicts telecom customer churn using a model trained on the IBM Telco Customer Churn dataset.

## Project Structure

```
churn-predictor/
├── backend/
│   ├── main.py            # FastAPI API server
│   ├── train_model.py     # Standalone model training script
│   ├── requirements.txt   # Python dependencies
│   └── model/
│       ├── model.pkl          # Saved trained model (generated after training)
│       └── preprocessor.pkl   # Saved preprocessor (generated after training)
└── frontend/
    ├── src/
    │   ├── App.jsx
    │   ├── components/
    │   │   ├── CustomerForm.jsx
    │   │   └── PredictionResult.jsx
    │   ├── fieldConfig.js
    │   ├── index.css
    │   └── main.jsx
    ├── index.html
    ├── package.json
    ├── tailwind.config.js
    └── vite.config.js
```

---

## 🐍 Backend Setup

### 1. Create & activate a virtual environment (recommended)

```bash
cd backend
python -m venv .venv

# Windows
.venv\Scripts\activate

# macOS / Linux
source .venv/bin/activate
```

### 2. Install Python dependencies

```bash
pip install -r requirements.txt
```

### 3. Train the model

This step downloads the Telco Customer Churn dataset (or reads it from a local file if already present), trains the model, and saves `model.pkl` and `preprocessor.pkl` to `backend/model/`.

```bash
python train_model.py
```

The training script will print metrics like this:
```
==================================================
  MODEL EVALUATION
==================================================
  Accuracy  : 0.8120
  Precision : 0.6802
  Recall    : 0.5543
  F1 Score  : 0.6109
==================================================
```

> **Tip:** You can also place your own copy of `WA_Fn-UseC_-Telco-Customer-Churn.csv` inside the `backend/` directory and the script will use it automatically.

### 4. Start the API server

```bash
uvicorn main:app --reload --port 8000
```

The API will be available at: [http://localhost:8000](http://localhost:8000)

Interactive API docs: [http://localhost:8000/docs](http://localhost:8000/docs)

---

## ⚛️ Frontend Setup

### 1. Install Node dependencies

```bash
cd frontend
npm install
```

### 2. Start the dev server

```bash
npm run dev
```

The app will open at: [http://localhost:5173](http://localhost:5173)

---

## API Reference

### `GET /health`

Returns API status.

```json
{ "status": "ok", "message": "Churn Prediction API is running." }
```

### `POST /predict`

**Request body (JSON):**

| Field | Type | Description |
|-------|------|-------------|
| `tenure` | number | Months with the company |
| `MonthlyCharges` | number | Monthly bill amount |
| `TotalCharges` | number | Total charges to date |
| `SeniorCitizen` | 0 or 1 | 1 if senior citizen |
| `gender` | `"Male"` \| `"Female"` | Customer gender |
| `Contract` | `"Month-to-month"` \| `"One year"` \| `"Two year"` | Contract type |
| `InternetService` | `"DSL"` \| `"Fiber optic"` \| `"No"` | Internet service type |
| `PaymentMethod` | string | One of four payment methods |
| `Partner`, `Dependents`, `PhoneService`, `PaperlessBilling` | `"Yes"` \| `"No"` | Yes/No fields |
| `MultipleLines`, `OnlineSecurity`, `OnlineBackup`, `DeviceProtection`, `TechSupport`, `StreamingTV`, `StreamingMovies` | string | Yes / No / No internet service |

**Response:**

```json
{
  "churn_prediction": "Yes",
  "churn_probability": 0.7823
}
```

---

## Environment Variables

If your backend runs on a different port or host, set `VITE_API_URL` in a `.env` file inside `frontend/`:

```env
VITE_API_URL=http://localhost:8000
```

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| ML Model | XGBoost / RandomForestClassifier |
| Backend | Python 3.10+, FastAPI, scikit-learn, joblib |
| Dataset | IBM Telco Customer Churn (Kaggle / GitHub) |
| Frontend | React 18, Vite, Tailwind CSS |

---

## License

MIT
