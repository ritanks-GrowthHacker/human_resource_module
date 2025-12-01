import { NextRequest, NextResponse } from 'next/server';
import { withAuth, requireRole } from '@/lib/auth/middleware';
import { hrDb, hrSchema } from '@/lib/db';
import { eq, and } from 'drizzle-orm';

// POST - Approve or Reject leave request
async function POST(req: NextRequest) {
  try {
    const user = (req as any).user;

    if (!user || !user.hrPersonnelId) {
      return NextResponse.json(
        { error: 'Unauthorized: Only HR personnel can review leave requests' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { leaveRequestId, action, reviewNotes } = body;

    if (!leaveRequestId || !action) {
      return NextResponse.json(
        { error: 'Leave request ID and action are required' },
        { status: 400 }
      );
    }

    if (!['approve', 'reject'].includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action. Must be "approve" or "reject"' },
        { status: 400 }
      );
    }

    // Fetch leave request
    const [leaveRequest] = await hrDb
      .select()
      .from(hrSchema.leaveRequests)
      .where(eq(hrSchema.leaveRequests.id, leaveRequestId))
      .limit(1);

    if (!leaveRequest) {
      return NextResponse.json(
        { error: 'Leave request not found' },
        { status: 404 }
      );
    }

    if (leaveRequest.status !== 'Pending') {
      return NextResponse.json(
        { error: `Leave request is already ${leaveRequest.status}` },
        { status: 400 }
      );
    }

    const newStatus = action === 'approve' ? 'Approved' : 'Rejected';

    // Update leave request
    const [updatedLeaveRequest] = await hrDb
      .update(hrSchema.leaveRequests)
      .set({
        status: newStatus,
        reviewedBy: user.hrPersonnelId,
        reviewedAt: new Date(),
        reviewNotes: reviewNotes || null,
        updatedAt: new Date(),
      })
      .where(eq(hrSchema.leaveRequests.id, leaveRequestId))
      .returning();

    // If approved, update leave balance
    if (action === 'approve') {
      const currentYear = new Date(leaveRequest.startDate).getFullYear();
      
      const [balance] = await hrDb
        .select()
        .from(hrSchema.leaveBalance)
        .where(
          and(
            eq(hrSchema.leaveBalance.employeeId, leaveRequest.employeeId),
            eq(hrSchema.leaveBalance.leaveTypeId, leaveRequest.leaveTypeId),
            eq(hrSchema.leaveBalance.year, currentYear)
          )
        )
        .limit(1);

      if (balance) {
        const newTotalUsed = parseFloat(balance.totalUsed || '0') + parseFloat(leaveRequest.totalDays || '0');
        
        await hrDb
          .update(hrSchema.leaveBalance)
          .set({
            totalUsed: newTotalUsed.toString(),
            updatedAt: new Date(),
          })
          .where(eq(hrSchema.leaveBalance.id, balance.id));
      } else {
        // Create balance record if it doesn't exist
        const [leaveType] = await hrDb
          .select()
          .from(hrSchema.leaveTypes)
          .where(eq(hrSchema.leaveTypes.id, leaveRequest.leaveTypeId))
          .limit(1);

        if (leaveType && leaveType.maxDaysPerYear) {
          await hrDb.insert(hrSchema.leaveBalance).values({
            employeeId: leaveRequest.employeeId,
            leaveTypeId: leaveRequest.leaveTypeId,
            year: currentYear,
            totalAllocated: leaveType.maxDaysPerYear.toString(),
            totalUsed: leaveRequest.totalDays,
          });
        }
      }
    }

    // Log activity
    try {
      await hrDb.insert(hrSchema.hrActivityLogs).values({
        hrPersonnelId: user.hrPersonnelId,
        action: action === 'approve' ? 'APPROVE_LEAVE_REQUEST' : 'REJECT_LEAVE_REQUEST',
        entityType: 'LEAVE_REQUEST',
        entityId: leaveRequestId,
        details: { status: newStatus, reviewNotes },
        ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '::1',
        userAgent: req.headers.get('user-agent') || 'unknown',
      });
    } catch (logError) {
      console.error('Activity log error (non-critical):', logError);
    }

    return NextResponse.json({
      success: true,
      message: `Leave request ${action}d successfully`,
      data: updatedLeaveRequest,
    });
  } catch (error) {
    console.error('Review leave request error:', error);
    return NextResponse.json(
      { error: 'Failed to review leave request' },
      { status: 500 }
    );
  }
}

const authenticatedPOST = withAuth(requireRole('Admin', 'Manager', 'HR')(POST));

export { authenticatedPOST as POST };
