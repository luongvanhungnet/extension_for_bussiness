export interface WorkerEnv {
  OPENAI_API_KEY?: string;
  GEMINI_API_KEY?: string;
  DEEPSEEK_API_KEY?: string;
  AI_PROVIDER_PRIORITY?: string;
}

export interface ExtractPayload {
  content: string;
  schema?: Record<string, string>;
  prompt?: string;
}

export interface ExtractResult {
  provider: string;
  data: unknown;
}

const REQUEST_TIMEOUT_MS = 25_000;

function buildSystemPrompt(schema?: Record<string, string>): string {
  const schemaText = schema
    ? `Extract data matching this JSON schema: ${JSON.stringify(schema)}.`
    : 'Extract structured tabular data as JSON.';
  return `${schemaText} Return only valid JSON with a top-level "rows" array.`;
}

async function callOpenAICompatible(
  endpoint: string,
  apiKey: string,
  model: string,
  payload: ExtractPayload,
): Promise<unknown> {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: buildSystemPrompt(payload.schema) },
        { role: 'user', content: payload.prompt ? `${payload.prompt}\n\n${payload.content}` : payload.content },
      ],
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`Provider HTTP ${response.status}`);
  }

  const body = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const rawContent = body.choices?.[0]?.message?.content;
  if (!rawContent) {
    throw new Error('Empty response from provider');
  }

  return JSON.parse(rawContent) as unknown;
}

async function callGemini(apiKey: string, payload: ExtractPayload): Promise<unknown> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              text: `${buildSystemPrompt(payload.schema)}\n\n${payload.prompt ?? ''}\n\n${payload.content}`,
            },
          ],
        },
      ],
      generationConfig: { responseMimeType: 'application/json' },
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`Gemini HTTP ${response.status}`);
  }

  const body = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const rawText = body.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Empty response from Gemini');
  }

  return JSON.parse(rawText) as unknown;
}

function getProviderOrder(env: WorkerEnv): string[] {
  const configured = env.AI_PROVIDER_PRIORITY
    ? env.AI_PROVIDER_PRIORITY.split(',').map((p) => p.trim().toLowerCase()).filter(Boolean)
    : ['openai', 'gemini'];

  const withoutDeepseek = configured.filter((p) => p !== 'deepseek');
  return [...withoutDeepseek, 'deepseek'];
}

async function invokeProvider(
  provider: string,
  env: WorkerEnv,
  payload: ExtractPayload,
): Promise<unknown | null> {
  if (provider === 'openai' && env.OPENAI_API_KEY) {
    return callOpenAICompatible(
      'https://api.openai.com/v1/chat/completions',
      env.OPENAI_API_KEY,
      'gpt-4o-mini',
      payload,
    );
  }
  if (provider === 'gemini' && env.GEMINI_API_KEY) {
    return callGemini(env.GEMINI_API_KEY, payload);
  }
  if (provider === 'deepseek' && env.DEEPSEEK_API_KEY) {
    return callOpenAICompatible(
      'https://api.deepseek.com/v1/chat/completions',
      env.DEEPSEEK_API_KEY,
      'deepseek-chat',
      payload,
    );
  }
  return null;
}

/**
 * Extracts structured JSON from content using configured AI providers in priority order,
 * falling back to DeepSeek as the final fallback.
 */
export async function extractWithFallback(
  payload: ExtractPayload,
  env: WorkerEnv,
): Promise<ExtractResult> {
  const providers = getProviderOrder(env);
  const errors: string[] = [];

  for (const provider of providers) {
    try {
      const data = await invokeProvider(provider, env, payload);
      if (data !== null) {
        return { provider, data };
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      errors.push(`${provider}: ${message}`);
    }
  }

  throw new Error(`All AI providers failed (${errors.join('; ') || 'no API keys configured'})`);
}
