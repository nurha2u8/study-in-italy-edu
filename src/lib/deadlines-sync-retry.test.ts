import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { syncDeadlinesFromSource } from './deadlines-sync';
import type { DeadlinesD1 } from './deadlines-store';

const html = fs.readFileSync(path.join(process.cwd(), 'src/lib/fixtures/shariar-uni-table.html'), 'utf8');
function database() {
  const statements: { query: string; values: unknown[] }[] = [];
  const db = {
    prepare: vi.fn((query: string) => {
      const statement = {
        query, values: [] as unknown[],
        bind(...values: unknown[]) { this.values = values; return this; },
        run: vi.fn(async () => ({})),
        all: vi.fn(async () => ({ results: [] })),
        first: vi.fn(async () => null),
      };
      statements.push(statement);
      return statement;
    }),
    batch: vi.fn(async (_statements: unknown[]) => []),
  };
  return { db: db as unknown as DeadlinesD1, batch: db.batch, statements };
}

describe('deadline source transient retries', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-01T06:00:00Z')); });
  afterEach(() => { vi.useRealTimers(); });

  it.each([429, 500, 502, 503, 504, 599])('retries HTTP %s once after 500ms before saving', async status => {
    const store = database();
    const fetchImpl = vi.fn().mockResolvedValueOnce(new Response('busy', { status })).mockResolvedValueOnce(new Response(html));
    const pending = syncDeadlinesFromSource(store.db, { fetchImpl });
    await vi.advanceTimersByTimeAsync(499);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(store.batch).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect((await pending).ok).toBe(true);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(store.batch).toHaveBeenCalledTimes(2);
  });

  it('respects a Retry-After delay expressed in seconds', async () => {
    const store = database();
    const fetchImpl = vi.fn().mockResolvedValueOnce(new Response('busy', { status: 429, headers: { 'Retry-After': '2' } })).mockResolvedValueOnce(new Response(html));
    const pending = syncDeadlinesFromSource(store.db, { fetchImpl });
    await vi.advanceTimersByTimeAsync(1999);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect((await pending).ok).toBe(true);
  });

  it('caps an HTTP-date Retry-After at five seconds', async () => {
    const store = database();
    const fetchImpl = vi.fn().mockResolvedValueOnce(new Response('busy', { status: 503, headers: { 'Retry-After': 'Tue, 01 Dec 2026 06:01:00 GMT' } })).mockResolvedValueOnce(new Response(html));
    const pending = syncDeadlinesFromSource(store.db, { fetchImpl });
    await vi.advanceTimersByTimeAsync(4999);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect((await pending).ok).toBe(true);
  });

  it.each([400, 404])('does not retry nontransient HTTP %s', async status => {
    const store = database();
    const fetchImpl = vi.fn().mockResolvedValue(new Response('failed', { status }));
    const outcome = await syncDeadlinesFromSource(store.db, { fetchImpl });
    if (outcome.ok) throw new Error('Expected failed sync');
    expect(outcome.reason).toBe('fetch_failed');
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(store.batch).toHaveBeenCalledTimes(1);
  });

  it('retains the previous snapshot and logs failure when both attempts fail', async () => {
    const store = database();
    const fetchImpl = vi.fn().mockResolvedValue(new Response('busy', { status: 503 }));
    const pending = syncDeadlinesFromSource(store.db, { fetchImpl });
    await vi.advanceTimersByTimeAsync(500);
    const outcome = await pending;
    if (outcome.ok) throw new Error('Expected failed sync');
    expect(outcome.reason).toBe('fetch_failed');
    expect(outcome.error).toContain('HTTP 503');
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(store.batch).toHaveBeenCalledTimes(1);
    expect(store.statements.some(statement => statement.values.some(value => typeof value === 'string' && value.includes('HTTP 503')))).toBe(true);
  });

  it('backs off before retrying a transport error', async () => {
    const store = database();
    const fetchImpl = vi.fn().mockRejectedValueOnce(new TypeError('Network error')).mockResolvedValueOnce(new Response(html));
    const pending = syncDeadlinesFromSource(store.db, { fetchImpl });
    await vi.advanceTimersByTimeAsync(499);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect((await pending).ok).toBe(true);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });
});
