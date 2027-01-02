import { describe, expect, it } from 'vitest';
import { poolOptions } from '@/db/pool-options';

const databaseUrl = 'postgresql://user:password@db.example/app?sslmode=verify-full';
const hyperdriveUrl = 'postgresql://hyperdrive.local/app';

describe('database pool options', () => {
  it('connects a request to Hyperdrive when the Worker has the binding', () => {
    const options = poolOptions({ databaseUrl, hyperdriveUrl, requestScoped: true });
    expect(options.connectionString).toBe(hyperdriveUrl);
    expect(options).not.toHaveProperty('maxUses');
    expect(options.query_timeout).toBe(10_000);
    // Per-session startup settings are not sent through Hyperdrive.
    expect(options).not.toHaveProperty('statement_timeout');
    expect(options).not.toHaveProperty('application_name');
  });
  it('connects a request to the database itself when there is no binding', () => {
    const options = poolOptions({ databaseUrl, requestScoped: true });
    expect(options).toMatchObject({ connectionString: databaseUrl, statement_timeout: 10_000, application_name: 'perplex-web' });
    // A request reuses its connections; single-use ones cost a TLS session per query.
    expect(options).not.toHaveProperty('maxUses');
  });
  it('never routes a long-lived server pool through Hyperdrive', () => {
    const options = poolOptions({ databaseUrl, hyperdriveUrl, requestScoped: false });
    expect(options.connectionString).toBe(databaseUrl);
  });
});
