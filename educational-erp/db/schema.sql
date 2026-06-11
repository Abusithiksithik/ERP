-- Database Schema for Educational ERP

-- Create students table
CREATE TABLE IF NOT EXISTS students (
    id SERIAL PRIMARY KEY,
    roll_number VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone VARCHAR(20) NOT NULL,
    class_name VARCHAR(50) NOT NULL,
    enrollment_date DATE DEFAULT CURRENT_DATE,
    parent_name VARCHAR(100) NOT NULL,
    parent_phone VARCHAR(20) NOT NULL,
    status VARCHAR(20) DEFAULT 'Active' CHECK (status IN ('Active', 'Suspended', 'Graduated'))
);

-- Create attendance table
CREATE TABLE IF NOT EXISTS attendance (
    id SERIAL PRIMARY KEY,
    student_id INT REFERENCES students(id) ON DELETE CASCADE,
    date DATE DEFAULT CURRENT_DATE,
    status VARCHAR(10) NOT NULL CHECK (status IN ('Present', 'Absent', 'Late')),
    source VARCHAR(20) DEFAULT 'Manual' CHECK (source IN ('Manual', 'eSSL')),
    device_id VARCHAR(50),
    check_in_time TIME,
    UNIQUE (student_id, date)
);

-- Create marks table
CREATE TABLE IF NOT EXISTS marks (
    id SERIAL PRIMARY KEY,
    student_id INT REFERENCES students(id) ON DELETE CASCADE,
    subject VARCHAR(100) NOT NULL,
    exam_type VARCHAR(20) NOT NULL CHECK (exam_type IN ('Internal', 'External')),
    exam_name VARCHAR(100) NOT NULL, -- e.g., 'Midterm 1', 'Final Exam'
    marks_obtained DECIMAL(5,2) NOT NULL,
    max_marks DECIMAL(5,2) NOT NULL,
    grading_date DATE DEFAULT CURRENT_DATE,
    CONSTRAINT chk_marks CHECK (marks_obtained >= 0 AND marks_obtained <= max_marks)
);

-- Create fees table
CREATE TABLE IF NOT EXISTS fees (
    id SERIAL PRIMARY KEY,
    student_id INT REFERENCES students(id) ON DELETE CASCADE,
    amount_due DECIMAL(10,2) NOT NULL,
    amount_paid DECIMAL(10,2) DEFAULT 0.00,
    due_date DATE NOT NULL,
    status VARCHAR(20) DEFAULT 'Unpaid' CHECK (status IN ('Paid', 'Unpaid', 'Partial')),
    last_payment_date DATE
);

-- Create expenses table
CREATE TABLE IF NOT EXISTS expenses (
    id SERIAL PRIMARY KEY,
    title VARCHAR(100) NOT NULL,
    category VARCHAR(50) NOT NULL CHECK (category IN ('Salary', 'Rent', 'Utilities', 'Maintenance', 'Other')),
    amount DECIMAL(10,2) NOT NULL,
    expense_date DATE DEFAULT CURRENT_DATE,
    description TEXT
);

-- Seed Data for initial visual demonstration
INSERT INTO students (roll_number, name, email, phone, class_name, enrollment_date, parent_name, parent_phone, status) VALUES
('S1001', 'Aarav Sharma', 'aarav.sharma@school.edu', '9876543210', 'Grade 10-A', '2025-06-01', 'Rajesh Sharma', '9876543211', 'Active'),
('S1002', 'Diya Patel', 'diya.patel@school.edu', '9876543220', 'Grade 10-A', '2025-06-01', 'Amit Patel', '9876543221', 'Active'),
('S1003', 'Kabir Singh', 'kabir.singh@school.edu', '9876543230', 'Grade 10-B', '2025-06-02', 'Harpreet Singh', '9876543231', 'Active'),
('S1004', 'Ananya Iyer', 'ananya.iyer@school.edu', '9876543240', 'Grade 10-B', '2025-06-02', 'Venkat Iyer', '9876543241', 'Active'),
('S1005', 'Rohan Verma', 'rohan.verma@school.edu', '9876543250', 'Grade 11-A', '2025-06-05', 'Sanjay Verma', '9876543251', 'Active')
ON CONFLICT (roll_number) DO NOTHING;

-- Seed Attendance for past 3 days (June 8, 9, 10, 2026)
INSERT INTO attendance (student_id, date, status, source, device_id, check_in_time) VALUES
(1, '2026-06-08', 'Present', 'eSSL', 'DEV_MAIN_01', '08:45:00'),
(2, '2026-06-08', 'Present', 'eSSL', 'DEV_MAIN_01', '08:42:00'),
(3, '2026-06-08', 'Absent', 'Manual', NULL, NULL),
(4, '2026-06-08', 'Present', 'Manual', NULL, '09:05:00'),
(5, '2026-06-08', 'Present', 'eSSL', 'DEV_MAIN_02', '08:50:00'),

(1, '2026-06-09', 'Present', 'eSSL', 'DEV_MAIN_01', '08:44:00'),
(2, '2026-06-09', 'Present', 'eSSL', 'DEV_MAIN_01', '08:41:00'),
(3, '2026-06-09', 'Present', 'Manual', NULL, '08:58:00'),
(4, '2026-06-09', 'Late', 'Manual', NULL, '09:15:00'),
(5, '2026-06-09', 'Present', 'eSSL', 'DEV_MAIN_02', '08:52:00'),

(1, '2026-06-10', 'Present', 'eSSL', 'DEV_MAIN_01', '08:46:00'),
(2, '2026-06-10', 'Present', 'eSSL', 'DEV_MAIN_01', '08:40:00'),
(3, '2026-06-10', 'Present', 'Manual', NULL, '08:59:00'),
(4, '2026-06-10', 'Present', 'Manual', NULL, '08:55:00'),
(5, '2026-06-10', 'Absent', 'Manual', NULL, NULL)
ON CONFLICT (student_id, date) DO NOTHING;

-- Seed Marks
INSERT INTO marks (student_id, subject, exam_type, exam_name, marks_obtained, max_marks, grading_date) VALUES
(1, 'Mathematics', 'Internal', 'Unit Test 1', 22.5, 25, '2026-05-15'),
(1, 'Mathematics', 'External', 'Semester Final', 88.0, 100, '2026-06-05'),
(2, 'Mathematics', 'Internal', 'Unit Test 1', 19.0, 25, '2026-05-15'),
(2, 'Mathematics', 'External', 'Semester Final', 74.0, 100, '2026-06-05'),
(3, 'Science', 'Internal', 'Unit Test 1', 24.0, 25, '2026-05-16'),
(3, 'Science', 'External', 'Semester Final', 92.5, 100, '2026-06-06'),
(4, 'Science', 'Internal', 'Unit Test 1', 15.5, 25, '2026-05-16'),
(4, 'Science', 'External', 'Semester Final', 62.0, 100, '2026-06-06'),
(5, 'English', 'Internal', 'Unit Test 1', 21.0, 25, '2026-05-14'),
(5, 'English', 'External', 'Semester Final', 85.0, 100, '2026-06-04');

-- Seed Fees
INSERT INTO fees (student_id, amount_due, amount_paid, due_date, status, last_payment_date) VALUES
(1, 1500.00, 1500.00, '2026-06-15', 'Paid', '2026-06-05'),
(2, 1500.00, 1000.00, '2026-06-15', 'Partial', '2026-06-06'),
(3, 1200.00, 0.00, '2026-06-15', 'Unpaid', NULL),
(4, 1200.00, 1200.00, '2026-06-15', 'Paid', '2026-06-07'),
(5, 1800.00, 0.00, '2026-06-15', 'Unpaid', NULL);

-- Seed Operational Expenses
INSERT INTO expenses (title, category, amount, expense_date, description) VALUES
('Staff Salaries - June', 'Salary', 3500.00, '2026-06-05', 'Salaries for teaching and admin staff'),
('School Building Rent', 'Rent', 1200.00, '2026-06-01', 'Monthly rent for school premises'),
('Electric & Water Utility', 'Utilities', 450.00, '2026-06-08', 'Electricity bill and water supply charges'),
('IT Lab Maintenance', 'Maintenance', 300.00, '2026-06-09', 'Servicing computers and network router replacement'),
('Stationery & Chalks', 'Other', 150.00, '2026-06-02', 'Chalks, whiteboard markers, registry books');
