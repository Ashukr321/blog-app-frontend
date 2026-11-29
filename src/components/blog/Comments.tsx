"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import UserAvatar from "@/components/common/UserAvatar";
import { useFetch } from "@/hooks/useFetch";
import {
    addComment,
    deleteComment,
    editComment,
    getComments,
} from "@/services";
import type { Comment, Page, PostDetail, Profile } from "@/types/post";
import { errorMessage } from "@/utils/apiClient";
import { formatDate } from "@/utils/format";
import { commentSchema } from "@/validations";

type CommentNode = Comment & { replies: CommentNode[] };

/** Comments come oldest first, so a parent is always seen before its replies. */
function buildTree(comments: Comment[]): CommentNode[] {
    const byId = new Map(
        comments.map((c) => [c.id, { ...c, replies: [] as CommentNode[] }]),
    );
    const roots: CommentNode[] = [];
    for (const c of byId.values()) {
        const parent = c.parentId ? byId.get(c.parentId) : undefined;
        (parent ? parent.replies : roots).push(c);
    }
    return roots;
}

/** Runs a comment change; resolves true if it worked (errors are shown as a toast). */
type Run = (
    change: () => Promise<unknown>,
    countDelta?: number,
) => Promise<boolean>;

function CommentBox({
    initial = "",
    submitLabel,
    onSubmit,
    onCancel,
}: {
    initial?: string;
    submitLabel: string;
    onSubmit: (body: string) => Promise<boolean>;
    onCancel?: () => void;
}) {
    const [body, setBody] = useState(initial);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    return (
        <form
            className="grid gap-2"
            onSubmit={async (e) => {
                e.preventDefault();
                const parsed = commentSchema.safeParse({ body });
                if (!parsed.success)
                    return setError(parsed.error.issues[0].message);
                setError("");
                setBusy(true);
                const ok = await onSubmit(parsed.data.body);
                setBusy(false);
                if (ok) {
                    setBody("");
                    onCancel?.();
                }
            }}
        >
            <Textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={3}
                maxLength={2000}
                placeholder="Write a comment…"
                aria-label={submitLabel}
                aria-invalid={!!error}
            />
            {error && <p className="text-destructive text-xs">{error}</p>}
            <div className="flex justify-end gap-2">
                {onCancel && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={onCancel}
                    >
                        Cancel
                    </Button>
                )}
                <Button type="submit" size="sm" disabled={busy}>
                    {submitLabel}
                </Button>
            </div>
        </form>
    );
}

function CommentItem({
    c,
    postId,
    me,
    run,
}: {
    c: CommentNode;
    postId: string;
    me: Profile | null;
    run: Run;
}) {
    const [mode, setMode] = useState<"view" | "reply" | "edit">("view");
    // A deleted comment with no replies has nothing worth showing.
    if (c.isDeleted && !c.replies.length) return null;
    const isOwner = me?.userId === c.author.id;

    return (
        <li className="grid gap-2">
            <div className="flex gap-3">
                <UserAvatar user={c.author} size="sm" className="mt-0.5" />
                <div className="min-w-0 flex-1">
                    <p className="text-muted-foreground text-xs">
                        <span className="text-foreground font-medium">
                            {c.isDeleted ? "—" : c.author.displayName}
                        </span>
                        {" · "}
                        {formatDate(c.createdAt)}
                        {c.updatedAt !== c.createdAt &&
                            !c.isDeleted &&
                            " · edited"}
                    </p>
                    {mode === "edit" ? (
                        <div className="mt-1">
                            <CommentBox
                                initial={c.body ?? ""}
                                submitLabel="Save"
                                onSubmit={(body) =>
                                    run(() => editComment(c.id, body))
                                }
                                onCancel={() => setMode("view")}
                            />
                        </div>
                    ) : (
                        <p
                            className={`mt-0.5 text-sm break-words whitespace-pre-wrap ${c.isDeleted ? "text-muted-foreground italic" : ""}`}
                        >
                            {c.isDeleted ? "[deleted]" : c.body}
                        </p>
                    )}
                    {!c.isDeleted && me && mode === "view" && (
                        <div className="mt-1 flex gap-1">
                            <Button
                                variant="ghost"
                                size="xs"
                                onClick={() => setMode("reply")}
                            >
                                Reply
                            </Button>
                            {isOwner && (
                                <>
                                    <Button
                                        variant="ghost"
                                        size="xs"
                                        onClick={() => setMode("edit")}
                                    >
                                        Edit
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="xs"
                                        className="text-destructive"
                                        onClick={() =>
                                            confirm("Delete this comment?") &&
                                            run(() => deleteComment(c.id), -1)
                                        }
                                    >
                                        Delete
                                    </Button>
                                </>
                            )}
                        </div>
                    )}
                    {mode === "reply" && (
                        <div className="mt-2">
                            <CommentBox
                                submitLabel="Reply"
                                onSubmit={(body) =>
                                    run(() => addComment(postId, body, c.id), 1)
                                }
                                onCancel={() => setMode("view")}
                            />
                        </div>
                    )}
                </div>
            </div>
            {c.replies.length > 0 && (
                <ul className="ml-4 grid gap-4 border-l pl-3 sm:ml-9 sm:pl-4">
                    {c.replies.map((r) => (
                        <CommentItem
                            key={r.id}
                            c={r}
                            postId={postId}
                            me={me}
                            run={run}
                        />
                    ))}
                </ul>
            )}
        </li>
    );
}

export default function Comments({
    post,
    me,
    onCountChange,
}: {
    post: PostDetail;
    me: Profile | null;
    onCountChange: (delta: number) => void;
}) {
    const first = useFetch(() => getComments(post.id), [post.id]);
    const [more, setMore] = useState<Page<Comment>[]>([]);
    const [loadingMore, setLoadingMore] = useState(false);

    const pages = first.data ? [first.data, ...more] : [];
    const tree = buildTree(pages.flatMap((p) => p.data));
    const nextCursor = pages.at(-1)?.meta.nextCursor;

    const loadMore = async () => {
        setLoadingMore(true);
        try {
            const next = await getComments(post.id, nextCursor ?? undefined);
            setMore((m) => [...m, next]);
        } catch (e) {
            toast.error(errorMessage(e));
        } finally {
            setLoadingMore(false);
        }
    };

    const run: Run = async (change, countDelta = 0) => {
        try {
            await change();
        } catch (e) {
            toast.error(errorMessage(e));
            return false;
        }
        if (countDelta) onCountChange(countDelta);
        setMore([]); // start over from the first page so the change shows
        first.reload();
        return true;
    };

    return (
        <section aria-labelledby="comments" className="mt-10">
            <h2 id="comments" className="mb-4 text-lg font-semibold">
                Comments ({post.counts.comments})
            </h2>
            {me ? (
                <CommentBox
                    submitLabel="Comment"
                    onSubmit={(body) => run(() => addComment(post.id, body), 1)}
                />
            ) : (
                <p className="text-muted-foreground rounded-lg border p-4 text-sm">
                    <Link
                        href={`/login?next=/blog/${post.slug}`}
                        className="text-foreground font-medium underline underline-offset-4"
                    >
                        Sign in
                    </Link>{" "}
                    to join the conversation.
                </p>
            )}
            <div className="mt-6">
                {first.loading ? (
                    <Skeleton className="h-20 w-full" />
                ) : tree.length ? (
                    <ul className="grid gap-5">
                        {tree.map((c) => (
                            <CommentItem
                                key={c.id}
                                c={c}
                                postId={post.id}
                                me={me}
                                run={run}
                            />
                        ))}
                    </ul>
                ) : (
                    <p className="text-muted-foreground text-sm">
                        No comments yet.
                    </p>
                )}
                {nextCursor && (
                    <Button
                        variant="outline"
                        size="sm"
                        className="mt-4"
                        onClick={loadMore}
                        disabled={loadingMore}
                    >
                        Load more comments
                    </Button>
                )}
            </div>
        </section>
    );
}
