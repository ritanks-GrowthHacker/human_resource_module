import { NextRequest, NextResponse } from 'next/server';
import { withAuth, requireRole } from '@/lib/auth/middleware';
import { hrDb, hrSchema, mainDb, mainSchema } from '@/lib/db';
import { eq, and, gte, lte, desc, sql, inArray } from 'drizzle-orm';

// GET - Fetch payroll records
async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    
    const employeeId = searchParams.get('employeeId');
    const status = searchParams.get('status');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = (page - 1) * limit;

    let conditions = [];

    if (employeeId) {
      conditions.push(eq(hrSchema.payroll.employeeId, employeeId));
    }

    if (status) {
      conditions.push(eq(hrSchema.payroll.status, status));
    }

    if (startDate) {
      conditions.push(gte(hrSchema.payroll.payPeriodStart, startDate));
    }

    if (endDate) {
      conditions.push(lte(hrSchema.payroll.payPeriodEnd, endDate));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    // Get payroll records with employee info
    const [payrollRecords, totalCount] = await Promise.all([
      hrDb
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
          creator: {
            id: hrSchema.hrPersonnel.id,
            userId: hrSchema.hrPersonnel.userId,
          },
        })
        .from(hrSchema.payroll)
        .leftJoin(hrSchema.employees, eq(hrSchema.payroll.employeeId, hrSchema.employees.id))
        .leftJoin(hrSchema.hrPersonnel, eq(hrSchema.payroll.createdBy, hrSchema.hrPersonnel.id))
        .where(whereClause)
        .orderBy(desc(hrSchema.payroll.payPeriodEnd))
        .limit(limit)
        .offset(offset),
      hrDb
        .select({ count: sql<number>`count(*)` })
        .from(hrSchema.payroll)
        .where(whereClause)
        .then((res) => Number(res[0]?.count || 0)),
    ]);

    // Get unique department IDs from employees
    const departmentIds = [...new Set(
      payrollRecords
        .map(r => r.employee?.departmentId)
        .filter(id => id !== null && id !== undefined)
    )];

    // Fetch all departments at once
    const departments = departmentIds.length > 0
      ? await mainDb
          .select({
            id: mainSchema.departments.id,
            name: mainSchema.departments.name,
          })
          .from(mainSchema.departments)
          .where(inArray(mainSchema.departments.id, departmentIds as string[]))
      : [];

    const departmentMap = new Map(departments.map(d => [d.id, d.name]));

    // Get unique emails from employees
    const emails = [...new Set(
      payrollRecords
        .map(r => r.employee?.email)
        .filter(email => email !== null && email !== undefined)
    )];

    // Get unique creator user IDs
    const creatorUserIds = [...new Set(
      payrollRecords
        .map(r => r.creator?.userId)
        .filter(id => id !== null && id !== undefined)
    )];

    // Fetch all users and their roles at once
    const userRolesData = emails.length > 0
      ? await mainDb
          .select({
            email: mainSchema.users.email,
            userId: mainSchema.users.id,
            roleName: mainSchema.globalRoles.name,
          })
          .from(mainSchema.users)
          .leftJoin(
            mainSchema.userDepartmentRoles,
            eq(mainSchema.users.id, mainSchema.userDepartmentRoles.userId)
          )
          .leftJoin(
            mainSchema.globalRoles,
            eq(mainSchema.userDepartmentRoles.roleId, mainSchema.globalRoles.id)
          )
          .where(inArray(mainSchema.users.email, emails as string[]))
      : [];

    // Fetch creator user info
    const creatorUsers = creatorUserIds.length > 0
      ? await mainDb
          .select({
            id: mainSchema.users.id,
            name: mainSchema.users.name,
            email: mainSchema.users.email,
          })
          .from(mainSchema.users)
          .where(inArray(mainSchema.users.id, creatorUserIds as string[]))
      : [];

    const creatorMap = new Map(creatorUsers.map(u => [u.id, u]));

    // Create role map (email -> role)
    const roleMap = new Map<string, string>();
    userRolesData.forEach(data => {
      if (data.email && data.roleName && !roleMap.has(data.email)) {
        roleMap.set(data.email, data.roleName);
      }
    });

    // Enrich payroll records
    const enrichedPayrolls = payrollRecords.map((record) => {
      const departmentName = record.employee?.departmentId
        ? departmentMap.get(record.employee.departmentId) || null
        : null;

      const roleName = record.employee?.email
        ? roleMap.get(record.employee.email) || null
        : null;

      const creatorInfo = record.creator?.userId
        ? creatorMap.get(record.creator.userId) || null
        : null;

      return {
        ...record,
        employee: record.employee ? {
          ...record.employee,
          department: departmentName,
          role: roleName,
        } : undefined,
        createdByUser: creatorInfo,
      };
    });

    return NextResponse.json({
      success: true,
      data: enrichedPayrolls,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit),
      },
    });
  } catch (error) {
    console.error('Fetch payroll error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch payroll records' },
      { status: 500 }
    );
  }
}

// POST - Create payroll record (Admin/Manager only)
async function POST(req: NextRequest) {
  try {
    const user = (req as any).user;
    
    // Validate user
    if (!user) {
      console.error('User missing in request');
      return NextResponse.json(
        { error: 'Authentication failed: User information missing' },
        { status: 401 }
      );
    }

    const body = await req.json();

    const {
      employeeId,
      payPeriodStart,
      payPeriodEnd,
      paymentDate,
      baseSalary,
      totalAllowances,
      totalDeductions,
      overtimePay,
      bonus,
      taxDeducted,
      currency,
      paymentMethod,
      allowancesBreakdown,
      deductionsBreakdown,
      notes,
    } = body;

    if (!employeeId || !payPeriodStart || !payPeriodEnd || !baseSalary) {
      return NextResponse.json(
        { error: 'Employee ID, pay period dates, and base salary are required' },
        { status: 400 }
      );
    }

    // Calculate gross and net salary
    const allowances = parseFloat(totalAllowances || '0');
    const deductions = parseFloat(totalDeductions || '0');
    const overtime = parseFloat(overtimePay || '0');
    const bonusAmount = parseFloat(bonus || '0');
    const tax = parseFloat(taxDeducted || '0');
    const base = parseFloat(baseSalary);

    const grossSalary = base + allowances + overtime + bonusAmount;
    const netSalary = grossSalary - deductions - tax;

    // Check for duplicate payroll
    const [existingPayroll] = await hrDb
      .select()
      .from(hrSchema.payroll)
      .where(
        and(
          eq(hrSchema.payroll.employeeId, employeeId),
          eq(hrSchema.payroll.payPeriodStart, payPeriodStart),
          eq(hrSchema.payroll.payPeriodEnd, payPeriodEnd)
        )
      )
      .limit(1);

    if (existingPayroll) {
      return NextResponse.json(
        { error: 'Payroll record already exists for this employee and period' },
        { status: 400 }
      );
    }

    const [newPayroll] = await hrDb
      .insert(hrSchema.payroll)
      .values({
        employeeId,
        payPeriodStart,
        payPeriodEnd,
        paymentDate: paymentDate || null,
        baseSalary: baseSalary.toString(),
        grossSalary: grossSalary.toString(),
        totalAllowances: allowances.toString(),
        totalDeductions: deductions.toString(),
        overtimePay: overtime.toString(),
        bonus: bonusAmount.toString(),
        netSalary: netSalary.toString(),
        taxDeducted: tax.toString(),
        currency: currency || 'USD',
        status: 'Draft',
        paymentMethod: paymentMethod || null,
        allowancesBreakdown: allowancesBreakdown || [],
        deductionsBreakdown: deductionsBreakdown || [],
        notes: notes || null,
        createdBy: user.hrPersonnelId || null,
      })
      .returning();

    // Log activity only if hrPersonnelId exists
    if (user.hrPersonnelId) {
      try {
        await hrDb.insert(hrSchema.hrActivityLogs).values({
          hrPersonnelId: user.hrPersonnelId,
          action: 'CREATE_PAYROLL',
          entityType: 'PAYROLL',
          entityId: newPayroll.id,
          details: { employeeId, payPeriodStart, payPeriodEnd, netSalary },
          ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '::1',
          userAgent: req.headers.get('user-agent') || 'unknown',
        });
      } catch (logError) {
        console.error('Activity log error (non-critical):', logError);
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Payroll created successfully',
      data: newPayroll,
    });
  } catch (error) {
    console.error('Create payroll error:', error);
    return NextResponse.json(
      { error: 'Failed to create payroll record' },
      { status: 500 }
    );
  }
}

const authenticatedGET = withAuth(GET);
const authenticatedPOST = withAuth(requireRole('Admin', 'Manager')(POST));

export { authenticatedGET as GET, authenticatedPOST as POST };
