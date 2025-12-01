import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as mainSchema from './mainSchema';

if (!process.env.NEXT_PUBLIC_POSTGRESQL_URL_TICKET_SYSTEM) {
  throw new Error('NEXT_PUBLIC_POSTGRESQL_URL_TICKET_SYSTEM is not defined in environment variables');
}

const pool = new Pool({
  connectionString: process.env.NEXT_PUBLIC_POSTGRESQL_URL_TICKET_SYSTEM,
});

export const mainDb = drizzle(pool, { schema: mainSchema });

export { mainSchema };
