# Documentation Review — Presentation System

> Generated: 2026-04-13
> Refreshed: 2026-06-04 for public portfolio accuracy
> Scope: repository root

---

## Executive Summary

| Area | Status | Severity |
|------|--------|----------|
| README accuracy | Resolved in current README | — |
| Architecture diagram | Present in this review | — |
| Data flow diagram | Present in current README | — |
| Key interface docs | Partial (good in-source) | Medium |
| How-to: add layout family | Present (Section 4.1) | — |
| How-to: add theme | Present (Section 4.2) | — |
| How-to: add content deck | Present (Section 4.3) | — |
| Known issues / tech debt | Present (Section 6) | — |
| Storybook autodocs | Setup correct; no hardcoded README story count | — |
| `mergeDeckContent` cascade algorithm | Documented (Section 5) + unit-tested | Medium |
| Transcription `as any` casts | ✅ Resolved (DEBT-001) — 0 `any`, unit-tested | — |
| `Particles type="future"` bug | ✅ Resolved (BUG-001) — valid variant | — |
| `border` on Theme interface | Missing field | Medium |
| Zod / `validateDeckManifest` usage | ✅ Resolved (DEBT-002) — wired + dead code removed | — |

---

## Section 1 — README Accuracy

### Inaccuracies Found

| Item | README says | Actual |
|------|-------------|--------|
| React version | Resolved | `package.json` and README both declare React 19 |
| Entry file extension | Resolved | README references `src/App.tsx` |
| Layout ID list in `register-all.ts` | Lists "process-cycle" under Sprint | Correct, but Sprint family also contains `CircularRingCycle` and `Figure8Cycle` sub-components — not independent layouts |
| `stat-cards-manifest` | Not mentioned | Is a distinct registered layout ID resolved automatically by `LayoutRenderer` |
| Storybook story count | Resolved | README does not hardcode a story count; CI builds Storybook |
| Content packs | Accurate | `content-registry.ts` registers 6 migrated content packs: `current`, `genai`, `engineering`, `onboarding`, `verge-pop`, `studio` |
| `main.jsx` | Resolved | Entry file is `main.tsx` and README does not reference `main.jsx` |
| Zod dependency | Resolved | Zod soft validation is called by `content-registry.ts` at registration/build time |

---

## Section 2 — Generated Architecture Documentation

### 2.1 Architecture Section for README

Paste this into `README.md` replacing the current Architecture section:

```markdown
## Architecture

### Layer Overview

| Layer | File(s) | Responsibility |
|-------|---------|---------------|
| **Shell** | `src/App.tsx` | Deck factory, state, context providers, side-panel |
| **Layout Registry** | `src/layouts/registry.ts` | O(1) Map-based plugin system; 39 IDs across 8 families |
| **Layout Renderer** | `src/layouts/LayoutRenderer.tsx` | Resolves layout string → component; stat-cards multi-variant routing |
| **Transcription** | `src/transcription.ts` | Cross-family content normalisation (e.g. `adv-future` → `h-strip`) |
| **Content Registry** | `src/content/content-registry.ts` | Runtime content-pack swapping; `CONTENT_PACKS` + `DECK_STRUCTURES` maps |
| **Merge Utility** | `src/content/merge-deck-content.ts` | Cascading match algorithm — merges structure skeleton with text content |
| **Tokens** | `src/tokens/themes.ts`, `style-modes.ts`, `palette.ts` | 16 themes × 4 style modes orthogonal matrix; per-slide color resolution |
| **Contexts** | `src/components/context/` | `ThemeContext`, `ChromeContext` — consumed by all layout components |

### System Architecture Diagram

```mermaid
graph TD
    subgraph Shell["Shell Layer — App.tsx"]
        App["App State\n(deck, theme, styleMode,\ncontentId, slideIndex)"]
        CP["ControlPanel\nDECK / THEME / STYLE /\nRENDER AS / EFFECTS / BG"]
    end

    subgraph Registry["Registry Layer"]
        LR["LayoutRegistry\nMap&lt;id, Component&gt;"]
        RA["register-all.ts\n(side-effect import)"]
        CR["content-registry.ts\nCONTENT_PACKS + DECK_STRUCTURES"]
    end

    subgraph Content["Content Layer"]
        STR["structure.js\n(layout, order, colors)"]
        JSON["content.json\n(text fields)"]
        MERGE["mergeDeckContent()\n5-step cascade match"]
        DECK["deck.js (legacy)\nPre-merged export"]
    end

    subgraph Tokens["Token Layer"]
        TH["themes.ts\n16 Theme objects"]
        SM["style-modes.ts\n4 StyleMode objects"]
        PAL["palette.ts\nresolveTopicColors()"]
    end

    subgraph Render["Render Layer"]
        LRend["LayoutRenderer\nresolveLayoutKey()"]
        COMP["Layout Component\n(tsx file per family)"]
        VP["usePresentationViewport\nresponsive tokens"]
    end

    App -->|"import side-effect"| RA
    RA --> LR
    App -->|"selectedDeckKey + contentId"| CR
    CR --> STR
    CR --> JSON
    STR --> MERGE
    JSON --> MERGE
    MERGE -->|"MergedDeck"| App
    DECK -->|"legacy decks"| App
    App -->|"topics array"| PAL
    TH --> PAL
    PAL -->|"topic + color"| App
    App -->|"ThemeContext\nChromeContext"| Render
    App -->|"layout + slide + themeId"| LRend
    LRend --> LR
    LR --> COMP
    SM -->|"ChromeContext"| COMP
    VP -->|"viewport tokens"| COMP
    CP -.->|"state updates"| App
```

### Data Flow: Deck to Rendered Slide

```mermaid
sequenceDiagram
    participant U as User selects deck
    participant A as App.tsx
    participant CR as content-registry
    participant M as mergeDeckContent
    participant PAL as palette.ts
    participant TR as transcription.ts
    participant LR as LayoutRenderer
    participant C as Layout Component

    U->>A: selectDeck(deckKey)
    A->>CR: buildDeckFromContent(deckKey, contentId)
    CR->>M: mergeDeckContent(structure, content)
    M-->>A: MergedDeck { slides, deckMeta }
    A->>PAL: resolveTopicColors(slides, theme)
    PAL-->>A: slides with color/colorLight/colorGlow

    U->>A: selectSlide(index)
    A->>TR: transcribeTopic(slide, activeFamily)
    TR-->>A: normalised slide for target family
    A->>LR: <LayoutRenderer layout=... slide=... themeId=... />
    LR->>LR: resolveLayoutKey(layout, slide)
    LR->>C: <Component topic={slide} themeId={...} />
    C-->>U: Rendered slide
```
```

### 2.2 Full Architecture Description

**Shell Layer (`App.tsx`)**
The application shell owns all state: active deck key, slide index, theme ID, style mode ID, active content pack, and background/effects toggles. It provides `ThemeContext` and `ChromeContext` to the component tree. On startup it imports `register-all.ts` as a side effect — this populates the layout registry before any slide is rendered.

**Registry Layer**
`layoutRegistry` is a singleton `Map<string, LayoutComponent>` with `LayoutFeatures` metadata per entry. Each layout family has a `register.ts` file that calls `layoutRegistry.register(id, Component, features)`. `register-all.ts` re-exports all eight family registration files as side effects. The registry uses O(1) Map lookups and throws a descriptive error listing all registered IDs if an unknown layout is requested.

`LayoutRenderer` adds a thin resolution layer: for `stat-cards` it checks whether the slide has manifest-only fields (`results`, `leadershipPoints`, `enablement`, `thesis`) and routes to the `stat-cards-manifest` variant if so.

**Content Layer**
Each migrated deck consists of two files:
- `structure.js` — layout skeleton: slide `id`, `order`, `layout`, `role`, `color` triplet, `num`, `icon`
- `content.json` — text-only: `deck` (brand/title/stats) + `slides` (keyed by slide ID)

`mergeDeckContent()` combines them via a 5-step cascading match (see Section 5). `content-registry.ts` registers all 6 content packs and 6 structure entries, enabling runtime swapping.

**Token Layer**
Themes and style modes form an orthogonal matrix: any of 16 themes can be combined with any of 4 style modes. `palette.ts` builds a 6-color rotation from each theme's semantic tokens (`accent`, `gradient[0]`, `gradient[1]`, `success`, `warning`, `danger`) and assigns them to slides by index.

---

## Section 3 — Key Interfaces Quick Reference

### `Theme` (`src/tokens/themes.ts`)

```typescript
interface Theme {
  readonly id: string;           // e.g. "midnight-teal"
  readonly name: string;         // Display name
  readonly vibe: string;         // Short descriptor e.g. "Current Default"
  readonly fontDisplay: string;  // CSS font-family for headings
  readonly fontBody: string;     // CSS font-family for body text
  // Background surfaces
  readonly bg: string;           // Page background
  readonly bgCard: string;       // Card/panel background
  readonly bgDeep: string;       // Deeply nested surface
  readonly surfaceElevated: string; // Floating elevated surface
  // Text
  readonly text: string;         // Primary text
  readonly textMuted: string;    // Secondary text
  readonly textDim: string;      // Tertiary / disabled text
  // Accent
  readonly accent: string;       // Primary accent colour
  readonly accentGlow: string;   // rgba glow for the accent
  readonly gradient: readonly [string, string]; // Two-stop gradient
  // Semantic
  readonly success: string;
  readonly danger: string;
  readonly warning: string;
  // Optional
  readonly fontsUrl?: string;    // Google Fonts URL (injected at runtime)
}
```

> **Known gap:** `border` is used in some layout components (e.g. inline `border: \`${C.cardBorderWidth}px solid ...\``) but there is no `border` property on `Theme`. Border color is always derived from `topic.color` with an alpha suffix. This is correct behaviour but not documented.

### `StyleMode` (`src/tokens/style-modes.ts`)

```typescript
interface StyleMode {
  readonly id: StyleModeId;           // "default" | "brutalist" | "editorial" | "pop"
  readonly name: string;
  readonly vibe: string;
  // Geometry
  readonly cardRadius: number;        // px — outer card corner radius
  readonly innerRadius: number;       // px — inner card corner radius
  readonly tileRadius: number;        // px — landing tile corner radius
  readonly pillRadius: number;        // px — pill/tag corner radius
  readonly tagRadius: number;         // px — tag corner radius
  // Borders & accents
  readonly cardBorderWidth: number;   // px
  readonly accentBarHeight: number;   // px — coloured top/left accent bar
  readonly sectionGap: number;        // px — vertical gap between sections
  // Visual effects
  readonly useGlow: boolean;          // Enable box-shadow glow
  readonly useSoftShadow: boolean;    // Enable subtle drop shadow
  // Typography
  readonly headingWeight: number;     // CSS font-weight for headings
  readonly headingTransform: "none" | "uppercase";
  readonly labelTracking: number;     // letter-spacing in px
}
```

### `LayoutProps` (`src/layouts/registry.ts`)

```typescript
interface LayoutProps {
  slide: Record<string, any>;   // The merged slide data (title, cards, colors, etc.)
  themeId: string;              // Active theme ID
  [key: string]: any;           // Extended props: onBack, nodes, etc.
}
```

> **Note:** Individual layout components use a local `topic` prop alias (passed as `<Component topic={slide} ...>` by LayoutRenderer). The `slide` / `topic` naming inconsistency is a legacy artefact.

### `LayoutFeatures` (`src/layouts/registry.ts`)

```typescript
interface LayoutFeatures {
  renderAs: boolean;    // Show "Render As" family picker in ControlPanel
  effects: boolean;     // Show "Effects" section (comet, intro sequence)
  background: boolean;  // Show "Background" section (hero image toggle + URL)
}
```

### `DeckStructure` (`src/content/merge-deck-content.ts`)

```typescript
interface DeckStructure {
  readonly themeId: string;
  readonly introStatColors?: readonly string[];  // Override palette for intro stats
  readonly sprintNodes: readonly SprintNode[];   // Sprint cycle visualisation nodes
  readonly shellSlides: readonly SlideStructure[]; // Non-content slides (cover, nav)
  readonly contentSlides: readonly SlideStructure[]; // Topic slides
}

interface SlideStructure {
  readonly id: string;       // Unique slide identifier — used as content match key
  readonly order: number;    // Sort order across all slides
  readonly layout: string;   // Layout ID (must be registered)
  readonly role?: SlideRole; // Semantic role for cross-deck matching
  readonly label?: string;   // Fallback title if no content matched
  readonly num?: string;     // Display number e.g. "01"
  readonly optional?: boolean;
  readonly color?: string;   // Hex accent colour
  readonly colorLight?: string;
  readonly colorGlow?: string; // rgba glow
  readonly icon?: string;    // Unicode icon
}
```

### `MergedDeck` (`src/content/merge-deck-content.ts`)

```typescript
interface MergedDeck {
  readonly themeId: string;
  readonly sprintNodes: readonly SprintNode[];
  readonly slides: readonly MergedSlide[];        // All slides sorted by order
  readonly contentSlides: readonly MergedSlide[]; // Content slides only, sorted
  readonly deckMeta: DeckContent["deck"];         // brandLine, title, tagline, introStats
  readonly matchStats: Record<MatchMethod, number>; // "id" | "role" | "layout" | "positional" | "none"
}
```

### `DeckContent` (`src/content/content-types.ts`)

```typescript
interface DeckContent {
  readonly deck: {
    readonly brandLine: string;
    readonly title: string;
    readonly titleAccent: string;
    readonly tagline: string;
    readonly introBrandLine?: string;
    readonly introTitle: string;
    readonly introSubtitle: string;
    readonly introStats: readonly { val: string; lbl: string }[];
    readonly stats: readonly { val: string; lbl: string }[];
  };
  readonly slides: SlideContentMap; // { [slideId]: layout-specific content }
}
```

### `PresentationViewport` (`src/components/hooks/usePresentationViewport.ts`)

```typescript
interface PresentationViewport {
  width: number; height: number;
  isPhone: boolean;      // < 720px
  isCompact: boolean;    // isPhone || width < 1100 || height < 820
  pagePaddingX: number;  // 16 | 24 | 48
  pagePaddingTop: number;
  pagePaddingBottom: number;
  titleSize: number;     // 30 | 36 | 42
  heroTitleSize: number; // 32 | 38 | 44
  sectionTitleSize: number; // 26 | 30 | 32
  bodySize: number;      // 13 | 14 | 15
  subtitleSize: number;  // 14 | 16
  cardGap: number;       // 12 | 16 | 20
  tileMinHeight: number; // 220 | 260 | 300
  overlayScroll: "auto" | "hidden";
}
```

---

## Section 4 — How-To Guides

### 4.1 How to Add a New Layout Family

A layout family is a named group of layout components sharing a common prefix, visual language, and feature set. The advocacy family (`adv-*`) is the reference implementation.

**Step 1 — Create the directory**

```
src/layouts/my-family/
  MyFamilyLayout.tsx        # one file per layout
  MyFamilyOtherLayout.tsx
  register.ts               # side-effect registration
```

**Step 2 — Author a layout component**

```tsx
// src/layouts/my-family/MyFamilyLayout.tsx
import { useState, useEffect } from "react";
import { useTheme } from "../../components/hooks/useTheme.ts";
import { useChrome } from "../../components/hooks/useChrome.ts";
import { usePresentationViewport } from "../../components/hooks/usePresentationViewport.ts";
import BackBtn from "../../components/navigation/BackBtn.tsx";

interface Topic {
  id: string;
  title: string;
  subtitle?: string;
  color: string;
  colorLight?: string;
  colorGlow?: string;
  // ...layout-specific fields
  [key: string]: unknown;
}

interface LayoutProps {
  topic: Topic;
  onBack: () => void;
}

export function MyFamilyLayout({ topic, onBack }: LayoutProps) {
  const T = useTheme();         // Theme tokens
  const C = useChrome();        // StyleMode tokens
  const viewport = usePresentationViewport(); // Responsive tokens
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setEntered(true), 60);
    return () => clearTimeout(t);
  }, []);

  return (
    <div style={{
      position: "relative",
      minHeight: "100dvh",
      background: T.bg,
      overflowY: viewport.overlayScroll,
    }}>
      <div style={{
        maxWidth: 960,
        margin: "0 auto",
        padding: `${viewport.pagePaddingTop}px ${viewport.pagePaddingX}px ${viewport.pagePaddingBottom}px`,
      }}>
        <BackBtn onClick={onBack} />
        {/* Layout content */}
        <h1 style={{
          fontFamily: T.fontDisplay,
          fontSize: viewport.titleSize,
          fontWeight: C.headingWeight,
          color: T.text,
        }}>
          {topic.title}
        </h1>
      </div>
    </div>
  );
}
```

**Step 3 — Create the registration file**

```ts
// src/layouts/my-family/register.ts
import { layoutRegistry } from "../registry.ts";
import { MyFamilyLayout } from "./MyFamilyLayout.tsx";
import { MyFamilyOtherLayout } from "./MyFamilyOtherLayout.tsx";

// Choose which ControlPanel features apply to this family
const MY_FEATURES = { renderAs: false, effects: true, background: false };

layoutRegistry.register("mf-primary", MyFamilyLayout, MY_FEATURES);
layoutRegistry.register("mf-other", MyFamilyOtherLayout, MY_FEATURES);
```

**Step 4 — Add to register-all.ts**

```ts
// src/layouts/register-all.ts — append this line
import "./my-family/register.ts";
```

**Step 5 — Add layout IDs to transcription sets (if transcribable)**

If slides in this family should appear in the "Render As" picker, add the IDs to `transcription.ts`:

```ts
// src/transcription.ts
export const MY_LAYOUTS = new Set(["mf-primary", "mf-other"]);
```

Then add `transcribeToMyFamily()` handling in the `transcribeTopic` switch.

**Step 6 — Register layouts in LAYOUT_COMPAT (for content swapping)**

If these layouts share a data shape with existing ones, add them to `LAYOUT_COMPAT` in `merge-deck-content.ts`:

```ts
const LAYOUT_COMPAT: Record<string, readonly string[]> = {
  "two-col": [..., "mf-other"],    // if mf-other consumes two-col data shape
  "stat-cards": [..., "mf-primary"],
};
```

**Step 7 — Add Storybook stories**

Create `src/layouts/my-family/MyFamilyLayout.stories.jsx` following the pattern in other family story files.

---

### 4.2 How to Add a New Theme

**Step 1 — Add theme ID to `ThemeId` union**

```ts
// src/tokens/themes.ts
export type ThemeId =
  | "midnight-teal" | ... | "linear"
  | "my-new-theme";          // ← add here
```

**Step 2 — Add theme object to `BASE_THEMES` array**

```ts
const BASE_THEMES: readonly Omit<Theme, "fontsUrl">[] = [
  // ... existing themes ...
  {
    id: "my-new-theme",
    name: "My New Theme",
    vibe: "Short descriptor",
    fontDisplay: "'Some Font',sans-serif",
    fontBody: "'Another Font',sans-serif",
    bg: "#0A0A0A",         // Page background
    bgCard: "#141414",     // Card surface
    bgDeep: "#1A1A1A",     // Deep nested surface
    text: "#F0F0F0",       // Primary text
    textMuted: "#A0A0A0",  // Secondary text
    textDim: "#606060",    // Tertiary text
    accent: "#FF6B00",     // Primary accent
    accentGlow: "rgba(255,107,0,0.25)",
    gradient: ["#FF6B00", "#FFCC00"],
    success: "#22C55E",
    danger: "#EF4444",
    warning: "#FBBF24",
    surfaceElevated: "#080808",
  },
];
```

**Step 3 — Add Google Fonts URL**

```ts
// src/tokens/themes.ts — THEME_FONT_URLS map
export const THEME_FONT_URLS: Record<ThemeId, string> = {
  // ... existing entries ...
  "my-new-theme": "https://fonts.googleapis.com/css2?family=Some+Font:wght@600;700&display=swap",
};
```

**Step 4 — Add font to `THEME_SELECTOR_FONTS_URL` (optional)**

If you want the display font to appear in the theme picker preview panel, add it to the combined `THEME_SELECTOR_FONTS_URL` string.

**Step 5 — The theme is automatically available**

`THEMES` and `THEMES_BY_ID` are derived from `BASE_THEMES` at module load time. No further registration is needed. The ControlPanel theme picker reads from `THEMES`.

---

### 4.3 How to Add a New Content Deck

A content deck consists of a structure file (layout skeleton), a content file (text data), and a `deck.js` file that merges them. The content registry enables content swapping, and `src/decks.ts` puts the deck in the deck picker.

**Step 1 — Create the deck directory**

```
src/content/my-deck/
  structure.js       # Layout skeleton
  content.json       # Text content
  deck.js            # Merges structure + content; needed for the deck picker
```

**Step 2 — Author `structure.js`**

```js
// src/content/my-deck/structure.js
export const structure = {
  themeId: "midnight-teal",    // Default theme for this deck

  introStatColors: ["#22D3EE", "#34D399", "#10B981", "#A78BFA"],

  sprintNodes: [],   // Empty if no sprint visualisation

  shellSlides: [],   // Cover/nav slides (usually empty for content decks)

  contentSlides: [
    {
      id: "overview",
      order: 1,
      role: "overview",          // Semantic role — drives cross-deck matching
      layout: "two-col",         // Must be a registered layout ID
      num: "01",
      icon: "◌",
      color: "#0891B2",
      colorLight: "#22D3EE",
      colorGlow: "rgba(8,145,178,0.3)",
    },
    {
      id: "results",
      order: 2,
      role: "evidence",
      layout: "stat-cards",
      num: "02",
      icon: "◉",
      color: "#10B981",
      colorLight: "#34D399",
      colorGlow: "rgba(16,185,129,0.3)",
    },
    // ... more slides
  ],
};
```

**Step 3 — Author `content.json`**

```json
{
  "deck": {
    "brandLine": "My Organisation",
    "title": "My Deck Title",
    "titleAccent": "Accent Word",
    "tagline": "A compelling tagline.",
    "introTitle": "Opening Title",
    "introSubtitle": "Opening subtitle.",
    "introStats": [
      { "val": "42%", "lbl": "Key metric" }
    ],
    "stats": [
      { "val": "100+", "lbl": "Clients" }
    ]
  },
  "slides": {
    "overview": {
      "title": "Slide Title",
      "subtitle": "Supporting subtitle",
      "heroPoints": ["Point 1", "Point 2"],
      "cards": [
        { "title": "Card Title", "body": "Card body text." }
      ]
    },
    "results": {
      "title": "Results",
      "subtitle": "What we achieved",
      "cards": [
        { "title": "Achievement", "body": "Description", "stat": "42%", "statLabel": "improvement" }
      ]
    }
  }
}
```

The card shape must match the layout's content interface. See `src/content/content-types.ts` for all per-layout interfaces.

**Step 4 — Register in `content-registry.ts`**

```ts
// src/content/content-registry.ts

// 1. Add import
import myDeckContent from "./my-deck/content.json";
import { structure as myDeckStructure } from "./my-deck/structure.js";

// 2. Add to CONTENT_PACKS (makeContentPack runs soft Zod validation)
export const CONTENT_PACKS: Record<string, ContentPack> = {
  // ... existing packs ...
  "my-deck": makeContentPack("my-deck", "My Deck Label", myDeckContent),
};

// 3. Add to DECK_STRUCTURES
export const DECK_STRUCTURES: Record<string, DeckStructureEntry> = {
  // ... existing entries ...
  "my-deck": {
    id: "my-deck",
    structure: myDeckStructure,
    defaultContentId: "my-deck",
    slideIds: myDeckStructure.contentSlides.map((s) => s.id),
  },
};
```

**Step 5 — Add `deck.js` and register the deck in `src/decks.ts`**

The deck picker lists the entries of `DECKS` in `src/decks.ts`. Registering in `DECK_STRUCTURES` alone does not add the deck to the picker.

```js
// src/content/my-deck/deck.js — same pattern as the existing decks
import { mergeDeckContent } from "../merge-deck-content.ts";
import { structure } from "./structure.js";
import content from "./content.json";

const merged = mergeDeckContent(structure, content);

export const themeId = merged.themeId;
export const sprintNodes = merged.sprintNodes;
export const slides = merged.slides;
export const contentSlides = merged.contentSlides;
export const deckMeta = merged.deckMeta;

export default slides;
```

```ts
// src/decks.ts
import * as myDeck from "./content/my-deck/deck.js";

const MY_DECK = createDeckPreset({
  id: "my-deck",
  themeId: myDeck.themeId,
  ...myDeck.deckMeta,
  topics: myDeck.contentSlides,
  sprintNodes: myDeck.sprintNodes,
});

export const DECKS: Record<string, DeckData> = {
  // ... existing decks ...
  "my-deck": MY_DECK,
};
```

**Step 6 — Update the docs**

Add the deck to the README "Content Decks" table, update the content-deck count in the docs, and run `npm run check:docs`. Also add a `<deck id label>` entry for the new deck to `docs/DECK-SHAPE-SPEC.md`, which maps every registered deck.

---

## Section 5 — `mergeDeckContent` Cascade Algorithm

The cascade operates once per content slide in `structure.contentSlides`. It consumes matched content items greedily (each content item is used at most once).

```
For each skeleton slide (in order):
  1. EXACT ID MATCH
     Look up content.slides[skeleton.id]
     Also check fallback?.slides[skeleton.id]
     → Use if found. Mark content ID as used.

  2. ROLE MATCH (if skeleton.role is set)
     Find first unused content slide where slide.role === skeleton.role
     → Use if found. Mark content ID as used.

  3. LAYOUT COMPAT MATCH
     Find skeleton's layout compatibility group via LAYOUT_COMPAT
     Find first unused content slide whose sourceLayout is in same group
     → Use if found. Mark content ID as used.

  4. POSITIONAL FALLBACK
     Take the first remaining unused content entry (preserves content order)
     → Use if found. Mark content ID as used.

  5. STRUCTURE-ONLY
     Show skeleton.label ?? skeleton.id as the title
     No content fields populated.
```

Match counts are exposed in `MergedDeck.matchStats` for UI diagnostics.

**Important:** Structure fields always override content fields when merging
(`{ ...contentSlide, ...skeleton }` — skeleton wins on key collision). This means `layout`, `id`, `order`, `color`, `icon`, and `num` from structure always take precedence.

---

## Section 6 — Known Issues and Technical Debt

### CRITICAL

#### BUG-001: `Particles type="future"` — RESOLVED

**Status:** ✅ Resolved. `"future"` is now a first-class `Particles` variant.
**Affected files (callers, now valid):**
- `src/layouts/engineering/ArchitectureSlide.tsx:42`
- `src/layouts/engineering/TechStackTimeline.tsx:43`
- `src/layouts/base/ProcessLanesLayout.tsx:62`
- `src/layouts/base/TwoColLayout.tsx:56`
- `src/layouts/base/HStripLayout.tsx:50`

**Resolution:** `Particles` (`src/components/animations/Particles.tsx`) now exposes `"future"` in its `type` union (`type?: "hurdles" | "human" | "sprint" | "future"`, line 57) and implements the variant end-to-end: a 45-particle "slow rising starfield" with a fade-in/hold/fade-out lifecycle (init at lines 86–101, animation branch at lines 134–156). All five callers pass a valid, type-checked variant — `tsc --noEmit` (with `no-explicit-any` at `error`) passes clean, so the silent-fallback regression no longer exists.

---

### HIGH

#### DEBT-001: Transcription layer — `as any` casts — RESOLVED

**Status:** ✅ Resolved. `src/transcription.ts` now contains **zero** `any`.
**File:** `src/transcription.ts`

**Resolution:** Introduced a `SlideItem` shape (optional fields for every key the transcription functions read, plus an index signature) and an `arr<T>(v: unknown): T[]` helper that coerces an `unknown` field to a typed array. Every `(topic.X as any[])` cast and `(c: any)` callback param was replaced with `arr(topic.X).map((c) => …)`, with `typeof` narrowing for the string-or-object item cases. The public API (`Topic` type, `transcribeTopic` signature, the layout-set consts) is unchanged, and behavior is pinned by `src/transcription.test.ts`. `@typescript-eslint/no-explicit-any` is now an **error** (see `eslint.config.js`), so regressions fail CI.

---

#### DEBT-002: Zod usage — RESOLVED

**Status:** ✅ Resolved. Zod is now wired into the runtime, and the dead code path was removed.
**File:** `src/patterns/decks/schema.ts`, `src/content/content-registry.ts`

**Resolution (a blend of Options B and C):**
- **Wired (Option B):** `content-registry.ts` calls `validateContentPack(id, raw)` for every one of the 6 content packs at registration time (soft validation — logs warnings, never throws), and `validateLayoutsExist(manifest, registry)` inside `buildDeckFromContent` to catch unregistered layout IDs at runtime. Zod earns its place in `dependencies`.
- **Removed (Option C):** the genuinely-dead pieces are gone — `validateDeckManifest()`, `DeckManifestSchema`, `SprintNodeSchema`, and the unused barrel (`src/patterns/decks/index.ts`) and `defaults.ts` were deleted. They validated a `DeckManifest` shape the app never constructs (it uses `DeckContent` + `DeckStructure`).

`src/patterns/decks/` now contains only `schema.ts` (live validators + `ContentPackDataSchema`) and `types.ts` (the `DeckManifest` type still consumed by `validateLayoutsExist`).

---

### MEDIUM

#### DEBT-003: `border` property used in layouts but not on `Theme` interface

**Severity:** Medium (documentation gap; not a bug)
**File:** `src/tokens/themes.ts`

**Description:** Several layout components use `border: \`${C.cardBorderWidth}px solid ${topic.color}24\`` — deriving border color from the slide's accent color with an alpha suffix rather than from a Theme token. The `Theme` interface has no `border` property. This is correct behaviour (borders are accent-derived, not theme-derived), but it is not documented. Developers authoring new layouts may expect to find a border color token on `Theme`.

**Resolution:** Add a JSDoc comment to the `Theme` interface explaining that borders are accent-derived. Optionally add a `borderSubtle` helper function to `palette.ts`.

---

#### DEBT-004: README says `App.v14.jsx`; file is `.tsx` — RESOLVED

**Severity:** Medium (documentation inaccuracy)
**Files:** `README.md`

**Description:** Earlier docs referenced `App.v14.jsx` and `main.jsx`. All entry files are TypeScript (`.tsx`/`.ts`).

**Resolution:** Current README references `src/App.tsx` — the shell is authored as "App.v14" internally (strangler-migration moniker) but the file on disk is `src/App.tsx`, and docs must cite the on-disk path (`scripts/check-doc-facts.mjs` now enforces this). Private assistant-context links were removed from the public README.

---

#### DEBT-005: React version inconsistency — RESOLVED

**Status:** ✅ Resolved. Docs and `package.json` now agree on React 19.

**Resolution:** `package.json` declares `react`/`react-dom` `^19.2.5`; current public docs state "React 19". The "No vitest" claim was corrected — Vitest runs unit tests (`npm test`) and is a required CI step.

---

### LOW

#### DEBT-006: `stat-cards-manifest` not documented externally

**Severity:** Low (internal detail; documentation gap)

**Description:** `LayoutRenderer` silently routes `stat-cards` to `stat-cards-manifest` when the slide has any of `results`, `leadershipPoints`, `enablement`, or `thesis`. This routing is invisible to anyone reading the layout registry list, which only shows `stat-cards`. New layout authors may register conflicting IDs.

**Resolution:** Add a note to `register-all.ts` comment block and `README.md` layout family table.

---

#### DEBT-007: Storybook story count likely stale

**Severity:** Low

**Description:** Earlier docs cited "60 stories". Current README avoids hardcoded story counts and CI verifies the Storybook build.

**Resolution:** Run `find src -name "*.stories.*" | wc -l` and update docs.

---

#### KNOWN-001: Leaked local Windows path in git history

**Severity:** Low (cosmetic — no secret exposed)

**Commit:** d76e418 (`feat: restyle Pages to ember/console design system`)

**Location:** Commit message body only (not in code or tracked files)

**Detail:** The commit message body references `C:/Users/tandf/source/tafreeman/tokens.css` as the canonical source of `public/brand/tokens.css`. This is a local machine path. It is not in any tracked file, only in git history, so it poses no operational risk. Rewriting history on a public repo would disrupt forks and CI; the recommendation is to leave it and note it here.

**Action required:** None. Close as acknowledged.

---

## Section 7 — Storybook Documentation Assessment

The Storybook setup (`tags: ["autodocs"]` and the `ThemeContext` + `ChromeContext` decorator, both in `.storybook/preview.jsx`; stories are loaded by `.storybook/main.js`) is correctly configured. However, the following gaps exist:

1. **No `argTypes` on most stories** — Component props are not described, so the autodocs "Controls" panel shows raw fields rather than documented props.
2. **No `parameters.docs.description.component`** on layout stories — The component-level description in autodocs is empty for most layout families.
3. **No dedicated page documenting the 16×4 theme/style matrix** — A storybook page showing all themes × all style modes would serve as a living visual regression baseline.
4. **No story testing layout → layout transcription** — The transcription layer has no visual test coverage.

---

## Section 8 — Items Requiring Human Input

The original generated review listed several decisions here. Current public status:

1. **BUG-001 (Particles `type="future"`):** Resolved.
2. **Zod wiring decision:** Resolved via soft runtime validation.
3. **React version intent:** Resolved — React 19 is the declared version.
4. **Transcription `as any` remediation:** Resolved.
5. **Storybook `argTypes`:** Still useful future polish; best done by component authors who know the intended field shapes.

6. **Missing layout IDs in `register-all.ts` comment:** The comment block lists "advocacy" and "advocacy-dense" without counting their layout IDs — needs a count audit against the actual registered IDs.

7. **`stat-cards-manifest` routing threshold:** The `MANIFEST_FIELDS` array in `LayoutRenderer.tsx` drives routing but has no documented rationale for which fields were chosen. This needs a comment explaining the intent.
