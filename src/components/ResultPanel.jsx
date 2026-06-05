/**
 * ResultPanel.jsx
 * Displays the sample size result:
 *   - Large n badge
 *   - Formula view (always visible)
 *   - Expandable step-by-step teaching mode
 *   - Assumptions list
 *   - References
 */
import React, { useState } from 'react'

function NBox({ label, value, highlight = false }) {
  return (
    <div className={`flex flex-col items-center justify-center rounded-2xl px-6 py-4 border
                     ${highlight
                       ? 'bg-blue-600 border-blue-700 text-white'
                       : 'bg-slate-100 border-slate-200 text-slate-700'}`}>
      <span className={`text-3xl font-bold font-mono ${highlight ? 'text-white' : 'text-slate-900'}`}>
        {value.toLocaleString()}
      </span>
      <span className={`text-xs mt-1 text-center ${highlight ? 'text-blue-200' : 'text-slate-500'}`}>
        {label}
      </span>
    </div>
  )
}

export default function ResultPanel({ result, design }) {
  const [stepsOpen, setStepsOpen] = useState(false)
  const [assumpsOpen, setAssumpsOpen] = useState(false)

  if (!result) return null

  // Build n boxes depending on design
  const nBoxes = (() => {
    if (design === 'rct') return [
      { label: `Group 1 (control)`,   value: result.n_per_group },
      { label: `Group 2 (treatment)`, value: result.n_group2 },
      { label: 'Total',               value: result.n_total, highlight: true },
    ]
    if (design === 'cohort') return [
      { label: 'Exposed',   value: result.n_exposed },
      { label: 'Unexposed', value: result.n_unexposed },
      { label: 'Total',     value: result.n_total, highlight: true },
    ]
    if (design === 'casecontrol') return [
      { label: 'Cases',    value: result.n_cases },
      { label: 'Controls', value: result.n_controls },
      { label: 'Total',    value: result.n_total, highlight: true },
    ]
    if (design === 'diagnostic') return [
      { label: result.label, value: result.n_subgroup },
      { label: 'Total (screened)', value: result.n_total, highlight: true },
    ]
    return []
  })()

  return (
    <div className="space-y-4 fade-up">

      {/* N badges */}
      <div>
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
          Required sample size
        </p>
        <div className="flex flex-wrap gap-3">
          {nBoxes.map(b => <NBox key={b.label} {...b} />)}
        </div>
      </div>

      {/* Formula */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5">
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
          Formula
        </p>
        <p className="formula text-base text-slate-800 leading-relaxed">{result.formula}</p>
        <div className="mt-3 border-t border-slate-200 pt-3">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
            With your values substituted
          </p>
          <pre className="formula-mono text-xs text-slate-600 whitespace-pre-wrap leading-relaxed">
            {result.substituted}
          </pre>
        </div>
      </div>

      {/* Step-by-step */}
      <div className="border border-slate-200 rounded-2xl overflow-hidden">
        <button
          onClick={() => setStepsOpen(o => !o)}
          className="w-full flex items-center justify-between px-5 py-3.5
                     bg-white hover:bg-slate-50 transition-colors text-left"
        >
          <span className="text-sm font-semibold text-slate-700">
            📖 Step-by-step derivation
          </span>
          <span className={`text-slate-400 text-xs transition-transform ${stepsOpen ? 'rotate-180' : ''}`}>▼</span>
        </button>
        {stepsOpen && (
          <div className="bg-white border-t border-slate-100 divide-y divide-slate-100">
            {result.steps.map((step, i) => (
              <div key={i} className="px-5 py-4 space-y-2 fade-up">
                <div className="flex items-start gap-3">
                  <span className="shrink-0 w-6 h-6 rounded-full bg-blue-100 text-blue-700
                                   text-xs font-bold flex items-center justify-center mt-0.5">
                    {i + 1}
                  </span>
                  <div className="flex-1 space-y-2">
                    <p className="text-sm font-semibold text-slate-800">{step.title}</p>
                    <pre className="formula-mono text-xs bg-slate-50 border border-slate-200
                                    rounded-xl px-3 py-2 whitespace-pre-wrap text-slate-700
                                    leading-relaxed">
                      {step.expression}
                    </pre>
                    <p className="text-xs text-slate-500 leading-relaxed">{step.explanation}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Assumptions */}
      <div className="border border-slate-200 rounded-2xl overflow-hidden">
        <button
          onClick={() => setAssumpsOpen(o => !o)}
          className="w-full flex items-center justify-between px-5 py-3.5
                     bg-white hover:bg-slate-50 transition-colors text-left"
        >
          <span className="text-sm font-semibold text-slate-700">
            ⚠️ Assumptions & limitations
          </span>
          <span className={`text-slate-400 text-xs transition-transform ${assumpsOpen ? 'rotate-180' : ''}`}>▼</span>
        </button>
        {assumpsOpen && (
          <div className="bg-white border-t border-slate-100 px-5 py-4 space-y-2 fade-up">
            <ul className="space-y-1.5">
              {result.assumptions.map((a, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-slate-600">
                  <span className="text-blue-400 mt-0.5 shrink-0">•</span>
                  {a}
                </li>
              ))}
            </ul>
            <div className="border-t border-slate-100 pt-3 mt-3">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">References</p>
              {result.references.map((r, i) => (
                <p key={i} className="text-xs text-slate-400 italic leading-relaxed">{r}</p>
              ))}
            </div>
          </div>
        )}
      </div>

    </div>
  )
}
