import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { hrDb, hrSchema } from '@/lib/db';
import { eq, and, gte, lte, sql } from 'drizzle-orm';

async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const employeeId = searchParams.get('employeeId');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    if (!employeeId || !startDate || !endDate) {
      return NextResponse.json(
        { error: 'Employee ID, start date, and end date are required' },
        { status: 400 }
      );
    }

    // Get attendance records for the period
    const attendanceRecords = await hrDb
      .select()
      .from(hrSchema.attendance)
      .where(
        and(
          eq(hrSchema.attendance.employeeId, employeeId),
          gte(hrSchema.attendance.date, startDate),
          lte(hrSchema.attendance.date, endDate)
        )
      );

    // Calculate statistics
    const totalDays = attendanceRecords.length;
    const presentDays = attendanceRecords.filter(r => r.status === 'Present').length;
    const absentDays = attendanceRecords.filter(r => r.status === 'Absent').length;
    const lateDays = attendanceRecords.filter(r => r.status === 'Late').length;
    const halfDays = attendanceRecords.filter(r => r.status === 'Half-Day').length;
    const onLeaveDays = attendanceRecords.filter(r => r.status === 'On Leave').length;

    const totalWorkHours = attendanceRecords.reduce((sum, r) => {
      return sum + (parseFloat(r.workHours || '0'));
    }, 0);

    const totalOvertimeHours = attendanceRecords.reduce((sum, r) => {
      return sum + (parseFloat(r.overtimeHours || '0'));
    }, 0);

    const averageWorkHours = totalDays > 0 ? (totalWorkHours / totalDays).toFixed(2) : '0';

    return NextResponse.json({
      success: true,
      data: {
        period: { startDate, endDate },
        summary: {
          totalDays,
          presentDays,
          absentDays,
          lateDays,
          halfDays,
          onLeaveDays,
          totalWorkHours: totalWorkHours.toFixed(2),
          totalOvertimeHours: totalOvertimeHours.toFixed(2),
          averageWorkHours,
          attendancePercentage: totalDays > 0 ? ((presentDays / totalDays) * 100).toFixed(2) : '0',
        },
        records: attendanceRecords,
      },
    });
  } catch (error) {
    console.error('Attendance summary error:', error);
    return NextResponse.json(
      { error: 'Failed to generate attendance summary' },
      { status: 500 }
    );
  }
}

const authenticatedGET = withAuth(GET);

export { authenticatedGET as GET };
