'use client';

import { useAuth } from '@/context/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, User as UserIcon, Phone, Home, Shield } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import Image from 'next/image';
import type { User } from '@/lib/types';
import { useDoc } from '@/hooks/use-data';

export default function ProfilePage() {
  const { user: authUser, isLoading: isAuthLoading } = useAuth();

  // Optionally fetch fresh data if needed, or just use authUser
  // const { data: userData, isLoading: isUserDataLoading } = useDoc<User>(authUser ? `/users/${authUser._id}` : null);
  // For now, let's use authUser, assuming it has enough info, or if not, we can fetch.
  // The User interface in AuthContext might be partial. 

  // Let's rely on useDoc to get full profile including potentially updated fields
  const { data: userData, isLoading: isUserDataLoading } = useDoc<User>(authUser ? `/users/${authUser._id}` : null);

  const isLoading = isAuthLoading || isUserDataLoading;

  if (isLoading) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!userData) {
    return <p>Could not load profile information.</p>
  }

  // faceTemplate is a 128-d number array (not a URL) — always use pravatar placeholder
  const avatarUrl = `https://i.pravatar.cc/150?u=${userData._id}`;
  const displayName = `${userData.firstName} ${userData.lastName}`;

  return (
    <div className='grid md:grid-cols-1 gap-6'>
      <div className='space-y-6'>
        <Card>
          <CardHeader className="flex flex-row items-center gap-4">
            <Avatar className="h-20 w-20">
              <AvatarImage asChild src={avatarUrl}>
                <Image src={avatarUrl} alt={displayName} width={80} height={80} data-ai-hint="person portrait" />
              </AvatarImage>
              <AvatarFallback className="text-3xl">{displayName.charAt(0)}</AvatarFallback>
            </Avatar>
            <div>
              <CardTitle className="text-3xl">{displayName}</CardTitle>
              <CardDescription>
                {userData.email} {userData.role && <span className="capitalize ml-2 px-2 py-1 bg-primary/10 text-primary rounded-full text-xs">{userData.role}</span>}
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-6 pt-6">
            <div className="border-t border-border pt-4 space-y-4">
              <h3 className="font-medium flex items-center gap-2"><UserIcon /> Personal Information</h3>
              <div className='flex items-center gap-3 pl-8'>
                <Phone className='text-muted-foreground' />
                {/* @ts-ignore: User type update pending for phoneNumber */}
                <span>{userData.phoneNumber || 'Not provided'}</span>
              </div>
              <div className='flex items-start gap-3 pl-8'>
                <Home className='text-muted-foreground mt-1' />
                {/* @ts-ignore: User type update pending for address */}
                <span className='flex-1'>{userData.address || 'Not provided'}</span>
              </div>
            </div>

            {userData.role === 'student' && (
              <div className="border-t border-border pt-4 space-y-4">
                <h3 className='font-medium flex items-center gap-2'><Shield /> Guardian Information</h3>
                <div className='flex items-center gap-3 pl-8'>
                  <UserIcon className='text-muted-foreground' />
                  {/* @ts-ignore: User type update pending for parentName */}
                  <span>{userData.parentName || 'Not provided'}</span>
                </div>
                <div className='flex items-center gap-3 pl-8'>
                  <Phone className='text-muted-foreground' />
                  {/* @ts-ignore: User type update pending for parentPhoneNumber */}
                  <span>{userData.parentPhoneNumber || 'Not provided'}</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
