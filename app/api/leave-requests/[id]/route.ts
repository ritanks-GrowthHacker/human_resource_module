import { NextRequest, NextResponse } from 'next/server';
import { withAuth, requireRole } from '@/lib/auth/middleware';
import { hrDb, hrSchema } from '@/lib/db';
import { eq, and } from 'drizzle-orm';

// GET - Fetch single leave request
async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: leaveRequestId } = await params;

    const [leaveRequestRecord] = await hrDb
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
      .where(eq(hrSchema.leaveRequests.id, leaveRequestId))
      .limit(1);

    if (!leaveRequestRecord) {
      return NextResponse.json(
        { error: 'Leave request not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(leaveRequestRecord);
  } catch (error) {
    console.error('Fetch leave request detail error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch leave request record' },
      { status: 500 }
    );
  }
}

// PUT - Update leave request
async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = (req as any).user;
    const { id: leaveRequestId } = await params;
    const body = await req.json();

    const [existingLeaveRequest] = await hrDb
      .select()
      .from(hrSchema.leaveRequests)
      .where(eq(hrSchema.leaveRequests.id, leaveRequestId))
      .limit(1);

    if (!existingLeaveRequest) {
      return NextResponse.json(
        { error: 'Leave request not found' },
        { status: 404 }
      );
    }

    const {
      startDate,
      endDate,
      totalDays,
      reason,
      status,
      reviewNotes,
    } = body;

    const updateData: any = {
      updatedAt: new Date(),
    };

    if (startDate) updateData.startDate = startDate;
    if (endDate) updateData.endDate = endDate;
    if (totalDays) updateData.totalDays = totalDays.toString();
    if (reason) updateData.reason = reason;
    if (status) updateData.status = status;
    if (reviewNotes !== undefined) updateData.reviewNotes = reviewNotes;

    const [updatedLeaveRequest] = await hrDb
      .update(hrSchema.leaveRequests)
      .set(updateData)
      .where(eq(hrSchema.leaveRequests.id, leaveRequestId))
      .returning();

    // Log activity
    if (user.hrPersonnelId) {
      try {
        await hrDb.insert(hrSchema.hrActivityLogs).values({
          hrPersonnelId: user.hrPersonnelId,
          action: 'UPDATE_LEAVE_REQUEST',
          entityType: 'LEAVE_REQUEST',
          entityId: leaveRequestId,
          details: { changes: updateData },
          ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown',
          userAgent: req.headers.get('user-agent') || 'unknown',
        });
      } catch (logError) {
        console.error('Activity log error (non-critical):', logError);
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Leave request updated successfully',
      data: updatedLeaveRequest,
    });
  } catch (error) {
    console.error('Update leave request error:', error);
    return NextResponse.json(
      { error: 'Failed to update leave request record' },
      { status: 500 }
    );
  }
}

// DELETE - Delete leave request
async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = (req as any).user;
    const { id: leaveRequestId } = await params;

    const [deletedLeaveRequest] = await hrDb
      .delete(hrSchema.leaveRequests)
      .where(eq(hrSchema.leaveRequests.id, leaveRequestId))
      .returning();

    if (!deletedLeaveRequest) {
      return NextResponse.json(
        { error: 'Leave request not found' },
        { status: 404 }
      );
    }

    // Log activity
    if (user.hrPersonnelId) {
      try {
        await hrDb.insert(hrSchema.hrActivityLogs).values({
          hrPersonnelId: user.hrPersonnelId,
          action: 'DELETE_LEAVE_REQUEST',
          entityType: 'LEAVE_REQUEST',
          entityId: leaveRequestId,
          details: { deletedRecord: deletedLeaveRequest },
          ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown',
          userAgent: req.headers.get('user-agent') || 'unknown',
        });
      } catch (logError) {
        console.error('Activity log error (non-critical):', logError);
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Leave request deleted successfully',
    });
  } catch (error) {
    console.error('Delete leave request error:', error);
    return NextResponse.json(
      { error: 'Failed to delete leave request record' },
      { status: 500 }
    );
  }
}

const authenticatedGET = withAuth(GET);
const authenticatedPUT = withAuth(requireRole('Admin', 'Manager', 'HR')(PUT));
const authenticatedDELETE = withAuth(requireRole('Admin', 'Manager', 'HR')(DELETE));

export { authenticatedGET as GET, authenticatedPUT as PUT, authenticatedDELETE as DELETE };
