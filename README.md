# Bluum Finance scroll stack

A responsive presentation page for Bluum Finance with an independently layered, scroll-scrubbed investing-infrastructure stack.

## Run locally

```bash
npm install
npm run dev
```

## Reuse

Import `src/scroll-stack.js`, then place the component anywhere in a page:

```html
<scroll-stack></scroll-stack>
```

The component stays in the document flow while a damped spring maps its viewport position to the per-layer vertical motion and center-stack swap. It also includes the responsive layout and reduced-motion fallback.
