import app from './app.js';
import { pingDatabase } from './config/db.js';
import { env } from './config/env.js';

const start = async () => {
  await pingDatabase(); // fail fast and loudly if MySQL is unreachable
  app.listen(env.port, () =>
    console.log(`API listening on http://localhost:${env.port} (${env.nodeEnv})`)
  );
};

start().catch((error) => {
  console.error('Could not start the server:', error.message);
  process.exit(1);
});
