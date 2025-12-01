import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { mainDb, mainSchema, hrDb, hrSchema } from '@/lib/db';
import { eq, sql, and, gte } from 'drizzle-orm';

// GET - Fetch dashboard statistics
async function GET(req: NextRequest) {
  try {
    const user = (req as any).user;
    
    // Get organization ID from user
    const organizationId = user.organizationId;
    
    if (!organizationId) {
      return NextResponse.json(
        { error: 'Organization not found' },
        { status: 400 }
      );
    }

    // Get total departments for this organization
    const [departmentsResult] = await mainDb
      .select({ count: sql<number>`count(*)` })
      .from(mainSchema.departments)
      .where(eq(mainSchema.departments.isActive, true));

    // Get total employees (users in this organization)
    const [employeesResult] = await mainDb
      .select({ count: sql<number>`count(*)` })
      .from(mainSchema.users)
      .where(eq(mainSchema.users.organizationId, organizationId));

    // Get today's attendance count
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format
    const [attendanceResult] = await hrDb
      .select({ count: sql<number>`count(*)` })
      .from(hrSchema.attendance)
      .where(eq(hrSchema.attendance.date, today));

    // Get pending payroll count (status = 'pending' or 'Draft')
    const [pendingPayrollResult] = await hrDb
      .select({ count: sql<number>`count(*)` })
      .from(hrSchema.payroll)
      .where(eq(hrSchema.payroll.status, 'Draft'));

    return NextResponse.json({
      totalEmployees: Number(employeesResult?.count || 0),
      todayAttendance: Number(attendanceResult?.count || 0),
      pendingPayroll: Number(pendingPayrollResult?.count || 0),
      totalDepartments: Number(departmentsResult?.count || 0),
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch dashboard statistics' },
      { status: 500 }
    );
  }
}

const authenticatedGET = withAuth(GET);

export { authenticatedGET as GET };
