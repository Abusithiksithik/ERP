import { Router, Request, Response } from 'express';
import db from '../db.js';

const router = Router();

// GET all marks (with student details)
router.get('/', async (req: Request, res: Response) => {
  try {
    const { student_id, subject, exam_type } = req.query;

    let query = `
      SELECT m.id, m.student_id, s.roll_number, s.name as student_name, 
             s.class_name, m.subject, m.exam_type, m.exam_name, 
             m.marks_obtained, m.max_marks, m.grading_date
      FROM marks m
      JOIN students s ON m.student_id = s.id
    `;
    const params: any[] = [];
    const conditions: string[] = [];

    if (student_id) {
      params.push(student_id);
      conditions.push(`m.student_id = $${params.length}`);
    }
    if (subject) {
      params.push(subject);
      conditions.push(`m.subject = $${params.length}`);
    }
    if (exam_type) {
      params.push(exam_type);
      conditions.push(`m.exam_type = $${params.length}`);
    }

    if (conditions.length > 0) {
      query += ` WHERE ` + conditions.join(' AND ');
    }

    query += ` ORDER BY m.grading_date DESC, s.name ASC`;

    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (error: any) {
    console.error('Error fetching marks:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET marks by student ID
router.get('/student/:studentId', async (req: Request, res: Response) => {
  try {
    const { studentId } = req.params;
    const query = `
      SELECT m.id, m.subject, m.exam_type, m.exam_name, m.marks_obtained, m.max_marks, m.grading_date
      FROM marks m
      WHERE m.student_id = $1
      ORDER BY m.grading_date DESC, m.subject ASC
    `;
    const result = await db.query(query, [studentId]);
    res.json(result.rows);
  } catch (error: any) {
    console.error('Error fetching student marks:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST bulk records for marks
// Payload structure: { subject: 'Math', exam_type: 'Internal', exam_name: 'Unit Test 2', records: [{ student_id: 1, marks_obtained: 20, max_marks: 25 }] }
router.post('/', async (req: Request, res: Response) => {
  try {
    const { subject, exam_type, exam_name, records } = req.body;

    if (!subject || !exam_type || !exam_name || !records || !Array.isArray(records)) {
      return res.status(400).json({ error: 'Missing required exam description or grades records list' });
    }

    const insertedRecords = [];

    for (const record of records) {
      const { student_id, marks_obtained, max_marks } = record;
      if (student_id === undefined || marks_obtained === undefined || max_marks === undefined) continue;

      const query = `
        INSERT INTO marks (student_id, subject, exam_type, exam_name, marks_obtained, max_marks)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *
      `;
      const result = await db.query(query, [student_id, subject, exam_type, exam_name, marks_obtained, max_marks]);
      insertedRecords.push(result.rows[0]);
    }

    res.status(201).json({
      message: 'Marks recorded successfully',
      count: insertedRecords.length,
      data: insertedRecords
    });
  } catch (error: any) {
    console.error('Error recording marks:', error);
    res.status(500).json({ error: error.message });
  }
});

// DELETE a mark record
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await db.query('DELETE FROM marks WHERE id = $1 RETURNING *', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Mark record not found' });
    }
    res.json({ message: 'Mark record deleted successfully', mark: result.rows[0] });
  } catch (error: any) {
    console.error('Error deleting mark:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
