import { devAccount } from './devAccounts';
import { useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Button, inputClassName } from '../../components/ui';
import { isValidEmail } from '../../utils/validation';
import { useRouter } from '../../app/router';
import { foundationApi, FoundationApiError } from '../../services/foundationApi';
import { platformApi } from '../console/api';

type CustomerView = 'signin' | 'register' | 'verify' | 'forgot' | 'reset';
type Field = 'name' | 'email' | 'password' | 'confirm' | 'terms' | 'code';

const linkStyle = 'font-semibold text-[#285B3B] underline underline-offset-4 hover:text-[#163823]';
const focusStyle = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B3B]';

export function PasswordField({ id, label, value, onChange, error, isNew }: {
  id: string; label: string; value: string; onChange: (value: string) => void; error?: string; isNew: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-[#252B25]">{label}</label>
      <div className="relative">
        <input id={id} type={visible ? 'text' : 'password'} autoComplete={isNew ? 'new-password' : 'current-password'}
          value={value} onChange={event => onChange(event.target.value)} aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined} className={`${inputClassName} min-h-12 pr-24`} />
        <button type="button" aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`} aria-pressed={visible}
          onClick={() => setVisible(!visible)} className={`absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1 rounded px-2 py-2 text-xs text-[#285B3B] ${focusStyle}`}>
          {visible ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
      {error && <p id={`${id}-error`} role="alert" className="mt-1 text-xs text-[#A32A24]">{error}</p>}
    </div>
  );
}

export function CustomerAccessForm({ view, requested, expired, destinationEmail, connected }: {
  view: CustomerView; requested: string | null; expired: boolean; destinationEmail: string | null; connected: boolean;
}) {
  const { navigate } = useRouter();
  const [name, setName] = useState('');
  const prefill = view === 'signin' ? devAccount('customer') : null;
  const [email, setEmail] = useState(prefill?.email ?? '');
  const [password, setPassword] = useState(prefill?.password ?? '');
  const [confirm, setConfirm] = useState('');
  const [terms, setTerms] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [digits, setDigits] = useState<string[]>(Array(6).fill(''));
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  const refs = useRef<Array<HTMLInputElement | null>>([]);

  const signInLink = `/account/auth${requested ? `?next=${encodeURIComponent(requested)}` : ''}`;
  const registrationLink = `/account/auth?view=register${requested ? `&next=${encodeURIComponent(requested)}` : ''}`;
  const recoveryLink = `/account/recover-password${requested ? `?next=${encodeURIComponent(requested)}` : ''}`;
  const verifyLink = `/account/auth?view=verify${requested ? `&next=${encodeURIComponent(requested)}` : ''}`;
  const maskedEmail = destinationEmail && isValidEmail(destinationEmail)
    ? `${destinationEmail.slice(0, 1)}***@${destinationEmail.split('@')[1]}`
    : null;
  const destination = requested === '/cart' || requested === '/checkout' ? '/account/cart'
    : requested && (requested === '/account' || requested.startsWith('/account/') ||
      /^\/(?:shop(?:\/category\/[^/?#]+)?|search|product\/[^/?#]+)(?:[?#].*)?$/.test(requested)) ? requested : '/account';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const next: Partial<Record<Field, string>> = {};
    if (view === 'register' && !name.trim()) next.name = 'Enter your full name.';
    if ((view === 'signin' || view === 'register' || view === 'forgot') && !isValidEmail(email.trim())) next.email = 'Enter a valid email address.';
    if (view === 'signin' && !password) next.password = 'Enter your password.';
    if ((view === 'register' || view === 'reset') && password.length < (connected ? 20 : 8)) next.password = connected ? 'Use at least 20 characters.' : 'Use at least 8 characters.';
    if ((view === 'register' || view === 'reset') && (!confirm || confirm !== password)) next.confirm = 'Passwords must match.';
    if (view === 'register' && !terms) next.terms = 'Accept the Terms and Privacy Policy to continue.';
    if (view === 'verify' && digits.some(digit => !digit)) next.code = 'Enter all six digits.';
    setErrors(next);
    setFeedback('');
    if (Object.keys(next).length) return;
    if (view === 'register' && connected) {
      setBusy(true);
      try {
        await platformApi.registerCustomer({ name: name.trim(), email: email.trim(), password, consent: true });
        await foundationApi.signInCustomer(email.trim(), password);
        navigate(destination, true);
      } catch (failure) {
        setFeedback(failure instanceof FoundationApiError ? failure.message : 'The account service could not be reached. Try signing in if registration completed.');
      } finally { setBusy(false); setPassword(''); setConfirm(''); }
      return;
    }
    if (view === 'signin' && connected) {
      setBusy(true);
      try {
        await foundationApi.signInCustomer(email.trim(), password);
        navigate(destination, true);
      } catch (failure) {
        const status = failure instanceof FoundationApiError ? failure.status : 0;
        setFeedback([400, 401, 403].includes(status) ? 'Email or password could not be verified for a customer account.'
          : status === 429 ? 'Too many sign-in attempts. Wait a little before trying again.'
          : 'The customer service could not be reached. Try again.');
      } finally {
        setBusy(false);
        setPassword('');
      }
      return;
    }
    setPassword('');
    setConfirm('');
    setFeedback(view === 'signin' ? 'Customer sign-in is unavailable. You have not been signed in.'
      : view === 'register' ? 'Account creation is not enabled. No account was created.'
      : view === 'forgot' ? 'Recovery delivery is unavailable. No reset instructions were sent.'
      : view === 'reset' ? 'Reset token validity cannot be checked and no password was changed.'
      : 'Verification is unavailable. The code could not be checked.');
  }

  function updateDigits(index: number, value: string) {
    const numbers = value.replace(/\D/g, '');
    const next = [...digits];
    if (!numbers) {
      next[index] = '';
      setDigits(next);
      return;
    }
    for (let offset = 0; offset < numbers.length && index + offset < 6; offset++) next[index + offset] = numbers[offset];
    setDigits(next);
    refs.current[Math.min(index + numbers.length, 5)]?.focus();
  }

  function handleKey(event: KeyboardEvent<HTMLInputElement>, index: number) {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      event.preventDefault();
      const next = [...digits];
      next[index - 1] = '';
      setDigits(next);
      refs.current[index - 1]?.focus();
    } else if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      refs.current[index - 1]?.focus();
    } else if (event.key === 'ArrowRight' && index < 5) {
      event.preventDefault();
      refs.current[index + 1]?.focus();
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>, index: number) {
    event.preventDefault();
    updateDigits(index, event.clipboardData.getData('text'));
  }

  return (
    <>
      {expired && view === 'signin' && <p role="status" className="mt-5 rounded-xl bg-[#FEF6E7] p-3 text-sm text-[#704607]">Your session has expired or ended.{connected ? ' Sign in again to continue.' : ' Customer sign-in is not connected yet.'}</p>}
      {view === 'verify' && <p className="mt-4 text-sm text-[#5A6258]">{maskedEmail ? `Destination: ${maskedEmail}` : 'No verification destination is available.'}</p>}
      {view === 'reset' && <p className="mt-4 text-sm text-[#5A6258]">Reset links cannot be validated in this environment, including checking whether a link has expired.</p>}
      <form className="mt-7 space-y-5" noValidate aria-busy={busy} onSubmit={event => void submit(event)}>
        {view === 'register' && <div>
          <label htmlFor="customer-name" className="mb-2 block text-sm font-semibold">Full name</label>
          <input id="customer-name" autoComplete="name" value={name} onChange={event => setName(event.target.value)} aria-invalid={!!errors.name}
            aria-describedby={errors.name ? 'customer-name-error' : undefined} className={`${inputClassName} min-h-12`} />
          {errors.name && <p id="customer-name-error" role="alert" className="mt-1 text-xs text-[#A32A24]">{errors.name}</p>}
        </div>}
        {(view === 'signin' || view === 'register' || view === 'forgot') && <div>
          <label htmlFor="customer-email" className="mb-2 block text-sm font-semibold">Email address</label>
          <input id="customer-email" type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)}
            aria-invalid={!!errors.email} aria-describedby={errors.email ? 'customer-email-error' : undefined}
            className={`${inputClassName} min-h-12`} placeholder="name@example.com" />
          {errors.email && <p id="customer-email-error" role="alert" className="mt-1 text-xs text-[#A32A24]">{errors.email}</p>}
        </div>}
        {(view === 'signin' || view === 'register' || view === 'reset') && <PasswordField id="customer-password"
          label={view === 'reset' ? 'New password' : 'Password'} value={password} onChange={setPassword} error={errors.password} isNew={view !== 'signin'} />}
        {(view === 'register' || view === 'reset') && <>
          <p className="text-xs leading-5 text-[#5A6258]">{connected ? 'Use at least 20 characters.' : 'Use at least 8 characters. The final password policy will depend on the account service.'}</p>
          <PasswordField id="customer-confirm" label={view === 'reset' ? 'Confirm new password' : 'Confirm password'}
            value={confirm} onChange={setConfirm} error={errors.confirm} isNew />
        </>}
        {view === 'register' && <div>
          <label className="flex items-start gap-3 text-sm leading-6 text-[#5A6258]">
            <input type="checkbox" checked={terms} onChange={event => setTerms(event.target.checked)} aria-invalid={!!errors.terms}
              aria-describedby={errors.terms ? 'customer-terms-error' : undefined} className={`mt-1 size-4 accent-[#285B3B] ${focusStyle}`} />
            <span>I agree to the <a href="/policies/terms" className={linkStyle}>Terms</a> and <a href="/policies/privacy" className={linkStyle}>Privacy Policy</a>.</span>
          </label>
          {errors.terms && <p id="customer-terms-error" role="alert" className="mt-1 text-xs text-[#A32A24]">{errors.terms}</p>}
          <label className="mt-3 flex items-start gap-3 text-sm leading-6 text-[#5A6258]">
            <input type="checkbox" checked={marketing} onChange={event => setMarketing(event.target.checked)}
              className={`mt-1 size-4 accent-[#285B3B] ${focusStyle}`} />
            <span>Send me optional marketing updates. This preference cannot be saved yet.</span>
          </label>
        </div>}
        {view === 'verify' && <fieldset aria-describedby={errors.code ? 'customer-code-error' : 'customer-code-help'}>
          <legend className="mb-2 text-sm font-semibold">Verification code</legend>
          <p id="customer-code-help" className="mb-3 text-xs text-[#5A6258]">Enter the six-digit code, if you have one.</p>
          <div className="grid grid-cols-6 gap-2">
            {digits.map((digit, index) => <input key={index} ref={element => { refs.current[index] = element; }} aria-label={`Digit ${index + 1}`}
              aria-invalid={!!errors.code} inputMode="numeric" autoComplete={index === 0 ? 'one-time-code' : 'off'}
              value={digit} onChange={event => updateDigits(index, event.target.value)} onKeyDown={event => handleKey(event, index)}
              onPaste={event => handlePaste(event, index)} className={`${inputClassName} min-w-0 px-0 text-center text-lg`} />)}
          </div>
          {errors.code && <p id="customer-code-error" role="alert" className="mt-1 text-xs text-[#A32A24]">{errors.code}</p>}
        </fieldset>}
        {view === 'signin' && <div className="text-right text-sm"><a className={`${linkStyle} ${focusStyle}`} href={recoveryLink}>Forgot password?</a></div>}
        <Button type="submit" className={`w-full min-h-12 ${focusStyle}`}>
          {view === 'signin' ? 'Sign in' : view === 'register' ? 'Create account' : view === 'verify' ? 'Verify code' : view === 'forgot' ? 'Send reset instructions' : 'Reset password'}
        </Button>
        {feedback && <p role="alert" className="rounded-xl bg-[#FEF6E7] p-3 text-sm text-[#704607]">{feedback}</p>}
      </form>
      {view === 'verify' && <div className="mt-5 text-sm text-[#5A6258]">
        <button type="button" className={`${linkStyle} ${focusStyle}`} onClick={() => setFeedback('Code delivery is unavailable. No code was sent or resent.')}>Resend code</button>
        <p className="mt-2 text-xs">Resend cooldown: inactive because no code has been sent.</p>
      </div>}
      <div className="mt-8 space-y-3 border-t border-[#E4E5DC] pt-6 text-sm text-[#5A6258]">
        {view === 'signin' ? <p>New to Nature Field? <a className={linkStyle} href={registrationLink}>Create an account</a></p>
          : <p>Already have an account? <a className={linkStyle} href={signInLink}>Return to sign in</a></p>}
        {view === 'register' && <p><a className={linkStyle} href={verifyLink}>Email verification</a></p>}
      </div>
    </>
  );
}
