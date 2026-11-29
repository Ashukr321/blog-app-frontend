import { apiClient } from "@/utils/apiClient";
import type { Comment, Page } from "@/types/post";

export const getComments = async (postId: string, cursor?: string) =>
    (
        await apiClient.get<Page<Comment>>(`/posts/${postId}/comments`, {
            params: { limit: 50, cursor },
        })
    ).data;

export const addComment = (postId: string, body: string, parentId?: string) =>
    apiClient.post(`/posts/${postId}/comments`, { body, parentId });

export const editComment = (commentId: string, body: string) =>
    apiClient.patch(`/comments/${commentId}`, { body });

export const deleteComment = (commentId: string) =>
    apiClient.delete(`/comments/${commentId}`);
