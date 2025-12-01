import { NextRequest, NextResponse } from 'next/server';
import { withAuth, requireRole } from '@/lib/auth/middleware';
import { hrDb, hrSchema } from '@/lib/db';
import { eq, and } from 'drizzle-orm';

// PUT - Update employee leave balance (Admin only)
async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: employeeId } = await params;
    const body = await req.json();
    const { leaveTypeId, totalAllocated } = body;

    if (!leaveTypeId || totalAllocated === undefined) {
      return NextResponse.json(
        { error: 'Leave type ID and total allocated are required' },
        { status: 400 }
      );
    }

    // Check if balance exists
    const [existingBalance] = await hrDb
      .select()
      .from(hrSchema.leaveBalance)
      .where(
        and(
          eq(hrSchema.leaveBalance.employeeId, employeeId),
          eq(hrSchema.leaveBalance.leaveTypeId, leaveTypeId)
        )
      )
      .limit(1);

    const allocatedNum = parseFloat(totalAllocated);
    
    if (existingBalance) {
      // Update existing balance
      const usedNum = parseFloat(existingBalance.totalUsed || '0');
      const availableNum = allocatedNum - usedNum;

      const [updated] = await hrDb
        .update(hrSchema.leaveBalance)
        .set({
          totalAllocated: allocatedNum.toString(),
          updatedAt: new Date(),
        })
        .where(eq(hrSchema.leaveBalance.id, existingBalance.id))
        .returning();

      return NextResponse.json({
        success: true,
        message: 'Leave balance updated successfully',
        data: updated,
      });
    } else {
      // Create new balance
      const currentYear = new Date().getFullYear();
      
      const [created] = await hrDb
        .insert(hrSchema.leaveBalance)
        .values({
          employeeId,
          leaveTypeId,
          year: currentYear,
          totalAllocated: allocatedNum.toString(),
          totalUsed: '0',
        })
        .returning();

      return NextResponse.json({
        success: true,
        message: 'Leave balance created successfully',
        data: created,
      });
    }
  } catch (error) {
    console.error('Update leave balance error:', error);
    return NextResponse.json(
      { error: 'Failed to update leave balance' },
      { status: 500 }
    );
  }
}

const authenticatedPUT = withAuth(requireRole('Admin')(PUT));

export { authenticatedPUT as PUT };
