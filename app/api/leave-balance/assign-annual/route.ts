import { NextRequest, NextResponse } from 'next/server';
import { withAuth, requireRole } from '@/lib/auth/middleware';
import { hrDb, hrSchema } from '@/lib/db';
import { eq } from 'drizzle-orm';

// POST - Assign annual leave quota to all employees (Admin only)
async function POST(req: NextRequest) {
  try {
    const annualQuota = parseInt(process.env.ANNUAL_LEAVE_QUOTA || '30');
    const currentYear = new Date().getFullYear();

    // Get all active employees
    const employees = await hrDb
      .select({
        id: hrSchema.employees.id,
        email: hrSchema.employees.email,
      })
      .from(hrSchema.employees)
      .where(eq(hrSchema.employees.status, 'Active'));

    // Get all leave types
    const leaveTypes = await hrDb
      .select()
      .from(hrSchema.leaveTypes);

    if (leaveTypes.length === 0) {
      return NextResponse.json(
        { error: 'No leave types configured' },
        { status: 400 }
      );
    }

    // Use first leave type as default (or you can filter for "Annual Leave")
    const annualLeaveType = leaveTypes.find(lt => lt.name === 'Annual Leave') || leaveTypes[0];

    let assignedCount = 0;
    let updatedCount = 0;

    for (const employee of employees) {
      // Check if balance already exists for this year
      const [existingBalance] = await hrDb
        .select()
        .from(hrSchema.leaveBalance)
        .where(eq(hrSchema.leaveBalance.employeeId, employee.id))
        .limit(1);

      if (existingBalance) {
        // Update existing balance
        await hrDb
          .update(hrSchema.leaveBalance)
          .set({
            totalAllocated: annualQuota.toString(),
            updatedAt: new Date(),
          })
          .where(eq(hrSchema.leaveBalance.employeeId, employee.id));
        updatedCount++;
      } else {
        // Create new balance
        await hrDb.insert(hrSchema.leaveBalance).values({
          employeeId: employee.id,
          leaveTypeId: annualLeaveType.id,
          year: currentYear,
          totalAllocated: annualQuota.toString(),
          totalUsed: '0',
        });
        assignedCount++;
      }
    }

    return NextResponse.json({
      success: true,
      message: `Annual leave assigned successfully`,
      data: {
        assignedCount,
        updatedCount,
        totalEmployees: employees.length,
        annualQuota,
      },
    });
  } catch (error) {
    console.error('Assign annual leave error:', error);
    return NextResponse.json(
      { error: 'Failed to assign annual leave' },
      { status: 500 }
    );
  }
}

const authenticatedPOST = withAuth(requireRole('Admin')(POST));

export { authenticatedPOST as POST };
