/**
 * Drizzle Configuration for Cloudflare D1
 */

import type { Config } from 'drizzle-kit';

export default {
  schema: './src/db/schema.ts',
  out: './migrations',
  dialect: 'sqlite',
  driver: 'd1-http',
  dbCredentials: {
    databaseId: 'daa73cbd-45d9-463c-ad0d-19ca4eb91184',
    accountId: '87e750fd738cd5034d8b2e386484d264',
    token: process.env.CLOUDFLARE_API_TOKEN || '',
  },
} satisfies Config;
