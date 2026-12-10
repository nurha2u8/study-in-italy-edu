# Animation Architecture - Phase 01

Inspired by the four design references and keeping accessibility (reduced motion) as a first-class citizen.

## 1. Principles
- **Smooth**: Use standard easings (`cubic-bezier(0.22, 1, 0.36, 1)`).
- **Natural**: Spring physics for interactive elements (drag, toggle, modal entry).
- **Purposeful**: Motion indicates interaction/state change; never decorative.
- **Subtle**: Opacity and light transform (scale, translate) are preferred over layout thrash.
- **Consistent**: Shared tokens for duration (150ms-300ms) and easing.

## 2. Motion Tokens (Proposed)
- **Duration**: `fast: 150ms`, `normal: 250ms`, `slow: 400ms`.
- **Easing**: `ease-in-out` (transitions), `cubic-bezier(0.22, 1, 0.36, 1)` (interaction).
- **Reduced Motion**: All animations must be wrapped in `prefers-reduced-motion` or use the `MotionConfig` provider.

## 3. Implementation Strategy (Reusable Components)
- `ScrollReveal`: Wrapper for staggered entry on scroll (`useScroll`, `useTransform`).
- `ImageReveal`: Clip-path or opacity reveal for high-impact photography.
- `StaggerContainer`: Grid/list entry sequence for cards and grid items.
- `PageHeaderReveal`: Split-line headline animation on mount.
- `ModalEntry`: Spring-based entry/exit (Motion+ recipes).

## 4. Proposed Interaction Patterns
| Pattern | Implementation | Reference |
|---------|----------------|-----------|
| **Hero Reveal** | Clip-path window expansion on scroll | Quietude |
| **Hover Lift** | Subtle translateY(-2px) + shadow elevation | Terrace |
| **Task Stacks** | Gesture-flick interaction for checklists | Spire |
| **Grid Stagger** | 100ms sequence stagger for cards | Terrace/Spire |
| **Modal Entry** | Scale/opacity spring entry | Design System |
| **Nav Transition** | Subtle opacity fade-in | Quietude |

## 5. Implementation Notes
- **Do not add** scroll-scrubbing (unless specifically for storytelling), springy cards (outside interactive focus), or massive delays.
- **Always respect** `prefers-reduced-motion` using the `<MotionConfig reducedMotion="user">` provider already in `src/routes/__root.tsx`.
- **Prefer CSS** for simple transitions (hover, color change).
- **Use Motion** for layout changes, staggered grids, and scroll-linked reveals.
