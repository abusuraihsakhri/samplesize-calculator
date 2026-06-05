/**
 * stats.js
 * Pure sample size calculations for four study designs.
 * All functions return a result object with:
 *   - n          : required sample size (per group or total, clearly labelled)
 *   - formula    : LaTeX-style readable formula string
 *   - substituted: formula with values plugged in
 *   - steps      : array of { title, expression, explanation } for teaching mode
 *   - assumptions: array of plain-English assumption strings
 *   - references : array of citation strings
 *
 * Statistical foundations:
 *   - Normal approximation throughout (standard for clinical sample size)
 *   - Two-sided tests unless otherwise noted
 *   - zα/2 from standard normal for type I error
 *   - zβ  from standard normal for power (1 - type II error)
 */

// ---------------------------------------------------------------------------
// Normal distribution quantile (inverse CDF) — JS implementation
// Approximation from Abramowitz & Stegun 26.2.17, accurate to ±4.5e-4
// ---------------------------------------------------------------------------

function zScore(p) {
  // Returns z such that Φ(z) = p
  if (p <= 0 || p >= 1) throw new Error('p must be in (0, 1)')
  const a = [2.515517, 0.802853, 0.010328]
  const b = [1.432788, 0.189269, 0.001308]
  const sign = p < 0.5 ? -1 : 1
  const q = p < 0.5 ? p : 1 - p
  const t = Math.sqrt(-2 * Math.log(q))
  const num = a[0] + a[1] * t + a[2] * t * t
  const den = 1 + b[0] * t + b[1] * t * t + b[2] * t * t * t
  return sign * (t - num / den)
}

// Commonly used z-scores
export function getZAlpha2(alpha) { return Math.abs(zScore(alpha / 2)) }   // two-sided
export function getZBeta(power)   { return Math.abs(zScore(1 - power)) }

function fmt(n, d = 4) { return Number(n.toFixed(d)) }
function ceil(n)       { return Math.ceil(n) }


// ---------------------------------------------------------------------------
// 1. RCT — two independent proportions (superiority)
// ---------------------------------------------------------------------------

/**
 * @param {Object} p
 * @param {number} p.p1       Control event rate (0–1)
 * @param {number} p.p2       Treatment event rate (0–1)
 * @param {number} p.alpha    Type I error (two-sided), e.g. 0.05
 * @param {number} p.power    Statistical power, e.g. 0.80
 * @param {number} [p.ratio]  Allocation ratio n2/n1, default 1 (equal)
 */
export function calcRCT({ p1, p2, alpha = 0.05, power = 0.80, ratio = 1 }) {
  const za2 = getZAlpha2(alpha)
  const zb  = getZBeta(power)
  const pBar = (p1 + ratio * p2) / (1 + ratio)

  // Fleiss formula (with continuity correction omitted for clarity)
  const n1 = (
    (za2 * Math.sqrt((1 + 1 / ratio) * pBar * (1 - pBar)) +
     zb  * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2) / ratio)) ** 2
  ) / (p1 - p2) ** 2

  const n1c = ceil(n1)
  const n2c = ceil(n1c * ratio)

  return {
    n_per_group: n1c,
    n_group2: n2c,
    n_total: n1c + n2c,
    label: 'per group (equal allocation)',
    formula: 'n = (zα/2 √[(1+1/r)p̄(1−p̄)] + zβ √[p₁(1−p₁) + p₂(1−p₂)/r])² / (p₁−p₂)²',
    substituted: `n = (${fmt(za2)} × √[${fmt((1+1/ratio)*pBar*(1-pBar))}] + ${fmt(zb)} × √[${fmt(p1*(1-p1) + p2*(1-p2)/ratio)}])² / ${fmt((p1-p2)**2)}`,
    steps: [
      {
        title: 'Determine z-scores',
        expression: `zα/2 = ${fmt(za2)}   zβ = ${fmt(zb)}`,
        explanation: `For α = ${alpha} (two-sided), zα/2 = ${fmt(za2)}. For power = ${power*100}%, zβ = ${fmt(zb)}. These come from the standard normal distribution.`,
      },
      {
        title: 'Compute pooled proportion p̄',
        expression: `p̄ = (p₁ + r·p₂) / (1 + r) = (${p1} + ${ratio}×${p2}) / (1+${ratio}) = ${fmt(pBar)}`,
        explanation: 'p̄ is the weighted average event rate across both groups, used in the null hypothesis variance term.',
      },
      {
        title: 'Compute variance under H₀ and H₁',
        expression: `H₀ variance = (1+1/${ratio}) × ${fmt(pBar)} × ${fmt(1-pBar)} = ${fmt((1+1/ratio)*pBar*(1-pBar))}\nH₁ variance = ${fmt(p1)}×${fmt(1-p1)} + ${fmt(p2)}×${fmt(1-p2)}/${ratio} = ${fmt(p1*(1-p1)+p2*(1-p2)/ratio)}`,
        explanation: 'Under H₀ both groups share p̄. Under H₁ each group has its own variance. Both contribute to the numerator.',
      },
      {
        title: 'Apply Fleiss formula',
        expression: `n₁ = ${fmt(n1)} → ceiling = ${n1c}`,
        explanation: `Raw n₁ = ${fmt(n1,2)}. We always round up to the nearest whole number. With ratio ${ratio}:1, group 2 needs n₂ = ${n2c}.`,
      },
      {
        title: 'Total sample size',
        expression: `N = n₁ + n₂ = ${n1c} + ${n2c} = ${n1c + n2c}`,
        explanation: 'Total participants required across both arms.',
      },
    ],
    assumptions: [
      `Two-sided α = ${alpha}, power = ${power*100}%`,
      `Control event rate p₁ = ${(p1*100).toFixed(1)}%`,
      `Treatment event rate p₂ = ${(p2*100).toFixed(1)}%`,
      `Absolute risk difference = ${((Math.abs(p1-p2))*100).toFixed(1)}%`,
      `Allocation ratio ${ratio}:1 (treatment:control)`,
      'No adjustment for loss to follow-up, clustering, or multiplicity',
    ],
    references: [
      'Fleiss JL, Levin B, Paik MC (2003). Statistical Methods for Rates and Proportions, 3rd ed. Wiley.',
      'Schlesselman JJ (1982). Case-Control Studies. Oxford University Press.',
    ],
  }
}


// ---------------------------------------------------------------------------
// 2. Cohort study — comparing two proportions (relative risk)
// ---------------------------------------------------------------------------

/**
 * @param {Object} p
 * @param {number} p.p_exposed    Event rate in exposed group (0–1)
 * @param {number} p.p_unexposed  Event rate in unexposed group (0–1)
 * @param {number} p.alpha        Type I error (two-sided)
 * @param {number} p.power        Power
 * @param {number} [p.ratio]      Ratio unexposed:exposed, default 1
 */
export function calcCohort({ p_exposed, p_unexposed, alpha = 0.05, power = 0.80, ratio = 1 }) {
  const za2  = getZAlpha2(alpha)
  const zb   = getZBeta(power)
  const pBar = (p_exposed + ratio * p_unexposed) / (1 + ratio)

  const n_exp = (
    (za2 * Math.sqrt((1 + 1/ratio) * pBar * (1 - pBar)) +
     zb  * Math.sqrt(p_exposed * (1 - p_exposed) + p_unexposed * (1 - p_unexposed) / ratio)) ** 2
  ) / (p_exposed - p_unexposed) ** 2

  const ne = ceil(n_exp)
  const nu = ceil(ne * ratio)
  const rr = fmt(p_exposed / p_unexposed, 2)

  return {
    n_exposed: ne,
    n_unexposed: nu,
    n_total: ne + nu,
    rr,
    label: 'exposed group',
    formula: 'n_exp = (zα/2 √[(1+1/r)p̄(1−p̄)] + zβ √[p_e(1−p_e) + p_u(1−p_u)/r])² / (p_e − p_u)²',
    substituted: `n = (${fmt(za2)} × √[${fmt((1+1/ratio)*pBar*(1-pBar))}] + ${fmt(zb)} × √[${fmt(p_exposed*(1-p_exposed)+p_unexposed*(1-p_unexposed)/ratio)}])² / ${fmt((p_exposed-p_unexposed)**2)}`,
    steps: [
      {
        title: 'Determine z-scores',
        expression: `zα/2 = ${fmt(za2)}   zβ = ${fmt(zb)}`,
        explanation: `Standard normal quantiles for α = ${alpha} and power = ${power*100}%.`,
      },
      {
        title: 'Implied relative risk',
        expression: `RR = p_exposed / p_unexposed = ${p_exposed} / ${p_unexposed} = ${rr}`,
        explanation: 'The relative risk implied by the two event rates. This informs the magnitude of the expected effect.',
      },
      {
        title: 'Pooled proportion p̄',
        expression: `p̄ = (${p_exposed} + ${ratio}×${p_unexposed}) / (1+${ratio}) = ${fmt(pBar)}`,
        explanation: 'Weighted average event rate, used in the null hypothesis variance.',
      },
      {
        title: 'Compute sample size for exposed group',
        expression: `n_exp = ${fmt(n_exp, 2)} → ceiling = ${ne}`,
        explanation: `Raw calculation gives ${fmt(n_exp,2)}; rounded up to ${ne}.`,
      },
      {
        title: 'Total sample size',
        expression: `N = ${ne} (exposed) + ${nu} (unexposed) = ${ne+nu}`,
        explanation: `With ratio ${ratio}:1 (unexposed:exposed), unexposed group needs ${nu} participants.`,
      },
    ],
    assumptions: [
      `Two-sided α = ${alpha}, power = ${power*100}%`,
      `Event rate exposed = ${(p_exposed*100).toFixed(1)}%`,
      `Event rate unexposed = ${(p_unexposed*100).toFixed(1)}%`,
      `Implied RR = ${rr}`,
      `Ratio unexposed:exposed = ${ratio}:1`,
      'No adjustment for loss to follow-up or confounding',
    ],
    references: [
      'Schlesselman JJ (1982). Case-Control Studies. Oxford University Press.',
      'Kelsey JL et al. (1996). Methods in Observational Epidemiology, 2nd ed. Oxford.',
    ],
  }
}


// ---------------------------------------------------------------------------
// 3. Case-control study — odds ratio
// ---------------------------------------------------------------------------

/**
 * @param {Object} p
 * @param {number} p.p_control   Exposure prevalence in controls (0–1)
 * @param {number} p.or          Hypothesised odds ratio
 * @param {number} p.alpha       Type I error (two-sided)
 * @param {number} p.power       Power
 * @param {number} [p.ratio]     Controls per case, default 1
 */
export function calcCaseControl({ p_control, or, alpha = 0.05, power = 0.80, ratio = 1 }) {
  const za2 = getZAlpha2(alpha)
  const zb  = getZBeta(power)

  // Derived exposure prevalence in cases
  const p_case = (or * p_control) / (1 - p_control + or * p_control)
  const pBar   = (p_case + ratio * p_control) / (1 + ratio)

  const n_cases = (
    (za2 * Math.sqrt((1 + 1/ratio) * pBar * (1-pBar)) +
     zb  * Math.sqrt(p_case*(1-p_case) + p_control*(1-p_control)/ratio)) ** 2
  ) / (p_case - p_control) ** 2

  const nc = ceil(n_cases)
  const nctrl = ceil(nc * ratio)

  return {
    n_cases: nc,
    n_controls: nctrl,
    n_total: nc + nctrl,
    p_case: fmt(p_case),
    label: 'cases',
    formula: 'n_cases = (zα/2 √[(1+1/r)p̄(1−p̄)] + zβ √[p_case(1−p_case) + p_ctrl(1−p_ctrl)/r])² / (p_case − p_ctrl)²',
    substituted: `p_case = (${or}×${p_control}) / (1−${p_control}+${or}×${p_control}) = ${fmt(p_case)}\nn = (${fmt(za2)} × √[${fmt((1+1/ratio)*pBar*(1-pBar))}] + ${fmt(zb)} × √[${fmt(p_case*(1-p_case)+p_control*(1-p_control)/ratio)}])² / ${fmt((p_case-p_control)**2)}`,
    steps: [
      {
        title: 'Determine z-scores',
        expression: `zα/2 = ${fmt(za2)}   zβ = ${fmt(zb)}`,
        explanation: `Standard normal quantiles for α = ${alpha} and power = ${power*100}%.`,
      },
      {
        title: 'Derive exposure prevalence in cases from OR',
        expression: `p_case = (OR × p_ctrl) / (1 − p_ctrl + OR × p_ctrl) = ${fmt(p_case)}`,
        explanation: `Given OR = ${or} and control exposure prevalence ${(p_control*100).toFixed(1)}%, the expected exposure prevalence in cases is ${(p_case*100).toFixed(1)}%.`,
      },
      {
        title: 'Compute pooled proportion p̄',
        expression: `p̄ = (p_case + r×p_ctrl) / (1+r) = ${fmt(pBar)}`,
        explanation: 'Weighted mean exposure prevalence across cases and controls.',
      },
      {
        title: 'Apply sample size formula for cases',
        expression: `n_cases = ${fmt(n_cases, 2)} → ceiling = ${nc}`,
        explanation: `Raw n = ${fmt(n_cases,2)}, rounded up to ${nc} cases.`,
      },
      {
        title: 'Total sample size',
        expression: `N = ${nc} cases + ${nctrl} controls = ${nc+nctrl}`,
        explanation: `With ${ratio} control(s) per case, ${nctrl} controls are needed.`,
      },
    ],
    assumptions: [
      `Two-sided α = ${alpha}, power = ${power*100}%`,
      `Exposure prevalence in controls = ${(p_control*100).toFixed(1)}%`,
      `Odds ratio to detect = ${or}`,
      `Implied exposure prevalence in cases = ${(p_case*100).toFixed(1)}%`,
      `Controls per case = ${ratio}`,
      'Assumes unmatched design; matched designs require different formula',
    ],
    references: [
      'Schlesselman JJ (1982). Case-Control Studies. Oxford University Press.',
      'Kelsey JL et al. (1996). Methods in Observational Epidemiology, 2nd ed. Oxford.',
    ],
  }
}


// ---------------------------------------------------------------------------
// 4. Diagnostic accuracy — sensitivity/specificity (single-proportion)
// ---------------------------------------------------------------------------

/**
 * @param {Object} p
 * @param {number} p.p_expected     Expected sensitivity or specificity (0–1)
 * @param {number} p.margin         Acceptable margin of error (half-width of 95% CI)
 * @param {number} p.alpha          Type I error (two-sided, for CI width)
 * @param {number} p.prevalence     Disease prevalence (to compute total n from diseased/non-diseased)
 * @param {string} p.metric         'sensitivity' | 'specificity'
 */
export function calcDiagnostic({ p_expected, margin, alpha = 0.05, prevalence, metric = 'sensitivity' }) {
  const za2 = getZAlpha2(alpha)

  // n for the subgroup (diseased for sensitivity, non-diseased for specificity)
  const n_subgroup = (za2 ** 2 * p_expected * (1 - p_expected)) / margin ** 2
  const n_sub_c    = ceil(n_subgroup)

  // Total n from prevalence
  const n_total = metric === 'sensitivity'
    ? ceil(n_sub_c / prevalence)
    : ceil(n_sub_c / (1 - prevalence))

  return {
    n_subgroup: n_sub_c,
    n_total,
    metric,
    label: metric === 'sensitivity' ? 'diseased patients' : 'non-diseased patients',
    formula: 'n = zα/2² × p(1−p) / d²',
    substituted: `n = ${fmt(za2)}² × ${p_expected} × ${fmt(1-p_expected)} / ${margin}² = ${fmt(n_subgroup, 2)}`,
    steps: [
      {
        title: 'Determine z-score for confidence level',
        expression: `zα/2 = ${fmt(za2)}`,
        explanation: `For a (1−α)×100% = ${(1-alpha)*100}% confidence interval, zα/2 = ${fmt(za2)}.`,
      },
      {
        title: `Compute n for ${metric} estimate`,
        expression: `n = zα/2² × p(1−p) / d² = ${fmt(za2**2)} × ${p_expected} × ${fmt(1-p_expected)} / ${fmt(margin**2)} = ${fmt(n_subgroup,2)}`,
        explanation: `This gives the number of ${metric === 'sensitivity' ? 'disease-positive' : 'disease-negative'} patients needed so the 95% CI half-width ≤ ${(margin*100).toFixed(1)}%.`,
      },
      {
        title: 'Adjust for disease prevalence',
        expression: `N_total = n_subgroup / ${metric === 'sensitivity' ? 'prevalence' : '(1−prevalence)'} = ${n_sub_c} / ${fmt(metric === 'sensitivity' ? prevalence : 1-prevalence)} = ${n_total}`,
        explanation: `To recruit ${n_sub_c} ${metric === 'sensitivity' ? 'diseased' : 'non-diseased'} patients from a population with prevalence ${(prevalence*100).toFixed(1)}%, you need to screen ${n_total} total patients.`,
      },
    ],
    assumptions: [
      `Expected ${metric} = ${(p_expected*100).toFixed(1)}%`,
      `Acceptable margin of error (d) = ±${(margin*100).toFixed(1)}%`,
      `Confidence level = ${((1-alpha)*100).toFixed(0)}%`,
      `Disease prevalence = ${(prevalence*100).toFixed(1)}%`,
      'Single-proportion method (Wilson or Clopper-Pearson CI recommended for reporting)',
      'No adjustment for verification bias or spectrum bias',
    ],
    references: [
      'Buderer NMF (1996). Statistical methodology: incorporating the prevalence of disease into the sample size calculation for sensitivity and specificity. Acad Emerg Med 3(9):895-900.',
      'Hajian-Tilaki K (2014). Sample size estimation in diagnostic test studies. J Clin Epidemiol 67(4):373-381.',
    ],
  }
}
