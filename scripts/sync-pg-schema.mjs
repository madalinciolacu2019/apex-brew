import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const sqliteSchemaPath = path.join(root, 'prisma', 'schema.prisma');
const pgSchemaPath = path.join(root, 'prisma', 'schema.postgresql.prisma');

const sqliteSchema = fs.readFileSync(sqliteSchemaPath, 'utf8');
assert.ok(sqliteSchema.includes('provider = "sqlite"'), 'Expected sqlite datasource in prisma/schema.prisma');

const banner = [
  '// AUTO-GENERATED from prisma/schema.prisma via: npm run db:sync:pg',
  '// Used automatically in separated PostgreSQL production builds (DB_PROVIDER=postgresql).',
  '',
].join('\n');

const pgSchemaBody = sqliteSchema.replace('provider = "sqlite"', 'provider = "postgresql"');
assert.ok(pgSchemaBody.includes('provider = "postgresql"'), 'Failed to switch provider to postgresql');

const sqliteModels = Array.from(sqliteSchema.matchAll(/^model\s+(\w+)\s+\{/gm)).map((m) => m[1]);
const pgModels = Array.from(pgSchemaBody.matchAll(/^model\s+(\w+)\s+\{/gm)).map((m) => m[1]);
assert.deepEqual(pgModels, sqliteModels, 'PostgreSQL schema model list diverged from SQLite schema');

fs.writeFileSync(pgSchemaPath, `${banner}${pgSchemaBody}`, 'utf8');
console.log(`Synced prisma/schema.postgresql.prisma (${pgModels.length} models verified).`);
