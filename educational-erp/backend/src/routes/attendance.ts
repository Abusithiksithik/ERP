import { Router, Request, Response } from 'express';
import db from '../db.js';

const router = Router();

// GET attendance list (with student details)
router.get('/', async (req: Request, res: Response) => {
  try {
    const { date, class_name } = req.query;
    
    let query = `
      SELECT a.id, a.student_id, s.roll_number, s.name as student_name, 
             s.class_name, a.date, a.status, a.source, a.device_id, a.check_in_time
      FROM attendance a
      JOIN students s ON a.student_id = s.id
    `;
    const params: any[] = [];
    const conditions: string[] = [];

    if (date) {
      params.push(date);
      conditions.push(`a.date = $${params.length}`);
    }
    if (class_name) {
      params.push(class_name);
      conditions.push(`s.class_name = $${params.length}`);
    }

    if (conditions.length > 0) {
      query += ` WHERE ` + conditions.join(' AND ');
    }

    query += ` ORDER BY a.date DESC, s.name ASC`;

    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (error: any) {
    console.error('Error fetching attendance:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST bulk manual attendance record
router.post('/', async (req: Request, res: Response) => {
  try {
    const { date, records } = req.body; // records: [{ student_id: 1, status: 'Present' }]
    
    if (!date || !records || !Array.isArray(records)) {
      return res.status(400).json({ error: 'Invalid payload. Expecting date and records array' });
    }

    const insertedRecords = [];

    for (const record of records) {
      const { student_id, status } = record;
      if (!student_id || !status) continue;

      const query = `
        INSERT INTO attendance (student_id, date, status, source)
        VALUES ($1, $2, $3, 'Manual')
        ON CONFLICT (student_id, date) 
        DO UPDATE SET status = EXCLUDED.status, source = 'Manual'
        RETURNING *
      `;
      const result = await db.query(query, [student_id, date, status]);
      insertedRecords.push(result.rows[0]);
    }

    res.status(200).json({ message: 'Attendance records updated', count: insertedRecords.length, data: insertedRecords });
  } catch (error: any) {
    console.error('Error recording manual attendance:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST eSSL Biometric push integration endpoint
// Simulates / handles raw device transaction pushes.
// Accepts: { roll_number: "S1001", time: "08:45:00", date: "2026-06-10", device_id: "DEV_MAIN" }
// Or batch: { logs: [{ roll_number, time, date, device_id }] }
router.post('/essl-push', async (req: Request, res: Response) => {
  try {
    let logs = [];
    if (req.body.logs && Array.isArray(req.body.logs)) {
      logs = req.body.logs;
    } else if (req.body.roll_number) {
      logs = [req.body];
    } else {
      return res.status(400).json({ error: 'Invalid format. Send single log details or logs array.' });
    }

    const processedLogs = [];
    const errors = [];

    for (const log of logs) {
      const { roll_number, time, date, device_id } = log;
      if (!roll_number) {
        errors.push({ log, error: 'Missing roll_number' });
        continue;
      }

      // 1. Find the student by roll number
      const studentResult = await db.query('SELECT id FROM students WHERE roll_number = $1', [roll_number]);
      if (studentResult.rows.length === 0) {
        errors.push({ roll_number, error: 'Student roll number not registered' });
        continue;
      }
      
      const studentId = studentResult.rows[0].id;
      const logDate = date || new Date().toISOString().split('T')[0];
      const logTime = time || new Date().toTimeString().split(' ')[0];
      const device = device_id || 'eSSL_DEVICE_MOCK';

      // 2. Check-in time determines status: after 09:00:00 is 'Late'
      let status: 'Present' | 'Late' = 'Present';
      if (logTime > '09:00:00') {
        status = 'Late';
      }

      // 3. Insert or update the attendance record (only if the status is not already set manually, or overwrite if desired)
      const query = `
        INSERT INTO attendance (student_id, date, status, source, device_id, check_in_time)
        VALUES ($1, $2, $3, 'eSSL', $4, $5)
        ON CONFLICT (student_id, date)
        DO UPDATE SET status = EXCLUDED.status, source = 'eSSL', device_id = EXCLUDED.device_id, check_in_time = EXCLUDED.check_in_time
        RETURNING *
      `;
      const result = await db.query(query, [studentId, logDate, status, device, logTime]);
      processedLogs.push(result.rows[0]);
    }

    res.status(200).json({
      message: 'eSSL biometric records processed',
      success_count: processedLogs.length,
      failed_count: errors.length,
      data: processedLogs,
      errors
    });
  } catch (error: any) {
    console.error('Error processing eSSL push:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
