import { describe, expect, it, vi } from 'vitest';
import { parseDeadlineSource, parseSourceDate, syncDeadlinesFromSource } from './deadlines-sync';
import { ensureDeadlinesSchema, replaceDeadlines, type DeadlinesD1 } from './deadlines-store';

function row(name = 'University Example', close = '28 February 2028', label = 'First call') {
  return '<tr>' + ['1', name, '<a href="https://example.com/apply">Apply</a>', '', '30', 'IELTS', '1 January 2028', close, label, ''].map(cell => '<td>' + cell + '</td>').join('') + '</tr>';
}
const table = (rows: string) => '<table class="extra uni-dir-table">' + rows + '</table>';
function database() {
  const statements: { query: string; values: unknown[]; run: ReturnType<typeof vi.fn> }[] = [];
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

describe('deadline source integrity regressions', () => {
  it('accepts real leap dates and rejects impossible dates and unexpected text', () => {
    expect(parseSourceDate('29 February 2028')).toBe('2028-02-29');
    for (const date of ['2027-02-29', '2028-02-31', '31 April 2028', '29 February 2027', 'next Tuesday', '2028-13-01']) expect(parseSourceDate(date)).toBeNull();
  });
  it('reads every matching table, deduplicates content, and preserves distinct rounds', () => {
    const result = parseDeadlineSource(table(row()) + table(row() + row('University Example', '30 March 2028')));
    expect(result.universityCount).toBe(1);
    expect(result.records).toHaveLength(2);
    expect(new Set(result.records.map(record => record.id)).size).toBe(2);
  });
  it('keeps content identities stable when source rows reorder', () => {
    const a = row('University Alpha'), b = row('University Beta');
    const ids = (html: string) => parseDeadlineSource(html).records.map(record => record.id).sort();
    expect(ids(table(a + b))).toEqual(ids(table(b + a)));
  });
  it('rejects an unexpected date instead of treating it as unannounced', () => {
    expect(() => parseDeadlineSource(table(row('University Example', '31 February 2028')))).toThrow();
    expect(() => parseDeadlineSource(table(row('University Example', 'soon')))).toThrow();
  });
  it('records invalid source attempts without replacing the last good data', async () => {
    const { db, batch, statements } = database();
    const result = await syncDeadlinesFromSource(db, { fetchImpl: vi.fn(async () => new Response(table(row('University Example', '31 February 2028')))) as unknown as typeof fetch });
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error('Expected source validation failure');
    expect(result.reason).toBe('parse_guard_failed');
    expect(batch).toHaveBeenCalledTimes(1);
    expect(statements.some(statement => statement.query.startsWith('DELETE FROM university_deadlines'))).toBe(false);
    expect(statements.find(statement => statement.query.includes('INSERT INTO deadline_sync_logs'))?.values[3]).toBe('error');
  });
  it('rejects empty source refreshes', async () => {
    const { db, batch } = database();
    const result = await syncDeadlinesFromSource(db, { fetchImpl: vi.fn(async () => new Response(table(''))) as unknown as typeof fetch });
    expect(result.ok).toBe(false);
    expect(batch).toHaveBeenCalledTimes(1);
  });
});

describe('deadline storage integrity regressions', () => {
  it('initializes each database separately and shares an in-flight initialization', async () => {
    const a = database(), b = database();
    await Promise.all([ensureDeadlinesSchema(a.db), ensureDeadlinesSchema(a.db), ensureDeadlinesSchema(b.db)]);
    expect(a.batch).toHaveBeenCalledTimes(1);
    expect(b.batch).toHaveBeenCalledTimes(1);
  });
  it('retries initialization after a failed schema batch', async () => {
    const { db, batch } = database();
    batch.mockRejectedValueOnce(new Error('temporary'));
    await expect(ensureDeadlinesSchema(db)).rejects.toThrow('temporary');
    await ensureDeadlinesSchema(db);
    expect(batch).toHaveBeenCalledTimes(2);
  });
  it('rejects empty replacements without making writes', async () => {
    const { db, batch } = database();
    await expect(replaceDeadlines(db, [], '2028-01-01T00:00:00Z')).rejects.toThrow();
    expect(batch).not.toHaveBeenCalled();
  });
  it('replaces more than forty records, cleanup, and successful metadata in one batch', async () => {
    const { db, batch, statements } = database();
    const records = parseDeadlineSource(table(Array.from({ length: 45 }, (_, i) => row('University ' + i)).join(''))).records;
    await replaceDeadlines(db, records, '2028-01-01T00:00:00Z', { universities: 45, calls: 45 });
    expect(batch).toHaveBeenCalledTimes(1);
    expect(batch.mock.calls[0]?.[0]).toHaveLength(47);
    expect(statements.at(-2)?.query).toContain('json_each');
    // values[0] is sourceUrl, values[1] is the JSON array of IDs
    expect(JSON.parse(String(statements.at(-2)?.values[1]))).toHaveLength(45);
    expect(statements.at(-1)?.values[3]).toBe('ok');
    for (const statement of statements) expect(statement.run).not.toHaveBeenCalled();
  });
  it('propagates a failed replacement batch without issuing separate cleanup or success writes', async () => {
    const { db, batch, statements } = database();
    batch.mockRejectedValueOnce(new Error('write failed'));
    const records = parseDeadlineSource(table(Array.from({ length: 25 }, (_, i) => row('University ' + i)).join(''))).records;
    await expect(replaceDeadlines(db, records, '2028-01-01T00:00:00Z', { universities: 25, calls: 25 })).rejects.toThrow('write failed');
    expect(batch).toHaveBeenCalledTimes(1);
    for (const statement of statements) expect(statement.run).not.toHaveBeenCalled();
  });
});
