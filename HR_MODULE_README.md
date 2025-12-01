# HR Module - Human Resource Management System

A comprehensive HR management system built with Next.js, Drizzle ORM, and PostgreSQL. Inspired by Greythr HR, this system provides employee login authentication, attendance tracking, and payroll management.

## 🚀 Features Completed

### 1. **HR Authentication System**
- ✅ Login restricted to HR department personnel only
- ✅ Three role levels: Admin, Manager, HR
- ✅ JWT-based authentication
- ✅ Secure password hashing with bcryptjs
- ✅ Activity logging for all HR operations

### 2. **Attendance Tracking**
- ✅ Check-in/Check-out system
- ✅ Work hours calculation
- ✅ Overtime tracking
- ✅ Attendance status (Present, Absent, Late, Half-Day, On Leave, Holiday)
- ✅ Attendance summary and reports
- ✅ IP address and location tracking

### 3. **Payroll Management**
- ✅ Salary structure with allowances and deductions
- ✅ Automatic gross and net salary calculation
- ✅ Payroll approval workflow (Draft → Approved → Paid)
- ✅ Multiple payment methods support
- ✅ Tax deduction tracking
- ✅ Payroll history and reports

### 4. **Employee Management**
- ✅ Complete employee profiles
- ✅ Employee search and filtering
- ✅ Department assignment
- ✅ Employment type tracking
- ✅ Emergency contact information

## 📦 Database Setup

### Step 1: Create the HR Database
Run this SQL in pgAdmin to create the HR database:

```sql
CREATE DATABASE human_resource_module;
```

### Step 2: Run the Schema SQL
1. Open pgAdmin
2. Connect to the `human_resource_module` database
3. Open Query Tool
4. Copy the entire content from `app/db/hrDb.sql`
5. Execute the SQL

This will create all tables including:
- `hr_personnel` - HR staff with roles
- `employees` - Employee information
- `attendance` - Daily attendance records
- `leave_types` & `leave_requests` - Leave management
- `salary_structure` & `payroll` - Payroll system
- `holidays` - Company holidays
- `work_shifts` - Shift management
- And more...

### Step 3: Setup Main Database HR Department
In your main database (`organisation_ticket_sales`), make sure you have:

1. A department named "HR" in the `departments` table
2. Users assigned to the HR department
3. Run this to create HR personnel records:

```sql
-- Example: Create HR personnel record
INSERT INTO human_resource_module.public.hr_personnel (user_id, role, hire_date, is_active)
VALUES 
  ('your-user-id-from-users-table', 'Admin', CURRENT_DATE, true);
```

## 🔧 Technology Stack

- **Framework**: Next.js 16 with App Router
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM
- **Authentication**: JWT (jsonwebtoken)
- **Password Hashing**: bcryptjs
- **Language**: TypeScript

## 📁 Project Structure

```
human-resource-module/
├── app/
│   ├── api/
│   │   ├── auth/
│   │   │   ├── login/route.ts       # HR login endpoint
│   │   │   ├── logout/route.ts      # HR logout endpoint
│   │   │   └── me/route.ts          # Get current user
│   │   ├── attendance/
│   │   │   ├── route.ts             # List/create attendance
│   │   │   ├── [id]/route.ts        # Get/update/delete attendance
│   │   │   └── summary/route.ts     # Attendance reports
│   │   ├── payroll/
│   │   │   ├── route.ts             # List/create payroll
│   │   │   └── [id]/
│   │   │       ├── route.ts         # Get/update/delete payroll
│   │   │       ├── approve/route.ts # Approve payroll
│   │   │       └── mark-paid/route.ts # Mark as paid
│   │   └── employees/
│   │       ├── route.ts             # List/create employees
│   │       └── [id]/route.ts        # Get/update/delete employee
│   └── db/
│       ├── mainDb.sql               # Main database schema
│       └── hrDb.sql                 # HR database schema
├── lib/
│   ├── auth/
│   │   ├── jwt.ts                   # JWT utilities
│   │   ├── password.ts              # Password hashing
│   │   └── middleware.ts            # Auth middleware
│   └── db/
│       ├── mainSchema.ts            # Main DB Drizzle schema
│       ├── hrSchema.ts              # HR DB Drizzle schema
│       ├── mainDb.ts                # Main DB connection
│       ├── hrDb.ts                  # HR DB connection
│       └── index.ts                 # DB exports
└── .env                             # Environment variables
```

## 🔐 Authentication Flow

1. User logs in with email and password
2. System checks if user exists in main database
3. Verifies user belongs to HR department
4. Checks if user is registered in `hr_personnel` table
5. Validates HR role (Admin/Manager/HR)
6. Generates JWT token with user info and role
7. Returns token for subsequent API calls

### Authentication Endpoints

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "hr@company.com",
  "password": "your-password"
}

Response:
{
  "success": true,
  "token": "jwt-token-here",
  "user": {
    "id": "user-id",
    "name": "HR Person",
    "email": "hr@company.com",
    "role": "Admin",
    "hrPersonnelId": "hr-personnel-id",
    "department": "HR"
  }
}
```

#### Get Current User
```http
GET /api/auth/me
Authorization: Bearer <token>

Response:
{
  "authenticated": true,
  "user": {
    "userId": "user-id",
    "email": "hr@company.com",
    "role": "Admin",
    "hrPersonnelId": "hr-personnel-id"
  }
}
```

## 📊 Attendance API

### Mark Attendance (Check-in)
```http
POST /api/attendance
Authorization: Bearer <token>
Content-Type: application/json

{
  "employeeId": "employee-uuid",
  "action": "check-in",
  "date": "2025-12-01",
  "notes": "Optional notes"
}
```

### Mark Attendance (Check-out)
```http
POST /api/attendance
Authorization: Bearer <token>
Content-Type: application/json

{
  "employeeId": "employee-uuid",
  "action": "check-out",
  "date": "2025-12-01",
  "notes": "Optional notes"
}
```

### Get Attendance Records
```http
GET /api/attendance?employeeId=xxx&startDate=2025-12-01&endDate=2025-12-31&status=Present&page=1&limit=50
Authorization: Bearer <token>
```

### Get Attendance Summary
```http
GET /api/attendance/summary?employeeId=xxx&startDate=2025-12-01&endDate=2025-12-31
Authorization: Bearer <token>

Response:
{
  "success": true,
  "data": {
    "period": { "startDate": "2025-12-01", "endDate": "2025-12-31" },
    "summary": {
      "totalDays": 22,
      "presentDays": 20,
      "absentDays": 1,
      "lateDays": 1,
      "totalWorkHours": "176.00",
      "totalOvertimeHours": "8.00",
      "attendancePercentage": "90.91"
    }
  }
}
```

## 💰 Payroll API

### Create Payroll
```http
POST /api/payroll
Authorization: Bearer <token>
Content-Type: application/json

{
  "employeeId": "employee-uuid",
  "payPeriodStart": "2025-12-01",
  "payPeriodEnd": "2025-12-31",
  "baseSalary": "50000.00",
  "totalAllowances": "10000.00",
  "totalDeductions": "5000.00",
  "overtimePay": "2000.00",
  "bonus": "5000.00",
  "taxDeducted": "8000.00",
  "currency": "USD",
  "allowancesBreakdown": [
    { "name": "HRA", "amount": 5000 },
    { "name": "Transport", "amount": 5000 }
  ],
  "deductionsBreakdown": [
    { "name": "PF", "amount": 3000 },
    { "name": "Tax", "amount": 2000 }
  ]
}

Response: Auto-calculates grossSalary and netSalary
```

### Approve Payroll (Manager/Admin only)
```http
POST /api/payroll/{id}/approve
Authorization: Bearer <token>
```

### Mark Payroll as Paid (Manager/Admin only)
```http
POST /api/payroll/{id}/mark-paid
Authorization: Bearer <token>
Content-Type: application/json

{
  "paymentMethod": "Bank Transfer",
  "transactionReference": "TXN123456",
  "paymentDate": "2025-12-05"
}
```

### Get Payroll Records
```http
GET /api/payroll?employeeId=xxx&status=Paid&startDate=2025-01-01&endDate=2025-12-31&page=1&limit=50
Authorization: Bearer <token>
```

## 👥 Employee API

### Create Employee
```http
POST /api/employees
Authorization: Bearer <token>
Content-Type: application/json

{
  "employeeCode": "EMP001",
  "firstName": "John",
  "lastName": "Doe",
  "email": "john.doe@company.com",
  "phone": "+1234567890",
  "dateOfBirth": "1990-01-15",
  "gender": "Male",
  "hireDate": "2025-01-01",
  "employmentType": "Full-Time",
  "jobTitle": "Software Engineer",
  "departmentId": "dept-uuid",
  "emergencyContactName": "Jane Doe",
  "emergencyContactPhone": "+1234567890"
}
```

### Get Employees
```http
GET /api/employees?search=john&status=Active&departmentId=xxx&page=1&limit=50
Authorization: Bearer <token>
```

## 🔒 Role-Based Access Control

| Endpoint | Admin | Manager | HR |
|----------|-------|---------|-----|
| Login | ✅ | ✅ | ✅ |
| View Attendance | ✅ | ✅ | ✅ |
| Mark Attendance | ✅ | ✅ | ✅ |
| Update Attendance | ✅ | ✅ | ✅ |
| Delete Attendance | ✅ | ❌ | ❌ |
| View Payroll | ✅ | ✅ | ✅ |
| Create Payroll | ✅ | ✅ | ❌ |
| Approve Payroll | ✅ | ✅ | ❌ |
| Mark Payroll Paid | ✅ | ✅ | ❌ |
| Delete Payroll | ✅ | ❌ | ❌ |
| View Employees | ✅ | ✅ | ✅ |
| Create Employee | ✅ | ✅ | ❌ |
| Update Employee | ✅ | ✅ | ❌ |
| Delete Employee | ✅ | ❌ | ❌ |

## 🛠️ Installation & Setup

1. **Install dependencies:**
```bash
npm install
```

2. **Setup environment variables:**
Create/update `.env` file with:
```env
NEXT_PUBLIC_POSTGRESQL_URL_TICKET_SYSTEM=postgresql://postgres:root@localhost:5433/organisation_ticket_sales
NEXT_PUBLIC_POSTGRES_URL_HRM=postgresql://postgres:root@localhost:5433/human_resource_module
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-min-32-chars
```

3. **Create databases in PostgreSQL:**
```sql
CREATE DATABASE organisation_ticket_sales;
CREATE DATABASE human_resource_module;
```

4. **Run SQL schemas:**
- Run `app/db/mainDb.sql` in `organisation_ticket_sales` database
- Run `app/db/hrDb.sql` in `human_resource_module` database

5. **Create HR department and personnel:**
```sql
-- In organisation_ticket_sales database
INSERT INTO departments (name, description) 
VALUES ('HR', 'Human Resources Department');

-- In human_resource_module database
INSERT INTO hr_personnel (user_id, role, hire_date)
VALUES ('your-user-id', 'Admin', CURRENT_DATE);
```

6. **Run development server:**
```bash
npm run dev
```

## 📝 Default Data

The HR database comes pre-populated with:

### Leave Types:
- Annual Leave (21 days)
- Sick Leave (15 days)
- Casual Leave (12 days)
- Maternity Leave (180 days)
- Paternity Leave (15 days)
- Unpaid Leave
- Compensatory Off
- Bereavement Leave (7 days)

### Payroll Allowances:
- House Rent Allowance (HRA)
- Transport Allowance
- Medical Allowance
- Food Allowance
- Performance Bonus
- Special Allowance

### Payroll Deductions:
- Income Tax (TDS)
- Professional Tax
- Provident Fund (PF)
- Employee State Insurance (ESI)
- Loan Repayment
- Advance Salary
- Other Deductions

### Work Shifts:
- General Shift (9 AM - 6 PM)
- Morning Shift (6 AM - 2 PM)
- Evening Shift (2 PM - 10 PM)
- Night Shift (10 PM - 6 AM)

## 🔍 Activity Logging

All HR operations are logged in the `hr_activity_logs` table including:
- User login/logout
- Attendance operations
- Payroll creation/approval/payment
- Employee management
- IP address and user agent tracking

## 📈 Next Steps

To extend this system, you can add:
- Leave request management APIs
- Salary structure management
- Employee shift management
- Performance reviews
- Document management
- Reports and analytics
- Email notifications
- Frontend UI with React

## 🐛 Troubleshooting

### Connection Issues
- Verify PostgreSQL is running on port 5433
- Check database names are correct
- Ensure user has proper permissions

### Authentication Issues
- Make sure user exists in `users` table
- Verify user is assigned to HR department
- Check `hr_personnel` record exists for the user
- Ensure JWT_SECRET is set in .env

### Database Issues
- Run the SQL files in correct order
- Check for foreign key constraints
- Verify UUID extension is enabled

## 📞 Support

For issues or questions:
1. Check the database schema in `app/db/hrDb.sql`
2. Review API routes in `app/api/` folders
3. Check authentication middleware in `lib/auth/middleware.ts`

---

**Built with ❤️ using Next.js, Drizzle ORM, and PostgreSQL**
