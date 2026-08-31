---
name: LolosCAT Focus
colors:
  surface: '#f8f9ff'
  surface-dim: '#cbdbf5'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e5eeff'
  surface-container-high: '#dce9ff'
  surface-container-highest: '#d3e4fe'
  on-surface: '#0b1c30'
  on-surface-variant: '#45464d'
  inverse-surface: '#213145'
  inverse-on-surface: '#eaf1ff'
  outline: '#76777d'
  outline-variant: '#c6c6cd'
  surface-tint: '#565e74'
  primary: '#000000'
  on-primary: '#ffffff'
  primary-container: '#131b2e'
  on-primary-container: '#7c839b'
  inverse-primary: '#bec6e0'
  secondary: '#5c5f61'
  on-secondary: '#ffffff'
  secondary-container: '#e0e3e5'
  on-secondary-container: '#626567'
  tertiary: '#000000'
  on-tertiary: '#ffffff'
  tertiary-container: '#251a00'
  on-tertiary-container: '#9b8047'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dae2fd'
  primary-fixed-dim: '#bec6e0'
  on-primary-fixed: '#131b2e'
  on-primary-fixed-variant: '#3f465c'
  secondary-fixed: '#e0e3e5'
  secondary-fixed-dim: '#c4c7c9'
  on-secondary-fixed: '#191c1e'
  on-secondary-fixed-variant: '#444749'
  tertiary-fixed: '#ffdf9d'
  tertiary-fixed-dim: '#e2c383'
  on-tertiary-fixed: '#251a00'
  on-tertiary-fixed-variant: '#594410'
  background: '#f8f9ff'
  on-background: '#0b1c30'
  surface-variant: '#d3e4fe'
  status-success: '#166534'
  status-danger: '#991B1B'
  status-warning: '#B45309'
  surface-border: '#E2E8F0'
  exam-uncertain: '#D97706'
typography:
  display-lg:
    fontFamily: IBM Plex Sans
    fontSize: 40px
    fontWeight: '700'
    lineHeight: 48px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: IBM Plex Sans
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  headline-sm:
    fontFamily: IBM Plex Sans
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: DM Sans
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: DM Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: DM Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  data-mono:
    fontFamily: JetBrains Mono
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
  timer-lg:
    fontFamily: JetBrains Mono
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: 0.05em
  label-caps:
    fontFamily: DM Sans
    fontSize: 12px
    fontWeight: '700'
    lineHeight: 16px
    letterSpacing: 0.05em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  unit: 4px
  container-padding: 24px
  gutter: 16px
  sidebar-width: 260px
  max-width-content: 1200px
---

## Brand & Style

The design system is engineered for a **Professional, Serious, and Study-oriented** environment. It moves away from the "AI-dashboard" aesthetic—avoiding glowing gradients, glassmorphism, and oversized decorative elements—in favor of a **Corporate Modern** style that prioritizes information density and cognitive focus.

The brand persona is that of a disciplined academic mentor: reliable, precise, and authoritative. It targets adult learners preparing for high-stakes civil service examinations (CPNS), where the UI must disappear to let the content (questions, regulations, and data) take center stage. 

Visual principles include:
- **High Information Density:** Optimized for desktop workflows, ensuring users can see question text, images, and navigation simultaneously.
- **Utilitarian Elegance:** Using 1px borders and subtle tonal shifts instead of heavy shadows to define structure.
- **Action-Oriented Hierarchy:** Every screen answer the question "What should I study next?" through clear labeling and prioritized CTA placement.

## Colors

The palette is anchored by a **Deep Navy** primary color, evoking stability and professionalism. The interface remains largely neutral to reduce eye strain during long study sessions, utilizing a sophisticated range of light grays for surface separation.

- **Primary (Deep Navy):** Used for navigation, primary buttons, and active states.
- **Secondary (Light Neutral):** The foundation for page backgrounds and container surfaces.
- **Tertiary (Muted Gold):** Reserved for high-value academic highlights, such as "Passing Grade" indicators or "Marked Uncertain" states in the exam engine.
- **Functional Colors:** Red and Green are used with restraint. They are desaturated to ensure they communicate "State" (Correct/Incorrect) without becoming a visual distraction.

## Typography

This design system employs a tri-font strategy to differentiate between intent:
1. **IBM Plex Sans (Headings):** Provides a technical, authoritative structure for page titles and section headers.
2. **DM Sans (Body):** A low-contrast geometric sans chosen for its high readability in long-form question text and "Pembahasan" (discussions).
3. **JetBrains Mono (Data/Timers):** Used for all tabular data, "Mistake Bank" counts, and the CAT exam timer to ensure numbers are clearly distinguishable and aligned.

**Scale and Hierarchy:**
- Headlines are kept compact to save vertical space.
- The `timer-lg` role is specifically for the countdown clock in the `Simulasi CAT` module.
- All labels use `label-caps` to provide a distinct visual break between content and metadata.

## Layout & Spacing

The layout follows a **Fixed Grid** philosophy for the main content area to ensure readability remains consistent on large monitors, while the sidebar remains fixed.

**Grid System:**
- A **12-column grid** is used for dashboards and result screens.
- **CAT Simulator Layout:** Uses a specialized three-zone composition.
    - **Main (Left/Center):** 8 columns for question content and images.
    - **Control (Right):** 4 columns for timer and question navigator.
    - **Navigation (Bottom):** Fixed bar for "Ragu-ragu" and "Next/Back" actions.

**Breakpoints:**
- **Desktop (1280px+):** Full sidebar and multi-column layout.
- **Tablet (1024px):** Sidebar collapses to icons; content switches to single column for study modules.
- **Density:** Spacing is tight (4px increments) to maximize the amount of information visible without scrolling.

## Elevation & Depth

Hierarchy is established through **Tonal Layers** and **Bold Borders** rather than shadows. This creates a "flat-but-structured" appearance.

- **Level 0 (Background):** Secondary color (#F8FAFC).
- **Level 1 (Cards/Sidebar):** White (#FFFFFF) with a 1px border (#E2E8F0).
- **Level 2 (Modals/Popovers):** White with a subtle 4px blur shadow, 10% opacity, to provide focus without appearing "floaty."
- **Interactive States:** Elements slightly darken on hover rather than lifting. 

In the CAT engine, depth is used to show the "Active" question in the navigator by using a high-contrast border rather than a shadow.

## Shapes

The shape language is **Soft (0.25rem)**. This "medium-small" corner radius strikes a balance between the clinical feel of sharp corners and the overly casual nature of rounded pills.

- **Standard Elements:** Buttons, input fields, and small cards use the base `0.25rem`.
- **Large Containers:** Modules like the "Image Stitcher" canvas or the "Result Summary" use `0.5rem` (rounded-lg) to frame major sections.
- **Navigation:** Vertical tabs in the sidebar use a 0px radius on the inner side to anchor them to the screen edge.

## Components

### Buttons
- **Primary:** Deep Navy background, white text. Sharp 1px focus rings.
- **Secondary/Ghost:** 1px border (#E2E8F0), primary text. Used for "Ragu-ragu" and "Review" actions.
- **Actionable Label:** Small text buttons for "Lihat Detail" or "Drill Topik."

### Input Fields
- **Search/Forms:** 1px border, DM Sans 14px text. Focus state uses the Primary Navy for the border.
- **Image Stitcher Canvas:** A dashed 1px border indicates drop zones for Source A and Source B.

### Cards (Learning Modules)
- No shadows. Use 1px borders.
- Header: IBM Plex Sans, 14px, Bold.
- Progress: A flat horizontal bar (not circular) using Primary Navy for progress and Light Gray for the track.

### Question Navigator (Exam)
- **Unanswered:** Light gray surface, gray border.
- **Answered:** Primary Navy surface, white text.
- **Ragu-ragu:** Muted Gold surface, dark text.
- **Current:** 2px Navy border with a subtle inner glow (the only exception to the shadow rule).

### Mistake Bank List
- Tabular format. Each row shows the topic, number of errors, and a "Drill" CTA.
- Use `JetBrains Mono` for the "wrong_count" column to ensure vertical numerical alignment.

### Flashcards
- **Front/Back:** Minimum height of 300px. Large DM Sans text (18px) for readability.
- **Rating Buttons:** "Sulit" (Red-muted), "Cukup" (Gold-muted), "Mudah" (Green-muted) — styled as low-saturation ghost buttons.