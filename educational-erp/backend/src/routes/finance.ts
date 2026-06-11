import { Router, Request, Response } from 'express';
import db from '../db.js';

const router = Router();

// GET Profit & Loss Summary
router.get('/pl', async (req: Request, res: Response) => {
  try {
    // 1. Fetch total fees collected (Revenue)
    const revenueResult = await db.query('SELECT COALESCE(SUM(amount_paid), 0) as total_revenue FROM fees');
    const totalRevenue = parseFloat(revenueResult.rows[0].total_revenue);

    // 2. Fetch total expenses
    const expenseResult = await db.query('SELECT COALESCE(SUM(amount), 0) as total_expenses FROM expenses');
    const totalExpenses = parseFloat(expenseResult.rows[0].total_expenses);

    // 3. Fetch expenses broken down by category
    const expenseCategoriesResult = await db.query(`
      SELECT category, COALESCE(SUM(amount), 0) as total
      FROM expenses
      GROUP BY category
      ORDER BY total DESC
    `);

    // 4. Fetch monthly revenue vs expenses for visual trends (grouped by year/month)
    // Coalesce date formats to YYYY-MM
    const monthlyRevenueQuery = `
      SELECT TO_CHAR(last_payment_date, 'YYYY-MM') as month, SUM(amount_paid) as revenue
      FROM fees
      WHERE last_payment_date IS NOT NULL
      GROUP BY month
    `;
    const monthlyRevenueResult = await db.query(monthlyRevenueQuery);

    const monthlyExpenseQuery = `
      SELECT TO_CHAR(expense_date, 'YYYY-MM') as month, SUM(amount) as expenses
      FROM expenses
      GROUP BY month
    `;
    const monthlyExpenseResult = await db.query(monthlyExpenseQuery);

    // Combine monthly data
    const monthlyDataMap: Record<string, { month: string; revenue: number; expenses: number }> = {};
    
    monthlyRevenueResult.rows.forEach(row => {
      if (row.month) {
        monthlyDataMap[row.month] = { month: row.month, revenue: parseFloat(row.revenue), expenses: 0 };
      }
    });

    monthlyExpenseResult.rows.forEach(row => {
      if (row.month) {
        if (monthlyDataMap[row.month]) {
          monthlyDataMap[row.month].expenses = parseFloat(row.expenses);
        } else {
          monthlyDataMap[row.month] = { month: row.month, revenue: 0, expenses: parseFloat(row.expenses) };
        }
      }
    });

    const monthlySummary = Object.values(monthlyDataMap).sort((a, b) => a.month.localeCompare(b.month));

    const netProfit = totalRevenue - totalExpenses;

    res.json({
      summary: {
        total_revenue: totalRevenue,
        total_expenses: totalExpenses,
        net_profit: netProfit,
        profit_margin_pct: totalRevenue > 0 ? ((netProfit / totalRevenue) * 100).toFixed(2) : '0.00'
      },
      expense_breakdown: expenseCategoriesResult.rows.map(row => ({
        category: row.category,
        total: parseFloat(row.total)
      })),
      monthly_trend: monthlySummary
    });
  } catch (error: any) {
    console.error('Error fetching P&L data:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET all expenses
router.get('/expenses', async (req: Request, res: Response) => {
  try {
    const result = await db.query('SELECT * FROM expenses ORDER BY expense_date DESC, id DESC');
    res.json(result.rows);
  } catch (error: any) {
    console.error('Error fetching expenses:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST record a new operational expense
router.post('/expenses', async (req: Request, res: Response) => {
  try {
    const { title, category, amount, expense_date, description } = req.body;

    if (!title || !category || amount === undefined || amount <= 0) {
      return res.status(400).json({ error: 'Missing required expense fields or amount must be positive' });
    }

    const query = `
      INSERT INTO expenses (title, category, amount, expense_date, description)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;
    const values = [
      title,
      category,
      amount,
      expense_date || new Date().toISOString().split('T')[0],
      description || ''
    ];

    const result = await db.query(query, values);
    res.status(201).json(result.rows[0]);
  } catch (error: any) {
    console.error('Error creating expense record:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
