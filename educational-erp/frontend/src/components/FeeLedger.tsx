import React, { useState, useEffect } from 'react';
import { fetchApi } from '../utils/api.ts';
import { CreditCard, Plus, X, Search, FileText } from 'lucide-react';

interface Student {
  id: number;
  roll_number: string;
  name: string;
  class_name: string;
}

interface FeeRecord {
  id: number;
  student_id: number;
  roll_number: string;
  student_name: string;
  class_name: string;
  amount_due: number;
  amount_paid: number;
  due_date: string;
  status: 'Paid' | 'Unpaid' | 'Partial';
  last_payment_date: string | null;
}

interface FeeLedgerProps {
  onDataChange?: () => void;
}

export default function FeeLedger({ onDataChange }: FeeLedgerProps) {
  const [fees, setFees] = useState<FeeRecord[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Modals
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [selectedFee, setSelectedFee] = useState<FeeRecord | null>(null);

  // Form states
  const [newInvoice, setNewInvoice] = useState({
    student_id: '',
    amount_due: 1500,
    due_date: new Date(new Date().setDate(new Date().getDate() + 30)).toISOString().split('T')[0],
  });
  const [paymentAmount, setPaymentAmount] = useState(0);

  const loadData = async () => {
    try {
      setLoading(true);
      const query = filterStatus !== 'all' ? `/fees?status=${filterStatus}` : '/fees';
      const feesData = await fetchApi(query);
      setFees(feesData);

      const studentsData = await fetchApi('/students');
      setStudents(studentsData);
      if (studentsData.length > 0 && !newInvoice.student_id) {
        setNewInvoice((prev) => ({ ...prev, student_id: studentsData[0].id.toString() }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filterStatus]);

  const handleOpenPayment = (fee: FeeRecord) => {
    setSelectedFee(fee);
    const balance = fee.amount_due - fee.amount_paid;
    setPaymentAmount(balance);
    setIsPaymentModalOpen(true);
  };

  const handlePostPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFee) return;

    try {
      await fetchApi('/fees/pay', {
        method: 'POST',
        body: JSON.stringify({
          fee_id: selectedFee.id,
          amount_paid: paymentAmount,
        }),
      });

      setIsPaymentModalOpen(false);
      loadData();
      if (onDataChange) onDataChange();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetchApi('/fees', {
        method: 'POST',
        body: JSON.stringify({
          student_id: parseInt(newInvoice.student_id, 10),
          amount_due: newInvoice.amount_due,
          due_date: newInvoice.due_date,
        }),
      });

      setIsInvoiceModalOpen(false);
      loadData();
      if (onDataChange) onDataChange();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const filteredFees = fees.filter(
    (fee) =>
      fee.student_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      fee.roll_number.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2>Fee Ledger & Invoices</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Track student fee balances, create semester billing, and log payments.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-primary" onClick={() => setIsInvoiceModalOpen(true)}>
            <Plus size={16} /> Bill Student
          </button>
        </div>
      </div>

      {/* Toolbar */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <div style={{ flex: 2, minWidth: '250px' }}>
          <label className="form-label">Search Student</label>
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="Search by student name or roll number..."
              className="form-control"
              style={{ paddingLeft: '2.5rem' }}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        <div style={{ flex: 1, minWidth: '150px' }}>
          <label className="form-label">Status Filter</label>
          <select
            className="form-control"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="all">All Dues</option>
            <option value="Paid">Paid</option>
            <option value="Unpaid">Unpaid</option>
            <option value="Partial">Partial</option>
          </select>
        </div>
      </div>

      {loading ? (
        <p style={{ color: 'var(--text-secondary)' }}>Loading ledger...</p>
      ) : (
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Roll No</th>
                <th>Student Name</th>
                <th>Class</th>
                <th>Amount Due</th>
                <th>Amount Paid</th>
                <th>Outstanding</th>
                <th>Due Date</th>
                <th>Status</th>
                <th>Payment Info</th>
                <th style={{ textAlign: 'center' }}>Collect</th>
              </tr>
            </thead>
            <tbody>
              {filteredFees.length === 0 ? (
                <tr>
                  <td colSpan={10} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                    No fee invoices matching the criteria.
                  </td>
                </tr>
              ) : (
                filteredFees.map((fee) => {
                  const balance = fee.amount_due - fee.amount_paid;
                  return (
                    <tr key={fee.id}>
                      <td>{fee.roll_number}</td>
                      <td style={{ fontWeight: '600' }}>{fee.student_name}</td>
                      <td>{fee.class_name}</td>
                      <td>${parseFloat(fee.amount_due as any).toFixed(2)}</td>
                      <td style={{ color: 'var(--accent-success)' }}>
                        ${parseFloat(fee.amount_paid as any).toFixed(2)}
                      </td>
                      <td style={{ fontWeight: '600', color: balance > 0 ? 'var(--accent-danger)' : 'var(--text-muted)' }}>
                        ${balance.toFixed(2)}
                      </td>
                      <td>{fee.due_date ? fee.due_date.split('T')[0] : ''}</td>
                      <td>
                        <span className={`badge badge-${fee.status.toLowerCase()}`}>
                          {fee.status}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {fee.last_payment_date ? `Last: ${fee.last_payment_date.split('T')[0]}` : 'None'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', justifyContent: 'center' }}>
                          {balance > 0 ? (
                            <button className="btn btn-success" style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }} onClick={() => handleOpenPayment(fee)}>
                              <CreditCard size={12} /> Pay
                            </button>
                          ) : (
                            <span style={{ color: 'var(--accent-success)', fontSize: '0.875rem' }}>Paid ✓</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Invoice Generator Modal */}
      {isInvoiceModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Generate Fee Invoice</h3>
              <button className="btn-icon-only" onClick={() => setIsInvoiceModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateInvoice}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Select Enrolled Student</label>
                  <select
                    className="form-control"
                    value={newInvoice.student_id}
                    onChange={(e) => setNewInvoice({ ...newInvoice, student_id: e.target.value })}
                  >
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.roll_number} - {s.name} ({s.class_name})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Billing Amount ($)</label>
                    <input
                      type="number"
                      className="form-control"
                      value={newInvoice.amount_due}
                      onChange={(e) => setNewInvoice({ ...newInvoice, amount_due: parseInt(e.target.value, 10) || 0 })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Due Date</label>
                    <input
                      type="date"
                      className="form-control"
                      value={newInvoice.due_date}
                      onChange={(e) => setNewInvoice({ ...newInvoice, due_date: e.target.value })}
                      required
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setIsInvoiceModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Generate Bill
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {isPaymentModalOpen && selectedFee && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Record Fee Payment</h3>
              <button className="btn-icon-only" onClick={() => setIsPaymentModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handlePostPayment}>
              <div className="modal-body">
                <div style={{ marginBottom: '1.25rem', padding: '0.75rem', backgroundColor: 'var(--bg-primary)', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Student:</div>
                  <div style={{ fontWeight: '600' }}>{selectedFee.student_name} ({selectedFee.roll_number})</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem', fontSize: '0.85rem' }}>
                    <span>Total Bill: ${parseFloat(selectedFee.amount_due as any).toFixed(2)}</span>
                    <span style={{ color: 'var(--accent-success)' }}>Paid: ${parseFloat(selectedFee.amount_paid as any).toFixed(2)}</span>
                    <span style={{ fontWeight: '600' }}>Pending: ${(selectedFee.amount_due - selectedFee.amount_paid).toFixed(2)}</span>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Transaction Payment Amount ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-control"
                    value={paymentAmount}
                    max={selectedFee.amount_due - selectedFee.amount_paid}
                    min={0.01}
                    onChange={(e) => setPaymentAmount(parseFloat(e.target.value) || 0)}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setIsPaymentModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-success">
                  Post Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
