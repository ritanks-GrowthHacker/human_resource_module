import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { mainDb, mainSchema } from '@/lib/db';
import { eq, asc } from 'drizzle-orm';

// GET - Fetch all departments
async function GET(req: NextRequest) {
  try {
    const departments = await mainDb
      .select({
        id: mainSchema.departments.id,
        name: mainSchema.departments.name,
        description: mainSchema.departments.description,
        colorCode: mainSchema.departments.colorCode,
        sortOrder: mainSchema.departments.sortOrder,
        isActive: mainSchema.departments.isActive,
      })
      .from(mainSchema.departments)
      .where(eq(mainSchema.departments.isActive, true))
      .orderBy(asc(mainSchema.departments.sortOrder), asc(mainSchema.departments.name));

    return NextResponse.json(departments);
  } catch (error) {
    console.error('Fetch departments error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch departments' },
      { status: 500 }
    );
  }
}

const authenticatedGET = withAuth(GET);

export { authenticatedGET as GET };
