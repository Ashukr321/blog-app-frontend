"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/providers/AuthProvider";

// Login-required pages: guests are sent to /login and come back after signing in.
export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const { me } = useAuth();
    const router = useRouter();
    const pathname = usePathname();

    useEffect(() => {
        if (me === null)
            router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }, [me, pathname, router]);

    return (
        <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
            {me ? children : <Skeleton className="h-64 w-full rounded-xl" />}
        </div>
    );
}
