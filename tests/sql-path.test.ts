import { describe, expect, it } from 'vitest';
import { dialectSpecificPath } from '../src/backend/sql-path';

describe('SQL dialect path allocation', () => {
  const base = 'LeetCode/0182-duplicate-emails/0182-duplicate-emails.sql';

  it('keeps the legacy path untouched and allocates deterministic dialect files', () => {
    const occupied = new Set([base]);
    expect(dialectSpecificPath(base, 'MySQL', occupied)).toBe(`${base.slice(0, -4)}-mysql.sql`);
    expect(dialectSpecificPath(base, 'PostgreSQL', occupied)).toBe(`${base.slice(0, -4)}-postgresql.sql`);
  });

  it('does not collide with user-managed or previous dialect files', () => {
    const occupied = new Set([base, `${base.slice(0, -4)}-mssql.sql`, `${base.slice(0, -4)}-mssql-2.sql`]);
    expect(dialectSpecificPath(base, 'Microsoft SQL Server', occupied)).toBe(`${base.slice(0, -4)}-mssql-3.sql`);
    expect(dialectSpecificPath(base, 'Oracle SQL', occupied)).toBe(`${base.slice(0, -4)}-oracle.sql`);
  });

  it('maps aliases to one deterministic dialect path and preserves non-SQL paths', () => {
    const occupied = new Set([base]);
    expect(dialectSpecificPath(base, 'mysql', occupied)).toBe(dialectSpecificPath(base, 'MySQL', occupied));
    expect(dialectSpecificPath('LeetCode/two-sum/two-sum.py', 'MySQL', occupied)).toBe('LeetCode/two-sum/two-sum.py');
  });
});
