import React, { useState, useEffect } from 'react';
import { fetchApi } from '../utils/api.ts';
import { BookOpen, Plus, Search, Trash2, ArrowUpDown } from 'lucide-react';

interface Student {
  id: number;
  roll_number: string;
  name: string;
  class_name: string;
}

interface MarkRecord {
  id: number;
  student_id: number;
  roll_number: string;
  student_name: string;
  class_name: string;
  subject: string;
  exam_type: 'Internal' | 'External';
  exam_name: string;
  marks_obtained: number;
  max_marks: number;
  grading_date: string;
}

export default function MarksManager() {
  const [marks, setMarks] = useState<MarkRecord[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [filterClass, setFilterClass] = useState('Grade 10-A');
  const [searchSubject, setSearchSubject] = useState('');

  // Bulk entry states
  const [isAddingGrades, setIsAddingGrades] = useState(false);
  const [bulkExamName, setBulkExamName] = useState('Semester Final');
  const [bulkExamType, setBulkExamType] = useState<'Internal' | 'External'>('External');
  const [bulkSubject, setBulkSubject] = useState('Mathematics');
  const [bulkMaxMarks, setBulkMaxMarks] = useState(100);
  const [bulkGrades, setBulkGrades] = useState<Record<number, number>>({});

  const loadData = async () => {
    try {
      setLoading(true);
      const marksData = await fetchApi('/marks');
      setMarks(marksData);

      const studentsData = await fetchApi('/students');
      setStudents(studentsData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleStartGrading = () => {
    const classStudents = students.filter((s) => s.class_name === filterClass);
    const initialGrades: Record<number, number> = {};
    classStudents.forEach((s) => {
      initialGrades[s.id] = 0;
    });
    setBulkGrades(initialGrades);
    setIsAddingGrades(true);
  };

  const handleGradeChange = (studentId: number, score: string) => {
    const parsed = parseFloat(score) || 0;
    setBulkGrades((prev) => ({ ...prev, [studentId]: parsed }));
  };

  const handleSaveGrades = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const records = Object.entries(bulkGrades).map(([studentId, score]) => ({
        student_id: parseInt(studentId, 10),
        marks_obtained: score,
        max_marks: bulkMaxMarks,
      }));

      await fetchApi('/marks', {
        method: 'POST',
        body: JSON.stringify({
          subject: bulkSubject,
          exam_type: bulkExamType,
          exam_name: bulkExamName,
          records,
        }),
      });

      setIsAddingGrades(false);
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDeleteMark = async (id: number) => {
    if (!window.confirm('Delete this grade record?')) return;
    try {
      await fetchApi(`/marks/${id}`, { method: 'DELETE' });
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Filter marks
  const filteredMarks = marks.filter((m) => {
    const matchesClass = m.class_name === filterClass;
    const matchesSubject = searchSubject ? m.subject.toLowerCase().includes(searchSubject.toLowerCase()) : true;
    return matchesClass && matchesSubject;
  });

  const activeClassStudents = students.filter((s) => s.class_name === filterClass);

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2>Gradebook & Marks Registry</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Review student transcript scoring. Enter internal and external marks.</p>
        </div>
        {!isAddingGrades && (
          <button className="btn btn-primary" onClick={handleStartGrading}>
            <Plus size={16} /> Enter Grades
          </button>
        )}
      </div>

      {!isAddingGrades && (
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '200px' }}>
            <label className="form-label">Select Class View</label>
            <select
              className="form-control"
              value={filterClass}
              onChange={(e) => setFilterClass(e.target.value)}
            >
              <option value="Grade 10-A">Grade 10-A</option>
              <option value="Grade 10-B">Grade 10-B</option>
              <option value="Grade 11-A">Grade 11-A</option>
              <option value="Grade 12-A">Grade 12-A</option>
            </select>
          </div>
          <div style={{ flex: 2, minWidth: '250px' }}>
            <label className="form-label">Search Subject</label>
            <div style={{ position: 'relative' }}>
              <Search size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="text"
                placeholder="Type subject name (e.g. Mathematics)..."
                className="form-control"
                style={{ paddingLeft: '2.5rem' }}
                value={searchSubject}
                onChange={(e) => setSearchSubject(e.target.value)}
              />
            </div>
          </div>
        </div>
      )}

      {isAddingGrades ? (
        <form onSubmit={handleSaveGrades}>
          <h3 style={{ marginBottom: '1.25rem', color: 'var(--accent-secondary)' }}>Batch Grading Sheet</h3>
          
          <div className="form-grid" style={{ marginBottom: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Subject</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. Mathematics"
                value={bulkSubject}
                onChange={(e) => setBulkSubject(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Exam Name</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. Term Final / Midterm 1"
                value={bulkExamName}
                onChange={(e) => setBulkExamName(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-grid" style={{ marginBottom: '1.5rem' }}>
            <div className="form-group">
              <label className="form-label">Exam Category</label>
              <select
                className="form-control"
                value={bulkExamType}
                onChange={(e) => setBulkExamType(e.target.value as any)}
              >
                <option value="Internal">Internal (Assignment/Midterm)</option>
                <option value="External">External (Semester Final/Board)</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Max Scaled Marks</label>
              <input
                type="number"
                className="form-control"
                value={bulkMaxMarks}
                onChange={(e) => setBulkMaxMarks(parseInt(e.target.value, 10) || 100)}
                required
              />
            </div>
          </div>

          <h4 style={{ marginBottom: '0.75rem' }}>Student Score Entry ({filterClass})</h4>
          <div className="table-container" style={{ maxHeight: '350px', overflowY: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Roll No</th>
                  <th>Student Name</th>
                  <th style={{ width: '150px' }}>Score Obtained</th>
                  <th>OutOf</th>
                </tr>
              </thead>
              <tbody>
                {activeClassStudents.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                      No students enrolled in this class. Add students first.
                    </td>
                  </tr>
                ) : (
                  activeClassStudents.map((student) => (
                    <tr key={student.id}>
                      <td>{student.roll_number}</td>
                      <td style={{ fontWeight: '600' }}>{student.name}</td>
                      <td>
                        <input
                          type="number"
                          step="0.1"
                          className="form-control"
                          style={{ padding: '0.375rem 0.75rem' }}
                          value={bulkGrades[student.id] || 0}
                          max={bulkMaxMarks}
                          min={0}
                          onChange={(e) => handleGradeChange(student.id, e.target.value)}
                          required
                        />
                      </td>
                      <td style={{ color: 'var(--text-muted)' }}>/ {bulkMaxMarks}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1.5rem' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsAddingGrades(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-success">
              Submit Grade Report
            </button>
          </div>
        </form>
      ) : (
        <div>
          {loading ? (
            <p style={{ color: 'var(--text-secondary)' }}>Loading grades...</p>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Roll No</th>
                    <th>Student Name</th>
                    <th>Subject</th>
                    <th>Exam Name</th>
                    <th>Category</th>
                    <th>Score</th>
                    <th>Percentage</th>
                    <th>Grade Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMarks.length === 0 ? (
                    <tr>
                      <td colSpan={9} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                        No grade entries found for {filterClass}. Use "Enter Grades" to log new results.
                      </td>
                    </tr>
                  ) : (
                    filteredMarks.map((mark) => {
                      const percentage = (mark.marks_obtained / mark.max_marks) * 100;
                      // Pass threshold at 40%
                      const hasPassed = percentage >= 40;
                      
                      return (
                        <tr key={mark.id}>
                          <td>{mark.roll_number}</td>
                          <td style={{ fontWeight: '600' }}>{mark.student_name}</td>
                          <td style={{ fontWeight: '500' }}>{mark.subject}</td>
                          <td>{mark.exam_name}</td>
                          <td>
                            <span style={{
                              fontSize: '0.75rem',
                              color: mark.exam_type === 'External' ? 'var(--accent-info)' : 'var(--text-secondary)'
                            }}>
                              {mark.exam_type}
                            </span>
                          </td>
                          <td style={{ fontWeight: '600' }}>
                            {mark.marks_obtained} / {mark.max_marks}
                          </td>
                          <td>{percentage.toFixed(1)}%</td>
                          <td>
                            <span className={`badge badge-${hasPassed ? 'present' : 'absent'}`}>
                              {hasPassed ? 'Pass' : 'Fail'}
                            </span>
                          </td>
                          <td>
                            <button
                              className="btn-icon-only"
                              style={{ color: 'var(--accent-danger)' }}
                              onClick={() => handleDeleteMark(mark.id)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
