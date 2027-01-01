'use client';
/**
 * Install wizard: start (setup token and checks) → administrator → content → done.
 * The state comes from the API; the page never decides itself whether the system is installed.
 */

import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { markInstallReady } from '@/app/components/AuthGuard';
import { useI18n } from '@/app/i18n/useI18n';
import type { Locale } from '@/app/i18n/messages';
import type { InstallModuleInfo, InstallStatusSnapshot } from '@/features/install/installStatus';
import styles from './install.module.css';

const STEPS = ['start', 'admin', 'content', 'done'] as const;
type Step = typeof STEPS[number];

interface EnvironmentCheck { id: string; ok: boolean; severity: 'error' | 'warning' }
interface CheckResult { ok: boolean; checks: Record<string, boolean>; environment: EnvironmentCheck[] }

class RequestError extends Error {
  locked: boolean;
  constructor(message: string, locked = false) { super(message); this.locked = locked; }
}

const EMPTY_ADMIN = { username: '', displayName: '', email: '', password: '', confirmPassword: '' };
type AdminForm = typeof EMPTY_ADMIN;
type AdminErrors = Partial<Record<keyof AdminForm, string>>;

function validateAdmin(form: AdminForm): AdminErrors {
  const errors: AdminErrors = {};
  for (const key of ['username', 'displayName'] as const) if (!form[key].trim()) errors[key] = 'required';
  if (!/^\S+@\S+$/.test(form.email.trim())) errors.email = 'invalid_email';
  if (form.password.length < 10) errors.password = 'password_min';
  else if (![/[A-Z]/, /[a-z]/, /[0-9]/, /[^A-Za-z0-9]/].every((pattern) => pattern.test(form.password))) errors.password = 'password_complexity';
  if (form.password !== form.confirmPassword) errors.confirmPassword = 'password_mismatch';
  return errors;
}

export default function InstallPage() {
  const { t, locale, setLocale } = useI18n();
  const router = useRouter();
  const [info, setInfo] = useState<InstallStatusSnapshot | null>(null);
  const [step, setStep] = useState<Step>('start');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [token, setToken] = useState('');
  const [result, setResult] = useState<CheckResult | null>(null);
  const [admin, setAdmin] = useState<AdminForm>(EMPTY_ADMIN);
  const [adminErrors, setAdminErrors] = useState<AdminErrors>({});
  const [adminName, setAdminName] = useState<string | null>(null);
  const [c3, setC3] = useState(false);
  const [demo, setDemo] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/v1/install/status', { cache: 'no-store' })
      .then((response) => response.json())
      .then((data: InstallStatusSnapshot) => {
        if (cancelled) return;
        setInfo(data);
        setC3(data.modules.some((module) => module.code === 'C3_TAXONOMY' && module.enabled));
        if (data.status === 'READY') { markInstallReady(data.modules); setStep('done'); }
      })
      .catch(() => { if (!cancelled) setError(t('install.page.status_load_failed')); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the state is read once; changing the language must not restart the wizard
  }, []);

  async function post<T>(path: string, body: unknown, acceptFailedCheck = false): Promise<T> {
    let response: Response;
    try {
      response = await fetch(`/api/v1/install/${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-install-setup-token': token.trim() },
        body: JSON.stringify(body),
      });
    } catch {
      throw new RequestError(t('install.page.unavailable'));
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok && !(acceptFailedCheck && data.checks)) throw new RequestError(data.error ?? t('common.failed'), data.locked === true);
    return data as T;
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    setLocked(false);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.failed'));
      setLocked(err instanceof RequestError && err.locked);
    } finally {
      setBusy(false);
    }
  }

  const begin = (takeOver: boolean) => run(async () => {
    setResult(null);
    await post('start', { performed_by: 'wizard', take_over: takeOver });
    setResult(await post<CheckResult>('check-db', {}, true));
  });

  function saveAdmin(event: FormEvent) {
    event.preventDefault();
    const errors = validateAdmin(admin);
    setAdminErrors(errors);
    if (Object.keys(errors).length > 0) return;
    void run(async () => {
      const { username, displayName, email, password } = admin;
      const saved = await post<{ username: string }>('bootstrap-admin', { username, displayName, email, password });
      setAdminName(saved.username);
      setInfo((current) => current && { ...current, admin_exists: true });
      setStep('content');
    });
  }

  const install = () => run(async () => {
    const installed = await post<{ summary?: { modules?: InstallModuleInfo[] } }>('execute', {
      activate_c3: c3, seed_demo: demo, performed_by: adminName ?? 'wizard',
    });
    markInstallReady(installed.summary?.modules ?? []);
    setStep('done');
  });

  const index = STEPS.indexOf(step);
  const back = (to: Step) => <button type="button" className={styles.secondary} disabled={busy} onClick={() => { setError(null); setStep(to); }}>{t('common.back')}</button>;

  function field(name: keyof AdminForm, type: string, autoComplete: string) {
    const problem = adminErrors[name];
    return (
      <label className={styles.field}>
        {t(`install.page.admin.${{ username: 'username', displayName: 'display_name', email: 'email', password: 'password', confirmPassword: 'confirm_password' }[name]}`)}
        <input
          id={`install-${name}`}
          type={type}
          autoComplete={autoComplete}
          value={admin[name]}
          aria-invalid={Boolean(problem)}
          aria-describedby={problem ? `install-${name}-error` : undefined}
          onChange={(event) => setAdmin({ ...admin, [name]: event.target.value })}
        />
        {problem && <span id={`install-${name}-error`} className={styles.problem}>{t(`install.page.admin.validation.${problem}`)}</span>}
      </label>
    );
  }

  const checkRow = (id: string, state: 'ok' | 'warning' | 'error') => (
    <li key={id} className={styles[state]}>
      <strong>{t(`install.check.${id}`)}</strong>
      <span>{t(`install.check.${state === 'ok' ? 'ok' : `${id}.fix`}`)}</span>
    </li>
  );

  const PANELS: Record<Step, () => ReactNode> = {
    start: () => (
      <form onSubmit={(event) => { event.preventDefault(); void begin(false); }}>
        <h1>{t('install.page.start_title')}</h1>
        <p>{t(info?.mode === 'repair' ? 'install.page.repair_intro' : info?.mode === 'upgrade' ? 'install.page.upgrade_intro' : 'install.page.start_intro')}</p>
        {info?.db_error && <p className={styles.alert} role="alert">{info.db_error}</p>}
        <label className={styles.field}>
          {t('install.page.language')}
          <select id="install-locale" value={locale} onChange={(event) => setLocale(event.target.value as Locale)}>
            <option value="cs">Čeština</option>
            <option value="en">English</option>
          </select>
        </label>
        <label className={styles.field}>
          {t('install.page.setup_token_label')}
          <input id="install-token" type="password" autoComplete="off" required value={token} onChange={(event) => { setToken(event.target.value); setResult(null); }} />
          <small>{t('install.page.setup_token_hint')}</small>
        </label>
        {result && (
          <ul className={styles.checks} aria-label={t('install.page.checks')}>
            {Object.entries(result.checks).map(([id, ok]) => checkRow(id, ok ? 'ok' : 'error'))}
            {result.environment?.map((check) => checkRow(check.id, check.ok ? 'ok' : check.severity))}
          </ul>
        )}
        <div className={styles.actions}>
          {locked && <button type="button" className={styles.secondary} disabled={busy} onClick={() => { void begin(true); }}>{t('install.page.take_over')}</button>}
          {result?.ok
            ? <button type="button" className={styles.primary} onClick={() => setStep('admin')}>{t('common.continue')}</button>
            : <button type="submit" className={styles.primary} disabled={busy || !info}>{busy ? t('common.running') : t(result ? 'install.page.check_again' : 'install.page.check')}</button>}
        </div>
      </form>
    ),
    admin: () => (
      <form onSubmit={saveAdmin} noValidate>
        <h1>{t('install.page.admin_title')}</h1>
        <p>{t(info?.admin_exists ? 'install.page.admin_exists' : 'install.page.admin_intro')}</p>
        <div className={styles.pair}>{field('username', 'text', 'username')}{field('displayName', 'text', 'name')}</div>
        {field('email', 'email', 'email')}
        <div className={styles.pair}>{field('password', 'password', 'new-password')}{field('confirmPassword', 'password', 'new-password')}</div>
        <small>{t('install.page.admin.password_policy')}</small>
        <div className={styles.actions}>
          {back('start')}
          {info?.admin_exists && <button type="button" className={styles.secondary} disabled={busy} onClick={() => { setError(null); setStep('content'); }}>{t('install.page.admin_keep')}</button>}
          <button type="submit" className={styles.primary} disabled={busy}>{t(info?.admin_exists ? 'install.page.admin_replace' : 'install.page.admin_create')}</button>
        </div>
      </form>
    ),
    content: () => (
      <form onSubmit={(event) => { event.preventDefault(); void install(); }}>
        <h1>{t('install.page.content_title')}</h1>
        <p>{t('install.page.content_intro')}</p>
        <label className={styles.option}>
          <input id="install-c3" type="checkbox" checked={c3} onChange={(event) => setC3(event.target.checked)} />
          <span><strong>{t('install.page.c3')}</strong>{t('install.page.c3_desc')}</span>
        </label>
        <label className={styles.option}>
          <input id="install-demo" type="checkbox" checked={demo} onChange={(event) => setDemo(event.target.checked)} />
          <span><strong>{t('install.page.demo')}</strong>{t('install.page.demo_desc')}</span>
        </label>
        <div className={styles.actions}>
          {back('admin')}
          <button type="submit" className={styles.primary} disabled={busy}>{t(busy ? 'install.page.installing' : 'install.page.install')}</button>
        </div>
      </form>
    ),
    done: () => (
      <div>
        <h1>{t('install.page.done_title')}</h1>
        <p>{adminName ? t('install.page.done_intro', { username: adminName }) : t('install.page.done_existing')}</p>
        <div className={styles.actions}>
          <button type="button" className={styles.primary} onClick={() => router.replace('/login')}>{t('install.page.go_to_signin')}</button>
        </div>
      </div>
    ),
  };

  return (
    <div className={styles.shell}>
      <header><strong>{t('home.title')}</strong><span>{t('install.wizard_title')}{info?.app_version && ` ${info.app_version}`}</span></header>
      <ol className={styles.steps}>
        {STEPS.map((item, position) => (
          <li key={item} aria-current={item === step ? 'step' : undefined} data-done={position < index || step === 'done' || undefined}>{t(`install.step.${item}`)}</li>
        ))}
      </ol>
      <main className={styles.panel}>
        {error && <p className={styles.alert} role="alert">{error}</p>}
        {info || error ? PANELS[step]() : <p>{t('common.loading')}</p>}
      </main>
    </div>
  );
}
