/**
 * API Service for Orvyn Backend
 * Integrates:
 * - Sandbox creation: POST /api/sandbox/start
 * - AI Agent Streaming: POST /api/ai/agent/invoke
 * - Project file listing: GET ${agentUrl}/list-files
 * - Project file reading: GET ${agentUrl}/read-files?files=${path}
 * - Project file updating: PATCH ${agentUrl}/update-files
 */

function normalizeUrl(baseUrl) {
  if (!baseUrl) return '';
  return baseUrl.replace(/\/+$/, '');
}

/**
 * Creates a new sandbox environment.
 * @returns {Promise<{ sandboxId: string, previewUrl: string, agentUrl: string, message: string }>}
 */
export async function createSandbox() {
  const response = await fetch('/api/sandbox/start', {
    method: 'POST',
    headers: {
      'Accept': 'application/json'
    }
  });

  if (!response.ok) {
    let errorDetail = `HTTP ${response.status} ${response.statusText}`;
    try {
      const errorJson = await response.json();
      if (errorJson.message) errorDetail = errorJson.message;
      else if (errorJson.error) errorDetail = errorJson.error;
    } catch {
      // response might not be JSON
    }
    throw new Error(`Failed to create sandbox: ${errorDetail}`);
  }

  const data = await response.json();
  if (!data || !data.sandboxId) {
    throw new Error('Invalid sandbox response: missing sandboxId');
  }

  return {
    sandboxId: data.sandboxId,
    previewUrl: data.previewUrl,
    agentUrl: data.agentUrl,
    message: data.message || 'Sandbox created successfully'
  };
}

/**
 * Lists all project files for a sandbox.
 * @param {string} agentUrl
 * @returns {Promise<string[]>}
 */
export async function listProjectFiles(agentUrl) {
  if (!agentUrl) throw new Error('Cannot list files: agentUrl is missing');
  
  const base = normalizeUrl(agentUrl);
  const targetUrl = `${base}/list-files`;

  const response = await fetch(targetUrl, {
    method: 'GET',
    headers: { 'Accept': 'application/json' }
  });

  if (!response.ok) {
    throw new Error(`Failed to list files: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  if (!data || !Array.isArray(data.files)) {
    throw new Error('Unexpected list-files response structure');
  }

  return data.files;
}

/**
 * Reads content for a specific file.
 * The backend response format is:
 * { "message": "files content", "files": [ { "/src/App.jsx": "actual file content..." } ] }
 * @param {string} agentUrl
 * @param {string} filePath
 * @returns {Promise<string>}
 */
export async function readProjectFile(agentUrl, filePath) {
  if (!agentUrl) throw new Error('Cannot read file: agentUrl is missing');
  if (!filePath) throw new Error('Cannot read file: filePath is missing');

  const base = normalizeUrl(agentUrl);
  const encodedPath = encodeURIComponent(filePath);
  const targetUrl = `${base}/read-files?files=${encodedPath}`;

  const response = await fetch(targetUrl, {
    method: 'GET',
    headers: { 'Accept': 'application/json' }
  });

  if (!response.ok) {
    throw new Error(`Failed to read file "${filePath}": ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  if (!data || !Array.isArray(data.files) || data.files.length === 0) {
    throw new Error(`File content not found in response for "${filePath}"`);
  }

  // The response is an array of objects where the key is the file path (e.g., "/src/App.jsx" or "src/App.jsx")
  const fileObj = data.files[0];
  if (typeof fileObj !== 'object' || fileObj === null) {
    throw new Error(`Invalid file object returned for "${filePath}"`);
  }

  // Find the matching key in the object
  // Path could be "/src/App.jsx", "src/App.jsx", or the exact requested path
  const normalizedRequested = filePath.replace(/^\/+/, '');
  for (const [key, val] of Object.entries(fileObj)) {
    const normalizedKey = key.replace(/^\/+/, '');
    if (normalizedKey === normalizedRequested || key === filePath) {
      return typeof val === 'string' ? val : JSON.stringify(val, null, 2);
    }
  }

  // Fallback: if there's only one entry in the object, return its value
  const values = Object.values(fileObj);
  if (values.length > 0 && typeof values[0] === 'string') {
    return values[0];
  }

  throw new Error(`File content could not be parsed for "${filePath}"`);
}

/**
 * Updates project files in the sandbox workspace.
 * @param {string} agentUrl
 * @param {Array<{ file: string, content: string }>} updates
 * @returns {Promise<any>}
 */
export async function updateProjectFiles(agentUrl, updates) {
  if (!agentUrl) throw new Error('Cannot update files: agentUrl is missing');
  if (!Array.isArray(updates) || updates.length === 0) {
    throw new Error('Updates array cannot be empty');
  }

  const base = normalizeUrl(agentUrl);
  const targetUrl = `${base}/update-files`;

  const response = await fetch(targetUrl, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify({ updates })
  });

  if (!response.ok) {
    throw new Error(`Failed to update files: ${response.status} ${response.statusText}`);
  }

  return await response.json();
}

/**
 * Streams AI agent execution using ReadableStream.
 * Correctly buffers partial lines, parses SSE/JSON stream chunks,
 * and calls onProgress, onComplete, or onError callbacks.
 *
 * @param {string} message
 * @param {string} projectId
 * @param {object} callbacks
 * @param {AbortSignal} [signal]
 */
export async function invokeAgentStream(message, projectId, { onProgress, onComplete, onError }, signal) {
  if (!projectId) {
    onError(new Error('Cannot invoke AI agent: missing projectId (sandboxId)'));
    return;
  }

  try {
    const response = await fetch('/api/ai/agent/invoke', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'text/event-stream, application/json, text/plain, */*'
      },
      body: JSON.stringify({
        message,
        projectId
      }),
      signal
    });

    if (!response.ok) {
      let errorText = `HTTP ${response.status} ${response.statusText}`;
      try {
        const errorJson = await response.json();
        if (errorJson.message) errorText = errorJson.message;
        else if (errorJson.error) errorText = errorJson.error;
      } catch {
        // Not JSON
      }
      throw new Error(`AI invocation failed: ${errorText}`);
    }

    if (!response.body) {
      throw new Error('Response body is null and cannot be streamed');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let completed = false;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      // Keep the last partial line in buffer
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;

        // Handle SSE "data: ..." format
        let payload = trimmed;
        if (payload.startsWith('data:')) {
          payload = payload.slice(5).trim();
        }

        if (!payload || payload === '[DONE]') {
          continue;
        }

        try {
          const parsed = JSON.parse(payload);
          
          if (parsed.success === false || parsed.error) {
            onError(new Error(parsed.message || parsed.error || 'AI agent execution failed'));
            return;
          }

          if (parsed.success === true || parsed.message === 'Agent execution completed') {
            completed = true;
            onProgress(parsed.message || 'Agent execution completed');
            onComplete(parsed);
          } else if (parsed.message) {
            onProgress(parsed.message);
          } else if (typeof parsed === 'string') {
            onProgress(parsed);
          }
        } catch {
          // If not valid JSON, treat as raw text progress message
          if (payload.includes('Agent execution completed')) {
            completed = true;
            onProgress(payload);
            onComplete({ success: true, message: payload });
          } else {
            onProgress(payload);
          }
        }
      }
    }

    // Process any remaining bytes in the buffer
    if (buffer.trim()) {
      const remaining = buffer.trim().replace(/^data:\s*/, '');
      try {
        const parsed = JSON.parse(remaining);
        if (parsed.message) onProgress(parsed.message);
        if (parsed.success === true || parsed.message === 'Agent execution completed') {
          completed = true;
          onComplete(parsed);
        }
      } catch {
        onProgress(remaining);
      }
    }

    if (!completed) {
      onComplete({ success: true, message: 'Execution finished' });
    }
  } catch (err) {
    if (signal && signal.aborted) {
      onProgress('Client stream stopped');
      return;
    }
    onError(err);
  }
}
