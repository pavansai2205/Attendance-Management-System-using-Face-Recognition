'use client';

import { AppSidebar } from "@/components/layout/sidebar";
import { AppHeader } from "@/components/layout/header";
import { SidebarProvider, Sidebar, SidebarInset } from "@/components/ui/sidebar";
import { AuthGuard } from "@/components/auth-guard";
import MarksPage from "@/components/marks-page";

export default function Marks() {
    return (
        <AuthGuard>
            <SidebarProvider>
                <Sidebar>
                    <AppSidebar />
                </Sidebar>
                <SidebarInset>
                    <AppHeader />
                    <main className="p-4 lg:p-6 space-y-6">
                        <MarksPage />
                    </main>
                </SidebarInset>
            </SidebarProvider>
        </AuthGuard>
    );
}
