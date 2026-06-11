import { Router, Request, Response } from 'express';
import db from '../db.js';

const router = Router();

// GET all students
router.get('/', async (req: Request, res: Response) => {
  try {
    const result = await db.query('SELECT * FROM students ORDER BY class_name, name');
    res.json(result.rows);
  } catch (error: any) {
    console.error('Error fetching students:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET single student by ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await db.query('SELECT * FROM students WHERE id = $1', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Student not found' });
    }
    res.json(result.rows[0]);
  } catch (error: any) {
    console.error('Error fetching student:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST create new student
router.post('/', async (req: Request, res: Response) => {
  try {
    const { roll_number, name, email, phone, class_name, parent_name, parent_phone, enrollment_date } = req.body;
    
    // Simple validation
    if (!roll_number || !name || !email || !phone || !class_name || !parent_name || !parent_phone) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const query = `
      INSERT INTO students (roll_number, name, email, phone, class_name, parent_name, parent_phone, enrollment_date)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `;
    const values = [
      roll_number,
      name,
      email,
      phone,
      class_name,
      parent_name,
      parent_phone,
      enrollment_date || new Date().toISOString().split('T')[0]
    ];

    const result = await db.query(query, values);
    
    // Also auto-generate a tuition fee invoice for $1500 for the new student
    const studentId = result.rows[0].id;
    const dueDate = new Date();
    dueDate.setMonth(dueDate.getMonth() + 1);
    const formattedDueDate = dueDate.toISOString().split('T')[0];
    await db.query(
      'INSERT INTO fees (student_id, amount_due, amount_paid, due_date, status) VALUES ($1, $2, $3, $4, $5)',
      [studentId, 1500.00, 0.00, formattedDueDate, 'Unpaid']
    );

    res.status(201).json(result.rows[0]);
  } catch (error: any) {
    console.error('Error creating student:', error);
    if (error.code === '23505') { // Unique constraint violation in PG
      return res.status(400).json({ error: 'Roll number or Email already exists' });
    }
    res.status(500).json({ error: error.message });
  }
});

// PUT update student details
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { roll_number, name, email, phone, class_name, parent_name, parent_phone, enrollment_date, status } = req.body;

    if (!roll_number || !name || !email || !phone || !class_name || !parent_name || !parent_phone || !status) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const query = `
      UPDATE students
      SET roll_number = $1, name = $2, email = $3, phone = $4, class_name = $5, 
          parent_name = $6, parent_phone = $7, enrollment_date = $8, status = $9
      WHERE id = $10
      RETURNING *
    `;
    const values = [roll_number, name, email, phone, class_name, parent_name, parent_phone, enrollment_date, status, id];

    const result = await db.query(query, values);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Student not found' });
    }
    res.json(result.rows[0]);
  } catch (error: any) {
    console.error('Error updating student:', error);
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Roll number or Email already exists' });
    }
    res.status(500).json({ error: error.message });
  }
});

// DELETE student
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await db.query('DELETE FROM students WHERE id = $1 RETURNING *', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Student not found' });
    }
    res.json({ message: 'Student deleted successfully', student: result.rows[0] });
  } catch (error: any) {
    console.error('Error deleting student:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
