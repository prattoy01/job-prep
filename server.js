import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const indexPath = path.join(__dirname, 'index.html');
const adminPath = path.join(__dirname, 'admin.html');

const app = express();
const port = Number(process.env.PORT) || 3000;

app.disable('x-powered-by');

app.get('/', (_req, res) => {
  res.sendFile(indexPath);
});

app.get('/index.html', (_req, res) => {
  res.sendFile(indexPath);
});

app.get('/admin', (_req, res) => {
  res.sendFile(adminPath);
});

app.get('/admin.html', (_req, res) => {
  res.sendFile(adminPath);
});

for (const file of ['cloud.js', 'config.js']) {
  app.get(`/${file}`, (_req, res) => res.sendFile(path.join(__dirname, file)));
}

app.get(/.*/, (_req, res) => {
  res.sendFile(indexPath);
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Server listening on http://0.0.0.0:${port}`);
});
