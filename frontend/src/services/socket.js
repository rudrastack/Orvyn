import { io } from 'socket.io-client';

/**
 * Socket.IO client manager for Orvyn Sandbox Terminal
 * Maintains a single active socket connection per sandbox.
 */
let activeSocket = null;
let currentSandboxId = null;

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

  // If already connected to this sandbox, don't duplicate
  if (activeSocket && currentSandboxId === sandboxId && activeSocket.connected) {
    return activeSocket;
  }

  // Disconnect previous socket if exists
  disconnectTerminalSocket();

  currentSandboxId = sandboxId;

  try {
    // In Vite dev, connecting to current origin routes through the proxy for /socket.io
    const socket = io({
      path: '/socket.io/',
      query: {
        sandboxId: sandboxId
      },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000
    });

    socket.on('connect', () => {
      // Socket connected to server
    });

    socket.on('connected', (payload) => {
      if (onConnected) {
        onConnected(payload);
      }
    });

    socket.on('terminal-output', (data) => {
      if (onOutput && data) {
        onOutput(typeof data === 'string' ? data : String(data));
      }
    });

    socket.on('disconnect', (reason) => {
      if (onDisconnect) {
        onDisconnect(reason);
      }
    });

    socket.on('connect_error', (err) => {
      if (onError) {
        onError(err.message || 'Terminal connection failed');
      }
    });

    activeSocket = socket;
    return socket;
  } catch (err) {
    if (onError) onError(err.message || 'Failed to initialize socket');
    return null;
  }
}

export function sendTerminalInput(input) {
  if (!activeSocket || !activeSocket.connected) {
    console.warn('Terminal socket is not connected');
    return false;
  }
  
  // Format input: ensure proper return carriage if sending a command
  activeSocket.emit('terminal-input', input);
  return true;
}

export function disconnectTerminalSocket() {
  if (activeSocket) {
    activeSocket.removeAllListeners();
    activeSocket.disconnect();
    activeSocket = null;
    currentSandboxId = null;
  }
}

export function isTerminalConnected() {
  return !!(activeSocket && activeSocket.connected);
}
