import { apiClient } from "@/utils/apiClient";

export const IMAGE_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** Returns the public URL to store as photoUrl / avatarUrl. */
export const uploadImage = async (file: File) => {
    const body = new FormData();
    body.append("image", file);
    return (
        await apiClient.post<{ data: { url: string } }>("/uploads/image", body)
    ).data.data.url;
};
