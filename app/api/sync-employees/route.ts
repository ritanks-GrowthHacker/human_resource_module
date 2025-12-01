import { NextRequest, NextResponse } from 'next/server';
import { withAuth, requireRole } from '@/lib/auth/middleware';
import { mainDb, mainSchema, hrDb, hrSchema } from '@/lib/db';
import { eq, and, inArray } from 'drizzle-orm';

// POST - Sync users from main DB to HR employees table
async function POST(req: NextRequest) {
  try {
    const user = (req as any).user;

    // Get all users from organization
    const users = await mainDb
      .select({
        id: mainSchema.users.id,
        name: mainSchema.users.name,
        email: mainSchema.users.email,
        phone: mainSchema.users.phone,
        jobTitle: mainSchema.users.jobTitle,
        departmentId: mainSchema.users.departmentId,
        profileImage: mainSchema.users.profileImage,
        createdAt: mainSchema.users.createdAt,
      })
      .from(mainSchema.users)
      .where(
        user.organizationId 
          ? eq(mainSchema.users.organizationId, user.organizationId)
          : undefined
      );

    if (users.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No users to sync',
        synced: 0,
      });
    }

    // Get existing employees to avoid duplicates (check by email)
    const existingEmployees = users.length > 0 ? await hrDb
      .select({ id: hrSchema.employees.id, email: hrSchema.employees.email })
      .from(hrSchema.employees)
      .where(inArray(hrSchema.employees.email, users.map(u => u.email))) : [];

    const existingEmails = new Set(existingEmployees.map(e => e.email));
    
    // Filter out users that already exist
    const usersToSync = users.filter(u => !existingEmails.has(u.email));

    if (usersToSync.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'All users already synced',
        synced: 0,
        total: users.length,
      });
    }

    // Generate employee codes
    const lastEmployee = await hrDb
      .select({ employeeCode: hrSchema.employees.employeeCode })
      .from(hrSchema.employees)
      .orderBy(hrSchema.employees.createdAt)
      .limit(1);

    let lastCode = 1000;
    if (lastEmployee.length > 0 && lastEmployee[0].employeeCode) {
      const match = lastEmployee[0].employeeCode.match(/\d+$/);
      if (match) {
        lastCode = parseInt(match[0]);
      }
    }

    // Create employees
    const newEmployees = usersToSync.map((u, index) => {
      const nameParts = u.name.split(' ');
      const firstName = nameParts[0] || 'Unknown';
      const lastName = nameParts.slice(1).join(' ') || 'User';

      return {
        employeeCode: `EMP${String(lastCode + index + 1).padStart(4, '0')}`,
        firstName,
        lastName,
        email: u.email,
        phone: u.phone || null,
        jobTitle: u.jobTitle || 'Employee',
        departmentId: u.departmentId || null,
        hireDate: new Date().toISOString().split('T')[0],
        status: 'Active',
        profileImageUrl: u.profileImage || null,
        createdBy: user.hrPersonnelId || null,
      };
    });

    await hrDb.insert(hrSchema.employees).values(newEmployees);

    return NextResponse.json({
      success: true,
      message: `Successfully synced ${newEmployees.length} employees`,
      synced: newEmployees.length,
      total: users.length,
    });
  } catch (error) {
    console.error('Sync employees error:', error);
    return NextResponse.json(
      { error: 'Failed to sync employees' },
      { status: 500 }
    );
  }
}

const authenticatedPOST = requireRole('Admin', 'Manager')(POST);

export { authenticatedPOST as POST };
