'use client';

import { useState, type FormEvent } from 'react';
import useSWR from 'swr';
import { useI18n } from '@/app/i18n/useI18n';
import styles from './user-info.module.css';

interface AccessToken {
  id: number;
  name: string;
  token_hint: string;
  can_write: boolean;
  expires_at: string;
  last_used_at: string | null;
}

interface TokenList { items: AccessToken[]; can_write: boolean; max_days: number }

const ENDPOINT = '/api/v1/mcp/tokens';

async function request<T>(url: string, init?: RequestInit): Promise<T | null> {
  const response = await fetch(url, { credentials: 'include', headers: { 'Content-Type': 'application/json' }, ...init });
  // MCP is off by default; the section is then not shown.
  if (response.status === 404 && !init) return null;
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error ?? `HTTP ${response.status}`);
  return body as T;
}

/** Personal tokens for AI assistants that connect over MCP. */
export default function McpTokens() {
  const { t, locale } = useI18n();
  const { data, mutate } = useSWR<TokenList | null>(ENDPOINT, (url: string) => request<TokenList>(url), { revalidateOnFocus: false });
  const [created, setCreated] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!data) return null;

  const date = (value: string | null) => (value ? new Date(value).toLocaleDateString(locale === 'cs' ? 'cs-CZ' : 'en-GB') : t('common.never'));

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      await mutate();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.failed'));
    } finally {
      setBusy(false);
    }
  }

  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    void run(async () => {
      const result = await request<{ token: string }>(ENDPOINT, {
        method: 'POST',
        body: JSON.stringify({ name: fields.get('name'), days: Number(fields.get('days')), can_write: fields.get('can_write') === 'on' }),
      });
      setCreated(result?.token ?? null);
      form.reset();
    });
  }

  function revoke(token: AccessToken) {
    if (!window.confirm(t('mcp.revoke_confirm', { name: token.name }))) return;
    setCreated(null);
    void run(async () => { await request(`${ENDPOINT}/${token.id}`, { method: 'DELETE' }); });
  }

  return (
    <section className={styles.section} id="mcp">
      <div className={styles.sectionHeader}><h2 className={styles.sectionTitle}>{t('mcp.title')}</h2></div>
      <div className={styles.mcpBody}>
        <p>{t('mcp.intro')}</p>
        <p>{t('mcp.address')} <code>{`${window.location.origin}/api/v1/mcp`}</code></p>

        <form className={styles.mcpForm} onSubmit={create}>
          <label>{t('mcp.name')}<input className={styles.input} name="name" required maxLength={100} placeholder={t('mcp.name_example')} /></label>
          <label>
            {t('mcp.validity')}
            <select className={styles.input} name="days" defaultValue="90">
              {[7, 30, 90, 365].map((days) => <option key={days} value={days}>{t('mcp.days', { count: String(days) })}</option>)}
            </select>
          </label>
          {data.can_write && <label className={styles.mcpCheck}><input type="checkbox" name="can_write" />{t('mcp.can_write')}</label>}
          <button type="submit" className={styles.btnPrimary} disabled={busy}>{t('mcp.create')}</button>
        </form>

        {error && <p className={styles.saveError} role="alert">{error}</p>}
        {created && (
          <div className={styles.mcpToken} role="status">
            <p>{t('mcp.copy_now')}</p>
            <code>{created}</code>
            <button type="button" className={styles.btnPrimary} onClick={() => { void navigator.clipboard?.writeText(created); }}>{t('mcp.copy')}</button>
          </div>
        )}

        {data.items.length > 0 && (
          <ul className={styles.mcpList}>
            {data.items.map((token) => (
              <li key={token.id}>
                <span>
                  <strong>{token.name}</strong> <code>{token.token_hint}</code>
                  <small>
                    {t(token.can_write ? 'mcp.read_write' : 'mcp.read_only')} · {t('mcp.expires', { date: date(token.expires_at) })} · {t('mcp.last_used', { date: date(token.last_used_at) })}
                  </small>
                </span>
                <button type="button" className={styles.mcpRevoke} disabled={busy} onClick={() => revoke(token)}>{t('mcp.revoke')}</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
