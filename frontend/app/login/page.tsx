'use client';
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { restoreAuthSession, setAuthSnapshotFromUser } from '@/features/auth/authStore';
import { useT } from '@/app/i18n/useI18n';
import styles from './login.module.css';

/**
 * SECURITY: validate `next` redirect parameter to prevent open redirect attacks.
 * Only allows relative paths starting with '/'. Rejects external URLs, protocol-relative
 * URLs, and paths that try to escape the origin.
 */
function sanitizeNext(raw: string | null | undefined): string {
  const fallback = '/';
  if (!raw) return fallback;
  try {
    // Reject anything that looks like an absolute URL or protocol-relative URL
    if (/^(https?:|\/\/|javascript:|data:)/i.test(raw)) return fallback;
    // Must start with '/' (relative path)
    if (!raw.startsWith('/')) return fallback;
    // Reject paths with backslashes (Windows-style bypass attempts)
    if (raw.includes('\\')) return fallback;
    // Reject encoded slashes that could form //external.com
    const decoded = decodeURIComponent(raw);
    if (/^\/\//i.test(decoded)) return fallback;
    return raw;
  } catch {
    return fallback;
  }
}

// Codes returned by GET /api/v1/auth/oidc/callback.
const SSO_ERRORS = [
  'provider_unavailable', 'expired', 'rejected', 'no_account', 'no_role',
  'account_disabled', 'account_conflict', 'domain_not_allowed', 'missing_identity',
] as const;

export default function LoginPage() {
  const t = useT();
  const router       = useRouter();
  const searchParams = useSearchParams();
  const usernameInputId = 'login-username';
  const passwordInputId = 'login-password';
  const [form,  setForm]  = useState({ username: '', password: '' });
  const [error, setError] = useState<string | null>(null);
  const [busy,  setBusy]  = useState(false);
  const [ssoChecking, setSsoChecking] = useState(false);
  const [ssoMessage, setSsoMessage] = useState<string | null>(null);
  const [oidc, setOidc] = useState<{ label: string | null; adminOnlyPassword: boolean } | null>(null);
  const ssoError = searchParams?.get('sso_error');
  const ssoErrorKey = SSO_ERRORS.find((code) => code === ssoError) ?? (ssoError ? 'failed' : null);

  useEffect(() => {
    const next = sanitizeNext(searchParams?.get('next'));
    let cancelled = false;

    async function bootstrap() {
      try {
        const session = await restoreAuthSession();
        if (cancelled) return;
        if (session) {
          if (session.must_change_password) {
            router.replace(`/user-info?must_change_password=1&next=${encodeURIComponent(next)}`);
            return;
          }
          router.replace(next);
          return;
        }

        const modesRes = await fetch('/api/v1/auth/modes', { cache: 'no-store', credentials: 'include' });
        if (cancelled) return;
        if (!modesRes.ok) {
          setSsoMessage(null);
          return;
        }

        const modes = await modesRes.json().catch(() => null);
        if (!cancelled && modes?.oidc) {
          setOidc({ label: modes.oidc_label ?? null, adminOnlyPassword: modes.local_admin_only === true });
        }
        if (cancelled || !modes?.sso) {
          setSsoMessage(null);
          return;
        }

        setSsoChecking(true);
        const res = await fetch('/api/v1/auth/sso', { cache: 'no-store', credentials: 'include' });
        if (cancelled) return;

        if (res.status === 204) {
          setSsoMessage(null);
          return;
        }

        if (res.ok) {
          const data = await res.json();
          if (cancelled) return;
          setAuthSnapshotFromUser(data.user);
          if (data.user?.must_change_password) {
            router.replace(`/user-info?must_change_password=1&next=${encodeURIComponent(next)}`);
            return;
          }
          router.replace(next);
          return;
        }

        await res.text().catch(() => '');
        if (cancelled) return;
        if (res.status === 403) {
          setSsoMessage(t('auth.login.sso_denied'));
        } else {
          setSsoMessage(null);
        }
      } catch {
        if (!cancelled) setSsoMessage(null);
      } finally {
        if (!cancelled) setSsoChecking(false);
      }
    }

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, [router, searchParams, t]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: form.username.trim(), password: form.password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? t('auth.login.error_failed'));
      setAuthSnapshotFromUser(data.user);
      const next = sanitizeNext(searchParams?.get('next'));
      if (data.user?.must_change_password) {
        router.replace(`/user-info?must_change_password=1&next=${encodeURIComponent(next)}`);
        return;
      }
      router.replace(next);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('auth.login.error_generic'));
    } finally { setBusy(false); }
  }

  return (
    <div className={styles.shell}>
        <div className={styles.card}>
        <div className={styles.logo}>SC</div>
        <h1 className={styles.title}>Service Catalogue</h1>
        <p className={styles.subtitle}>{t('auth.login.subtitle')}</p>
        {ssoChecking && <div className={styles.infoMsg} role="status">{t('auth.login.sso_checking')}</div>}
        {!ssoChecking && ssoMessage && <div className={styles.infoMsg} role="status">{ssoMessage}</div>}
        {ssoErrorKey && <div className={styles.errorMsg} role="alert">{t(`auth.login.sso_error.${ssoErrorKey}`)}</div>}
        {oidc && (
          <>
            {/* A full navigation: the endpoint redirects to the identity provider. */}
            <a
              className={styles.ssoBtn}
              href={`/api/v1/auth/oidc/login?next=${encodeURIComponent(sanitizeNext(searchParams?.get('next')))}`}
            >
              {oidc.label || t('auth.login.sso_button')}
            </a>
            <div className={styles.divider}>
              <span>{t(oidc.adminOnlyPassword ? 'auth.login.local_admin_divider' : 'auth.login.local_divider')}</span>
            </div>
          </>
        )}
        <form onSubmit={handleSubmit} className={styles.form}>
          <label className={styles.label} htmlFor={usernameInputId}>{t('auth.login.username_label')}</label>
          <input
            id={usernameInputId}
            className={styles.input}
            type="text"
            autoComplete="username"
            autoFocus
            value={form.username}
            onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
            disabled={busy}
            required
          />
          <label className={styles.label} htmlFor={passwordInputId}>{t('auth.login.password_label')}</label>
          <input
            id={passwordInputId}
            className={styles.input}
            type="password"
            autoComplete="current-password"
            value={form.password}
            onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
            disabled={busy}
            required
          />
          {error && <div className={styles.errorMsg} role="alert">{error}</div>}
          <button className={styles.btn} type="submit" disabled={busy}>
            {ssoChecking ? t('common.loading') : busy ? t('auth.login.logging_in') : t('auth.login.submit')}
          </button>
        </form>
      </div>
    </div>
  );
}
