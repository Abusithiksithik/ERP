import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

// Import routers with JS extension as required by NodeNext module resolution
import studentRouter from './routes/students.js';
import attendanceRouter from './routes/attendance.js';
import marksRouter from './routes/marks.js';
import feeRouter from './routes/fees.js';
import financeRouter from './routes/finance.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS and body parsing
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/students', studentRouter);
app.use('/api/attendance', attendanceRouter);
app.use('/api/marks', marksRouter);
app.use('/api/fees', feeRouter);
app.use('/api/finance', financeRouter);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Root welcome response
app.get('/', (req, res) => {
  res.send('Welcome to the Educational ERP System API');
});

// Global error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong on the server!' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
