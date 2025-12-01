import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth/middleware';
import { mainDb, mainSchema } from '@/lib/db';
import { eq } from 'drizzle-orm';

// GET - Fetch single user
async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: userId } = await params;

    const [user] = await mainDb
      .select({
        id: mainSchema.users.id,
        name: mainSchema.users.name,
        email: mainSchema.users.email,
        phone: mainSchema.users.phone,
        jobTitle: mainSchema.users.jobTitle,
        location: mainSchema.users.location,
        dateOfBirth: mainSchema.users.dateOfBirth,
        profilePictureUrl: mainSchema.users.profilePictureUrl,
        about: mainSchema.users.about,
        department: mainSchema.users.department,
      })
      .from(mainSchema.users)
      .where(eq(mainSchema.users.id, userId))
      .limit(1);

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(user);
  } catch (error) {
    console.error('Fetch user error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch user' },
      { status: 500 }
    );
  }
}

// PUT - Update user
async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: userId } = await params;
    const body = await req.json();

    const { hireDate, terminationDate } = body;

    const updateData: any = {};

    if (hireDate !== undefined) updateData.hireDate = hireDate || null;
    if (terminationDate !== undefined) updateData.terminationDate = terminationDate || null;

    const [updatedUser] = await mainDb
      .update(mainSchema.users)
      .set(updateData)
      .where(eq(mainSchema.users.id, userId))
      .returning();

    if (!updatedUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'User updated successfully',
      data: updatedUser,
    });
  } catch (error) {
    console.error('Update user error:', error);
    return NextResponse.json(
      { error: 'Failed to update user' },
      { status: 500 }
    );
  }
}

const authenticatedGET = withAuth(GET);
const authenticatedPUT = withAuth(PUT);

export { authenticatedGET as GET, authenticatedPUT as PUT };
