/**
 * Test Script for HR Module API Endpoints
 * 
 * This file contains example requests for testing all HR module endpoints.
 * Use with your favorite REST client (Postman, Thunder Client, Insomnia, etc.)
 */

/**
 * BASE URL
 */
const BASE_URL = "http://localhost:3000/api";

/**
 * 1. AUTHENTICATION
 * =================
 */

// LOGIN
const loginRequest = {
  method: "POST",
  url: `${BASE_URL}/auth/login`,
  headers: {
    "Content-Type": "application/json"
  },
  body: {
    email: "hr@company.com",
    password: "your-password"
  }
};

// GET CURRENT USER
const getMeRequest = {
  method: "GET",
  url: `${BASE_URL}/auth/me`,
  headers: {
    "Authorization": "Bearer YOUR_JWT_TOKEN"
  }
};

// LOGOUT
const logoutRequest = {
  method: "POST",
  url: `${BASE_URL}/auth/logout`,
  headers: {
    "Authorization": "Bearer YOUR_JWT_TOKEN"
  }
};

/**
 * 2. EMPLOYEE MANAGEMENT
 * ======================
 */

// CREATE EMPLOYEE
const createEmployeeRequest = {
  method: "POST",
  url: `${BASE_URL}/employees`,
  headers: {
    "Authorization": "Bearer YOUR_JWT_TOKEN",
    "Content-Type": "application/json"
  },
  body: {
    employeeCode: "EMP001",
    firstName: "John",
    lastName: "Doe",
    email: "john.doe@company.com",
    phone: "+1234567890",
    dateOfBirth: "1990-01-15",
    gender: "Male",
    hireDate: "2025-01-01",
    employmentType: "Full-Time",
    jobTitle: "Software Engineer",
    emergencyContactName: "Jane Doe",
    emergencyContactPhone: "+1234567890",
    emergencyContactRelationship: "Spouse"
  }
};

// GET ALL EMPLOYEES
const getEmployeesRequest = {
  method: "GET",
  url: `${BASE_URL}/employees?status=Active&page=1&limit=50`,
  headers: {
    "Authorization": "Bearer YOUR_JWT_TOKEN"
  }
};

// SEARCH EMPLOYEES
const searchEmployeesRequest = {
  method: "GET",
  url: `${BASE_URL}/employees?search=john&status=Active`,
  headers: {
    "Authorization": "Bearer YOUR_JWT_TOKEN"
  }
};

// GET EMPLOYEE BY ID
const getEmployeeByIdRequest = {
  method: "GET",
  url: `${BASE_URL}/employees/{employee-id}`,
  headers: {
    "Authorization": "Bearer YOUR_JWT_TOKEN"
  }
};

// UPDATE EMPLOYEE
const updateEmployeeRequest = {
  method: "PUT",
  url: `${BASE_URL}/employees/{employee-id}`,
  headers: {
    "Authorization": "Bearer YOUR_JWT_TOKEN",
    "Content-Type": "application/json"
  },
  body: {
    phone: "+9876543210",
    jobTitle: "Senior Software Engineer",
    status: "Active"
  }
};

/**
 * 3. ATTENDANCE TRACKING
 * ======================
 */

// MARK CHECK-IN
const checkInRequest = {
  method: "POST",
  url: `${BASE_URL}/attendance`,
  headers: {
    "Authorization": "Bearer YOUR_JWT_TOKEN",
    "Content-Type": "application/json"
  },
  body: {
    employeeId: "employee-uuid",
    action: "check-in",
    date: "2025-12-01",
    notes: "On time"
  }
};

// MARK CHECK-OUT
const checkOutRequest = {
  method: "POST",
  url: `${BASE_URL}/attendance`,
  headers: {
    "Authorization": "Bearer YOUR_JWT_TOKEN",
    "Content-Type": "application/json"
  },
  body: {
    employeeId: "employee-uuid",
    action: "check-out",
    date: "2025-12-01",
    notes: "Completed work"
  }
};

// GET ATTENDANCE RECORDS
const getAttendanceRequest = {
  method: "GET",
  url: `${BASE_URL}/attendance?employeeId=employee-uuid&startDate=2025-12-01&endDate=2025-12-31`,
  headers: {
    "Authorization": "Bearer YOUR_JWT_TOKEN"
  }
};

// GET ATTENDANCE BY ID
const getAttendanceByIdRequest = {
  method: "GET",
  url: `${BASE_URL}/attendance/{attendance-id}`,
  headers: {
    "Authorization": "Bearer YOUR_JWT_TOKEN"
  }
};

// UPDATE ATTENDANCE
const updateAttendanceRequest = {
  method: "PUT",
  url: `${BASE_URL}/attendance/{attendance-id}`,
  headers: {
    "Authorization": "Bearer YOUR_JWT_TOKEN",
    "Content-Type": "application/json"
  },
  body: {
    status: "Present",
    workHours: "8.5",
    overtimeHours: "1.5",
    notes: "Worked overtime"
  }
};

// GET ATTENDANCE SUMMARY
const getAttendanceSummaryRequest = {
  method: "GET",
  url: `${BASE_URL}/attendance/summary?employeeId=employee-uuid&startDate=2025-12-01&endDate=2025-12-31`,
  headers: {
    "Authorization": "Bearer YOUR_JWT_TOKEN"
  }
};

/**
 * 4. PAYROLL MANAGEMENT
 * =====================
 */

// CREATE PAYROLL
const createPayrollRequest = {
  method: "POST",
  url: `${BASE_URL}/payroll`,
  headers: {
    "Authorization": "Bearer YOUR_JWT_TOKEN",
    "Content-Type": "application/json"
  },
  body: {
    employeeId: "employee-uuid",
    payPeriodStart: "2025-12-01",
    payPeriodEnd: "2025-12-31",
    baseSalary: "50000.00",
    totalAllowances: "10000.00",
    totalDeductions: "5000.00",
    overtimePay: "2000.00",
    bonus: "5000.00",
    taxDeducted: "8000.00",
    currency: "USD",
    allowancesBreakdown: [
      { name: "HRA", amount: 5000 },
      { name: "Transport", amount: 5000 }
    ],
    deductionsBreakdown: [
      { name: "PF", amount: 3000 },
      { name: "Tax", amount: 2000 }
    ],
    notes: "December 2025 Payroll"
  }
};

// GET PAYROLL RECORDS
const getPayrollRequest = {
  method: "GET",
  url: `${BASE_URL}/payroll?employeeId=employee-uuid&status=Draft&page=1&limit=50`,
  headers: {
    "Authorization": "Bearer YOUR_JWT_TOKEN"
  }
};

// GET PAYROLL BY ID
const getPayrollByIdRequest = {
  method: "GET",
  url: `${BASE_URL}/payroll/{payroll-id}`,
  headers: {
    "Authorization": "Bearer YOUR_JWT_TOKEN"
  }
};

// UPDATE PAYROLL
const updatePayrollRequest = {
  method: "PUT",
  url: `${BASE_URL}/payroll/{payroll-id}`,
  headers: {
    "Authorization": "Bearer YOUR_JWT_TOKEN",
    "Content-Type": "application/json"
  },
  body: {
    bonus: "7000.00",
    notes: "Updated bonus amount"
  }
};

// APPROVE PAYROLL (Manager/Admin only)
const approvePayrollRequest = {
  method: "POST",
  url: `${BASE_URL}/payroll/{payroll-id}/approve`,
  headers: {
    "Authorization": "Bearer YOUR_JWT_TOKEN"
  }
};

// MARK PAYROLL AS PAID (Manager/Admin only)
const markPayrollPaidRequest = {
  method: "POST",
  url: `${BASE_URL}/payroll/{payroll-id}/mark-paid`,
  headers: {
    "Authorization": "Bearer YOUR_JWT_TOKEN",
    "Content-Type": "application/json"
  },
  body: {
    paymentMethod: "Bank Transfer",
    transactionReference: "TXN123456789",
    paymentDate: "2025-12-05"
  }
};

/**
 * SAMPLE WORKFLOW
 * ===============
 */

/*
1. LOGIN
   POST /api/auth/login
   → Get JWT token

2. CREATE EMPLOYEE
   POST /api/employees
   → Get employee ID

3. MARK ATTENDANCE (Check-in)
   POST /api/attendance with action: "check-in"

4. MARK ATTENDANCE (Check-out) 
   POST /api/attendance with action: "check-out"
   → Work hours calculated automatically

5. VIEW ATTENDANCE SUMMARY
   GET /api/attendance/summary

6. CREATE PAYROLL
   POST /api/payroll
   → Gross and net salary calculated automatically

7. APPROVE PAYROLL (if Manager/Admin)
   POST /api/payroll/{id}/approve

8. MARK AS PAID (if Manager/Admin)
   POST /api/payroll/{id}/mark-paid
*/

export const testRequests = {
  auth: {
    loginRequest,
    getMeRequest,
    logoutRequest
  },
  employees: {
    createEmployeeRequest,
    getEmployeesRequest,
    searchEmployeesRequest,
    getEmployeeByIdRequest,
    updateEmployeeRequest
  },
  attendance: {
    checkInRequest,
    checkOutRequest,
    getAttendanceRequest,
    getAttendanceByIdRequest,
    updateAttendanceRequest,
    getAttendanceSummaryRequest
  },
  payroll: {
    createPayrollRequest,
    getPayrollRequest,
    getPayrollByIdRequest,
    updatePayrollRequest,
    approvePayrollRequest,
    markPayrollPaidRequest
  }
};
