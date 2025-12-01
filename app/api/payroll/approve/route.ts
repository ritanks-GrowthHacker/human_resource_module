import { NextRequest, NextResponse } from 'next/server';
import { withAuth, requireRole } from '@/lib/auth/middleware';
import { hrDb, hrSchema, mainDb, mainSchema } from '@/lib/db';
import { eq, and } from 'drizzle-orm';
import { emailService } from '@/lib/email/EmailService';

// POST - Approve payroll and send email
async function POST(req: NextRequest) {
  try {
    const user = (req as any).user;
    const body = await req.json();
    const { payrollId } = body;

    if (!payrollId) {
      return NextResponse.json(
        { error: 'Payroll ID is required' },
        { status: 400 }
      );
    }

    // Get payroll with employee details
    const payrollResult = await hrDb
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

    if (!payrollResult || payrollResult.length === 0) {
      return NextResponse.json(
        { error: 'Payroll not found' },
        { status: 404 }
      );
    }

    const { payroll, employee } = payrollResult[0];

    if (!employee) {
      return NextResponse.json(
        { error: 'Employee not found for this payroll' },
        { status: 404 }
      );
    }

    // Update payroll status to Approved
    await hrDb
      .update(hrSchema.payroll)
      .set({
        status: 'Approved',
        approvedBy: user.hrPersonnelId || null,
        approvedAt: new Date(),
      })
      .where(eq(hrSchema.payroll.id, payrollId));

    // Get department name
    let departmentName = 'N/A';
    if (employee.departmentId) {
      const dept = await mainDb
        .select({ name: mainSchema.departments.name })
        .from(mainSchema.departments)
        .where(eq(mainSchema.departments.id, employee.departmentId))
        .limit(1);
      departmentName = dept[0]?.name || 'N/A';
    }

    // Format dates
    const payPeriodStart = new Date(payroll.payPeriodStart).toLocaleDateString('en-IN');
    const payPeriodEnd = new Date(payroll.payPeriodEnd).toLocaleDateString('en-IN');
    const paymentDate = payroll.paymentDate 
      ? new Date(payroll.paymentDate).toLocaleDateString('en-IN')
      : new Date().toLocaleDateString('en-IN');

    // Send payslip email
    try {
      const emailResult = await emailService.sendPayslipEmail({
        employeeName: `${employee.firstName} ${employee.lastName}`,
        employeeEmail: employee.email,
        employeeCode: employee.employeeCode,
        department: departmentName,
        designation: employee.jobTitle || 'Employee',
        payPeriod: `${payPeriodStart} - ${payPeriodEnd}`,
        paymentDate: paymentDate,
        baseSalary: parseFloat(payroll.baseSalary.toString()),
        allowances: parseFloat(payroll.totalAllowances?.toString() || '0'),
        overtime: parseFloat(payroll.overtimePay?.toString() || '0'),
        bonus: parseFloat(payroll.bonus?.toString() || '0'),
        grossSalary: parseFloat(payroll.grossSalary.toString()),
        deductions: parseFloat(payroll.totalDeductions?.toString() || '0'),
        tax: parseFloat(payroll.taxDeducted?.toString() || '0'),
        netSalary: parseFloat(payroll.netSalary.toString()),
        currency: payroll.currency || 'INR',
      });

      if (!emailResult.success) {
        console.error('Failed to send payslip email:', emailResult.error);
        return NextResponse.json({
          success: true,
          message: 'Payroll approved but email failed to send',
          emailError: emailResult.error,
        });
      }
    } catch (emailError) {
      console.error('Error sending payslip email:', emailError);
      return NextResponse.json({
        success: true,
        message: 'Payroll approved but email failed to send',
        emailError: emailError instanceof Error ? emailError.message : 'Unknown error',
      });
    }

    // Log activity
    if (user.hrPersonnelId) {
      try {
        await hrDb.insert(hrSchema.hrActivityLogs).values({
          hrPersonnelId: user.hrPersonnelId,
          action: 'APPROVE_PAYROLL',
          entityType: 'PAYROLL',
          entityId: payrollId,
          details: `Approved payroll for ${employee.firstName} ${employee.lastName} (${payPeriodStart} - ${payPeriodEnd})`,
        });
      } catch (logError) {
        console.error('Failed to log activity:', logError);
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Payroll approved and payslip sent to employee',
    });
  } catch (error) {
    console.error('Approve payroll error:', error);
    return NextResponse.json(
      { error: 'Failed to approve payroll' },
      { status: 500 }
    );
  }
}

const authenticatedPOST = withAuth(requireRole('Admin', 'Manager', 'HR')(POST));

export { authenticatedPOST as POST };
