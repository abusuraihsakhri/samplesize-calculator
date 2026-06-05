/**
 * InputField.jsx
 * Labelled numeric input with an optional tooltip explaining the parameter.
 */
import React, { useState } from 'react'

export default function InputField({ label, hint, tooltip, value, onChange, min, max, step = 'any', unit }) {
  const [showTip, setShowTip] = useState(false)

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-1.5">
        <label className="text-xs font-medium text-slate-600">{label}</label>
        {tooltip && (
          <div className="relative">
            <button
              type="button"
              onMouseEnter={() => setShowTip(true)}
              onMouseLeave={() => setShowTip(false)}
              onClick={() => setShowTip(v => !v)}
              className="w-4 h-4 rounded-full bg-slate-200 text-slate-500
                         text-xs flex items-center justify-center hover:bg-slate-300
                         transition-colors leading-none"
              aria-label="More info"
            >
              ?
            </button>
            {showTip && (
              <div className="absolute left-0 top-5 z-20 w-56 bg-slate-800 text-white
                              text-xs rounded-xl px-3 py-2 shadow-xl leading-relaxed">
                {tooltip}
              </div>
            )}
          </div>
        )}
      </div>
      <div className="flex items-center gap-2">
        <input
          type="number"
          value={value}
          onChange={e => onChange(e.target.value)}
          min={min}
          max={max}
          step={step}
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm
                     font-mono text-slate-800 bg-white
                     focus:outline-none focus:border-blue-400 transition-colors"
        />
        {unit && <span className="text-xs text-slate-400 shrink-0">{unit}</span>}
      </div>
      {hint && <p className="text-xs text-slate-400">{hint}</p>}
    </div>
  )
}
