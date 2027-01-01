'use client';

import useSWR from 'swr';
import { useT } from '@/app/i18n/useI18n';
import styles from './web.module.css';

interface SsoStatus {
  header_sso: { secret_configured: boolean };
  oidc: {
    enabled: boolean;
    issuer_url: string;
    client_id: string;
    redirect_uri: string;
    role_groups: Record<'admin' | 'editor' | 'viewer', string[]>;
    auto_provision: boolean;
  };
}

async function fetchStatus(url: string): Promise<SsoStatus> {
  const response = await fetch(url, { credentials: 'include' });
  if (!response.ok) throw new Error(String(response.status));
  return response.json();
}

/** Sign-in configuration that comes from the deployment, not from this page. */
export default function OidcStatus({ headerSsoEnabled }: { headerSsoEnabled: boolean }) {
  const t = useT();
  const { data } = useSWR('/api/v1/admin/sso-status', fetchStatus);
  if (!data) return null;

  const { oidc } = data;
  const rows: Array<[string, string]> = [
    [t('administration.web.oidc.status'), t(oidc.enabled ? 'administration.web.oidc.enabled' : 'administration.web.oidc.disabled')],
  ];
  if (oidc.enabled) {
    rows.push(
      [t('administration.web.oidc.issuer'), oidc.issuer_url],
      [t('administration.web.oidc.client'), oidc.client_id],
      [t('administration.web.oidc.redirect'), oidc.redirect_uri],
      [t('administration.web.oidc.provisioning'), t(oidc.auto_provision ? 'administration.web.oidc.enabled' : 'administration.web.oidc.disabled')],
    );
    for (const role of ['admin', 'editor', 'viewer'] as const) {
      if (oidc.role_groups[role].length > 0) {
        rows.push([t('administration.web.oidc.groups', { role }), oidc.role_groups[role].join('; ')]);
      }
    }
  }

  return (
    <>
      {headerSsoEnabled && !data.header_sso.secret_configured && (
        <div className={styles.errorBox} role="alert">{t('administration.web.proxy_secret_missing')}</div>
      )}
      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <div>
            <div className={styles.panelTitle}>{t('administration.web.oidc.title')}</div>
            <div className={styles.panelMeta}>{t('administration.web.oidc.desc')}</div>
          </div>
        </div>
        <dl className={styles.statusList}>
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
