import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from './jwt';

export async function authenticateHRUser(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }

    const token = authHeader.substring(7);
    const payload = verifyToken(token);
    
    return payload;
  } catch (error) {
    return null;
  }
}

export function withAuth(handler: (req: NextRequest, context: any) => Promise<NextResponse>) {
  return async (req: NextRequest, context: any) => {
    const user = await authenticateHRUser(req);
    
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized. Please login.' },
        { status: 401 }
      );
    }

    // Attach user to request for use in handler
    (req as any).user = user;
    
    return handler(req, context);
  };
}

export function requireRole(...roles: Array<'Admin' | 'Manager' | 'HR'>) {
  return (handler: (req: NextRequest, context: any) => Promise<NextResponse>) => {
    return withAuth(async (req: NextRequest, context: any) => {
      const user = (req as any).user;
      
      if (!roles.includes(user.role)) {
        return NextResponse.json(
          { error: 'Forbidden. Insufficient permissions.' },
          { status: 403 }
        );
      }
      
      return handler(req, context);
    });
  };
}
