

import { createSlice } from '@reduxjs/toolkit';

const MAX_TERMINAL_CHUNKS = 500;

const initialState = {
  status: 'disconnected',
  logs: ['Orvyn sandbox terminal ready.'],
  isOpen: false,
  error: null,

  // Metadata used by xterm.js to receive new output incrementally.
  latestOutput: '',
  outputSequence: 0,
  clearVersion: 0
};

export const terminalSlice = createSlice({
  name: 'terminal',
  initialState,
  reducers: {
    setTerminalStatus: (state, action) => {
      state.status = action.payload;

      if (action.payload === 'connected') {
        state.error = null;
      }
    },

    appendTerminalOutput: (state, action) => {
      const text = action.payload;
      if (typeof text !== 'string' || !text) return;

      // Preserve the complete raw PTY chunk. Do not split on newlines.
      state.logs.push(text);
      state.latestOutput = text;
      state.outputSequence += 1;

      if (state.logs.length > MAX_TERMINAL_CHUNKS) {
        state.logs = state.logs.slice(-MAX_TERMINAL_CHUNKS);
      }
    },

    setTerminalError: (state, action) => {
      state.status = 'error';
      state.error = action.payload;

      const errorText = `\r\n[Error]: ${action.payload}\r\n`;

      state.logs.push(errorText);
      state.latestOutput = errorText;
      state.outputSequence += 1;
    },

    clearTerminalLogs: (state) => {
      state.logs = [];
      state.latestOutput = '';
      state.clearVersion += 1;
    },

    setTerminalOpen: (state, action) => {
      state.isOpen = action.payload;
    },

    toggleTerminal: (state) => {
      state.isOpen = !state.isOpen;
    }
  }
});

export const {
  setTerminalStatus,
  appendTerminalOutput,
  setTerminalError,
  clearTerminalLogs,
  setTerminalOpen,
  toggleTerminal
} = terminalSlice.actions;

export default terminalSlice.reducer;
