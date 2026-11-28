import { httpServerHandler } from 'cloudflare:node';

// Select the Neon HTTP driver before the database module is imported. Workers
// cannot keep a node-postgres connection pool alive across requests.
(globalThis as typeof globalThis & { __ISKORATE_DB_DRIVER?: 'neon-http' }).__ISKORATE_DB_DRIVER =
  'neon-http';

const { createApp } = await import('../server/app');

// Static assets are served by the Workers assets binding. Express only handles
// /api/* and reads DATABASE_URL from a Worker secret.
const app = createApp({ serveStatic: false });
app.listen(3000);

export default httpServerHandler({ port: 3000 });
