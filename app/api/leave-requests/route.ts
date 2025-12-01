import { NextRequest, NextResponse } from 'next/server';
import { withAuth, requireRole } from '@/lib/auth/middleware';
import { hrDb, hrSchema } from '@/lib/db';
import { eq, and, gte, lte, desc, sql } from 'drizzle-orm';

// GET - Fetch leave requests with filters
async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const employeeId = searchParams.get('employeeId');
    const status = searchParams.get('status');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    let query = hrDb
      .select({
        leaveRequest: hrSchema.leaveRequests,
        employee: {
          id: hrSchema.employees.id,
          employeeCode: hrSchema.employees.employeeCode,
          firstName: hrSchema.employees.firstName,
          lastName: hrSchema.employees.lastName,
          email: hrSchema.employees.email,
          departmentId: hrSchema.employees.departmentId,
        },
        leaveType: {
          id: hrSchema.leaveTypes.id,
          name: hrSchema.leaveTypes.name,
          colorCode: hrSchema.leaveTypes.colorCode,
          isPaid: hrSchema.leaveTypes.isPaid,
        },
      })
      .from(hrSchema.leaveRequests)
      .leftJoin(hrSchema.employees, eq(hrSchema.leaveRequests.employeeId, hrSchema.employees.id))
      .leftJoin(hrSchema.leaveTypes, eq(hrSchema.leaveRequests.leaveTypeId, hrSchema.leaveTypes.id))
      .orderBy(desc(hrSchema.leaveRequests.createdAt));

    const conditions = [];

    if (employeeId) {
      conditions.push(eq(hrSchema.leaveRequests.employeeId, employeeId));
    }

    if (status) {
      conditions.push(eq(hrSchema.leaveRequests.status, status));
    }

    if (startDate) {
      conditions.push(gte(hrSchema.leaveRequests.startDate, startDate));
    }

    if (endDate) {
      conditions.push(lte(hrSchema.leaveRequests.endDate, endDate));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }

    const results = await query;

    return NextResponse.json(results);
  } catch (error) {
    console.error('Fetch leave requests error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch leave requests' },
      { status: 500 }
    );
  }
}

// POST - Create new leave request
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
      leaveTypeId,
      startDate,
      endDate,
      totalDays,
      reason,
    } = body;

    if (!employeeId || !leaveTypeId || !startDate || !endDate || !totalDays || !reason) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      );
    }

    // Check for overlapping leave requests
    const [overlapping] = await hrDb
      .select()
      .from(hrSchema.leaveRequests)
      .where(
        and(
          eq(hrSchema.leaveRequests.employeeId, employeeId),
          sql`${hrSchema.leaveRequests.status} != 'Rejected'`,
          sql`(
            (${hrSchema.leaveRequests.startDate} <= ${endDate} AND ${hrSchema.leaveRequests.endDate} >= ${startDate})
          )`
        )
      )
      .limit(1);

    if (overlapping) {
      return NextResponse.json(
        { error: 'Leave request overlaps with an existing request' },
        { status: 400 }
      );
    }

    // Check leave balance
    const currentYear = new Date(startDate).getFullYear();
    const [balance] = await hrDb
      .select()
      .from(hrSchema.leaveBalance)
      .where(
        and(
          eq(hrSchema.leaveBalance.employeeId, employeeId),
          eq(hrSchema.leaveBalance.leaveTypeId, leaveTypeId),
          eq(hrSchema.leaveBalance.year, currentYear)
        )
      )
      .limit(1);

    if (balance) {
      const available = parseFloat(balance.totalAllocated || '0') - parseFloat(balance.totalUsed || '0');
      if (parseFloat(totalDays) > available) {
        return NextResponse.json(
          { error: `Insufficient leave balance. Available: ${available} days` },
          { status: 400 }
        );
      }
    }

    const [newLeaveRequest] = await hrDb
      .insert(hrSchema.leaveRequests)
      .values({
        employeeId,
        leaveTypeId,
        startDate,
        endDate,
        totalDays: totalDays.toString(),
        reason,
        status: 'Pending',
      })
      .returning();

    // Log activity
    if (user.hrPersonnelId) {
      try {
        await hrDb.insert(hrSchema.hrActivityLogs).values({
          hrPersonnelId: user.hrPersonnelId,
          action: 'CREATE_LEAVE_REQUEST',
          entityType: 'LEAVE_REQUEST',
          entityId: newLeaveRequest.id,
          details: { employeeId, leaveTypeId, startDate, endDate, totalDays },
          ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '::1',
          userAgent: req.headers.get('user-agent') || 'unknown',
        });
      } catch (logError) {
        console.error('Activity log error (non-critical):', logError);
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Leave request created successfully',
      data: newLeaveRequest,
    });
  } catch (error) {
    console.error('Create leave request error:', error);
    return NextResponse.json(
      { error: 'Failed to create leave request' },
      { status: 500 }
    );
  }
}

const authenticatedGET = withAuth(GET);
const authenticatedPOST = withAuth(requireRole('Admin', 'Manager', 'HR')(POST));

export { authenticatedGET as GET, authenticatedPOST as POST };
