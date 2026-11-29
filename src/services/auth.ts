import { apiClient } from "@/utils/apiClient";
import type { Profile } from "@/types/post";

type AuthResponse = { data: { accessToken: string } };

export type LoginInput = { email: string; password: string };
export type RegisterInput = LoginInput & { displayName: string };
export type ProfileInput = Partial<
    Pick<Profile, "displayName" | "avatarUrl" | "bio">
>;

/** Returns the access token. */
export const login = async (body: LoginInput) =>
    (await apiClient.post<AuthResponse>("/auth/login", body)).data.data
        .accessToken;

/** Returns the access token. */
export const register = async (body: RegisterInput) =>
    (await apiClient.post<AuthResponse>("/auth/register", body)).data.data
        .accessToken;

export const getMyProfile = async () =>
    (await apiClient.get<{ data: Profile }>("/me/profile")).data.data;

export const updateMyProfile = async (body: ProfileInput) =>
    (await apiClient.patch<{ data: Profile }>("/me/profile", body)).data.data;
