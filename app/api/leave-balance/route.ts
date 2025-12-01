import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { hrDb, hrSchema } from '@/lib/db';
import { eq, and } from 'drizzle-orm';

// GET - Fetch leave balance for employee
async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const employeeId = searchParams.get('employeeId');
    const year = searchParams.get('year') || new Date().getFullYear().toString();

    if (!employeeId) {
      return NextResponse.json(
        { error: 'Employee ID is required' },
        { status: 400 }
      );
    }

    const balances = await hrDb
      .select({
        id: hrSchema.leaveBalance.id,
        employeeId: hrSchema.leaveBalance.employeeId,
        leaveTypeId: hrSchema.leaveBalance.leaveTypeId,
        leaveType: hrSchema.leaveTypes.name,
        year: hrSchema.leaveBalance.year,
        totalAllocated: hrSchema.leaveBalance.totalAllocated,
        totalUsed: hrSchema.leaveBalance.totalUsed,
      })
      .from(hrSchema.leaveBalance)
      .leftJoin(hrSchema.leaveTypes, eq(hrSchema.leaveBalance.leaveTypeId, hrSchema.leaveTypes.id))
      .where(
        and(
          eq(hrSchema.leaveBalance.employeeId, employeeId),
          eq(hrSchema.leaveBalance.year, parseInt(year))
        )
      );

    // Calculate available and format response
    const formattedBalances = balances.map(b => ({
      id: b.id,
      employeeId: b.employeeId,
      leaveTypeId: b.leaveTypeId,
      leaveType: b.leaveType || 'Unknown',
      year: b.year,
      totalAllocated: b.totalAllocated,
      totalUsed: b.totalUsed,
      totalAvailable: (parseFloat(b.totalAllocated) - parseFloat(b.totalUsed || '0')).toString(),
    }));

    return NextResponse.json(formattedBalances);
  } catch (error) {
    console.error('Fetch leave balance error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch leave balance' },
      { status: 500 }
    );
  }
}

const authenticatedGET = withAuth(GET);

export { authenticatedGET as GET };
