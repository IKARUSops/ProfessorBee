# Task 2: Layout Restructuring - Horizontal Split

## Agent: Layout Restructuring Agent
## Date: 2025-03-05

## Summary
Restructured the AIRE-Bee project's main page from a vertical centered layout to a horizontal split layout with a left panel (bee avatar) and right panel (chatbot), while maintaining mobile responsiveness.

## Changes Made

### 1. `src/app/page.tsx` - Main Layout Restructuring

#### Changed the `<main>` element to a horizontal flex container:
- **Before**: `<main>` with `flex-1 flex flex-col items-center justify-center overflow-y-auto`
- **After**: `<div>` with `flex-1 flex flex-col md:flex-row overflow-hidden` (horizontal split on desktop, vertical on mobile)

#### Left Panel (Bee Avatar Side):
- Contains: BeeFlightPath, BeeScene, SparkleBurst, ConfettiEffect, bee-surface-glow, status indicator with emotion badge, BeeFactTicker
- Mobile: `h-[35vh]` - takes about 35% of viewport height
- Desktop: `md:h-auto md:w-[42%] md:flex-shrink-0` - takes 42% of the width
- No independent scrolling (`overflow-hidden`)
- Bee scene uses `md:flex-1` to fill available height on desktop, with `.bee-scene-mobile` CSS class for responsive height

#### Right Panel (Chat Side):
- Contains: Conversation view (or suggested questions + topic chips + research highlights + publications) + Chat input bar
- Independent scrolling (`overflow-y-auto`) for the content area
- Chat input bar at the bottom of the right panel (not at the root level anymore)
- Form constraint changed from `max-w-lg` to `max-w-lg md:max-w-none` to fill the right panel width on desktop
- Conversation panel also changed from `max-w-lg` to `max-w-lg md:max-w-none`
- Conversation scroll area changed from `max-h-[200px] sm:max-h-[300px]` to include `md:max-h-none` (uses panel scrolling instead)

#### Divider Line:
- Added a vertical divider between panels on desktop: `hidden md:block w-px bg-gradient-to-b from-transparent via-honey/20 to-transparent`

#### Chat Input Bar:
- Moved from root level (after `</main>`) to inside the right panel at the bottom
- Removed `sticky bottom-0 z-20` (now naturally at bottom of flex column)
- Changed padding from `px-4 sm:px-6` to `px-4 md:px-6`

### 2. `src/app/globals.css` - Panel-Specific Styles

Added:
- `.bee-scene-mobile` - Mobile height for bee scene (min(35vh, 300px)), overridden to `auto` with `min-height: 250px` on desktop
- `.panel-divider` - Gradient line between panels
- `.notification-dropdown` - z-index: 50 fix for visibility

## Preserved Elements
- All decorative elements (HoneycombParticles, FloatingHexagons, CursorTrail, HoneyDripDecoration, BeeTrailDots) remain at root level
- gradient-mesh-bg and skip-to-content link remain at root level
- Sidebar (chat history) remains as-is
- All modal/overlay components remain as-is
- Quick Actions FAB remains at root level
- Footer remains at root level

## Verification
- `bun run lint` passed with no errors
- Dev server compiles successfully
- All existing functionality preserved
