import { NextRequest, NextResponse } from 'next/server';
import { eq, and } from 'drizzle-orm';
import { mainDb, mainSchema } from '@/lib/db';
import { hrDb, hrSchema } from '@/lib/db';
import { comparePassword } from '@/lib/auth/password';
import { generateToken } from '@/lib/auth/jwt';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    let { email, password } = body;

    // Trim and normalize email
    email = email?.trim().toLowerCase();

    if (!email || !password) {
      console.log('Missing email or password');
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    console.log('Login attempt for email:', email);

    // Step 1: Find user in main database
    const [user] = await mainDb
      .select()
      .from(mainSchema.users)
      .where(eq(mainSchema.users.email, email))
      .limit(1);

    if (!user) {
      console.log('User not found for email:', email);
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    console.log('User found:', user.id, 'Has password hash:', !!user.passwordHash);

    // Check if password hash exists
    if (!user.passwordHash) {
      console.error('User has no password hash:', user.id);
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Step 2: Verify password
    const isPasswordValid = await comparePassword(password, user.passwordHash);
    
    console.log('Password validation result:', isPasswordValid);
    
    if (!isPasswordValid) {
      console.log('Invalid password for user:', user.id);
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Step 3: Check if user has department
    if (!user.departmentId) {
      console.log('User has no department:', user.id);
      return NextResponse.json(
        { error: 'User is not assigned to any department' },
        { status: 403 }
      );
    }

    // Step 4: Get department details
    const [department] = await mainDb
      .select()
      .from(mainSchema.departments)
      .where(eq(mainSchema.departments.id, user.departmentId))
      .limit(1);

    if (!department) {
      console.log('Department not found:', user.departmentId);
      return NextResponse.json(
        { error: 'Department not found' },
        { status: 403 }
      );
    }

    console.log('Department found:', department.name);

    // Step 5: Check if department is HR (case-insensitive partial match)
    const deptNameUpper = department.name.toUpperCase();
    const isHRDepartment = deptNameUpper === 'HUMAN RESOURCE' || 
                           deptNameUpper === 'HUMAN RESOURCES' || 
                           deptNameUpper === 'HR' ||
                           deptNameUpper.includes('HUMAN RESOURCE');
    
    if (!isHRDepartment) {
      console.log('User not in HR department:', department.name);
      return NextResponse.json(
        { error: 'Access denied. Only HR department personnel can login.' },
        { status: 403 }
      );
    }

    // Step 6: Fetch user roles from user_department_roles and global_roles
    let role = 'HR'; // Default role
    let hrPersonnel = null;
    
    try {
      // Get user's roles from user_department_roles
      const userRoles = await mainDb
        .select({
          roleId: mainSchema.userDepartmentRoles.roleId,
          roleName: mainSchema.globalRoles.name,
        })
        .from(mainSchema.userDepartmentRoles)
        .leftJoin(
          mainSchema.globalRoles,
          eq(mainSchema.userDepartmentRoles.roleId, mainSchema.globalRoles.id)
        )
        .where(
          and(
            eq(mainSchema.userDepartmentRoles.userId, user.id),
            eq(mainSchema.userDepartmentRoles.departmentId, user.departmentId!)
          )
        );

      console.log('User roles found:', userRoles);

      // Determine the highest priority role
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
          // Use the first role if none match standard roles
          role = roleNames[0] as any;
        }
      }

      console.log('Selected role:', role);

      // Try to get HR personnel record, but don't require it
      const [personnel] = await hrDb
        .select()
        .from(hrSchema.hrPersonnel)
        .where(
          and(
            eq(hrSchema.hrPersonnel.userId, user.id),
            eq(hrSchema.hrPersonnel.isActive, true)
          )
        )
        .limit(1);
      
      if (personnel) {
        hrPersonnel = personnel;
        console.log('HR personnel found:', personnel.id);
      } else {
        console.log('No HR personnel record found');
      }
    } catch (error) {
      console.log('Error fetching roles (using default role: HR):', error);
    }

    // Step 7: Generate JWT token
    const token = generateToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: role as 'Admin' | 'Manager' | 'HR',
      departmentId: user.departmentId!,
      departmentName: department.name,
      organizationId: user.organizationId || undefined,
      hrPersonnelId: hrPersonnel?.id,
    });

    // Step 8: Log the login activity (if HR personnel exists)
    if (hrPersonnel) {
      try {
        await hrDb.insert(hrSchema.hrActivityLogs).values({
          hrPersonnelId: hrPersonnel.id,
          action: 'LOGIN',
          entityType: 'AUTH',
          entityId: user.id,
          details: { email: user.email, loginTime: new Date().toISOString() },
          ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown',
          userAgent: req.headers.get('user-agent') || 'unknown',
        });
      } catch (logError) {
        console.error('Failed to log activity:', logError);
      }
    }

    console.log('Login successful for user:', user.id);

    // Step 9: Return success response
    return NextResponse.json(
      {
        success: true,
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: role,
          hrPersonnelId: hrPersonnel?.id || null,
          profileImage: user.profileImage || user.profilePictureUrl || null,
          department: department.name,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'An error occurred during login. Please try again.' },
      { status: 500 }
    );
  }
}