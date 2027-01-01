import useSWR from 'swr';
import { apiFetch } from '../api/services.api';

export interface WorkItem {
  kind: 'blocker' | 'overdue' | 'quality';
  reason: string;
  reason_text?: string;
  service_id: string | null;
  title: string | null;
  due_at: string | null;
  review_id?: number | null;
  count?: number;
}

export interface WorkQueue {
  counts: { total: number; publishable: number | null; blocked: number | null; overdue: number | null };
  total_items: number;
  items: WorkItem[];
}

/** Publish blockers, overdue reviews and data-quality work, optionally only the caller's. */
export function useWorkQueue(mine: boolean, limit: number) {
  return useSWR<WorkQueue>(`/api/v1/dashboard/work-queue?mine=${mine}&limit=${limit}`, apiFetch, {
    refreshInterval: 60_000,
    keepPreviousData: true,
  });
}
