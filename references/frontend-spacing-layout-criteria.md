---
name: frontend-spacing-layout-criteria
description: "Spacing/alignment lessons learned on real landing pages: an improvement aid, not a rulebook; recognised global standards come first"
---

These criteria come from a review of landing pages whose padding and margins were judged poor. These points are **not mandatory to apply exactly**. They are lessons to help us improve. **The recognised global standards are the reference**, for example:
- WCAG accessibility guidelines;
- platform guidelines such as Material Design and Apple HIG;
- established typography and grid practice.

Where a point below conflicts with such a standard or with a project's own design system, the standard wins.

**Why:** pages that looked fine in a full-page thumbnail had misaligned edges, uneven gaps and cramped cards. Such faults are noticed at once, but the aim is not a a house rulebook that replaces proven standards.

**How to apply:**
- Use these as a self-review checklist of things to look for. Use judgement and adapt them to each design. The exact values (20px, `clamp(...)`, 3 columns…) are examples from this project, not requirements.
- Verify by measurement (see [frontend-verification-workflow.md](frontend-verification-workflow.md)).

1. **One shared edge.** Header, hero and every section start at the same left/right x. Use one container token, e.g. `--inline: max(var(--gutter), calc((100% - var(--max)) / 2))`, for header, hero and content alike. Never a narrower centred column under a full-gutter header.
2. **One grid.** Pick the main column grid (often 3 cols, same gap as the cards) and snap everything to it: the header statement, the form (span 2 columns), the margin notes (3rd column), the poster captions. Use `repeat(3, minmax(0,1fr))` + `grid-column: span 2` rather than ad-hoc `1fr 1.3fr` splits. Reset spans (`grid-column: auto`) in the 1-column mobile breakpoint, or implicit columns appear.
3. **One section rhythm.** A single `--section` token (≈ `clamp(4.5rem, 9vw, 7rem)`) for every gap between sections, coloured blocks included. Consecutive sections must not double the gap (`.section + .section { padding-top: 0 }`).
4. **Roomy cards.** Inner padding ≥ the border radius: `clamp(1.5rem, 2.5vw, 2.25rem)`. Card gaps consistent within a page (≈1–1.5rem). Titles in a row of cards should fit on the same number of lines.
5. **Comfortable mobile gutter**: 20px worked better than 16px here (`clamp(1.25rem, …)`).
6. **Forms keep their rhythm.** Fields without an error line reserve the same space: `.field:not(:has(.error))::after { content:""; min-height:1.4em }`.
7. **No orphans.** `h1,h2,h3 { text-wrap: balance }` and `p, li, dd { text-wrap: pretty }`.
8. **Decorative lines end where the content ends**: a progress line stops at the last node (e.g. `right: calc(25% - 3rem)` for 4 steps), and doesn't run to the edge.
9. **Mobile nav on one line**: hide secondary links rather than let the CTA wrap alone onto a second row.
10. **Check CSS specificity in breakpoints.** A desktop `li:nth-child(even)` rule beats a mobile `li` rule, so match the specificity (`li:nth-child(n)`).
11. **3D/WebGL heroes in portrait**: re-lay out the objects (stack them vertically) instead of only moving the camera back. Nothing may be clipped by the frame, and nothing should shrink to tiny.
12. **Hints only where they apply**: hide interaction hints ("drag", "scroll to turn") when the feature is off (mobile fallback, reduced motion), and never show the same hint twice.
