// Modular local demo authentication, user management, and activity logging service.
// Structured with clean async-compatible interfaces so a Spring Boot / JWT backend
// can replace localStorage calls later without changing UI components.

const USERS_STORAGE_KEY = 'eda_uc06_users_v1';
const SESSION_STORAGE_KEY = 'eda_uc06_session_v1';
const ACTIVITY_STORAGE_KEY = 'eda_uc06_auth_activity_v1';

export const ROLES = {
  ADMIN: 'ADMIN',
  OPERATOR: 'OPERATOR',
  VIEWER_MANAGER: 'VIEWER_MANAGER',
};

export const ROLE_LABELS = {
  ADMIN: 'Admin',
  OPERATOR: 'Operator',
  VIEWER_MANAGER: 'Viewer / Manager',
};

const DEFAULT_DEMO_USERS = [
  {
    id: 'USR-001',
    name: 'Elena Vance',
    email: 'admin@wellsfargo-demo.com',
    password: 'Admin@2026',
    role: ROLES.ADMIN,
    status: 'ACTIVE',
    registeredAt: '2026-11-15T09:00:00.000Z',
  },
  {
    id: 'USR-002',
    name: 'Marcus Chen',
    email: 'operator@wellsfargo-demo.com',
    password: 'Operator@2026',
    role: ROLES.OPERATOR,
    status: 'ACTIVE',
    registeredAt: '2026-11-18T11:30:00.000Z',
  },
  {
    id: 'USR-003',
    name: 'Priya Nair',
    email: 'viewer@wellsfargo-demo.com',
    password: 'Viewer@2026',
    role: ROLES.VIEWER_MANAGER,
    status: 'ACTIVE',
    registeredAt: '2026-11-22T14:15:00.000Z',
  },
];

export function getDemoCredentialsPreview() {
  return DEFAULT_DEMO_USERS.map(({ id, name, email, password, role }) => ({
    id,
    name,
    email,
    password,
    role,
  }));
}

export function getRoleHomePath(role) {
  switch (role) {
    case ROLES.ADMIN:
      return '/admin/dashboard';
    case ROLES.OPERATOR:
      return '/operator/dashboard';
    case ROLES.VIEWER_MANAGER:
      return '/viewer/dashboard';
    default:
      return '/login';
  }
}

function ensureUsersSeeded() {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(DEFAULT_DEMO_USERS));
      return [...DEFAULT_DEMO_USERS];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(DEFAULT_DEMO_USERS));
      return [...DEFAULT_DEMO_USERS];
    }
    return parsed;
  } catch {
    return [...DEFAULT_DEMO_USERS];
  }
}

function saveUsers(users) {
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
}

export function getAllUsers() {
  return ensureUsersSeeded().map(({ password, ...safeUser }) => safeUser);
}

export function getActivityLogs() {
  try {
    const raw = localStorage.getItem(ACTIVITY_STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function logPlatformActivity(action, actorEmail, actorRole, details) {
  const entry = {
    id: `ACT-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
    timestamp: new Date().toISOString(),
    action,
    actorEmail,
    actorRole,
    details,
  };
  const existing = getActivityLogs();
  const updated = [entry, ...existing].slice(0, 150);
  localStorage.setItem(ACTIVITY_STORAGE_KEY, JSON.stringify(updated));
  return entry;
}

export function getCurrentSession() {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw);
    if (!session?.user?.id) return null;

    // Sync latest role & status from demo user store
    const users = ensureUsersSeeded();
    const latest = users.find((u) => u.id === session.user.id);
    if (!latest || latest.status !== 'ACTIVE') {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
    const { password, ...safeUser } = latest;
    return { ...session, user: safeUser };
  } catch {
    return null;
  }
}

export function loginUser(email, password) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const users = ensureUsersSeeded();
  const found = users.find((u) => u.email.toLowerCase() === normalizedEmail);

  if (!found || found.password !== password) {
    logPlatformActivity('LOGIN_FAILED', normalizedEmail || 'unknown', 'GUEST', 'Invalid email or password attempt');
    return { ok: false, error: 'Invalid email address or password.' };
  }

  if (found.status !== 'ACTIVE') {
    logPlatformActivity('LOGIN_BLOCKED', found.email, found.role, 'Blocked login attempt on deactivated account');
    return { ok: false, error: 'This account has been deactivated by an Administrator.' };
  }

  const { password: _pw, ...safeUser } = found;
  const session = {
    user: safeUser,
    issuedAt: new Date().toISOString(),
    authMode: 'LOCAL_DEMO_SESSION',
  };
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  logPlatformActivity('LOGIN_SUCCESS', safeUser.email, safeUser.role, `Signed in as ${ROLE_LABELS[safeUser.role]}`);
  return { ok: true, session };
}

export function signupUser({ name, email, password, role }) {
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();

  if (!cleanName || !cleanEmail || !password) {
    return { ok: false, error: 'All registration fields are required.' };
  }

  const validRoles = [ROLES.ADMIN, ROLES.OPERATOR, ROLES.VIEWER_MANAGER];
  const chosenRole = validRoles.includes(role) ? role : ROLES.VIEWER_MANAGER;

  const users = ensureUsersSeeded();
  if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
    return { ok: false, error: 'An account with this email address already exists.' };
  }

  const newUser = {
    id: `USR-${String(users.length + 1).padStart(3, '0')}`,
    name: cleanName,
    email: cleanEmail,
    password,
    role: chosenRole,
    status: 'ACTIVE',
    registeredAt: new Date().toISOString(),
  };

  saveUsers([...users, newUser]);

  const { password: _pw, ...safeUser } = newUser;
  const session = {
    user: safeUser,
    issuedAt: new Date().toISOString(),
    authMode: 'LOCAL_DEMO_SESSION',
  };
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  logPlatformActivity('USER_REGISTERED', safeUser.email, safeUser.role, `Registered new demo account (${ROLE_LABELS[chosenRole]})`);
  return { ok: true, session };
}

export function logoutUser() {
  const session = getCurrentSession();
  if (session?.user) {
    logPlatformActivity('LOGOUT', session.user.email, session.user.role, 'User signed out');
  }
  localStorage.removeItem(SESSION_STORAGE_KEY);
}

export function requestDemoPasswordReset(email) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const users = ensureUsersSeeded();
  const found = users.find((u) => u.email.toLowerCase() === cleanEmail);
  if (!found) {
    return { ok: false, error: 'No demo user found with that email address.' };
  }
  logPlatformActivity('PASSWORD_RESET_DEMO', found.email, found.role, 'Demo password reset link requested');
  return {
    ok: true,
    message: `Demo reset notice: For "${found.email}", the local demo password is "${found.password}".`,
  };
}

export function updateUserRole(userId, newRole, actor) {
  const users = ensureUsersSeeded();
  const target = users.find((u) => u.id === userId);
  if (!target) return { ok: false, error: 'User not found.' };

  if (target.id === actor?.id && newRole !== ROLES.ADMIN) {
    return { ok: false, error: 'You cannot downgrade your own active Admin session.' };
  }

  const updated = users.map((u) => (u.id === userId ? { ...u, role: newRole } : u));
  saveUsers(updated);
  logPlatformActivity(
    'ROLE_UPDATED',
    actor?.email ?? 'admin',
    ROLES.ADMIN,
    `Changed role of ${target.email} from ${target.role} to ${newRole}`,
  );
  return { ok: true, users: updated.map(({ password, ...safe }) => safe) };
}

export function toggleUserStatus(userId, actor) {
  const users = ensureUsersSeeded();
  const target = users.find((u) => u.id === userId);
  if (!target) return { ok: false, error: 'User not found.' };

  if (target.id === actor?.id) {
    return { ok: false, error: 'You cannot deactivate your own active Admin session.' };
  }

  const nextStatus = target.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
  const updated = users.map((u) => (u.id === userId ? { ...u, status: nextStatus } : u));
  saveUsers(updated);
  logPlatformActivity(
    'USER_STATUS_CHANGED',
    actor?.email ?? 'admin',
    ROLES.ADMIN,
    `Set ${target.email} status to ${nextStatus}`,
  );
  return { ok: true, users: updated.map(({ password, ...safe }) => safe) };
}
