# Quick Setup Guide for HR Module

## 🚀 URGENT: Follow these steps in order

### Step 1: Create the HR Database (2 minutes)

1. Open pgAdmin
2. Right-click on "Databases" → Create → Database
3. Database name: `human_resource_module`
4. Click "Save"

### Step 2: Run the HR Database Schema (3 minutes)

1. In pgAdmin, select the `human_resource_module` database
2. Click Tools → Query Tool (or press F5)
3. Open the file: `app/db/hrDb.sql`
4. Copy ALL the content from that file
5. Paste it into the Query Tool
6. Click Execute (▶️ button) or press F5
7. Wait for "Query returned successfully" message

### Step 3: Setup HR Department in Main Database (2 minutes)

1. Switch to your `organisation_ticket_sales` database in pgAdmin
2. Open Query Tool
3. Run this query to check if HR department exists:

```sql
SELECT * FROM departments WHERE name = 'HR';
```

4. If it doesn't exist, create it:

```sql
INSERT INTO departments (name, description, color_code) 
VALUES ('HR', 'Human Resources Department', '#10b981');
```

### Step 4: Create HR Personnel Record (3 minutes)

You need to link your user account to the HR system:

1. First, get your user ID from the users table:

```sql
-- Replace 'your-email@company.com' with your actual email
SELECT id, name, email, department_id FROM users WHERE email = 'your-email@company.com';
```

2. Get the HR department ID:

```sql
SELECT id FROM departments WHERE name = 'HR';
```

3. Update your user to be in HR department (if not already):

```sql
-- Replace 'your-user-id' and 'hr-department-id' with actual IDs from above queries
UPDATE users 
SET department_id = 'hr-department-id' 
WHERE id = 'your-user-id';
```

4. Create HR personnel record in the HR database:

```sql
-- Switch to human_resource_module database in pgAdmin
-- Replace 'your-user-id' with your actual user ID
INSERT INTO hr_personnel (user_id, role, hire_date, is_active)
VALUES ('your-user-id', 'Admin', CURRENT_DATE, true);
```

### Step 5: Test the Setup (1 minute)

1. Start the dev server if not running:
```bash
npm run dev
```

2. Test login API using any REST client (Postman, Thunder Client, or curl):

```bash
# Using curl (Git Bash or WSL)
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "your-email@company.com",
    "password": "your-password"
  }'
```

OR using PowerShell:
```powershell
$body = @{
    email = "your-email@company.com"
    password = "your-password"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3000/api/auth/login" -Method POST -Body $body -ContentType "application/json"
```

3. If successful, you'll get a response with a JWT token!

## ✅ Verification Checklist

- [ ] Database `human_resource_module` created
- [ ] All tables created successfully (14 tables)
- [ ] HR department exists in main database
- [ ] User assigned to HR department
- [ ] HR personnel record created
- [ ] Login API returns JWT token
- [ ] JWT_SECRET added to .env file

## 📋 What You Can Do Now

### Test Attendance Tracking:

1. Create an employee first (or use existing employee ID from employees table)
2. Mark check-in:
```bash
# Get the token from login response above
curl -X POST http://localhost:3000/api/attendance \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "employeeId": "employee-uuid",
    "action": "check-in",
    "date": "2025-12-01"
  }'
```

3. Mark check-out:
```bash
curl -X POST http://localhost:3000/api/attendance \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "employeeId": "employee-uuid",
    "action": "check-out",
    "date": "2025-12-01"
  }'
```

### Test Payroll Management:

```bash
curl -X POST http://localhost:3000/api/payroll \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "employeeId": "employee-uuid",
    "payPeriodStart": "2025-12-01",
    "payPeriodEnd": "2025-12-31",
    "baseSalary": "50000.00",
    "totalAllowances": "10000.00",
    "totalDeductions": "5000.00",
    "currency": "USD"
  }'
```

## 🆘 Common Issues

### Issue: "User is not registered as HR personnel"
**Solution:** Make sure you created the hr_personnel record in Step 4.4

### Issue: "Access denied. Only HR department personnel can login"
**Solution:** Update your user's department_id to the HR department ID (Step 4.3)

### Issue: "Invalid email or password"
**Solution:** Check your credentials, make sure the user exists in the users table

### Issue: "Connection error"
**Solution:** 
- Check PostgreSQL is running
- Verify connection strings in .env file
- Ensure database names are correct

## 📖 Next Steps

1. Read `HR_MODULE_README.md` for complete API documentation
2. Explore all API endpoints in `app/api/` folder
3. Create more employees using `/api/employees` endpoint
4. Set up leave management workflow
5. Generate payroll reports

## 💡 Pro Tips

- Use Admin role for full access
- Manager role can approve payroll
- HR role has read-only access to most features
- All operations are logged in `hr_activity_logs` table
- Attendance automatically calculates work hours on check-out

---

**Total Setup Time: ~10 minutes**
**You're ready to manage HR operations! 🎉**
