import React, { useCallback, useRef, useState } from 'react';

const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

// ── Helpers ──────────────────────────────────────────────────────────────────

function getRiskInfo(prob) {
  const pct = Math.round(prob * 100);
  if (pct >= 70) return { label: 'High',   color: '#f85149', bg: 'rgba(248,81,73,0.12)',   border: 'rgba(248,81,73,0.35)'   };
  if (pct >= 40) return { label: 'Medium', color: '#d29922', bg: 'rgba(210,153,34,0.12)',  border: 'rgba(210,153,34,0.35)'  };
  return              { label: 'Low',    color: '#3fb950', bg: 'rgba(63,185,80,0.12)',   border: 'rgba(63,185,80,0.35)'   };
}

function escapeCsvValue(val) {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadCsv(results) {
  if (!results.length) return;
  const headers = Object.keys(results[0]);
  const rows = results.map(r => headers.map(h => escapeCsvValue(r[h])).join(','));
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'churn_predictions.csv';
  a.click();
  URL.revokeObjectURL(url);
}

// ── Sub-components ────────────────────────────────────────────────────────────

function SortIcon({ direction }) {
  if (!direction) return <span className="batch-sort-icon batch-sort-none">⇅</span>;
  return <span className="batch-sort-icon">{direction === 'asc' ? '↑' : '↓'}</span>;
}

function RiskBadge({ prob }) {
  const { label, color, bg, border } = getRiskInfo(prob);
  return (
    <span
      className="batch-risk-badge"
      style={{ color, backgroundColor: bg, border: `1px solid ${border}` }}
    >
      {label === 'High' ? '⚠ ' : label === 'Medium' ? '⚡ ' : '✓ '}
      {label}
    </span>
  );
}

function SummaryBar({ summary }) {
  const { processed, high_risk_count, high_risk_pct, skipped } = summary;
  return (
    <div className="batch-summary">
      <div className="batch-summary-stat">
        <span className="batch-summary-val">{processed}</span>
        <span className="batch-summary-label">Customers Processed</span>
      </div>
      <div className="batch-summary-divider" />
      <div className="batch-summary-stat">
        <span className="batch-summary-val" style={{ color: '#f85149' }}>{high_risk_count}</span>
        <span className="batch-summary-label">High Risk</span>
      </div>
      <div className="batch-summary-divider" />
      <div className="batch-summary-stat">
        <span className="batch-summary-val" style={{ color: '#f85149' }}>{high_risk_pct}%</span>
        <span className="batch-summary-label">Churn Rate (High)</span>
      </div>
      {skipped > 0 && (
        <>
          <div className="batch-summary-divider" />
          <div className="batch-summary-stat">
            <span className="batch-summary-val" style={{ color: '#d29922' }}>{skipped}</span>
            <span className="batch-summary-label">Rows Skipped</span>
          </div>
        </>
      )}
    </div>
  );
}

function SkippedWarning({ skippedRows }) {
  if (!skippedRows.length) return null;
  return (
    <div className="batch-warning" role="alert">
      <div className="batch-warning-header">
        <span>⚠</span>
        <strong>{skippedRows.length} row{skippedRows.length > 1 ? 's' : ''} were skipped due to errors:</strong>
      </div>
      <ul className="batch-warning-list">
        {skippedRows.map((s, i) => (
          <li key={i}>
            <span className="batch-warning-row">Row {s.row}:</span> {s.reason}
          </li>
        ))}
      </ul>
    </div>
  );
}

// ── Dropzone ─────────────────────────────────────────────────────────────────

function Dropzone({ onFile, loading }) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef(null);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) onFile(file);
  }, [onFile]);

  const handleDragOver = (e) => { e.preventDefault(); setDragging(true); };
  const handleDragLeave = () => setDragging(false);

  const handleChange = (e) => {
    const file = e.target.files[0];
    if (file) onFile(file);
    e.target.value = '';
  };

  return (
    <div
      className={`batch-dropzone${dragging ? ' batch-dropzone--active' : ''}`}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onClick={() => !loading && inputRef.current?.click()}
      role="button"
      tabIndex={0}
      aria-label="Upload CSV file"
      onKeyDown={(e) => e.key === 'Enter' && !loading && inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".csv"
        className="batch-dropzone-input"
        onChange={handleChange}
        disabled={loading}
        aria-hidden="true"
      />

      {loading ? (
        <div className="batch-dropzone-inner">
          <div className="spinner" style={{ width: 32, height: 32, borderWidth: 3 }} />
          <p className="batch-dropzone-title">Running predictions…</p>
          <p className="batch-dropzone-sub">This may take a moment for large files.</p>
        </div>
      ) : (
        <div className="batch-dropzone-inner">
          <div className="batch-dropzone-icon" aria-hidden="true">
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24"
              fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
          </div>
          <p className="batch-dropzone-title">
            {dragging ? 'Drop your CSV here' : 'Drag & drop your CSV file here'}
          </p>
          <p className="batch-dropzone-sub">or click to browse — .csv files only</p>
          <div className="batch-dropzone-hint">
            Required columns: tenure, MonthlyCharges, TotalCharges, Contract, InternetService,
            PaymentMethod, gender, SeniorCitizen, Partner, Dependents, PhoneService,
            MultipleLines, OnlineSecurity, OnlineBackup, DeviceProtection, TechSupport,
            StreamingTV, StreamingMovies, PaperlessBilling
          </div>
        </div>
      )}
    </div>
  );
}

// ── Results Table ─────────────────────────────────────────────────────────────

function ResultsTable({ results }) {
  const [sortCol, setSortCol] = useState('churn_probability');
  const [sortDir, setSortDir] = useState('desc');

  const handleSort = (col) => {
    if (sortCol === col) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortCol(col);
      setSortDir(col === 'churn_probability' ? 'desc' : 'asc');
    }
  };

  const sorted = [...results].sort((a, b) => {
    const aVal = a[sortCol];
    const bVal = b[sortCol];
    const dir = sortDir === 'asc' ? 1 : -1;
    if (typeof aVal === 'number' && typeof bVal === 'number') return (aVal - bVal) * dir;
    return String(aVal).localeCompare(String(bVal)) * dir;
  });

  const cols = [
    { key: '_row',              label: '#',          sortable: false },
    { key: 'churn_probability', label: 'Churn Prob', sortable: true  },
    { key: '_risk',             label: 'Risk Level', sortable: false },
    { key: 'tenure',            label: 'Tenure (mo)', sortable: true  },
    { key: 'Contract',          label: 'Contract',   sortable: true  },
    { key: 'MonthlyCharges',    label: 'Monthly $',  sortable: true  },
    { key: 'churn_prediction',  label: 'Prediction', sortable: true  },
  ];

  return (
    <div className="batch-table-wrapper">
      <table className="batch-table" aria-label="Batch prediction results">
        <thead>
          <tr>
            {cols.map(col => (
              <th
                key={col.key}
                className={`batch-th${col.sortable ? ' batch-th--sortable' : ''}`}
                onClick={() => col.sortable && handleSort(col.key)}
                aria-sort={col.sortable && sortCol === col.key ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined}
              >
                {col.label}
                {col.sortable && <SortIcon direction={sortCol === col.key ? sortDir : null} />}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row, i) => {
            const prob = row.churn_probability;
            const pct  = Math.round(prob * 100);
            const { color } = getRiskInfo(prob);
            const isChurn = row.churn_prediction === 'Yes';
            return (
              <tr key={i} className="batch-tr">
                <td className="batch-td batch-td--muted">{i + 1}</td>
                <td className="batch-td">
                  <div className="batch-prob-cell">
                    <span className="batch-prob-val" style={{ color }}>{pct}%</span>
                    <div className="batch-prob-bar-bg">
                      <div
                        className="batch-prob-bar-fill"
                        style={{ width: `${pct}%`, backgroundColor: color }}
                      />
                    </div>
                  </div>
                </td>
                <td className="batch-td"><RiskBadge prob={prob} /></td>
                <td className="batch-td batch-td--num">{row.tenure ?? '—'}</td>
                <td className="batch-td">{row.Contract ?? '—'}</td>
                <td className="batch-td batch-td--num">${Number(row.MonthlyCharges ?? 0).toFixed(2)}</td>
                <td className="batch-td">
                  <span
                    className="batch-prediction-badge"
                    style={{
                      color: isChurn ? '#f85149' : '#3fb950',
                      backgroundColor: isChurn ? 'rgba(248,81,73,0.1)' : 'rgba(63,185,80,0.1)',
                    }}
                  >
                    {isChurn ? '↑ Yes' : '✓ No'}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export default function BatchUpload() {
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState(null);
  const [batchData, setBatchData] = useState(null); // { results, skipped_rows, summary }
  const [fileName, setFileName]   = useState(null);

  const handleFile = async (file) => {
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError('Please upload a .csv file.');
      return;
    }

    setLoading(true);
    setError(null);
    setBatchData(null);
    setFileName(file.name);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch(`${API_BASE}/predict-batch`, {
        method: 'POST',
        body: formData,
      });

      const body = await res.json().catch(() => ({}));

      if (!res.ok) {
        // Handle structured missing-column error
        if (res.status === 422 && body?.detail?.missing_columns) {
          const cols = body.detail.missing_columns.join(', ');
          throw new Error(`Missing required columns: ${cols}`);
        }
        throw new Error(body?.detail ?? `Server error: ${res.status}`);
      }

      setBatchData(body);
      setTimeout(() => {
        document.getElementById('batch-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } catch (err) {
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
    setBatchData(null);
    setError(null);
    setFileName(null);
  };

  return (
    <div className="batch-root">
      {/* Upload card */}
      <div className="card">
        <div className="batch-card-header">
          <div>
            <p className="section-heading">Batch Upload</p>
            <h2 className="batch-card-title">Bulk Churn Prediction</h2>
            <p className="batch-card-sub">
              Upload a CSV with customer data to predict churn risk for your entire customer base at once.
            </p>
          </div>
          {batchData && (
            <div className="batch-header-actions">
              <button
                id="batch-download-btn"
                className="btn-secondary"
                onClick={() => downloadCsv(batchData.results)}
                title="Download full results with predictions as CSV"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24"
                  fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                  aria-hidden="true">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                Download Results CSV
              </button>
              <button
                id="batch-reset-btn"
                className="btn-ghost"
                onClick={handleReset}
              >
                ↺ New Upload
              </button>
            </div>
          )}
        </div>

        <Dropzone onFile={handleFile} loading={loading} />

        {fileName && !loading && (
          <p className="batch-filename">
            <span aria-hidden="true">📄</span> {fileName}
          </p>
        )}
      </div>

      {/* Error */}
      {error && (
        <div id="batch-error" role="alert" className="animate-fade-in-up batch-error">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24"
            fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
            className="batch-error-icon" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <span>{error}</span>
        </div>
      )}

      {/* Results section */}
      {batchData && (
        <div id="batch-results" className="animate-fade-in-up batch-results">
          {/* Summary stats */}
          <SummaryBar summary={batchData.summary} />

          {/* Skipped row warnings */}
          <SkippedWarning skippedRows={batchData.skipped_rows} />

          {/* Results table */}
          {batchData.results.length > 0 ? (
            <div className="card batch-table-card">
              <div className="batch-table-header">
                <div>
                  <p className="section-heading">Results</p>
                  <p className="batch-table-count">
                    {batchData.results.length} customer{batchData.results.length !== 1 ? 's' : ''} — sorted by highest churn risk
                  </p>
                </div>
              </div>
              <ResultsTable results={batchData.results} />
            </div>
          ) : (
            <div className="card batch-empty">No valid rows to display.</div>
          )}
        </div>
      )}
    </div>
  );
}
