import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { hrDb, hrSchema, mainDb, mainSchema } from '@/lib/db';
import { eq, desc, like, or, and, inArray } from 'drizzle-orm';

// GET - Fetch employees from HR database employees table
async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    
    const search = searchParams.get('search');
    const departmentId = searchParams.get('departmentId');
    const status = searchParams.get('status') || 'Active';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '100');
    const offset = (page - 1) * limit;

    // Add filters
    let conditions = [];

    if (status) {
      conditions.push(eq(hrSchema.employees.status, status));
    }

    if (departmentId) {
      conditions.push(eq(hrSchema.employees.departmentId, departmentId));
    }

    if (search) {
      conditions.push(
        or(
          like(hrSchema.employees.firstName, `%${search}%`),
          like(hrSchema.employees.lastName, `%${search}%`),
          like(hrSchema.employees.email, `%${search}%`)
        )
      );
    }

    // Fetch employees from HR database
    const employees = await hrDb
      .select({
        id: hrSchema.employees.id,
        employeeCode: hrSchema.employees.employeeCode,
        firstName: hrSchema.employees.firstName,
        lastName: hrSchema.employees.lastName,
        email: hrSchema.employees.email,
        phone: hrSchema.employees.phone,
        jobTitle: hrSchema.employees.jobTitle,
        departmentId: hrSchema.employees.departmentId,
        status: hrSchema.employees.status,
        hireDate: hrSchema.employees.hireDate,
        profileImageUrl: hrSchema.employees.profileImageUrl,
      })
      .from(hrSchema.employees)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(hrSchema.employees.createdAt))
      .limit(limit)
      .offset(offset);

    // Get unique department IDs
    const deptIds = [...new Set(employees.map(e => e.departmentId).filter(Boolean))] as string[];
    
    // Fetch department names from main DB
    const departments = deptIds.length > 0 ? await mainDb
      .select({
        id: mainSchema.departments.id,
        name: mainSchema.departments.name,
      })
      .from(mainSchema.departments)
      .where(inArray(mainSchema.departments.id, deptIds)) : [];

    const deptMap = new Map(departments.map(d => [d.id, d.name]));

    // Get all employee emails to fetch their roles
    const employeeEmails = employees.map(e => e.email);
    
    // Fetch user IDs and roles from main DB
    const userRolesData = employeeEmails.length > 0 ? await mainDb
      .select({
        email: mainSchema.users.email,
        userId: mainSchema.users.id,
        departmentId: mainSchema.users.departmentId,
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
      .where(inArray(mainSchema.users.email, employeeEmails)) : [];

    // Build employee role map (email -> role)
    const employeeRoleMap = new Map<string, string>();
    userRolesData.forEach(r => {
      if (r.email && r.roleName) {
        // If employee already has a role, keep the higher priority one
        const currentRole = employeeRoleMap.get(r.email);
        if (!currentRole) {
          employeeRoleMap.set(r.email, r.roleName);
        } else {
          // Priority: Admin > Manager > HR > other
          if (r.roleName === 'Admin') {
            employeeRoleMap.set(r.email, r.roleName);
          } else if (r.roleName === 'Manager' && currentRole !== 'Admin') {
            employeeRoleMap.set(r.email, r.roleName);
          } else if (r.roleName === 'HR' && !['Admin', 'Manager'].includes(currentRole)) {
            employeeRoleMap.set(r.email, r.roleName);
          }
        }
      }
    });

    // Map to simplified format for frontend
    const mappedEmployees = employees.map(emp => ({
      id: emp.id,
      name: `${emp.firstName} ${emp.lastName}`,
      email: emp.email,
      department: emp.departmentId ? deptMap.get(emp.departmentId) || 'Unknown Department' : 'No Department',
      departmentId: emp.departmentId,
      jobTitle: emp.jobTitle || 'N/A',
      role: employeeRoleMap.get(emp.email) || 'Employee',
      employeeCode: emp.employeeCode,
      phone: emp.phone,
      status: emp.status,
    }));

    return NextResponse.json(mappedEmployees);
  } catch (error) {
    console.error('Fetch HR employees error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch employees' },
      { status: 500 }
    );
  }
}

const authenticatedGET = withAuth(GET);

export { authenticatedGET as GET };
