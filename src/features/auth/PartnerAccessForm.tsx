import { useState, type FormEvent } from 'react';
import { Button, inputClassName } from '../../components/ui';
import { isValidEmail } from '../../utils/validation';
import { PasswordField } from './CustomerAccessForm';

type View = 'signin' | 'invite' | 'forgot' | 'reset';
type Portal = 'distributor' | 'admin';
type Field = 'email' | 'password' | 'confirm' | 'terms';

const linkStyle = 'font-semibold text-[#285B3B] underline underline-offset-4 hover:text-[#163823]';

export function PartnerAccessForm({ portal, view, expired }: { portal: Portal; view: View; expired: boolean }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [feedback, setFeedback] = useState('');
  const signIn = portal === 'admin' ? '/admin/auth' : '/distributor/auth';

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: Partial<Record<Field, string>> = {};
    if ((view === 'signin' || view === 'forgot') && !isValidEmail(email.trim())) next.email = 'Enter a valid email address.';
    if (view === 'signin' && !password) next.password = 'Enter your password.';
    if ((view === 'invite' || view === 'reset') && password.length < 8) next.password = 'Use at least 8 characters.';
    if ((view === 'invite' || view === 'reset') && (!confirm || confirm !== password)) next.confirm = 'Passwords must match.';
    if (view === 'invite' && !terms) next.terms = 'Acknowledge the terms to continue.';
    setErrors(next);
    setFeedback('');
    if (Object.keys(next).length) return;
    setPassword('');
    setConfirm('');
    setFeedback(view === 'signin' ? 'Distributor sign-in is unavailable. You have not been signed in.'
      : view === 'forgot' ? 'Recovery delivery is unavailable. No reset instructions were sent.'
      : view === 'reset' ? 'Reset token validity cannot be checked and no password was changed.'
      : 'Invitation validation and activation are unavailable. No account was activated or terms recorded.');
  }

  return <>
    {expired && view === 'signin' && <p role="status" className="mt-5 rounded-xl bg-[#FEF6E7] p-3 text-sm text-[#704607]">Your session has expired or ended. Sign-in is not connected.</p>}
    {(view === 'invite' || view === 'reset') && <p className="mt-4 text-sm leading-6 text-[#5A6258]">
      {view === 'invite'
        ? 'An invitation cannot be checked for validity, expiry or revocation in this environment. Contact the Nature Field team for assistance.'
        : 'Reset links cannot be checked for validity or expiry in this environment.'}
    </p>}
    <form className="mt-7 space-y-5" noValidate onSubmit={submit}>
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
        <p className="text-xs leading-5 text-[#5A6258]">Use at least 8 characters. The final password policy depends on the identity service.</p>
        <PasswordField id="partner-confirm" label="Confirm new password" value={confirm} onChange={setConfirm} error={errors.confirm} isNew />
      </>}
      {view === 'invite' && <div>
        <label className="flex items-start gap-3 text-sm leading-6 text-[#5A6258]">
          <input type="checkbox" checked={terms} onChange={event => setTerms(event.target.checked)} aria-invalid={!!errors.terms}
            aria-describedby={errors.terms ? 'partner-terms-error' : undefined} className="mt-1 size-4 accent-[#285B3B]" />
          <span>I acknowledge the <a href="/policies/terms" className={linkStyle}>Terms</a> and <a href="/policies/privacy" className={linkStyle}>Privacy Policy</a>. Approved invitation terms are not yet available.</span>
        </label>
        {errors.terms && <p id="partner-terms-error" role="alert" className="mt-1 text-xs text-[#A32A24]">{errors.terms}</p>}
      </div>}
      <Button type="submit" className="w-full min-h-12 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B3B]">
        {view === 'signin' ? 'Sign in' : view === 'forgot' ? 'Send reset instructions' : view === 'reset' ? 'Reset password' : 'Accept invitation'}
      </Button>
      {feedback && <p role="alert" className="rounded-xl bg-[#FEF6E7] p-3 text-sm text-[#704607]">{feedback}</p>}
    </form>
    <div className="mt-8 space-y-3 border-t border-[#E4E5DC] pt-6 text-sm text-[#5A6258]">
      {view === 'signin' ? <>
        <p><a className={linkStyle} href={`${signIn}?view=forgot`}>Forgot password?</a></p>
        <p><a className={linkStyle} href={`${signIn}?view=invite`}>Have an invitation?</a></p>
      </> : <p><a className={linkStyle} href={signIn}>Return to sign in</a></p>}
      {portal === 'distributor' && <p><a className={linkStyle} href="/distributors/apply">Explore the distributor application</a> · <a className={linkStyle} href="/distributor/application-status">Check application status</a></p>}
      {portal === 'admin' && <p>Staff accounts are provisioned separately. Public staff registration is not available.</p>}
      <p><a className={linkStyle} href="/contact">Contact Nature Field for help</a></p>
    </div>
  </>;
}
