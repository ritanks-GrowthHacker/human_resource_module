import { NextRequest, NextResponse } from 'next/server';
import { mainDb, mainSchema } from '@/lib/db';
import { eq } from 'drizzle-orm';
import { withAuth } from '@/lib/auth/middleware';

// GET - Fetch organization logo
async function GET(req: NextRequest) {
  try {
    // In a real scenario, you'd get the organization ID from the authenticated user
    // For now, we'll get the first organization
    const [organization] = await mainDb
      .select({
        name: mainSchema.organizations.name,
      })
      .from(mainSchema.organizations)
      .limit(1);

    if (!organization) {
      return NextResponse.json({
        logoUrl: null,
        name: 'HR Portal',
      });
    }

    return NextResponse.json({
      logoUrl: null, // Logo URL not in schema yet
      name: organization.name || 'HR Portal',
    });
  } catch (error) {
    console.error('Fetch organization logo error:', error);
    return NextResponse.json({
      logoUrl: null,
      name: 'HR Portal',
    });
  }
}

const authenticatedGET = withAuth(GET);

export { authenticatedGET as GET };
