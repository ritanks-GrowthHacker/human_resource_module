import { NextRequest, NextResponse } from 'next/server';
import { authenticateHRUser } from '@/lib/auth/middleware';
import { hrDb, hrSchema } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const user = await authenticateHRUser(req);

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Log the logout activity (only if hrPersonnelId exists)
    if (user.hrPersonnelId) {
      try {
        await hrDb.insert(hrSchema.hrActivityLogs).values({
          hrPersonnelId: user.hrPersonnelId,
          action: 'LOGOUT',
          entityType: 'AUTH',
          entityId: user.userId,
          details: { email: user.email, logoutTime: new Date().toISOString() },
          ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown',
          userAgent: req.headers.get('user-agent') || 'unknown',
        });
      } catch (logError) {
        // Don't fail logout if logging fails
        console.error('Failed to log logout activity:', logError);
      }
    }

    return NextResponse.json(
      { success: true, message: 'Logged out successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Logout error:', error);
    return NextResponse.json(
      { error: 'An error occurred during logout' },
      { status: 500 }
    );
  }
}
