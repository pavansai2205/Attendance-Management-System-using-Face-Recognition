'use client';

import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export function NotificationSettings() {
    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between space-x-2">
                <Label htmlFor="email-notifications" className="flex flex-col space-y-1">
                    <span>Email Notifications</span>
                    <span className="font-normal leading-snug text-muted-foreground">
                        Receive emails about your attendance reports and system updates.
                    </span>
                </Label>
                <Switch id="email-notifications" defaultChecked />
            </div>
            <div className="flex items-center justify-between space-x-2">
                <Label htmlFor="system-notifications" className="flex flex-col space-y-1">
                    <span>System Notifications</span>
                    <span className="font-normal leading-snug text-muted-foreground">
                        Receive in-app notifications for important alerts.
                    </span>
                </Label>
                <Switch id="system-notifications" defaultChecked />
            </div>
        </div>
    );
}
