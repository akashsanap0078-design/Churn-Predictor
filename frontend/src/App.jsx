import React, { useState } from 'react';
import CustomerForm from './components/CustomerForm';
import PredictionResult from './components/PredictionResult';
import BatchUpload from './components/BatchUpload';
import { DEFAULT_VALUES } from './fieldConfig';

const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

export default function App() {
  const [activeTab, setActiveTab]   = useState('single'); // 'single' | 'batch'

  // ── Single-customer state ───────────────────────────────────────────────────
  const [values, setValues]     = useState(DEFAULT_VALUES);
  const [result, setResult]     = useState(null);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState(null);
  const [apiStatus, setApiStatus] = useState(null); // 'ok' | 'error' | null

  const handleChange = (name, value) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    // Clear previous result when form changes
    if (result) setResult(null);
    if (error) setError(null);
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);
    setResult(null);

    // Basic validation: numeric fields must not be empty
    const numericFields = ['tenure', 'MonthlyCharges', 'TotalCharges'];
    for (const f of numericFields) {
      if (values[f] === '' || values[f] === null) {
        setError(`Please enter a value for "${f}".`);
        setLoading(false);
        return;
      }
    }

    try {
      const payload = {
        ...values,
        tenure:         Number(values.tenure),
        MonthlyCharges: Number(values.MonthlyCharges),
        TotalCharges:   Number(values.TotalCharges),
        SeniorCitizen:  Number(values.SeniorCitizen),
      };

      const res = await fetch(`${API_BASE}/predict`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(payload),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.detail ?? `Server error: ${res.status}`);
      }

      const data = await res.json();
      setResult(data);
      setApiStatus('ok');

      // Scroll to result
      setTimeout(() => {
        document.getElementById('prediction-result')?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }, 100);
    } catch (err) {
      setApiStatus('error');
      setError(
        err.message.includes('fetch')
          ? 'Cannot reach the prediction API. Make sure the backend is running on port 8000.'
          : err.message,
      );
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setValues(DEFAULT_VALUES);
    setResult(null);
    setError(null);
  };

  return (
    <div className="min-h-screen">
      {/* ── Header ─────────────────────────────────────────── */}
      <header className="sticky top-0 z-10 border-b border-[#30363d] bg-[#0d1117]/80 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#4f86f7]/10 border border-[#4f86f7]/30 flex items-center justify-center">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#4f86f7"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
              </svg>
            </div>
            <span className="font-bold text-[#e6edf3] tracking-tight">
              Churn<span className="text-[#4f86f7]">Guard</span>
            </span>
          </div>

          <div className="flex items-center gap-3">
            {result && activeTab === 'single' && (
              <button
                id="reset-button"
                onClick={handleReset}
                className="text-xs text-[#8b949e] hover:text-[#e6edf3] transition-colors px-3 py-1.5 rounded-lg border border-[#30363d] hover:border-[#484f58]"
              >
                ↺ Reset
              </button>
            )}
            <a
              href={`${API_BASE}/docs`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-[#8b949e] hover:text-[#4f86f7] transition-colors"
            >
              API Docs ↗
            </a>
          </div>
        </div>
      </header>

      {/* ── Hero ────────────────────────────────────────────── */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-12 pb-8 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#4f86f7]/10 border border-[#4f86f7]/20 text-xs text-[#4f86f7] font-semibold mb-6">
          <span aria-hidden="true">🤖</span>
          ML-Powered Prediction
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#e6edf3] leading-tight mb-3">
          Customer Churn{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#4f86f7] to-[#7c53e8]">
            Prediction
          </span>
        </h1>
        <p className="text-[#8b949e] text-base max-w-lg mx-auto leading-relaxed">
          Analyse a single customer or upload a CSV to predict churn risk across your
          entire customer base — powered by a model trained on the IBM Telco dataset.
        </p>
      </section>

      {/* ── Tab Switcher ─────────────────────────────────────── */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 mb-6">
        <div className="tab-switcher" role="tablist" aria-label="Prediction mode">
          <button
            id="tab-single"
            role="tab"
            aria-selected={activeTab === 'single'}
            aria-controls="panel-single"
            className={`tab-btn${activeTab === 'single' ? ' tab-btn--active' : ''}`}
            onClick={() => setActiveTab('single')}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24"
              fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
              aria-hidden="true">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            Single Customer
          </button>
          <button
            id="tab-batch"
            role="tab"
            aria-selected={activeTab === 'batch'}
            aria-controls="panel-batch"
            className={`tab-btn${activeTab === 'batch' ? ' tab-btn--active' : ''}`}
            onClick={() => setActiveTab('batch')}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24"
              fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
              aria-hidden="true">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
              <polyline points="10 9 9 9 8 9" />
            </svg>
            Batch Upload
          </button>
        </div>
      </div>

      {/* ── Main ─────────────────────────────────────────────── */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 pb-16" id="main-content">

        {/* Single Customer Panel */}
        <div
          id="panel-single"
          role="tabpanel"
          aria-labelledby="tab-single"
          hidden={activeTab !== 'single'}
        >
          {/* Form card */}
          <div className="card">
            <CustomerForm
              values={values}
              onChange={handleChange}
              onSubmit={handleSubmit}
              loading={loading}
            />
          </div>

          {/* Error alert */}
          {error && (
            <div
              id="error-alert"
              role="alert"
              className="animate-fade-in-up mt-6 flex gap-3 items-start p-4 rounded-xl bg-[#f85149]/10 border border-[#f85149]/30 text-sm text-[#f85149]"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="mt-0.5 flex-shrink-0"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <span>{error}</span>
            </div>
          )}

          {/* Result */}
          {result && <PredictionResult result={result} />}
        </div>

        {/* Batch Upload Panel */}
        <div
          id="panel-batch"
          role="tabpanel"
          aria-labelledby="tab-batch"
          hidden={activeTab !== 'batch'}
        >
          <BatchUpload />
        </div>
      </main>

      {/* ── Footer ───────────────────────────────────────────── */}
      <footer className="border-t border-[#30363d] py-6 text-center text-xs text-[#8b949e]">
        ChurnGuard — Powered by FastAPI &amp; React &nbsp;·&nbsp; IBM Telco Dataset
      </footer>
    </div>
  );
}
