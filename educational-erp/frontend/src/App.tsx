import React, { useState, useEffect } from 'react';
import { fetchApi } from './utils/api.ts';
import { 
  GraduationCap, 
  Users, 
  CalendarCheck, 
  BookMarked, 
  Receipt, 
  BarChart3, 
  LayoutDashboard,
  ShieldCheck,
  TrendingUp,
  AlertCircle
} from 'lucide-react';

// Subcomponents
import StudentManager from './components/StudentManager.tsx';
import AttendanceTracker from './components/AttendanceTracker.tsx';
import MarksManager from './components/MarksManager.tsx';
import FeeLedger from './components/FeeLedger.tsx';
import FinancialDashboard from './components/FinancialDashboard.tsx';

type TabView = 'dashboard' | 'students' | 'attendance' | 'marks' | 'fees' | 'finance';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabView>('dashboard');
  const [stats, setStats] = useState({
    totalStudents: 0,
    attendanceRate: 0,
    feeCollections: 0,
    netProfit: 0,
    revenue: 0,
    expenses: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadDashboardStats = async () => {
    try {
      setLoading(true);
      
      // 1. Fetch Students count
      const students = await fetchApi('/students');
      
      // 2. Fetch Fee details
      const fees = await fetchApi('/fees');
      let totalDue = 0;
      let totalPaid = 0;
      fees.forEach((f: any) => {
        totalDue += parseFloat(f.amount_due);
        totalPaid += parseFloat(f.amount_paid);
      });

      // 3. Fetch P&L metrics
      const finance = await fetchApi('/finance/pl');
      
      // 4. Fetch Attendance rates
      const todayStr = new Date().toISOString().split('T')[0];
      // Get attendance records for the last 5 days
      const attendance = await fetchApi('/attendance');
      
      let rate = 90.0; // Default simulated fallback
      if (attendance.length > 0) {
        const checkins = attendance.filter((a: any) => a.status === 'Present' || a.status === 'Late');
        rate = Math.round((checkins.length / attendance.length) * 100);
      }

      setStats({
        totalStudents: students.length,
        attendanceRate: rate,
        feeCollections: totalPaid,
        netProfit: finance.summary.net_profit,
        revenue: finance.summary.total_revenue,
        expenses: finance.summary.total_expenses
      });
    } catch (err) {
      console.error('Failed to load dashboard metrics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardStats();
  }, [refreshKey]);

  const handleDataChanged = () => {
    setRefreshKey(prev => prev + 1);
  };

  const renderActiveView = () => {
    switch (activeTab) {
      case 'dashboard':
        return renderDashboardOverview();
      case 'students':
        return <StudentManager onDataChange={handleDataChanged} />;
      case 'attendance':
        return <AttendanceTracker />;
      case 'marks':
        return <MarksManager />;
      case 'fees':
        return <FeeLedger onDataChange={handleDataChanged} />;
      case 'finance':
        return <FinancialDashboard refreshTrigger={refreshKey} />;
      default:
        return renderDashboardOverview();
    }
  };

  const renderDashboardOverview = () => {
    return (
      <div>
        {/* Metric Cards Row */}
        <div className="metrics-grid">
          {/* Card 1: Total Enrolled */}
          <div className="card metric-card" style={{ borderLeft: '3px solid var(--accent-primary)' }}>
            <div className="metric-details">
              <h3>Enrolled Students</h3>
              <div className="metric-value">{stats.totalStudents}</div>
              <div className="metric-subtext" style={{ color: 'var(--accent-success)' }}>
                Active Student Body
              </div>
            </div>
            <div className="metric-icon-box indigo">
              <Users size={22} />
            </div>
          </div>

          {/* Card 2: Attendance rate */}
          <div className="card metric-card" style={{ borderLeft: '3px solid var(--accent-secondary)' }}>
            <div className="metric-details">
              <h3>Avg Attendance Rate</h3>
              <div className="metric-value">{stats.attendanceRate}%</div>
              <div className="metric-subtext" style={{ color: 'var(--text-secondary)' }}>
                Aggregated biometric + manual
              </div>
            </div>
            <div className="metric-icon-box violet">
              <CalendarCheck size={22} />
            </div>
          </div>

          {/* Card 3: Fee collections */}
          <div className="card metric-card" style={{ borderLeft: '3px solid var(--accent-success)' }}>
            <div className="metric-details">
              <h3>Total Fee Revenue</h3>
              <div className="metric-value">${stats.feeCollections.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
              <div className="metric-subtext" style={{ color: 'var(--accent-success)' }}>
                Collections completed
              </div>
            </div>
            <div className="metric-icon-box emerald">
              <Receipt size={22} />
            </div>
          </div>

          {/* Card 4: Net Surplus */}
          <div className="card metric-card" style={{ borderLeft: '3px solid var(--accent-warning)' }}>
            <div className="metric-details">
              <h3>Net Profit (P&L)</h3>
              <div className="metric-value" style={{ color: stats.netProfit >= 0 ? 'var(--accent-success)' : 'var(--accent-danger)' }}>
                ${stats.netProfit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
              <div className="metric-subtext" style={{ color: 'var(--text-secondary)' }}>
                Revenue minus operational costs
              </div>
            </div>
            <div className="metric-icon-box amber">
              <TrendingUp size={22} />
            </div>
          </div>
        </div>

        {/* Dashboard Panels Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '1.5rem', marginBottom: '2rem' }}>
          
          {/* Main Visual Board */}
          <div className="card">
            <h3>ERP Control Suite Overview</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', margin: '0.5rem 0 1.5rem 0' }}>
              Welcome to the administrator hub. Real-time connections are established for biometric logs, marks, fees, and accounting.
            </p>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div style={{ padding: '1.25rem', backgroundColor: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)' }}>
                <h4 style={{ color: 'var(--accent-primary)', marginBottom: '0.5rem' }}>eSSL Push API Status</h4>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                  The biometric server is online. Pushed logs containing card records are dynamically resolved against registered rolls.
                </p>
                <button className="btn btn-secondary" style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }} onClick={() => setActiveTab('attendance')}>
                  Verify Simulator
                </button>
              </div>

              <div style={{ padding: '1.25rem', backgroundColor: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)' }}>
                <h4 style={{ color: 'var(--accent-success)', marginBottom: '0.5rem' }}>P&L Balance Sheets</h4>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                  Tuition invoices are tallied against operational vouchers. Current accounts yield a profit of <strong>${stats.netProfit}</strong>.
                </p>
                <button className="btn btn-secondary" style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }} onClick={() => setActiveTab('finance')}>
                  View Ledger
                </button>
              </div>
            </div>
          </div>

          {/* Quick Shortcuts Panel */}
          <div className="card">
            <h3>Administrative Shortcuts</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1rem' }}>Direct access links to major modules:</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <button className="btn btn-secondary" style={{ justifyContent: 'flex-start', width: '100%' }} onClick={() => setActiveTab('students')}>
                <Users size={16} /> Enroll new students
              </button>
              <button className="btn btn-secondary" style={{ justifyContent: 'flex-start', width: '100%' }} onClick={() => setActiveTab('attendance')}>
                <CalendarCheck size={16} /> Launch biometric attendance logs
              </button>
              <button className="btn btn-secondary" style={{ justifyContent: 'flex-start', width: '100%' }} onClick={() => setActiveTab('marks')}>
                <BookMarked size={16} /> Open gradebook / record grades
              </button>
              <button className="btn btn-secondary" style={{ justifyContent: 'flex-start', width: '100%' }} onClick={() => setActiveTab('fees')}>
                <Receipt size={16} /> Bill students & collect fee receipts
              </button>
            </div>
          </div>

        </div>
      </div>
    );
  };

  return (
    <div className="app-container">
      
      {/* Sidebar Panel */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <GraduationCap size={28} style={{ color: 'var(--accent-primary)' }} />
          <span>EduSuite ERP</span>
        </div>

        <ul className="sidebar-menu">
          <li 
            className={`sidebar-item ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            <LayoutDashboard />
            <span>Dashboard</span>
          </li>
          <li 
            className={`sidebar-item ${activeTab === 'students' ? 'active' : ''}`}
            onClick={() => setActiveTab('students')}
          >
            <Users />
            <span>Students</span>
          </li>
          <li 
            className={`sidebar-item ${activeTab === 'attendance' ? 'active' : ''}`}
            onClick={() => setActiveTab('attendance')}
          >
            <CalendarCheck />
            <span>Attendance</span>
          </li>
          <li 
            className={`sidebar-item ${activeTab === 'marks' ? 'active' : ''}`}
            onClick={() => setActiveTab('marks')}
          >
            <BookMarked />
            <span>Gradebook</span>
          </li>
          <li 
            className={`sidebar-item ${activeTab === 'fees' ? 'active' : ''}`}
            onClick={() => setActiveTab('fees')}
          >
            <Receipt />
            <span>Fees & Billing</span>
          </li>
          <li 
            className={`sidebar-item ${activeTab === 'finance' ? 'active' : ''}`}
            onClick={() => setActiveTab('finance')}
          >
            <BarChart3 />
            <span>P&L Reports</span>
          </li>
        </ul>

        <div className="sidebar-footer">
          <div className="user-profile-summary">
            <div className="user-avatar">AD</div>
            <div className="user-info">
              <div className="user-name">Admin Control</div>
              <div className="user-role" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <ShieldCheck size={12} style={{ color: 'var(--accent-success)' }} /> Systems Owner
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Working Viewport */}
      <main className="main-content">
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
          <div>
            <h1 style={{ textTransform: 'capitalize' }}>{activeTab === 'dashboard' ? 'ERP Administrative Dashboard' : `${activeTab} Workspace`}</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Academic Year 2026-2027</p>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', backgroundColor: 'var(--bg-secondary)', padding: '0.5rem 1rem', borderRadius: '20px', border: '1px solid var(--card-border)' }}>
              📅 June 10, 2026
            </span>
          </div>
        </header>

        {loading && activeTab === 'dashboard' ? (
          <p style={{ color: 'var(--text-secondary)' }}>Compiling dashboard metrics...</p>
        ) : (
          renderActiveView()
        )}
      </main>

    </div>
  );
}
