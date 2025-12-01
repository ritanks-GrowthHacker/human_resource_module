import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { hrDb, hrSchema } from '@/lib/db';
import { eq, and, sql } from 'drizzle-orm';

async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const attendanceId = params.id;

    const [attendanceRecord] = await hrDb
      .select({
        attendance: hrSchema.attendance,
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
      .from(hrSchema.attendance)
      .leftJoin(hrSchema.employees, eq(hrSchema.attendance.employeeId, hrSchema.employees.id))
      .where(eq(hrSchema.attendance.id, attendanceId))
      .limit(1);

    if (!attendanceRecord) {
      return NextResponse.json(
        { error: 'Attendance record not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: attendanceRecord,
    });
  } catch (error) {
    console.error('Fetch attendance detail error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch attendance record' },
      { status: 500 }
    );
  }
}

async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = (req as any).user;
    const attendanceId = params.id;
    const body = await req.json();

    const { status, workHours, overtimeHours, notes, approvedBy } = body;

    // Check if attendance exists
    const [existingAttendance] = await hrDb
      .select()
      .from(hrSchema.attendance)
      .where(eq(hrSchema.attendance.id, attendanceId))
      .limit(1);

    if (!existingAttendance) {
      return NextResponse.json(
        { error: 'Attendance record not found' },
        { status: 404 }
      );
    }

    const updateData: any = {
      updatedAt: new Date(),
    };

    if (status) updateData.status = status;
    if (workHours !== undefined) updateData.workHours = workHours;
    if (overtimeHours !== undefined) updateData.overtimeHours = overtimeHours;
    if (notes !== undefined) updateData.notes = notes;
    
    if (approvedBy) {
      updateData.approvedBy = approvedBy;
      updateData.approvedAt = new Date();
    }

    const [updatedAttendance] = await hrDb
      .update(hrSchema.attendance)
      .set(updateData)
      .where(eq(hrSchema.attendance.id, attendanceId))
      .returning();

    // Log activity
    await hrDb.insert(hrSchema.hrActivityLogs).values({
      hrPersonnelId: user.hrPersonnelId,
      action: 'UPDATE_ATTENDANCE',
      entityType: 'ATTENDANCE',
      entityId: attendanceId,
      details: { changes: updateData },
      ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown',
      userAgent: req.headers.get('user-agent') || 'unknown',
    });

    return NextResponse.json({
      success: true,
      message: 'Attendance updated successfully',
      data: updatedAttendance,
    });
  } catch (error) {
    console.error('Update attendance error:', error);
    return NextResponse.json(
      { error: 'Failed to update attendance record' },
      { status: 500 }
    );
  }
}

async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = (req as any).user;
    
    // Only Admin can delete attendance records
    if (user.role !== 'Admin') {
      return NextResponse.json(
        { error: 'Only Admin can delete attendance records' },
        { status: 403 }
      );
    }

    const attendanceId = params.id;

    const [deletedAttendance] = await hrDb
      .delete(hrSchema.attendance)
      .where(eq(hrSchema.attendance.id, attendanceId))
      .returning();

    if (!deletedAttendance) {
      return NextResponse.json(
        { error: 'Attendance record not found' },
        { status: 404 }
      );
    }

    // Log activity
    await hrDb.insert(hrSchema.hrActivityLogs).values({
      hrPersonnelId: user.hrPersonnelId,
      action: 'DELETE_ATTENDANCE',
      entityType: 'ATTENDANCE',
      entityId: attendanceId,
      details: { deletedRecord: deletedAttendance },
      ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown',
      userAgent: req.headers.get('user-agent') || 'unknown',
    });

    return NextResponse.json({
      success: true,
      message: 'Attendance record deleted successfully',
    });
  } catch (error) {
    console.error('Delete attendance error:', error);
    return NextResponse.json(
      { error: 'Failed to delete attendance record' },
      { status: 500 }
    );
  }
}

const authenticatedGET = withAuth(GET);
const authenticatedPUT = withAuth(PUT);
const authenticatedDELETE = withAuth(DELETE);

export { authenticatedGET as GET, authenticatedPUT as PUT, authenticatedDELETE as DELETE };
