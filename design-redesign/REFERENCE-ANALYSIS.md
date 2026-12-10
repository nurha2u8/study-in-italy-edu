# Design Reference Analysis - Phase 01

## Reference 01 — Riva: A Slow-Travel Town Guide
**URL**: https://brandmotion.dev/store/riva-travel-guide
**Access**: ✅ Accessible, content analyzed

### Distinctive Design Characteristics
- **Editorial storytelling**: Content flows like a long-form article with deliberate pacing
- **Cinematic image compositions**: Full-bleed photography with intentional cropping and color grading
- **Giant SVG-mask lettering**: Oversized typography that reveals full-bleed imagery on scroll
- **Scroll-linked itinerary timeline**: Time-based navigation tied to scroll position
- **Town map drawn in code**: Procedural SVG map, not an image
- **Twelve-month weather strip**: Horizontal data visualization with seasonal rhythm

### Typography & Visual Hierarchy
- **Split-word headline reveals**: Words animate in sequence on scroll
- **Cormorant (Google Fonts)** for display with system fallbacks
- **Editorial scale**: Hero type is massive; body copy is readable at ~16-18px
- **Hierarchy**: Oversized section markers → Headlines → Body → Captions

### Layout & Spacing Principles
- **Section rhythm**: Alternating content density — dense info sections followed by breathing room
- **Full-bleed imagery**: Edge-to-edge photos with text overlays
- **Asymmetric layouts**: Content blocks don't always align to a rigid grid
- **Horizontal scroll moments**: Weather strip, timeline break vertical flow intentionally

### Image Composition
- **Atmospheric color grading**: "Limestone-and-teal" palette unified across all photography
- **Cropped & regraded from single sources**: Ensures visual coherence
- **Live CSS filters**: Runtime color adjustments for consistency
- **Subject**: Italian town architecture, streets, river, seasonal moods

### Motion & Interaction Patterns
- **SVG mask zoom**: Hero lettering scales to reveal photo
- **Scroll-linked timeline**: Timeline progresses with scroll
- **Pinned hero**: Clip-path window opens to full-bleed on scroll
- **Horizontal data strips**: Weather, timeline
- **No decorative animation**: Every motion serves navigation or revelation

### Applicable Euro-Bangla Pages
| Page | Riva Principle |
|------|----------------|
| Homepage Hero | Cinematic image reveal, editorial headline |
| Homepage "Why Italy" split | Editorial storytelling, immersive imagery |
| University Detail | Immersive visual journey, campus atmosphere |
| Guides (/blog/:slug) | Long-form editorial rhythm, scroll-linked sections |
| Cities/Regions | Map drawn in code, atmospheric photography |

### Adaptations for Euro-Bangla
- **Adapt**: Cinematic hero → Italy campus/video hero with gradient overlay
- **Adapt**: Split-word reveals → Section headlines with subtle scroll reveal
- **Adapt**: Weather strip → "12-month intake calendar" horizontal strip
- **Avoid**: Dark/limestone palette → Use warm daylight palette (ivory, terracotta, emerald)
- **Avoid**: Heavy SVG mask effects → Use simpler ImageReveal component
- **Avoid**: Fully asymmetric layouts → Maintain container max-width for readability

---

## Reference 02 — Quietude: A Meditation & Focus App
**URL**: https://brandmotion.dev/store/quietude-meditation
**Access**: ✅ Accessible, content analyzed

### Distinctive Design Characteristics
- **Calm, premium visual hierarchy**: Nothing competes for attention
- **Beautiful typography**: Split-line headline reveals, generous leading
- **Spacious layouts**: Abundant whitespace, content never feels crowded
- **Minimal visual noise**: No decorative elements, no gradients for decoration
- **Soft, daylight-oriented atmosphere**: Light backgrounds, warm accents
- **Pinned hero with clip-path reveal**: Window opens to full-bleed on scroll

### Typography & Visual Hierarchy
- **Split-line headline reveals**: Lines animate independently
- **System fonts with optical sizing**: Readable at all sizes
- **Clear scale**: Hero → Section title → Body → Micro-copy
- **Low contrast by default**: Muted text colors, high contrast only for actions

### Layout & Spacing Principles
- **Generous vertical rhythm**: Sections separated by 80-120px on desktop
- **Centered, constrained content**: Max-width ~720px for reading
- **Asymmetric balance**: Single column with occasional pull quotes/images
- **Breathing room**: Padding scales with viewport

### Image Composition
- **Mountains at sunrise**: Atmospheric, not literal
- **Clip-path window**: Reveals full-bleed imagery progressively
- **Soft focus backgrounds**: Text remains readable over imagery
- **Color palette**: Warm stone, cream, muted sage, pale sky blue

### Motion & Interaction Patterns
- **Guided breathing orb**: Interactive animation with purpose
- **Filter by mood**: Practical UI with calm transitions
- **Pinned hero clip-path**: Scroll reveals imagery through shaped window
- **Split-line reveals**: Text animates on scroll enter
- **No autoplay**: User initiates all interactions

### Applicable Euro-Bangla Pages
| Page | Quietude Principle |
|------|-------------------|
| All pages | Generous whitespace, calm hierarchy |
| Homepage | Pinned hero with clip-path reveal (adapted) |
| Deadlines | Minimal visual noise in dense data |
| Student Portal | Focused, distraction-free workspace |
| Guides | Readable typography, spacious article layout |
| Forms | Calm, step-by-step flow |

### Adaptations for Euro-Bangla
- **Adapt**: Daylight-oriented atmosphere → Warm ivory/cream backgrounds
- **Adapt**: Split-line reveals → SectionHeading with ScrollReveal
- **Adapt**: Generous spacing → Design system spacing scale (4px base)
- **Adapt**: Low-contrast muted text → Ensure WCAG AA contrast
- **Avoid**: Dark mode default → Default light, warm palette
- **Avoid**: Extremely low contrast → Maintain accessibility standards
- **Avoid**: Minimalist to the point of ambiguity → Clear visual affordances

---

## Reference 03 — Terrace: Modern Villa Real Estate
**URL**: https://brandmotion.dev/store/terrace-realty
**Access**: ✅ Accessible, content analyzed

### Distinctive Design Characteristics
- **Premium editorial card layouts**: Cards feel like magazine spreads
- **Refined content hierarchy**: Clear distinction between primary/secondary info
- **Photography-led sections**: Imagery drives layout, not the reverse
- **Elegant transitions**: Smooth, purposeful, not decorative
- **Clear filtering & content presentation**: Complex data made browsable
- **Sophisticated information layouts**: Mortgage calculator with SVG donut

### Typography & Visual Hierarchy
- **Cormorant for display** (Google Fonts), system fallbacks
- **Split-word reveals** for section transitions
- **Card typography**: Property name (display) → Location (muted) → Price (accent)
- **Data visualization**: SVG donut chart for mortgage breakdown

### Layout & Spacing Principles
- **Grid with intent**: Filterable homes grid, not uniform cards
- **Agent cards**: Asymmetric layout with photo + info
- **Consistent gutter**: 24-32px between cards
- **Section headers**: Minimal, uppercase, spaced tracking

### Image Composition
- **Properties cropped & regraded from single photos**: Unified palette
- **Live CSS filters**: Runtime color consistency
- **Aspect ratios**: Consistent per card type (4:3, 16:9, 1:1)
- **Hero**: Full-bleed villa at dusk with "Dusk Dial" interaction

### Motion & Interaction Patterns
- **Dusk Dial**: Interactive time-of-day slider changing hero lighting
- **Filterable homes**: Real-time filtering with smooth transitions
- **Saved favourites**: Heart icon with micro-animation
- **Mortgage calculator**: Live SVG donut updates
- **Scroll reveals**: Cards stagger in on scroll

### Applicable Euro-Bangla Pages
| Page | Terrace Principle |
|------|------------------|
| Deadlines | Filterable calls, premium card layout |
| University Directory | Photography-led cards, refined hierarchy |
| University Detail | Editorial card for programmes, requirements |
| Scholarships | Regional agency cards, clear presentation |
| Cost Calculator | Live data visualization (SVG charts) |
| CEnT-S Tracker | Status cards, real-time updates |

### Adaptations for Euro-Bangla
- **Adapt**: Property cards → University/Call cards with campus imagery
- **Adapt**: Filter sidebar → Deadlines filter panel refinement
- **Adapt**: Mortgage donut → DSU budget calculator visualization
- **Adapt**: Saved favourites → Bookmarked universities (existing)
- **Adapt**: Photography-led → Use actual campus photos from assets
- **Avoid**: Real-estate specific UI (price tags, "contact agent") → Academic CTAs
- **Avoid**: Uniform card grids everywhere → Vary layout per content type

---

## Reference 04 — Spire: A Deep-Work Productivity App
**URL**: https://brandmotion.dev/store/spire-productivity
**Access**: ✅ Accessible, content analyzed

### Distinctive Design Characteristics
- **Student productivity interfaces**: Task-focused, not marketing
- **Progress visualization**: Rings, bars, stacks
- **Task management**: Flickable task stack, focus timer
- **Structured information**: Feature grid, integrations orbit
- **Useful status indicators**: Live timers, completion states
- **Dashboard organization**: Clear zones for different functions

### Typography & Visual Hierarchy
- **Split-word headline reveals** (Google Fonts)
- **Monospace for timers/data**: Tabular numerals
- **High contrast for active states**: Crimson accent on dark
- **Dashboard density**: More information per viewport than marketing pages

### Layout & Spacing Principles
- **Feature grid**: 2-3 column responsive grid
- **Integrations orbit**: Radial layout around center
- **App mockups built in CSS**: Week calendar, timer, task stack
- **Compact but scannable**: Dense information with clear separation

### Image Composition
- **Crimson rock spires**: Atmospheric hero imagery
- **CSS-built app mockups**: Not screenshots, but coded UI
- **Dark launch site aesthetic**: Deep backgrounds, glowing accents
- **Pointer glow**: Interactive feedback on hover

### Motion & Interaction Patterns
- **Focus timer that runs**: Real countdown with progress ring
- **Task stack you flick through**: Gesture-based card navigation
- **Pointer glow**: Radial gradient follows cursor on interactive elements
- **CSS app mockups**: Interactive demonstrations
- **Staggered entrance**: Grid items animate in sequence

### Applicable Euro-Bangla Pages
| Page | Spire Principle |
|------|----------------|
| Student Portal | Dashboard organization, progress rings |
| CEnT-S Tracker | Live seat countdown, status indicators |
| Checklist | Task stack, completion visualization |
| Readiness Checker | Progress rings, structured assessment |
| Deadlines | Countdown timers, status badges |
| Cost Calculator | Live calculation, structured input |

### Adaptations for Euro-Bangla
- **Adapt**: Focus timer → CEnT-S exam countdown / application deadline countdown
- **Adapt**: Task stack → Application checklist steps
- **Adapt**: Progress rings → ReadinessRing (existing), DSU eligibility progress
- **Adapt**: Dashboard zones → Portal dashboard sections
- **Adapt**: Status indicators → Deadline status badges (open/closing_soon/closed)
- **Avoid**: Dark/crimson aesthetic → Warm daylight palette
- **Avoid**: High-density dashboard everywhere → Marketing pages need breathing room
- **Avoid**: Gesture-heavy flick stack → Standard scroll/click for accessibility

---

## Cross-Reference Synthesis for Euro-Bangla

### Unified Visual Language
| Aspect | Decision | Sources |
|--------|----------|---------|
| **Palette** | Warm daylight: Ivory (#FAF9F6), Terracotta (#D96B27), Emerald (#10B981), Dark Slate (#111827) | Quietude (light) + Existing brand |
| **Typography** | Plus Jakarta Sans (display) + Inter (body) | Existing + Quietude/Spire scale |
| **Spacing** | 4px base, generous vertical rhythm (64-96px sections) | Quietude + Terrace |
| **Cards** | Editorial photo cards (Terrace) + Status cards (Spire) | Terrace + Spire |
| **Hero** | Cinematic video/image + editorial gradient (Riva) + clip-path reveal (Quietude) | Riva + Quietude |
| **Motion** | ScrollReveal, ImageReveal, StaggerContainer, Countdown | All four |
| **Status** | Color + text + icon (never color alone) | Spire + Deadlines.ts |

### Component Mapping
| Component | Primary Reference | Secondary |
|-----------|-------------------|-----------|
| Hero | Riva (cinematic) + Quietude (clip-path) | |
| SectionHeading | Quietude (split-line) + Spire (scale) | |
| EditorialImage | Riva (composition) + Terrace (CSS filters) | |
| PrimaryButton | Spire (high contrast) + Terrace (gradient) | |
| StatusIndicator | Spire (useful states) + Deadlines.ts (logic) | |
| Card (University) | Terrace (editorial photo) | |
| Card (Deadline) | Spire (structured info) + Terrace (hierarchy) | |
| FilterPanel | Terrace (clear filtering) | |
| ProgressRing | Spire (focus timer) | |
| Countdown | Spire (live timer) + Deadlines.ts | |
| StaggerContainer | Terrace (grid stagger) | |
| ImageReveal | Riva (SVG mask) + Quietude (clip-path) | |

### Principles to Enforce
1. **Every animation has a purpose** — reveals content, indicates state, guides attention
2. **Photography leads** — use actual campus/student life assets, not stock
3. **Status = color + text + icon** — never rely on color alone
4. **Generous but controlled whitespace** — 64-96px section gaps, 24-32px card gaps
5. **Respect reduced motion** — disable travel, stagger, autoplay
6. **Editorial rhythm** — alternate dense info with breathing room
7. **Real data, real interactions** — no fake counters, no decorative motion
