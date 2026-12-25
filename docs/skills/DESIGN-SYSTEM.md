# Crystocraft screen design system

## Shared appearance for staff, customers and account access

Cool Charcoal uses #37383C for headings and navigation, #48494F for actions and #5E5F67 for emphasis. Keep these near 4–5% HSL saturation. Use #F3F0E9 for cream and #674951 for small accents. The variable names retain compatibility with existing views.

The screen rules at the end of `src/index.css` take precedence over the older palette and typography below. Keep new screens inside the existing `.oc-admin`, `.buyer-shop` or `.oc-auth` layout. Buyer-specific layout rules in `src/customer/storefront.css` consume the same variables.

- Use Georgia for page titles. Use Work Sans for body copy, controls and compact staff section headings. Keep code and number alignment intact.
- Use `--oc-paper` for cream surfaces, `--oc-deep` for titles, `--oc-action` for primary controls and `--oc-blue` for secondary labels. Reserve `--oc-garnet` for small accents.
- Preserve status colours, product swatches and print branding. Use shared button and input classes. Check the sign-in and registration states, staff and buyer views, and keyboard focus at desktop and phone widths.
- The six Settings sections wrap in a two, three or six column grid. Check that every button remains visible without horizontal scrolling at 320 and 390 pixels, including Schema Audit and Component Codes.

## Base styles and historical V2.5 reference

> The written spec of the Crystocraft Design System **as it exists in code today**,
> extracted from `tailwind.config.js` + `src/index.css`. This is the baseline any
> V3 work starts from. `UI-POLISH.md` is the *how to apply it* companion; this is
> *what it is*. The bundles in `design-system/v2.5/` and `design-system/v2-2026/`
> are visual reference only — the app imports nothing from them.
>
> **SSOT:** `tailwind.config.js` (`theme.extend`) + `src/index.css`
> (`@layer base` / `@layer components`). Fonts load from Google Fonts in
> `index.html` (`Questrial`, `Work Sans` 400/500/600, `display=swap`).

---

## 1. Token layer

### 1.1 Colour — ramps and their role

| Token | Values | What it is FOR | Notes |
|---|---|---|---|
| `brand-*` | 50 `#f5f0f1` · 100 `#f0e3e6` · 200 `#e2c2c9` · 300 `#cc94a0` · 400 `#a8556a` · **500 `#8b3347`** · **600 `#6e2433`** · 700 `#5b1c29` · 800 `#501829` · 900 `#380f1a` | The single accent — burgundy / garnet (Bespoke division). `600` = primary actions, active states, links. `500` = focus ring, hover text. `50/100` = tint backgrounds. | The **only** accent used for interaction. |
| `ink` | **DEFAULT `#222`** · 80 `#4A4A47` · **70 `#585853`** · **60 `#666`** | Text + dark surfaces. `DEFAULT` = headings / primary text / dark nav. `80` = strong secondary. `70` = mid secondary (V3, AA 6.2:1 on beige). `60` = body copy / **lightest AA-safe grey — the floor**. | **Ramp resolved (V3).** `70` added, dead `ink-30/40/50/90` + `border-ink-10/30` codemodded to real tokens; `ink-95` and `graphite` (dead) removed. |
| `ivory` / `beige` | ivory.DEFAULT = beige = `#F7EEE3` · ivory.dark `#EFE6D8` · ivory.mid `#F2EAE0` | Warm app background. `ivory.dark` = subtle inset / thumbnail wells / hover tint on white. | `beige` and `ivory.DEFAULT` are the same value — two names, back-compat. |
| `warm-grey` | `#E9E8E6` | Hairline borders, dividers, `.card` border. **The** line colour. | ~7% off beige → the intended "soft edge". |
| `bronze` | DEFAULT `#8A5B2C` (V3, was `#996632`) · light `#B3824A` · dark `#7A4F26` | Gifts-division accent. `.eyebrow` kickers, feature accent rules. | Darkened V3 so small `text-bronze` clears AA on beige (5.1:1). `light` = fill only. |
| `gold` (champagne) | DEFAULT `#C6A664` · light `#D4BB82` · dark `#A88D4F` | Metallic-fill accent — foil, the facet-divider diamond. | **Fill only — never text** (`#C6A664` = 2.0:1). |
| `sapphire` | DEFAULT `#1C4F64` · light `#2A6A84` · dark `#163B4B` | Crystals-division accent. "from stock" notes, division theming. | Passes AA as text. |
| `platinum` | `#C9CBCC` | Placeholder / empty-icon grey (`<Gem>` / `<Package>` fallbacks). | Decorative only (1.4:1). |

**Not in the config, used anyway:** the semantic status set
`amber-* / emerald-* / purple-* / sky-* / red-*` (~450 sites) which are
**deliberate** for status (badges, warnings, destructive) and have no brand
equivalent — keep, but only for status.

### 1.2 Typography

| Family | Stack | Used for |
|---|---|---|
| `font-sans` / `font-serif` | **Questrial**, system-ui, -apple-system, sans-serif | Headings **and** body. (`serif` is an alias — there is no serif face.) |
| `font-label` | **Work Sans** (400/500/600), system-ui, … | `.label`, `.eyebrow`, `.badge`, `.btn`, `.tag` only. |

- **Headings (`h1–h6`, base layer):** Questrial, `font-weight: 400` — **no
  bold anywhere** (V3: ~194 `font-bold`/`font-semibold` overrides stripped).
  `text-transform: uppercase` + `letter-spacing: 0.04em` on `h1–h3` only
  (the wordmark echo; sub-headings h4–h6 are cased normally).
- **Body:** Questrial, `#222`, `-webkit-font-smoothing: antialiased`.
- **Size scale:** Tailwind default + one V3 addition:
  **`text-2xs` 11px** (`0.6875rem`/16px lh) / `text-xs` 12 / `text-sm` 14 /
  `text-base` 16 / `text-lg` 18 / `text-xl` 20 / `text-2xl` 24 / `text-3xl` 30 /
  `text-4xl` 36. `text-2xs` is the micro tier — image overlays, status pills,
  dense-table sub-text — **not body copy**. It replaced ~350 hard-coded
  `text-[8..12px]` values (V3, 2026-09-02). Storefront page titles =
  `text-xl md:text-2xl`.
- **Letter-spacing conventions:** `.label` 0.14em · `.eyebrow` 0.18em ·
  `.badge` 0.08em · `.btn` 0.1em · `.tag` 0.04em · headings 0.04em ·
  **`.display` 0.015em** (V3 opt-in, for `text-3xl`+ page/hero titles — the
  base 0.04em reads loose at display size; still positive, since caps need
  air). Everything caps-set is Work Sans + wide tracking; body Questrial is
  untracked. **Negative heading tracking is rejected** — the external
  VISUAL-REFINEMENT draft assumes sentence-case display type; ours is
  uppercase.

### 1.3 Spacing

**Tailwind default 4px scale, unmodified.** `p-1`=4 … `p-2`=8 `p-3`=12 `p-4`=16
`p-6`=24 `p-8`=32. Half-steps (`gap-1.5`, `py-2.5`) are in use and legitimate.
Storefront section band = `py-16 md:py-24` (landing) / `py-12 md:py-16`
(list/detail); OpsCenter cards = `p-4`/`p-6`.
**Not an 8px grid** — external drafts that say so are wrong for this repo.

### 1.4 Elevation

Config **redefines** Tailwind's own `shadow-*` names to a softer, near-black-tinted
scale — every existing `shadow-md`/`shadow-lg` call site picks it up automatically:

| Name | Value |
|---|---|
| `shadow-xs` | `0 1px 2px rgba(34,34,34,0.04)` |
| `shadow-sm` | `0 1px 3px rgba(34,34,34,0.05)` |
| `shadow-md` | `0 4px 14px rgba(34,34,34,0.07)` |
| `shadow-lg` | `0 10px 30px rgba(34,34,34,0.09)` |
| `shadow-xl` | `0 20px 50px rgba(34,34,34,0.11)` |
| `shadow-2xl` | `0 36px 80px rgba(34,34,34,0.14)` |
| `shadow-{bronze,sapphire,burgundy}` | `0 4px 20px rgba(<accent>,0.20)` — division-tinted glow |

**Posture (V2.5 "restraint over decoration"):** a resting card has **no shadow** —
1px `warm-grey` hairline only. Shadow is for genuinely floating layers (modal,
dropdown) or a deliberate hover-lift, never a resting surface.

### 1.5 Radius

**Square by default.** `.btn` / `.card` / `.badge` = `rounded-none`. `.input` =
`rounded-sm` (2px). `.tag` = `rounded-full` (it's a chip). Nothing else rounds.
`rounded-md/lg/xl` in JSX was ~570-site drift — codemodded to `rounded-none` (V3, §4.1).

---

## 2. Component layer (`src/index.css` `@layer components`)

Every shipped class, its anatomy, and its states. "❌" = state not defined.

### 2.1 Buttons

Base `.btn`: `inline-flex items-center justify-center gap-2 px-5 py-2 rounded-none
text-sm uppercase`, Work Sans 500, `letter-spacing 0.1em`, `transition-colors`,
`focus:outline-none focus:ring-2 focus:ring-offset-2`,
`disabled:opacity-40 disabled:cursor-not-allowed`.

| Variant | Resting | Hover | Focus ring | Disabled | Call sites |
|---|---|---|---|---|---|
| `.btn-primary` | `bg-brand-600 text-white` | `bg-brand-800` | `brand-500` | opacity-40 | ~137 |
| `.btn-secondary` | `bg-white`, `#222` text, `warm-grey` border | `bg-ivory` | `brand-500` | opacity-40 | ~160 |
| `.btn-danger` | `bg-red-800 text-white` | `bg-red-900` | `red-500` | opacity-40 | ~10 |
| `.btn-ghost` | transparent, `text-ink` | `bg-ink/5` | `brand-500` | opacity-40 | 0 |
| `.btn-outline` | transparent, `#222` text + border | `bg-ink/5` | `brand-500` | opacity-40 | 0 |
| `.btn-reversed` | `bg-white text-ink` (for photos/dark) | `bg-white/90` | `white` | opacity-40 | ~2 |

- **`:active`** (V3) — `.btn` base has `active:brightness-95` (a subtle press
  darken, uniform across every variant); disabled buttons opt out.
- `.btn-ghost` / `.btn-outline` have **zero call sites** — kept as generic
  quiet-CTA options. `.btn-outline-gold` was removed V3 (0 sites + gold text
  fails contrast).
- **One primary per view** (UI-POLISH §4.2).

### 2.2 Form — `.input`

`block w-full rounded-sm border bg-white px-3 py-2 text-sm`, `#222` text,
border `rgba(34,34,34,0.20)`, `focus:ring-1 focus:ring-ink focus:border-ink`,
`shadow-none`, `transition-colors`. Placeholder `rgba(102,102,102,0.55)`.
Mobile: every native `input/select/textarea` forced to `font-size:16px` <768px
(iOS zoom fix). **States (V3):** `:disabled` / `[disabled]` → beige bg,
`ink-60` text, not-allowed cursor. `[aria-invalid="true"]` → red-700 border
(and focus ring). No success style — absence of an error is the pass.
Callers still put the error *message* near the field themselves.

### 2.3 `.label`

`block text-xs mb-1 uppercase`, Work Sans 500, `letter-spacing 0.14em`, `#666`.
The one field-label / small-kicker primitive. (Was hand-rolled in ~4 files before
the Second-Pass sweep folded them in — UI-POLISH §4.11.)

### 2.4 `.eyebrow`

`text-xs uppercase`, Work Sans 500, `#666`, `letter-spacing 0.18em`. Section
kicker above an `<h2>`. Also the "quiet heading" treatment for a subordinate
section (UI-POLISH §2) — used in place of `font-semibold`, which is off-vocab.

### 2.5 `.card`

`bg-white rounded-none` + `1px solid #E9E8E6`. Flat, square, hairline. **The**
panel primitive — any "card-like" wrapper uses this, never a bespoke
`rounded-xl border`. No hover/active variant (a hoverable card adds
`hover:` classes at the call site; the house signal is an image
`group-hover:scale-105`, never a shadow — UI-POLISH §4.6).

### 2.6 `.badge` (+ status variants)

`inline-flex items-center px-2 py-0.5 rounded-none text-xs uppercase`,
Work Sans 500, `letter-spacing 0.08em`. Status-only, not clickable.
Variants: `.badge-concept` (purple-100/700), `.badge-sampled` (amber-100/700),
`.badge-active` (emerald-100/700), `.badge-retired` (gray-200/600).
The gray-200/600 pair in `.badge-retired` is the sanctioned neutral chip.

### 2.7 `.tag` / `.tag-clickable` / `.tag-active`

`inline-flex items-center gap-1 text-xs leading-none whitespace-nowrap
rounded-full border px-3 py-1.5`, Work Sans 400, `letter-spacing 0.04em`, `#666`,
transparent bg, border `rgba(34,34,34,0.20)`. The **clickable filter chip** —
distinct from `.badge` (square, status). `.tag-clickable` adds
`hover:bg-ink/10 hover:text-ink`; `.tag-active` = `bg-ink text-white`.
Exempt from the 40px touch-target floor (UI-POLISH §7.2) — clustered, gapped.

### 2.8 `.facet-divider` (+ `-glyph`)

`flex items-center gap-3 my-2`; `::before`/`::after` are `flex-1 h-px` in
`warm-grey`; `.facet-divider-glyph` is a 6×6 `#C6A664` square rotated 45°.
The section separator — replaces a plain `<hr>`.

### 2.9 `.mosaic-grid` / `.mosaic-tile`

`.mosaic-grid` = `grid gap-px` + `background-color: #F7EEE3` (beige, **not**
warm-grey — an incomplete last row would show a solid warm-grey block, read as
broken; found live 2026-08-20). `.mosaic-tile` = `bg-white overflow-hidden`.
The storefront product-grid treatment — edge-to-edge tiles, the 1px beige gap
reading as a hairline. Use instead of `.card` + gutters for any catalogue grid.

### 2.10 Layout utilities

- `.h-screen-dynamic` — `100vh` → `100dvh` → `calc(var(--app-vh,1vh)*100)`.
  Mobile viewport-height that tracks the address bar (Layout.jsx sets `--app-vh`
  from `visualViewport`).
- `.no-scrollbar` — hides the scrollbar, keeps momentum scroll. For horizontal
  strips (mobile tab nav, chip rows); pair with an edge fade at the call site.

### 2.11 Global base rules

`body` — beige bg, `#222`, antialiased, `overscroll-behavior-y: none`.
`a, button, [role="button"], summary, label` — `-webkit-tap-highlight-color:
transparent`. `h1–h3` — the Questrial caps treatment. `@media print` — white body.

---

## 3. Accessibility — contrast (WCAG AA = 4.5:1 body, 3:1 large)

Measured against the two real backgrounds:

| Foreground | on beige `#F7EEE3` | on white | Verdict |
|---|---|---|---|
| `ink` `#222` | 13.9 | 15.9 | ✅ AA |
| `ink-80` `#4A4A47` | 7.8 | 8.9 | ✅ AA |
| `ink-60` `#666` | **5.0** | 5.7 | ✅ AA (thin margin on beige) |
| `brand-600` `#6e2433` | 9.3 | 10.7 | ✅ AA |
| `brand-500` `#8b3347` | 6.9 | 7.9 | ✅ AA |
| `sapphire` `#1C4F64` | 7.8 | 8.9 | ✅ AA |
| `bronze` `#8A5B2C` (V3, was `#996632`) | 5.1 | 5.8 | ✅ AA — darkened so the `.eyebrow text-bronze` kicker (×12) passes on beige. |
| `gold` `#C6A664` | 2.0 | 2.3 | ❌ never text — fill only |
| `platinum` `#C9CBCC` | 1.4 | 1.6 | ❌ decorative icons only |
| `text-ink-50` (≈`#7A7A7A`, **not a real token**) | 3.7 | 4.3 | ⚠️ would fail AA if it were generated — see §4.2 |
| `text-ink-40` (≈`#8C8C8C`, **not a real token**) | 2.9 | 3.4 | ❌ would fail even large |

---

## 4. Current adherence — the V3 baseline

The storefront (`src/customer/*`, ~20 files) was brought to spec by the
2026-09-01/02 Second-Pass sweep. The Operation Center (`src/pages/*` ~78,
`src/components/*`) predates the system. The **colour** drift is now cleared
(§4.1a, 2026-09-02); radius / arbitrary-size / shadow / `font-bold` drift
remain.

### 4.1 Measured drift (grep over `src/**/*.jsx`)

| Signal | Was (2026-09-02) | Now | Meaning |
|---|---|---|---|
| `gray-*` (any prefix) | **~2640** | **0** ✅ | RESOLVED — codemodded to tokens (§4.1a). |
| `rounded-md/lg/xl/2xl` + bare `rounded` | ~570 | **0** ✅ | RESOLVED — `→ rounded-none` (form controls `→ rounded-sm`). `rounded-full` (dots/pills) + 6 deliberate directional corners kept. |
| `text-[Npx]` arbitrary | ~350 | **0** ✅ | RESOLVED — added `text-2xs` (11px) tier; `text-[8..11px]` → `text-2xs`, `text-[12px]` → `text-xs`. |
| `shadow-lg/xl/2xl` (resting) | ~52 | ~52 ✅ | **NOT drift** — every one is on a modal panel or a dropdown/popover, exactly what the system reserves shadow for. Left as-is. |
| `hover:shadow-md` on `.card` | ~5 | **0** ✅ | was a hover-lift shadow on list cards (UI-POLISH §4.6 says no) → `hover:bg-ivory transition-colors`. 3 kept: Dashboard KPI card (selection lift) + `CollectionBand` image tiles (customer-side straggler). |
| `hover:scale / hover:-translate-y` | ~16 | **0** ✅ | none exist any more (cleared in the storefront sweep). |
| `font-bold` / `font-semibold` on ~194 `<h1–4>` | — | open | **owner decision, not cleanup** — the base rule sets headings to weight 400 ("wordmark echo"), but `font-semibold` headings genuinely aid scanning in the dense OpsCenter. Not codemodded. |
| `amber/emerald/purple/sky-*` | ~450 | ~450 | mostly legitimate status colour; audit for non-status use. |

### 4.1a The `gray-*` → token map (canonical — reuse for any future stragglers)

| From | To | Rationale |
|---|---|---|
| `border-gray-{50,100,200,300}` · `divide-gray-*` | `border/divide-warm-grey` | one hairline colour |
| `border-gray-400` (hover) | `border-ink-60` | visible hover line |
| `bg-gray-50` | `bg-ivory` | lightest warm fill |
| `bg-gray-100` | `bg-ivory-dark` | subtle warm inset (thumbnail wells) |
| `bg-gray-200` | `bg-warm-grey` | |
| `bg-gray-400` (opaque placeholder block) | `bg-ivory-dark` + dark text | the "reads as broken" grey block (cf. L-12 family) |
| `bg-gray-{700,800,900}` (active/dark surface) | `bg-ink` (+ `border-ink`) | the one dark surface |
| `text-gray-300` · `placeholder-gray-300` | `text/placeholder-platinum` / `-ink-60` | faint / placeholder |
| `text-gray-{400,500}` | `text-ink-60` | secondary text (the floor) |
| `text-gray-600` | `text-ink-70` | mid secondary |
| `text-gray-700` | `text-ink-80` | strong secondary |
| `text-gray-{800,900}` | `text-ink` | primary |
| status badges (`bg-gray-200 text-gray-600` = `.badge-retired`) | keep | sanctioned neutral chip |

### 4.2 Structural gaps in the token layer

1. **~~The `ink` ramp is `DEFAULT/95/80/60` but the code wants `30/40/50/70`.~~
   RESOLVED (V3, 2026-09-02) — hybrid.** `text-ink-30/40/50/70/90` and
   `border-ink-10/30` were used in ~360 JSX sites and generated **no CSS**,
   so those elements silently inherited near-black. Fix: added `ink-70`
   (`#585853`, AA 6.2:1); codemodded `text-ink-30/40/50` → `text-ink-60`
   (the AA-safe floor), `text-ink-90` → `text-ink`, `border-ink-10` →
   `border-warm-grey`, `border-ink-30` → `border-warm-grey` / `border-ink-60`.
   **Rule now: `ink-60` is the lightest grey allowed for text.** Lighter than
   that = `platinum` (decorative icons only) or a `beige`/`ivory` tint.
2. `ink-95` and `graphite` have ~0 call sites — dead tokens, drop or document.
3. `.btn-ghost` / `.btn-outline` / `.btn-outline-gold` — 0 call sites. Adopt
   (for the storefront's photo-CTA cases) or remove. *(Still open.)*
4. ~~No `:active` on buttons, no `:disabled` / error on `.input`.~~ **RESOLVED
   V3** — `.btn` `active:brightness-95`; `.input:disabled` + `[aria-invalid]`.

---

## 5. Toward V3 — open decisions (owner's call, not rules)

None of these are "apply now" — they're the deltas a V3 would deliberately choose.

| Area | V2.5 today | V3 candidate | Source |
|---|---|---|---|
| ~~**ink ramp**~~ | ~~`DEFAULT/95/80/60`, dead `30/40/50/70`~~ | **DONE** — hybrid: added `ink-70`, codemodded the rest to `ink-60` (§4.2) | this audit |
| ~~**Display heading tracking**~~ | ~~all headings `0.04em`~~ | **DONE** — negative tracking rejected (uppercase); added opt-in `.display` at `0.015em` + `line-height 1.05` for `text-3xl`+ | VISUAL-REFINEMENT §1 |
| ~~**`.eyebrow` / bronze contrast**~~ | ~~`text-bronze` #996632 fails AA small~~ | **DONE** — darkened `bronze` DEFAULT → `#8A5B2C` (5.1:1); fixes all 12 sites | §3 |
| **Section rhythm** | storefront `py-12 md:py-16` | larger band (`py-20`/`py-24`) for landing-style pages only | VISUAL-REFINEMENT §3 |
| **Portal nav material** | flat opaque `bg-ink` (top strip + bottom bar) | `backdrop-blur` glass nav | VISUAL-REFINEMENT §4 |
| ~~**Button `:active`**~~ | ~~none~~ | **DONE** — `.btn` base `active:brightness-95` | DESIGN-SYSTEM-AUDIT §2 |
| ~~**`.btn-ghost/outline/outline-gold`**~~ | ~~0 sites~~ | **DONE** — `-gold` removed; `ghost`/`outline` kept as generic quiet-CTA | §4.2 |
| ~~**`ink-95` / `graphite` dead tokens**~~ | ~~0 sites~~ | **DONE** — removed from config | §4.2 |
| ~~**`.input` states**~~ | ~~resting + focus only~~ | **DONE** — `:disabled` (beige/ink-60) + `[aria-invalid="true"]` (red border). No success style. | DESIGN-SYSTEM-AUDIT §2 |
| **`font-bold`/`font-semibold` on ~194 headings** | overrides the base weight-400 | owner call: weight-400 "wordmark echo" vs table scannability. Not codemodded. | §4.1 |
| ~~**Bundle naming**~~ | ~~`V2.5` / `2026-V2`~~ | **DONE** — `design-system/v2.5/` + `/v2-2026/` | housekeeping |

## Change Log

| Date | Change |
|---|---|
| 2026-09-02 | Created — the written V2.5 spec extracted from `tailwind.config.js` + `src/index.css`: token layer (§1), component inventory + partial state matrix (§2), measured WCAG contrast (§3), the OpsCenter drift baseline and the dead-`ink-*`-ramp finding (§4), and the V3 open-decision list (§5). Foundation for any V2.5→V3 work. |
| 2026-09-02 | V3 first change — **ink ramp resolved** (hybrid): added `ink-70` `#585853` (AA 6.2:1 on beige); codemodded ~360 dead `text-ink-30/40/50/90` + `border-ink-10/30` sites to real AA-safe tokens (`ink-60` is now the lightest grey allowed for text). All `ink-*` classes in `src/` now resolve. |
| 2026-09-02 | V3 — **OpsCenter colour refactor**: ~2640 `gray-*` sites across 97 files codemodded to the warm token palette per the §4.1a map (0 `gray-*` left in `src/`). Verified: full bundle + `qa/eslint.no-undef` + tailwind build (no orphan classes). **NOT visually verified** — OpsCenter pages are login-gated with no harness; the colour deltas are principled (warmer, equal-or-better contrast) but the owner should eyeball post-deploy. |
| 2026-09-02 | V3 — **OpsCenter radius refactor**: ~576 `rounded`/`rounded-md/lg/xl/2xl` → `rounded-none` across 96 files (form controls → `rounded-sm`); `rounded-full` + 6 directional corners kept. Then **`text-[Npx]` refactor**: added the `text-2xs` (11px) tier; ~350 `text-[8..12px]` sites across 69 files mapped onto the scale. Bundle + lint clean; not visually verified (login-gated). |
| 2026-09-02 | V3 — **OpsCenter shadow check**: resting `shadow-lg/xl/2xl` (~52) confirmed all on modals/dropdowns (legit per the flat posture); 5 stray `.card hover:shadow-md` lifts → `hover:bg-ivory`. `hover:scale`/`translate` already gone. OpsCenter mechanical refactor complete bar the `font-bold`/`font-semibold`-on-headings owner call. |
| 2026-09-02 | V3 — **component-layer hardening**: `bronze` DEFAULT `#996632`→`#8A5B2C` (the `.eyebrow text-bronze` kicker clears AA on beige now, ×12); `.btn` gains `active:brightness-95`; `.input` gains `:disabled` (beige / `ink-60`) and `[aria-invalid="true"]` (red-700 border) states; new opt-in `.display` class (`0.015em` tracking + `1.05` leading) for `text-3xl`+ titles — the external "negative heading tracking" idea rejected (uppercase system). Storefront-verified (bronze eyebrow); bundle + lint clean. |
| 2026-09-02 | V3 — **cleanup**: removed dead tokens (`ink-95`, `graphite`) and `.btn-outline-gold` (0 sites, gold text fails AA); `CollectionBand` tiles drop the stacked `hover:shadow-*` (image-scale is the signal); design-system bundles renamed lowercase `v2.5/` + `v2-2026/`. |
| 2026-09-02 | V3 — **headings/rhythm/glass**: base rule now `h1–h6` weight 400, ~194 `font-bold`/`font-semibold` stripped from headings (93 files); HomePage section band `py-12 md:py-16` → `py-16 md:py-24` (landing pages only); `CustomerLayout` header is now sticky + `bg-ink/75 backdrop-blur-md` glass (solid fallback via `supports-[backdrop-filter]`), bottom bar too. **Hover regression fix** (user report): the `665cea2` `.card hover:bg-ivory` = page colour → cards vanished on hover; `.card`s → `hover:border-brand-300`, white toggle buttons `hover:bg-ivory` → `hover:bg-ivory-dark` (14 files). |

## Public WordPress companion · 25 December 2026

Use the shared [Cool Charcoal screen stylesheet](../../SEO/cc-screen-style/cc-screen-style/screen.css) for the public theme. Reading text uses Work Sans with locale fallbacks. Editorial headings use Georgia with local serif fallbacks. Product card titles use the reading face. Use the title, action, muted, paper, accent and body variables from that file. Keep the cream background, charcoal primary action and restrained garnet accent. Avoid brown and bronze in branded interface controls. Leave product finishes, embedded artwork and third-party controls intact. Check the actual theme cascade at mobile, tablet and desktop widths.
