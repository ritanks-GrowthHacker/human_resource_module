import { pgTable, uuid, varchar, text, timestamp, date, boolean, decimal, time, integer, jsonb, unique, check } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

// HR Module Schema

export const hrPersonnel = pgTable('hr_personnel', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().unique(),
  role: varchar('role', { length: 50 }).notNull(), // Admin, Manager, HR
  hireDate: date('hire_date').notNull().default(sql`CURRENT_DATE`),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
});

export const employees = pgTable('employees', {
  id: uuid('id').defaultRandom().primaryKey(),
  employeeCode: varchar('employee_code', { length: 50 }).notNull().unique(),
  firstName: varchar('first_name', { length: 100 }).notNull(),
  lastName: varchar('last_name', { length: 100 }).notNull(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  phone: varchar('phone', { length: 20 }),
  dateOfBirth: date('date_of_birth'),
  gender: varchar('gender', { length: 20 }),
  address: text('address'),
  city: varchar('city', { length: 100 }),
  state: varchar('state', { length: 100 }),
  postalCode: varchar('postal_code', { length: 20 }),
  country: varchar('country', { length: 100 }),
  hireDate: date('hire_date').notNull(),
  employmentType: varchar('employment_type', { length: 50 }),
  jobTitle: varchar('job_title', { length: 100 }),
  departmentId: uuid('department_id'),
  managerId: uuid('manager_id'),
  profileImageUrl: text('profile_image_url'),
  emergencyContactName: varchar('emergency_contact_name', { length: 100 }),
  emergencyContactPhone: varchar('emergency_contact_phone', { length: 20 }),
  emergencyContactRelationship: varchar('emergency_contact_relationship', { length: 50 }),
  status: varchar('status', { length: 50 }).default('Active'),
  terminationDate: date('termination_date'),
  terminationReason: text('termination_reason'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
  createdBy: uuid('created_by'),
  updatedBy: uuid('updated_by'),
});

export const attendance = pgTable('attendance', {
  id: uuid('id').defaultRandom().primaryKey(),
  employeeId: uuid('employee_id').notNull().references(() => employees.id, { onDelete: 'cascade' }),
  date: date('date').notNull(),
  checkInTime: timestamp('check_in_time', { withTimezone: true }),
  checkOutTime: timestamp('check_out_time', { withTimezone: true }),
  status: varchar('status', { length: 50 }).default('Present'),
  workHours: decimal('work_hours', { precision: 5, scale: 2 }),
  overtimeHours: decimal('overtime_hours', { precision: 5, scale: 2 }).default('0'),
  notes: text('notes'),
  locationCheckIn: varchar('location_check_in', { length: 255 }),
  locationCheckOut: varchar('location_check_out', { length: 255 }),
  ipAddressCheckIn: varchar('ip_address_check_in', { length: 45 }),
  ipAddressCheckOut: varchar('ip_address_check_out', { length: 45 }),
  approvedBy: uuid('approved_by'),
  approvedAt: timestamp('approved_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
}, (table) => ({
  uniqueEmployeeDate: unique().on(table.employeeId, table.date),
}));

export const leaveTypes = pgTable('leave_types', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 100 }).notNull().unique(),
  description: text('description'),
  maxDaysPerYear: integer('max_days_per_year'),
  isPaid: boolean('is_paid').default(true),
  requiresApproval: boolean('requires_approval').default(true),
  isActive: boolean('is_active').default(true),
  colorCode: varchar('color_code', { length: 7 }).default('#6b7280'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

export const leaveRequests = pgTable('leave_requests', {
  id: uuid('id').defaultRandom().primaryKey(),
  employeeId: uuid('employee_id').notNull().references(() => employees.id, { onDelete: 'cascade' }),
  leaveTypeId: uuid('leave_type_id').notNull().references(() => leaveTypes.id),
  startDate: date('start_date').notNull(),
  endDate: date('end_date').notNull(),
  totalDays: decimal('total_days', { precision: 5, scale: 2 }).notNull(),
  reason: text('reason').notNull(),
  status: varchar('status', { length: 50 }).default('Pending'),
  reviewedBy: uuid('reviewed_by').references(() => hrPersonnel.id),
  reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
  reviewNotes: text('review_notes'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
});

export const leaveBalance = pgTable('leave_balance', {
  id: uuid('id').defaultRandom().primaryKey(),
  employeeId: uuid('employee_id').notNull().references(() => employees.id, { onDelete: 'cascade' }),
  leaveTypeId: uuid('leave_type_id').notNull().references(() => leaveTypes.id),
  year: integer('year').notNull(),
  totalAllocated: decimal('total_allocated', { precision: 5, scale: 2 }).notNull(),
  totalUsed: decimal('total_used', { precision: 5, scale: 2 }).default('0'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
}, (table) => ({
  uniqueEmployeeTypeYear: unique().on(table.employeeId, table.leaveTypeId, table.year),
}));

export const salaryStructure = pgTable('salary_structure', {
  id: uuid('id').defaultRandom().primaryKey(),
  employeeId: uuid('employee_id').notNull().references(() => employees.id, { onDelete: 'cascade' }),
  baseSalary: decimal('base_salary', { precision: 12, scale: 2 }).notNull(),
  currency: varchar('currency', { length: 10 }).default('USD'),
  payFrequency: varchar('pay_frequency', { length: 50 }),
  allowances: jsonb('allowances').default([]),
  deductions: jsonb('deductions').default([]),
  effectiveFrom: date('effective_from').notNull(),
  effectiveTo: date('effective_to'),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
  createdBy: uuid('created_by'),
});

export const payroll = pgTable('payroll', {
  id: uuid('id').defaultRandom().primaryKey(),
  employeeId: uuid('employee_id').notNull().references(() => employees.id, { onDelete: 'cascade' }),
  payPeriodStart: date('pay_period_start').notNull(),
  payPeriodEnd: date('pay_period_end').notNull(),
  paymentDate: date('payment_date'),
  baseSalary: decimal('base_salary', { precision: 12, scale: 2 }).notNull(),
  grossSalary: decimal('gross_salary', { precision: 12, scale: 2 }).notNull(),
  totalAllowances: decimal('total_allowances', { precision: 12, scale: 2 }).default('0'),
  totalDeductions: decimal('total_deductions', { precision: 12, scale: 2 }).default('0'),
  overtimePay: decimal('overtime_pay', { precision: 12, scale: 2 }).default('0'),
  bonus: decimal('bonus', { precision: 12, scale: 2 }).default('0'),
  netSalary: decimal('net_salary', { precision: 12, scale: 2 }).notNull(),
  taxDeducted: decimal('tax_deducted', { precision: 12, scale: 2 }).default('0'),
  currency: varchar('currency', { length: 10 }).default('USD'),
  status: varchar('status', { length: 50 }).default('Draft'),
  paymentMethod: varchar('payment_method', { length: 50 }),
  transactionReference: varchar('transaction_reference', { length: 255 }),
  allowancesBreakdown: jsonb('allowances_breakdown').default([]),
  deductionsBreakdown: jsonb('deductions_breakdown').default([]),
  notes: text('notes'),
  approvedBy: uuid('approved_by').references(() => hrPersonnel.id),
  approvedAt: timestamp('approved_at', { withTimezone: true }),
  paidBy: uuid('paid_by').references(() => hrPersonnel.id),
  paidAt: timestamp('paid_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
  createdBy: uuid('created_by'),
}, (table) => ({
  uniqueEmployeePeriod: unique().on(table.employeeId, table.payPeriodStart, table.payPeriodEnd),
}));

export const payrollAllowances = pgTable('payroll_allowances', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 100 }).notNull().unique(),
  description: text('description'),
  isTaxable: boolean('is_taxable').default(false),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

export const payrollDeductions = pgTable('payroll_deductions', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 100 }).notNull().unique(),
  description: text('description'),
  isStatutory: boolean('is_statutory').default(false),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

export const holidays = pgTable('holidays', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  date: date('date').notNull(),
  description: text('description'),
  isRecurring: boolean('is_recurring').default(false),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  createdBy: uuid('created_by'),
});

export const workShifts = pgTable('work_shifts', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  startTime: time('start_time').notNull(),
  endTime: time('end_time').notNull(),
  workingHours: decimal('working_hours', { precision: 5, scale: 2 }).notNull(),
  description: text('description'),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

export const employeeShifts = pgTable('employee_shifts', {
  id: uuid('id').defaultRandom().primaryKey(),
  employeeId: uuid('employee_id').notNull().references(() => employees.id, { onDelete: 'cascade' }),
  shiftId: uuid('shift_id').notNull().references(() => workShifts.id),
  effectiveFrom: date('effective_from').notNull(),
  effectiveTo: date('effective_to'),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

export const hrActivityLogs = pgTable('hr_activity_logs', {
  id: uuid('id').defaultRandom().primaryKey(),
  hrPersonnelId: uuid('hr_personnel_id').notNull().references(() => hrPersonnel.id),
  action: varchar('action', { length: 100 }).notNull(),
  entityType: varchar('entity_type', { length: 50 }).notNull(),
  entityId: uuid('entity_id'),
  details: jsonb('details'),
  ipAddress: varchar('ip_address', { length: 45 }),
  userAgent: text('user_agent'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

// Export types
export type HRPersonnel = typeof hrPersonnel.$inferSelect;
export type Employee = typeof employees.$inferSelect;
export type Attendance = typeof attendance.$inferSelect;
export type LeaveType = typeof leaveTypes.$inferSelect;
export type LeaveRequest = typeof leaveRequests.$inferSelect;
export type LeaveBalance = typeof leaveBalance.$inferSelect;
export type SalaryStructure = typeof salaryStructure.$inferSelect;
export type Payroll = typeof payroll.$inferSelect;
export type PayrollAllowance = typeof payrollAllowances.$inferSelect;
export type PayrollDeduction = typeof payrollDeductions.$inferSelect;
export type Holiday = typeof holidays.$inferSelect;
export type WorkShift = typeof workShifts.$inferSelect;
export type EmployeeShift = typeof employeeShifts.$inferSelect;
export type HRActivityLog = typeof hrActivityLogs.$inferSelect;

// Insert types
export type NewHRPersonnel = typeof hrPersonnel.$inferInsert;
export type NewEmployee = typeof employees.$inferInsert;
export type NewAttendance = typeof attendance.$inferInsert;
export type NewLeaveRequest = typeof leaveRequests.$inferInsert;
export type NewPayroll = typeof payroll.$inferInsert;
