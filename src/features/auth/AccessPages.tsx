import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff, Leaf } from 'lucide-react';
import { isDeveloperPreview, useRouter } from '../../app/router';
import { BrandMark } from '../../components/BrandMark';
import { Button, inputClassName } from '../../components/ui';
import { foundationApi, FoundationApiError } from '../../services/foundationApi';
import { isValidEmail } from '../../utils/validation';
import { isConnectedPreviewPath } from '../console/paths';
import { devAccount } from './devAccounts';
import { CustomerAccessForm } from './CustomerAccessForm';
import { PartnerAccessForm } from './PartnerAccessForm';

declare const __NF_CONNECTED__: boolean;

type Portal = 'customer' | 'distributor' | 'admin';
type View = 'signin' | 'register' | 'verify' | 'forgot' | 'reset' | 'console' | 'invite';

const portalNames: Record<Portal, string> = {
  customer: 'Customer account',
  distributor: 'Distributor centre',
  admin: 'Staff access',
};

function accessLink(portal: Portal) {
  return portal === 'customer' ? '/account/auth' : portal === 'distributor' ? '/distributor/auth' : '/admin/auth';
}

export function AccessRedirect({ portal, destination }: { portal: Portal; destination: string }) {
  const { navigate } = useRouter();
  useEffect(() => {
    const next = new URL(destination, window.location.origin);
    next.searchParams.delete('dev');
    navigate(`${accessLink(portal)}?next=${encodeURIComponent(next.pathname + next.search + next.hash)}`, true);
  }, [destination, navigate, portal]);
  return <main className="p-8" role="status">Opening account access…</main>;
}

export function AccessPage({ portal, view = 'signin' }: { portal: Portal; view?: View }) {
  const { navigate, search } = useRouter();
  const prefill = devAccount('admin');
  const [email, setEmail] = useState(portal === 'admin' && view === 'signin' ? prefill?.email ?? '' : '');
  const [password, setPassword] = useState(portal === 'admin' && view === 'signin' ? prefill?.password ?? '' : '');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [message, setMessage] = useState('');
  const [denied, setDenied] = useState(false);
  const [busy, setBusy] = useState(false);
  const preview = isDeveloperPreview(search);
  // Developer Mode signs in with real local accounts so the connected screens can be inspected.
  const connected = __NF_CONNECTED__ && (!preview || isConnectedPreviewPath(window.location.pathname));
  const [checking, setChecking] = useState(portal === 'admin' && view === 'signin' && connected);
  const [attempt, setAttempt] = useState(0);
  const authSlides = [
    '/assets/revamp/hero-afro.jpg',
    '/assets/revamp/natural-curls-portrait.jpg',
    '/assets/revamp/campaign-braids.jpg',
    '/assets/revamp/campaign-locs.jpg',
    '/assets/revamp/nf-source-1.jpg',
    '/assets/revamp/hero-natural-hair.jpg',
  ];
  const [slideIndex, setSlideIndex] = useState(0);
  const [slideVisible, setSlideVisible] = useState(true);
  const slideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    slideTimer.current = setInterval(() => {
      setSlideVisible(false);
      setTimeout(() => {
        setSlideIndex((i) => (i + 1) % authSlides.length);
        setSlideVisible(true);
      }, 500);
    }, 4000);
    return () => { if (slideTimer.current) clearInterval(slideTimer.current); };
  }, [authSlides.length]);
  const params = new URLSearchParams(search);
  const expired = params.get('reason') === 'expired';
  const requested = params.get('next');
  const destination = requested && /^\/admin(\/[a-z-]+)*(\?[\w=&%.-]*)?$/.test(requested) && !requested.startsWith('/admin/auth') ? requested : '/admin';
  const unavailableDestination = portal === 'admin' && !!requested && requested !== destination;
  const available = portal === 'admin' && view === 'signin' && connected;
  const staffSignIn = portal === 'admin' && view === 'signin';
  const customerSignIn = portal === 'customer' && view === 'signin' && connected;
  const distributorSignIn = portal === 'distributor' && view === 'signin' && connected;
  const distributorActivation = portal === 'distributor' && view === 'invite' && connected;
  const staffActivation = portal === 'admin' && view === 'invite' && connected;

  useEffect(() => {
    if (!available) return;
    let active = true;
    setChecking(true);
    setMessage('');
    foundationApi.session().then(() => {
      if (active) navigate(destination, true);
    }).catch((failure: unknown) => {
      if (!active) return;
      if (failure instanceof FoundationApiError && failure.status === 401) return;
      if (failure instanceof FoundationApiError && failure.status === 403) {
        setDenied(true);
        setMessage('This account does not have active staff access. Contact your administrator.');
      } else {
        setMessage('The staff service is unavailable. Check the connection and try again.');
      }
    }).finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, [available, attempt, destination, navigate]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = {
      email: isValidEmail(email.trim()) ? undefined : 'Enter a valid email address.',
      password: password ? undefined : 'Enter your password.',
    };
    setErrors(nextErrors);
    if (nextErrors.email || nextErrors.password) return;
    if (!available) {
      setPassword('');
      setMessage('Staff sign-in is unavailable in this environment. You have not been signed in.');
      return;
    }
    setBusy(true);
    setMessage('');
    setDenied(false);
    try {
      await foundationApi.signIn(email.trim(), password);
      setPassword('');
      navigate(destination, true);
    } catch (failure) {
      setPassword('');
      if (failure instanceof FoundationApiError && failure.status === 403) {
        setDenied(true);
        setMessage('This account does not have active staff access. Contact your administrator.');
      } else if (failure instanceof FoundationApiError && (failure.status === 400 || failure.status === 401)) {
        setMessage('Email or password could not be verified. Check your details and try again.');
      } else if (failure instanceof FoundationApiError && failure.status === 429) {
        setMessage('Too many sign-in attempts. Wait a little before trying again.');
      } else {
        setMessage('The staff service is unavailable. Check the connection and try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  const title = view === 'console' ? 'Console access unavailable'
    : view === 'invite' ? 'Accept your invitation'
    : view === 'register' ? 'Create your account'
    : view === 'verify' ? 'Verify your email'
    : view === 'forgot' ? 'Recover your access'
    : view === 'reset' ? 'Reset your password'
    : portal === 'admin' ? 'Welcome back' : portal === 'distributor' ? 'Partner access' : 'Welcome back';
  const unavailable = preview && !connected ? 'Real account access is disabled in simulation. Use the Developer Mode launcher to open a dashboard with fictional data.'
    : view === 'console' ? 'This administration screen is not connected. Staff can access the dashboard and configuration workspace.'
    : view === 'invite' ? 'Invitation delivery and account activation are not connected. Completing this form will not activate an account.'
    : view === 'register' ? connected ? 'Create a customer account to save your cart, place orders and track delivery. Use a password of at least 6 characters.' : 'Customer registration is not available yet. No account will be created here.'
    : view === 'verify' ? 'Email verification is not available yet. No verification email has been sent.'
    : view === 'forgot' ? 'Password recovery is not available yet. No recovery email will be sent.'
    : view === 'reset' ? 'Password reset is not available yet. No password has been changed.'
    : portal === 'distributor' ? 'Distributor sign-in and invitation activation are not connected yet. Applying does not create or approve an account.'
    : portal === 'customer' ? 'Customer sign-in is not connected yet.'
    : 'Staff sign-in is available only in the connected local foundation environment.';

  const linkStyle = 'font-semibold text-[#285B3B] underline underline-offset-4 hover:text-[#163823]';
  return (
    <div className="min-h-screen bg-[#EDF0E6] px-4 py-6 sm:px-8 sm:py-10">
      <div className="mx-auto grid min-h-[calc(100vh-3rem)] max-w-6xl overflow-hidden rounded-3xl bg-[#FFFEFA] shadow-[0_20px_70px_rgba(29,71,45,0.12)] md:grid-cols-2">
        <aside className="relative hidden min-h-[42rem] overflow-hidden bg-[#1D472D] md:flex md:flex-col md:justify-between md:p-10">
          <img src={authSlides[slideIndex]} alt="" className="absolute inset-0 h-full w-full object-cover transition-opacity duration-500" style={{ opacity: slideVisible ? 1 : 0 }} />
          <div className="absolute inset-0 bg-gradient-to-t from-[#102b1c]/95 via-[#1D472D]/40 to-[#102b1c]/40" />
          <div className="relative"><BrandMark inverted /></div>
          <div className="relative max-w-md text-[#FFFEFA]">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-[#DDE5C8]">Naturally, with care</p>
            <p className="font-editorial text-4xl leading-tight lg:text-5xl">Rooted in nature.<br />Made for your journey.</p>
            <p className="mt-4 text-sm leading-6 text-[#EDF2EA]">Thoughtful care, inspired by nature and made for everyday life.</p>
          </div>
        </aside>
        <main className="flex min-w-0 flex-col px-6 py-8 sm:px-12 lg:px-16">
          <div className="flex items-center justify-between gap-4">
            <a href="/" className="md:hidden"><BrandMark size="sm" /></a>
            <a href="/" className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-[#5A6258] hover:text-[#1D472D]">
              <ArrowLeft aria-hidden="true" className="size-4" /> Back to shop
            </a>
          </div>
          <div className="relative mt-8 h-24 overflow-hidden rounded-2xl bg-[#1D472D] md:hidden">
            <img src={authSlides[slideIndex]} alt="" className="absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-500" style={{ opacity: slideVisible ? 1 : 0 }} />
            <div className="absolute inset-0 bg-[#102b1c]/55" />
            <p className="relative flex h-full items-center px-5 font-editorial text-xl text-[#FFFEFA]">Rooted in nature, made with care.</p>
          </div>
          <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
            <div className="mb-6 grid size-12 place-items-center rounded-2xl bg-[#E8EFDF] text-[#285B3B]">
              <Leaf aria-hidden="true" className="size-6" />
            </div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#6F734B]">{portalNames[portal]}</p>
            <h1 className="font-editorial text-3xl font-semibold text-[#1D472D] sm:text-4xl">{title}</h1>
            <p className="mt-3 text-sm leading-6 text-[#5A6258]">
              {available ? 'Sign in with your provisioned staff account to access the connected staff workspace.'
                : distributorSignIn ? 'Sign in with the distributor account provided by Nature Field to order wholesale and track your orders.'
                : distributorActivation ? 'Set a password for the distributor account approved by Nature Field.'
                : staffActivation ? 'Set a password to activate the staff account Nature Field created for you.'
                : customerSignIn ? 'Sign in with your existing customer account. You can also create an account to start shopping.' : unavailable}
            </p>
            {portal === 'admin' && view === 'signin' && params.get('activated') === '1' &&
              <p role="status" className="mt-4 rounded-xl bg-[#E8F1E4] p-3 text-sm text-[#1D5A31]">Your staff account is activated. Sign in with your work email and new password.</p>}
            {requested && portal === 'customer' && !connected &&
              <p className="mt-3 text-xs text-[#5A6258]">{customerSignIn
                ? 'The requested page is not connected yet. Signing in opens your account instead.'
                : 'The requested page requires account access, which is not connected yet.'}</p>}
            {unavailableDestination && <p role="status" className="mt-4 rounded-xl bg-[#FEF6E7] p-3 text-sm text-[#704607]">The requested staff screen is not available. Signing in opens the administration overview instead.</p>}
            {expired && staffSignIn && <p role="status" className="mt-5 rounded-xl bg-[#FEF6E7] p-3 text-sm text-[#704607]">Your session has expired or ended. Sign in again to continue.</p>}
            {message && <p role="alert" className="mt-5 rounded-xl bg-[#FDF0EF] p-3 text-sm text-[#A32A24]">{message}</p>}
            {portal === 'customer' && view !== 'console' && view !== 'invite' && <CustomerAccessForm key={view} view={view}
              requested={requested} expired={expired} destinationEmail={params.get('email')} connected={__NF_CONNECTED__} />}
            {portal !== 'customer' && view !== 'console' && (portal === 'distributor' || view !== 'signin') &&
              (view === 'signin' || view === 'invite' || view === 'forgot' || view === 'reset') &&
              <PartnerAccessForm key={`${portal}-${view}`} portal={portal} view={view} expired={expired} connected={distributorSignIn || distributorActivation || staffActivation} requested={requested} />}
            {staffSignIn && (
              checking ? <p role="status" className="mt-6 text-sm text-[#5A6258]">Checking your session…</p> :
              <form className="mt-7 space-y-5" noValidate onSubmit={submit}>
                <div>
                  <label htmlFor="access-email" className="mb-2 block text-sm font-semibold">Staff email</label>
                  <input id="access-email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)}
                    aria-invalid={!!errors.email} aria-describedby={errors.email ? 'access-email-error' : undefined}
                    className={inputClassName} placeholder="name@example.com" />
                  {errors.email && <p id="access-email-error" role="alert" className="mt-1 text-xs text-[#A32A24]">{errors.email}</p>}
                </div>
                <div>
                  <label htmlFor="access-password" className="mb-2 block text-sm font-semibold">Password</label>
                  <div className="relative">
                    <input id="access-password" type={showPassword ? 'text' : 'password'} autoComplete="current-password"
                      value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!errors.password}
                      aria-describedby={errors.password ? 'access-password-error' : undefined}
                      className={`${inputClassName} pr-24`} placeholder="Enter your password" />
                    <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}
                      onClick={() => setShowPassword(!showPassword)} className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1 rounded px-2 py-2 text-xs text-[#285B3B]">
                      {showPassword ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  {errors.password && <p id="access-password-error" role="alert" className="mt-1 text-xs text-[#A32A24]">{errors.password}</p>}
                </div>
                <Button type="submit" loading={busy} className="w-full min-h-12">Sign in</Button>
              </form>
            )}
            {denied && <button type="button" className={`mt-4 text-left text-sm ${linkStyle}`} onClick={async () => {
              setBusy(true);
              try { await foundationApi.signOut(); setDenied(false); setMessage(''); }
              catch { setMessage('Could not sign out. Check the connection and try again.'); }
              finally { setBusy(false); }
            }} disabled={busy}>Sign out of this account</button>}
            {available && message && !denied && <button type="button" onClick={() => setAttempt((n) => n + 1)} className={`mt-4 text-left text-sm ${linkStyle}`}>Check connection again</button>}
            {portal === 'admin' && (view === 'signin' || view === 'console') && <div className="mt-8 space-y-3 border-t border-[#E4E5DC] pt-6 text-sm text-[#5A6258]">
              {view === 'signin' && <p><a className={linkStyle} href={`${accessLink(portal)}?view=forgot`}>Forgot password?</a></p>}
              {view === 'signin' && <p><a className={linkStyle} href="/admin/auth?view=invite">Have an invitation?</a></p>}
              {view !== 'signin' && <p><a className={linkStyle} href={accessLink(portal)}>Return to sign in</a></p>}
              {view === 'console' && <p><a className={linkStyle} href="/admin/foundation">Open connected foundation</a></p>}
              {portal === 'admin' && <p>Staff accounts are provisioned separately. Public staff registration is not available.</p>}
            </div>}
          </div>
          <p className="text-xs text-[#6F786D]">Nature Field · Account access</p>
        </main>
      </div>
    </div>
  );
}
