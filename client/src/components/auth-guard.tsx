'use client';

import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';

interface AuthGuardProps {
  children: React.ReactNode;
  requiredRole?: 'student' | 'instructor';
}

export function AuthGuard({ children, requiredRole }: AuthGuardProps) {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // If auth is done loading and there's no user, redirect to login
    if (!isLoading && !user) {
      router.push('/login');
    }
  }, [user, isLoading, router]);

  useEffect(() => {
    if (requiredRole && !isLoading && user) {
      if (user.role !== requiredRole) {
        // If role does not match, redirect to home/dashboard
        router.push('/');
      }
    }
  }, [requiredRole, user, isLoading, router]);


  // Show loading indicator while we're checking for the user
  if (isLoading || !user) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  // If a required role is specified, but the user data doesn't match,
  // we show a loader while redirecting to avoid flashing content.
  if (requiredRole && user?.role !== requiredRole) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }


  // If we have a user (and role check has passed), render the children
  return <>{children}</>;
}
