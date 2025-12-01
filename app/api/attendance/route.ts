import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { hrDb, hrSchema, mainDb, mainSchema } from '@/lib/db';
import { eq, and, gte, lte, desc, inArray } from 'drizzle-orm';
import { sql } from 'drizzle-orm';

// GET - Fetch attendance records with filters
async function GET(req: NextRequest) {
  try {
    const user = (req as any).user;
    const { searchParams } = new URL(req.url);
    
    const employeeId = searchParams.get('employeeId');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const status = searchParams.get('status');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = (page - 1) * limit;

    let conditions = [];

    if (employeeId) {
      conditions.push(eq(hrSchema.attendance.employeeId, employeeId));
    }

    if (startDate) {
      conditions.push(gte(hrSchema.attendance.date, startDate));
    }

    if (endDate) {
      conditions.push(lte(hrSchema.attendance.date, endDate));
    }

    if (status) {
      conditions.push(eq(hrSchema.attendance.status, status));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [attendanceRecords, totalCount] = await Promise.all([
      hrDb
        .select()
        .from(hrSchema.attendance)
        .where(whereClause)
        .orderBy(desc(hrSchema.attendance.date), desc(hrSchema.attendance.checkInTime))
        .limit(limit)
        .offset(offset),
      hrDb
        .select({ count: sql<number>`count(*)` })
        .from(hrSchema.attendance)
        .where(whereClause)
        .then((res) => Number(res[0]?.count || 0)),
    ]);

    // Get unique employee IDs
    const employeeIds = [...new Set(attendanceRecords.map(a => a.employeeId))];

    // Fetch employee data from main DB users table
    const usersData = employeeIds.length > 0 ? await mainDb
      .select({
        id: mainSchema.users.id,
        name: mainSchema.users.name,
        email: mainSchema.users.email,
        jobTitle: mainSchema.users.jobTitle,
      })
      .from(mainSchema.users)
      .where(inArray(mainSchema.users.id, employeeIds)) : [];

    const employeeMap = new Map(usersData.map(e => [e.id, e]));

    // For employees not found in main DB, try HR employees table
    const missingIds = employeeIds.filter(id => !employeeMap.has(id));
    if (missingIds.length > 0) {
      const hrEmployees = await hrDb
        .select({
          id: hrSchema.employees.id,
          firstName: hrSchema.employees.firstName,
          lastName: hrSchema.employees.lastName,
          email: hrSchema.employees.email,
          jobTitle: hrSchema.employees.jobTitle,
        })
        .from(hrSchema.employees)
        .where(inArray(hrSchema.employees.id, missingIds));

      hrEmployees.forEach(emp => {
        employeeMap.set(emp.id, {
          id: emp.id,
          name: `${emp.firstName} ${emp.lastName}`,
          email: emp.email,
          jobTitle: emp.jobTitle,
        });
      });
    }

    // Map attendance with employee data
    const mappedRecords = attendanceRecords.map(attendance => ({
      attendance,
      employee: employeeMap.get(attendance.employeeId) || null,
    }));

    return NextResponse.json({
      success: true,
      data: mappedRecords,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit),
      },
    });
  } catch (error) {
    console.error('Fetch attendance error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch attendance records' },
      { status: 500 }
    );
  }
}

// POST - Mark attendance (check-in or check-out)
async function POST(req: NextRequest) {
  try {
    const user = (req as any).user;
    const body = await req.json();
    const { employeeId, action, date, notes } = body;

    if (!employeeId || !action || !date) {
      return NextResponse.json(
        { error: 'Employee ID, action (check-in/check-out), and date are required' },
        { status: 400 }
      );
    }

    const currentDateTime = new Date();
    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown';

    // Check if attendance record exists for today
    const [existingAttendance] = await hrDb
      .select()
      .from(hrSchema.attendance)
      .where(
        and(
          eq(hrSchema.attendance.employeeId, employeeId),
          eq(hrSchema.attendance.date, date)
        )
      )
      .limit(1);

    if (action === 'check-in') {
      if (existingAttendance) {
        return NextResponse.json(
          { error: 'Employee has already checked in for this date' },
          { status: 400 }
        );
      }

      // Create new attendance record
      const [newAttendance] = await hrDb
        .insert(hrSchema.attendance)
        .values({
          employeeId,
          date,
          checkInTime: currentDateTime,
          status: 'Present',
          locationCheckIn: 'Office', // You can get this from request or make it dynamic
          ipAddressCheckIn: ipAddress,
          notes,
        })
        .returning();

      // Log activity (only if hrPersonnelId exists)
      if (user.hrPersonnelId) {
        try {
          await hrDb.insert(hrSchema.hrActivityLogs).values({
            hrPersonnelId: user.hrPersonnelId,
            action: 'CHECK_IN',
            entityType: 'ATTENDANCE',
            entityId: newAttendance.id,
            details: { employeeId, date, time: currentDateTime.toISOString() },
            ipAddress,
            userAgent: req.headers.get('user-agent') || 'unknown',
          });
        } catch (logError) {
          console.error('Failed to log activity:', logError);
          // Continue anyway - don't fail the check-in
        }
      }

      return NextResponse.json({
        success: true,
        message: 'Check-in successful',
        data: newAttendance,
      });
    } else if (action === 'check-out') {
      if (!existingAttendance) {
        return NextResponse.json(
          { error: 'No check-in record found for this date' },
          { status: 400 }
        );
      }

      if (existingAttendance.checkOutTime) {
        return NextResponse.json(
          { error: 'Employee has already checked out for this date' },
          { status: 400 }
        );
      }

      // Calculate work hours
      const checkInTime = new Date(existingAttendance.checkInTime!);
      const workHoursMs = currentDateTime.getTime() - checkInTime.getTime();
      const workHours = (workHoursMs / (1000 * 60 * 60)).toFixed(2);

      // Update attendance record
      const [updatedAttendance] = await hrDb
        .update(hrSchema.attendance)
        .set({
          checkOutTime: currentDateTime,
          workHours: workHours,
          locationCheckOut: 'Office',
          ipAddressCheckOut: ipAddress,
          notes: notes || existingAttendance.notes,
          updatedAt: currentDateTime,
        })
        .where(eq(hrSchema.attendance.id, existingAttendance.id))
        .returning();

      // Log activity (only if hrPersonnelId exists)
      if (user.hrPersonnelId) {
        try {
          await hrDb.insert(hrSchema.hrActivityLogs).values({
            hrPersonnelId: user.hrPersonnelId,
            action: 'CHECK_OUT',
            entityType: 'ATTENDANCE',
            entityId: existingAttendance.id,
            details: { employeeId, date, time: currentDateTime.toISOString(), workHours },
            ipAddress,
            userAgent: req.headers.get('user-agent') || 'unknown',
          });
        } catch (logError) {
          console.error('Failed to log activity:', logError);
          // Continue anyway - don't fail the check-out
        }
      }

      return NextResponse.json({
        success: true,
        message: 'Check-out successful',
        data: updatedAttendance,
      });
    } else {
      return NextResponse.json(
        { error: 'Invalid action. Use "check-in" or "check-out"' },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error('Mark attendance error:', error);
    return NextResponse.json(
      { error: 'Failed to mark attendance' },
      { status: 500 }
    );
  }
}

const authenticatedGET = withAuth(GET);
const authenticatedPOST = withAuth(POST);

export { authenticatedGET as GET, authenticatedPOST as POST };
