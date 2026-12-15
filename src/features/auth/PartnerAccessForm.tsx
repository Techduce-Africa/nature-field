import { devAccount, devDistributorAccounts } from './devAccounts';
import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from '../../app/router';
import { Button, inputClassName } from '../../components/ui';
import { applicationsApi } from '../../services/distributorApplications';
import { FoundationApiError, request } from '../../services/foundationApi';
import { distributorPasswordMin, distributorPasswordMax } from '../../services/foundationContracts';
import { isValidEmail } from '../../utils/validation';
import { PasswordField } from './CustomerAccessForm';

type View = 'signin' | 'invite' | 'forgot' | 'reset';
type Portal = 'distributor' | 'admin';
type Field = 'email' | 'password' | 'confirm' | 'terms';

const linkStyle = 'font-semibold text-[#285B3B] underline underline-offset-4 hover:text-[#163823]';
const distributorDestination = (requested: string | null) =>
  requested && /^\/distributor(\/[a-z0-9-]+)*$/.test(requested) && !requested.startsWith('/distributor/auth') ? requested : '/distributor';

async function distributorAccess() {
  const me = await request('/me/workspaces') as { workspaces?: { id: string }[] };
  return !!me.workspaces?.some(w => w.id === 'distributor');
}

export function PartnerAccessForm({ portal, view, expired, connected = false, requested = null }: {
  portal: Portal; view: View; expired: boolean; connected?: boolean; requested?: string | null;
}) {
  const { navigate, pathname, search, hash } = useRouter();
  const justActivated = view === 'signin' && new URLSearchParams(search).get('activated') === '1';
  const prefill = portal === 'distributor' && view === 'signin' && !justActivated ? devAccount('distributor') : null;
  const devScenarios = portal === 'distributor' && view === 'signin' ? devDistributorAccounts() : [];
  const [email, setEmail] = useState(prefill?.email ?? '');
  const [password, setPassword] = useState(prefill?.password ?? '');
  const [confirm, setConfirm] = useState('');
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  const [denied, setDenied] = useState(false);
  const signIn = portal === 'admin' ? '/admin/auth' : '/distributor/auth';
  const activating = connected && view === 'invite';
  const [token, setToken] = useState(activating ? hash.slice(1) : '');
  const validLink = /^[A-Za-z0-9_-]{43}$/.test(token);

  useEffect(() => {
    if (!activating || !hash) return;
    setToken(hash.slice(1));
    navigate(`${pathname}${search}`, true);
  }, [activating, hash, navigate, pathname, search]);

  useEffect(() => {
    if (!connected || view !== 'signin' || justActivated || prefill) return;
    let active = true;
    distributorAccess().then(ok => { if (active && ok) navigate(distributorDestination(requested), true); }).catch(() => undefined);
    return () => { active = false; };
  }, [connected, justActivated, navigate, requested, view, prefill]);

  async function connectedSignIn() {
    setBusy(true); setDenied(false);
    try {
      await request('/auth/sign-in/email', 'POST', { email: email.trim(), password });
      setPassword('');
      if (await distributorAccess()) { navigate(distributorDestination(requested), true); return; }
      setDenied(true);
      setFeedback('This account does not have active distributor access. If your account was suspended, contact Nature Field.');
    } catch (failure) {
      setPassword('');
      const status = failure instanceof FoundationApiError ? failure.status : 0;
      setFeedback(status === 400 || status === 401 ? 'Email or password could not be verified. Check your details and try again.'
        : status === 403 ? 'This account does not have active distributor access. Contact Nature Field.'
        : status === 429 ? 'Too many sign-in attempts. Wait a little before trying again.'
        : 'The distributor service is unavailable. Check the connection and try again.');
    } finally { setBusy(false); }
  }

  async function activate() {
    setBusy(true);
    try {
      if (portal === 'admin') await request('/staff/activate', 'POST', { token, password });
      else await applicationsApi.activate(token, password);
      navigate(`${signIn}?activated=1`, true);
    } catch (failure) {
      setFeedback(failure instanceof FoundationApiError && failure.status < 500
        ? failure.message : 'Account activation is unavailable. Try again.');
    } finally { setBusy(false); }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const next: Partial<Record<Field, string>> = {};
    if ((view === 'signin' || view === 'forgot') && !isValidEmail(email.trim())) next.email = 'Enter a valid email address.';
    if (view === 'signin' && !password) next.password = 'Enter your password.';
    const min = activating ? distributorPasswordMin : 8;
    if ((view === 'invite' || view === 'reset') && (password.length < min || password.length > distributorPasswordMax)) {
      next.password = `Use between ${min} and ${distributorPasswordMax} characters.`;
    }
    if ((view === 'invite' || view === 'reset') && (!confirm || confirm !== password)) next.confirm = 'Passwords must match.';
    if (view === 'invite' && !activating && !terms) next.terms = 'Acknowledge the terms to continue.';
    setErrors(next);
    setFeedback('');
    if (Object.keys(next).length) return;
    if (connected && view === 'signin') { void connectedSignIn(); return; }
    if (activating && validLink) { void activate(); return; }
    setPassword('');
    setConfirm('');
    setFeedback(view === 'signin' ? 'Distributor sign-in is unavailable. You have not been signed in.'
      : view === 'forgot' ? 'Recovery delivery is unavailable. No reset instructions were sent. Contact Nature Field to reset your password.'
      : view === 'reset' ? 'Reset token validity cannot be checked and no password was changed.'
      : 'Invitation validation and activation are unavailable. No account was activated or terms recorded.');
  }

  return <>
    {justActivated && <p role="status" className="mt-5 rounded-xl bg-[#E8F1E4] p-3 text-sm text-[#1D5A31]">{portal === 'admin'
      ? 'Your staff account is activated. Sign in with your work email and new password.'
      : 'Your distributor account is activated. Sign in with your application email and new password.'}</p>}
    {expired && view === 'signin' && <p role="status" className="mt-5 rounded-xl bg-[#FEF6E7] p-3 text-sm text-[#704607]">
      {connected ? 'Your session has expired or ended. Sign in again to continue.' : 'Your session has expired or ended. Sign-in is not connected.'}</p>}
    {activating && !validLink && <p role="alert" className="mt-5 text-sm text-[#A32A24]">Open the complete private activation link from Nature Field. Contact our team if you need a new link.</p>}
    {!activating && (view === 'invite' || view === 'reset') && <p className="mt-4 text-sm leading-6 text-[#5A6258]">
      {view === 'invite'
        ? 'An invitation cannot be checked for validity, expiry or revocation in this environment. Contact the Nature Field team for assistance.'
        : 'Reset links cannot be checked for validity or expiry in this environment.'}
    </p>}
    {(!activating || validLink) && <form className="mt-7 space-y-5" noValidate onSubmit={submit}>
      {devScenarios.length > 1 && <div className="rounded-xl border border-[#C9D7BE] bg-[#F1F7EE] p-3">
        <label htmlFor="local-distributor-scenario" className="mb-2 block text-sm font-semibold text-[#1D472D]">Local distributor scenario</label>
        <select id="local-distributor-scenario" className={inputClassName}
          value={devScenarios.some(account => account.email === email) ? email : ''} onChange={event => {
            const account = devScenarios.find(item => item.email === event.target.value);
            setEmail(account?.email ?? ''); setPassword(account?.password ?? ''); setFeedback(''); setErrors({}); setDenied(false);
          }}>
          <option value="">Use custom credentials</option>
          {devScenarios.map(account => <option key={account.email} value={account.email}>{account.label}</option>)}
        </select>
        <p className="mt-2 text-xs leading-5 text-[#4E6548]">{devScenarios.find(account => account.email === email)?.description ?? 'Enter your local test credentials below.'}</p>
        <p className="mt-1 text-xs text-[#4E6548]">Local QA only. Select an account, then click Sign in. Authentication and permissions are enforced by the real backend.</p>
      </div>}
      {(view === 'signin' || view === 'forgot') && <div>
        <label htmlFor="partner-email" className="mb-2 block text-sm font-semibold">Email address</label>
        <input id="partner-email" type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)}
          aria-invalid={!!errors.email} aria-describedby={errors.email ? 'partner-email-error' : undefined}
          className={`${inputClassName} min-h-12`} placeholder="name@example.com" />
        {errors.email && <p id="partner-email-error" role="alert" className="mt-1 text-xs text-[#A32A24]">{errors.email}</p>}
      </div>}
      {view !== 'forgot' && <PasswordField id="partner-password" label={view === 'signin' ? 'Password' : 'New password'}
        value={password} onChange={setPassword} error={errors.password} isNew={view !== 'signin'} />}
      {(view === 'invite' || view === 'reset') && <>
        <p className="text-xs leading-5 text-[#5A6258]">Use between {activating ? distributorPasswordMin : 8} and {distributorPasswordMax} characters.</p>
        <PasswordField id="partner-confirm" label="Confirm new password" value={confirm} onChange={setConfirm} error={errors.confirm} isNew />
      </>}
      {view === 'invite' && !activating && <div>
        <label className="flex items-start gap-3 text-sm leading-6 text-[#5A6258]">
          <input type="checkbox" checked={terms} onChange={event => setTerms(event.target.checked)} aria-invalid={!!errors.terms}
            aria-describedby={errors.terms ? 'partner-terms-error' : undefined} className="mt-1 size-4 accent-[#285B3B]" />
          <span>I acknowledge the <a href="/policies/terms" className={linkStyle}>Terms</a> and <a href="/policies/privacy" className={linkStyle}>Privacy Policy</a>. Approved invitation terms are not yet available.</span>
        </label>
        {errors.terms && <p id="partner-terms-error" role="alert" className="mt-1 text-xs text-[#A32A24]">{errors.terms}</p>}
      </div>}
      <Button type="submit" loading={busy} className="w-full min-h-12 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B3B]">
        {view === 'signin' ? 'Sign in' : view === 'forgot' ? 'Send reset instructions' : view === 'reset' ? 'Reset password' : 'Accept invitation'}
      </Button>
      {feedback && <p role="alert" className="rounded-xl bg-[#FEF6E7] p-3 text-sm text-[#704607]">{feedback}</p>}
      {denied && <button type="button" className={`text-left text-sm ${linkStyle}`} disabled={busy} onClick={async () => {
        try { await request('/auth/sign-out', 'POST', {}); setDenied(false); setFeedback(''); }
        catch { setFeedback('Could not sign out. Check the connection and try again.'); }
      }}>Sign out of this account</button>}
    </form>}
    <div className="mt-8 space-y-3 border-t border-[#E4E5DC] pt-6 text-sm text-[#5A6258]">
      {view === 'signin' ? <>
        <p><a className={linkStyle} href={`${signIn}?view=forgot`}>Forgot password?</a></p>
        <p><a className={linkStyle} href={`${signIn}?view=invite`}>Have an invitation?</a></p>
      </> : <p><a className={linkStyle} href={signIn}>Return to sign in</a></p>}
      {portal === 'distributor' && <p><a className={linkStyle} href="/distributors/apply">Explore the distributor application</a> Â· <a className={linkStyle} href="/distributor/application-status">Check application status</a></p>}
      {portal === 'admin' && <p>Staff accounts are provisioned separately. Public staff registration is not available.</p>}
      <p><a className={linkStyle} href="/contact">Contact Nature Field for help</a></p>
    </div>
  </>;
}
