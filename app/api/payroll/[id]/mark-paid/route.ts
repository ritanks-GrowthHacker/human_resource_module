import { NextRequest, NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth/middleware';
import { hrDb, hrSchema } from '@/lib/db';
import { eq } from 'drizzle-orm';

async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = (req as any).user;
    const payrollId = params.id;
    const body = await req.json();

    const { paymentMethod, transactionReference, paymentDate } = body;

    if (!paymentMethod) {
      return NextResponse.json(
        { error: 'Payment method is required' },
        { status: 400 }
      );
    }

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

    if (existingPayroll.status !== 'Approved') {
      return NextResponse.json(
        { error: 'Payroll must be approved before marking as paid' },
        { status: 400 }
      );
    }

    // Update payroll status to Paid
    const [paidPayroll] = await hrDb
      .update(hrSchema.payroll)
      .set({
        status: 'Paid',
        paymentMethod,
        transactionReference: transactionReference || null,
        paymentDate: paymentDate || new Date().toISOString().split('T')[0],
        paidBy: user.hrPersonnelId,
        paidAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(hrSchema.payroll.id, payrollId))
      .returning();

    // Log activity
    await hrDb.insert(hrSchema.hrActivityLogs).values({
      hrPersonnelId: user.hrPersonnelId,
      action: 'MARK_PAYROLL_PAID',
      entityType: 'PAYROLL',
      entityId: payrollId,
      details: { 
        employeeId: existingPayroll.employeeId,
        netSalary: existingPayroll.netSalary,
        paymentMethod,
        transactionReference,
        paidAt: new Date().toISOString(),
      },
      ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown',
      userAgent: req.headers.get('user-agent') || 'unknown',
    });

    return NextResponse.json({
      success: true,
      message: 'Payroll marked as paid successfully',
      data: paidPayroll,
    });
  } catch (error) {
    console.error('Mark payroll paid error:', error);
    return NextResponse.json(
      { error: 'Failed to mark payroll as paid' },
      { status: 500 }
    );
  }
}

const authenticatedPOST = requireRole('Admin', 'Manager')(POST);

export { authenticatedPOST as POST };
