import fs from 'fs';
import path from 'path';

export interface GeminiInlinePart {
  mimeType: string;
  dataBase64: string;
}

export interface AiSettingsState {
  apiKey: string;
  model: string;
  institutionName?: string;
  institutionAddress?: string;
  institutionEmail?: string;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const SETTINGS_FILE = path.join(DATA_DIR, 'ai-settings.json');

export const AVAILABLE_GEMINI_MODELS = [
  { id: 'gemini-3.1-flash-lite', name: 'Gemini 3.1 Flash Lite (Recommended)' },
  { id: 'gemini-3-flash-preview', name: 'Gemini 3 Flash Preview' },
  { id: 'gemini-3.1-flash-lite-preview', name: 'Gemini 3.1 Flash Lite Preview' },
  { id: 'gemini-flash-lite-latest', name: 'Gemini Flash Lite Latest' },
  { id: 'gemini-flash-latest', name: 'Gemini Flash Latest' },
];

const FALLBACK_MODELS = [
  'gemini-3.1-flash-lite',
  'gemini-3-flash-preview',
  'gemini-3.1-flash-lite-preview',
  'gemini-flash-lite-latest',
  'gemini-flash-latest',
];

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readSettingsFile(): Partial<AiSettingsState> {
  try {
    if (fs.existsSync(SETTINGS_FILE)) {
      return JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf-8'));
    }
  } catch {
    // ignore corrupt settings file
  }
  return {};
}

export function saveAiSettings(update: Partial<AiSettingsState>): AiSettingsState {
  ensureDataDir();
  const current = readSettingsFile();
  const next: AiSettingsState = {
    apiKey: update.apiKey !== undefined ? update.apiKey.trim() : (current.apiKey || ''),
    model: update.model !== undefined ? update.model.trim() : (current.model || 'gemini-3.1-flash-lite'),
    institutionName: update.institutionName !== undefined ? update.institutionName : current.institutionName,
    institutionAddress: update.institutionAddress !== undefined ? update.institutionAddress : current.institutionAddress,
    institutionEmail: update.institutionEmail !== undefined ? update.institutionEmail : current.institutionEmail,
  };
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(next, null, 2), 'utf-8');
  return next;
}

function readKeyFromEnvFile(filePath: string): string {
  try {
    if (!fs.existsSync(filePath)) return '';
    const lines = fs.readFileSync(filePath, 'utf-8').split(/\r?\n/);
    for (const line of lines) {
      const m = line.match(/^GEMINI_API_KEY=(.+)$/);
      if (m && m[1]) {
        const val = m[1].trim().replace(/^["']|["']$/g, '');
        if (val && !val.includes('your_gemini_api_key')) return val;
      }
    }
  } catch {
    // ignore
  }
  return '';
}

export function getEffectiveAiConfig(): {
  apiKey: string;
  source: 'DATABASE' | 'ENVIRONMENT' | 'NONE';
  maskedKey: string;
  model: string;
  institutionName?: string;
  institutionAddress?: string;
  institutionEmail?: string;
} {
  const saved = readSettingsFile();
  const savedKey = saved.apiKey?.trim() || '';
  const envKey =
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_API_KEY?.trim() ||
    readKeyFromEnvFile(path.resolve(process.cwd(), '.env')) ||
    readKeyFromEnvFile(path.resolve(process.cwd(), '../.env')) ||
    readKeyFromEnvFile(path.resolve(process.cwd(), '../../.env')) ||
    readKeyFromEnvFile(path.resolve(process.cwd(), '../AI Integration/Evaluate AI/.env')) ||
    readKeyFromEnvFile(path.resolve(process.cwd(), '../AI Integration/EdugenAi/edugeniai/.env')) ||
    readKeyFromEnvFile(path.resolve(process.cwd(), '../AI Integration/QUESTION PAPER GENERATOR/server/.env')) ||
    '';

  const apiKey = savedKey || envKey;
  const source: 'DATABASE' | 'ENVIRONMENT' | 'NONE' = savedKey
    ? 'DATABASE'
    : envKey
      ? 'ENVIRONMENT'
      : 'NONE';

  const maskedKey = apiKey
    ? apiKey.length > 10
      ? `${apiKey.slice(0, 6)}...${apiKey.slice(-4)}`
      : '****'
    : '';

  const model = saved.model || process.env.DEFAULT_GEMINI_MODEL || 'gemini-3.1-flash-lite';

  return {
    apiKey,
    source,
    maskedKey,
    model,
    institutionName: saved.institutionName,
    institutionAddress: saved.institutionAddress,
    institutionEmail: saved.institutionEmail,
  };
}

function getModelCascade(preferred?: string): string[] {
  const base = preferred || getEffectiveAiConfig().model;
  const ordered = [base, ...FALLBACK_MODELS];
  return Array.from(new Set(ordered.filter(Boolean)));
}

export function repairAndParseJson<T = any>(raw: string): T {
  let cleaned = raw.trim();
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    cleaned = fenceMatch[1].trim();
  }
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Try extracting first JSON object or array
    const objStart = cleaned.indexOf('{');
    const arrStart = cleaned.indexOf('[');
    let start = -1;
    let end = -1;
    if (arrStart !== -1 && (objStart === -1 || arrStart < objStart)) {
      start = arrStart;
      end = cleaned.lastIndexOf(']');
    } else if (objStart !== -1) {
      start = objStart;
      end = cleaned.lastIndexOf('}');
    }
    if (start !== -1 && end > start) {
      let slice = cleaned.slice(start, end + 1);
      // Remove trailing commas before } or ]
      slice = slice.replace(/,\s*([}\]])/g, '$1');
      return JSON.parse(slice) as T;
    }
    throw new Error('Failed to parse AI JSON output');
  }
}

export async function generateGeminiText(options: {
  prompt: string;
  systemInstruction?: string;
  inlineParts?: GeminiInlinePart[];
  temperature?: number;
  timeoutMs?: number;
  customApiKey?: string;
  preferredModel?: string;
}): Promise<{ text: string; model: string }> {
  const cfg = getEffectiveAiConfig();
  const apiKey = options.customApiKey?.trim() || cfg.apiKey;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }

  const models = getModelCascade(options.preferredModel || cfg.model);
  const parts: any[] = [{ text: options.prompt }];
  if (options.inlineParts?.length) {
    for (const part of options.inlineParts) {
      parts.push({
        inlineData: {
          mimeType: part.mimeType,
          data: part.dataBase64,
        },
      });
    }
  }

  let lastErr: Error | null = null;
  for (const model of models) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 45000);
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const body: any = {
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: options.temperature ?? 0.4,
        },
      };
      if (options.systemInstruction) {
        body.systemInstruction = { parts: [{ text: options.systemInstruction }] };
      }

      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!resp.ok) {
        const errText = await resp.text().catch(() => '');
        if (resp.status === 401 || resp.status === 403 || errText.includes('API_KEY_INVALID')) {
          throw new Error(`Invalid Gemini API key (${resp.status})`);
        }
        lastErr = new Error(`Gemini HTTP ${resp.status} on ${model}: ${errText.slice(0, 200)}`);
        continue;
      }

      const json: any = await resp.json();
      const text =
        json?.candidates?.[0]?.content?.parts
          ?.map((p: any) => p?.text || '')
          .join('')
          .trim() || '';

      if (!text) {
        lastErr = new Error(`Empty Gemini response on ${model}`);
        continue;
      }

      return { text, model };
    } catch (err: any) {
      lastErr = err instanceof Error ? err : new Error(String(err));
      if (lastErr.message.includes('Invalid Gemini API key')) {
        throw lastErr;
      }
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastErr || new Error('All Gemini models failed');
}

export async function generateGeminiJson<T = any>(options: {
  prompt: string;
  systemInstruction?: string;
  inlineParts?: GeminiInlinePart[];
  temperature?: number;
  timeoutMs?: number;
}): Promise<{ data: T; model: string }> {
  const cfg = getEffectiveAiConfig();
  if (!cfg.apiKey) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }

  const models = getModelCascade(cfg.model);
  const parts: any[] = [{ text: options.prompt }];
  if (options.inlineParts?.length) {
    for (const part of options.inlineParts) {
      parts.push({
        inlineData: {
          mimeType: part.mimeType,
          data: part.dataBase64,
        },
      });
    }
  }

  let lastErr: Error | null = null;
  for (const model of models) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 60000);
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
      const body: any = {
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: options.temperature ?? 0.2,
          responseMimeType: 'application/json',
        },
      };
      if (options.systemInstruction) {
        body.systemInstruction = { parts: [{ text: options.systemInstruction }] };
      }

      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!resp.ok) {
        const errText = await resp.text().catch(() => '');
        if (resp.status === 401 || resp.status === 403 || errText.includes('API_KEY_INVALID')) {
          throw new Error(`Invalid Gemini API key (${resp.status})`);
        }
        lastErr = new Error(`Gemini HTTP ${resp.status} on ${model}: ${errText.slice(0, 200)}`);
        continue;
      }

      const json: any = await resp.json();
      const text =
        json?.candidates?.[0]?.content?.parts
          ?.map((p: any) => p?.text || '')
          .join('')
          .trim() || '';

      if (!text) {
        lastErr = new Error(`Empty JSON response on ${model}`);
        continue;
      }

      const parsed = repairAndParseJson<T>(text);
      return { data: parsed, model };
    } catch (err: any) {
      lastErr = err instanceof Error ? err : new Error(String(err));
      if (lastErr.message.includes('Invalid Gemini API key')) {
        throw lastErr;
      }
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastErr || new Error('All Gemini models failed');
}

export async function testGeminiConnection(customApiKey?: string): Promise<{
  success: boolean;
  latencyMs: number;
  message: string;
  model: string;
}> {
  const start = Date.now();
  try {
    const res = await generateGeminiText({
      prompt: 'Reply with exact word: READY',
      temperature: 0,
      timeoutMs: 15000,
      customApiKey,
    });
    return {
      success: true,
      latencyMs: Date.now() - start,
      message: `Connected to ${res.model} (${res.text.slice(0, 30)})`,
      model: res.model,
    };
  } catch (err: any) {
    return {
      success: false,
      latencyMs: Date.now() - start,
      message: err?.message === 'GEMINI_API_KEY_MISSING'
        ? 'No Gemini API key configured. Deterministic fallback engine is active.'
        : err?.message || 'Connection failed',
      model: getEffectiveAiConfig().model,
    };
  }
}
