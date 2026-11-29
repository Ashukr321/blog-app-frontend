"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { getMyProfile } from "@/services";
import type { Profile } from "@/types/post";
import {
    AUTH_LOGOUT_EVENT,
    tokenExpiresAt,
    tokenStore,
} from "@/utils/apiClient";

type Auth = {
    /** `undefined` while checking the stored token, `null` for guests. */
    me: Profile | null | undefined;
    setMe: (me: Profile | null) => void;
    /** Save a new token (after login/register) and load the profile. */
    signIn: (token: string) => Promise<void>;
    logout: () => void;
};

const AuthContext = createContext<Auth | null>(null);

export function useAuth() {
    const auth = useContext(AuthContext);
    if (!auth) throw new Error("useAuth must be used inside <AuthProvider>");
    return auth;
}

export default function AuthProvider({
    children,
}: {
    children: React.ReactNode;
}) {
    const [me, setMe] = useState<Profile | null | undefined>(undefined);
    const router = useRouter();
    const pathname = usePathname();

    // Runs after hydration, so the server and first client render both show "checking".
    useEffect(() => {
        (tokenStore.get() ? getMyProfile() : Promise.resolve(null)).then(
            setMe,
            () => setMe(null),
        );
    }, []);

    // Tokens last 1h with no refresh token: log out the moment it expires (or the API rejects it),
    // and send the user to login so they can come straight back to what they were doing.
    useEffect(() => {
        if (!me) return;
        const onExpired = () => {
            setMe(null);
            toast.info("Your session expired. Please sign in again.");
            router.push(`/login?next=${encodeURIComponent(pathname)}`);
        };
        window.addEventListener(AUTH_LOGOUT_EVENT, onExpired);
        const exp = tokenExpiresAt(tokenStore.get() ?? "");
        const timer =
            exp &&
            setTimeout(
                () => {
                    tokenStore.clear();
                    onExpired();
                },
                // setTimeout caps at ~24.8 days; tokens here last 1h.
                Math.min(exp - Date.now(), 2 ** 31 - 1),
            );
        return () => {
            window.removeEventListener(AUTH_LOGOUT_EVENT, onExpired);
            if (timer) clearTimeout(timer);
        };
    }, [me, router, pathname]);

    const signIn = async (token: string) => {
        tokenStore.set(token);
        setMe(await getMyProfile());
    };

    const logout = () => {
        tokenStore.clear();
        setMe(null);
    };

    return (
        <AuthContext.Provider value={{ me, setMe, signIn, logout }}>
            {children}
        </AuthContext.Provider>
    );
}
