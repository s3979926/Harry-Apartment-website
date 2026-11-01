import { login } from './actions';

export default async function Login({ searchParams }: { searchParams: Promise<{error?: string}> }) {
  const { error } = await searchParams;
  return <main className="section wrap"><div className="panel" style={{maxWidth:480,margin:'auto'}}><p className="eyebrow">HARRY APARTMENTS</p><h1>Admin login</h1><p>Sign in with your administrator account.</p><form className="form" action={login}><label>Email<input type="email" name="email" autoComplete="username" required/></label><label>Password<input type="password" name="password" autoComplete="current-password" required/></label><button className="button" type="submit">Sign in</button></form>{error && <p className="notice" role="alert" style={{marginTop:20}}>{error === 'access' ? 'This account is not authorised, or administrator access is not configured.' : error === 'unavailable' ? 'The sign-in service is temporarily unreachable. Please try again later.' : 'Unable to sign in. Check your email and password.'}</p>}</div></main>;
}
