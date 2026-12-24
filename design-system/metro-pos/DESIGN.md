# Paper & Ink — Metro POS Design Spec (light theme, flat)

> Use THIS file for every UI task. Ignore MASTER.md (dark, landing-page oriented).

## Theme
**Paper & Ink**: flat, warm, receipt-and-ledger feel. Light only. No shadows, no gradients, no glass. 1px borders, `rounded-xl` cards, `rounded-lg` controls.

## 60/30/10 Color Rule
| Role | Value | Usage |
|---|---|---|
| 60 % Paper — background | `#FAF7F2` | Page background |
| 60 % Paper — card | `#FFFFFF` | Card surfaces |
| 60 % Paper — muted | `#F3EEE6` | Muted fills |
| 60 % Paper — border | `#E6DFD3` | Card / divider borders |
| 60 % Paper — input border | `#D9D0C1` | Input borders |
| 60 % Paper — foreground | `#211F1C` | Body text |
| 60 % Paper — muted-fg | `#6B635A` | Placeholder / muted text |
| 30 % Ink Teal | `#0F3D3E` (hover `#0B3132`, text on it `#F5F1E8`) | Header bar, login side panel, selected pills, total strip, default buttons |
| 10 % Marigold CTA | `#F4A62A` (hover `#E09612`, text on it `#211F1C`) | **ONLY** the single main action per screen (Checkout, Sign in). Also the tiny dot in the logo mark. |

## Status Colors (outside 60/30/10)
- success `#15803D`
- warning `#B45309`
- destructive `#B91C1C` — only for remove / delete / errors

## Charts
- `chart-1` `#00897B` sales, `chart-2` `#C97700` profit or purchases, `chart-3` `#CFC5B4` last year (context only)
- One axis, legend for two or more series, and a table view under every chart

## Fonts
- **Headings only**: Fraunces (weights 600, 700) — `h1`–`h4`, card titles, dialog titles, brand name
- **Everything else**: Inter
- Prices, totals, quantities: Inter `tabular-nums`

## Signature Details
- Dashed dividers (`border-dashed`) inside receipt-like areas
- Zigzag receipt edge (`.receipt-edge`) on cart card and sample receipt
- Small uppercase `tracking-wide` muted section labels

## Controls
- Register buttons and inputs ≥ 44 px tall (`h-11`); back office 40 px (`h-10`)
- Main CTA `h-12` or `h-14`
- Icons: `lucide-react` only, `aria-label` on icon-only buttons; no emojis or text glyphs as icons

## Motion
- Only 150 ms color and border transitions; the one exception is the login receipt, which feeds out once
- Respect `prefers-reduced-motion`

## Accessibility
- Text contrast ≥ 4.5 : 1
- Visible 2 px focus ring in teal on every interactive element
- Status never shown by color alone

## Layout Rule
Cashier screens are dense and fast — no hero sections, no decorative animation.
