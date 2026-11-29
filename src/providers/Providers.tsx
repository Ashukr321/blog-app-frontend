"use client";

import { Toaster } from "@/components/ui/sonner";
import AuthProvider from "./AuthProvider";

export default function Providers({ children }: { children: React.ReactNode }) {
    return (
        <AuthProvider>
            {children}
            <Toaster richColors position="top-center" />
        </AuthProvider>
    );
}
