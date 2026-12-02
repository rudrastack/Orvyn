/**
 * API Service for Orvyn Backend
 * Integrates:
 * - Project creation: POST /api/sandbox/project
 * - Sandbox startup: POST /api/sandbox/start
 * - Recent projects listing: GET /api/sandbox/projects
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
 * Builds request headers with authentication token if available.
 * Also configures JSON accept headers.
 */
function getAuthHeaders(customHeaders = {}) {
  const headers = {
    'Accept': 'application/json',
    ...customHeaders
  };

  try {
    const token =
      localStorage.getItem('token') ||
      localStorage.getItem('auth_token') ||
      localStorage.getItem('orvyn_token');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  } catch {
    // localStorage might not be accessible
  }

  return headers;
}

/**
 * Helper to extract error message from API response
 */
async function extractErrorMessage(response, defaultMsg) {
  let errorDetail = `HTTP ${response.status} ${response.statusText}`;
  try {
    const data = await response.json();
    if (data.message) errorDetail = data.message;
    else if (data.error) errorDetail = data.error;
  } catch {
    // Non-JSON response
  }
  return `${defaultMsg}: ${errorDetail}`;
}

/**
 * Fetches the currently authenticated user via HTTP-only JWT cookie.
 * @returns {Promise<{ authenticated: boolean, user: { id: string, name: string, email: string, avatar: string } | null }>}
 */
export async function fetchCurrentUser() {
  const response = await fetch('/api/auth/me', {
    method: 'GET',
    headers: { 'Accept': 'application/json' },
    credentials: 'include'
  });

  if (response.status === 401) {
    return { authenticated: false, user: null };
  }

  if (!response.ok) {
    throw new Error(await extractErrorMessage(response, 'Failed to verify session'));
  }

  const data = await response.json();
  if (!data || !data.user) {
    return { authenticated: false, user: null };
  }

  return {
    authenticated: true,
    user: data.user
  };
}

/**
 * Logs out the current user by invalidating the HTTP-only auth cookie.
 * @returns {Promise<void>}
 */
export async function logoutUser() {
  const response = await fetch('/api/auth/logout', {
    method: 'POST',
    headers: { 'Accept': 'application/json' },
    credentials: 'include'
  });

  if (!response.ok) {
    throw new Error(await extractErrorMessage(response, 'Failed to log out'));
  }
}

/**
 * API 1: Creates a new project in MongoDB.
 * @param {string} title
 * @returns {Promise<{ message: string, project: { _id: string, title: string, user: string, __v: number } }>}
 */
export async function createProject(title) {
  const trimmedTitle = typeof title === 'string' ? title.trim() : '';
  if (!trimmedTitle) {
    throw new Error('Project name cannot be empty');
  }

  const response = await fetch('/api/sandbox/project', {
    method: 'POST',
    headers: getAuthHeaders({
      'Content-Type': 'application/json'
    }),
    credentials: 'include',
    body: JSON.stringify({ title: trimmedTitle })
  });

  if (!response.ok) {
    throw new Error(await extractErrorMessage(response, 'Failed to create project'));
  }

  const data = await response.json();
  if (!data || !data.project || !data.project._id) {
    throw new Error('Invalid project response from server: missing project _id');
  }

  return {
    message: data.message || 'Project created successfully',
    project: data.project
  };
}

/**
 * API 2: Starts a sandbox container environment for a specific project.
 * @param {string} projectId - The MongoDB _id of the project
 * @returns {Promise<{ sandboxId: string, projectId: string, previewUrl: string, agentUrl: string, message: string }>}
 */
export async function startSandbox(projectId) {
  if (!projectId || typeof projectId !== 'string') {
    throw new Error('Project ID is required to start sandbox');
  }

  const response = await fetch('/api/sandbox/start', {
    method: 'POST',
    headers: getAuthHeaders({
      'Content-Type': 'application/json'
    }),
    credentials: 'include',
    body: JSON.stringify({ projectId: projectId.trim() })
  });

  if (!response.ok) {
    throw new Error(await extractErrorMessage(response, 'Failed to start sandbox'));
  }

  const data = await response.json();
  if (!data || !data.sandboxId) {
    throw new Error('Invalid sandbox response: missing sandboxId');
  }

  return {
    sandboxId: data.sandboxId,
    projectId: data.projectId || projectId,
    previewUrl: data.previewUrl,
    agentUrl: data.agentUrl,
    message: data.message || 'Sandbox environment created successfully'
  };
}

/**
 * Backwards compatibility alias for startSandbox
 */
export async function createSandbox(projectId) {
  if (!projectId) {
    // Create a temporary project if no projectId supplied
    const { project } = await createProject('Quick Project');
    return await startSandbox(project._id);
  }
  return await startSandbox(projectId);
}

/**
 * API 3: Retrieves user's recent projects.
 * @returns {Promise<{ message: string, projects: Array<{ _id: string, title: string, user: string, __v: number, createdAt?: string }> }>}
 */
export async function getRecentProjects() {
  const response = await fetch('/api/sandbox/projects', {
    method: 'GET',
    headers: getAuthHeaders(),
    credentials: 'include'
  });

  if (!response.ok) {
    throw new Error(await extractErrorMessage(response, 'Failed to retrieve projects'));
  }

  const data = await response.json();
  if (!data || !Array.isArray(data.projects)) {
    throw new Error('Invalid projects response structure');
  }

  return {
    message: data.message || 'Projects retrieved successfully',
    projects: data.projects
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

  const fileObj = data.files[0];
  if (typeof fileObj !== 'object' || fileObj === null) {
    throw new Error(`Invalid file object returned for "${filePath}"`);
  }

  // Find the matching key in the object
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
 * Sanitizes and formats raw AI backend or model error messages into clean,
 * actionable, human-readable notifications.
 *
 * @param {string|Error} rawError
 * @returns {string}
 */
export function formatAiErrorMessage(rawError) {
  if (!rawError) return 'An unexpected error occurred during AI execution.';
  const text = typeof rawError === 'string' ? rawError : (rawError.message || String(rawError));

  // 503 Service Unavailable / High demand spikes
  if (text.includes('503') || text.includes('Service Unavailable') || text.includes('high demand') || text.includes('Spikes in demand')) {
    return 'The AI service is temporarily experiencing high traffic demand (503 Service Unavailable). Please retry in a few moments.';
  }

  // 429 Quota / Rate limit
  if (text.includes('429') || text.includes('quota') || text.includes('ResourceExhausted')) {
    return 'AI request limit reached (429 Rate Limit). Please wait a moment and try again.';
  }

  // 401 / 403 Authentication
  if (text.includes('401') || text.includes('403') || text.includes('API_KEY_INVALID') || text.includes('unauthenticated')) {
    return 'AI authentication failed. Please check your GEMINI_API_KEY configuration.';
  }

  // Connection timeout / network failure
  if (text.includes('ECONNRESET') || text.includes('ETIMEDOUT') || text.includes('Failed to fetch') || text.includes('NetworkError')) {
    return 'Connection to the AI service timed out. Please check your network and try again.';
  }

  // Sanitize internal Google endpoints and raw prefixes
  const cleaned = text
    .replace(/^AI invocation failed:\s*/i, '')
    .replace(/\[GoogleGenerativeAI Error\]:\s*/i, '')
    .replace(/Error fetching from https?:\/\/[^\s:]+:\s*/i, '')
    .trim();

  return cleaned || 'AI agent execution failed. Please try again.';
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
      headers: getAuthHeaders({
        'Content-Type': 'application/json',
        'Accept': 'text/event-stream, application/json, text/plain, */*'
      }),
      credentials: 'include',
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
      throw new Error(formatAiErrorMessage(errorText));
    }

    if (!response.body) {
      throw new Error('Response body is null and cannot be streamed');
    }

    const reader = response.body.getReader();
    if (signal) {
      signal.addEventListener('abort', () => {
        reader.cancel().catch(() => { });
      }, { once: true });
    }
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let completed = false;

    while (true) {
      const { done, value } = await reader.read();
      if (done || signal?.aborted) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;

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
            const friendlyErr = formatAiErrorMessage(parsed.message || parsed.error);
            onError(new Error(friendlyErr));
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
      onComplete({ success: false, aborted: true, message: 'Client stream stopped' });
      return;
    }
    onError(new Error(formatAiErrorMessage(err)));
  }
}
