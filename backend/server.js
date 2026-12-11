import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { pathToFileURL } from 'node:url';
import authRoutes from './routes/authRoutes.js';
import internshipRoutes from './routes/internshipRoutes.js';
import applicationRoutes from './routes/applicationRoutes.js';
import userRoutes from './routes/userRoutes.js';
import { databaseTarget, db, logDatabaseDiagnostic } from './config/db.js';
import { errorMiddleware, notFoundMiddleware } from './middlewares/errorMiddleware.js';

const app = express();
const port = Number(process.env.PORT) || 5001;

app.disable('x-powered-by');
app.use(helmet());
app.use(express.json({ limit: '10kb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

app.get('/api/health', async (_req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    await db.prepare('SELECT 1').get();
    return res.status(200).json({
      success: true,
      message: 'Kizuna API is healthy',
      database: 'connected',
      databaseTarget,
    });
  } catch (error) {
    const diagnosticId = logDatabaseDiagnostic(error, { stage: 'health-check' });
    return res.status(503).json({
      success: false,
      message: 'Kizuna API database is unavailable',
      database: 'disconnected',
      databaseTarget,
      diagnosticId,
    });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/internships', internshipRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/users', userRoutes);
app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = app.listen(port, () => {
    console.log(`Kizuna API listening on port ${port}.`);
  });

  const shutdown = () => {
    server.close(async () => {
      await db.close();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
