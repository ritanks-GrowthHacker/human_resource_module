import { NextRequest, NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth/middleware';
import { hrDb, hrSchema } from '@/lib/db';
import { eq } from 'drizzle-orm';

async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = (req as any).user;
    const payrollId = params.id;

    // Check if payroll exists
    const [existingPayroll] = await hrDb
      .select()
      .from(hrSchema.payroll)
      .where(eq(hrSchema.payroll.id, payrollId))
      .limit(1);

    if (!existingPayroll) {
      return NextResponse.json(
        { error: 'Payroll record not found' },
        { status: 404 }
      );
    }

    if (existingPayroll.status === 'Approved') {
      return NextResponse.json(
        { error: 'Payroll is already approved' },
        { status: 400 }
      );
    }

    if (existingPayroll.status === 'Paid') {
      return NextResponse.json(
        { error: 'Cannot approve a paid payroll' },
        { status: 400 }
      );
    }

    // Update payroll status to Approved
    const [approvedPayroll] = await hrDb
      .update(hrSchema.payroll)
      .set({
        status: 'Approved',
        approvedBy: user.hrPersonnelId,
        approvedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(hrSchema.payroll.id, payrollId))
      .returning();

    // Log activity
    await hrDb.insert(hrSchema.hrActivityLogs).values({
      hrPersonnelId: user.hrPersonnelId,
      action: 'APPROVE_PAYROLL',
      entityType: 'PAYROLL',
      entityId: payrollId,
      details: { 
        employeeId: existingPayroll.employeeId,
        netSalary: existingPayroll.netSalary,
        approvedAt: new Date().toISOString(),
      },
      ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown',
      userAgent: req.headers.get('user-agent') || 'unknown',
    });

    return NextResponse.json({
      success: true,
      message: 'Payroll approved successfully',
      data: approvedPayroll,
    });
  } catch (error) {
    console.error('Approve payroll error:', error);
    return NextResponse.json(
      { error: 'Failed to approve payroll record' },
      { status: 500 }
    );
  }
}

const authenticatedPOST = requireRole('Admin', 'Manager')(POST);

export { authenticatedPOST as POST };
