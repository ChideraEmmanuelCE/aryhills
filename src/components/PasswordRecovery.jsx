import { useMemo, useState } from 'react';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\\/+$/, '');
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export default function PasswordRecovery() {
  const params = useMemo(() => {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const query = new URLSearchParams(window.location.search);
    return {
      accessToken: hash.get('access_token') || query.get('access_token') || '',
      type: hash.get('type') || query.get('type') || '',
      error: hash.get('error_description') || query.get('error_description') || '',
    };
  }, []);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(params.error ? decodeURIComponent(params.error.replace(/\\+/g, ' ')) : '');
  const [complete, setComplete] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');
    if (!params.accessToken || params.type !== 'recovery') {
      setMessage('This recovery link is invalid or has expired. Request a fresh password reset email.');
      return;
    }
    if (password.length < 10) {
      setMessage('Choose a password with at least 10 characters.');
      return;
    }
    if (password !== confirm) {
      setMessage('The passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(SUPABASE_URL + '/auth/v1/user', {
        method: 'PUT',
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: 'Bearer ' + params.accessToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.msg || data.message || data.error_description || data.error || 'Password could not be updated. Request a fresh recovery email and try again.');
      window.history.replaceState({}, document.title, window.location.pathname);
      setComplete(true);
    } catch (error) {
      setMessage(error.message || 'Password could not be updated. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return <main style={{minHeight:'100vh',display:'grid',placeItems:'center',padding:'28px 18px',background:'#f5f3ed',fontFamily:'Manrope,Arial,sans-serif',color:'#24352a'}}>
    <section style={{width:'100%',maxWidth:460,background:'#fff',padding:'clamp(28px,6vw,48px)',border:'1px solid #e8e5dc',boxShadow:'0 24px 70px rgba(35,48,38,.09)'}}>
      <a href="/" aria-label="Aryhills home" style={{display:'grid',placeItems:'center',width:48,height:48,border:'1px solid #c8b78c',borderRadius:'50%',color:'#8c774b',fontFamily:'Georgia,serif',fontSize:27,textDecoration:'none',marginBottom:28}}>A</a>
      <p style={{fontSize:10,letterSpacing:'.2em',color:'#8c774b',fontWeight:700}}>ARYHILLS HOTEL OPERATIONS</p>
      {complete ? <>
        <h1 style={{fontFamily:'Georgia,serif',fontWeight:400,fontSize:36,lineHeight:1.12}}>Password updated.</h1>
        <p style={{fontSize:14,lineHeight:1.8,color:'#687168'}}>Your owner password has been changed successfully. You can now sign in to the Aryhills admin workspace with your new password.</p>
        <a href="/admin" style={{display:'inline-block',marginTop:18,padding:'14px 20px',background:'#20392b',color:'#fff',textDecoration:'none',fontSize:13}}>Continue to admin sign in</a>
      </> : <>
        <h1 style={{fontFamily:'Georgia,serif',fontWeight:400,fontSize:36,lineHeight:1.12,margin:'14px 0'}}>Create a new password</h1>
        <p style={{fontSize:13,lineHeight:1.8,color:'#687168',marginBottom:26}}>Choose a strong password for your Aryhills owner account.</p>
        <form onSubmit={handleSubmit} style={{display:'grid',gap:12}}>
          <label style={{fontSize:12,fontWeight:600}}>New password<input type="password" autoComplete="new-password" minLength={10} required value={password} onChange={event=>setPassword(event.target.value)} style={{display:'block',width:'100%',boxSizing:'border-box',marginTop:8,padding:14,border:'1px solid #dcded6',background:'#fff',fontSize:14}} /></label>
          <label style={{fontSize:12,fontWeight:600}}>Confirm new password<input type="password" autoComplete="new-password" minLength={10} required value={confirm} onChange={event=>setConfirm(event.target.value)} style={{display:'block',width:'100%',boxSizing:'border-box',marginTop:8,padding:14,border:'1px solid #dcded6',background:'#fff',fontSize:14}} /></label>
          {message && <p role="alert" style={{margin:0,padding:12,background:'#fbefeb',color:'#994b3d',fontSize:12,lineHeight:1.6}}>{message}</p>}
          <button type="submit" disabled={busy || !params.accessToken || params.type !== 'recovery'} style={{marginTop:8,padding:15,border:0,background:'#20392b',color:'#fff',fontSize:13,cursor:'pointer',opacity:busy || !params.accessToken || params.type !== 'recovery' ? .55 : 1}}>{busy ? 'Updating password…' : 'Save new password'}</button>
        </form>
        {(!params.accessToken || params.type !== 'recovery') && <p style={{fontSize:12,color:'#687168',lineHeight:1.7,marginTop:18}}>This page needs a valid recovery session. Request a new password recovery email from Supabase and open its latest link.</p>}
      </>}
    </section>
  </main>;
}
