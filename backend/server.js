import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import connectDB from './config/db.js';

const app = express();
const port = Number(process.env.PORT) || 5000;

app.disable('x-powered-by');
app.use(helmet());
app.use(express.json({ limit: '10kb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

app.get('/api/health', (_req, res) => {
  const databaseConnected = Boolean(app.locals.databaseConnected);

  res.status(databaseConnected ? 200 : 503).json({
    success: databaseConnected,
    message: databaseConnected ? 'InternTrack API is healthy.' : 'Database is not connected.',
    database: databaseConnected ? 'connected' : 'disconnected',
  });
});

const startServer = async () => {
  try {
    await connectDB();
    app.locals.databaseConnected = true;

    app.listen(port, () => {
      console.log(`InternTrack API listening on port ${port}.`);
    });
  } catch (error) {
    console.error(`Unable to start server: ${error.message}`);
    process.exit(1);
  }
};

await startServer();
