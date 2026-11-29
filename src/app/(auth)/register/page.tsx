"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import AuthHeader from "@/components/common/AuthHeader";
import FormField from "@/components/common/FormField";
import PasswordInput from "@/components/common/PasswordInput";
import { useAuth } from "@/providers/AuthProvider";
import { register as signUp } from "@/services";
import { errorMessage } from "@/utils/apiClient";
import { registerSchema, type RegisterInput } from "@/validations";

const fields = [
    {
        name: "name",
        label: "Display name",
        type: "text",
        autoComplete: "name",
        placeholder: "Jane Doe",
    },
    {
        name: "email",
        label: "Email",
        type: "email",
        autoComplete: "email",
        placeholder: "you@example.com",
    },
    {
        name: "password",
        label: "Password",
        type: "password",
        autoComplete: "new-password",
        placeholder: "At least 8 characters",
    },
    {
        name: "confirmPassword",
        label: "Confirm password",
        type: "password",
        autoComplete: "new-password",
        placeholder: "Repeat password",
    },
] as const;

export default function RegisterPage() {
    const router = useRouter();
    const { signIn } = useAuth();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<unknown>(null);
    const { register, handleSubmit, formState } = useForm<RegisterInput>({
        resolver: zodResolver(registerSchema),
    });
    const { errors } = formState;

    return (
        <>
            <AuthHeader
                title="Create your account"
                description="Start writing and join the conversation."
            />
            <form
                noValidate
                className="grid gap-4"
                onSubmit={handleSubmit(async ({ name, email, password }) => {
                    setBusy(true);
                    setError(null);
                    try {
                        await signIn(
                            await signUp({
                                displayName: name,
                                email,
                                password,
                            }),
                        );
                        toast.success("Account created. Welcome!");
                        router.replace("/dashboard");
                    } catch (e) {
                        setError(e);
                        setBusy(false);
                    }
                })}
            >
                {fields.map(({ name, label, type, ...rest }) => {
                    const Field = type === "password" ? PasswordInput : Input;
                    return (
                        <FormField
                            key={name}
                            id={name}
                            label={label}
                            error={errors[name]?.message}
                        >
                            <Field
                                id={name}
                                {...(type !== "password" && { type })}
                                {...rest}
                                className="h-11"
                                aria-invalid={!!errors[name]}
                                {...register(name)}
                            />
                        </FormField>
                    );
                })}
                <p className="text-muted-foreground -mt-2 text-xs">
                    Use upper &amp; lower case letters, a number and a symbol.
                </p>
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
                    {busy ? "Creating account…" : "Create account"}
                </Button>
            </form>
            <p className="text-muted-foreground mt-6 text-center text-sm">
                Already have an account?{" "}
                <Link
                    href="/login"
                    className="text-foreground font-medium underline-offset-4 hover:underline"
                >
                    Sign in
                </Link>
            </p>
        </>
    );
}
