import 'dotenv/config';
import { createApp } from './app';
import { PORT, isProduction } from './config';
import { closePool } from './db';

const app = createApp();

const server = app.listen(PORT, () => {
  console.log(`IskoRate API listening on http://localhost:${PORT} (${isProduction ? 'production' : 'development'})`);
});

async function shutdown() {
  server.close();
  await closePool();
}

process.on('SIGINT', () => {
  void shutdown().then(() => process.exit(0));
});

process.on('SIGTERM', () => {
  void shutdown().then(() => process.exit(0));
});
