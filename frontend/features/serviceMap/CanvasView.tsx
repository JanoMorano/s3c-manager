'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useT } from '@/app/i18n/useI18n';
import { affectedServices, capabilityState, primaryOf, type MapCapability, type MapService, type Move, type Roles, type ServiceMapData } from './model';
import { usePointerDrag } from './usePointerDrag';
import styles from './serviceMap.module.css';

interface Point { x: number; y: number }
type Points = Record<string, Point>;

const curve = (a: Point, b: Point) => `M${a.x},${a.y}C${(a.x + b.x) / 2},${a.y} ${(a.x + b.x) / 2},${b.y} ${b.x},${b.y}`;
/** Dependency between two services: an arc beside their column. */
function arc(a: Point, b: Point) {
  const bend = Math.min(64, 14 + Math.abs(a.y - b.y) * 0.16);
  return `M${a.x},${a.y + 12}C${a.x + bend},${a.y + 12} ${b.x + bend},${b.y - 12} ${b.x},${b.y - 12}`;
}

/** Services on the left, capabilities on the right, links as lines; also simulates an outage. */
export function CanvasView({ data, capabilities, services, roles, canChange, onMove }: {
  data: ServiceMapData;
  capabilities: MapCapability[];
  services: MapService[];
  roles: Roles;
  canChange: boolean;
  onMove: (move: Move) => void;
}) {
  const t = useT();
  const [simulating, setSimulating] = useState(false);
  const [down, setDown] = useState<ReadonlySet<string>>(new Set());
  const [selected, setSelected] = useState<MapService | null>(null);
  const affected = useMemo(() => affectedServices(down, data.dependencies), [down, data.dependencies]);
  const editable = canChange && !simulating;

  const connect = (service: MapService, uuid: string) => {
    setSelected(null);
    const to = capabilities.find((capability) => capability.uuid === uuid);
    if (!to) return;
    const main = primaryOf(roles, service.service_id);
    onMove({ service, from: null, to, role: main && main !== uuid ? 'supporting' : 'primary' });
  };
  const { drag, start } = usePointerDrag<MapService>(connect);

  // ── Positions of the boxes, measured after each render ───────────────────
  const board = useRef<HTMLDivElement>(null);
  const [points, setPoints] = useState<Points>({});
  const measure = useRef(() => {});
  useLayoutEffect(() => {
    measure.current = () => {
      const origin = board.current?.getBoundingClientRect();
      if (!origin) return;
      const next: Points = {};
      board.current!.querySelectorAll<HTMLElement>('[data-point]').forEach((element) => {
        const box = element.getBoundingClientRect();
        const left = element.dataset.point!.startsWith('s:');
        next[element.dataset.point!] = { x: Math.round((left ? box.right : box.left) - origin.left), y: Math.round(box.top - origin.top + box.height / 2) };
      });
      setPoints((current) => (JSON.stringify(current) === JSON.stringify(next) ? current : next));
    };
    measure.current();
  });
  useEffect(() => {
    const observer = new ResizeObserver(() => measure.current());
    if (board.current) observer.observe(board.current);
    return () => observer.disconnect();
  }, []);

  const serviceById = useMemo(() => new Map(data.services.map((service) => [service.service_id, service])), [data.services]);
  const mainServices = (uuid: string) => data.services.filter((service) => roles.get(service.service_id)?.get(uuid) === 'primary');
  const states = new Map(data.capabilities.map((capability) => [capability.uuid, capabilityState(mainServices(capability.uuid), affected)]));
  const hitCapabilities = [...states.values()].filter((state) => state === 'down' || state === 'limited').length;
  const pointer = drag && { x: drag.boardX, y: drag.boardY };

  function toggleDown(serviceId: string) {
    const next = new Set(down);
    if (!next.delete(serviceId)) next.add(serviceId);
    setDown(next);
  }

  /** A click on a line: main → supporting → none. */
  function changeLink(serviceId: string, uuid: string) {
    const service = serviceById.get(serviceId)!;
    const capability = capabilities.find((item) => item.uuid === uuid)!;
    const role = roles.get(serviceId)?.get(uuid);
    onMove(role === 'primary' ? { service, from: uuid, to: capability, role: 'supporting' } : { service, from: uuid, to: null, role: 'supporting' });
  }

  const hint = simulating
    ? (down.size ? t('service_map.canvas.result', { services: String(affected.size), all_services: String(data.services.length), capabilities: String(hitCapabilities), all_capabilities: String(data.capabilities.length) }) : t('service_map.canvas.simulate_hint'))
    : selected ? t('service_map.canvas.selected', { service: selected.title }) : canChange ? t('service_map.canvas.hint') : t('service_map.read_only');

  return (
    <>
      <div className={styles.canvasBar}>
        <p className={styles.hint} role="status">{hint}</p>
        <button
          type="button"
          className={simulating ? styles.dangerButton : styles.button}
          aria-pressed={simulating}
          onClick={() => { setSimulating(!simulating); setDown(new Set()); setSelected(null); }}
        >{t(simulating ? 'service_map.canvas.stop' : 'service_map.canvas.simulate')}</button>
      </div>
      <div className={styles.board} ref={board} data-board>
        <svg className={styles.lines} aria-hidden="true">
          {data.dependencies.map(({ from_service_id: from, to_service_id: to }) => {
            const a = points[`s:${from}`];
            const b = points[`s:${to}`];
            if (!a || !b) return null;
            const hot = affected.has(to);
            return (
              <g key={`${from}>${to}`} className={hot ? styles.lineHot : styles.lineDependency}>
                <path d={arc(a, b)} />
                <circle cx={b.x} cy={b.y - 12} r={3.5} />
              </g>
            );
          })}
          {services.flatMap((service) => [...(roles.get(service.service_id) ?? [])].map(([uuid, role]) => {
            const a = points[`s:${service.service_id}`];
            const b = points[`c:${uuid}`];
            if (!a || !b) return null;
            const hot = affected.has(service.service_id);
            return (
              <g key={`${service.service_id}|${uuid}`} className={`${hot ? styles.lineHot : styles.lineMapping} ${simulating && !hot ? styles.lineQuiet : ''}`}>
                <path d={curve(a, b)} className={role === 'primary' ? styles.lineMain : styles.lineSupporting} />
                {editable && <path d={curve(a, b)} className={styles.lineTarget} data-link={`${service.service_id}|${uuid}`} onClick={() => changeLink(service.service_id, uuid)} />}
              </g>
            );
          }))}
          {drag && pointer && points[`s:${drag.item.service_id}`] && <g className={styles.lineMapping}><path className={styles.lineMain} d={curve(points[`s:${drag.item.service_id}`], pointer)} /></g>}
        </svg>
        <div className={styles.column}>
          <h2>{t('service_map.canvas.services')}</h2>
          {services.map((service) => {
            const id = service.service_id;
            const state = down.has(id) ? 'off' : affected.has(id) ? 'hit' : null;
            return (
              <div key={id} className={styles.nodeWrap}>
                <button
                  type="button"
                  data-point={`s:${id}`}
                  disabled={!simulating && !canChange}
                  aria-pressed={simulating ? down.has(id) : selected?.service_id === id}
                  className={[styles.node, styles.nodeService, state === 'off' && styles.nodeOff, state === 'hit' && styles.nodeHit, selected?.service_id === id && styles.selected].filter(Boolean).join(' ')}
                  onClick={() => (simulating ? toggleDown(id) : setSelected(selected?.service_id === id ? null : service))}
                >
                  {service.title}
                  <small>{state ? t(`service_map.canvas.${state}`) : service.lifecycle_stage_code ? t(`lifecycle_stage.${service.lifecycle_stage_code}`) : id}</small>
                </button>
                {editable && (
                  <span className={styles.port} data-port={id} aria-hidden="true" onPointerDown={(event) => start(event, service)} />
                )}
              </div>
            );
          })}
        </div>
        <div className={styles.column}>
          <h2>{t('service_map.canvas.capabilities')}</h2>
          {capabilities.map((capability) => {
            const state = states.get(capability.uuid) ?? 'gap';
            return (
              <button
                key={capability.uuid}
                type="button"
                data-point={`c:${capability.uuid}`}
                data-drop={capability.uuid}
                disabled={!selected && !drag}
                className={[styles.node, (state === 'gap' || state === 'down') && styles.nodeGap, (state === 'limited' || state === 'no_active') && styles.nodeHit, drag?.over === capability.uuid && styles.selected].filter(Boolean).join(' ')}
                onClick={() => { if (selected) connect(selected, capability.uuid); }}
              >
                {capability.title}
                <small className={`${styles.state} ${styles[state]}`}>{t(`service_map.state.${state}`)}</small>
              </button>
            );
          })}
        </div>
      </div>
      <ul className={styles.legend}>
        <li><i className={styles.legendMain} />{t('service_map.canvas.legend_main')}</li>
        <li><i className={styles.legendSupporting} />{t('service_map.canvas.legend_supporting')}</li>
        <li><i className={styles.legendDependency} />{t('service_map.canvas.legend_dependency')}</li>
      </ul>
    </>
  );
}
