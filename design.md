# Design System Specification: The Monochromatic Executive

## 1. Overview & Creative North Star
**The Creative North Star: "The Architectural Curator"**
This design system rejects the cluttered, blue-heavy aesthetic of traditional finance software. Instead, it adopts the language of high-end editorial archives and architectural blueprints. It is designed to feel like a bespoke digital atelier for Private Equity professionals—authoritative, quiet, and profoundly precise.

The system moves beyond "standard" UI by leveraging **Intentional Asymmetry** and **Tonal Depth**. By stripping away color, we force the user’s eye to focus on layout, typography, and density. This is not a "flat" design; it is a multi-layered environment where "Surface" tiers create a sense of physical importance and "Ambient Elevation" suggests a UI that breathes.

---

## 2. Colors & Surface Logic
The palette is strictly monochromatic, utilizing a sophisticated range of grays to denote hierarchy without the distraction of hue.

### The "No-Line" Rule
**Explicit Instruction:** Do not use 1px solid borders to section off major areas of the interface. Boundaries must be defined solely through background color shifts. A `surface-container-low` section sitting on a `surface` background provides enough contrast for the eye to perceive a boundary without the "boxed-in" feeling of a grid.

### Surface Hierarchy & Nesting
Treat the UI as a series of stacked premium paper stocks.
- **Base Layer:** `surface` (#faf8ff) – The expansive canvas.
- **Sectioning:** `surface-container-low` (#f2f3ff) – Large content areas.
- **Actionable Cards:** `surface-container-lowest` (#ffffff) – Used to "pop" primary data cards off a low-contrast background.
- **Depth Nesting:** Use `surface-container-high` (#e2e7ff) for nested utility panels within a card to create an "inset" feel.

### The "Glass & Gradient" Rule
To prevent the grayscale from feeling "dead," use **Glassmorphism** for floating elements (like the navigation capsule).
- **Token Application:** Apply `surface_variant` at 60% opacity with a 20px `backdrop-blur`.
- **Signature Textures:** For primary CTAs, use a subtle radial gradient from `primary` (#000000) to `primary_container` (#3b3b3b) to provide a soft "sheen" that mimics high-end polycarbonate.

---

## 3. Typography
The system utilizes a dual-font approach to balance editorial authority with high-density utility.

* **Display & Headlines (Manrope):** Chosen for its geometric precision and wide apertures. Use `display-lg` (3.5rem) for portfolio totals and `headline-md` (1.75rem) for entity names. This conveys a sense of "The Digital Curator."
* **Body & UI (Inter):** The workhorse. Inter’s high x-height ensures that even at `body-sm` (0.75rem), complex cap-table data remains legible.
* **The Power of Contrast:** Create hierarchy by pairing a `headline-sm` title in heavy weight (700) with a `label-md` subtitle in `on_surface_variant` (#474747).

---

## 4. Elevation & Depth
Hierarchy is conveyed through **Tonal Layering** rather than structural scaffolding.

### The Layering Principle
Avoid shadows on static elements. Instead, place a `surface-container-lowest` card on a `surface-container-low` section. The minute shift from #ffffff to #f2f3ff creates a "soft lift" that feels architectural.

### Ambient Shadows
When an element must "float" (e.g., the Navigation Capsule or a Modal):
- **Spec:** Blur: 40px | Spread: -4px | Opacity: 6% | Color: `on_surface` (#131b2e).
- **Effect:** The shadow should feel like a soft glow of light being blocked, not a harsh drop-shadow.

### The "Ghost Border" Fallback
If contrast ratios or accessibility require a border, use the **Ghost Border**:
- **Token:** `outline_variant` (#c6c6c6) at **15% opacity**.
- **Rule:** Never use 100% opaque borders for interior card elements.

---

## 5. Components

### Navigation: The Capsule Bar
* **Shape:** Pill-shaped (`rounded-full`).
* **Style:** `surface_container_low` at 80% opacity + `backdrop-blur`.
* **Position:** Top-center, floating 2.25rem (`spacing-10`) from the top edge.
* **Interactions:** Icons use `on_surface_variant`. Active states use a `primary` (#000000) circular background with `on_primary` icons.

### Buttons
* **Primary:** Pill-shaped, `primary` (#000000) fill, `on_primary` (#e2e2e2) text.
* **Secondary:** Pill-shaped, `outline` (#777777) at 20% opacity. No fill.
* **Interaction:** On hover, primary buttons scale 2% (`scale-102`) and increase shadow diffusion.

### Data Cards & Lists
* **The Divider Ban:** Strictly forbid 1px horizontal dividers between list items. Use `spacing-4` (0.9rem) of vertical white space or alternating tonal shifts (zebra-striping) using `surface-container-low`.
* **Radii:** All cards must use `md` (1.5rem) or `lg` (2rem) corner radii to soften the high-density data.

### Gamification: Profile Strength Bars
* **Style:** Ultra-thin (4px height) tracks using `surface-container-highest`.
* **Progress:** A solid `primary` (#000000) fill. For "Elite" status, apply a subtle shimmer animation to the bar.

### Input Fields
* **Visuals:** Forgo the "box" look. Use a `surface-container-low` fill with a `sm` (0.5rem) radius.
* **Focus:** Transition the background to `surface-container-lowest` and add a 1px `primary` Ghost Border (20% opacity).

---

## 6. Do’s and Don’ts

### Do
* **Do** use extreme white space (`spacing-16` to `spacing-24`) between major content groups to allow the "monochrome" to feel intentional, not cramped.
* **Do** use `letter-spacing: -0.02em` on all Headlines to create a "tight," premium editorial look.
* **Do** overlap elements (e.g., a pill-tag partially overlapping a card edge) to break the "standard grid" feel.

### Don't
* **Don’t** use pure #000000 for body text; use `on_surface` (#131b2e) to keep the reading experience soft. Save pure black for primary actions.
* **Don’t** use traditional "Success Green" or "Warning Yellow" unless absolutely critical for legal/risk. Use tonal intensity (e.g., a thicker stroke or a dark gray fill) to denote state changes.
* **Don’t** use sharp 90-degree corners. This system is defined by its "High Roundedness" to contrast the "Hard Science" of Private Equity.