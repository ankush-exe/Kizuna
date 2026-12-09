import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { prisma } from './config/db.js';

const app = express();
const port = Number(process.env.PORT) || 5000;

app.disable('x-powered-by');
app.use(helmet());
app.use(express.json({ limit: '10kb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

app.get('/api/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return res.status(200).json({
      success: true,
      message: 'Kizuna API is healthy',
      database: 'connected',
    });
  } catch {
    return res.status(503).json({
      success: false,
      message: 'Kizuna API database is unavailable',
      database: 'disconnected',
    });
  }
});

const server = app.listen(port, () => {
  console.log(`Kizuna API listening on port ${port}.`);
});

const shutdown = async () => {
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
