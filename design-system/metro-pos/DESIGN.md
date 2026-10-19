# Metro POS design spec (light theme, flat)
Ignore MASTER.md pattern and dark colors. Use this file for every UI task.
Style: flat design. No shadows, no gradients, no glass. 1px borders, rounded-xl cards, rounded-lg controls.
Colors: background #F8FAFC, card #FFFFFF, foreground #0F172A, muted #F1F5F9, muted-foreground #64748B, border #E2E8F0, primary #2563EB (text on primary #FFFFFF), success #15803D, warning #B45309, destructive #DC2626. Red is only for remove/delete/errors. Checkout uses primary blue.
Fonts: Rubik for headings and numbers, Nunito Sans for body (next/font/google, weights 400 500 600 700).
Numbers (prices, totals, qty): tabular-nums.
Touch targets: all buttons and inputs at least 44px tall (h-11). Checkout button h-14 text-lg.
Icons: lucide-react only, with aria-label on icon-only buttons. No emojis, no text glyphs like X or +.
Motion: only 150ms color/border transitions. Respect prefers-reduced-motion.
Accessibility: text contrast at least 4.5:1, visible focus ring (2px primary) on every interactive element, meaning never by color alone (stock status always has a text label).
Layout rule: cashier screens are dense and fast, no hero sections, no decorative animation.
