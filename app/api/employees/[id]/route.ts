import { NextRequest, NextResponse } from 'next/server';
import { withAuth, requireRole } from '@/lib/auth/middleware';
import { hrDb, hrSchema } from '@/lib/db';
import { eq } from 'drizzle-orm';

async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const employeeId = params.id;

    const [employee] = await hrDb
      .select()
      .from(hrSchema.employees)
      .where(eq(hrSchema.employees.id, employeeId))
      .limit(1);

    if (!employee) {
      return NextResponse.json(
        { error: 'Employee not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: employee,
    });
  } catch (error) {
    console.error('Fetch employee error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch employee' },
      { status: 500 }
    );
  }
}

async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = (req as any).user;
    const employeeId = params.id;
    const body = await req.json();

    const [existingEmployee] = await hrDb
      .select()
      .from(hrSchema.employees)
      .where(eq(hrSchema.employees.id, employeeId))
      .limit(1);

    if (!existingEmployee) {
      return NextResponse.json(
        { error: 'Employee not found' },
        { status: 404 }
      );
    }

    const updateData: any = {
      ...body,
      updatedAt: new Date(),
      updatedBy: user.hrPersonnelId,
    };

    // Remove fields that shouldn't be updated directly
    delete updateData.id;
    delete updateData.createdAt;
    delete updateData.createdBy;

    const [updatedEmployee] = await hrDb
      .update(hrSchema.employees)
      .set(updateData)
      .where(eq(hrSchema.employees.id, employeeId))
      .returning();

    // Log activity
    await hrDb.insert(hrSchema.hrActivityLogs).values({
      hrPersonnelId: user.hrPersonnelId,
      action: 'UPDATE_EMPLOYEE',
      entityType: 'EMPLOYEE',
      entityId: employeeId,
      details: { changes: updateData },
      ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown',
      userAgent: req.headers.get('user-agent') || 'unknown',
    });

    return NextResponse.json({
      success: true,
      message: 'Employee updated successfully',
      data: updatedEmployee,
    });
  } catch (error) {
    console.error('Update employee error:', error);
    return NextResponse.json(
      { error: 'Failed to update employee' },
      { status: 500 }
    );
  }
}

async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = (req as any).user;
    const employeeId = params.id;

    const [deletedEmployee] = await hrDb
      .delete(hrSchema.employees)
      .where(eq(hrSchema.employees.id, employeeId))
      .returning();

    if (!deletedEmployee) {
      return NextResponse.json(
        { error: 'Employee not found' },
        { status: 404 }
      );
    }

    // Log activity
    await hrDb.insert(hrSchema.hrActivityLogs).values({
      hrPersonnelId: user.hrPersonnelId,
      action: 'DELETE_EMPLOYEE',
      entityType: 'EMPLOYEE',
      entityId: employeeId,
      details: { deletedEmployee },
      ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown',
      userAgent: req.headers.get('user-agent') || 'unknown',
    });

    return NextResponse.json({
      success: true,
      message: 'Employee deleted successfully',
    });
  } catch (error) {
    console.error('Delete employee error:', error);
    return NextResponse.json(
      { error: 'Failed to delete employee' },
      { status: 500 }
    );
  }
}

const authenticatedGET = withAuth(GET);
const authenticatedPUT = requireRole('Admin', 'Manager')(PUT);
const authenticatedDELETE = requireRole('Admin')(DELETE);

export { authenticatedGET as GET, authenticatedPUT as PUT, authenticatedDELETE as DELETE };
