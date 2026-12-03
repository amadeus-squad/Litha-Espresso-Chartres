# Frontend kit for Claude Code

Skills and references for improving frontend work with Claude Code.

## Contents

- `skills/frontend-design/`: guidance on visual design and aesthetic direction (Apache 2.0, see its LICENSE.txt)
- `skills/vercel-react-best-practices/`: performance rules for React and Next.js, from Vercel Engineering
- `references/frontend-spacing-layout-criteria.md`: 12 spacing and layout lessons. They help you improve a design but are not strict rules, and WCAG and platform guidelines come first.
- `references/frontend-verification-workflow.md`: how to check a design with the Chrome DevTools MCP (measure it, test desktop and mobile, read the console, run Lighthouse)

## Install

```sh
cp -r skills/* ~/.claude/skills/
```

For the references, copy them into your project, for example to `docs/frontend/`, and add a line to your `CLAUDE.md`:

```md
For frontend work, read docs/frontend/frontend-spacing-layout-criteria.md and docs/frontend/frontend-verification-workflow.md.
```

The verification workflow needs the Chrome DevTools MCP plugin: `/plugin marketplace add ChromeDevTools/chrome-devtools-mcp`, then install `chrome-devtools-mcp`.
