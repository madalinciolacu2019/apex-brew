import { getCurrentUser } from '@/lib/auth';

export type AuthenticatedUser = {
  id: string;
  email?: string;
  user_metadata: {
    role: 'CEO' | 'ADMIN' | 'MANAGER' | 'KITCHEN' | 'STAFF' | 'EMPLOYEE' | 'CUSTOMER';
    is_vip?: boolean;
    full_name?: string;
  };
};

export async function verifyAuth(_req: Request): Promise<{ user: AuthenticatedUser | null; error: string | null }> {
  const user = await getCurrentUser();
  if (!user) {
    return { user: null, error: 'Authentication required' };
  }

  return {
    user: {
      id: user.id,
      email: user.email,
      user_metadata: {
        role: user.role === 'ADMIN' ? 'CEO' : user.role,
        is_vip: user.loyalty?.tier === 'CHAMPION' || user.loyalty?.tier === 'LEGEND',
        full_name: user.fullName,
      },
    },
    error: null,
  };
}
