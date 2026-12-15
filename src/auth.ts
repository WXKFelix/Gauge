import { stateKey } from "./space";
export const SESSION_KEY = "quantified-life:session";

export interface UserSession {
  space: string;
  displayName: string;
  loggedInAt: string;
}

export function loadSession(): UserSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as UserSession;
    if (!data.displayName?.trim() || !/^[a-f0-9]{64}$/.test(data.space) || !localStorage.getItem(stateKey(data.space))) return null;
    return data;
  } catch {
    return null;
  }
}

export function saveSession(session: UserSession): void {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // The in-memory session still works when browser storage is blocked.
  }
}

export function clearSession(): void {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // The in-memory session still works when browser storage is blocked.
  }
}

export function createSession(displayName: string, space: string): UserSession {
  return {
    space,
    displayName: displayName.trim() || "旅人",
    loggedInAt: new Date().toISOString(),
  };
}
