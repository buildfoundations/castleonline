# Castle Online - Multiplayer Card Game

A real-time multiplayer browser card game where players can create or join rooms and play with a standard 52-card deck.

## Project Structure

```
castle-online/
├── backend/                 # Standalone WebSocket server (for separate deployment)
│   ├── server.js           # Node.js WebSocket game server
│   ├── package.json        # Backend dependencies
│   └── README.md           # Backend deployment instructions
├── frontend/               # Vanilla HTML/CSS/JS frontend (for Netlify deployment)
│   ├── index.html          # Main HTML file
│   ├── style.css           # Styles
│   └── script.js           # Game client logic
├── client/                 # React frontend (for Replit)
│   └── src/
│       └── pages/
│           └── game.tsx    # React game component
└── server/                 # Integrated Express + WebSocket server
    └── routes.ts           # API routes and WebSocket handlers
```

## Features

- Create or join game rooms with 5-character room IDs
- Real-time multiplayer with WebSocket connections
- Standard 52-card deck, shuffled for each game
- 5 cards dealt to each player
- Table-style interface showing:
  - Your cards face-up at the bottom
  - Other players as boxes showing name and card count
- Host-only "Start Game" button
- Player join/leave notifications
- Automatic room cleanup when empty

## Running on Replit

The game runs automatically in Replit using the integrated React frontend:

1. Click the **Run** button
2. Open the Webview to play
3. Create a room or join an existing one with a 5-character room ID

## Deploying Frontend to Netlify

To deploy the vanilla frontend separately:

1. **Prepare the frontend:**
   - Navigate to `frontend/script.js`
   - Update the `WEBSOCKET_URL` to your Replit backend URL:
     ```javascript
     return 'wss://YOUR-REPLIT-PROJECT.replit.dev/ws';
     ```

2. **Deploy to Netlify:**
   - Drag and drop the `frontend/` folder to Netlify
   - Or connect your GitHub repo and set:
     - Build command: (leave empty)
     - Publish directory: `frontend`

3. **Keep Replit running:**
   - The Replit backend must be running for the Netlify frontend to connect
   - Consider using Replit's "Always On" feature for consistent availability

## Running Backend Separately

If you want to run the backend standalone:

```bash
cd backend
npm install
npm start
```

The WebSocket server will start on port 5000 (or `process.env.PORT`).

## Game Rules

- Rooms can have 2-8 players
- The host (room creator) can start the game
- Each player receives 5 cards when the game starts
- Cards are dealt from a shuffled 52-card deck

## Technologies

- **Backend:** Node.js, WebSocket (ws library)
- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **React Frontend:** React, TypeScript, Tailwind CSS, shadcn/ui
- **Real-time:** WebSocket protocol for bidirectional communication
