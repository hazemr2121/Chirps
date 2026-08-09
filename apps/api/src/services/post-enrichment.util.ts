import { and, eq, inArray, sql } from "drizzle-orm";
import { db, schema } from "../db";

const { posts, users, likes, comments } = schema;

export interface PostCounts {
  likeCount: number;
  commentCount: number;
  isLiked: boolean;
}

/**
 * Batch-fetches like/comment counts and current-user like status for a
 * set of post IDs in constant query count (independent of N), avoiding
 * the N+1 pattern of querying counts per post in a loop.
 *
 * Always use this (never a per-post loop) when enriching a list of posts
 * with engagement counts.
 */
export async function getPostCountsBatch(
  postIds: string[],
  userId?: string,
): Promise<Map<string, PostCounts>> {
  if (postIds.length === 0) return new Map();

  const [likeCounts, commentCounts, userLikes] = await Promise.all([
    db
      .select({ postId: likes.postId, count: sql<number>`count(*)` })
      .from(likes)
      .where(inArray(likes.postId, postIds))
      .groupBy(likes.postId),
    db
      .select({ postId: comments.postId, count: sql<number>`count(*)` })
      .from(comments)
      .where(inArray(comments.postId, postIds))
      .groupBy(comments.postId),
    userId
      ? db
          .select({ postId: likes.postId })
          .from(likes)
          .where(and(inArray(likes.postId, postIds), eq(likes.userId, userId)))
      : Promise.resolve([]),
  ]);

  const likeCountMap = new Map(likeCounts.map((r) => [r.postId, r.count]));
  const commentCountMap = new Map(
    commentCounts.map((r) => [r.postId, r.count]),
  );
  const likedSet = new Set(userLikes.map((r) => r.postId));

  const result = new Map<string, PostCounts>();
  for (const postId of postIds) {
    result.set(postId, {
      likeCount: likeCountMap.get(postId) || 0,
      commentCount: commentCountMap.get(postId) || 0,
      isLiked: likedSet.has(postId),
    });
  }
  return result;
}

/**
 * Batch-fetches base post rows (with author) for a set of post IDs,
 * preserving the order of the input array. Avoids per-ID SELECTs when
 * hydrating a list of posts from foreign-key references (e.g. bookmarks).
 */
export async function getPostsByIds(postIds: string[]) {
  if (postIds.length === 0) return new Map();

  const rows = await db
    .select({
      id: posts.id,
      content: posts.content,
      createdAt: posts.createdAt,
      updatedAt: posts.updatedAt,
      author: {
        id: users.id,
        username: users.username,
        displayName: users.displayName,
        avatarUrl: users.avatarUrl,
      },
    })
    .from(posts)
    .leftJoin(users, eq(posts.authorId, users.id))
    .where(inArray(posts.id, postIds));

  return new Map(rows.map((r) => [r.id, r]));
}
