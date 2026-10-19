import { io } from 'socket.io-client';

/**
 * Socket.IO client manager for Orvyn Sandbox Terminal
 * Maintains a single active socket connection per active sandbox using polling transport.
 */
let activeSocket = null;
let currentSandboxId = null;
let currentCallbacks = {
  onConnected: null,
  onOutput: null,
  onDisconnect: null,
  onError: null
};

export function connectTerminalSocket({
  sandboxId,
  onConnected,
  onOutput,
  onDisconnect,
  onError
}) {
  if (!sandboxId) {
    if (onError) onError('Cannot connect terminal: sandboxId is required');
    return null;
  }

  // Update current callbacks so listeners remain fresh
  currentCallbacks = {
    onConnected,
    onOutput,
    onDisconnect,
    onError
  };

  // If already connecting or connected to this sandbox, reuse the active connection
  if (activeSocket && currentSandboxId === sandboxId) {
    if (activeSocket.connected && onConnected) {
      onConnected({ success: true, message: 'Orvyn sandbox agent connected' });
    }
    return activeSocket;
  }

  // Disconnect previous socket if switching sandboxes
  disconnectTerminalSocket();

  currentSandboxId = sandboxId;

  try {
    // Configure Socket.IO with polling transport only, disabling websocket upgrades
    const socket = io({
      path: '/socket.io/',
      query: {
        sandboxId: sandboxId
      },
      transports: ['polling'],
      upgrade: false,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      timeout: 10000
    });

    socket.on('connect', () => {
      // Socket HTTP polling handshake succeeded
    });

    socket.on('connected', (payload) => {
      if (currentCallbacks.onConnected) {
        currentCallbacks.onConnected(payload);
      }
    });

    socket.on('terminal-output', (data) => {
      if (currentCallbacks.onOutput && data) {
        currentCallbacks.onOutput(typeof data === 'string' ? data : String(data));
      }
    });

    socket.on('disconnect', (reason) => {
      if (currentCallbacks.onDisconnect) {
        currentCallbacks.onDisconnect(reason);
      }
    });

    socket.on('connect_error', (err) => {
      if (currentCallbacks.onError) {
        currentCallbacks.onError(err?.message || 'Terminal connection error');
      }
    });

    activeSocket = socket;
    return socket;
  } catch (err) {
    if (currentCallbacks.onError) {
      currentCallbacks.onError(err?.message || 'Failed to initialize socket');
    }
    return null;
  }
}

export function sendTerminalInput(input) {
  if (!activeSocket || !activeSocket.connected) {
    console.warn('Terminal socket is not connected');
    return false;
  }

  activeSocket.emit('terminal-input', input);
  return true;
}

export function disconnectTerminalSocket() {
  if (activeSocket) {
    activeSocket.removeAllListeners();
    activeSocket.disconnect();
    activeSocket = null;
    currentSandboxId = null;
    currentCallbacks = {
      onConnected: null,
      onOutput: null,
      onDisconnect: null,
      onError: null
    };
  }
}

export function isTerminalConnected() {
  return !!(activeSocket && activeSocket.connected);
}
