import { NextRequest, NextResponse } from 'next/server';
import { withAuth, requireRole } from '@/lib/auth/middleware';
import { hrDb, hrSchema } from '@/lib/db';
import { eq, and } from 'drizzle-orm';

// POST - Accrue earned leave for all employees (Admin only)
async function POST(req: NextRequest) {
  try {
    const enableEarnedLeave = process.env.ENABLE_EARNED_LEAVE === 'true';
    
    if (!enableEarnedLeave) {
      return NextResponse.json(
        { error: 'Earned leave is not enabled for this organization' },
        { status: 400 }
      );
    }

    const earnedLeavePerMonth = parseFloat(process.env.EARNED_LEAVE_PER_MONTH || '1.5');
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth() + 1;

    // Get all active employees
    const employees = await hrDb
      .select({
        id: hrSchema.employees.id,
        email: hrSchema.employees.email,
        hireDate: hrSchema.employees.hireDate,
      })
      .from(hrSchema.employees)
      .where(eq(hrSchema.employees.status, 'Active'));

    // Get or create "Earned Leave" type
    let [earnedLeaveType] = await hrDb
      .select()
      .from(hrSchema.leaveTypes)
      .where(eq(hrSchema.leaveTypes.name, 'Earned Leave'))
      .limit(1);

    if (!earnedLeaveType) {
      [earnedLeaveType] = await hrDb
        .insert(hrSchema.leaveTypes)
        .values({
          name: 'Earned Leave',
          description: 'Accumulated leave earned monthly',
          maxDaysPerYear: 18,
          isActive: true,
        })
        .returning();
    }

    let accruedCount = 0;
    let skippedCount = 0;

    for (const employee of employees) {
      // Check if employee has completed at least 1 month
      const hireDate = new Date(employee.hireDate);
      const monthsSinceHire = (currentYear - hireDate.getFullYear()) * 12 + (currentMonth - (hireDate.getMonth() + 1));

      if (monthsSinceHire < 1) {
        skippedCount++;
        continue;
      }

      // Check if balance exists
      const [existingBalance] = await hrDb
        .select()
        .from(hrSchema.leaveBalance)
        .where(
          and(
            eq(hrSchema.leaveBalance.employeeId, employee.id),
            eq(hrSchema.leaveBalance.leaveTypeId, earnedLeaveType.id)
          )
        )
        .limit(1);

      if (existingBalance) {
        // Add earned leave to existing balance
        const currentAllocated = parseFloat(existingBalance.totalAllocated || '0');
        const newAllocated = currentAllocated + earnedLeavePerMonth;
        const currentUsed = parseFloat(existingBalance.totalUsed || '0');
        const newAvailable = newAllocated - currentUsed;

        await hrDb
          .update(hrSchema.leaveBalance)
          .set({
            totalAllocated: newAllocated.toString(),
            updatedAt: new Date(),
          })
          .where(eq(hrSchema.leaveBalance.id, existingBalance.id));
      } else {
        // Create new earned leave balance
        await hrDb.insert(hrSchema.leaveBalance).values({
          employeeId: employee.id,
          leaveTypeId: earnedLeaveType.id,
          year: currentYear,
          totalAllocated: earnedLeavePerMonth.toString(),
          totalUsed: '0',
        });
      }

      accruedCount++;
    }

    return NextResponse.json({
      success: true,
      message: `Earned leave accrued successfully for ${accruedCount} employees`,
      data: {
        accruedCount,
        skippedCount,
        earnedLeavePerMonth,
        totalEmployees: employees.length,
      },
    });
  } catch (error) {
    console.error('Accrue earned leave error:', error);
    return NextResponse.json(
      { error: 'Failed to accrue earned leave' },
      { status: 500 }
    );
  }
}

const authenticatedPOST = withAuth(requireRole('Admin')(POST));

export { authenticatedPOST as POST };
