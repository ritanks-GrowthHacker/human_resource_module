import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { hrDb, hrSchema } from '@/lib/db';
import { eq } from 'drizzle-orm';

// GET - Fetch all leave types
async function GET(req: NextRequest) {
  try {
    const leaveTypes = await hrDb
      .select()
      .from(hrSchema.leaveTypes)
      .where(eq(hrSchema.leaveTypes.isActive, true))
      .orderBy(hrSchema.leaveTypes.name);

    return NextResponse.json(leaveTypes);
  } catch (error) {
    console.error('Fetch leave types error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch leave types' },
      { status: 500 }
    );
  }
}

const authenticatedGET = withAuth(GET);

export { authenticatedGET as GET };
