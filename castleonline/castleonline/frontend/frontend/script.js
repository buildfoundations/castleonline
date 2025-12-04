/**
 * ============================================
 * Castle Online - Multiplayer Card Game
 * Frontend JavaScript
 * ============================================
 * 
 * HOW TO CONFIGURE FOR DEPLOYMENT:
 * 
 * 1. For LOCAL DEVELOPMENT (running backend on Replit):
 *    - Keep WEBSOCKET_URL as: 'ws://localhost:5000/ws' 
 *    - Or use your Replit dev URL: 'wss://YOUR-PROJECT.replit.dev/ws'
 * 
 * 2. For PRODUCTION (frontend on Netlify, backend on Replit):
 *    - Change WEBSOCKET_URL to your deployed Replit backend:
 *      const WEBSOCKET_URL = 'wss://YOUR-REPLIT-PROJECT.replit.dev/ws';
 *    - Make sure to use 'wss://' (secure WebSocket) for HTTPS sites
 * 
 * 3. The backend should be running at all times for the game to work
 * 
 * ============================================
 */

// WebSocket Configuration
// CHANGE THIS URL to your Replit backend URL when deploying to Netlify
const WEBSOCKET_URL = (() => {
    // Auto-detect: use current host for development, or set your production URL
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    
    // For local development with Replit
    if (window.location.hostname === 'localhost' || window.location.hostname.includes('replit')) {
        return `${protocol}//${window.location.host}/ws`;
    }
    
    // FOR NETLIFY DEPLOYMENT: Replace this with your Replit backend URL
    // Example: return 'wss://castle-online.your-username.repl.co/ws';
    return `${protocol}//${window.location.host}/ws`;
})();

// Game State
const gameState = {
    socket: null,
    connected: false,
    playerId: null,
    playerName: '',
    roomId: null,
    isHost: false,
    players: [],
    myCards: [],
    gameStarted: false,
    currentTurn: null,
    deckCount: 52
};

// DOM Elements
const elements = {
    // Screens
    menuScreen: document.getElementById('menu-screen'),
    waitingScreen: document.getElementById('waiting-screen'),
    gameScreen: document.getElementById('game-screen'),
    
    // Menu elements
    mainMenu: document.getElementById('main-menu'),
    joinMenu: document.getElementById('join-menu'),
    playerNameInput: document.getElementById('player-name-input'),
    createRoomBtn: document.getElementById('create-room-btn'),
    joinRoomBtn: document.getElementById('join-room-btn'),
    roomIdInput: document.getElementById('room-id-input'),
    confirmJoinBtn: document.getElementById('confirm-join-btn'),
    backBtn: document.getElementById('back-btn'),
    connectionStatus: document.getElementById('connection-status'),
    
    // Waiting room elements
    displayRoomId: document.getElementById('display-room-id'),
    copyRoomIdBtn: document.getElementById('copy-room-id-btn'),
    playerCount: document.getElementById('player-count'),
    playersList: document.getElementById('players-list'),
    startGameBtn: document.getElementById('start-game-btn'),
    leaveRoomBtn: document.getElementById('leave-room-btn'),
    
    // Game elements
    gameRoomId: document.getElementById('game-room-id'),
    turnIndicator: document.getElementById('turn-indicator'),
    gameConnection: document.getElementById('game-connection'),
    opponentsArea: document.getElementById('opponents-area'),
    deckCount: document.getElementById('deck-count'),
    playArea: document.getElementById('play-area'),
    myName: document.getElementById('my-name'),
    myCardCount: document.getElementById('my-card-count'),
    myHand: document.getElementById('my-hand'),
    
    // Toast
    toastContainer: document.getElementById('toast-container')
};

// ============================================
// UTILITY FUNCTIONS
// ============================================

function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    elements.toastContainer.appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

function showScreen(screen) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    screen.classList.add('active');
}

function updateConnectionStatus(connected, connecting = false) {
    const dot = elements.connectionStatus.querySelector('.status-dot');
    const text = elements.connectionStatus.querySelector('.status-text');
    
    dot.className = 'status-dot';
    if (connected) {
        dot.classList.add('connected');
        text.textContent = 'Connected';
    } else if (connecting) {
        dot.classList.add('connecting');
        text.textContent = 'Connecting...';
    } else {
        dot.classList.add('disconnected');
        text.textContent = 'Disconnected';
    }
}

function getCardSuitSymbol(suit) {
    const symbols = {
        'hearts': '\u2665',
        'diamonds': '\u2666',
        'clubs': '\u2663',
        'spades': '\u2660'
    };
    return symbols[suit] || suit;
}

function getCardColor(suit) {
    return (suit === 'hearts' || suit === 'diamonds') ? 'red' : 'black';
}

function createCardElement(card, index) {
    const cardEl = document.createElement('div');
    cardEl.className = `playing-card ${getCardColor(card.suit)}`;
    cardEl.dataset.index = index;
    cardEl.dataset.testid = `card-${card.rank}-${card.suit}`;
    
    const suitSymbol = getCardSuitSymbol(card.suit);
    
    cardEl.innerHTML = `
        <div class="card-corner top-left">
            <span class="card-rank">${card.rank}</span>
            <span class="card-suit-small">${suitSymbol}</span>
        </div>
        <div class="card-suit-center">${suitSymbol}</div>
        <div class="card-corner bottom-right">
            <span class="card-rank">${card.rank}</span>
            <span class="card-suit-small">${suitSymbol}</span>
        </div>
    `;
    
    cardEl.addEventListener('click', () => toggleCardSelection(cardEl));
    
    return cardEl;
}

function toggleCardSelection(cardEl) {
    cardEl.classList.toggle('selected');
}

function getInitials(name) {
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
}

// ============================================
// WEBSOCKET CONNECTION
// ============================================

function connectWebSocket() {
    updateConnectionStatus(false, true);
    
    try {
        gameState.socket = new WebSocket(WEBSOCKET_URL);
        
        gameState.socket.onopen = () => {
            gameState.connected = true;
            updateConnectionStatus(true);
            showToast('Connected to server', 'success');
        };
        
        gameState.socket.onclose = () => {
            gameState.connected = false;
            updateConnectionStatus(false);
            showToast('Disconnected from server', 'error');
            
            // Attempt to reconnect after 3 seconds
            setTimeout(() => {
                if (!gameState.connected) {
                    connectWebSocket();
                }
            }, 3000);
        };
        
        gameState.socket.onerror = (error) => {
            console.error('WebSocket error:', error);
            showToast('Connection error', 'error');
        };
        
        gameState.socket.onmessage = (event) => {
            try {
                const message = JSON.parse(event.data);
                handleServerMessage(message);
            } catch (e) {
                console.error('Failed to parse message:', e);
            }
        };
    } catch (error) {
        console.error('Failed to connect:', error);
        updateConnectionStatus(false);
        showToast('Failed to connect to server', 'error');
    }
}

function sendMessage(type, data = {}) {
    if (gameState.socket && gameState.socket.readyState === WebSocket.OPEN) {
        gameState.socket.send(JSON.stringify({ type, ...data }));
    } else {
        showToast('Not connected to server', 'error');
    }
}

// ============================================
// MESSAGE HANDLERS
// ============================================

function handleServerMessage(message) {
    console.log('Received:', message);
    
    switch (message.type) {
        case 'room_created':
            handleRoomCreated(message);
            break;
        case 'room_joined':
            handleRoomJoined(message);
            break;
        case 'player_joined':
            handlePlayerJoined(message);
            break;
        case 'player_left':
            handlePlayerLeft(message);
            break;
        case 'game_started':
            handleGameStarted(message);
            break;
        case 'cards_dealt':
            handleCardsDealt(message);
            break;
        case 'game_state':
            handleGameState(message);
            break;
        case 'error':
            showToast(message.message, 'error');
            break;
        default:
            console.log('Unknown message type:', message.type);
    }
}

function handleRoomCreated(message) {
    gameState.roomId = message.roomId;
    gameState.playerId = message.playerId;
    gameState.isHost = true;
    gameState.players = message.players || [];
    
    updateWaitingRoom();
    showScreen(elements.waitingScreen);
    showToast('Room created!', 'success');
}

function handleRoomJoined(message) {
    gameState.roomId = message.roomId;
    gameState.playerId = message.playerId;
    gameState.isHost = message.isHost;
    gameState.players = message.players || [];
    
    updateWaitingRoom();
    showScreen(elements.waitingScreen);
    showToast('Joined room!', 'success');
}

function handlePlayerJoined(message) {
    gameState.players = message.players || [];
    updateWaitingRoom();
    showToast(`${message.playerName} joined the room`, 'info');
}

function handlePlayerLeft(message) {
    gameState.players = message.players || [];
    gameState.isHost = message.newHostId === gameState.playerId;
    
    if (gameState.gameStarted) {
        updateGameScreen();
    } else {
        updateWaitingRoom();
    }
    showToast(`${message.playerName} left the room`, 'info');
}

function handleGameStarted(message) {
    gameState.gameStarted = true;
    gameState.currentTurn = message.currentTurn;
    gameState.deckCount = message.deckCount;
    
    showScreen(elements.gameScreen);
    updateGameScreen();
    showToast('Game started!', 'success');
}

function handleCardsDealt(message) {
    gameState.myCards = message.cards || [];
    gameState.deckCount = message.deckCount;
    gameState.players = message.players || gameState.players;
    
    renderMyHand();
    updateGameScreen();
}

function handleGameState(message) {
    gameState.players = message.players || gameState.players;
    gameState.currentTurn = message.currentTurn;
    gameState.deckCount = message.deckCount;
    gameState.gameStarted = message.gameStarted;
    
    if (message.myCards) {
        gameState.myCards = message.myCards;
        renderMyHand();
    }
    
    updateGameScreen();
}

// ============================================
// UI UPDATE FUNCTIONS
// ============================================

function updateWaitingRoom() {
    // Update room ID display
    const roomIdText = elements.displayRoomId.querySelector('.room-id-text');
    roomIdText.textContent = gameState.roomId || '-----';
    
    // Update player count
    const count = gameState.players.length;
    elements.playerCount.querySelector('span').textContent = `${count} Player${count !== 1 ? 's' : ''}`;
    
    // Update players list
    if (gameState.players.length === 0) {
        elements.playersList.innerHTML = `
            <div class="empty-state">
                <span class="waiting-dots">Waiting for players</span>
            </div>
        `;
    } else {
        elements.playersList.innerHTML = gameState.players.map(player => `
            <div class="player-card" data-testid="player-card-${player.id}">
                <div class="player-avatar">${getInitials(player.name)}</div>
                <div class="player-details">
                    <div class="player-name-display">${escapeHtml(player.name)}</div>
                    <div class="player-status">${player.id === gameState.playerId ? 'You' : 'Ready'}</div>
                </div>
                ${player.isHost ? '<span class="host-badge">Host</span>' : ''}
            </div>
        `).join('');
    }
    
    // Show/hide start button for host
    if (gameState.isHost) {
        elements.startGameBtn.classList.remove('hidden');
        elements.startGameBtn.disabled = gameState.players.length < 2;
    } else {
        elements.startGameBtn.classList.add('hidden');
    }
}

function updateGameScreen() {
    // Update room ID
    elements.gameRoomId.querySelector('.chip-value').textContent = gameState.roomId || '-----';
    
    // Update deck count
    elements.deckCount.textContent = gameState.deckCount;
    
    // Update my name and card count
    elements.myName.textContent = gameState.playerName || 'You';
    elements.myCardCount.textContent = `${gameState.myCards.length} cards`;
    
    // Update turn indicator
    const currentPlayer = gameState.players.find(p => p.id === gameState.currentTurn);
    if (currentPlayer) {
        if (gameState.currentTurn === gameState.playerId) {
            elements.turnIndicator.textContent = "Your Turn!";
            elements.turnIndicator.classList.add('my-turn');
        } else {
            elements.turnIndicator.textContent = `${currentPlayer.name}'s Turn`;
            elements.turnIndicator.classList.remove('my-turn');
        }
    } else {
        elements.turnIndicator.textContent = 'Waiting...';
        elements.turnIndicator.classList.remove('my-turn');
    }
    
    // Update opponents
    renderOpponents();
}

function renderOpponents() {
    const opponents = gameState.players.filter(p => p.id !== gameState.playerId);
    
    if (opponents.length === 0) {
        elements.opponentsArea.innerHTML = '';
        return;
    }
    
    elements.opponentsArea.innerHTML = opponents.map(player => `
        <div class="opponent-box ${player.id === gameState.currentTurn ? 'current-turn' : ''}" 
             data-testid="opponent-box-${player.id}">
            <div class="opponent-avatar">${getInitials(player.name)}</div>
            <div class="opponent-name">${escapeHtml(player.name)}</div>
            <div class="opponent-card-count" data-testid="opponent-cards-${player.id}">${player.cardCount || 0}</div>
        </div>
    `).join('');
}

function renderMyHand() {
    if (gameState.myCards.length === 0) {
        elements.myHand.innerHTML = '<div class="empty-hand">No cards dealt yet</div>';
        return;
    }
    
    elements.myHand.innerHTML = '';
    gameState.myCards.forEach((card, index) => {
        const cardEl = createCardElement(card, index);
        elements.myHand.appendChild(cardEl);
    });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ============================================
// EVENT HANDLERS
// ============================================

function setupEventListeners() {
    // Create Room
    elements.createRoomBtn.addEventListener('click', () => {
        const name = elements.playerNameInput.value.trim();
        if (!name) {
            showToast('Please enter your name', 'error');
            elements.playerNameInput.focus();
            return;
        }
        
        if (!gameState.connected) {
            showToast('Not connected to server', 'error');
            return;
        }
        
        gameState.playerName = name;
        sendMessage('create_room', { playerName: name });
    });
    
    // Show Join Menu
    elements.joinRoomBtn.addEventListener('click', () => {
        const name = elements.playerNameInput.value.trim();
        if (!name) {
            showToast('Please enter your name first', 'error');
            elements.playerNameInput.focus();
            return;
        }
        
        gameState.playerName = name;
        elements.mainMenu.classList.add('hidden');
        elements.joinMenu.classList.remove('hidden');
        elements.roomIdInput.focus();
    });
    
    // Back to Main Menu
    elements.backBtn.addEventListener('click', () => {
        elements.joinMenu.classList.add('hidden');
        elements.mainMenu.classList.remove('hidden');
    });
    
    // Confirm Join
    elements.confirmJoinBtn.addEventListener('click', () => {
        const roomId = elements.roomIdInput.value.trim().toUpperCase();
        if (roomId.length !== 5) {
            showToast('Room ID must be 5 characters', 'error');
            return;
        }
        
        if (!gameState.connected) {
            showToast('Not connected to server', 'error');
            return;
        }
        
        sendMessage('join_room', { 
            roomId: roomId,
            playerName: gameState.playerName 
        });
    });
    
    // Room ID Input - auto uppercase
    elements.roomIdInput.addEventListener('input', (e) => {
        e.target.value = e.target.value.toUpperCase();
    });
    
    // Copy Room ID
    elements.copyRoomIdBtn.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(gameState.roomId);
            showToast('Room ID copied!', 'success');
        } catch (err) {
            showToast('Failed to copy', 'error');
        }
    });
    
    // Start Game (Host only)
    elements.startGameBtn.addEventListener('click', () => {
        if (gameState.isHost && gameState.players.length >= 2) {
            sendMessage('start_game');
        }
    });
    
    // Leave Room
    elements.leaveRoomBtn.addEventListener('click', () => {
        sendMessage('leave_room');
        resetGameState();
        showScreen(elements.menuScreen);
        elements.joinMenu.classList.add('hidden');
        elements.mainMenu.classList.remove('hidden');
    });
    
    // Handle Enter key on inputs
    elements.playerNameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            elements.createRoomBtn.click();
        }
    });
    
    elements.roomIdInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            elements.confirmJoinBtn.click();
        }
    });
}

function resetGameState() {
    gameState.roomId = null;
    gameState.isHost = false;
    gameState.players = [];
    gameState.myCards = [];
    gameState.gameStarted = false;
    gameState.currentTurn = null;
    gameState.deckCount = 52;
}

// ============================================
// INITIALIZATION
// ============================================

function init() {
    setupEventListeners();
    connectWebSocket();
    showScreen(elements.menuScreen);
    
    console.log('Castle Online initialized');
    console.log('WebSocket URL:', WEBSOCKET_URL);
}

// Start the application when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
