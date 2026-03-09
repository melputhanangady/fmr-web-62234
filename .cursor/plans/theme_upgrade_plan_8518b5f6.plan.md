---
name: Theme Upgrade Plan
overview: Introduce a three-layer token architecture and three named themes (Hyperpop Dark, Neo-Brutalist Pop, Cozy Bento) with shared breakpoints, spacing, sizing, and component states, then migrate the existing single light/dark CSS and Tailwind setup to theme-aware CSS variables and optional theme switching.
todos: []
isProject: false
---

# Theme Upgrade Plan

## Current state

- **Theming:** Single palette in [src/index.css](src/index.css) with `:root` (light) and `.dark` (dark) using HSL variables (`--background`, `--foreground`, `--primary`, `--secondary`, etc.). No theme switcher or `data-theme`; `darkMode: ["class"]` in [tailwind.config.ts](tailwind.config.ts) is present but no ThemeProvider in app.
- **Tailwind:** Colors and single `--radius` mapped in [tailwind.config.ts](tailwind.config.ts). No shared spacing scale, breakpoints, or sizing scale from the spec.
- **Custom styles:** [src/styles/modern-enhancements.css](src/styles/modern-enhancements.css) uses many hardcoded values (e.g. `rgba(255,255,255,0.85)`, `rounded-2xl`), `.modern-card`, `.btn-modern`, gradients, and animations. These do not use a semantic token layer.
- **Components:** 48 shadcn-style components in [src/components/ui/](src/components/ui/) (button, input, card, badge, dialog, etc.) using Tailwind classes that reference `hsl(var(--...))`. Button/input use fixed heights (e.g. `h-10`) and do not yet follow the spec’s sm/md/lg heights (36/44/52).

---

## 0) Shared system (all themes)

**Token architecture (3 layers)**

- **Global tokens:** Raw values (e.g. `--purple-500`, `--space-16`) in a single shared file. Prefer hex or HSL for colors so each theme can override with its own palette.
- **Semantic tokens:** Intent-based names used in Tailwind and components: `--color-bg`, `--color-surface-1`, `--color-surface-2`, `--color-text-primary`, `--color-text-secondary`, `--color-primary`, `--color-secondary`, `--color-accent`, `--color-focus`, `--color-border`, plus success/warning/danger where needed. Map these per theme; components only reference semantic tokens.
- **Component tokens:** Optional per-component overrides (e.g. `--btn-primary-bg`, `--card-radius`) that resolve to semantic or global tokens so theme files only set semantics (and optionally component overrides for theme-specific quirks).

**Breakpoints and grid**

- Define in Tailwind config and optionally as CSS vars for grid usage:
  - **Mobile:** 360–767px, 4 cols, 16px margins, 12px gutter.
  - **Tablet:** 768–1023px, 8 cols, 24px margins, 16px gutter.
  - **Desktop:** 1024px+, 12 cols, 80px margins, 24px gutter.
- Extend [tailwind.config.ts](tailwind.config.ts) `theme.screens` and add a container/spacing strategy (e.g. custom container plugin or utility classes) so layout can use these consistently.

**Spacing scale (4pt base)**

- Add as Tailwind `spacing` and CSS vars: `4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80` (e.g. `--space-1` through `--space-11` or named). Use these in padding/margin/gap instead of arbitrary values where possible.

**Sizing**

- **Min tap target:** 44×44px — enforce in button/icon-button and touch targets (utility or component default).
- **Icon sizes:** 16, 20, 24, 32 — add as Tailwind `width`/`height` or icon size tokens; use in icons and icon-only buttons.
- **Input/button heights:** 36 (sm), 44 (md), 52 (lg) — add as CSS vars and Tailwind theme; update [button.tsx](src/components/ui/button.tsx) and [input.tsx](src/components/ui/input.tsx) (and other inputs) to use these instead of fixed `h-9`/`h-10`/`h-11`.

**States**

- Define a small state matrix for interactive components: default, hover, pressed (active), focus-visible, disabled, loading, error, success. Document which components support which; implement via Tailwind + semantic tokens (e.g. `--color-danger` for error) so each theme only sets the token values.

**Accessibility baseline**

- Contrast: body text ≥ 4.5:1, large text ≥ 3:1 — validate semantic `--color-text-primary` / `--color-text-secondary` against `--color-bg` and surfaces per theme.
- Focus: visible keyboard focus ring (min 2px) using `--color-focus`; ensure `focus-visible:ring-2` (or more) in buttons, inputs, links.
- `prefers-reduced-motion`: add a media query that shortens or disables transitions/animations; use in [modern-enhancements.css](src/styles/modern-enhancements.css) and any theme-specific motion.
- Never encode critical info by color alone — keep in mind for alerts, validation, and status indicators (pair with icon/text).

---

## 1) Theme A — Hyperpop Dark Mode

- **Colors:** Set semantic tokens per spec (e.g. `--color-bg: #0B0D12`, `--color-surface-1: #121728`, `--color-text-primary: #F5F8FF`, `--color-primary: #7C3AED`, `--color-focus: #22D3EE`, etc.). Add gradient tokens: `--gradient-brand`, `--gradient-surface`.
- **Typography:** Load Space Grotesk (700–800) for display/headings and Inter (400–600) for body/UI. Define scale: display 48/56, h1 36/44, h2 30/38, h3 24/32, body 16/24, caption 13/18. Expose via CSS vars and Tailwind `fontSize`/`fontFamily`.
- **Shape:** Radius sm 10px, md 14px, lg 20px, pill 999px; 1px border; shadows: `shadow-soft`, `glow-primary` (per spec). Map to `--radius-sm/md/lg` and theme-specific shadow vars.
- **Components:** Primary button = gradient fill, white text, subtle glow on hover. Secondary = surface + border, neon accent. Input = dark surface, 1px border, focus ring `--color-focus`. Card = glass-like (backdrop-blur 10–14px). Bottom nav = floating pill + active neon. Toast = top-right desktop, bottom-center mobile.
- **Motion:** Hover 140–180ms; enter 220ms cubic-bezier(0.2, 0.8, 0.2, 1); micro-interactions springy scale; limit persistent glow to avoid fatigue.

Implementation: new CSS block `[data-theme="hyperpop-dark"] { ... }` (and optionally a “base” set of shared tokens) in the same file as other theme blocks.

---

## 2) Theme B — Neo-Brutalist Pop

- **Colors:** Per spec (e.g. `--color-bg: #FFF9E8`, `--color-primary: #FF5A36`, `--color-border-strong: #111111`, `--color-focus: #111111`). Support tokens like `color-support-1`/`color-support-2` for accents.
- **Typography:** Archivo Black or Anton for display (all-caps optional); Inter or Sora for body; strong hierarchy; display 56/60, h1 40/46, h2 32/38, body 16/24, label 14/18 600.
- **Shape:** Radius sm 6, md 10, lg 14; 2–3px black borders on primary surfaces; hard shadow only (e.g. 4px 4px 0 #111), no blur. “Print poster + sticker” feel.
- **Components:** Primary button = solid bright fill, 3px black border, hard shadow; pressed = remove shadow + translate 2–3px. Input = thick border, high-contrast labels. Card = blocky, sticker badges, bold chips. Tabs = chunky segmented; modal = strong title bar + clear close.
- **Layout:** Asymmetric blocks, hero + stacked info, CTA every 1–2 sections; strict grid alignment.
- **Motion:** 100–160ms, snappy; minimal easing; avoid soft fades as primary.

Implementation: `[data-theme="neo-brutalist-pop"] { ... }` with overrides for borders, shadows, and component tokens where needed.

---

## 3) Theme C — Cozy Bento Minimal

- **Colors:** Per spec (e.g. `--color-bg: #F6F7FB`, `--color-primary: #6C63FF`, `--color-focus: #6C63FF`). Optional “night cozy” variant: e.g. `--color-bg-dark`, surface, text (or a sub-theme selector).
- **Typography:** Manrope or Plus Jakarta Sans for headings/UI; Inter for body; display 44/52, h1 34/42, h2 28/36, body 16/24, caption 13/18.
- **Shape:** Radius sm 12, md 16, lg 24, pill 999; 1px soft border; soft shadow (e.g. 0 4px 16px rgba(31,36,48,.08)).
- **Components:** Primary = solid primary, soft shadow, rounded; secondary = tinted background, low-contrast border. Input = quiet surface, clear labels. Cards = bento modules (S/M/L), optional reorder. Sidebar/bottom nav = gentle active pill. Progress/streak = compact, non-gamified by default.
- **Motion:** 180–260ms, smooth ease-out; gentle scale/opacity; subtle delight (e.g. confetti only for major milestones).

Implementation: `[data-theme="cozy-bento"] { ... }` and optionally `[data-theme="cozy-bento-night"]` for the dark variant.

---

## 4) Cross-theme component inventory

Build a single set of components that consume only semantic (and optional component) tokens, then let each theme supply token values.

**Suggested mapping (high level):**

- **Buttons:** primary, secondary, tertiary, destructive, icon-only — sizes sm/md/lg (36/44/52); states default/hover/pressed/focus/disabled/loading. Map to `--color-primary`, `--color-bg`, borders, focus ring.
- **Inputs:** text, search, select, textarea, toggle, checkbox, radio — same heights and states; theme defines border, background, focus ring.
- **Navigation:** top bar, sidebar, bottom nav, tabs — theme defines surface, active state, borders.
- **Cards:** media card, stat card, profile card, list item — use `--color-surface-1`/`--color-surface-2`, `--radius-*`, theme-specific shadow/glass/border.
- **Feedback:** toast, snackbar, inline alert, empty state, skeleton — use semantic success/warning/danger and surface tokens.
- **Overlays:** modal, drawer, bottom sheet, popover, tooltip — surface + border + focus.
- **Data display:** badges, chips, avatars, progress — semantic colors and radius.
- **Social primitives:** reaction bar, comment composer, share/remix — reuse buttons and surfaces.

For each component: document sizes (sm/md/lg), states, and which semantic/component tokens they use (no hardcoded hex in components).

---

## 5) CSS variable and Tailwind implementation

**File structure**

- **Single source of design tokens:** Extend [src/index.css](src/index.css) (or add a dedicated `tokens.css` imported from `index.css`) to define:
  - **Shared (theme-agnostic):** spacing scale, breakpoints (if used in CSS), radius scale, font size/line-height scale, motion durations, focus ring width, min tap size.
  - **Per-theme blocks:** `[data-theme="hyperpop-dark"]`, `[data-theme="neo-brutalist-pop"]`, `[data-theme="cozy-bento"]` (and optional `cozy-bento-night`) each setting semantic color tokens, gradient tokens, shadow tokens, and any component overrides.

**Starter shape (align with spec)**

- In `:root` (fallback or “default” theme): define shared vars only, e.g.  
`--space-1: 4px;` … `--space-11: 80px;`  
`--radius-sm: 10px; --radius-md: 14px; --radius-lg: 20px;`  
`--text-body-size: 16px; --text-body-line: 24px;`  
plus input/button height vars (36, 44, 52), icon sizes, transition durations.
- In each `[data-theme="..."]` block: set only semantic color/gradient/shadow tokens (and theme-specific radius if different, e.g. Neo-Brutalist smaller radius).

**Tailwind**

- **Config:** In [tailwind.config.ts](tailwind.config.ts):  
  - Extend `theme` with spacing from the 4pt scale, custom screens (e.g. `tablet`, `desktop`), fontSize and fontFamily from typography scale, borderRadius from tokens.  
  - Keep colors pointing at CSS variables (e.g. `background: "var(--color-bg)"` or keep `hsl(var(--background))` and set `--background` from semantic tokens in each theme so existing class names still work).  
  - Add any theme-specific utilities (e.g. `glow-primary`) if needed.
- **Dark mode:** Either keep `darkMode: ["class"]` and map `.dark` to one of the themes, or switch to `darkMode: ["selector", "[data-theme='hyperpop-dark']"]` and use `data-theme` as the single source of truth. Recommendation: use `data-theme` on `<html>` and drop reliance on `.dark` for the new themes so all three are explicit.

**Theme application**

- Set `document.documentElement.setAttribute("data-theme", "hyperpop-dark" | "neo-brutalist-pop" | "cozy-bento" | "cozy-bento-night")` from a small theme context or settings store (and persist in localStorage if desired). No need to change every component if they already use semantic names that map to CSS vars.

**Migration of existing styles**

- In [src/index.css](src/index.css): Replace current `:root`/`.dark` with the shared token set plus one default theme (e.g. Cozy Bento as default to be close to current “romantic” feel), or keep current vars as fallback and add the three theme blocks.
- In [src/styles/modern-enhancements.css](src/styles/modern-enhancements.css): Replace hardcoded colors and radii with `var(--color-*)` and `var(--radius-*)`; replace fixed shadows with theme token or shared token; ensure transitions respect `prefers-reduced-motion`. Optionally split theme-specific overrides (e.g. glass effect for Hyperpop, hard shadow for Neo-Brutalist) into the respective `[data-theme="..."]` blocks.

**Component updates**

- [button.tsx](src/components/ui/button.tsx): Use size classes that map to 36/44/52 and semantic tokens; add loading state if missing.
- [input.tsx](src/components/ui/input.tsx): Same height tokens; focus ring `var(--color-focus)`.
- Other UI components: Prefer semantic token names in class names (e.g. `bg-background` → token that themes override). No need to change every component in one go; do buttons and inputs first, then cards and navigation.

---

## Execution order (suggested)

1. **Shared tokens and Tailwind** — Add spacing, radius, typography, breakpoints, and input/button height vars; extend Tailwind theme; add `prefers-reduced-motion` and focus ring baseline.
2. **CSS theme blocks** — Add `[data-theme="hyperpop-dark"]`, `[data-theme="neo-brutalist-pop"]`, `[data-theme="cozy-bento"]` (and optional night) with full semantic token sets and gradient/shadow tokens.
3. **Theme provider** — Minimal context or store that sets `data-theme` on `<html>` and persists choice; wire to settings or a theme switcher.
4. **Component token usage** — Migrate button and input to new sizes and semantic tokens; then cards, nav, and feedback components; document token mapping in the inventory.
5. **Modern-enhancements** — Refactor to use CSS variables only and theme-specific overrides in the right `[data-theme]` blocks.
6. **Typography and fonts** — Load theme fonts (Space Grotesk + Inter, Archivo/Anton + Sora, Manrope/Plus Jakarta + Inter) and apply per theme via CSS vars or body class.
7. **Accessibility and polish** — Contrast check per theme; ensure focus and reduced-motion; final pass on states and component inventory.

This keeps the app working with one default theme while adding the full three-theme system and a clear path to switch themes and add new ones later.