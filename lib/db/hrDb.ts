import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as hrSchema from './hrSchema';

if (!process.env.NEXT_PUBLIC_POSTGRES_URL_HRM) {
  throw new Error('NEXT_PUBLIC_POSTGRES_URL_HRM is not defined in environment variables');
}

const pool = new Pool({
  connectionString: process.env.NEXT_PUBLIC_POSTGRES_URL_HRM,
});

export const hrDb = drizzle(pool, { schema: hrSchema });

export { hrSchema };
