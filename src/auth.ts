export const SESSION_KEY = "quantified-life:session";

export interface UserSession {
  displayName: string;
  loggedInAt: string;
}

export function loadSession(): UserSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as UserSession;
    if (!data.displayName?.trim()) return null;
    return data;
  } catch {
    return null;
  }
}

export function saveSession(session: UserSession): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // The in-memory session still works when browser storage is blocked.
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // The in-memory session still works when browser storage is blocked.
  }
}

export function createSession(displayName: string): UserSession {
  return {
    displayName: displayName.trim() || "旅人",
    loggedInAt: new Date().toISOString(),
  };
}
