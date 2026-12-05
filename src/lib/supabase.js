const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const SESSION_KEY = 'aryhills_staff_session';

function readSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); }
  catch { return null; }
}
function saveSession(session) {
  if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  else localStorage.removeItem(SESSION_KEY);
}
function headers(token) {
  return {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${token || SUPABASE_KEY}`,
    'Content-Type': 'application/json',
  };
}
async function responseData(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.msg || data.message || data.error_description || data.error || 'The request could not be completed.');
  return data;
}
export async function signIn(email, password) {
  if (!SUPABASE_URL || !SUPABASE_KEY) throw new Error('The database connection is not configured for this deployment.');
  const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST', headers: headers(), body: JSON.stringify({ email, password }),
  });
  const session = await responseData(response);
  saveSession(session);
  return session;
}
export async function getSession() {
  let session = readSession();
  if (!session) return null;
  if (session.expires_at && session.expires_at * 1000 < Date.now() + 60000 && session.refresh_token) {
    const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST', headers: headers(), body: JSON.stringify({ refresh_token: session.refresh_token }),
    });
    session = await responseData(response);
    saveSession(session);
  }
  return session;
}
export async function getUser(token) {
  const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: headers(token) });
  return responseData(response);
}
export async function selectRows(table, query = {}, token) {
  const params = new URLSearchParams(query);
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${params.toString()}`, {
    headers: { ...headers(token), Accept: 'application/json' },
  });
  return responseData(response);
}
export async function signOut() {
  const session = readSession();
  try {
    if (session?.access_token) {
      await fetch(`${SUPABASE_URL}/auth/v1/logout`, { method: 'POST', headers: headers(session.access_token) });
    }
  } finally { saveSession(null); }
}
export function clearSession() { saveSession(null); }

export async function updateRow(table, id, values, token) {
  if (!id) throw new Error('A record identifier is required.');
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${table}?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { ...headers(token), Prefer: 'return=representation', Accept: 'application/json' },
    body: JSON.stringify(values),
  });
  const rows = await responseData(response);
  if (!Array.isArray(rows) || rows.length !== 1) throw new Error('No record was updated. Check your staff permissions and try again.');
  return rows[0];
}

export async function rpc(functionName, args, token) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${functionName}`, {
    method: 'POST',
    headers: { ...headers(token), Accept: 'application/json' },
    body: JSON.stringify(args),
  });
  return responseData(response);
}

export async function insertRow(table, values, token) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
    method: 'POST',
    headers: { ...headers(token), Prefer: 'return=representation', Accept: 'application/json' },
    body: JSON.stringify(values),
  });
  const rows = await responseData(response);
  if (!Array.isArray(rows) || rows.length !== 1) throw new Error('The record was not created.');
  return rows[0];
}
