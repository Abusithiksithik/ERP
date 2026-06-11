import React, { useState, useEffect } from 'react';
import { fetchApi } from '../utils/api.ts';
import { Calendar, Cpu, Check, AlertCircle, RefreshCw } from 'lucide-react';

interface Student {
  id: number;
  roll_number: string;
  name: string;
  class_name: string;
}

interface AttendanceLog {
  id: number;
  student_id: number;
  roll_number: string;
  student_name: string;
  class_name: string;
  date: string;
  status: 'Present' | 'Absent' | 'Late';
  source: 'Manual' | 'eSSL';
  device_id: string | null;
  check_in_time: string | null;
}

export default function AttendanceTracker() {
  const [logs, setLogs] = useState<AttendanceLog[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filter settings
  const [filterClass, setFilterClass] = useState('Grade 10-A');
  const [filterDate, setFilterDate] = useState(new Date().toISOString().split('T')[0]);

  // Bulk manual marking states
  const [isMarking, setIsMarking] = useState(false);
  const [manualRecords, setManualRecords] = useState<Record<number, 'Present' | 'Absent' | 'Late'>>({});

  // Simulator states
  const [simRollNo, setSimRollNo] = useState('');
  const [simTime, setSimTime] = useState('08:45:00');
  const [simDate, setSimDate] = useState(new Date().toISOString().split('T')[0]);
  const [simDevice, setSimDevice] = useState('DEV_GATE_FRONT');
  const [simStatusMsg, setSimStatusMsg] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const logData = await fetchApi(`/attendance?date=${filterDate}&class_name=${filterClass}`);
      setLogs(logData);
      
      const studentData = await fetchApi('/students');
      setStudents(studentData);
      if (studentData.length > 0 && !simRollNo) {
        setSimRollNo(studentData[0].roll_number);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filterClass, filterDate]);

  // Initialize manual record checklist
  const handleStartMarking = () => {
    const classStudents = students.filter(s => s.class_name === filterClass);
    const initialRecords: Record<number, 'Present' | 'Absent' | 'Late'> = {};
    classStudents.forEach(s => {
      // Find if there is an existing record
      const existing = logs.find(l => l.student_id === s.id);
      initialRecords[s.id] = existing ? existing.status : 'Present';
    });
    setManualRecords(initialRecords);
    setIsMarking(true);
  };

  const handleStatusChange = (studentId: number, status: 'Present' | 'Absent' | 'Late') => {
    setManualRecords(prev => ({ ...prev, [studentId]: status }));
  };

  const handleSubmitManual = async () => {
    try {
      const recordsArray = Object.entries(manualRecords).map(([studentId, status]) => ({
        student_id: parseInt(studentId, 10),
        status,
      }));

      await fetchApi('/attendance', {
        method: 'POST',
        body: JSON.stringify({
          date: filterDate,
          records: recordsArray,
        }),
      });

      setIsMarking(false);
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Simulate eSSL device logs push
  const handleSimulatePush = async () => {
    try {
      setSimStatusMsg('Pushing...');
      const response = await fetchApi('/attendance/essl-push', {
        method: 'POST',
        body: JSON.stringify({
          roll_number: simRollNo,
          time: simTime,
          date: simDate,
          device_id: simDevice,
        }),
      });
      
      if (response.success_count > 0) {
        const checkIn = response.data[0];
        setSimStatusMsg(`✓ Success! Pushed log for student. Status resolved: ${checkIn.status} (${checkIn.check_in_time})`);
        loadData();
      } else {
        setSimStatusMsg(`❌ Failed: ${response.errors[0]?.error || 'Unknown error'}`);
      }
    } catch (err: any) {
      setSimStatusMsg(`❌ Server Error: ${err.message}`);
    }
  };

  const currentClassStudents = students.filter(s => s.class_name === filterClass);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem', alignItems: 'start' }}>
      
      {/* Attendance log view & manual entry */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2>Daily Class Attendance</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Select class and date to record status manually or view device logs.</p>
          </div>
          {!isMarking && (
            <button className="btn btn-primary" onClick={handleStartMarking}>
              <Calendar size={16} /> Mark Manually
            </button>
          )}
        </div>

        {/* Filter Toolbar */}
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
          <div style={{ flex: 1 }}>
            <label className="form-label">Class</label>
            <select 
              className="form-control" 
              value={filterClass} 
              onChange={e => { setFilterClass(e.target.value); setIsMarking(false); }}
            >
              <option value="Grade 10-A">Grade 10-A</option>
              <option value="Grade 10-B">Grade 10-B</option>
              <option value="Grade 11-A">Grade 11-A</option>
              <option value="Grade 12-A">Grade 12-A</option>
            </select>
          </div>
          <div style={{ flex: 1 }}>
            <label className="form-label">Date</label>
            <input 
              type="date" 
              className="form-control" 
              value={filterDate} 
              onChange={e => { setFilterDate(e.target.value); setIsMarking(false); }}
            />
          </div>
        </div>

        {isMarking ? (
          <div>
            <h3 style={{ marginBottom: '1rem', color: 'var(--accent-secondary)' }}>Manual Register Checklist</h3>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Roll No</th>
                    <th>Name</th>
                    <th>Attendance Status</th>
                  </tr>
                </thead>
                <tbody>
                  {currentClassStudents.length === 0 ? (
                    <tr>
                      <td colSpan={3} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                        No students enrolled in this class. Add students first.
                      </td>
                    </tr>
                  ) : (
                    currentClassStudents.map(student => (
                      <tr key={student.id}>
                        <td>{student.roll_number}</td>
                        <td style={{ fontWeight: '600' }}>{student.name}</td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            {['Present', 'Late', 'Absent'].map(statusOption => (
                              <button
                                key={statusOption}
                                type="button"
                                className={`btn ${manualRecords[student.id] === statusOption ? 'btn-primary' : 'btn-secondary'}`}
                                style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem' }}
                                onClick={() => handleStatusChange(student.id, statusOption as any)}
                              >
                                {statusOption}
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1.5rem' }}>
              <button className="btn btn-secondary" onClick={() => setIsMarking(false)}>Cancel</button>
              <button className="btn btn-success" onClick={handleSubmitManual}>
                <Check size={16} /> Save Register
              </button>
            </div>
          </div>
        ) : (
          <div>
            {loading ? (
              <p style={{ color: 'var(--text-secondary)' }}>Loading logs...</p>
            ) : (
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Roll No</th>
                      <th>Student Name</th>
                      <th>Class</th>
                      <th>Check-in Time</th>
                      <th>Method</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {logs.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                          No records log for {filterDate}. Pushed logs or manual entry will show up here.
                        </td>
                      </tr>
                    ) : (
                      logs.map(log => (
                        <tr key={log.id}>
                          <td>{log.roll_number}</td>
                          <td style={{ fontWeight: '600' }}>{log.student_name}</td>
                          <td>{log.class_name}</td>
                          <td>{log.check_in_time ? log.check_in_time.slice(0,5) : '--:--'}</td>
                          <td>
                            <span style={{ fontSize: '0.75rem', color: log.source === 'eSSL' ? 'var(--accent-secondary)' : 'var(--text-muted)' }}>
                              {log.source === 'eSSL' ? `⚡ Biometric (${log.device_id || 'eSSL'})` : '📝 Manual'}
                            </span>
                          </td>
                          <td>
                            <span className={`badge badge-${log.status.toLowerCase()}`}>
                              {log.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Biometric simulator box */}
      <div className="card" style={{ borderLeft: '3px solid var(--accent-secondary)' }}>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '1rem' }}>
          <Cpu style={{ color: 'var(--accent-secondary)' }} size={20} />
          <h3>eSSL Biometric Simulator</h3>
        </div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
          Simulates standard eSSL GPRS/Push SDK endpoint transactions directly to the ERP engine to test instant attendance evaluation.
        </p>

        <div className="form-group">
          <label className="form-label">Select Student Card</label>
          <select 
            className="form-control"
            value={simRollNo}
            onChange={e => setSimRollNo(e.target.value)}
          >
            {students.map(s => (
              <option key={s.id} value={s.roll_number}>
                {s.roll_number} - {s.name} ({s.class_name})
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Punch Time</label>
          <input 
            type="time" 
            className="form-control" 
            value={simTime}
            onChange={e => setSimTime(e.target.value)}
          />
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Note: Check-in after 09:00:00 marks student as "Late".
          </span>
        </div>

        <div className="form-group">
          <label className="form-label">Date</label>
          <input 
            type="date" 
            className="form-control" 
            value={simDate}
            onChange={e => setSimDate(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Device Name / ID</label>
          <input 
            type="text" 
            className="form-control" 
            value={simDevice}
            onChange={e => setSimDevice(e.target.value)}
          />
        </div>

        <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={handleSimulatePush}>
          <RefreshCw size={14} /> Send Biometric Log (eSSL Push)
        </button>

        {simStatusMsg && (
          <div style={{
            marginTop: '1.25rem',
            padding: '0.75rem',
            borderRadius: 'var(--radius-md)',
            backgroundColor: simStatusMsg.includes('Success') ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
            color: simStatusMsg.includes('Success') ? 'var(--accent-success)' : 'var(--accent-danger)',
            fontSize: '0.8rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            {simStatusMsg.includes('Success') ? <Check size={16} /> : <AlertCircle size={16} />}
            <span>{simStatusMsg}</span>
          </div>
        )}
      </div>

    </div>
  );
}
