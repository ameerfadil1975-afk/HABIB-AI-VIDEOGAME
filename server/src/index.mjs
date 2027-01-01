// Optional static files are not used by tests.
import { createApp } from './app.mjs';

const port = Number(process.env.PORT || 8787);
const server = createApp();
server.listen(port, '0.0.0.0', () => {
  const mode = process.env.AI_API_KEY ? `LLM (${process.env.AI_MODEL || 'gpt-4o-mini'})` : 'local tutor';
  console.log(`HABIB AI backend on http://0.0.0.0:${port} (answers: ${mode})`);
});
