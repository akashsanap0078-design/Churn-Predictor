import React from 'react';
import { FIELD_CONFIG, GROUPS } from '../fieldConfig';

/**
 * CustomerForm
 * Renders all 19 customer input fields organized by group.
 * Props:
 *   values       - form state object
 *   onChange(name, value) - handler
 *   onSubmit()   - submission handler
 *   loading      - bool
 */
export default function CustomerForm({ values, onChange, onSubmit, loading }) {
  // Organize fields by group
  const groups = Object.entries(GROUPS).map(([key, meta]) => ({
    key,
    ...meta,
    fields: FIELD_CONFIG.filter((f) => f.group === key),
  }));

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    const parsed = type === 'number' ? (value === '' ? '' : Number(value)) : value;
    onChange(name, parsed);
  };

  const handleSelectChange = (e) => {
    const { name, value } = e.target;
    // SeniorCitizen is numeric
    onChange(name, name === 'SeniorCitizen' ? Number(value) : value);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <form onSubmit={handleSubmit} id="churn-prediction-form" noValidate>
      <div className="space-y-8">
        {groups.map((group) => (
          <section key={group.key} aria-labelledby={`group-${group.key}`}>
            {/* Group heading */}
            <div className="flex items-center gap-2 mb-4">
              <span className="text-base">{group.icon}</span>
              <h2
                id={`group-${group.key}`}
                className="text-xs font-bold uppercase tracking-widest text-[#8b949e]"
              >
                {group.label}
              </h2>
              <div className="flex-1 h-px bg-[#30363d] ml-2" />
            </div>

            {/* Fields grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {group.fields.map((field) => (
                <div key={field.name} className="flex flex-col">
                  <label
                    htmlFor={`field-${field.name}`}
                    className="field-label"
                  >
                    {field.label}
                  </label>

                  {field.type === 'select' ? (
                    <select
                      id={`field-${field.name}`}
                      name={field.name}
                      value={values[field.name]}
                      onChange={handleSelectChange}
                      className="field-input cursor-pointer appearance-none"
                      required
                      style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'12\' height=\'12\' viewBox=\'0 0 12 12\'%3E%3Cpath fill=\'%238b949e\' d=\'M6 8L1 3h10z\'/%3E%3C/svg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 0.75rem center', paddingRight: '2rem' }}
                    >
                      {field.options.map((opt) => {
                        const val = typeof opt === 'object' ? opt.value : opt;
                        const lbl = typeof opt === 'object' ? opt.label : opt;
                        return (
                          <option key={val} value={val}>
                            {lbl}
                          </option>
                        );
                      })}
                    </select>
                  ) : (
                    <input
                      id={`field-${field.name}`}
                      type={field.type}
                      name={field.name}
                      value={values[field.name]}
                      onChange={handleChange}
                      min={field.min}
                      max={field.max}
                      step={field.step ?? 1}
                      placeholder={field.placeholder}
                      className="field-input [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      required
                    />
                  )}
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* Submit */}
      <div className="mt-10 flex justify-center">
        <button
          type="submit"
          id="predict-button"
          disabled={loading}
          className="btn-primary min-w-[200px]"
        >
          {loading ? (
            <>
              <span className="spinner" />
              Analyzing…
            </>
          ) : (
            <>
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
              >
                <path d="M9.663 17h4.673M12 3v1m6.364 1.636-.707.707M21 12h-1M4 12H3m3.343-5.657-.707-.707m2.828 9.9a5 5 0 1 1 7.072 0l-.548.547A3.374 3.374 0 0 0 14 18.469V19a2 2 0 1 1-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
              Predict Churn Risk
            </>
          )}
        </button>
      </div>
    </form>
  );
}
