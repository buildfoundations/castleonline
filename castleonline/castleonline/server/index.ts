import express from "express";
import { createServer } from "http";
import { WebSocketServer } from "ws";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server });

const PORT = parseInt(process.env.PORT || "5000", 10);

app.use(express.json());

if (process.env.NODE_ENV === "production") {
  const publicDir = path.join(__dirname, "../dist/public");
  app.use(express.static(publicDir));
  
  app.get("*", (req, res) => {
    res.sendFile(path.join(publicDir, "index.html"));
  });
} else {
  const { createServer: createViteServer } = await import("vite");
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: "spa",
  });
  
  app.use(vite.middlewares);
}

interface Room {
  id: string;
  hostId: string;
  players: Map<string, Player>;
  deck: string[];
  gameStarted: boolean;
}

interface Player {
  id: string;
  name: string;
  cards: string[];
  ws: any;
}

const rooms = new Map<string, Room>();

function generateRoomId(): string {
  return Math.random().toString(36).substring(2, 7).toUpperCase();
}

function createDeck(): string[] {
  const suits = ['♠', '♥', '♦', '♣'];
  const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const deck: string[] = [];
  
  for (const suit of suits) {
    for (const rank of ranks) {
      deck.push(`${rank}${suit}`);
    }
  }
  
  return shuffle(deck);
}

function shuffle<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function broadcastToRoom(roomId: string, message: any, excludeId?: string) {
  const room = rooms.get(roomId);
  if (!room) return;
  
  const messageStr = JSON.stringify(message);
  room.players.forEach((player) => {
    if (player.id !== excludeId && player.ws.readyState === 1) {
      player.ws.send(messageStr);
    }
  });
}

function getRoomState(roomId: string, playerId: string) {
  const room = rooms.get(roomId);
  if (!room) return null;
  
  const players = Array.from(room.players.values()).map(p => ({
    id: p.id,
    name: p.name,
    cardCount: p.cards.length,
    isHost: p.id === room.hostId
  }));
  
  const currentPlayer = room.players.get(playerId);
  
  return {
    type: 'room_state',
    roomId: room.id,
    players,
    gameStarted: room.gameStarted,
    yourCards: currentPlayer?.cards || [],
    isHost: playerId === room.hostId
  };
}

wss.on("connection", (ws) => {
  let currentPlayerId: string | null = null;
  let currentRoomId: string | null = null;

  ws.on("message", (data) => {
    try {
      const message = JSON.parse(data.toString());
      
      switch (message.type) {
        case 'create_room': {
          const roomId = generateRoomId();
          const playerId = Math.random().toString(36).substring(2, 15);
          
          const room: Room = {
            id: roomId,
            hostId: playerId,
            players: new Map(),
            deck: [],
            gameStarted: false
          };
          
          const player: Player = {
            id: playerId,
            name: message.playerName,
            cards: [],
            ws
          };
          
          room.players.set(playerId, player);
          rooms.set(roomId, room);
          
          currentPlayerId = playerId;
          currentRoomId = roomId;
          
          ws.send(JSON.stringify({
            type: 'room_created',
            roomId,
            playerId
          }));
          
          ws.send(JSON.stringify(getRoomState(roomId, playerId)));
          break;
        }
        
        case 'join_room': {
          const room = rooms.get(message.roomId);
          
          if (!room) {
            ws.send(JSON.stringify({
              type: 'error',
              message: 'Room not found'
            }));
            break;
          }
          
          if (room.gameStarted) {
            ws.send(JSON.stringify({
              type: 'error',
              message: 'Game already started'
            }));
            break;
          }
          
          if (room.players.size >= 8) {
            ws.send(JSON.stringify({
              type: 'error',
              message: 'Room is full'
            }));
            break;
          }
          
          const playerId = Math.random().toString(36).substring(2, 15);
          const player: Player = {
            id: playerId,
            name: message.playerName,
            cards: [],
            ws
          };
          
          room.players.set(playerId, player);
          currentPlayerId = playerId;
          currentRoomId = message.roomId;
          
          ws.send(JSON.stringify({
            type: 'joined_room',
            roomId: message.roomId,
            playerId
          }));
          
          broadcastToRoom(message.roomId, {
            type: 'player_joined',
            playerName: message.playerName
          });
          
          ws.send(JSON.stringify(getRoomState(message.roomId, playerId)));
          
          room.players.forEach((p) => {
            if (p.id !== playerId) {
              p.ws.send(JSON.stringify(getRoomState(message.roomId, p.id)));
            }
          });
          
          break;
        }
        
        case 'start_game': {
          if (!currentRoomId || !currentPlayerId) {
            ws.send(JSON.stringify({
              type: 'error',
              message: 'Not in a room'
            }));
            break;
          }
          
          const room = rooms.get(currentRoomId);
          if (!room) break;
          
          if (room.hostId !== currentPlayerId) {
            ws.send(JSON.stringify({
              type: 'error',
              message: 'Only the host can start the game'
            }));
            break;
          }
          
          if (room.players.size < 2) {
            ws.send(JSON.stringify({
              type: 'error',
              message: 'Need at least 2 players to start'
            }));
            break;
          }
          
          room.deck = createDeck();
          room.gameStarted = true;
          
          room.players.forEach((player) => {
            player.cards = room.deck.splice(0, 5);
          });
          
          room.players.forEach((player) => {
            player.ws.send(JSON.stringify(getRoomState(currentRoomId!, player.id)));
          });
          
          broadcastToRoom(currentRoomId, {
            type: 'game_started'
          });
          
          break;
        }
        
        case 'leave_room': {
          if (!currentRoomId || !currentPlayerId) break;
          
          const room = rooms.get(currentRoomId);
          if (!room) break;
          
          const player = room.players.get(currentPlayerId);
          room.players.delete(currentPlayerId);
          
          broadcastToRoom(currentRoomId, {
            type: 'player_left',
            playerName: player?.name
          });
          
          if (room.players.size === 0) {
            rooms.delete(currentRoomId);
          } else {
            if (room.hostId === currentPlayerId) {
              room.hostId = Array.from(room.players.keys())[0];
            }
            
            room.players.forEach((p) => {
              p.ws.send(JSON.stringify(getRoomState(currentRoomId!, p.id)));
            });
          }
          
          currentPlayerId = null;
          currentRoomId = null;
          
          break;
        }
      }
    } catch (error) {
      console.error('WebSocket message error:', error);
      ws.send(JSON.stringify({
        type: 'error',
        message: 'Invalid message format'
      }));
    }
  });

  ws.on("close", () => {
    if (currentRoomId && currentPlayerId) {
      const room = rooms.get(currentRoomId);
      if (room) {
        const player = room.players.get(currentPlayerId);
        room.players.delete(currentPlayerId);
        
        broadcastToRoom(currentRoomId, {
          type: 'player_left',
          playerName: player?.name
        });
        
        if (room.players.size === 0) {
          rooms.delete(currentRoomId);
        } else {
          if (room.hostId === currentPlayerId) {
            room.hostId = Array.from(room.players.keys())[0];
          }
          
          room.players.forEach((p) => {
            p.ws.send(JSON.stringify(getRoomState(currentRoomId!, p.id)));
          });
        }
      }
    }
  });

  ws.send(JSON.stringify({ type: 'connected' }));
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});
