# Asset Mapping - Phase 01

This document maps the verified assets in `design-reference-assets/` to their future roles in the redesigned website, following the principles of **Reference 03 (Terrace)** (photography-led sections).

## Global & Layout Assets
| Asset | Target Location | Rationale |
|-------|-----------------|-----------|
| `eurobangla-italy-hero.mp4` | Homepage Hero BG | Looping high-impact video for Riva-style cinematic introduction. |
| `eurobangla-italy-hero.webp` | Homepage Hero Poster | Static fallback and instant frame-1 paint for the hero. |
| `Historic_Italian_university_town…_58711493.mp4` | Global Page Hero BG | Secondary video for pages like Universities, Scholarships. |

## Feature-Specific Mapping

### 1. Homepage Editorial Sections
- **Why Italy Section**: `eurobangla-italian-town-sunset.jpg` + `eurobangla-campus-life-outdoor.jpg` (Split editorial layout).
- **PhD Research Section**: `eurobangla-university-research.jpg` (Background for structured info cards).
- **Success Stories CTA**: `eurobangla-graduation-ceremony.jpg` (Large impact banner).

### 2. Admissions & Deadlines
- **Deadlines Page Hero**: `eurobangla-application-deadlines.jpg`.
- **Checklist Page**: `eurobangla-application-workspace.jpg`.
- **CEnT-S Tracker Hero**: `eurobangla-cents-exam.jpg`.

### 3. University Directory & Details
- **General University BG**: `eurobangla-university-campus.jpg`.
- **Academic Content**: `eurobangla-university-library.jpg`.
- **Course Details (Lecture)**: `eurobangla-university-lecture-hall.jpg`.
- **STEM/CS Lab**: `eurobangla-computer-science-lab.jpg`.

### 4. Scholarships & Costs
- **Scholarship Hero**: `eurobangla-scholarship-financial-planning.jpg`.
- **DSU Workspace**: `eurobangla-scholarship-library.jpg`.
- **Cost Calculator BG**: `eurobangla-student-accommodation.jpg`.

### 5. Student Life & Italy Experience
- **Lifestyle Hero**: `eurobangla-student-life-italy.jpg`.
- **Dining/Culture**: `eurobangla-italian-food-culture.jpg`.
- **Housing Guide**: `eurobangla-student-kitchen.jpg`.
- **Transit Guide**: `eurobangla-student-transport.jpg`.
- **Wellbeing/Support**: `eurobangla-student-wellbeing.jpg`.
- **City Exploration**: `eurobangla-student-city-exploration.jpg`.
- **Arrival Guide**: `eurobangla-student-arrival-italy.jpg`.

### 6. Guides & Documents
- **Visa Guide**: `eurobangla-student-visa-documents.jpg`.
- **General Guides Hero**: `eurobangla-italian-train-journey.jpg`.

### 7. Conversion & Portal
- **Consultation Page**: `eurobangla-admissions-consultation.jpg`.
- **Student Dashboard**: `eurobangla-application-workspace.jpg`.
- **Review Submission**: `eurobangla-graduation-success.jpg`.

## Implementation Rules
1. **Source of Truth**: Always use assets from `design-reference-assets/`.
2. **Naming**: Maintain exact filenames to ensure consistent referencing.
3. **Aspect Ratio**: Most assets are 16:9; UI should accommodate this or use `object-cover`.
4. **Treatment**: Apply Riva-style gradients or Terrace-style CSS filters at runtime for branding consistency.
