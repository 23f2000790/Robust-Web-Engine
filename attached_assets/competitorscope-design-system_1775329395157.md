# CompetitorScope — Design System & Brand Guidelines

> This document defines the visual identity, component patterns, and design principles for the CompetitorScope application. Every UI component, page, and interaction must follow these guidelines. This is not a suggestion — it is the design contract.

---

## Design Philosophy

**One word: Restraint.**

CompetitorScope is a data-heavy intelligence tool. The design must make dense information feel calm, scannable, and trustworthy. Think of how Perplexity makes search results feel effortless, how Claude's interface disappears behind the content, how Apple's pages breathe with whitespace despite showing complex specs.

**Core Principles:**

1. **Content is the interface.** UI chrome should be nearly invisible. No decorative borders, no gratuitous gradients, no "design for design's sake." Every pixel earns its place by serving the data.
2. **Quiet confidence.** The product handles complex competitive intelligence — the UI should feel like a calm, senior analyst presenting findings, not a flashy startup dashboard screaming for attention.
3. **Typographic hierarchy does the heavy lifting.** Use font size, weight, and spacing to create structure — not color, borders, or background boxes. When you're tempted to add a border, try more whitespace instead.
4. **Progressive density.** Landing page is spacious and inviting. Dashboard progressively reveals density as the user goes deeper into tabs and data. Never overwhelm on first glance.
5. **One accent color, used sparingly.** Most of the interface is neutral. The accent color appears only at decision points — primary CTAs, active tabs, key data highlights.

---

## Color System

Use CSS variables. Define in `globals.css` and reference everywhere.

```css
:root {
  /* ─── NEUTRALS (warm-tinted, not pure gray) ─── */
  --bg-primary: #FAFAF9;          /* page background — warm off-white, like good paper */
  --bg-secondary: #F5F5F3;        /* card backgrounds, subtle sections */
  --bg-tertiary: #EFEFEC;         /* hover states, active tab backgrounds */
  --bg-elevated: #FFFFFF;         /* floating cards, modals, dropdowns */

  --border-subtle: #E8E8E3;       /* card borders, dividers — barely visible */
  --border-default: #D4D4CD;      /* input borders, table lines */

  --text-primary: #1A1A18;        /* headings, primary content — near black, warm */
  --text-secondary: #6B6B63;      /* descriptions, labels, secondary info */
  --text-tertiary: #9C9C93;       /* placeholders, timestamps, disabled text */
  --text-inverse: #FAFAF9;        /* text on dark backgrounds */

  /* ─── ACCENT (single accent — muted teal-green) ─── */
  --accent: #2A7C6F;              /* primary buttons, active indicators, key highlights */
  --accent-hover: #236B60;        /* button hover state */
  --accent-subtle: #EEF7F5;       /* accent tinted background (badges, highlights) */
  --accent-text: #1E5D53;         /* accent-colored text */

  /* ─── SEMANTIC (muted, not saturated — data, not alerts) ─── */
  --positive: #3D8B6E;            /* good metrics, strengths, checkmarks */
  --positive-bg: #F0F7F4;
  --negative: #B85C5C;            /* weaknesses, missing items, warnings */
  --negative-bg: #FBF3F3;
  --caution: #C49A3C;             /* landmines, watch-outs */
  --caution-bg: #FDF8EE;
  --info: #5B7FA6;                /* neutral info, opportunities */
  --info-bg: #F2F5F9;

  /* ─── CHART PALETTE (for multi-company comparison) ─── */
  /* Your company always gets the accent color. Competitors get these muted tones. */
  --chart-own: #2A7C6F;           /* your company — always the accent */
  --chart-comp-1: #7C6B4F;        /* competitor 1 — warm brown */
  --chart-comp-2: #5B7FA6;        /* competitor 2 — slate blue */
  --chart-comp-3: #8B6B8A;        /* competitor 3 — muted mauve */
  --chart-comp-4: #A67C5B;        /* competitor 4 — terracotta */

  /* ─── SPACING SCALE ─── */
  --space-xs: 4px;
  --space-sm: 8px;
  --space-md: 16px;
  --space-lg: 24px;
  --space-xl: 32px;
  --space-2xl: 48px;
  --space-3xl: 64px;
  --space-4xl: 96px;

  /* ─── RADIUS ─── */
  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 14px;

  /* ─── SHADOWS (minimal — use sparingly) ─── */
  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.04);
  --shadow-md: 0 2px 8px rgba(0, 0, 0, 0.06);
  --shadow-lg: 0 4px 16px rgba(0, 0, 0, 0.08);
}
```

**Color Usage Rules:**

- Page background is ALWAYS `--bg-primary`. Never pure white (#FFFFFF) for the page.
- Cards use `--bg-elevated` (white) with `--shadow-sm` and `--border-subtle`. The card should feel like it's resting gently on the page, not floating aggressively.
- Text: use `--text-primary` for headings and key data, `--text-secondary` for descriptions and labels, `--text-tertiary` for metadata and timestamps. NEVER use pure black (#000000).
- The accent color `--accent` appears ONLY on: the primary CTA button, active tab indicator, key metric highlights, and the user's company in charts. Nowhere else.
- Semantic colors are for data interpretation only (SWOT quadrants, sentiment badges, feature checkmarks). They are MUTED — not traffic-light saturated.

---

## Typography

**Font Stack:**

```css
/* Import in layout.tsx or globals.css */
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;1,9..40,400&family=DM+Mono:wght@400;500&display=swap');

:root {
  --font-sans: 'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif;
  --font-mono: 'DM Mono', 'SF Mono', 'Fira Code', monospace;
}
```

**Why DM Sans:** It has the geometric clarity of Inter but with softer, more humanistic curves. It feels modern and technical without being cold. The optical sizing (opsz) makes it excellent at both large headings and small body text. It's distinctive enough to not look like "every other SaaS" but neutral enough to let the data breathe.

**Type Scale:**

```
Page Title:       DM Sans 600, 28px, tracking -0.02em, --text-primary
Section Heading:  DM Sans 600, 20px, tracking -0.01em, --text-primary
Card Title:       DM Sans 500, 16px, tracking -0.01em, --text-primary
Body:             DM Sans 400, 14px, tracking 0, line-height 1.6, --text-secondary
Small / Labels:   DM Sans 500, 12px, tracking 0.02em (uppercase), --text-tertiary
Data Values:      DM Mono 500, 14px, --text-primary (prices, scores, counts)
```

**Typography Rules:**

- ALL numerical data (prices, scores, percentages, counts) uses `--font-mono`. This creates subtle visual alignment in tables and comparisons and signals "this is a data point."
- Headings use negative letter-spacing (tighter). Body text uses default. Labels use positive letter-spacing (looser) when uppercase.
- Maximum line length for body text: 65 characters (~600px). Don't let paragraphs stretch full-width on large screens.
- Section headings have 48px of space above them and 16px below. This asymmetric spacing creates natural grouping.
- NEVER use font size to create hierarchy alone. Combine with weight and color. A 14px medium-weight heading in `--text-primary` can feel more important than a 16px regular heading in `--text-secondary`.

---

## Layout & Spacing

**Page Structure:**

```
Landing Page:
├── Max width: 720px (centered) — narrow, focused, like a Claude conversation
├── Padding: 24px horizontal on mobile, 48px on desktop
├── Hero section: generous spacing, 96px top padding
└── Content sections: 64px vertical gap between major sections

Dashboard Page:
├── Max width: 1200px (centered)
├── Left-aligned content (not centered for data-heavy layout)
├── Header bar: sticky, 56px height, blur background
├── Tab bar: directly below header, 44px height
├── Content area: 32px padding, scrollable
└── Cards: 24px internal padding, 16px gap between cards
```

**Grid Rules:**

- Company comparison cards: CSS Grid, auto-fill, minmax(260px, 1fr). This naturally flows from 4 columns on desktop to 1 on mobile.
- Dashboard tab content: single column layout. Don't use multi-column layouts for tab content — it makes scanning harder.
- Charts: always full-width of their container. Never squeeze charts into narrow columns.
- Tables: horizontally scrollable on mobile, with the first column (company name) sticky/frozen.

**Spacing Rules:**

- Use 8px as the base unit. Everything is a multiple of 8: 8, 16, 24, 32, 48, 64, 96.
- When in doubt, add more space, not less. Dense data needs room to breathe.
- Cards have 24px padding internally. The gap between cards is 16px (tighter than internal padding — this creates clear card boundaries).
- Sections within a tab have 48px of vertical separation.
- Inside a card, spacing between elements follows: title (16px gap) subtitle (24px gap) content (16px gap between content items).

---

## Component Patterns

### Cards

The primary container for information. Used everywhere on the dashboard.

```
┌─────────────────────────────────────────┐
│                                         │  ← 24px padding all sides
│  Card Title              Optional Badge │  ← 16px font, 500 weight
│  Subtitle or description text           │  ← 14px, --text-secondary
│                                         │  ← 24px gap
│  Content area                           │
│  ...                                    │
│                                         │
└─────────────────────────────────────────┘

Styles:
- background: var(--bg-elevated)
- border: 1px solid var(--border-subtle)
- border-radius: var(--radius-md)  → 10px
- box-shadow: var(--shadow-sm)
- NO hover effect on static cards
- ON clickable cards: hover → shadow-md, transition 200ms ease
```

**Card Variations:**

- **Company Card (Overview tab):** includes favicon, company name, domain, and 3-4 stat pills. The user's own company card has a left border in `--accent` (2px solid) to distinguish it. No other visual difference — subtle is better.
- **Metric Card:** for single-stat highlights. Large monospace number centered, small label below. Used for SEO scores, feature counts, etc.
- **Section Card:** used within tabs to group related content. Has a section heading inside it. No shadow — uses background color `--bg-secondary` instead to differentiate from the page.

### Badges / Pills

For status indicators, categories, and labels.

```
Styles:
- padding: 4px 10px
- border-radius: 100px (fully rounded)
- font: DM Sans 500, 12px
- NO border
- background + text color only

Types:
- Default:    bg: var(--bg-tertiary),    text: var(--text-secondary)
- Accent:     bg: var(--accent-subtle),  text: var(--accent-text)
- Positive:   bg: var(--positive-bg),    text: var(--positive)
- Negative:   bg: var(--negative-bg),    text: var(--negative)
- Caution:    bg: var(--caution-bg),     text: var(--caution)
```

Use badges for: pricing model labels, sentiment labels, design style tags, tech stack chips. Keep text short — 1-2 words max.

### Buttons

```
Primary (only ONE per view — the main action):
- background: var(--accent)
- color: white
- font: DM Sans 500, 14px
- padding: 10px 20px
- border-radius: var(--radius-sm)
- hover: var(--accent-hover), transition 150ms
- NO shadow, NO gradient, NO border

Secondary:
- background: transparent
- border: 1px solid var(--border-default)
- color: var(--text-primary)
- hover: background var(--bg-tertiary)

Ghost:
- background: transparent
- border: none
- color: var(--text-secondary)
- hover: color var(--text-primary)
```

### Tabs

```
Tab bar:
- border-bottom: 1px solid var(--border-subtle)
- background: transparent (inherits page background)
- horizontal scrollable on mobile

Individual tab:
- font: DM Sans 500, 13px
- color: var(--text-tertiary) when inactive
- color: var(--text-primary) when active
- NO background change on active
- Active indicator: 2px solid bar at the bottom in var(--accent)
- transition: color 150ms, border-color 150ms
- padding: 10px 16px
- gap between tabs: 4px

NEVER use pill-style tabs or background-colored active tabs.
The bottom-border indicator is cleaner and more sophisticated.
```

### Tables

```
Styles:
- NO outer border on the table
- Header row: font DM Sans 500, 12px, uppercase, tracking 0.04em, color --text-tertiary
- Header border-bottom: 1px solid var(--border-default)
- Body cells: font DM Sans 400, 14px, color --text-primary
- Row border-bottom: 1px solid var(--border-subtle)
- Row hover: background var(--bg-secondary)
- Cell padding: 12px 16px
- Numerical cells: DM Mono, right-aligned
- First column (labels): font-weight 500, sticky on horizontal scroll

Checkmark / Cross in feature matrix:
- ✓ : color var(--positive), font-weight 600
- ✗ : color var(--text-tertiary) — NOT red. Missing features are neutral, not alarming.
```

### Charts (Recharts Configuration)

```
Global chart config:
- Font family: var(--font-sans)
- Grid lines: stroke var(--border-subtle), strokeDasharray "3 3"
- Axis labels: fill var(--text-tertiary), fontSize 12
- Axis lines: stroke var(--border-default)
- Tooltip:
  - background: var(--bg-elevated)
  - border: 1px solid var(--border-subtle)
  - border-radius: var(--radius-sm)
  - shadow: var(--shadow-md)
  - font-size: 13px
  - padding: 8px 12px
- Legend:
  - font-size: 12px
  - color: var(--text-secondary)
  - positioned below chart, not to the side
  - use circle dots (not squares) for legend markers

Company colors in ALL charts:
- Your company: var(--chart-own)
- Competitor 1: var(--chart-comp-1)
- Competitor 2: var(--chart-comp-2)
- Competitor 3: var(--chart-comp-3)
- Competitor 4: var(--chart-comp-4)
These colors MUST be consistent across every chart and visualization.

Bar charts:
- border-radius: 4px on top corners only
- bar width: 60% of available space (not too thin, not touching)
- NO bar border/outline

Radar chart (messaging/tone):
- stroke width: 2px for polygon outline
- fill opacity: 0.08 (barely tinted — the lines carry the information)
- dot size: 4px on vertices
- grid: concentric pentagons in var(--border-subtle)
```

---

## Specific Page Guidelines

### Landing Page

```
Mood: Calm, confident, inviting. Like opening Perplexity for the first time.

Hero:
- Large heading: "Competitive Intelligence,\nAutomated." (line break intentional)
  Font: DM Sans 600, 36px on desktop / 28px on mobile, --text-primary
  Letter-spacing: -0.03em
- Subheading below (16px gap):
  "Paste your URL and your competitors'. Get a complete strategic analysis in 60 seconds."
  Font: DM Sans 400, 16px, --text-secondary, max-width 480px
  line-height: 1.6
- 32px gap, then the input form

Input Form:
- Input fields: clean, minimal
  - height: 44px
  - border: 1px solid var(--border-default)
  - border-radius: var(--radius-sm)
  - padding: 0 14px
  - font: DM Sans 400, 14px
  - placeholder color: var(--text-tertiary)
  - focus: border-color var(--accent), outline none, subtle shadow ring (0 0 0 3px var(--accent-subtle))
- Labels above inputs: DM Sans 500, 13px, --text-primary, 6px gap to input
- Competitor URL group: 12px gap between each URL input
- "Add competitor" button: ghost style, small, with a + icon. DM Sans 400, 13px, --text-secondary
- Primary CTA: full width, 48px height, text "Analyze Competition →"

How It Works section:
- 96px above
- Section heading: DM Sans 600, 20px, "How it works"
- 4 steps in a horizontal row (stack vertically on mobile)
- Each step: number (DM Mono 500, 32px, --text-tertiary) + short title (14px 500) + description (13px 400 --text-secondary)
- NO icons, NO illustrations — numbers and text only. Cleaner.
- Subtle connecting line between steps on desktop (1px --border-subtle)

Overall: NO hero image, NO background gradient, NO decorative elements.
The form IS the hero. Get out of the user's way.
```

### Progress Screen

```
Mood: Patient, informative, trustworthy. Like watching a build pipeline complete.

Layout: centered, max-width 480px

Progress indicator:
- Vertical list of steps
- Each step: status icon (left) + step name (middle) + status text (right)
- Status icons:
  - Pending: hollow circle, 16px, stroke var(--text-tertiary)
  - Active: filled circle with subtle pulse animation, var(--accent)
  - Complete: filled circle with checkmark, var(--positive)
- Step name: DM Sans 400, 14px, --text-primary when active/complete, --text-tertiary when pending
- Connecting vertical line between steps: 1px solid var(--border-subtle), positioned under the icons
- Active step: the text is --text-primary, slight left border or font-weight bump

Pulse animation on active step:
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}
Subtle. 2s duration. Only on the status dot.

Fun fact card at the bottom:
- 32px below the progress list
- bg: var(--bg-secondary), border-radius: var(--radius-md), padding: 16px 20px
- "💡" emoji + fact text in DM Sans 400, 13px, --text-secondary
- Fade transition between facts (every 5 seconds)
- NO border on this card — just the background tint
```

### Dashboard

```
Mood: A senior analyst's well-organized report. Dense but navigable.

Header bar:
- height: 56px
- sticky top
- background: var(--bg-primary) with backdrop-filter: blur(12px) and slight transparency (rgba with 0.85 alpha)
- border-bottom: 1px solid var(--border-subtle)
- Left: "←" back link (ghost button) + "yourcompany.com vs 3 competitors"
- Right: date stamp (--text-tertiary) + "Export PDF" button (secondary style)
- Keep compact — this is chrome, not content

Tab bar:
- directly below header, also sticky (top: 56px)
- same background treatment as header
- tabs: Overview, Pricing, Features, Messaging, Tech, SEO, Battle Cards, SWOT
- see Tabs component pattern above

Content area:
- padding-top: 32px (below tab bar)
- each tab's content starts with a brief context sentence in --text-secondary, 14px, max-width 600px
  Example: "Pricing models and tier comparisons across all analyzed companies."
  This grounds the user before they dive into data.
- 24px gap, then the data content

Company cards (Overview tab):
- Grid layout, one card per company
- User's company card: 2px left border in --accent
- Each card shows:
  - Favicon (20px, rounded square) + company name (16px 500) + domain in --text-tertiary (13px)
  - Tagline (14px 400, --text-secondary, max 2 lines, ellipsis overflow)
  - 16px gap
  - 3-4 stat pills in a flex row:
    "42 features" | "Freemium" | "Positive" | "Minimal"
    Use badge/pill component with appropriate semantic colors

AI-generated sections (Competitive Brief, Battle Cards, SWOT):
- Distinguish AI content with a subtle left border: 2px solid var(--accent-subtle)
- Small "AI-generated" label: DM Sans 500, 11px, uppercase, --text-tertiary, with a sparkle icon ✦
- Content inside: normal typography, no italic, no special formatting
- This is NOT about being flashy with AI branding — it's a quiet signal of provenance
```

---

## Interaction & Motion

**Keep animations functional, not decorative.**

```css
/* Standard transition for interactive elements */
--transition-fast: 150ms ease;
--transition-default: 200ms ease;
--transition-slow: 300ms ease;
```

**What gets animated:**
- Button hover: background color, 150ms
- Tab active state: border-color, 150ms
- Card hover (clickable cards only): box-shadow, 200ms
- Tooltips: opacity + translateY(4px → 0), 150ms
- Tab content switch: opacity fade, 200ms
- Progress step completion: checkmark scale-in, 300ms with slight overshoot (cubic-bezier(0.34, 1.56, 0.64, 1))

**What does NOT get animated:**
- Page loads (no entrance animations on the dashboard — data should appear instantly)
- Scroll-triggered effects (no parallax, no reveal-on-scroll)
- Chart rendering (Recharts handles its own animations — use their defaults, duration 300ms)
- Color changes on data elements

**Loading States:**
- Skeleton loaders: `--bg-tertiary` background with a subtle shimmer animation
  - Shimmer: linear-gradient moving left to right, 1.5s, infinite
  - Skeleton shapes match the content they replace (rectangle for text, circle for avatars, bar for charts)
- NEVER use spinners. Skeletons are more informative and feel faster.
- Loading text: "Analyzing..." in --text-tertiary, paired with skeleton. No exclamation marks.

---

## Iconography

**Use Lucide React icons exclusively.** Already in the dependencies.

```
Rules:
- Size: 16px for inline icons, 20px for standalone icons
- Stroke width: 1.5px (slightly thinner than default — more refined)
- Color: inherits from parent text color (currentColor)
- NEVER use filled icons — stroke only
- NEVER use icons as decoration — every icon must convey meaning
- NEVER use more than 1 icon per label/heading
```

**Specific icon mappings:**
```
Back navigation:    ArrowLeft
Export/Download:    Download
Add competitor:     Plus
Remove competitor:  X
Completed step:     Check
External link:      ArrowUpRight
Features:           Layers
Pricing:            CreditCard
Tech stack:         Code
Messaging:          MessageSquare
SEO:                Search
Battle cards:       Swords
SWOT:               Grid2X2
AI generated:       Sparkles
```

---

## Responsive Breakpoints

```css
/* Mobile first — base styles are mobile */
/* sm: 640px  — landscape phones */
/* md: 768px  — tablets */
/* lg: 1024px — small desktops */
/* xl: 1280px — standard desktops */

/* Use Tailwind breakpoints: sm:, md:, lg:, xl: */
```

**Key responsive behaviors:**

- Landing page: single column throughout. Input form is full-width. Steps stack vertically on mobile.
- Dashboard header: on mobile, hide the date stamp. "Export PDF" becomes an icon-only button.
- Dashboard tabs: horizontally scrollable on mobile with overflow-x-auto and no scrollbar (scrollbar-width: none).
- Company cards: 1 column on mobile, 2 on tablet, 4 on desktop (auto-fill grid).
- Charts: always full-width. On mobile, radar charts get a min-height of 280px.
- Tables: horizontally scrollable on mobile. First column (company name) is sticky with a subtle right shadow.
- Battle cards and SWOT cards: single column on mobile, 2-column grid on desktop.

---

## Do NOT Do These Things

These are common AI-generated UI patterns that make the product look generic and cheap:

1. **No gradient backgrounds.** Not on the page, not on cards, not on buttons. Flat colors only.
2. **No colored section backgrounds.** Don't alternate white/gray sections. Use spacing to separate sections, not background color changes.
3. **No hero illustrations or abstract SVG blobs.** The product sells itself through the interface.
4. **No "glass morphism" or heavy blur effects.** Exception: the sticky header gets a subtle backdrop-blur — that's it.
5. **No rounded-full buttons.** Use border-radius 6px. Pill-shaped buttons look like a template.
6. **No emoji in headings.** Emoji is allowed only in the progress screen fun-fact card. Everywhere else, use Lucide icons or nothing.
7. **No drop shadow stacking.** Cards get ONE shadow level (--shadow-sm). Never combine multiple shadows.
8. **No purple.** No purple gradients, no purple accents, no purple anything. It's the most overused AI-product color.
9. **No animated gradients on buttons.** The primary button is a flat solid color. Period.
10. **No "powered by AI" badges, sparkle animations, or robot imagery.** The AI label is a quiet 11px text. The product's intelligence speaks through its output quality, not its branding.
11. **No border-radius larger than 14px on any element** except badges/pills (which are fully rounded). Large radius on cards and containers looks juvenile.
12. **No more than 2 font weights on a single card.** Stick to 400 and 500. Use 600 only for page-level headings.
13. **No centered body text.** Left-align everything except the landing page hero heading and subheading. Centered body text is harder to scan.

---

## Quick Reference — Tailwind Class Mapping

For convenience, here's how the design tokens map to Tailwind utilities. Use these consistently:

```
Background:      bg-[#FAFAF9]  bg-[#F5F5F3]  bg-white
Text:            text-[#1A1A18]  text-[#6B6B63]  text-[#9C9C93]
Accent:          bg-[#2A7C6F]  text-[#2A7C6F]  hover:bg-[#236B60]
Border:          border-[#E8E8E3]  border-[#D4D4CD]
Font:            font-['DM_Sans']  font-mono (for DM Mono)
Radius:          rounded-md (6px)  rounded-[10px]  rounded-[14px]
Shadow:          shadow-sm  shadow-md
Spacing:         p-6 (24px)  gap-4 (16px)  mt-12 (48px)  mt-16 (64px)
```

Prefer defining CSS variables and using them via Tailwind's arbitrary value syntax so the design stays consistent and changeable from one place.
