'use client';

import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useT } from '@/app/i18n/useI18n';
import { capabilityState, type MapCapability, type MappingRole, type MapService, type Move, type Roles } from './model';
import { usePointerDrag } from './usePointerDrag';
import styles from './serviceMap.module.css';

interface Item { service: MapService; from: string | null }

const NOBODY: ReadonlySet<string> = new Set();
const ROLES: MappingRole[] = ['primary', 'supporting'];
const sameItem = (a: Item | null, b: Item) => a?.service.service_id === b.service.service_id && a.from === b.from;

/** Capabilities as boxes with their services; a service is dragged, or selected and then placed. */
export function MapView({ capabilities, services, roles, unassigned, canChange, onMove }: {
  capabilities: MapCapability[];
  services: MapService[];
  roles: Roles;
  unassigned: MapService[];
  canChange: boolean;
  onMove: (move: Move) => void;
}) {
  const t = useT();
  const [selected, setSelected] = useState<Item | null>(null);

  function place(item: Item, target: string) {
    setSelected(null);
    const [role] = target.split(':', 1);
    const uuid = target.slice(role.length + 1);
    const to = capabilities.find((capability) => capability.uuid === uuid) ?? null;
    if (role === 'none') { if (item.from) onMove({ service: item.service, from: item.from, to: null, role: 'supporting' }); return; }
    if (to) onMove({ service: item.service, from: item.from, to, role: role as MappingRole });
  }
  const { drag, start } = usePointerDrag<Item>(place);
  const holding = Boolean(drag || selected);

  const chip = (item: Item, role: MappingRole | null) => (
    <li key={item.service.service_id}>
      <button
        type="button"
        className={[styles.chip, role === 'supporting' && styles.supporting, sameItem(selected, item) && styles.selected, drag && sameItem(drag.item, item) && styles.lifted].filter(Boolean).join(' ')}
        aria-pressed={canChange ? sameItem(selected, item) : undefined}
        disabled={!canChange}
        data-service={item.service.service_id}
        onPointerDown={(event) => { if (canChange && event.pointerType === 'mouse') start(event, item); }}
        onClick={(event) => {
          if (selected && !sameItem(selected, item)) return; // the click places the selected service into this zone
          event.stopPropagation();
          setSelected(selected ? null : item);
        }}
      >
        {canChange && (
          <span
            className={styles.grip}
            aria-hidden="true"
            onPointerDown={(event) => { if (event.pointerType !== 'mouse') start(event, item, event.currentTarget.parentElement!); }}
          >⠿</span>
        )}
        <span>{item.service.title}<small>{item.service.lifecycle_stage_code ? t(`lifecycle_stage.${item.service.lifecycle_stage_code}`) : item.service.service_id}</small></span>
      </button>
    </li>
  );

  const zone = (target: string, label: string, items: Item[], role: MappingRole | null) => (
    <div
      className={[styles.zone, holding && styles.zoneReady, drag?.over === target && styles.zoneOver].filter(Boolean).join(' ')}
      data-drop={target}
      onClick={selected ? () => place(selected, target) : undefined}
    >
      {selected
        ? <button type="button" className={styles.placeHere}>{t('service_map.place_here', { zone: label })}</button>
        : <span className={styles.zoneLabel}>{label}</span>}
      <ul>{items.map((item) => chip(item, role))}</ul>
    </div>
  );

  return (
    <>
      <p className={styles.hint} role="status">{selected ? t('service_map.map.selected', { service: selected.service.title }) : canChange ? t('service_map.map.hint') : t('service_map.read_only')}</p>
      <div className={styles.boxes}>
        {capabilities.map((capability) => {
          const withRole = (role: MappingRole) => services.filter((service) => roles.get(service.service_id)?.get(capability.uuid) === role);
          const state = capabilityState(withRole('primary'), NOBODY);
          return (
            <article key={capability.uuid} className={`${styles.box} ${state === 'gap' ? styles.boxGap : ''}`}>
              <header>
                <h2>{capability.title}{capability.code && <small>{capability.code}</small>}</h2>
                <span className={`${styles.state} ${styles[state]}`}>{t(`service_map.state.${state}`)}</span>
              </header>
              {ROLES.map((role) => (
                <div key={role}>{zone(`${role}:${capability.uuid}`, t(`service_map.role.${role}`), withRole(role).map((service) => ({ service, from: capability.uuid })), role)}</div>
              ))}
            </article>
          );
        })}
      </div>
      {(unassigned.length > 0 || canChange) && (
        <section className={styles.tray}>
          {zone('none:', t('service_map.map.unassigned', { count: String(unassigned.length) }), unassigned.map((service) => ({ service, from: null })), null)}
          {unassigned.length === 0 && <p className={styles.hint}>{t('service_map.map.detach_hint')}</p>}
        </section>
      )}
      {drag && createPortal(
        <div className={`${styles.chip} ${styles.ghost}`} style={{ width: drag.width, translate: `${drag.x - drag.offsetX}px ${drag.y - drag.offsetY}px` }} aria-hidden="true">
          <span className={styles.grip}>⠿</span><span>{drag.item.service.title}</span>
        </div>,
        document.body,
      )}
    </>
  );
}
