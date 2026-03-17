'use client';

import { AppSidebar } from "@/components/layout/sidebar";
import { AppHeader } from "@/components/layout/header";
import { SidebarProvider, Sidebar, SidebarInset } from "@/components/ui/sidebar";
import { AuthGuard } from "@/components/auth-guard";
import { InstructorQrSection } from "@/components/instructor-qr-section";

export default function QrGeneratorPage() {
    return (
        <AuthGuard requiredRole="instructor">
            <SidebarProvider>
                <Sidebar>
                    <AppSidebar />
                </Sidebar>
                <SidebarInset>
                    <AppHeader />
                    <main className="p-4 lg:p-8 space-y-6 max-w-4xl mx-auto w-full">
                        <div className="space-y-0.5">
                            <h2 className="text-2xl font-bold tracking-tight">QR Generator</h2>
                            <p className="text-muted-foreground">
                                Generate secure session QR codes for your students to scan.
                            </p>
                        </div>
                        <InstructorQrSection />
                    </main>
                </SidebarInset>
            </SidebarProvider>
        </AuthGuard>
    );
}
