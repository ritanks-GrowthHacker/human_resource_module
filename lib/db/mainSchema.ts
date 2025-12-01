import { pgTable, uuid, text, timestamp, varchar, boolean, date, jsonb, integer } from 'drizzle-orm/pg-core';

// Main Database Schema - Users and Departments

export const departments = pgTable('departments', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull().unique(),
  description: text('description'),
  colorCode: varchar('color_code', { length: 7 }).default('#6b7280'),
  sortOrder: integer('sort_order').default(0),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
});

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  profileImage: text('profile_image'),
  profilePictureUrl: text('profile_picture_url'),
  about: text('about'),
  phone: varchar('phone', { length: 20 }),
  location: varchar('location', { length: 255 }),
  jobTitle: varchar('job_title', { length: 100 }),
  department: varchar('department', { length: 100 }),
  dateOfBirth: date('date_of_birth'),
  otp: varchar('otp', { length: 10 }),
  otpExpiresAt: timestamp('otp_expires_at', { withTimezone: false }),
  otpVerified: boolean('otp_verified').default(false),
  emailNotificationsEnabled: boolean('email_notifications_enabled').default(true),
  darkModeEnabled: boolean('dark_mode_enabled').default(false),
  organizationId: uuid('organization_id'),
  departmentId: uuid('department_id').references(() => departments.id),
  createdAt: timestamp('created_at', { withTimezone: false }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: false }).defaultNow(),
  profileUpdatedAt: timestamp('profile_updated_at', { withTimezone: true }).defaultNow(),
});

export const organizations = pgTable('organizations', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  domain: text('domain').unique(),
  username: varchar('username', { length: 255 }).unique(),
  passwordHash: text('password_hash'),
  orgEmail: varchar('org_email', { length: 255 }).unique(),
  isActive: boolean('is_active').default(false),
  onboardedAt: timestamp('onboarded_at', { withTimezone: true }),
  mobileNumber: varchar('mobile_number', { length: 20 }),
  otp: varchar('otp', { length: 10 }),
  otpExpiresAt: timestamp('otp_expires_at', { withTimezone: true }),
  otpVerified: boolean('otp_verified').default(false),
  mobileVerified: boolean('mobile_verified').default(false),
  createdAt: timestamp('created_at', { withTimezone: false }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: false }).defaultNow(),
});

export const globalRoles = pgTable('global_roles', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 50 }).notNull().unique(),
  description: text('description'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

export const userDepartmentRoles = pgTable('user_department_roles', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id),
  departmentId: uuid('department_id').notNull().references(() => departments.id),
  roleId: uuid('role_id').notNull().references(() => globalRoles.id),
  organizationId: uuid('organization_id').notNull().references(() => organizations.id),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
});

export type Department = typeof departments.$inferSelect;
export type User = typeof users.$inferSelect;
export type Organization = typeof organizations.$inferSelect;
export type GlobalRole = typeof globalRoles.$inferSelect;
export type UserDepartmentRole = typeof userDepartmentRoles.$inferSelect;
