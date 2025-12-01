# Human Resource Management System - Complete Documentation

## 📋 Table of Contents
1. [System Overview](#system-overview)
2. [Architecture & Database Design](#architecture--database-design)
3. [Core Features](#core-features)
4. [User Roles & Permissions](#user-roles--permissions)
5. [Integration with Main Application](#integration-with-main-application)
6. [Feature Documentation](#feature-documentation)
7. [API Endpoints](#api-endpoints)
8. [Environment Configuration](#environment-configuration)
9. [Deployment Guide](#deployment-guide)

---

## 🎯 System Overview

The **HR Management System** is a comprehensive employee management platform built with **Next.js 16**, **PostgreSQL**, and **Drizzle ORM**. It seamlessly integrates with the main application to provide a unified experience for both HR administrators and employees.

### Key Highlights
- **Dual Database Architecture**: Separate databases for main app users and HR-specific data
- **Role-Based Access Control**: Admin, Manager, HR, and Employee roles
- **Real-time Attendance Tracking**: Web-based check-in/check-out system
- **Comprehensive Leave Management**: Annual leave, earned leave, sick leave, and more
- **Automated Payroll Processing**: Monthly payroll generation with allowances and deductions
- **Modern UI/UX**: Gradient-based design with toast notifications and modal popups

---

## 🏗️ Architecture & Database Design

### Database Structure

#### **Main Database** (`main_db`)
Stores core application data:
- **users**: Employee accounts, profiles, authentication
- **departments**: Organizational departments
- **organizations**: Company information and branding
- **global_roles**: System-wide role definitions
- **user_department_roles**: Role assignments per department

#### **HR Database** (`hr_db`)
Stores HR-specific data:
- **hr_personnel**: HR staff with special permissions
- **employees**: Extended employee information (hire dates, emergency contacts)
- **attendance**: Daily check-in/check-out records
- **leave_types**: Leave categories (Annual, Sick, Casual, etc.)
- **leave_requests**: Employee leave applications
- **leave_balance**: Leave quota tracking per employee
- **payroll**: Monthly salary records
- **salary_structure**: Employee compensation details
- **hr_activity_logs**: Audit trail for HR operations

### Technology Stack
- **Frontend**: Next.js 16 with App Router, TypeScript, Tailwind CSS 4
- **Backend**: Next.js API Routes with middleware authentication
- **Database**: PostgreSQL with Drizzle ORM
- **State Management**: Zustand (auth, toast notifications)
- **Authentication**: JWT tokens with role-based middleware
- **Email**: Nodemailer for leave notifications

---

## ✨ Core Features

### 1. **Attendance Management**
Employees can mark their attendance directly from the web dashboard without any external hardware.

**Features:**
- ✅ One-click check-in/check-out
- ✅ Automatic work hours calculation
- ✅ IP address and location tracking
- ✅ Real-time attendance dashboard with stats
- ✅ Status indicators (Present, Absent, Late, Half-Day, On Leave)
- ✅ Date-range filtering and search
- ✅ Prevents duplicate check-ins for the same day

**How It Works:**
1. Employee logs into the main application
2. Navigates to **Dashboard → Attendance**
3. Clicks **"Check In"** button (timestamp automatically recorded)
4. System creates attendance record with status "Present"
5. At end of day, employee clicks **"Check Out"**
6. System calculates work hours and updates record

**Data Captured:**
- Employee ID (linked to main database users)
- Date and time (check-in/check-out)
- IP address (for security/verification)
- Location (office/remote)
- Work hours (auto-calculated)
- Status (Present, Late, etc.)

---

### 2. **Leave Management System**

A comprehensive leave management solution with configurable quotas and automated accrual.

**Leave Types Available:**
- 🟢 **Annual Leave** - Paid vacation (default: 30 days/year)
- 🔴 **Sick Leave** - Medical leave (15 days/year)
- 🔵 **Casual Leave** - Short-term personal leave (12 days/year)
- 🟣 **Earned Leave** - Accrued monthly (1.5 days/month)
- 🩷 **Maternity Leave** - 180 days
- 🟪 **Paternity Leave** - 15 days
- ⚫ **Bereavement Leave** - 7 days
- ⚪ **Unpaid Leave** - Configurable

**Admin Features:**
- **Assign Annual Leave**: Bulk assign annual quota to all employees (Jan 1st or manually)
- **Accrue Earned Leave**: Monthly accrual of earned leave (automated)
- **Review Leave Requests**: Approve/reject with comments
- **Edit Leave Balances**: Manually adjust employee leave quotas
- **View Leave Reports**: Employee-wise leave history and balances

**Employee Features:**
- **Apply for Leave**: Select type, dates, and provide reason
- **View Leave Balance**: Real-time tracking of allocated/used/available leaves
- **Leave History**: Past leave requests with status and review comments
- **Email Notifications**: Automatic emails on leave approval/rejection

**Configuration (via `.env`):**
```bash
ANNUAL_LEAVE_QUOTA=30
ENABLE_EARNED_LEAVE=true
EARNED_LEAVE_PER_MONTH=1.5
```

**Leave Balance Calculation:**
- **Total Allocated**: Admin-assigned quota for the year
- **Total Used**: Sum of approved leave days
- **Total Available**: `Total Allocated - Total Used` (calculated in real-time)

---

### 3. **Payroll Management**

Automated payroll processing with support for allowances, deductions, and tax calculations.

**Features:**
- 📊 Monthly payroll generation
- 💰 Base salary with allowances (HRA, Transport, Medical, etc.)
- 📉 Deductions (Tax, PF, ESI, Loan repayments)
- 🧮 Automatic gross/net salary calculation
- ✅ Approval workflow (Draft → Pending → Approved → Paid)
- 📧 Payslip generation (future enhancement)

**Payroll Components:**
- **Base Salary**: Monthly/annual fixed salary
- **Allowances**: HRA, Transport, Food, Performance Bonus, Special Allowance
- **Deductions**: Income Tax, Professional Tax, PF, ESI, Loans, Advances
- **Calculations**:
  - `Gross Salary = Base Salary + Total Allowances + Overtime + Bonus`
  - `Net Salary = Gross Salary - Total Deductions - Tax`

**Admin Actions:**
- Generate yearly payroll for all employees
- Review and approve pending payrolls
- Mark as paid with transaction reference
- View payroll history and reports

---

### 4. **Employee Management**

Centralized employee data management with profile editing and role assignments.

**Features:**
- 👤 Complete employee profiles (name, email, phone, DOB, address)
- 🏢 Department and job title management
- 📅 Hire date and termination date tracking
- 📸 Profile image support
- 🚨 Emergency contact information
- 📊 Employment type (Full-Time, Part-Time, Contract, Intern)
- 🔐 Role-based access control

**Employee Details Page:**
- Editable hire date and termination date (Admin only)
- Quick access to leave records
- Quick access to payroll history
- Activity timeline (future enhancement)

---

### 5. **Dashboard & Analytics**

Real-time insights and statistics for HR and employees.

**Admin Dashboard:**
- 📈 Total employees count
- ✅ Present employees today
- ❌ Absent employees today
- ⏰ Late arrivals count
- 🏖️ Employees on leave
- 🔔 Pending leave requests (badge notification)

**Employee Dashboard:**
- ✅ Quick check-in/check-out
- 📊 Personal attendance summary
- 🏖️ Leave balance overview
- 💰 Latest payroll information

---

## 👥 User Roles & Permissions

### **Admin**
- Full system access
- Manage all employees
- Assign/accrue leave balances
- Generate and approve payroll
- Review and approve/reject leave requests
- Edit employee details
- Access all reports and analytics

### **Manager**
- View team members
- Review leave requests for team
- View team attendance
- Limited payroll access

### **HR**
- Manage employee records
- Process attendance
- Manage leave requests
- Generate payroll
- Limited admin capabilities

### **Employee**
- Mark own attendance (check-in/check-out)
- Apply for leave
- View own leave balance and history
- View own payroll records
- Update personal profile (limited fields)

---

## 🔗 Integration with Main Application

### Authentication Flow

1. **User Login** (Main App)
   - User authenticates via `/api/auth/login`
   - JWT token generated with user ID, role, department
   - Token stored in HTTP-only cookie

2. **Access HR Module**
   - User navigates to `/dashboard/*` routes
   - `withAuth` middleware validates JWT token
   - User data attached to request object
   - Role-based access control applied

3. **Data Synchronization**
   - Employee ID in `hr_db.attendance` links to `main_db.users.id`
   - Employee email used for cross-database lookups
   - Dual-database queries fetch complete employee information

### Database Relationships

```
main_db.users.id  ←→  hr_db.employees.id (via email matching)
                  ←→  hr_db.attendance.employee_id
                  ←→  hr_db.leave_requests.employee_id
                  ←→  hr_db.payroll.employee_id
```

### API Integration Points

**Attendance Check-In Flow:**
```typescript
1. Frontend: User clicks "Check In" button
2. API: /api/attendance (POST)
   - Fetches employee from /api/hr-employees (by user email)
   - Creates attendance record in hr_db
   - Links to main_db.users.id
3. Frontend: Refreshes attendance list
4. API: /api/attendance (GET)
   - Joins hr_db.attendance with main_db.users
   - Returns combined employee + attendance data
```

**Leave Request Flow:**
```typescript
1. Frontend: Employee submits leave request
2. API: /api/leave-requests (POST)
   - Creates request in hr_db
   - Sends email notification to manager
3. Admin: Reviews request in leave dashboard
4. API: /api/leave-requests/review (POST)
   - Updates status (Approved/Rejected)
   - Updates leave_balance.total_used
   - Sends email to employee
```

---

## 📚 Feature Documentation

### Attendance Module

**Route:** `/dashboard/attendance`

**UI Components:**
- Header with organization logo and name
- Stats cards (Total Present, Absent, Late, On Leave)
- Date filter and status filter
- Check-in button (one-click)
- Attendance table with employee names, times, work hours, status

**API Endpoints:**
- `POST /api/attendance` - Mark check-in/check-out
- `GET /api/attendance?startDate=X&endDate=Y` - Fetch records

**Business Logic:**
- Prevents duplicate check-ins for same date
- Automatically calculates work hours on check-out
- Status auto-set to "Present" on check-in
- Supports filtering by date range and status

---

### Leave Module

**Routes:**
- `/dashboard/leave` - Leave dashboard (Admin)
- `/leave-details/[id]` - Employee leave details modal

**UI Components:**
- Employee cards with leave balance summary
- Modal popup for detailed leave records
- Leave balance cards with colorful gradients
- Leave history table
- Admin action buttons (Assign Annual, Accrue Earned)

**API Endpoints:**
- `POST /api/leave-balance/assign-annual` - Bulk assign annual leave
- `POST /api/leave-balance/accrue-earned` - Monthly earned leave accrual
- `PUT /api/leave-balance/[id]` - Edit individual balance
- `GET /api/leave-balance?employeeId=X` - Fetch balances
- `POST /api/leave-requests` - Submit leave request
- `POST /api/leave-requests/review` - Approve/reject

**Business Logic:**
- Annual leave quota read from `.env`
- Earned leave accrued monthly based on config
- Total available = allocated - used (real-time calculation)
- Email notifications on request submission and review

---

### Payroll Module

**Route:** `/dashboard/payroll`

**UI Components:**
- Payroll table with employee, period, amounts, status
- Filter by status (Draft, Pending, Approved, Paid)
- Action buttons (Approve, Mark as Paid, View Details)
- Generate yearly payroll button

**API Endpoints:**
- `POST /api/payroll/generate-yearly` - Generate annual payroll
- `POST /api/payroll/approve` - Bulk approve payrolls
- `POST /api/payroll/[id]/approve` - Approve single payroll
- `POST /api/payroll/[id]/mark-paid` - Mark as paid
- `GET /api/payroll?employeeId=X` - Fetch payroll records

**Business Logic:**
- Gross = Base + Allowances + Overtime + Bonus
- Net = Gross - Deductions - Tax
- Status workflow: Draft → Pending → Approved → Paid
- Prevent duplicate payroll for same period

---

### Employee Module

**Routes:**
- `/dashboard/employees` - Employee list
- `/dashboard/employee/details/[id]` - Employee profile

**UI Components:**
- Employee cards with search and filter
- Employee details page with editable dates
- Profile information display
- Quick links to leave and payroll

**API Endpoints:**
- `GET /api/hr-employees` - Fetch all employees
- `GET /api/hr-employees/[id]` - Fetch single employee
- `PUT /api/hr-employees/[id]` - Update employee (hire/termination dates)

**Business Logic:**
- Data fetched from main_db.users
- HR data (hire/termination dates) from hr_db.employees
- Email used as cross-database link
- Admin can edit hire and termination dates

---

## 🔌 API Endpoints

### Authentication
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/login` | User login | Public |
| POST | `/api/auth/logout` | User logout | Required |
| GET | `/api/auth/me` | Get current user | Required |

### Attendance
| Method | Endpoint | Description | Auth | Role |
|--------|----------|-------------|------|------|
| GET | `/api/attendance` | Fetch attendance records | Required | All |
| POST | `/api/attendance` | Mark check-in/check-out | Required | All |

### Leave Management
| Method | Endpoint | Description | Auth | Role |
|--------|----------|-------------|------|------|
| GET | `/api/leave-requests` | Fetch leave requests | Required | All |
| POST | `/api/leave-requests` | Submit leave request | Required | All |
| POST | `/api/leave-requests/review` | Approve/reject leave | Required | Admin/Manager |
| GET | `/api/leave-balance` | Fetch leave balances | Required | All |
| PUT | `/api/leave-balance/[id]` | Update leave balance | Required | Admin |
| POST | `/api/leave-balance/assign-annual` | Assign annual leave | Required | Admin |
| POST | `/api/leave-balance/accrue-earned` | Accrue earned leave | Required | Admin |

### Payroll
| Method | Endpoint | Description | Auth | Role |
|--------|----------|-------------|------|------|
| GET | `/api/payroll` | Fetch payroll records | Required | All |
| POST | `/api/payroll/generate-yearly` | Generate yearly payroll | Required | Admin |
| POST | `/api/payroll/approve` | Bulk approve payrolls | Required | Admin |
| POST | `/api/payroll/[id]/approve` | Approve single payroll | Required | Admin |
| POST | `/api/payroll/[id]/mark-paid` | Mark payroll as paid | Required | Admin |

### Employees
| Method | Endpoint | Description | Auth | Role |
|--------|----------|-------------|------|------|
| GET | `/api/hr-employees` | Fetch all employees | Required | All |
| GET | `/api/hr-employees/[id]` | Fetch employee by ID | Required | All |
| PUT | `/api/hr-employees/[id]` | Update employee | Required | Admin |

### Departments
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/departments` | Fetch departments | Required |

### Organization
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/organization/logo` | Fetch org logo/name | Required |

---

## ⚙️ Environment Configuration

Create a `.env` file in the root directory:

```bash
# Database Configuration
MAIN_DATABASE_URL=postgresql://user:password@localhost:5432/main_db
HR_DATABASE_URL=postgresql://user:password@localhost:5432/hr_db

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-min-32-characters

# Email Configuration (Nodemailer)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-specific-password
EMAIL_FROM=HR System <hr@company.com>

# Leave Configuration
ANNUAL_LEAVE_QUOTA=30
ENABLE_EARNED_LEAVE=true
EARNED_LEAVE_PER_MONTH=1.5

# App Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3002
```

---

## 🚀 Deployment Guide

### Prerequisites
- Node.js 18+ and npm
- PostgreSQL 14+
- Git

### Setup Steps

1. **Clone Repository**
```bash
git clone <repository-url>
cd human-resource-module
```

2. **Install Dependencies**
```bash
npm install
```

3. **Database Setup**
```bash
# Create databases
psql -U postgres -c "CREATE DATABASE main_db;"
psql -U postgres -c "CREATE DATABASE hr_db;"

# Run migrations
psql -U postgres -d main_db -f app/db/mainDb.sql
psql -U postgres -d hr_db -f app/db/hrDb.sql
```

4. **Configure Environment**
```bash
cp .env.example .env
# Edit .env with your database credentials
```

5. **Run Development Server**
```bash
npm run dev
```

6. **Access Application**
```
http://localhost:3002
```

### Production Deployment

**Vercel Deployment:**
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

**Environment Variables (Vercel):**
- Add all `.env` variables in Vercel dashboard
- Ensure PostgreSQL is accessible from Vercel servers
- Use connection pooling (PgBouncer) for better performance

---

## 📊 Database Schema Highlights

### Main Database Tables
- **users**: Core user accounts (id, name, email, role, department)
- **departments**: Organizational structure
- **organizations**: Company branding

### HR Database Tables
- **employees**: Extended employee data (hire_date, termination_date, emergency_contact)
- **attendance**: Daily records (check_in_time, check_out_time, work_hours, status)
- **leave_requests**: Applications (start_date, end_date, reason, status, reviewed_by)
- **leave_balance**: Quotas (total_allocated, total_used, year, leave_type_id)
- **payroll**: Salary records (base_salary, gross_salary, net_salary, allowances, deductions)

### Key Relationships
- `attendance.employee_id` → `employees.id` (CASCADE DELETE)
- `leave_requests.employee_id` → `employees.id` (CASCADE DELETE)
- `payroll.employee_id` → `employees.id` (CASCADE DELETE)
- `leave_balance.employee_id` → `employees.id` (CASCADE DELETE)

---

## 🎨 UI/UX Features

### Design System
- **Color Scheme**: Gradient-based with primary colors (Indigo, Purple, Green, Red)
- **Typography**: Modern sans-serif with proper hierarchy
- **Components**: Reusable cards, modals, toast notifications
- **Animations**: Smooth transitions, hover effects, slide-in toasts
- **Responsive**: Mobile-first design with Tailwind CSS

### Custom Components
1. **Toast Notifications**: Custom toast system replacing browser alerts
2. **Portal Modals**: Clean iframe-based modals for leave details
3. **Gradient Cards**: Colorful leave balance cards
4. **Badge Notifications**: Real-time pending count in sidebar
5. **Loading States**: Elegant spinners with gradient animations

---

## 🔒 Security Features

- ✅ JWT-based authentication with HTTP-only cookies
- ✅ Role-based access control (Admin, Manager, HR, Employee)
- ✅ SQL injection prevention via Drizzle ORM
- ✅ IP address tracking for attendance
- ✅ Activity logs for HR operations
- ✅ Password hashing (bcrypt)
- ✅ CORS configuration
- ✅ Environment variable protection

---

## 📈 Future Enhancements

- [ ] Biometric attendance integration
- [ ] Advanced reporting and analytics
- [ ] Performance review module
- [ ] Training and development tracking
- [ ] Document management system
- [ ] Mobile app (React Native)
- [ ] Real-time notifications (WebSockets)
- [ ] Export reports (PDF, Excel)
- [ ] Employee self-service portal
- [ ] Integration with accounting software

---

## 📞 Support & Maintenance

For technical support or feature requests, contact the development team or refer to the project repository.

**Last Updated:** December 2, 2025
**Version:** 1.0.0
**License:** Proprietary

---

## 🙏 Acknowledgments

Built with modern technologies:
- Next.js 16 with Turbopack
- PostgreSQL with Drizzle ORM
- Tailwind CSS 4
- TypeScript
- Nodemailer for email notifications
- Zustand for state management

---

**End of Documentation**
