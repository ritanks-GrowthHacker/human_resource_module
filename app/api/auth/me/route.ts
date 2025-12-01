import { NextRequest, NextResponse } from 'next/server';
import { authenticateHRUser } from '@/lib/auth/middleware';
import { mainDb, mainSchema } from '@/lib/db';
import { eq, and } from 'drizzle-orm';

export async function GET(req: NextRequest) {
  try {
    const user = await authenticateHRUser(req);

    if (!user) {
      return NextResponse.json(
        { authenticated: false },
        { status: 401 }
      );
    }

    // Fetch full user data from main database
    const [userData] = await mainDb
      .select({
        id: mainSchema.users.id,
        name: mainSchema.users.name,
        email: mainSchema.users.email,
        profileImage: mainSchema.users.profileImage,
        profilePictureUrl: mainSchema.users.profilePictureUrl,
        departmentId: mainSchema.users.departmentId,
        organizationId: mainSchema.users.organizationId,
      })
      .from(mainSchema.users)
      .where(eq(mainSchema.users.id, user.userId))
      .limit(1);

    if (!userData) {
      return NextResponse.json(
        { authenticated: false },
        { status: 401 }
      );
    }

    // Fetch department name
    let departmentName = 'Unknown';
    if (userData.departmentId) {
      const [dept] = await mainDb
        .select({ name: mainSchema.departments.name })
        .from(mainSchema.departments)
        .where(eq(mainSchema.departments.id, userData.departmentId))
        .limit(1);
      
      if (dept) {
        departmentName = dept.name;
      }
    }

    // Fetch user's role from user_department_roles
    let role = user.role; // Use token role as default
    if (userData.departmentId) {
      const userRoles = await mainDb
        .select({
          roleName: mainSchema.globalRoles.name,
        })
        .from(mainSchema.userDepartmentRoles)
        .leftJoin(
          mainSchema.globalRoles,
          eq(mainSchema.userDepartmentRoles.roleId, mainSchema.globalRoles.id)
        )
        .where(
          and(
            eq(mainSchema.userDepartmentRoles.userId, userData.id),
            eq(mainSchema.userDepartmentRoles.departmentId, userData.departmentId)
          )
        );

      if (userRoles.length > 0) {
        const roleNames = userRoles.map(r => r.roleName).filter(Boolean);
        
        // Priority: Admin > Manager > HR
        if (roleNames.includes('Admin')) {
          role = 'Admin';
        } else if (roleNames.includes('Manager')) {
          role = 'Manager';
        } else if (roleNames.includes('HR')) {
          role = 'HR';
        } else if (roleNames.length > 0) {
          role = roleNames[0] as any;
        }
      }
    }

    return NextResponse.json(
      {
        authenticated: true,
        user: {
          id: userData.id,
          name: userData.name,
          email: userData.email,
          role: role,
          hrPersonnelId: user.hrPersonnelId,
          profileImage: userData.profileImage || userData.profilePictureUrl || null,
          department: departmentName,
          organizationId: userData.organizationId,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Auth check error:', error);
    return NextResponse.json(
      { authenticated: false },
      { status: 401 }
    );
  }
}
