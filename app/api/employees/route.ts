import { NextRequest, NextResponse } from 'next/server';
import { withAuth, requireRole } from '@/lib/auth/middleware';
import { mainDb, mainSchema } from '@/lib/db';
import { eq, desc, like, or, and, inArray } from 'drizzle-orm';

// GET - Fetch employees from users table
async function GET(req: NextRequest) {
  try {
    const user = (req as any).user;
    const { searchParams } = new URL(req.url);
    
    const search = searchParams.get('search');
    const departmentId = searchParams.get('departmentId');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = (page - 1) * limit;

    // Add filters
    let conditions = [];

    if (departmentId) {
      conditions.push(eq(mainSchema.users.departmentId, departmentId));
    }

    if (search) {
      conditions.push(
        or(
          like(mainSchema.users.name, `%${search}%`),
          like(mainSchema.users.email, `%${search}%`)
        )
      );
    }

    // Fetch users
    const users = await mainDb
      .select({
        id: mainSchema.users.id,
        name: mainSchema.users.name,
        email: mainSchema.users.email,
        phone: mainSchema.users.phone,
        jobTitle: mainSchema.users.jobTitle,
        profileImage: mainSchema.users.profileImage,
        profilePictureUrl: mainSchema.users.profilePictureUrl,
        departmentId: mainSchema.users.departmentId,
        createdAt: mainSchema.users.createdAt,
      })
      .from(mainSchema.users)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(mainSchema.users.createdAt))
      .limit(limit)
      .offset(offset);

    if (users.length === 0) {
      return NextResponse.json([]);
    }

    // Get unique department IDs
    const deptIds = [...new Set(users.map(u => u.departmentId).filter(Boolean))] as string[];
    
    // Fetch departments using inArray
    const departments = deptIds.length > 0 ? await mainDb
      .select({
        id: mainSchema.departments.id,
        name: mainSchema.departments.name,
      })
      .from(mainSchema.departments)
      .where(inArray(mainSchema.departments.id, deptIds)) : [];

    const deptMap = new Map(departments.map(d => [d.id, d.name]));

    // Get user roles from user_department_roles
    const userIds = users.map(u => u.id);
    const rolesData = userIds.length > 0 ? await mainDb
      .select({
        userId: mainSchema.userDepartmentRoles.userId,
        roleId: mainSchema.userDepartmentRoles.roleId,
        roleName: mainSchema.globalRoles.name,
      })
      .from(mainSchema.userDepartmentRoles)
      .leftJoin(
        mainSchema.globalRoles,
        eq(mainSchema.userDepartmentRoles.roleId, mainSchema.globalRoles.id)
      )
      .where(inArray(mainSchema.userDepartmentRoles.userId, userIds)) : [];

    // Build user role map
    const userRoleMap = new Map<string, string[]>();
    rolesData.forEach(r => {
      if (!userRoleMap.has(r.userId)) {
        userRoleMap.set(r.userId, []);
      }
      if (r.roleName) {
        userRoleMap.get(r.userId)!.push(r.roleName);
      }
    });

    // Map the data
    const employees = users.map(user => ({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone || 'N/A',
      jobTitle: user.jobTitle || 'N/A',
      department: user.departmentId ? deptMap.get(user.departmentId) || 'Unknown' : 'No Department',
      departmentId: user.departmentId,
      roles: userRoleMap.get(user.id) || [],
      profileImage: user.profileImage || user.profilePictureUrl,
      createdAt: user.createdAt,
    }));

    return NextResponse.json(employees);
  } catch (error) {
    console.error('Fetch employees error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch employees' },
      { status: 500 }
    );
  }
}

// POST - Create employee (Admin/Manager only) - Not implemented for now
async function POST(req: NextRequest) {
  return NextResponse.json(
    { error: 'Creating new employees is not implemented yet' },
    { status: 501 }
  );
}

const authenticatedGET = withAuth(GET);
const authenticatedPOST = requireRole('Admin', 'Manager')(POST);

export { authenticatedGET as GET, authenticatedPOST as POST };
