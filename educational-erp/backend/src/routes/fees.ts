import { Router, Request, Response } from 'express';
import db from '../db.js';

const router = Router();

// GET all fee statuses (joined with student details)
router.get('/', async (req: Request, res: Response) => {
  try {
    const { status, student_id } = req.query;

    let query = `
      SELECT f.id, f.student_id, s.roll_number, s.name as student_name, 
             s.class_name, f.amount_due, f.amount_paid, f.due_date, 
             f.status, f.last_payment_date
      FROM fees f
      JOIN students s ON f.student_id = s.id
    `;
    const params: any[] = [];
    const conditions: string[] = [];

    if (status) {
      params.push(status);
      conditions.push(`f.status = $${params.length}`);
    }
    if (student_id) {
      params.push(student_id);
      conditions.push(`f.student_id = $${params.length}`);
    }

    if (conditions.length > 0) {
      query += ` WHERE ` + conditions.join(' AND ');
    }

    query += ` ORDER BY f.due_date ASC, s.name ASC`;

    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (error: any) {
    console.error('Error fetching fees:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST generate new fee invoice for a student
router.post('/', async (req: Request, res: Response) => {
  try {
    const { student_id, amount_due, due_date } = req.body;

    if (!student_id || amount_due === undefined || !due_date) {
      return res.status(400).json({ error: 'Missing required invoice parameters' });
    }

    const query = `
      INSERT INTO fees (student_id, amount_due, amount_paid, due_date, status)
      VALUES ($1, $2, 0.00, $3, 'Unpaid')
      RETURNING *
    `;
    const result = await db.query(query, [student_id, amount_due, due_date]);
    res.status(201).json(result.rows[0]);
  } catch (error: any) {
    console.error('Error generating fee invoice:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST process payment towards a fee invoice
router.post('/pay', async (req: Request, res: Response) => {
  try {
    const { fee_id, amount_paid } = req.body;

    if (!fee_id || amount_paid === undefined || amount_paid <= 0) {
      return res.status(400).json({ error: 'Invalid fee ID or positive payment amount required' });
    }

    // 1. Fetch current fee record
    const feeResult = await db.query('SELECT * FROM fees WHERE id = $1', [fee_id]);
    if (feeResult.rows.length === 0) {
      return res.status(404).json({ error: 'Fee invoice not found' });
    }

    const fee = feeResult.rows[0];
    const newAmountPaid = parseFloat(fee.amount_paid) + parseFloat(amount_paid);
    const amountDue = parseFloat(fee.amount_due);

    let newStatus = 'Unpaid';
    if (newAmountPaid >= amountDue) {
      newStatus = 'Paid';
    } else if (newAmountPaid > 0) {
      newStatus = 'Partial';
    }

    const updateQuery = `
      UPDATE fees
      SET amount_paid = $1, status = $2, last_payment_date = CURRENT_DATE
      WHERE id = $3
      RETURNING *
    `;
    const result = await db.query(updateQuery, [newAmountPaid, newStatus, fee_id]);

    res.json({
      message: 'Payment recorded successfully',
      payment_applied: amount_paid,
      invoice: result.rows[0]
    });
  } catch (error: any) {
    console.error('Error processing fee payment:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
