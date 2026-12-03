---
name: frontend-verification-workflow
description: "How to check frontend designs with Chrome DevTools MCP before they are reported as done (measure, desktop + mobile, iterate)"
---

Test designs yourself with Chrome DevTools and iterate until the result you see is satisfying. A design isn't done until it has passed this loop.

**Why:** a full-page thumbnail hid spacing faults that a human eye saw at once. Measuring the layout found them.

**How to apply:**
- Screenshot at real size, viewport by viewport, not only fullPage thumbnails. Check both desktop `emulate` viewport `1440x900x1` and mobile `390x844x2,mobile,touch`. `resize_page` is unreliable here.
- Measure with `evaluate_script` and don't rely on eyeballing:
  - the left edge of header, hero, each section, cards and form (they should be equal);
  - the gaps between sections;
  - the top of each form row;
  - `scrollWidth > innerWidth`, which flags horizontal overflow.
- Scroll through the page first so scroll-triggered content renders. For a sticky or scroll-driven hero, set the scroll position and check each state.
- Check every page:
  - `list_console_messages` should show 0 errors;
  - `lighthouse_audit` should give Accessibility and Best Practices 100. On `file://` URLs use **snapshot** mode, because navigation mode fails there; the robots.txt/llms.txt failures are file:// artifacts;
  - submit the form once empty and once filled;
  - emulate reduced motion and the dark colour scheme.
- While checking, keep [frontend-spacing-layout-criteria.md](frontend-spacing-layout-criteria.md) in mind as lessons, not strict rules. Recognised global standards (WCAG, platform guidelines) are the reference.
