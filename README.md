# samplesize-calculator

A clinical sample size calculator that teaches the formula as it calculates. Supports four study designs with a formula view and an expandable step-by-step derivation for each.

## Study Designs

| Design | Method | Key parameter |
|--------|--------|---------------|
| **RCT** | Fleiss two-proportion | Event rates p₁, p₂ |
| **Cohort** | Two-proportion | Event rates by exposure |
| **Case-control** | Schlesselman | Odds ratio + control exposure prevalence |
| **Diagnostic accuracy** | Buderer single-proportion CI | Sensitivity or specificity + margin of error |

## Features

- **Live calculation** — updates as you type, no submit button
- **Formula view** — readable formula + values substituted in
- **Step-by-step teaching mode** — numbered derivation with plain-English explanation at each step
- **Assumptions panel** — clearly states what each calculation assumes
- **References** — primary statistical citations for each method
- **No backend** — pure browser calculation, zero dependencies beyond React

## Getting Started

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

## Deploy

```bash
npm run build   # outputs to dist/
```

Drag `dist/` to Netlify or run `vercel` for instant deployment.

## Project Structure

```
samplesize-calculator/
├── src/
│   ├── App.jsx                    # Design selector, input forms, layout
│   ├── main.jsx
│   ├── index.css
│   ├── lib/
│   │   └── stats.js               # Pure calculation functions (no React)
│   └── components/
│       ├── InputField.jsx         # Labelled input with tooltip
│       └── ResultPanel.jsx        # n badges, formula, steps, assumptions
├── index.html
├── vite.config.js
├── tailwind.config.js
└── package.json
```

## Statistical Methods

### RCT & Cohort
Fleiss (2003) two-proportion formula with separate variance terms under H₀ and H₁:

```
n = (zα/2 √[(1+1/r)p̄(1−p̄)] + zβ √[p₁(1−p₁) + p₂(1−p₂)/r])² / (p₁−p₂)²
```

### Case-control
Schlesselman (1982): derives exposure prevalence in cases from the OR, then applies the two-proportion formula.

### Diagnostic accuracy
Buderer (1996): single-proportion CI method, adjusted for disease prevalence to give total n from screened population:

```
n_subgroup = zα/2² × p(1−p) / d²
n_total    = n_subgroup / prevalence   (for sensitivity)
```

All z-scores use the standard normal approximation (Abramowitz & Stegun 26.2.17).

## References

- Fleiss JL, Levin B, Paik MC (2003). *Statistical Methods for Rates and Proportions*, 3rd ed. Wiley.
- Schlesselman JJ (1982). *Case-Control Studies*. Oxford.
- Buderer NMF (1996). Acad Emerg Med 3(9):895–900.
- Hajian-Tilaki K (2014). J Clin Epidemiol 67(4):373–381.

## License

MIT


Developed by Dr. Abu Suraih Sakhri
