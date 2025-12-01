import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { hrDb, hrSchema, mainDb, mainSchema } from '@/lib/db';
import { eq } from 'drizzle-orm';

// GET - Fetch single employee by ID
async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: employeeId } = await params;

    // Fetch user from main database
    const [user] = await mainDb
      .select({
        id: mainSchema.users.id,
        name: mainSchema.users.name,
        email: mainSchema.users.email,
        phone: mainSchema.users.phone,
        jobTitle: mainSchema.users.jobTitle,
        departmentId: mainSchema.users.departmentId,
        dateOfBirth: mainSchema.users.dateOfBirth,
        location: mainSchema.users.location,
        about: mainSchema.users.about,
        profileImage: mainSchema.users.profileImage,
        profilePictureUrl: mainSchema.users.profilePictureUrl,
      })
      .from(mainSchema.users)
      .where(eq(mainSchema.users.id, employeeId))
      .limit(1);

    if (!user) {
      return NextResponse.json(
        { error: 'Employee not found' },
        { status: 404 }
      );
    }

    // Fetch department name from main DB
    let departmentName = 'No Department';
    if (user.departmentId) {
      const [dept] = await mainDb
        .select({
          name: mainSchema.departments.name,
        })
        .from(mainSchema.departments)
        .where(eq(mainSchema.departments.id, user.departmentId))
        .limit(1);
      
      if (dept) {
        departmentName = dept.name;
      }
    }

    // Fetch user role from main DB
    let roleName = 'Employee';
    const [userData] = await mainDb
      .select({
        roleName: mainSchema.globalRoles.name,
      })
      .from(mainSchema.users)
      .leftJoin(
        mainSchema.userDepartmentRoles,
        eq(mainSchema.userDepartmentRoles.userId, mainSchema.users.id)
      )
      .leftJoin(
        mainSchema.globalRoles,
        eq(mainSchema.userDepartmentRoles.roleId, mainSchema.globalRoles.id)
      )
      .where(eq(mainSchema.users.id, employeeId))
      .limit(1);

    if (userData?.roleName) {
      roleName = userData.roleName;
    }

    // Try to get HR data if exists
    const [hrEmployee] = await hrDb
      .select({
        hireDate: hrSchema.employees.hireDate,
        terminationDate: hrSchema.employees.terminationDate,
      })
      .from(hrSchema.employees)
      .where(eq(hrSchema.employees.email, user.email))
      .limit(1);

    // Return user data
    return NextResponse.json({
      id: user.id,
      name: user.name,
      email: user.email,
      department: departmentName,
      departmentId: user.departmentId,
      jobTitle: user.jobTitle || 'N/A',
      role: roleName,
      phone: user.phone,
      dateOfBirth: user.dateOfBirth,
      location: user.location,
      about: user.about,
      hireDate: hrEmployee?.hireDate || null,
      terminationDate: hrEmployee?.terminationDate || null,
    });
  } catch (error) {
    console.error('Fetch employee error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch employee' },
      { status: 500 }
    );
  }
}

// PUT - Update employee
async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: employeeId } = await params;
    const body = await req.json();

    const { hireDate, terminationDate } = body;

    // Get user email from main DB
    const [user] = await mainDb
      .select({
        email: mainSchema.users.email,
      })
      .from(mainSchema.users)
      .where(eq(mainSchema.users.id, employeeId))
      .limit(1);

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Check if employee exists in HR DB
    const [existingEmployee] = await hrDb
      .select({ id: hrSchema.employees.id })
      .from(hrSchema.employees)
      .where(eq(hrSchema.employees.email, user.email))
      .limit(1);

    if (!existingEmployee) {
      return NextResponse.json(
        { error: 'Employee not found in HR database' },
        { status: 404 }
      );
    }

    const updateData: any = { updatedAt: new Date() };

    if (hireDate !== undefined) updateData.hireDate = hireDate || null;
    if (terminationDate !== undefined) updateData.terminationDate = terminationDate || null;

    const [updatedEmployee] = await hrDb
      .update(hrSchema.employees)
      .set(updateData)
      .where(eq(hrSchema.employees.email, user.email))
      .returning();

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

const authenticatedGET = withAuth(GET);
const authenticatedPUT = withAuth(PUT);

export { authenticatedGET as GET, authenticatedPUT as PUT };
