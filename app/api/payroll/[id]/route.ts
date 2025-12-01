import { NextRequest, NextResponse } from 'next/server';
import { withAuth, requireRole } from '@/lib/auth/middleware';
import { hrDb, hrSchema } from '@/lib/db';
import { eq } from 'drizzle-orm';

async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: payrollId } = await params;

    const [payrollRecord] = await hrDb
      .select({
        payroll: hrSchema.payroll,
        employee: {
          id: hrSchema.employees.id,
          employeeCode: hrSchema.employees.employeeCode,
          firstName: hrSchema.employees.firstName,
          lastName: hrSchema.employees.lastName,
          email: hrSchema.employees.email,
          jobTitle: hrSchema.employees.jobTitle,
          departmentId: hrSchema.employees.departmentId,
        },
      })
      .from(hrSchema.payroll)
      .leftJoin(hrSchema.employees, eq(hrSchema.payroll.employeeId, hrSchema.employees.id))
      .where(eq(hrSchema.payroll.id, payrollId))
      .limit(1);

    if (!payrollRecord) {
      return NextResponse.json(
        { error: 'Payroll record not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: payrollRecord,
    });
  } catch (error) {
    console.error('Fetch payroll detail error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch payroll record' },
      { status: 500 }
    );
  }
}

async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = (req as any).user;
    const { id: payrollId } = await params;
    const body = await req.json();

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

    const {
      status,
      paymentDate,
      paymentMethod,
      transactionReference,
      notes,
      baseSalary,
      totalAllowances,
      totalDeductions,
      overtimePay,
      bonus,
      taxDeducted,
      allowancesBreakdown,
      deductionsBreakdown,
    } = body;

    const updateData: any = {
      updatedAt: new Date(),
    };

    // If salary components are being updated, recalculate gross and net salary
    if (baseSalary !== undefined || totalAllowances !== undefined || totalDeductions !== undefined || 
        overtimePay !== undefined || bonus !== undefined || taxDeducted !== undefined) {
      
      const base = parseFloat(baseSalary || existingPayroll.baseSalary);
      const allowances = parseFloat(totalAllowances !== undefined ? totalAllowances : existingPayroll.totalAllowances);
      const deductions = parseFloat(totalDeductions !== undefined ? totalDeductions : existingPayroll.totalDeductions);
      const overtime = parseFloat(overtimePay !== undefined ? overtimePay : existingPayroll.overtimePay);
      const bonusAmount = parseFloat(bonus !== undefined ? bonus : existingPayroll.bonus);
      const tax = parseFloat(taxDeducted !== undefined ? taxDeducted : existingPayroll.taxDeducted);

      const grossSalary = base + allowances + overtime + bonusAmount;
      const netSalary = grossSalary - deductions - tax;

      updateData.baseSalary = base.toString();
      updateData.totalAllowances = allowances.toString();
      updateData.totalDeductions = deductions.toString();
      updateData.overtimePay = overtime.toString();
      updateData.bonus = bonusAmount.toString();
      updateData.taxDeducted = tax.toString();
      updateData.grossSalary = grossSalary.toString();
      updateData.netSalary = netSalary.toString();
    }

    if (status) updateData.status = status;
    if (paymentDate) updateData.paymentDate = paymentDate;
    if (paymentMethod) updateData.paymentMethod = paymentMethod;
    if (transactionReference) updateData.transactionReference = transactionReference;
    if (notes !== undefined) updateData.notes = notes;
    if (allowancesBreakdown) updateData.allowancesBreakdown = allowancesBreakdown;
    if (deductionsBreakdown) updateData.deductionsBreakdown = deductionsBreakdown;

    const [updatedPayroll] = await hrDb
      .update(hrSchema.payroll)
      .set(updateData)
      .where(eq(hrSchema.payroll.id, payrollId))
      .returning();

    // Log activity
    await hrDb.insert(hrSchema.hrActivityLogs).values({
      hrPersonnelId: user.hrPersonnelId,
      action: 'UPDATE_PAYROLL',
      entityType: 'PAYROLL',
      entityId: payrollId,
      details: { changes: updateData },
      ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown',
      userAgent: req.headers.get('user-agent') || 'unknown',
    });

    return NextResponse.json({
      success: true,
      message: 'Payroll updated successfully',
      data: updatedPayroll,
    });
  } catch (error) {
    console.error('Update payroll error:', error);
    return NextResponse.json(
      { error: 'Failed to update payroll record' },
      { status: 500 }
    );
  }
}

async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = (req as any).user;
    const { id: payrollId } = await params;

    const [deletedPayroll] = await hrDb
      .delete(hrSchema.payroll)
      .where(eq(hrSchema.payroll.id, payrollId))
      .returning();

    if (!deletedPayroll) {
      return NextResponse.json(
        { error: 'Payroll record not found' },
        { status: 404 }
      );
    }

    // Log activity only if hrPersonnelId exists
    if (user.hrPersonnelId) {
      try {
        await hrDb.insert(hrSchema.hrActivityLogs).values({
          hrPersonnelId: user.hrPersonnelId,
          action: 'DELETE_PAYROLL',
          entityType: 'PAYROLL',
          entityId: payrollId,
          details: { deletedRecord: deletedPayroll },
          ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown',
          userAgent: req.headers.get('user-agent') || 'unknown',
        });
      } catch (logError) {
        console.error('Activity log error (non-critical):', logError);
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Payroll record deleted successfully',
    });
  } catch (error) {
    console.error('Delete payroll error:', error);
    return NextResponse.json(
      { error: 'Failed to delete payroll record' },
      { status: 500 }
    );
  }
}

const authenticatedGET = withAuth(GET);
const authenticatedPUT = requireRole('Admin', 'Manager')(PUT);
const authenticatedDELETE = requireRole('Admin')(DELETE);

export { authenticatedGET as GET, authenticatedPUT as PUT, authenticatedDELETE as DELETE };
