# Castle Online - Design Guidelines

## Design Approach

**Selected Approach:** Hybrid Design System + Game Interface References
- **Foundation:** Material Design for UI consistency and component reliability
- **Inspiration:** Online card game interfaces (Poker Stars, PlayingCards.io) for table layout and card presentation
- **Principle:** Clear, functional game interface with subtle polish that doesn't distract from gameplay

## Typography

**Font Stack:**
- Primary: 'Inter' (Google Fonts) - all UI text, labels, buttons
- Display: 'Poppins' (Google Fonts, 600 weight) - headings, room IDs, player names

**Hierarchy:**
- Room ID Display: text-3xl font-bold
- Player Names: text-lg font-semibold
- Card Count: text-sm font-medium
- Button Text: text-base font-medium
- Helper Text: text-sm

## Layout System

**Spacing Primitives:** Tailwind units of 2, 4, 6, and 8 (p-2, m-4, gap-6, p-8)

**Screen Zones:**
1. **Top Bar** (h-16): Room ID display, connection status, player count - centered with left/right utility info
2. **Game Table Area** (flex-1): Opponent players arranged in arc formation at top/sides
3. **Player Hand Area** (h-48 to h-56): Bottom-anchored, centered card display with slight elevation

**Responsive Breakpoints:**
- Mobile: Single-column stacking, smaller card sizes
- Desktop: Full table layout with optimal spacing

## Component Library

### Pre-Game Screens

**Landing Screen:**
- Full-viewport centered card (max-w-md) with subtle shadow
- Logo/Title at top: "Castle Online" with decorative card suit icons
- Two prominent action buttons (w-full, h-12): "Create Room" and "Join Room"
- Input field for room ID (Join flow): Uppercase, monospace, 5-character limit with real-time validation

**Waiting Room:**
- Room ID prominently displayed in badge/chip component
- Player list as vertical stack of cards showing: avatar placeholder, name, ready status
- Host-only "Start Game" button (full-width, primary, disabled until conditions met)
- "Leave Room" secondary button
- Connected players counter badge

### Game Table Interface

**Opponent Player Boxes:**
- Compact cards (w-32 to w-40) arranged in arc/grid formation
- Each contains: Player name, card count badge (circular, with number), connection indicator dot
- Subtle border indicating current turn player (animated pulse effect)

**Player Hand Display:**
- Cards displayed horizontally in overlapping fan layout
- Each card: Standard playing card aspect ratio (2.5:3.5), with rank and suit visible
- Spacing: -ml-6 for overlapping effect, full card visible on hover (z-index elevation)
- Card dimensions: w-20 h-28 on mobile, w-24 h-32 on desktop

**Status Bar Elements:**
- Room ID: Chip component with copy-to-clipboard icon
- Connection Status: Dot indicator (green=connected, yellow=connecting, red=disconnected) + text
- Turn Indicator: "Your Turn" / "Player X's Turn" badge

### Interactive Elements

**Buttons:**
- Primary (Start Game, Create Room): Solid fill, rounded-lg, h-12
- Secondary (Join Room, Leave): Outline style, same dimensions
- Icon buttons: Square (w-10 h-10), rounded-md for utility actions

**Cards (Playing Cards):**
- White background with crisp borders
- Large rank + suit in corners (top-left, bottom-right inverted)
- Center suit symbol (larger)
- Hover state: Slight lift transform (translate-y-1) + increased shadow
- Selected state: Ring border + slight scale

**Input Fields:**
- Room ID input: Letter-spaced, uppercase transformation, text-center, h-12
- Bordered with focus ring (Material Design style)

### Feedback & States

**Loading States:**
- Spinner component (indeterminate circular) for connection/room creation
- Skeleton cards for loading player hands

**Notifications:**
- Toast/snackbar at top-center for: Player joined/left, game started, turn changes
- 3-second auto-dismiss, slide-down animation

**Empty States:**
- "Waiting for players..." with animated ellipsis
- "No cards dealt yet" placeholder in hand area

## Visual Hierarchy

**Emphasis Levels:**
1. Active player's turn indicator (highest contrast, possible subtle animation)
2. Player's own cards (full visibility, interactive)
3. Room ID and game controls (clear but secondary)
4. Opponent information boxes (tertiary, minimal)

## Layout Constraints

- Max content width: Container should never exceed 1400px
- Minimum viable viewport: 375px width (iPhone SE)
- Game table should maintain aspect ratio across viewports
- Cards should scale proportionally, never distort

## Critical Interactions

**Card Selection:** Click to select/deselect with visual feedback (ring or lift)
**Room Creation:** Instant generation of shareable room ID
**Real-time Updates:** Smooth transitions when players join/leave, no jarring re-renders
**Copy Room ID:** One-click copy with confirmation toast

## Accessibility

- All interactive elements keyboard navigable
- Screen reader labels for card values and game state
- Sufficient contrast ratios (WCAG AA minimum)
- Focus indicators on all interactive components

This is a game interface prioritizing clarity and real-time feedback over decorative elements. Polish comes from smooth transitions, clear state communication, and responsive layouts.