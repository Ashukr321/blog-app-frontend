"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import AuthHeader from "@/components/common/AuthHeader";
import FormField from "@/components/common/FormField";
import PasswordInput from "@/components/common/PasswordInput";
import { useAuth } from "@/providers/AuthProvider";
import { login } from "@/services";
import { errorMessage } from "@/utils/apiClient";
import { loginSchema, type LoginInput } from "@/validations";

// Only allow same-site relative redirects.
const safeNext = (next: string | null) =>
    next?.startsWith("/") && !next.startsWith("//") ? next : "/";

function LoginForm() {
    const router = useRouter();
    const next = safeNext(useSearchParams().get("next"));
    const { signIn } = useAuth();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<unknown>(null);
    const { register, handleSubmit, formState } = useForm<LoginInput>({
        resolver: zodResolver(loginSchema),
    });
    const { errors } = formState;

    return (
        <form
            onSubmit={handleSubmit(async (v) => {
                setBusy(true);
                setError(null);
                try {
                    await signIn(await login(v));
                    router.replace(next);
                } catch (e) {
                    setError(e);
                    setBusy(false);
                }
            })}
            className="grid gap-4"
            noValidate
        >
            <FormField id="email" label="Email" error={errors.email?.message}>
                <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    className="h-11"
                    aria-invalid={!!errors.email}
                    {...register("email")}
                />
            </FormField>
            <FormField
                id="password"
                label="Password"
                error={errors.password?.message}
            >
                <PasswordInput
                    id="password"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className="h-11"
                    aria-invalid={!!errors.password}
                    {...register("password")}
                />
            </FormField>
            {!!error && (
                <p
                    role="alert"
                    className="bg-destructive/10 text-destructive rounded-lg px-3 py-2 text-sm"
                >
                    {errorMessage(error)}
                </p>
            )}
            <Button type="submit" className="h-11" disabled={busy}>
                {busy && <Loader2 className="animate-spin" />}
                {busy ? "Signing in…" : "Sign in"}
            </Button>
        </form>
    );
}

export default function LoginPage() {
    return (
        <>
            <AuthHeader
                title="Welcome back"
                description="Sign in to like, comment and write posts."
            />
            <Suspense>
                <LoginForm />
            </Suspense>
            <p className="text-muted-foreground mt-6 text-center text-sm">
                No account?{" "}
                <Link
                    href="/register"
                    className="text-foreground font-medium underline-offset-4 hover:underline"
                >
                    Create one
                </Link>
            </p>
        </>
    );
}
