import express from 'express';
import morgan from 'morgan';
import { createPod } from './kubernetes/pod.js';
import { createService } from './kubernetes/service.js';
import { v7 as uuidv7 } from 'uuid';
import { setTimeout as delay } from 'node:timers/promises';


const app = express();

async function waitForPreview(sandboxId) {
  // Kubernetes can create the Service before Vite starts listening.
  const url = `http://sandbox-service-${sandboxId}/`;
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, {
        method: 'HEAD',
        redirect: 'manual',
        signal: AbortSignal.timeout(1000),
      });
      if (response.ok) return true;
    } catch (error) {
      // DNS, endpoints and the dev server can all take time to become available.
      if (error.name !== 'TimeoutError' && !error.cause) throw error;
    }
    await delay(500);
  }
  return false;
}

app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/api/sandbox/health', (req, res) => {
  res.status(200).json({ 
    message: 'Sandbox API is healthy',
    status: 'ok' })
});
app.post('/api/sandbox/start', async (req, res) => {

  const sandboxId = uuidv7();

  await Promise.all([
    createPod(sandboxId),
    createService(sandboxId)
  ]);

  const ready = await waitForPreview(sandboxId);
  return res.status(ready ? 201 : 202).json({
    message: ready
      ? 'Sandbox environment started successfully'
      : 'Sandbox created, but the preview is not ready yet. Retry the preview URL shortly.',
    sandboxId,
    previewUrl: `http://${sandboxId}.preview.localhost`
  });
});

export default app;
