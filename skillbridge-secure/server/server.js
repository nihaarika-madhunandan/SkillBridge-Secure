import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { testConnection } from './config/db.js';
import { ensureSchema } from './config/initSchema.js';
import { startReminderScheduler } from './services/reminderScheduler.js';
import { startCleanupScheduler } from './services/cleanupScheduler.js';
import errorHandler from './middleware/errorHandler.js';
import { csrfProtection, ensureCsrfCookie } from './middleware/csrf.js';
import { globalLimiter } from './middleware/rateLimits.js';

import authRoutes from './routes/auth.js';
import projectRoutes from './routes/projects.js';
import internshipRoutes from './routes/internships.js';
import certificateRoutes from './routes/certificates.js';
import cyberLabRoutes from './routes/cyberLabs.js';
import profileRoutes from './routes/profile.js';
import dashboardRoutes from './routes/dashboard.js';
import adminRoutes from './routes/admin.js';
import passwordRoutes from './routes/password.js';
import urlRoutes from './routes/url.js';
import timetableRoutes from './routes/timetable.js';
import reminderRoutes from './routes/reminders.js';
import uploadRoutes from './routes/uploads.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();

app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false
}));

app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token']
}));

app.use('/api', globalLimiter);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());
app.use(ensureCsrfCookie);
app.use(csrfProtection);
app.use(morgan('dev'));

app.use('/uploads/screenshots', express.static(join(__dirname, 'uploads', 'screenshots')));
app.get('/uploads/:category/:filename', (req, res) => {
  const { category, filename } = req.params;
  if (!['profile_photos', 'resumes', 'certificates'].includes(category)) {
    return res.status(404).json({ success: false, error: 'File not found' });
  }
  return res.redirect(302, `/api/uploads/${encodeURIComponent(category)}/${encodeURIComponent(filename)}`);
});

app.get('/api/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok', timestamp: new Date().toISOString() } });
});

app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/internships', internshipRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/cyberlabs', cyberLabRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/password', passwordRoutes);
app.use('/api/url', urlRoutes);
app.use('/api/timetable', timetableRoutes);
app.use('/api/reminders', reminderRoutes);
app.use('/api/uploads', uploadRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, error: 'Route not found' });
});

app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  const connected = await testConnection();
  if (!connected) {
    console.error('Failed to connect to database. Exiting...');
    process.exit(1);
  }
  await ensureSchema();
  startReminderScheduler(30000);
  startCleanupScheduler(60 * 60 * 1000);
  app.listen(PORT, () => {
    console.log(`SkillBridge Secure server running on port ${PORT}`);
  });
};

startServer();

export default app;
