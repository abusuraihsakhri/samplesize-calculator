/**
 * App.jsx
 * SampleCalc — Sample Size Calculator
 * Supports: RCT, cohort, case-control, diagnostic accuracy
 * Teaching mode: formula view + expandable step-by-step derivation
 */

import React, { useState, useMemo } from 'react'
import InputField from './components/InputField.jsx'
import ResultPanel from './components/ResultPanel.jsx'
import { calcRCT, calcCohort, calcCaseControl, calcDiagnostic } from './lib/stats.js'

// ---------------------------------------------------------------------------
// Design definitions
// ---------------------------------------------------------------------------

const DESIGNS = [
  {
    id: 'rct',
    label: 'RCT',
    sublabel: 'Two independent proportions',
    icon: '⚖️',
    description: 'Superiority trial comparing event rates in two parallel groups.',
  },
  {
    id: 'cohort',
    label: 'Cohort',
    sublabel: 'Exposed vs unexposed',
    icon: '👥',
    description: 'Prospective or retrospective cohort comparing event rates by exposure.',
  },
  {
    id: 'casecontrol',
    label: 'Case-control',
    sublabel: 'Odds ratio',
    icon: '🔍',
    description: 'Unmatched case-control study; detect a given odds ratio.',
  },
  {
    id: 'diagnostic',
    label: 'Diagnostic',
    sublabel: 'Sensitivity / specificity',
    icon: '🩺',
    description: 'Precision of a diagnostic test parameter (single proportion CI).',
  },
]

// ---------------------------------------------------------------------------
// Default inputs per design
// ---------------------------------------------------------------------------

const DEFAULTS = {
  rct:          { p1: 0.30, p2: 0.20, alpha: 0.05, power: 0.80, ratio: 1 },
  cohort:       { p_exposed: 0.20, p_unexposed: 0.10, alpha: 0.05, power: 0.80, ratio: 1 },
  casecontrol:  { p_control: 0.20, or: 2.0, alpha: 0.05, power: 0.80, ratio: 1 },
  diagnostic:   { p_expected: 0.85, margin: 0.05, alpha: 0.05, prevalence: 0.20, metric: 'sensitivity' },
}

// ---------------------------------------------------------------------------
// App
// ---------------------------------------------------------------------------

export default function App() {
  const [design, setDesign]   = useState('rct')
  const [inputs, setInputs]   = useState(DEFAULTS)
  const [error, setError]     = useState(null)

  const setField = (field, value) =>
    setInputs(inp => ({ ...inp, [design]: { ...inp[design], [field]: value } }))

  const vals = inputs[design]

  // Compute result reactively
  const result = useMemo(() => {
    setError(null)
    try {
      const v = inputs[design]
      const n = (f, d=4) => parseFloat(parseFloat(f).toFixed(d))
      if (design === 'rct')
        return calcRCT({ p1: n(v.p1), p2: n(v.p2), alpha: n(v.alpha), power: n(v.power), ratio: n(v.ratio) })
      if (design === 'cohort')
        return calcCohort({ p_exposed: n(v.p_exposed), p_unexposed: n(v.p_unexposed), alpha: n(v.alpha), power: n(v.power), ratio: n(v.ratio) })
      if (design === 'casecontrol')
        return calcCaseControl({ p_control: n(v.p_control), or: n(v.or), alpha: n(v.alpha), power: n(v.power), ratio: n(v.ratio) })
      if (design === 'diagnostic')
        return calcDiagnostic({ p_expected: n(v.p_expected), margin: n(v.margin), alpha: n(v.alpha), prevalence: n(v.prevalence), metric: v.metric })
    } catch (e) {
      setError(e.message)
      return null
    }
  }, [design, inputs])

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-5">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            Sample<span className="text-blue-600">Calc</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Clinical sample size calculator · Formula view · Step-by-step teaching mode
          </p>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-8 space-y-6">

        {/* Design selector */}
        <div>
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
            Study design
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {DESIGNS.map(d => (
              <button
                key={d.id}
                onClick={() => { setDesign(d.id); setError(null) }}
                className={`flex flex-col items-center gap-1 px-3 py-4 rounded-2xl border
                            text-center transition-all ${
                  design === d.id
                    ? 'bg-blue-600 border-blue-700 text-white shadow-md'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-blue-300'
                }`}
              >
                <span className="text-2xl">{d.icon}</span>
                <span className="text-sm font-semibold">{d.label}</span>
                <span className={`text-xs leading-tight ${design === d.id ? 'text-blue-200' : 'text-slate-400'}`}>
                  {d.sublabel}
                </span>
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-400 mt-2 px-1">
            {DESIGNS.find(d => d.id === design)?.description}
          </p>
        </div>

        {/* Input panel */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">
            Parameters
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

            {/* ── RCT ── */}
            {design === 'rct' && <>
              <InputField label="Control event rate (p₁)" value={vals.p1} onChange={v => setField('p1', v)}
                min={0.01} max={0.99} step={0.01} unit="proportion"
                tooltip="Probability of the primary outcome in the control group. E.g. 0.30 = 30%." />
              <InputField label="Treatment event rate (p₂)" value={vals.p2} onChange={v => setField('p2', v)}
                min={0.01} max={0.99} step={0.01} unit="proportion"
                tooltip="Expected event rate in the treatment group. Must differ from p₁ to calculate NNT." />
              <InputField label="Type I error (α)" value={vals.alpha} onChange={v => setField('alpha', v)}
                min={0.01} max={0.20} step={0.01} unit="two-sided"
                tooltip="Probability of a false positive. Conventionally 0.05." />
              <InputField label="Power (1−β)" value={vals.power} onChange={v => setField('power', v)}
                min={0.50} max={0.99} step={0.05} unit="proportion"
                tooltip="Probability of detecting the true effect. 0.80 = 80% power." />
              <InputField label="Allocation ratio (n₂/n₁)" value={vals.ratio} onChange={v => setField('ratio', v)}
                min={0.5} max={5} step={0.5}
                tooltip="Ratio of treatment to control group size. 1 = equal allocation." />
            </>}

            {/* ── Cohort ── */}
            {design === 'cohort' && <>
              <InputField label="Event rate — exposed" value={vals.p_exposed} onChange={v => setField('p_exposed', v)}
                min={0.01} max={0.99} step={0.01} unit="proportion"
                tooltip="Cumulative incidence (risk) of the outcome in the exposed group." />
              <InputField label="Event rate — unexposed" value={vals.p_unexposed} onChange={v => setField('p_unexposed', v)}
                min={0.01} max={0.99} step={0.01} unit="proportion"
                tooltip="Cumulative incidence in the unexposed (reference) group." />
              <InputField label="Type I error (α)" value={vals.alpha} onChange={v => setField('alpha', v)}
                min={0.01} max={0.20} step={0.01} unit="two-sided"
                tooltip="Probability of a false positive. Conventionally 0.05." />
              <InputField label="Power (1−β)" value={vals.power} onChange={v => setField('power', v)}
                min={0.50} max={0.99} step={0.05}
                tooltip="Probability of detecting the true effect if it exists." />
              <InputField label="Ratio unexposed : exposed" value={vals.ratio} onChange={v => setField('ratio', v)}
                min={0.5} max={5} step={0.5}
                tooltip="Number of unexposed per exposed subject. 1 = equal groups." />
            </>}

            {/* ── Case-control ── */}
            {design === 'casecontrol' && <>
              <InputField label="Exposure prevalence in controls" value={vals.p_control} onChange={v => setField('p_control', v)}
                min={0.01} max={0.99} step={0.01} unit="proportion"
                tooltip="Proportion of controls who have the exposure of interest." />
              <InputField label="Odds ratio to detect" value={vals.or} onChange={v => setField('or', v)}
                min={1.1} max={20} step={0.1}
                tooltip="Minimum clinically meaningful odds ratio. Values > 1 indicate harmful exposure." />
              <InputField label="Type I error (α)" value={vals.alpha} onChange={v => setField('alpha', v)}
                min={0.01} max={0.20} step={0.01} unit="two-sided"
                tooltip="Probability of a false positive. Conventionally 0.05." />
              <InputField label="Power (1−β)" value={vals.power} onChange={v => setField('power', v)}
                min={0.50} max={0.99} step={0.05}
                tooltip="Probability of detecting the odds ratio if it truly exists." />
              <InputField label="Controls per case" value={vals.ratio} onChange={v => setField('ratio', v)}
                min={1} max={5} step={1}
                tooltip="Number of controls matched (or selected) per case. 1–4 is typical." />
            </>}

            {/* ── Diagnostic ── */}
            {design === 'diagnostic' && <>
              <div className="sm:col-span-2">
                <p className="text-xs font-medium text-slate-600 mb-2">Metric</p>
                <div className="flex gap-2">
                  {['sensitivity', 'specificity'].map(m => (
                    <button key={m} onClick={() => setField('metric', m)}
                      className={`px-4 py-1.5 rounded-lg border text-sm font-medium transition-colors ${
                        vals.metric === m
                          ? 'bg-blue-600 text-white border-blue-700'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'
                      }`}>
                      {m.charAt(0).toUpperCase() + m.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
              <InputField label={`Expected ${vals.metric}`} value={vals.p_expected} onChange={v => setField('p_expected', v)}
                min={0.50} max={0.99} step={0.01} unit="proportion"
                tooltip={`Your best estimate of the true ${vals.metric} from prior studies or pilot data.`} />
              <InputField label="Acceptable margin (d)" value={vals.margin} onChange={v => setField('margin', v)}
                min={0.01} max={0.20} step={0.01} unit="half-width"
                tooltip="Half-width of the 95% CI you'll accept. E.g. 0.05 means your CI will be ±5%." />
              <InputField label="Significance level (α)" value={vals.alpha} onChange={v => setField('alpha', v)}
                min={0.01} max={0.20} step={0.01} unit="two-sided"
                tooltip="For 95% CI, use α = 0.05." />
              <InputField label="Disease prevalence" value={vals.prevalence} onChange={v => setField('prevalence', v)}
                min={0.01} max={0.99} step={0.01} unit="proportion"
                tooltip="Prevalence of the target condition in your study population. Used to calculate total n needed." />
            </>}

          </div>
        </div>

        {/* Error */}
        {error && (
          <p role="alert" className="text-sm text-red-600 bg-red-50 border border-red-200
                                      rounded-xl px-4 py-3">
            {error}
          </p>
        )}

        {/* Result */}
        {result && <ResultPanel result={result} design={design} />}

        {/* Footer */}
        <p className="text-xs text-slate-400 border-t border-slate-200 pt-4">
          For educational and planning purposes. All formulas use normal approximation with two-sided α.
          Adjust for expected dropout, design effect (clustering), or multiple outcomes as needed.
        </p>
      </main>
    </div>
  )
}
