import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createApp } from './app.js';
import { connect } from './db.js';

if (fs.existsSync('.env')) process.loadEnvFile('.env');

const app = express();
const dist = path.resolve('dist');
const api = createApp({ db: connect() });
app.use((req, res, next) => (req.path.startsWith('/api/') ? api(req, res, next) : next()));
app.use(express.static(dist));
app.get(/.*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));

const port = Number(process.env.PORT) || 4000;
app.listen(port, () => console.log(`So‘zdon: http://localhost:${port}`));
