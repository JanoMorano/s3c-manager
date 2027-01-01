'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useState, useEffect } from 'react'
import useSWR from 'swr'
import { useT } from '@/app/i18n/useI18n'
import { apiFetch } from '@/features/services/api/services.api'
import { useGroup } from '@/features/admin/hooks/useGroups'
import {
  updateGroup,
  setGroupPermissions,
  addGroupMember,
  removeGroupMember,
} from '@/features/admin/api/groups.api'
import { PERMISSION_SECTIONS, supportedPermissionKeys } from '@/features/admin/constants/permissionResources'
import type { GroupPermission, GroupMember } from '@/features/admin/types/groups.types'
import styles from '../groups.module.css'

type Tab = 'info' | 'permissions' | 'members'

export default function GroupDetailPage() {
  const params   = useParams<{ id: string }>()
  const groupIdRaw = Number(params?.id ?? '')
  const groupId = Number.isFinite(groupIdRaw) && groupIdRaw > 0 ? groupIdRaw : null
  const { group, isLoading, error, mutate } = useGroup(groupId)

  const t = useT()
  const [activeTab, setActiveTab] = useState<Tab>('info')
  const { data: users } = useSWR<Array<{ username: string; display_name: string | null; role: string; is_active: boolean }>>(
    activeTab === 'members' ? '/api/v1/admin/users' : null, apiFetch,
  )

  // ── Info panel state ────────────────────────────────────────────────────
  const [groupName,    setGroupName]    = useState('')
  const [description,  setDescription]  = useState('')
  const [isActive,     setIsActive]     = useState(true)
  const [infoSaving,   setInfoSaving]   = useState(false)
  const [infoMsg,      setInfoMsg]      = useState<{ ok: boolean; text: string } | null>(null)

  /* eslint-disable react-hooks/set-state-in-effect -- U5: editable group form is hydrated from async group detail data. */
  useEffect(() => {
    if (group) {
      setGroupName(group.group_name)
      setDescription(group.description ?? '')
      setIsActive(group.is_active)
    }
  }, [group])
  /* eslint-enable react-hooks/set-state-in-effect */

  async function handleSaveInfo() {
    if (groupId == null) return
    setInfoSaving(true)
    setInfoMsg(null)
    try {
      await updateGroup(groupId, { group_name: groupName, description, is_active: isActive })
      await mutate()
      setInfoMsg({ ok: true, text: 'Uloženo.' })
    } catch (err) {
      setInfoMsg({ ok: false, text: err instanceof Error ? err.message : 'Chyba' })
    } finally {
      setInfoSaving(false)
    }
  }

  // ── Permissions panel state ─────────────────────────────────────────────
  // Set of "scope|permission|resource" keys currently checked
  const [checkedPerms, setCheckedPerms] = useState<Set<string>>(new Set())
  const [permSaving,   setPermSaving]   = useState(false)
  const [permMsg,      setPermMsg]      = useState<{ ok: boolean; text: string } | null>(null)

  /* eslint-disable react-hooks/set-state-in-effect -- U5: permissions checkboxes mirror persisted group permissions before editing. */
  useEffect(() => {
    if (group?.permissions) {
      setCheckedPerms(new Set(supportedPermissionKeys(group.permissions)))
    }
  }, [group])
  /* eslint-enable react-hooks/set-state-in-effect */

  function togglePerm(scope: string, permission: string, resource: string) {
    const key = `${scope}|${permission}|${resource}`
    setCheckedPerms(prev => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  function selectAll(scope: string, permission: string, resources: readonly string[]) {
    setCheckedPerms(prev => {
      const next = new Set(prev)
      resources.forEach(r => next.add(`${scope}|${permission}|${r}`))
      return next
    })
  }

  function deselectAll(scope: string, permission: string, resources: readonly string[]) {
    setCheckedPerms(prev => {
      const next = new Set(prev)
      resources.forEach(r => next.delete(`${scope}|${permission}|${r}`))
      return next
    })
  }

  async function handleSavePermissions() {
    if (groupId == null) return
    setPermSaving(true)
    setPermMsg(null)
    try {
      const permissions: GroupPermission[] = Array.from(checkedPerms).map(key => {
        const [scope, permission, resource] = key.split('|') as [GroupPermission['scope'], GroupPermission['permission'], string]
        return { scope, permission, resource }
      })
      await setGroupPermissions(groupId, permissions)
      await mutate()
      setPermMsg({ ok: true, text: `Uloženo ${permissions.length} oprávnění.` })
    } catch (err) {
      setPermMsg({ ok: false, text: err instanceof Error ? err.message : 'Chyba' })
    } finally {
      setPermSaving(false)
    }
  }

  // ── Members panel state ─────────────────────────────────────────────────
  const [newMemberSub, setNewMemberSub] = useState('')
  const [memberAdding, setMemberAdding] = useState(false)
  const [memberError,  setMemberError]  = useState<string | null>(null)
  const [removingId,   setRemovingId]   = useState<string | null>(null)

  async function handleAddMember() {
    if (groupId == null) return
    if (!newMemberSub.trim()) return
    setMemberAdding(true)
    setMemberError(null)
    try {
      await addGroupMember(groupId, newMemberSub.trim())
      setNewMemberSub('')
      await mutate()
    } catch (err) {
      setMemberError(err instanceof Error ? err.message : 'Chyba')
    } finally {
      setMemberAdding(false)
    }
  }

  async function handleRemoveMember(userSub: string) {
    if (groupId == null) return
    if (!confirm(`Odebrat "${userSub}" ze skupiny?`)) return
    setRemovingId(userSub)
    try {
      await removeGroupMember(groupId, userSub)
      await mutate()
    } catch (err) {
      setMemberError(err instanceof Error ? err.message : 'Chyba')
    } finally {
      setRemovingId(null)
    }
  }

  // ── Render guards ───────────────────────────────────────────────────────
  if (groupId == null) return (
    <div className={styles.shell}>
      <div className={styles.errorBanner}>Invalid group identifier</div>
      <Link href="/administration/groups" className={styles.btnSecondary}>← Zpět</Link>
    </div>
  )
  if (isLoading) return <div className={styles.shell}><p className={styles.loading}>Načítám…</p></div>
  if (error || !group) return (
    <div className={styles.shell}>
      <div className={styles.errorBanner}>{error?.message ?? 'Skupina nenalezena'}</div>
      <Link href="/administration/groups" className={styles.btnSecondary}>← Zpět</Link>
    </div>
  )

  return (
    <div className={styles.shell}>
      <div className={styles.breadcrumb}>
        <Link href="/administration/groups">Group Management</Link>
        <span>›</span>
        <span>{group.group_name}</span>
      </div>

      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>{group.group_name}</h1>
          <p className={styles.subtitle}>
            <span className={styles.codeBadge}>{group.group_code}</span>
            {' · '}
            <span className={`${styles.activeBadge} ${group.is_active ? styles.badgeActive : styles.badgeInactive}`}>
              {group.is_active ? 'Active' : 'Inactive'}
            </span>
            {' · '}
            {group.member_count ?? group.members?.length ?? 0} members
          </p>
        </div>
      </div>

      {/* ── Tabs ─────────────────────────────────────────────────────────── */}
      <div className={styles.tabBar}>
        {(['info', 'permissions', 'members'] as Tab[]).map(tab => (
          <button
            key={tab}
            className={`${styles.tabBtn} ${activeTab === tab ? styles.tabActive : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab === 'info'        ? 'Info'
            : tab === 'permissions' ? `Permissions (${checkedPerms.size})`
            : `Members (${group.members?.length ?? 0})`}
          </button>
        ))}
      </div>

      {/* ════ TAB: INFO ════════════════════════════════════════════════════ */}
      {activeTab === 'info' && (
        <div className={styles.infoPanel}>
          {infoMsg && (
            <div className={infoMsg.ok ? styles.successBanner : styles.errorBanner}>
              {infoMsg.text}
            </div>
          )}
          <div className={styles.formGroup}>
            <label>Group Code</label>
            <input type="text" value={group.group_code} readOnly />
          </div>
          <div className={styles.formGroup}>
            <label>Group Name *</label>
            <input
              type="text"
              value={groupName}
              onChange={e => setGroupName(e.target.value)}
              placeholder="Např. IT Operations"
            />
          </div>
          <div className={styles.formGroup}>
            <label>Description</label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Volitelný popis skupiny…"
            />
          </div>
          <div className={styles.formGroup}>
            <label>Status</label>
            <div className={styles.toggleRow}>
              <button
                className={`${styles.toggle} ${isActive ? styles.toggleOn : styles.toggleOff}`}
                onClick={() => setIsActive(v => !v)}
                title={isActive ? 'Deaktivovat' : 'Aktivovat'}
              />
              <span>{isActive ? 'Active' : 'Inactive'}</span>
            </div>
          </div>
          <button
            className={styles.btnSave}
            onClick={handleSaveInfo}
            disabled={infoSaving || !groupName.trim()}
          >
            {infoSaving ? 'Ukládám…' : 'Save'}
          </button>
        </div>
      )}

      {/* ════ TAB: PERMISSIONS ═════════════════════════════════════════════ */}
      {activeTab === 'permissions' && (
        <div>
          {permMsg && (
            <div className={permMsg.ok ? styles.successBanner : styles.errorBanner}>
              {permMsg.text}
            </div>
          )}

          <p className={styles.permIntro}>{t('access.intro')}</p>
          {(['service_catalogue', 'c3_taxonomy'] as const).map(scope => (
            <div key={scope} className={styles.permScope}>
              <h2 className={styles.permScopeTitle}>{t(`access.scope.${scope}`)}</h2>
              {PERMISSION_SECTIONS.filter(section => section.scope === scope).map(section => (
                <PermSection
                  key={section.permission}
                  section={section}
                  checkedPerms={checkedPerms}
                  onToggle={togglePerm}
                  onSelectAll={selectAll}
                  onDeselectAll={deselectAll}
                />
              ))}
            </div>
          ))}

          <button
            className={`${styles.btnSave} ${styles.savePermBtn}`}
            onClick={handleSavePermissions}
            disabled={permSaving}
          >
            {permSaving ? 'Ukládám…' : `Save Permissions (${checkedPerms.size} checked)`}
          </button>
        </div>
      )}

      {/* ════ TAB: MEMBERS ═════════════════════════════════════════════════ */}
      {activeTab === 'members' && (
        <div>
          {memberError && <div className={styles.errorBanner}>{memberError}</div>}

          <div className={styles.addMemberRow}>
            <select
              className={styles.addMemberInput}
              aria-label={t('access.member')}
              value={newMemberSub}
              onChange={e => setNewMemberSub(e.target.value)}
            >
              <option value="">{t('access.choose_user')}</option>
              {(users ?? [])
                .filter(user => user.is_active && !(group.members as GroupMember[] | undefined)?.some(m => m.user_sub.toLowerCase() === user.username.toLowerCase()))
                .map(user => (
                  <option key={user.username} value={user.username}>
                    {user.display_name ? `${user.display_name} (${user.username})` : user.username} · {user.role}
                  </option>
                ))}
            </select>
            <button
              className={styles.btnPrimary}
              onClick={handleAddMember}
              disabled={memberAdding || !newMemberSub.trim()}
            >
              {memberAdding ? '…' : 'Add Member'}
            </button>
          </div>

          {(!group.members || group.members.length === 0) ? (
            <p className={styles.emptyState}>Žádní členové. Přidejte prvního pomocí pole výše.</p>
          ) : (
            <table className={styles.membersTable}>
              <thead>
                <tr>
                  <th>{t('access.member')}</th>
                  <th>Assigned At</th>
                  <th>Assigned By</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {(group.members as GroupMember[]).map(m => (
                  <tr key={m.user_sub}>
                    <td><code>{m.user_sub}</code></td>
                    <td>{new Date(m.assigned_at).toLocaleString('cs-CZ')}</td>
                    <td>{m.assigned_by ?? '—'}</td>
                    <td>
                      <button
                        className={styles.btnDanger}
                        onClick={() => handleRemoveMember(m.user_sub)}
                        disabled={removingId === m.user_sub}
                      >
                        {removingId === m.user_sub ? '…' : 'Remove'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  )
}

// ── Sub-component: PermSection ────────────────────────────────────────────────
interface PermSectionProps {
  section: {
    scope:      string
    permission: string
    resources:  readonly string[]
  }
  checkedPerms:  Set<string>
  onToggle:      (scope: string, permission: string, resource: string) => void
  onSelectAll:   (scope: string, permission: string, resources: readonly string[]) => void
  onDeselectAll: (scope: string, permission: string, resources: readonly string[]) => void
}

function PermSection({ section, checkedPerms, onToggle, onSelectAll, onDeselectAll }: PermSectionProps) {
  const t = useT()
  const { scope, permission, resources } = section
  const checkedCount = resources.filter(r => checkedPerms.has(`${scope}|${permission}|${r}`)).length

  return (
    <div className={styles.permSection}>
      <div className={styles.permSectionHeader}>
        <span className={styles.permSectionTitle}>
          {t(`access.permission.${permission}`)} ({checkedCount}/{resources.length})
        </span>
        <span className={styles.selectAllRow}>
          <button className={styles.selectAllBtn} onClick={() => onSelectAll(scope, permission, resources)}>
            Select All
          </button>
          <span style={{ color: 'var(--color-border-default)' }}>|</span>
          <button className={styles.selectAllBtn} onClick={() => onDeselectAll(scope, permission, resources)}>
            Deselect All
          </button>
        </span>
      </div>
      <p className={styles.permHint}>{t(permission === 'edit_ref' ? 'access.hint.edit_ref' : checkedCount ? 'access.hint.restricted' : 'access.hint.unrestricted')}</p>
      <div className={styles.permissionsGrid}>
        {resources.map(r => {
          const key     = `${scope}|${permission}|${r}`
          const checked = checkedPerms.has(key)
          return (
            <label key={r} className={styles.checkboxItem}>
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggle(scope, permission, r)}
              />
              {t(`access.resource.${r}`)}
            </label>
          )
        })}
      </div>
    </div>
  )
}
