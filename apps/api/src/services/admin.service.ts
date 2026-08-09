import { and, desc, eq, gte, inArray, like, or, sql } from "drizzle-orm";
import { db, schema } from "../db";
import { generateId } from "./utils";
import { NotFoundError } from "../errors/app-error";

const { users, posts, comments, likes, reports, auditLogs } = schema;

interface ListUsersOptions {
  limit?: number;
  offset?: number;
  searchQuery?: string;
  roleFilter?: string;
}

interface ListReportsOptions {
  limit?: number;
  offset?: number;
  statusFilter?: string;
  typeFilter?: string;
}

export async function listUsers(options: ListUsersOptions = {}) {
  const limit = options.limit || 20;
  const offset = options.offset || 0;

  let query = db
    .select({
      id: users.id,
      email: users.email,
      username: users.username,
      displayName: users.displayName,
      avatarUrl: users.avatarUrl,
      bio: users.bio,
      role: users.role,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
      bannedAt: users.bannedAt,
      bannedReason: users.bannedReason,
    })
    .from(users)
    .$dynamic();

  if (options.searchQuery) {
    const pattern = `%${options.searchQuery}%`;
    query = query.where(
      or(
        like(users.username, pattern),
        like(users.displayName, pattern),
        like(users.email, pattern),
      ),
    );
  }

  if (options.roleFilter) {
    query = query.where(
      eq(users.role, options.roleFilter as "user" | "admin" | "moderator"),
    );
  }

  const result = await query
    .orderBy(desc(users.createdAt))
    .limit(limit)
    .offset(offset);

  // Post and comment counts, batched. Looping a pair of count queries per
  // user is the N+1 pattern documented in the README - two GROUP BY queries
  // cover any page size in constant time.
  const userIds = result.map((user) => user.id);

  const postCounts = userIds.length
    ? await db
        .select({ authorId: posts.authorId, count: sql<number>`count(*)` })
        .from(posts)
        .where(inArray(posts.authorId, userIds))
        .groupBy(posts.authorId)
    : [];

  const commentCounts = userIds.length
    ? await db
        .select({ authorId: comments.authorId, count: sql<number>`count(*)` })
        .from(comments)
        .where(inArray(comments.authorId, userIds))
        .groupBy(comments.authorId)
    : [];

  const postCountByUser = new Map(postCounts.map((row) => [row.authorId, row.count]));
  const commentCountByUser = new Map(commentCounts.map((row) => [row.authorId, row.count]));

  const usersWithCounts = result.map((user) => ({
    ...user,
    postCount: postCountByUser.get(user.id) || 0,
    commentCount: commentCountByUser.get(user.id) || 0,
  }));

  // Get total count
  const totalResult = await db
    .select({ count: sql<number>`count(*)` })
    .from(users)
    .get();

  return {
    users: usersWithCounts,
    total: totalResult?.count || 0,
  };
}

export async function getUserDetails(userId: string) {
  const user = await db.select().from(users).where(eq(users.id, userId)).get();

  if (!user) {
    throw new Error("User not found");
  }

  const postCount = await db
    .select({ count: sql<number>`count(*)` })
    .from(posts)
    .where(eq(posts.authorId, userId))
    .get();

  const commentCount = await db
    .select({ count: sql<number>`count(*)` })
    .from(comments)
    .where(eq(comments.authorId, userId))
    .get();

  const { passwordHash: _, ...userWithoutPassword } = user;

  return {
    ...userWithoutPassword,
    postCount: postCount?.count || 0,
    commentCount: commentCount?.count || 0,
  };
}

export async function banUser(userId: string, reason: string, adminId: string) {
  const user = await db.select().from(users).where(eq(users.id, userId)).get();

  if (!user) {
    throw new Error("User not found");
  }

  if (user.role === "admin") {
    throw new Error("Cannot ban admin users");
  }

  await db
    .update(users)
    .set({
      bannedAt: new Date(),
      bannedReason: reason,
      bannedBy: adminId,
    })
    .where(eq(users.id, userId));

  // Create audit log
  await createAuditLog(adminId, "ban_user", "user", userId, { reason });

  return { success: true };
}

export async function unbanUser(userId: string, adminId: string) {
  const user = await db.select().from(users).where(eq(users.id, userId)).get();

  if (!user) {
    throw new Error("User not found");
  }

  await db
    .update(users)
    .set({
      bannedAt: null,
      bannedReason: null,
      bannedBy: null,
    })
    .where(eq(users.id, userId));

  // Create audit log
  await createAuditLog(adminId, "unban_user", "user", userId);

  return { success: true };
}

export async function updateUserRole(
  userId: string,
  role: string,
  adminId: string,
) {
  const validRoles = ["user", "admin", "moderator"];
  if (!validRoles.includes(role)) {
    throw new Error("Invalid role");
  }

  const user = await db.select().from(users).where(eq(users.id, userId)).get();

  if (!user) {
    throw new Error("User not found");
  }

  await db
    .update(users)
    .set({ role: role as "user" | "admin" | "moderator" })
    .where(eq(users.id, userId));

  // Create audit log
  await createAuditLog(adminId, "update_role", "user", userId, {
    oldRole: user.role,
    newRole: role,
  });

  return { success: true };
}

export async function deleteUser(userId: string, adminId: string) {
  const user = await db.select().from(users).where(eq(users.id, userId)).get();

  if (!user) {
    throw new Error("User not found");
  }

  if (user.role === "admin") {
    throw new Error("Cannot delete admin users");
  }

  await db.delete(users).where(eq(users.id, userId));

  // Create audit log
  await createAuditLog(adminId, "delete_user", "user", userId, {
    username: user.username,
  });

  return { success: true };
}

interface ListCommentsOptions {
  limit?: number;
  offset?: number;
  searchQuery?: string;
}

/**
 * Lists comments across the whole platform for the moderation queue.
 * Author details and counts are joined/batched - never fetched per row.
 */
export async function listComments(options: ListCommentsOptions = {}) {
  const limit = options.limit || 20;
  const offset = options.offset || 0;

  let query = db
    .select({
      id: comments.id,
      content: comments.content,
      postId: comments.postId,
      authorId: comments.authorId,
      authorUsername: users.username,
      authorDisplayName: users.displayName,
      createdAt: comments.createdAt,
    })
    .from(comments)
    .innerJoin(users, eq(comments.authorId, users.id))
    .$dynamic();

  if (options.searchQuery) {
    query = query.where(like(comments.content, `%${options.searchQuery}%`));
  }

  const result = await query
    .orderBy(desc(comments.createdAt))
    .limit(limit)
    .offset(offset);

  const commentIds = result.map((comment) => comment.id);

  const likeCounts = commentIds.length
    ? await db
        .select({ commentId: likes.commentId, count: sql<number>`count(*)` })
        .from(likes)
        .where(inArray(likes.commentId, commentIds))
        .groupBy(likes.commentId)
    : [];

  const reportCounts = commentIds.length
    ? await db
        .select({ targetId: reports.targetId, count: sql<number>`count(*)` })
        .from(reports)
        .where(
          and(eq(reports.targetType, "comment"), inArray(reports.targetId, commentIds)),
        )
        .groupBy(reports.targetId)
    : [];

  const likeCountByComment = new Map(likeCounts.map((row) => [row.commentId, row.count]));
  const reportCountByComment = new Map(reportCounts.map((row) => [row.targetId, row.count]));

  const totalResult = await db
    .select({ count: sql<number>`count(*)` })
    .from(comments)
    .get();

  return {
    comments: result.map((comment) => ({
      ...comment,
      likeCount: likeCountByComment.get(comment.id) || 0,
      reportCount: reportCountByComment.get(comment.id) || 0,
    })),
    total: totalResult?.count || 0,
  };
}

export async function deletePostAdmin(
  postId: string,
  reason: string,
  adminId: string,
) {
  const post = await db.select().from(posts).where(eq(posts.id, postId)).get();

  if (!post) {
    throw new NotFoundError("Post not found");
  }

  await db.delete(posts).where(eq(posts.id, postId));

  // Create audit log
  await createAuditLog(adminId, "delete_post", "post", postId, { reason });

  return { success: true };
}

export async function deleteCommentAdmin(
  commentId: string,
  reason: string,
  adminId: string,
) {
  const comment = await db
    .select()
    .from(comments)
    .where(eq(comments.id, commentId))
    .get();

  if (!comment) {
    throw new Error("Comment not found");
  }

  await db.delete(comments).where(eq(comments.id, commentId));

  // Create audit log
  await createAuditLog(adminId, "delete_comment", "comment", commentId, {
    reason,
  });

  return { success: true };
}

export async function listReports(options: ListReportsOptions = {}) {
  const limit = options.limit || 20;
  const offset = options.offset || 0;

  let query = db
    .select({
      id: reports.id,
      reporterId: reports.reporterId,
      targetType: reports.targetType,
      targetId: reports.targetId,
      reason: reports.reason,
      description: reports.description,
      status: reports.status,
      reviewedBy: reports.reviewedBy,
      reviewedAt: reports.reviewedAt,
      createdAt: reports.createdAt,
    })
    .from(reports)
    .$dynamic();

  if (options.statusFilter) {
    query = query.where(
      eq(
        reports.status,
        options.statusFilter as
          | "pending"
          | "reviewed"
          | "actioned"
          | "dismissed",
      ),
    );
  }

  if (options.typeFilter) {
    query = query.where(
      eq(reports.targetType, options.typeFilter as "user" | "post" | "comment"),
    );
  }

  const result = await query
    .orderBy(desc(reports.createdAt))
    .limit(limit)
    .offset(offset);

  // Get reporter usernames
  const reportsWithUsernames = await Promise.all(
    result.map(async (report) => {
      const reporter = await db
        .select({ username: users.username })
        .from(users)
        .where(eq(users.id, report.reporterId))
        .get();

      return {
        ...report,
        reporterUsername: reporter?.username || "Unknown",
      };
    }),
  );

  const totalResult = await db
    .select({ count: sql<number>`count(*)` })
    .from(reports)
    .get();

  return {
    reports: reportsWithUsernames,
    total: totalResult?.count || 0,
  };
}

export async function getReport(reportId: string) {
  const report = await db
    .select()
    .from(reports)
    .where(eq(reports.id, reportId))
    .get();

  if (!report) {
    throw new Error("Report not found");
  }

  const reporter = await db
    .select({ username: users.username })
    .from(users)
    .where(eq(users.id, report.reporterId))
    .get();

  return {
    ...report,
    reporterUsername: reporter?.username || "Unknown",
  };
}

export async function reviewReport(
  reportId: string,
  action: string,
  adminId: string,
  notes?: string,
) {
  const report = await db
    .select()
    .from(reports)
    .where(eq(reports.id, reportId))
    .get();

  if (!report) {
    throw new Error("Report not found");
  }

  let status: "pending" | "reviewed" | "actioned" | "dismissed" = "reviewed";
  if (action === "dismiss") {
    status = "dismissed";
  } else if (
    action === "warn" ||
    action === "remove_content" ||
    action === "ban_user"
  ) {
    status = "actioned";
  }

  await db
    .update(reports)
    .set({
      status,
      reviewedBy: adminId,
      reviewedAt: new Date(),
    })
    .where(eq(reports.id, reportId));

  // Create audit log
  await createAuditLog(adminId, "review_report", "report", reportId, {
    action,
    notes,
  });

  return { success: true };
}

export async function getDashboardStats() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const totalUsers = await db
    .select({ count: sql<number>`count(*)` })
    .from(users)
    .get();
  const totalPosts = await db
    .select({ count: sql<number>`count(*)` })
    .from(posts)
    .get();
  const totalComments = await db
    .select({ count: sql<number>`count(*)` })
    .from(comments)
    .get();

  const pendingReports = await db
    .select({ count: sql<number>`count(*)` })
    .from(reports)
    .where(eq(reports.status, "pending"))
    .get();

  const bannedUsers = await db
    .select({ count: sql<number>`count(*)` })
    .from(users)
    .where(sql`${users.bannedAt} IS NOT NULL`)
    .get();

  const newUsersToday = await db
    .select({ count: sql<number>`count(*)` })
    .from(users)
    .where(gte(users.createdAt, today))
    .get();

  const newPostsToday = await db
    .select({ count: sql<number>`count(*)` })
    .from(posts)
    .where(gte(posts.createdAt, today))
    .get();

  return {
    totalUsers: totalUsers?.count || 0,
    totalPosts: totalPosts?.count || 0,
    totalComments: totalComments?.count || 0,
    pendingReports: pendingReports?.count || 0,
    bannedUsers: bannedUsers?.count || 0,
    newUsersToday: newUsersToday?.count || 0,
    newPostsToday: newPostsToday?.count || 0,
  };
}

export async function getAuditLogs(
  options: {
    limit?: number;
    offset?: number;
    adminIdFilter?: string;
    actionFilter?: string;
  } = {},
) {
  const limit = options.limit || 50;
  const offset = options.offset || 0;

  let query = db
    .select({
      id: auditLogs.id,
      adminId: auditLogs.adminId,
      action: auditLogs.action,
      targetType: auditLogs.targetType,
      targetId: auditLogs.targetId,
      details: auditLogs.details,
      ipAddress: auditLogs.ipAddress,
      createdAt: auditLogs.createdAt,
    })
    .from(auditLogs)
    .$dynamic();

  if (options.adminIdFilter) {
    query = query.where(eq(auditLogs.adminId, options.adminIdFilter));
  }

  if (options.actionFilter) {
    query = query.where(eq(auditLogs.action, options.actionFilter));
  }

  const result = await query
    .orderBy(desc(auditLogs.createdAt))
    .limit(limit)
    .offset(offset);

  // Get admin usernames
  const logsWithUsernames = await Promise.all(
    result.map(async (log) => {
      const admin = await db
        .select({ username: users.username })
        .from(users)
        .where(eq(users.id, log.adminId))
        .get();

      return {
        ...log,
        adminUsername: admin?.username || "Unknown",
      };
    }),
  );

  const totalResult = await db
    .select({ count: sql<number>`count(*)` })
    .from(auditLogs)
    .get();

  return {
    logs: logsWithUsernames,
    total: totalResult?.count || 0,
  };
}

async function createAuditLog(
  adminId: string,
  action: string,
  targetType?: string,
  targetId?: string,
  details?: Record<string, unknown>,
) {
  await db.insert(auditLogs).values({
    id: generateId(),
    adminId,
    action,
    targetType: targetType as
      | "user"
      | "post"
      | "comment"
      | "report"
      | undefined,
    targetId,
    details: details ? JSON.stringify(details) : null,
  });
}
