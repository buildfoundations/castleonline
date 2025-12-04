# Castle Online - Multiplayer Card Game

## Overview

Castle Online is a real-time multiplayer browser-based card game that allows players to create or join game rooms and play with a standard 52-card deck. The game uses WebSocket connections for real-time synchronization and features a React-based frontend with a Node.js/Express backend.

The project supports multiple deployment configurations: an integrated full-stack setup for Replit, a standalone WebSocket backend server, and a vanilla HTML/CSS/JS frontend for separate deployment (e.g., Netlify frontend with Replit backend).

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React with TypeScript
- **Build Tool**: Vite for fast development and optimized production builds
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design system
- **State Management**: Local React state with WebSocket-driven updates
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod validation

**Design System**:
- Hybrid approach combining Material Design principles with game interface patterns
- Typography: Inter for UI text, Poppins for headings
- Dark theme by default with theme switching capability
- Tailwind-based spacing system (units of 2, 4, 6, 8)
- Custom color palette with CSS variables for theming

**Key UI Patterns**:
- Card-based layouts for pre-game screens
- Table-style interface for active gameplay
- Real-time player state visualization
- Responsive breakpoints for mobile and desktop

### Backend Architecture

**Server Framework**: Express.js with HTTP and WebSocket support
- **WebSocket Library**: `ws` for real-time bidirectional communication
- **Session Management**: In-memory storage for development (MemStorage class)
- **Game State**: Server-authoritative game logic with centralized state management
- **Dual Server Setup**: 
  - Integrated server (server/routes.ts) for Replit deployment
  - Standalone WebSocket server (backend/server.js) for separate deployment

**Game Logic**:
- Room-based multiplayer with unique 5-character room IDs
- Host-controlled game initiation
- Standard 52-card deck shuffling and distribution
- Turn-based gameplay with server-side validation
- Automatic room cleanup when empty

**WebSocket Message Protocol**:
- Client → Server: `create_room`, `join_room`, `leave_room`, `start_game`
- Server → Client: Game state updates, player join/leave notifications, card distributions

### Data Storage Solutions

**Current Implementation**: In-memory storage (MemStorage)
- User data stored in Map structure
- Game rooms and player connections maintained in Map collections
- Suitable for development and single-instance deployments
- Data does not persist across server restarts

**Database Schema** (Prepared but not actively used):
- Drizzle ORM configured for PostgreSQL
- User table with id, username, password fields
- Schema defined with Zod for runtime validation
- Migration setup available via drizzle-kit

**Rationale**: The game currently uses in-memory storage as it's session-based with no need for persistent user accounts or game history. The database infrastructure is scaffolded for future features like user authentication, leaderboards, or game statistics.

### Authentication and Authorization

**Current Implementation**: No authentication required
- Players join with display names only
- No persistent user accounts
- Room access controlled by room ID knowledge
- Host privileges determined by room creation order

**Prepared Infrastructure**:
- User schema includes username/password fields
- Session middleware configured (connect-pg-simple, memorystore)
- Passport.js dependency installed for future auth implementation

### External Dependencies

**Runtime Dependencies**:
- **WebSocket Communication**: `ws` library for bidirectional real-time messaging
- **UI Components**: Radix UI primitives (@radix-ui/*) for accessible component foundations
- **Styling**: Tailwind CSS with PostCSS for utility-first styling
- **Form Validation**: Zod for schema validation, react-hook-form for form state
- **Date Utilities**: date-fns for date manipulation
- **Utilities**: clsx, class-variance-authority for conditional styling, nanoid for ID generation

**Development Tools**:
- **Build System**: Vite with React plugin, esbuild for server bundling
- **Type Checking**: TypeScript with strict mode enabled
- **Linting/Formatting**: Configured via tsconfig.json
- **Replit Integration**: @replit/vite-plugin-cartographer, @replit/vite-plugin-dev-banner for development experience

**Database (Optional)**:
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Connection**: Requires DATABASE_URL environment variable when enabled
- Currently not utilized in active game logic but prepared for future features

**Key Design Decisions**:

1. **Dual Frontend Approach**: Maintains both React (client/) and vanilla JS (frontend/) implementations to support different deployment scenarios - integrated Replit hosting vs. separated static frontend + backend hosting.

2. **Server-Authoritative Game Logic**: All game state changes are validated and managed server-side, preventing client-side cheating and ensuring consistent game state across all players.

3. **WebSocket-First Communication**: Uses WebSocket protocol for all real-time interactions rather than HTTP polling, reducing latency and server load for turn-based gameplay.

4. **No Persistent Storage**: Game sessions are ephemeral with no database dependency, simplifying deployment and reducing operational complexity at the cost of no game history or user persistence.

5. **Component Library Over Custom Components**: Uses shadcn/ui and Radix UI primitives for consistent, accessible UI components, trading some bundle size for development speed and accessibility compliance.