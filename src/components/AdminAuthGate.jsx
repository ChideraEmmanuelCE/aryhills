import { useEffect, useRef, useState } from 'react';
import AdminDashboard from './AdminDashboard.jsx';
import StaffPortal from './StaffPortal.jsx';
import { clearSession, getSession, getUser, selectRows, signIn, signOut } from '../lib/supabase.js';

export default function AdminAuthGate() {
  const adminRoute = window.location.pathname === '/admin' || window.location.pathname.startsWith('/admin/');
  const [state, setState] = useState('loading');
  const [profile, setProfile] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const signInBusy = useRef(false);

  async function validateSession(session) {
    const user = await getUser(session.access_token);
    const profiles = await selectRows('staff_profiles', {
      select: 'id,full_name,email,phone,role,is_active',
      id: `eq.${user.id}`,
      limit: '1',
    }, session.access_token);
    const staff = profiles[0];
    if (!staff || !staff.is_active || (adminRoute && !['owner', 'admin', 'manager'].includes(staff.role))) {
      clearSession();
      setState('unauthorised');
      return;
    }
    setProfile(staff);
    setState('ready');
  }

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const session = await getSession();
        if (!session) { if (active) setState('signed-out'); return; }
        await validateSession(session);
      } catch {
        clearSession();
        if (active) setState('signed-out');
      }
    })();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (state !== 'ready' || !profile) return;
    const timer = window.setInterval(async () => {
      try {
        const session = await getSession();
        if (!session) { clearSession(); setProfile(null); setState('signed-out'); return; }
        const rows = await selectRows('staff_profiles', {select:'id,is_active',id:'eq.'+profile.id,limit:'1'}, session.access_token);
        if (!rows[0]?.is_active) {
          clearSession(); setProfile(null); setState('unauthorised');
        }
      } catch {}
    }, 30000);
    return () => window.clearInterval(timer);
  }, [state, profile?.id]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (signInBusy.current) return;
    signInBusy.current = true;
    setBusy(true); setError('');
    try {
      const session = await signIn(email.trim(), password);
      await validateSession(session);
    } catch (err) {
      setError(err.message || 'Unable to sign in. Check your details and try again.');
    } finally { signInBusy.current = false; setBusy(false); }
  }

  async function handleForgotPassword(event) {
    event.preventDefault();
    setBusy(true); setError('');
    try {
      const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
      const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
      if (!supabaseUrl || !supabaseKey) throw new Error('The password recovery service is not configured. Please contact the site administrator.');
      const redirectTo = window.location.origin + '/?auth=recovery';
      const response = await fetch(supabaseUrl + '/auth/v1/recover?redirect_to=' + encodeURIComponent(redirectTo), {
        method: 'POST',
        headers: { apikey: supabaseKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.msg || data.message || data.error_description || 'Supabase could not send the recovery email. Please try again later.');
      setResetSent(true);
    } catch (err) {
      setError(err.message || 'Unable to request a password reset.');
    } finally { setBusy(false); }
  }

  async function handleSignOut() {
    await signOut();
    setProfile(null);
    setState('signed-out');
  }

  if (state === 'loading') return <div className="auth-screen"><div className="auth-card"><span className="auth-mark">A</span><p>SECURE HOTEL WORKSPACE</p><h1>Checking access</h1><div className="auth-loader"/></div></div>;

  if (state === 'unauthorised') return <div className="auth-screen"><div className="auth-card"><span className="auth-mark">A</span><p>ARYHILLS HOTEL OPERATIONS</p><h1>{adminRoute ? 'Administrator access required' : 'Staff access required'}</h1><p className="auth-copy">{adminRoute ? 'This area is restricted to the hotel owner, administrators and managers. Use the staff portal if you have a different role.' : 'Your account is not yet registered as an active Aryhills staff member. Ask the hotel administrator to invite you and assign your role.'}</p><button className="auth-submit" onClick={() => setState('signed-out')}>Return to sign in</button>{adminRoute && <a className="auth-copy" href="/staff">Go to staff sign in</a>}</div></div>;

  if (state !== 'ready') return <div className="auth-screen"><form className="auth-card" onSubmit={forgotMode ? handleForgotPassword : handleSubmit}>
    <a href="/" className="auth-mark">A</a><p>ARYHILLS HOTEL OPERATIONS</p><h1>{forgotMode ? 'Reset your password' : (adminRoute ? 'Admin sign in' : 'Staff sign in')}</h1><span className="auth-copy">{forgotMode ? 'Enter the email address registered to your Aryhills account. We will send a secure password reset link if it is eligible.' : (adminRoute ? 'Sign in with an authorised Aryhills management account.' : 'Sign in with the staff account issued by your hotel administrator.')}</span>
    {resetSent ? <div className="auth-copy" role="status">If this email belongs to an Aryhills account, a password reset email has been requested. Check your inbox and spam folder, then open the newest link.</div> : <>
      <label htmlFor="staff-email">Email address</label><input id="staff-email" type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} required/>
      {!forgotMode && <><label htmlFor="staff-password">Password</label><input id="staff-password" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required/>{adminRoute && <div style={{display:'flex',justifyContent:'flex-end',marginTop:'-8px',marginBottom:'12px'}}><button type="button" onClick={()=>{setForgotMode(true);setError('');setResetSent(false);}} style={{appearance:'none',border:0,background:'transparent',padding:'6px 0',color:'#a47b35',fontSize:'14px',fontWeight:800,textDecoration:'underline',textUnderlineOffset:'3px',cursor:'pointer'}}>Forgot password?</button></div>}</>}
      {error && <div className="auth-error" role="alert">{error}</div>}
      <button className="auth-submit" disabled={busy}>{busy ? (forgotMode ? 'Requesting link…' : 'Signing in…') : (forgotMode ? 'Send reset link' : 'Sign in securely')}</button>
    </>}

    {forgotMode && <button type="button" className="auth-copy" onClick={()=>{setForgotMode(false);setResetSent(false);setError('');}}>Back to admin sign in</button>}
    <small>Access is restricted to approved accounts. Public registration is disabled.</small><a className="auth-copy" href={adminRoute ? '/staff' : '/admin'}>{adminRoute ? 'Staff sign in' : 'Administrator sign in'}</a>
  </form></div>;

  return adminRoute ? <AdminDashboard profile={profile} onSignOut={handleSignOut}/> : <StaffPortal profile={profile} onSignOut={handleSignOut}/>;
}
