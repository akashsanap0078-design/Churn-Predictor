import React, { useEffect, useRef } from 'react';

/**
 * PredictionResult
 * Displays churn prediction results with an animated gauge and badge.
 * Props:
 *   result - { churn_prediction: "Yes"|"No", churn_probability: 0.xx }
 */
export default function PredictionResult({ result }) {
  const { churn_prediction, churn_probability } = result;
  const pct = Math.round(churn_probability * 100);

  const isHigh   = pct >= 70;
  const isMedium = pct >= 40 && pct < 70;
  const isLow    = pct < 40;

  const circleRef = useRef(null);

  // Determine colors
  const color = isHigh ? '#f85149' : isMedium ? '#d29922' : '#3fb950';
  const bgColor = isHigh
    ? 'rgba(248, 81, 73, 0.08)'
    : isMedium
    ? 'rgba(210, 153, 34, 0.08)'
    : 'rgba(63, 185, 80, 0.08)';

  const riskLabel = isHigh ? 'High Risk' : isMedium ? 'Medium Risk' : 'Low Risk';

  // Animate SVG circle progress
  const radius = 54;
  const circumference = 2 * Math.PI * radius;

  useEffect(() => {
    if (!circleRef.current) return;
    const offset = circumference - (pct / 100) * circumference;
    circleRef.current.style.strokeDashoffset = offset;
  }, [pct, circumference]);

  return (
    <div
      id="prediction-result"
      className="card animate-fade-in-up mt-8"
      role="region"
      aria-label="Prediction Result"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#8b949e] mb-1">
            Prediction Result
          </p>
          <h2 className="text-xl font-bold text-[#e6edf3]">Churn Risk Analysis</h2>
        </div>
        {/* Verdict badge */}
        <div
          className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold border"
          style={{
            color,
            borderColor: color,
            backgroundColor: bgColor,
          }}
          aria-label={`Churn prediction: ${churn_prediction}`}
        >
          <span
            className="relative flex h-2.5 w-2.5"
            aria-hidden="true"
          >
            <span
              className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
              style={{ backgroundColor: color }}
            />
            <span
              className="relative inline-flex rounded-full h-2.5 w-2.5"
              style={{ backgroundColor: color }}
            />
          </span>
          {churn_prediction === 'Yes' ? 'Will Churn' : 'Will Not Churn'}
        </div>
      </div>

      {/* Main content */}
      <div className="flex flex-col sm:flex-row items-center gap-8">
        {/* Circular gauge */}
        <div className="relative flex-shrink-0" aria-label={`Churn probability: ${pct}%`}>
          <svg width="144" height="144" viewBox="0 0 144 144" role="img" aria-hidden="true">
            {/* Track */}
            <circle
              cx="72"
              cy="72"
              r={radius}
              fill="none"
              stroke="#30363d"
              strokeWidth="10"
            />
            {/* Progress */}
            <circle
              ref={circleRef}
              cx="72"
              cy="72"
              r={radius}
              fill="none"
              stroke={color}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference}
              transform="rotate(-90 72 72)"
              style={{
                transition: 'stroke-dashoffset 1s cubic-bezier(0.4, 0, 0.2, 1)',
                filter: `drop-shadow(0 0 8px ${color}90)`,
              }}
            />
          </svg>
          {/* Center text */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-extrabold" style={{ color }}>
              {pct}%
            </span>
            <span className="text-xs text-[#8b949e] font-medium mt-0.5">Probability</span>
          </div>
        </div>

        {/* Details */}
        <div className="flex-1 w-full space-y-4">
          {/* Risk level */}
          <div
            className="flex items-center justify-between p-4 rounded-xl"
            style={{ backgroundColor: bgColor, border: `1px solid ${color}30` }}
          >
            <div>
              <p className="text-xs text-[#8b949e] font-medium mb-0.5">Risk Level</p>
              <p className="text-lg font-bold" style={{ color }}>
                {riskLabel}
              </p>
            </div>
            <div
              className="text-3xl"
              aria-hidden="true"
            >
              {isHigh ? '⚠️' : isMedium ? '⚡' : '✅'}
            </div>
          </div>

          {/* Probability bar */}
          <div>
            <div className="flex justify-between mb-2">
              <span className="text-xs text-[#8b949e] font-medium">Churn Probability</span>
              <span className="text-xs font-bold" style={{ color }}>
                {pct}%
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-[#30363d] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-1000 ease-out"
                style={{
                  width: `${pct}%`,
                  backgroundColor: color,
                  boxShadow: `0 0 8px ${color}80`,
                }}
                role="progressbar"
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
              />
            </div>
          </div>

          {/* Recommendation */}
          <div className="flex gap-3 p-3 rounded-xl bg-[#0d1117] border border-[#30363d]">
            <span className="text-base mt-0.5" aria-hidden="true">
              {churn_prediction === 'Yes' ? '💡' : '🎉'}
            </span>
            <p className="text-sm text-[#8b949e] leading-relaxed">
              {churn_prediction === 'Yes'
                ? 'This customer has a elevated risk of churning. Consider offering retention incentives, personalized discounts, or proactive support outreach.'
                : 'This customer appears satisfied and is unlikely to churn. Continue delivering quality service to maintain engagement.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
