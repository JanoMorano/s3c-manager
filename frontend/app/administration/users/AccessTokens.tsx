'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { useI18n } from '@/app/i18n/useI18n';
import { apiFetch } from '@/features/services/api/services.api';
import styles from './users.module.css';

interface AdminAccessToken {
  id: number;
  name: string;
  token_hint: string;
  can_write: boolean;
  expires_at: string;
  last_used_at: string | null;
  username: string;
  is_active: boolean;
}

const ENDPOINT = '/api/v1/admin/access-tokens';

/** MCP tokens of all users. Hidden while nobody has one. */
export default function AccessTokens() {
  const { t, locale } = useI18n();
  const { data, error, mutate } = useSWR<{ items: AdminAccessToken[] }>(ENDPOINT, apiFetch);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  if (error) return <p className={styles.errorBox} role="alert">{t('common.failed')}</p>;
  if (!data?.items.length) return null;

  const date = (value: string | null) => (value ? new Date(value).toLocaleDateString(locale === 'cs' ? 'cs-CZ' : 'en-GB') : t('common.never'));

  async function revoke(token: AdminAccessToken) {
    if (!window.confirm(t('mcp.revoke_confirm', { name: `${token.username}: ${token.name}` }))) return;
    setBusy(true);
    try {
      const response = await fetch(`${ENDPOINT}/${token.id}`, { method: 'DELETE', credentials: 'include' });
      setFailed(!response.ok && response.status !== 404);
      await mutate();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={styles.tableCard} id="access-tokens">
      <div className={styles.tableHeader}>
        <div>
          <h2 className={styles.panelTitle}>{t('mcp.admin_title')}</h2>
          <p className={styles.panelMeta}>{t('mcp.admin_intro')}</p>
        </div>
      </div>
      {failed && <p className={styles.errorBox} role="alert">{t('common.failed')}</p>}
      <ul className={styles.tokenList}>
        {data.items.map((token) => (
          <li key={token.id}>
            <div className={styles.stack}>
              <strong>{token.username} · {token.name} {token.token_hint}</strong>
              <span>
                {t(token.can_write ? 'mcp.read_write' : 'mcp.read_only')} · {t('mcp.expires', { date: date(token.expires_at) })} · {t('mcp.last_used', { date: date(token.last_used_at) })}
                {!token.is_active && ` · ${t('mcp.admin_inactive')}`}
              </span>
            </div>
            <button type="button" className={styles.rowButton} disabled={busy} onClick={() => { void revoke(token); }}>{t('mcp.revoke')}</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
