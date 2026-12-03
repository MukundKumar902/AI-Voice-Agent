const TOKEN_KEY = 'voice_ai_jwt_v1';

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {}
}

export class ApiError extends Error {
  status: number;
  upgradeRequired?: boolean;
  constructor(message: string, status: number, upgradeRequired?: boolean) {
    super(message);
    this.status = status;
    this.upgradeRequired = upgradeRequired;
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`/api${path}`, { ...init, headers });
  const text = await res.text();
  let json: any = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { error: text };
  }

  if (!res.ok) {
    throw new ApiError(
      json.error || `Request failed (${res.status})`,
      res.status,
      Boolean(json.upgradeRequired)
    );
  }
  return json as T;
}
