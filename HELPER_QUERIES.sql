-- =====================================================
-- HELPER QUERIES FOR HR MODULE SETUP
-- Copy and paste these queries in pgAdmin as needed
-- =====================================================

-- =====================================================
-- STEP 1: CHECK IF HR DEPARTMENT EXISTS
-- =====================================================
-- Run in: organisation_ticket_sales database
SELECT * FROM departments WHERE name = 'HR';

-- If not found, create it:
INSERT INTO departments (name, description, color_code, is_active) 
VALUES ('HR', 'Human Resources Department', '#10b981', true)
RETURNING *;

-- =====================================================
-- STEP 2: FIND YOUR USER ID
-- =====================================================
-- Run in: organisation_ticket_sales database
-- Replace with your actual email
SELECT id, name, email, department_id 
FROM users 
WHERE email = 'your-email@company.com';

-- =====================================================
-- STEP 3: GET HR DEPARTMENT ID
-- =====================================================
-- Run in: organisation_ticket_sales database
SELECT id, name FROM departments WHERE name = 'HR';

-- =====================================================
-- STEP 4: ASSIGN USER TO HR DEPARTMENT
-- =====================================================
-- Run in: organisation_ticket_sales database
-- Replace 'your-user-id' and 'hr-department-id' with actual IDs
UPDATE users 
SET department_id = 'hr-department-id' 
WHERE id = 'your-user-id'
RETURNING id, name, email, department_id;

-- =====================================================
-- STEP 5: CREATE HR PERSONNEL RECORD
-- =====================================================
-- Run in: human_resource_module database
-- Replace 'your-user-id' with your actual user ID
INSERT INTO hr_personnel (user_id, role, hire_date, is_active)
VALUES ('your-user-id', 'Admin', CURRENT_DATE, true)
RETURNING *;

-- =====================================================
-- STEP 6: VERIFY HR PERSONNEL SETUP
-- =====================================================
-- Run in: human_resource_module database
SELECT * FROM hr_personnel WHERE user_id = 'your-user-id';

-- =====================================================
-- VERIFICATION QUERIES
-- =====================================================

-- Check all HR personnel
-- Run in: human_resource_module database
SELECT hp.*, u.name, u.email 
FROM hr_personnel hp
LEFT JOIN (SELECT id, name, email FROM public.users) u ON hp.user_id = u.id;

-- Check leave types (should have 8 default types)
-- Run in: human_resource_module database
SELECT * FROM leave_types ORDER BY name;

-- Check payroll allowances (should have 6 default)
-- Run in: human_resource_module database
SELECT * FROM payroll_allowances ORDER BY name;

-- Check payroll deductions (should have 7 default)
-- Run in: human_resource_module database
SELECT * FROM payroll_deductions ORDER BY name;

-- Check work shifts (should have 4 default)
-- Run in: human_resource_module database
SELECT * FROM work_shifts ORDER BY name;

-- =====================================================
-- SAMPLE DATA - CREATE TEST EMPLOYEE
-- =====================================================
-- Run in: human_resource_module database
-- Replace 'your-hr-personnel-id' with your actual HR personnel ID
INSERT INTO employees (
    employee_code, first_name, last_name, email, phone,
    date_of_birth, gender, hire_date, employment_type, job_title,
    status, created_by
)
VALUES (
    'EMP001',
    'John',
    'Doe',
    'john.doe@company.com',
    '+1234567890',
    '1990-01-15',
    'Male',
    '2025-01-01',
    'Full-Time',
    'Software Engineer',
    'Active',
    'your-hr-personnel-id'
)
RETURNING *;

-- =====================================================
-- TROUBLESHOOTING QUERIES
-- =====================================================

-- Find all users in HR department
-- Run in: organisation_ticket_sales database
SELECT u.id, u.name, u.email, d.name as department
FROM users u
JOIN departments d ON u.department_id = d.id
WHERE d.name = 'HR';

-- Check if user exists in both databases
-- Run in: organisation_ticket_sales database
SELECT id, name, email FROM users WHERE email = 'your-email@company.com';
-- Then check:
-- Run in: human_resource_module database
SELECT * FROM hr_personnel WHERE user_id = 'user-id-from-above';

-- Count records in HR database
-- Run in: human_resource_module database
SELECT 
    (SELECT COUNT(*) FROM hr_personnel) as hr_personnel_count,
    (SELECT COUNT(*) FROM employees) as employees_count,
    (SELECT COUNT(*) FROM attendance) as attendance_count,
    (SELECT COUNT(*) FROM payroll) as payroll_count,
    (SELECT COUNT(*) FROM leave_types) as leave_types_count,
    (SELECT COUNT(*) FROM payroll_allowances) as allowances_count,
    (SELECT COUNT(*) FROM payroll_deductions) as deductions_count,
    (SELECT COUNT(*) FROM work_shifts) as shifts_count;

-- View recent activity logs
-- Run in: human_resource_module database
SELECT 
    hal.*,
    hp.role as hr_role
FROM hr_activity_logs hal
JOIN hr_personnel hp ON hal.hr_personnel_id = hp.id
ORDER BY hal.created_at DESC
LIMIT 20;

-- =====================================================
-- CLEANUP QUERIES (USE WITH CAUTION!)
-- =====================================================

-- Delete all attendance records for an employee
-- Run in: human_resource_module database
-- DELETE FROM attendance WHERE employee_id = 'employee-id';

-- Delete all payroll records for an employee
-- Run in: human_resource_module database
-- DELETE FROM payroll WHERE employee_id = 'employee-id';

-- Delete an employee (cascades to attendance and payroll)
-- Run in: human_resource_module database
-- DELETE FROM employees WHERE id = 'employee-id';

-- Remove HR personnel access
-- Run in: human_resource_module database
-- DELETE FROM hr_personnel WHERE user_id = 'user-id';

-- =====================================================
-- USEFUL REPORTS
-- =====================================================

-- Monthly attendance summary
-- Run in: human_resource_module database
SELECT 
    e.employee_code,
    e.first_name || ' ' || e.last_name as employee_name,
    COUNT(*) as total_days,
    SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) as present_days,
    SUM(CASE WHEN a.status = 'Absent' THEN 1 ELSE 0 END) as absent_days,
    ROUND(SUM(CAST(a.work_hours AS NUMERIC)), 2) as total_hours
FROM attendance a
JOIN employees e ON a.employee_id = e.id
WHERE a.date >= DATE_TRUNC('month', CURRENT_DATE)
GROUP BY e.employee_code, e.first_name, e.last_name
ORDER BY e.employee_code;

-- Pending payroll approvals
-- Run in: human_resource_module database
SELECT 
    p.*,
    e.employee_code,
    e.first_name || ' ' || e.last_name as employee_name
FROM payroll p
JOIN employees e ON p.employee_id = e.id
WHERE p.status = 'Pending'
ORDER BY p.created_at DESC;

-- Employee leave balance
-- Run in: human_resource_module database
SELECT 
    e.employee_code,
    e.first_name || ' ' || e.last_name as employee_name,
    lt.name as leave_type,
    lb.total_allocated,
    lb.total_used,
    (lb.total_allocated - lb.total_used) as remaining
FROM leave_balance lb
JOIN employees e ON lb.employee_id = e.id
JOIN leave_types lt ON lb.leave_type_id = lt.id
WHERE lb.year = EXTRACT(YEAR FROM CURRENT_DATE)
ORDER BY e.employee_code, lt.name;

-- =====================================================
-- END OF HELPER QUERIES
-- =====================================================
