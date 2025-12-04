import { useState, useEffect, useRef, useCallback } from "react";
import { Plus, LogIn, ArrowLeft, Play, LogOut, Copy, Users } from "lucide-react";

type Screen = "menu" | "join" | "waiting" | "game";

interface Player {
  id: string;
  name: string;
  cards: string[];
}

interface GameState {
  playerId: string | null;
  playerName: string;
  roomId: string | null;
  isHost: boolean;
  players: Player[];
  myCards: string[];
  gameStarted: boolean;
  currentTurn: string | null;
  deckCount: number;
}

interface Toast {
  id: number;
  message: string;
  type: "info" | "success" | "error" | "warning";
}

function App() {
  const [screen, setScreen] = useState<Screen>("menu");
  const [connected, setConnected] = useState(false);
  const [playerName, setPlayerName] = useState("");
  const [roomIdInput, setRoomIdInput] = useState("");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [gameState, setGameState] = useState<GameState>({
    playerId: null,
    playerName: "",
    roomId: null,
    isHost: false,
    players: [],
    myCards: [],
    gameStarted: false,
    currentTurn: null,
    deckCount: 52,
  });

  const wsRef = useRef<WebSocket | null>(null);
  const toastIdRef = useRef(0);

  const showToast = useCallback((message: string, type: Toast["type"] = "info") => {
    const id = ++toastIdRef.current;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  }, []);

  const sendMessage = useCallback((type: string, data: Record<string, unknown> = {}) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type, ...data }));
    }
  }, []);

  const handleMessage = useCallback((message: { type: string; [key: string]: unknown }) => {
    switch (message.type) {
      case "connected":
        setGameState((prev) => ({ ...prev, playerId: message.playerId as string }));
        break;

      case "room_created":
        setGameState((prev) => ({
          ...prev,
          roomId: message.roomId as string,
          isHost: true,
          players: message.players as Player[],
        }));
        setScreen("waiting");
        showToast("Room created!", "success");
        break;

      case "room_joined":
        setGameState((prev) => ({
          ...prev,
          roomId: message.roomId as string,
          isHost: message.isHost as boolean,
          players: message.players as Player[],
        }));
        setScreen("waiting");
        showToast("Joined room!", "success");
        break;

      case "player_joined":
        setGameState((prev) => ({
          ...prev,
          players: message.players as Player[],
        }));
        showToast(`${message.playerName} joined the room`, "info");
        break;

      case "player_left":
        setGameState((prev) => ({
          ...prev,
          players: message.players as Player[],
          isHost: message.newHostId === prev.playerId,
        }));
        showToast(`${message.playerName} left the room`, "info");
        break;

      case "game_started":
        setGameState((prev) => ({
          ...prev,
          gameStarted: true,
          myCards: message.yourCards as string[],
          players: message.players as Player[],
          deckCount: message.deckCount as number,
        }));
        setScreen("game");
        showToast("Game started!", "success");
        break;

      case "room_state":
        setGameState((prev) => ({
          ...prev,
          players: message.players as Player[],
          myCards: message.yourCards as string[] || prev.myCards,
          gameStarted: message.gameStarted as boolean,
          deckCount: message.deckCount as number || prev.deckCount,
        }));
        break;

      case "error":
        showToast(message.message as string, "error");
        break;
    }
  }, [showToast]);

  useEffect(() => {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    const connect = () => {
      const ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        console.log("Connected to server");
        setConnected(true);
      };

      ws.onclose = () => {
        console.log("Disconnected from server");
        setConnected(false);
        setTimeout(connect, 3000);
      };

      ws.onerror = (error) => {
        console.error("WebSocket error:", error);
      };

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          handleMessage(message);
        } catch (e) {
          console.error("Failed to parse message:", e);
        }
      };

      wsRef.current = ws;
    };

    connect();

    return () => {
      wsRef.current?.close();
    };
  }, [handleMessage]);

  const handleCreateRoom = () => {
    if (!playerName.trim()) {
      showToast("Please enter your name", "warning");
      return;
    }
    setGameState((prev) => ({ ...prev, playerName }));
    sendMessage("create_room", { playerName });
  };

  const handleJoinRoom = () => {
    if (!playerName.trim()) {
      showToast("Please enter your name", "warning");
      return;
    }
    if (!roomIdInput.trim() || roomIdInput.length !== 5) {
      showToast("Please enter a valid 5-character room ID", "warning");
      return;
    }
    setGameState((prev) => ({ ...prev, playerName }));
    sendMessage("join_room", { roomId: roomIdInput.toUpperCase(), playerName });
  };

  const handleLeaveRoom = () => {
    sendMessage("leave_room");
    setGameState({
      playerId: gameState.playerId,
      playerName: "",
      roomId: null,
      isHost: false,
      players: [],
      myCards: [],
      gameStarted: false,
      currentTurn: null,
      deckCount: 52,
    });
    setScreen("menu");
  };

  const handleStartGame = () => {
    if (gameState.players.length < 2) {
      showToast("Need at least 2 players to start", "warning");
      return;
    }
    sendMessage("start_game");
  };

  const copyRoomId = async () => {
    if (gameState.roomId) {
      await navigator.clipboard.writeText(gameState.roomId);
      showToast("Room ID copied!", "success");
    }
  };

  const getSuitSymbol = (card: string): string => {
    if (card.includes("\u2660")) return "\u2660";
    if (card.includes("\u2665")) return "\u2665";
    if (card.includes("\u2666")) return "\u2666";
    if (card.includes("\u2663")) return "\u2663";
    return "";
  };

  const getRank = (card: string): string => {
    return card.replace(/[\u2660\u2665\u2666\u2663]/g, "");
  };

  const isRedSuit = (card: string): boolean => {
    return card.includes("\u2665") || card.includes("\u2666");
  };

  return (
    <>
      {screen === "menu" && (
        <div id="menu-screen" className="screen">
          <div className="menu-container">
            <div className="logo-section">
              <div className="card-suits">
                <span className="suit hearts">&#9829;</span>
                <span className="suit diamonds">&#9830;</span>
                <span className="suit clubs">&#9827;</span>
                <span className="suit spades">&#9824;</span>
              </div>
              <h1 className="game-title">Castle Online</h1>
              <p className="tagline">Multiplayer Card Game</p>
            </div>

            <div className="menu-card">
              <div className="menu-content">
                <input
                  type="text"
                  className="input-field"
                  placeholder="Enter your name"
                  maxLength={20}
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  data-testid="input-player-name"
                />
                <button
                  className="btn btn-primary"
                  onClick={handleCreateRoom}
                  disabled={!connected}
                  data-testid="button-create-room"
                >
                  <Plus className="btn-icon" />
                  Create Room
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={() => setScreen("join")}
                  disabled={!connected}
                  data-testid="button-join-room"
                >
                  <LogIn className="btn-icon" />
                  Join Room
                </button>
              </div>
            </div>

            <div className="connection-indicator" data-testid="status-connection">
              <span className={`status-dot ${connected ? "connected" : "disconnected"}`} />
              <span className="status-text">{connected ? "Connected" : "Disconnected"}</span>
            </div>
          </div>
        </div>
      )}

      {screen === "join" && (
        <div id="menu-screen" className="screen">
          <div className="menu-container">
            <div className="logo-section">
              <div className="card-suits">
                <span className="suit hearts">&#9829;</span>
                <span className="suit diamonds">&#9830;</span>
                <span className="suit clubs">&#9827;</span>
                <span className="suit spades">&#9824;</span>
              </div>
              <h1 className="game-title">Castle Online</h1>
              <p className="tagline">Multiplayer Card Game</p>
            </div>

            <div className="menu-card">
              <div className="menu-content">
                <h2 className="menu-subtitle">Join a Room</h2>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Enter your name"
                  maxLength={20}
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  data-testid="input-player-name-join"
                />
                <input
                  type="text"
                  className="input-field room-id-field"
                  placeholder="XXXXX"
                  maxLength={5}
                  value={roomIdInput}
                  onChange={(e) => setRoomIdInput(e.target.value.toUpperCase())}
                  data-testid="input-room-id"
                />
                <button
                  className="btn btn-primary"
                  onClick={handleJoinRoom}
                  disabled={!connected}
                  data-testid="button-confirm-join"
                >
                  Join Game
                </button>
                <button
                  className="btn btn-ghost"
                  onClick={() => setScreen("menu")}
                  data-testid="button-back-menu"
                >
                  <ArrowLeft className="btn-icon" />
                  Back
                </button>
              </div>
            </div>

            <div className="connection-indicator" data-testid="status-connection">
              <span className={`status-dot ${connected ? "connected" : "disconnected"}`} />
              <span className="status-text">{connected ? "Connected" : "Disconnected"}</span>
            </div>
          </div>
        </div>
      )}

      {screen === "waiting" && (
        <div id="waiting-screen" className="screen">
          <div className="waiting-container">
            <div className="room-header">
              <div className="room-id-display">
                <span className="room-label">Room ID</span>
                <div className="room-id-badge" data-testid="text-room-id">
                  <span className="room-id-text">{gameState.roomId || "-----"}</span>
                  <button className="copy-btn" onClick={copyRoomId} title="Copy Room ID" data-testid="button-copy-room-id">
                    <Copy size={18} />
                  </button>
                </div>
              </div>
              <div className="player-count-badge" data-testid="text-player-count">
                <Users size={16} />
                <span>{gameState.players.length} Players</span>
              </div>
            </div>

            <div className="players-list" data-testid="list-players">
              {gameState.players.length === 0 ? (
                <div className="empty-state">
                  <span className="waiting-dots">Waiting for players</span>
                </div>
              ) : (
                gameState.players.map((player) => (
                  <div key={player.id} className="player-card" data-testid={`player-card-${player.id}`}>
                    <div className="player-avatar">{player.name[0]}</div>
                    <div className="player-details">
                      <div className="player-name-display">{player.name}</div>
                      <div className="player-status">
                        {player.id === gameState.playerId ? "You" : "Ready"}
                      </div>
                    </div>
                    {player.id === gameState.players[0]?.id && (
                      <span className="host-badge">Host</span>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="waiting-actions">
              {gameState.isHost && (
                <button
                  className="btn btn-primary btn-large"
                  onClick={handleStartGame}
                  disabled={gameState.players.length < 2}
                  data-testid="button-start-game"
                >
                  <Play className="btn-icon" />
                  Start Game
                </button>
              )}
              <button
                className="btn btn-secondary"
                onClick={handleLeaveRoom}
                data-testid="button-leave-room"
              >
                <LogOut className="btn-icon" />
                Leave Room
              </button>
            </div>
          </div>
        </div>
      )}

      {screen === "game" && (
        <div id="game-screen" className="screen">
          <div className="game-container">
            <header className="game-header">
              <div className="header-left">
                <div className="room-chip" data-testid="text-game-room-id">
                  <span className="chip-label">Room:</span>
                  <span className="chip-value">{gameState.roomId}</span>
                </div>
              </div>
              <div className="header-center">
                <div className="turn-indicator" data-testid="text-turn-indicator">
                  Game in progress
                </div>
              </div>
              <div className="header-right">
                <div className="connection-chip" data-testid="status-game-connection">
                  <span className={`status-dot ${connected ? "connected" : "disconnected"}`} />
                  <span>{connected ? "Connected" : "Disconnected"}</span>
                </div>
              </div>
            </header>

            <main className="game-table">
              <div className="opponents-area" data-testid="area-opponents">
                {gameState.players
                  .filter((p) => p.id !== gameState.playerId)
                  .map((player) => (
                    <div key={player.id} className="opponent-box" data-testid={`opponent-${player.id}`}>
                      <div className="opponent-avatar">{player.name[0]}</div>
                      <span className="opponent-name">{player.name}</span>
                      <div className="opponent-card-count">{player.cards?.length || 0}</div>
                    </div>
                  ))}
              </div>

              <div className="table-center">
                <div className="table-felt">
                  <div className="deck-area" data-testid="area-deck">
                    <div className="deck-stack">
                      <div className="deck-card" />
                      <div className="deck-card" />
                      <div className="deck-card" />
                    </div>
                    <span className="deck-count" data-testid="text-deck-count">
                      {gameState.deckCount} cards
                    </span>
                  </div>
                  <div className="play-area" data-testid="area-play" />
                </div>
              </div>
            </main>

            <footer className="player-hand-area">
              <div className="hand-container">
                <div className="player-info">
                  <span className="player-name" data-testid="text-my-name">
                    {gameState.playerName || "You"}
                  </span>
                  <span className="card-count-badge" data-testid="text-my-card-count">
                    {gameState.myCards.length} cards
                  </span>
                </div>
                <div className="hand-cards" data-testid="area-my-hand">
                  {gameState.myCards.length === 0 ? (
                    <div className="empty-hand">No cards dealt yet</div>
                  ) : (
                    gameState.myCards.map((card, index) => (
                      <div
                        key={index}
                        className={`playing-card ${isRedSuit(card) ? "card-red" : "card-black"}`}
                        data-testid={`card-${index}`}
                      >
                        <div className="card-corner top-left">
                          <span className="card-rank">{getRank(card)}</span>
                          <span className="card-suit-small">{getSuitSymbol(card)}</span>
                        </div>
                        <span className="card-suit-center">{getSuitSymbol(card)}</span>
                        <div className="card-corner bottom-right">
                          <span className="card-rank">{getRank(card)}</span>
                          <span className="card-suit-small">{getSuitSymbol(card)}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </footer>
          </div>
        </div>
      )}

      <div className="toast-container" data-testid="container-toasts">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast ${toast.type}`}>
            {toast.message}
          </div>
        ))}
      </div>
    </>
  );
}

export default App;
