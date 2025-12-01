import { NextRequest, NextResponse } from 'next/server';
import { withAuth, requireRole } from '@/lib/auth/middleware';
import { hrDb, hrSchema } from '@/lib/db';
import { and, eq } from 'drizzle-orm';

// POST - Generate payroll for 12 months
async function POST(req: NextRequest) {
  try {
    const user = (req as any).user;
    
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication failed: User information missing' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const {
      employeeId,
      baseSalary,
      totalAllowances,
      totalDeductions,
      overtimePay,
      bonus,
      taxDeducted,
      currency,
      notes,
    } = body;

    if (!employeeId || !baseSalary) {
      return NextResponse.json(
        { error: 'Employee ID and base salary are required' },
        { status: 400 }
      );
    }

    const allowances = parseFloat(totalAllowances || '0');
    const deductions = parseFloat(totalDeductions || '0');
    const overtime = parseFloat(overtimePay || '0');
    const bonusAmount = parseFloat(bonus || '0');
    const tax = parseFloat(taxDeducted || '0');
    const base = parseFloat(baseSalary);

    const grossSalary = base + allowances + overtime + bonusAmount;
    const netSalary = grossSalary - deductions - tax;

    const createdPayrolls = [];
    const errors = [];

    // Start from current month and generate 12 months forward
    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth(); // 0-indexed

    // Generate payroll for each month (current month + next 11 months)
    for (let i = 0; i < 12; i++) {
      try {
        // Calculate the target month and year
        const targetMonth = (currentMonth + i) % 12;
        const targetYear = currentYear + Math.floor((currentMonth + i) / 12);
        
        // Calculate first and last day of the month
        const payPeriodStart = new Date(targetYear, targetMonth, 1);
        const payPeriodEnd = new Date(targetYear, targetMonth + 1, 0); // Last day of the month

        const payPeriodStartStr = payPeriodStart.toISOString().split('T')[0];
        const payPeriodEndStr = payPeriodEnd.toISOString().split('T')[0];

        // Check if payroll already exists for this month
        const [existingPayroll] = await hrDb
          .select()
          .from(hrSchema.payroll)
          .where(
            and(
              eq(hrSchema.payroll.employeeId, employeeId),
              eq(hrSchema.payroll.payPeriodStart, payPeriodStartStr),
              eq(hrSchema.payroll.payPeriodEnd, payPeriodEndStr)
            )
          )
          .limit(1);

        if (existingPayroll) {
          errors.push({
            month: payPeriodStart.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),
            error: 'Payroll already exists',
          });
          continue;
        }

        const [newPayroll] = await hrDb
          .insert(hrSchema.payroll)
          .values({
            employeeId,
            payPeriodStart: payPeriodStartStr,
            payPeriodEnd: payPeriodEndStr,
            paymentDate: null,
            baseSalary: baseSalary.toString(),
            grossSalary: grossSalary.toString(),
            totalAllowances: allowances.toString(),
            totalDeductions: deductions.toString(),
            overtimePay: overtime.toString(),
            bonus: bonusAmount.toString(),
            netSalary: netSalary.toString(),
            taxDeducted: tax.toString(),
            currency: currency || 'INR',
            status: 'Draft',
            paymentMethod: null,
            allowancesBreakdown: [],
            deductionsBreakdown: [],
            notes: notes || null,
            createdBy: user.hrPersonnelId || null,
          })
          .returning();

        createdPayrolls.push(newPayroll);

        // Log activity
        if (user.hrPersonnelId) {
          try {
            await hrDb.insert(hrSchema.hrActivityLogs).values({
              hrPersonnelId: user.hrPersonnelId,
              action: 'CREATE_PAYROLL',
              entityType: 'PAYROLL',
              entityId: newPayroll.id,
              details: { employeeId, month: payPeriodStartStr, netSalary },
              ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '::1',
              userAgent: req.headers.get('user-agent') || 'unknown',
            });
          } catch (logError) {
            console.error('Activity log error (non-critical):', logError);
          }
        }
      } catch (monthError) {
        console.error(`Error creating payroll for month ${i + 1}:`, monthError);
        const targetMonth = (currentMonth + i) % 12;
        const targetYear = currentYear + Math.floor((currentMonth + i) / 12);
        errors.push({
          month: new Date(targetYear, targetMonth, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),
          error: 'Failed to create payroll',
        });
      }
    }

    if (createdPayrolls.length === 0) {
      return NextResponse.json(
        { 
          error: 'No payroll records created',
          errors,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `${createdPayrolls.length} payroll records created successfully`,
      data: createdPayrolls,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error('Generate yearly payroll error:', error);
    return NextResponse.json(
      { error: 'Failed to generate yearly payroll' },
      { status: 500 }
    );
  }
}

const authenticatedPOST = withAuth(requireRole('Admin', 'Manager', 'HR')(POST));

export { authenticatedPOST as POST };
