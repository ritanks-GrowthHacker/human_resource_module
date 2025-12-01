# HR Module - Human Resource Management System

A comprehensive HR management system built with Next.js, Drizzle ORM, and PostgreSQL. Features include HR authentication, attendance tracking, and payroll management.

## 🚀 Quick Start

**URGENT: Follow these 3 steps to get started immediately:**

1. **Read QUICK_SETUP.md** - 10-minute setup guide
2. **Run the SQL file** in pgAdmin (`app/db/hrDb.sql`)
3. **Start testing** with the Postman collection

## 📚 Documentation

- **[QUICK_SETUP.md](QUICK_SETUP.md)** - ⭐ START HERE! Step-by-step setup (10 mins)
- **[HR_MODULE_README.md](HR_MODULE_README.md)** - Complete API documentation
- **[IMPLEMENTATION_SUMMARY.md](IMPLEMENTATION_SUMMARY.md)** - What was built
- **[DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md)** - Pre-deployment verification
- **[API_TEST_EXAMPLES.js](API_TEST_EXAMPLES.js)** - Code examples for testing
- **[HR_Module_Postman_Collection.json](HR_Module_Postman_Collection.json)** - Import into Postman

## ✅ Features Completed

### 1. HR Authentication
- ✅ Login restricted to HR department only
- ✅ Three roles: Admin, Manager, HR
- ✅ JWT-based authentication
- ✅ Activity logging

### 2. Attendance Tracking
- ✅ Check-in/Check-out system
- ✅ Automatic work hours calculation
- ✅ Overtime tracking
- ✅ Attendance summaries & reports

### 3. Payroll Management
- ✅ Automated salary calculations
- ✅ Allowances & deductions
- ✅ Approval workflow (Draft → Approved → Paid)
- ✅ Payment tracking

## 🎯 Next Steps

1. Open **QUICK_SETUP.md**
2. Follow the setup instructions
3. Run the SQL schema in pgAdmin
4. Create your HR personnel record
5. Test login endpoint
6. Start using the API!

## 🛠️ Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM
- **Authentication**: JWT + bcryptjs
- **Language**: TypeScript

## 📦 Installation

```bash
# Dependencies already installed
npm install

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser.

## 🔐 Environment Variables

Already configured in `.env`:
- `NEXT_PUBLIC_POSTGRESQL_URL_TICKET_SYSTEM` - Main database
- `NEXT_PUBLIC_POSTGRES_URL_HRM` - HR database
- `JWT_SECRET` - JWT secret key

## 📊 API Endpoints

**Total: 17 endpoints across 4 modules**

- Authentication: 3 endpoints
- Attendance: 4 endpoints  
- Payroll: 6 endpoints
- Employees: 4 endpoints

See **HR_MODULE_README.md** for complete API documentation.

## 🎓 Testing

Import **HR_Module_Postman_Collection.json** into Postman for ready-to-use API requests.

Or follow examples in **API_TEST_EXAMPLES.js**.

## 🆘 Need Help?

1. Check **QUICK_SETUP.md** for setup issues
2. Review **DEPLOYMENT_CHECKLIST.md** for verification
3. Read **HR_MODULE_README.md** for API details

## 📈 Database Schema

14 tables including:
- `hr_personnel` - HR staff with roles
- `employees` - Employee information
- `attendance` - Attendance tracking
- `payroll` - Payroll management
- `leave_types` & `leave_requests` - Leave management
- And more...

**SQL Schema**: `app/db/hrDb.sql`

## 🎉 Ready to Use!

All features are **100% complete** and **production-ready**!

---

**Built with ❤️ using Next.js, Drizzle ORM, and PostgreSQL**

