import express from 'express';
import cors from 'cors';
import path from 'path';
import routes from './routes/index.js';
import { notFound, errorHandler } from './middleware/error.middleware.js';
import { env } from './config/env.js';

const app = express();

app.use(cors({ origin: env.clientOrigin }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Medicine images are served straight off disk.
app.use('/uploads', express.static(path.resolve('uploads')));

app.use('/api', routes);

// Order matters: 404 first, then the single error handler, always last.
app.use(notFound);
app.use(errorHandler);

export default app;
