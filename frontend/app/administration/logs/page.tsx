'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { useI18n } from '@/app/i18n/useI18n';
import { apiFetch } from '@/features/services/api/services.api';
import styles from './logs.module.css';

interface AuditEntry {
  id: number;
  table_name: string;
  record_id: string | null;
  record_label: string | null;
  action: string;
  old_values: unknown;
  new_values: unknown;
  changed_fields: string | string[] | null;
  performed_by: string | null;
  client_ip: string | null;
  user_agent: string | null;
  performed_at: string;
}

const PAGE_SIZE = 50;

function asText(value: unknown) {
  if (typeof value !== 'string') return JSON.stringify(value, null, 2);
  try {
    return JSON.stringify(JSON.parse(value), null, 2);
  } catch {
    return value;
  }
}

/** Token id when the change came through the MCP endpoint. */
function mcpToken(entry: AuditEntry) {
  return /^mcp\/(\d+)$/.exec(entry.user_agent ?? '')?.[1];
}

/** Audit trail of the whole application, read only. */
export default function AuditLogPage() {
  const { t, locale } = useI18n();
  const [page, setPage] = useState(1);
  const { data, error } = useSWR<{ total: number; items: AuditEntry[] }>(
    `/api/v1/admin/logs?page=${page}&limit=${PAGE_SIZE}`, apiFetch, { keepPreviousData: true },
  );
  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / PAGE_SIZE));

  return (
    <div className={styles.shell}>
      <header>
        <h1 className={styles.title}>{t('audit_log.title')}</h1>
        <p className={styles.lead}>{t('audit_log.lead')}</p>
      </header>
      {error && <p className={styles.error} role="alert">{t('audit_log.load_failed')}</p>}
      {!data && !error && <p className={styles.lead}>{t('common.loading')}</p>}
      {data && (
        <>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  {['time', 'user', 'action', 'record', 'detail'].map((column) => <th key={column}>{t(`audit_log.column.${column}`)}</th>)}
                </tr>
              </thead>
              <tbody>
                {data.items.map((entry) => (
                  <tr key={entry.id}>
                    <td className={styles.nowrap}>{new Date(entry.performed_at).toLocaleString(locale === 'cs' ? 'cs-CZ' : 'en-GB')}</td>
                    <td>{entry.performed_by ?? '—'}{entry.client_ip && <small>{entry.client_ip}</small>}{mcpToken(entry) && <small>{t('audit_log.via_mcp', { id: mcpToken(entry)! })}</small>}</td>
                    <td className={styles.nowrap}>{entry.action}</td>
                    <td>{entry.record_label ?? entry.record_id ?? '—'}<small>{entry.table_name}</small></td>
                    <td>
                      {entry.old_values || entry.new_values ? (
                        <details>
                          <summary>{t('audit_log.show')}</summary>
                          {Boolean(entry.old_values) && <><strong>{t('audit_log.before')}</strong><pre>{asText(entry.old_values)}</pre></>}
                          {Boolean(entry.new_values) && <><strong>{t('audit_log.after')}</strong><pre>{asText(entry.new_values)}</pre></>}
                        </details>
                      ) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className={styles.pagination}>
            <span>{t('service_list.page', { page: String(page), total: String(pages) })}</span>
            <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('service_list.previous')}</button>
            <button type="button" disabled={page >= pages} onClick={() => setPage(page + 1)}>{t('service_list.next')}</button>
          </div>
        </>
      )}
    </div>
  );
}
