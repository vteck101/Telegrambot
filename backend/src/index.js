import 'dotenv/config';
import { startBot } from './bot.js';
import { createServer } from './server.js';

const port = Number(process.env.PORT) || 3002;

async function main() {
  await startBot();

  const app = createServer();
  app.listen(port, () => {
    console.log(`API listening on :${port}`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
