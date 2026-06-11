import React, { useState, useEffect } from 'react';
import { fetchApi } from '../utils/api.ts';
import { DollarSign, ArrowUpRight, ArrowDownRight, Activity, Percent, Plus, X } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, Legend, BarChart, Bar, Cell } from 'recharts';

interface Expense {
  id: number;
  title: string;
  category: 'Salary' | 'Rent' | 'Utilities' | 'Maintenance' | 'Other';
  amount: number;
  expense_date: string;
  description: string;
}

interface PLSummary {
  total_revenue: number;
  total_expenses: number;
  net_profit: number;
  profit_margin_pct: string;
}

interface ExpenseBreakdown {
  category: string;
  total: number;
}

interface MonthlyTrend {
  month: string;
  revenue: number;
  expenses: number;
}

interface FinancialDashboardProps {
  refreshTrigger?: number;
}

export default function FinancialDashboard({ refreshTrigger = 0 }: FinancialDashboardProps) {
  const [summary, setSummary] = useState<PLSummary>({
    total_revenue: 0,
    total_expenses: 0,
    net_profit: 0,
    profit_margin_pct: '0.00'
  });
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [breakdown, setBreakdown] = useState<ExpenseBreakdown[]>([]);
  const [trend, setTrend] = useState<MonthlyTrend[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [newExpense, setNewExpense] = useState({
    title: '',
    category: 'Salary',
    amount: 500,
    expense_date: new Date().toISOString().split('T')[0],
    description: '',
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const plData = await fetchApi('/finance/pl');
      setSummary(plData.summary);
      setBreakdown(plData.expense_breakdown);
      setTrend(plData.monthly_trend);

      const expenseList = await fetchApi('/finance/expenses');
      setExpenses(expenseList);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [refreshTrigger]);

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetchApi('/finance/expenses', {
        method: 'POST',
        body: JSON.stringify({
          ...newExpense,
          amount: parseFloat(newExpense.amount as any) || 0,
        }),
      });

      setIsExpenseModalOpen(false);
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Color mapping for Recharts
  const COLORS = ['#6366f1', '#8b5cf6', '#0ea5e9', '#f59e0b', '#ef4444'];

  return (
    <div>
      {/* Top Aggregates Dashboard Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        
        {/* Total Income */}
        <div className="card metric-card" style={{ borderLeft: '3px solid var(--accent-success)' }}>
          <div className="metric-details">
            <h3>Total Tuition Income</h3>
            <div className="metric-value" style={{ color: 'var(--accent-success)' }}>
              ${summary.total_revenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
            <div className="metric-subtext" style={{ color: 'var(--text-secondary)' }}>
              All fees collected to date
            </div>
          </div>
          <div className="metric-icon-box emerald">
            <ArrowUpRight size={22} />
          </div>
        </div>

        {/* Total Expenses */}
        <div className="card metric-card" style={{ borderLeft: '3px solid var(--accent-danger)' }}>
          <div className="metric-details">
            <h3>Operational Expenses</h3>
            <div className="metric-value" style={{ color: 'var(--accent-danger)' }}>
              ${summary.total_expenses.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
            <div className="metric-subtext" style={{ color: 'var(--text-secondary)' }}>
              Total ledger disbursements
            </div>
          </div>
          <div className="metric-icon-box rose">
            <ArrowDownRight size={22} />
          </div>
        </div>

        {/* Net Profit */}
        <div className="card metric-card" style={{ borderLeft: '3px solid var(--accent-primary)' }}>
          <div className="metric-details">
            <h3>Net Institutional P&L</h3>
            <div className="metric-value" style={{ color: summary.net_profit >= 0 ? 'var(--text-primary)' : 'var(--accent-danger)' }}>
              ${summary.net_profit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
            <div className="metric-subtext" style={{ color: summary.net_profit >= 0 ? 'var(--accent-success)' : 'var(--accent-danger)' }}>
              {summary.net_profit >= 0 ? 'Surplus Balance ✓' : 'Deficit Balance'}
            </div>
          </div>
          <div className="metric-icon-box indigo">
            <Activity size={22} />
          </div>
        </div>

        {/* Profit Margin */}
        <div className="card metric-card" style={{ borderLeft: '3px solid var(--accent-warning)' }}>
          <div className="metric-details">
            <h3>Net Operating Margin</h3>
            <div className="metric-value">
              {summary.profit_margin_pct}%
            </div>
            <div className="metric-subtext" style={{ color: 'var(--text-secondary)' }}>
              Revenue surplus efficiency
            </div>
          </div>
          <div className="metric-icon-box amber">
            <Percent size={22} />
          </div>
        </div>

      </div>

      {/* Visual Charts Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '3fr 2fr', gap: '1.5rem', marginBottom: '2.5rem', flexWrap: 'wrap' }}>
        
        {/* P&L Trend Area Chart */}
        <div className="card" style={{ height: '380px' }}>
          <h3 style={{ marginBottom: '1rem' }}>Revenue vs Expense Trend</h3>
          <div style={{ width: '100%', height: '300px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={trend.length > 0 ? trend : [{ month: 'Current', revenue: summary.total_revenue, expenses: summary.total_expenses }]}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--accent-success)" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="var(--accent-success)" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorExpenses" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--accent-danger)" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="var(--accent-danger)" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="month" stroke="var(--text-muted)" fontSize={12} tickLine={false} />
                <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--card-border)', borderRadius: '8px', color: '#fff' }}
                  labelStyle={{ fontWeight: 600, color: 'var(--text-primary)' }}
                />
                <Legend verticalAlign="top" height={36} />
                <Area type="monotone" name="Total Revenue" dataKey="revenue" stroke="var(--accent-success)" strokeWidth={2} fillOpacity={1} fill="url(#colorRevenue)" />
                <Area type="monotone" name="Total Expenses" dataKey="expenses" stroke="var(--accent-danger)" strokeWidth={2} fillOpacity={1} fill="url(#colorExpenses)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Expense Category Bar Chart */}
        <div className="card" style={{ height: '380px' }}>
          <h3 style={{ marginBottom: '1rem' }}>Operating Expenses by Category</h3>
          <div style={{ width: '100%', height: '300px' }}>
            {breakdown.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', paddingTop: '100px' }}>No expenses recorded to graph.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={breakdown}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  layout="vertical"
                >
                  <XAxis type="number" stroke="var(--text-muted)" fontSize={12} tickLine={false} />
                  <YAxis type="category" dataKey="category" stroke="var(--text-muted)" fontSize={12} tickLine={false} width={80} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--card-border)', borderRadius: '8px', color: '#fff' }}
                    labelStyle={{ color: 'var(--text-primary)' }}
                  />
                  <Bar dataKey="total" radius={[0, 4, 4, 0]} barSize={15}>
                    {breakdown.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

      </div>

      {/* Expense ledger list table */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2>Operational Expense Ledger</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Full record of general expenses, payroll disbursements, and structural maintenance.</p>
          </div>
          <button className="btn btn-primary" onClick={() => setIsExpenseModalOpen(true)}>
            <Plus size={16} /> Log Expense
          </button>
        </div>

        {loading ? (
          <p style={{ color: 'var(--text-secondary)' }}>Loading ledger...</p>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Voucher Date</th>
                  <th>Expense Title</th>
                  <th>Category</th>
                  <th>Disbursement Description</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {expenses.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                      No expenses logged yet. Use "Log Expense" to add ledger items.
                    </td>
                  </tr>
                ) : (
                  expenses.map((exp) => (
                    <tr key={exp.id}>
                      <td>{exp.expense_date ? exp.expense_date.split('T')[0] : ''}</td>
                      <td style={{ fontWeight: '600' }}>{exp.title}</td>
                      <td>
                        <span style={{
                          padding: '0.25rem 0.5rem',
                          borderRadius: '4px',
                          fontSize: '0.75rem',
                          fontWeight: '600',
                          backgroundColor: 'var(--bg-tertiary)',
                          color: exp.category === 'Salary' ? 'var(--accent-secondary)' : 'var(--text-primary)'
                        }}>
                          {exp.category}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>{exp.description || 'No description provided'}</td>
                      <td style={{ fontWeight: '600', color: 'var(--accent-danger)' }}>
                        -${parseFloat(exp.amount as any).toFixed(2)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Log Expense Modal */}
      {isExpenseModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Log Operational Expense</h3>
              <button className="btn-icon-only" onClick={() => setIsExpenseModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateExpense}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Expense Title / Item</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Utility Bills, Printer ink..."
                    value={newExpense.title}
                    onChange={(e) => setNewExpense({ ...newExpense, title: e.target.value })}
                    required
                  />
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Expense Category</label>
                    <select
                      className="form-control"
                      value={newExpense.category}
                      onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value })}
                    >
                      <option value="Salary">Salary (Staff payroll)</option>
                      <option value="Rent">Rent (Leases & premises)</option>
                      <option value="Utilities">Utilities (Power, water, server)</option>
                      <option value="Maintenance">Maintenance (IT support, repairs)</option>
                      <option value="Other">Other Expenses</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Voucher Amount ($)</label>
                    <input
                      type="number"
                      step="0.01"
                      className="form-control"
                      value={newExpense.amount}
                      onChange={(e) => setNewExpense({ ...newExpense, amount: parseFloat(e.target.value) || 0 })}
                      required
                    />
                  </div>
                </div>

                <div className="form-grid">
                  <div className="form-group" style={{ gridColumn: 'span 2' }}>
                    <label className="form-label">Voucher Date</label>
                    <input
                      type="date"
                      className="form-control"
                      value={newExpense.expense_date}
                      onChange={(e) => setNewExpense({ ...newExpense, expense_date: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Payment Description / Context</label>
                  <textarea
                    rows={3}
                    className="form-control"
                    placeholder="Add details like check voucher number or vendor terms..."
                    value={newExpense.description}
                    onChange={(e) => setNewExpense({ ...newExpense, description: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setIsExpenseModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Record Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
