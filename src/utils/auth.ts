import { UserAccount, UserSession } from '../types/activity';

const ACCOUNTS_KEY = 'fitstreak_accounts_v1';
const SESSION_KEY = 'fitstreak_active_session_v1';

async function hashPassword(password: string): Promise<string> {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const encoded = new TextEncoder().encode(`fitstreak:${password}`);
      const digest = await crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback if subtle crypto is unavailable
  }
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    hash = (hash << 5) - hash + password.charCodeAt(i);
    hash |= 0;
  }
  return `fb_${Math.abs(hash).toString(16)}`;
}

function loadAccounts(): UserAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveAccounts(accounts: UserAccount[]): void {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadActiveSession(): UserSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserSession;
    if (!parsed || typeof parsed.userId !== 'string') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveActiveSession(session: UserSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(SESSION_KEY);
    } else {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors
  }
}

export async function registerAccount(
  name: string,
  email: string,
  password: string
): Promise<{ ok: boolean; session?: UserSession; error?: string }> {
  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();

  if (cleanName.length < 2) {
    return { ok: false, error: 'Please enter your name (at least 2 characters).' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }

  const accounts = loadAccounts();
  if (accounts.some((acc) => acc.email === cleanEmail)) {
    return { ok: false, error: 'An account with this email already exists. Try logging in.' };
  }

  const passwordHash = await hashPassword(password);
  const newAccount: UserAccount = {
    id:
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `usr-${Date.now()}`,
    name: cleanName,
    email: cleanEmail,
    passwordHash,
    createdAt: Date.now(),
  };

  saveAccounts([...accounts, newAccount]);
  const session: UserSession = {
    userId: newAccount.id,
    name: newAccount.name,
    email: newAccount.email,
    isGuest: false,
  };
  saveActiveSession(session);
  return { ok: true, session };
}

export async function loginWithCredentials(
  email: string,
  password: string
): Promise<{ ok: boolean; session?: UserSession; error?: string }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !password) {
    return { ok: false, error: 'Please enter both email and password.' };
  }

  const accounts = loadAccounts();
  const found = accounts.find((acc) => acc.email === cleanEmail);
  if (!found) {
    return { ok: false, error: 'No account found for that email. Create a free account first.' };
  }

  const hash = await hashPassword(password);
  if (found.passwordHash !== hash) {
    return { ok: false, error: 'Incorrect password. Please try again.' };
  }

  const session: UserSession = {
    userId: found.id,
    name: found.name,
    email: found.email,
    isGuest: false,
  };
  saveActiveSession(session);
  return { ok: true, session };
}

export function loginAsGuest(): UserSession {
  const session: UserSession = {
    userId: 'guest-demo',
    name: 'Arjun (Demo Student)',
    email: 'guest@fitstreak.local',
    isGuest: true,
  };
  saveActiveSession(session);
  return session;
}

export function logoutSession(): void {
  saveActiveSession(null);
}
