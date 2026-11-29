import { apiClient } from "@/utils/apiClient";
import type {
    Page,
    Post,
    PostDetail,
    Profile,
    Reaction,
    SharePlatform,
} from "@/types/post";

export type PostInput = {
    title: string;
    content: string;
    excerpt: string | null;
    photoUrl: string | null;
    status: "draft" | "published";
};

type ReactionResult = {
    myReaction: Reaction | null;
    likeCount: number;
    dislikeCount: number;
};

const PAGE_SIZE = 9;

export const getFeed = async (cursor?: string, limit = PAGE_SIZE) =>
    (await apiClient.get<Page<Post>>("/posts", { params: { limit, cursor } }))
        .data;

export const getAuthorPosts = async (
    userId: string,
    cursor?: string,
    limit = PAGE_SIZE,
) =>
    (
        await apiClient.get<Page<Post>>(`/profiles/${userId}/posts`, {
            params: { limit, cursor },
        })
    ).data;

/** The logged-in user's drafts, last edited first. */
export const getMyDrafts = async (cursor?: string, limit = PAGE_SIZE) =>
    (
        await apiClient.get<Page<Post>>("/me/drafts", {
            params: { limit, cursor },
        })
    ).data;

export const getProfile = async (userId: string) =>
    (await apiClient.get<{ data: Profile }>(`/profiles/${userId}`)).data.data;

/** Each call counts a view. */
export const getPostBySlug = async (slug: string) =>
    (
        await apiClient.get<{ data: PostDetail }>(
            `/posts/by-slug/${encodeURIComponent(slug)}`,
        )
    ).data.data;

export const createPost = async (body: Partial<PostInput>) =>
    (await apiClient.post<{ data: PostDetail }>("/posts", body)).data.data;

export const updatePost = async (postId: string, body: Partial<PostInput>) =>
    (await apiClient.patch<{ data: PostDetail }>(`/posts/${postId}`, body)).data
        .data;

export const deletePost = (postId: string) =>
    apiClient.delete(`/posts/${postId}`);

export const setReaction = async (postId: string, type: Reaction) =>
    (
        await apiClient.put<{ data: ReactionResult }>(
            `/posts/${postId}/reaction`,
            { type },
        )
    ).data.data;

export const removeReaction = async (postId: string) =>
    (
        await apiClient.delete<{ data: ReactionResult }>(
            `/posts/${postId}/reaction`,
        )
    ).data.data;

export const sharePost = async (postId: string, platform: SharePlatform) =>
    (
        await apiClient.post<{
            data: { shareCount: number; shareUrl: string };
        }>(`/posts/${postId}/shares`, { platform })
    ).data.data;
