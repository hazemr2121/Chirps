import type {
	AdminCommentResponse,
	AdminUserResponse,
	AuditLogResponse,
	PostResponse,
	ReportResponse,
} from "@chirp/proto";
import { createServerFn } from "@tanstack/react-start";
import {
	fromProtoTimestamp,
	getGrpcClient,
	requireAdminGrpcSessionToken,
} from "../../lib/grpc.server";

/**
 * Server functions for the AdminService RPCs.
 *
 * Every call requires an admin/moderator session - `requireAdminGrpcSessionToken`
 * throws otherwise, so an unauthenticated request never reaches the API.
 */

function mapUser(user: AdminUserResponse) {
	return {
		id: user.id,
		email: user.email,
		username: user.username,
		displayName: user.displayName,
		avatarUrl: user.avatarUrl,
		bio: user.bio,
		role: user.role,
		createdAt: fromProtoTimestamp(user.createdAt),
		updatedAt: fromProtoTimestamp(user.updatedAt),
		bannedAt: user.bannedAt ? fromProtoTimestamp(user.bannedAt) : null,
		bannedReason: user.bannedReason ?? null,
		postCount: user.postCount,
		commentCount: user.commentCount,
		status: user.bannedAt ? ("banned" as const) : ("active" as const),
	};
}

function mapReport(report: ReportResponse) {
	return {
		id: report.id,
		reporterId: report.reporterId,
		reporterUsername: report.reporterUsername,
		targetType: report.targetType,
		targetId: report.targetId,
		reason: report.reason,
		description: report.description ?? null,
		status: report.status,
		reviewedBy: report.reviewedBy ?? null,
		reviewedAt: report.reviewedAt ? fromProtoTimestamp(report.reviewedAt) : null,
		createdAt: fromProtoTimestamp(report.createdAt),
	};
}

function mapAuditLog(log: AuditLogResponse) {
	return {
		id: log.id,
		adminId: log.adminId,
		adminUsername: log.adminUsername,
		action: log.action,
		targetType: log.targetType ?? null,
		targetId: log.targetId ?? null,
		details: log.details ?? null,
		ipAddress: log.ipAddress ?? null,
		createdAt: fromProtoTimestamp(log.createdAt),
	};
}

/* -------------------------------------------------------------------------- */
/* Analytics                                                                   */
/* -------------------------------------------------------------------------- */

export const getDashboardStats = createServerFn().handler(async () => {
	const sessionToken = await requireAdminGrpcSessionToken();
	const { response } = await getGrpcClient().admin.getDashboardStats({ sessionToken });

	return {
		totalUsers: response.totalUsers,
		totalPosts: response.totalPosts,
		totalComments: response.totalComments,
		pendingReports: response.pendingReports,
		newUsersToday: response.newUsersToday,
		newPostsToday: response.newPostsToday,
		bannedUsers: response.bannedUsers,
	};
});

/* -------------------------------------------------------------------------- */
/* Users                                                                       */
/* -------------------------------------------------------------------------- */

export const listUsers = createServerFn()
	.inputValidator((d?: { limit?: number; offset?: number; search?: string; role?: string }) => d)
	.handler(async ({ data }) => {
		const sessionToken = await requireAdminGrpcSessionToken();
		const { response } = await getGrpcClient().admin.listUsers({
			sessionToken,
			pagination: { limit: data?.limit ?? 50, offset: data?.offset ?? 0 },
			searchQuery: data?.search,
			roleFilter: data?.role,
		});

		return { users: response.users.map(mapUser), total: response.total };
	});

export const getUserDetails = createServerFn()
	.inputValidator((d: string) => d)
	.handler(async ({ data: userId }) => {
		const sessionToken = await requireAdminGrpcSessionToken();
		const { response } = await getGrpcClient().admin.getUserDetails({ sessionToken, userId });

		return response.user ? mapUser(response.user) : null;
	});

export const banUser = createServerFn({ method: "POST" })
	.inputValidator((d: { userId: string; reason: string }) => d)
	.handler(async ({ data }) => {
		const sessionToken = await requireAdminGrpcSessionToken();
		const { response } = await getGrpcClient().admin.banUser({
			sessionToken,
			userId: data.userId,
			reason: data.reason,
		});

		if (!response.success) throw new Error(response.error || "Failed to ban user");
		return { success: true };
	});

export const unbanUser = createServerFn({ method: "POST" })
	.inputValidator((d: string) => d)
	.handler(async ({ data: userId }) => {
		const sessionToken = await requireAdminGrpcSessionToken();
		const { response } = await getGrpcClient().admin.unbanUser({ sessionToken, userId });

		if (!response.success) throw new Error(response.error || "Failed to unban user");
		return { success: true };
	});

export const updateUserRole = createServerFn({ method: "POST" })
	.inputValidator((d: { userId: string; role: string }) => d)
	.handler(async ({ data }) => {
		const sessionToken = await requireAdminGrpcSessionToken();
		const { response } = await getGrpcClient().admin.updateUserRole({
			sessionToken,
			userId: data.userId,
			role: data.role,
		});

		if (!response.success) throw new Error(response.error || "Failed to update role");
		return { success: true };
	});

export const deleteUser = createServerFn({ method: "POST" })
	.inputValidator((d: string) => d)
	.handler(async ({ data: userId }) => {
		const sessionToken = await requireAdminGrpcSessionToken();
		const { response } = await getGrpcClient().admin.deleteUser({ sessionToken, userId });

		if (!response.success) throw new Error(response.error || "Failed to delete user");
		return { success: true };
	});

/* -------------------------------------------------------------------------- */
/* Content moderation                                                          */
/* -------------------------------------------------------------------------- */

/**
 * All recent posts. The explore feed is the platform-wide post list, which is
 * exactly what the moderation table needs - there is no separate admin posts
 * RPC to duplicate.
 */
export const listPosts = createServerFn()
	.inputValidator((d?: { limit?: number; offset?: number }) => d)
	.handler(async ({ data }) => {
		const sessionToken = await requireAdminGrpcSessionToken();
		const { response } = await getGrpcClient().feed.getExploreFeed({
			sessionToken,
			pagination: { limit: data?.limit ?? 50, offset: data?.offset ?? 0 },
		});

		return response.posts.map((post: PostResponse) => ({
			id: post.id,
			content: post.content,
			createdAt: fromProtoTimestamp(post.createdAt),
			author: post.author
				? {
						id: post.author.id,
						username: post.author.username,
						displayName: post.author.displayName,
					}
				: null,
			likeCount: post.likeCount,
			commentCount: post.commentCount,
		}));
	});

/** A single post plus its comments - backs the admin post detail page. */
export const getPostDetail = createServerFn()
	.inputValidator((d: string) => d)
	.handler(async ({ data: postId }) => {
		const sessionToken = await requireAdminGrpcSessionToken();
		const client = getGrpcClient();

		const [{ response: post }, { response: commentsResponse }] = await Promise.all([
			client.posts.getPost({ postId, sessionToken }),
			client.comments.getPostComments({ postId, sessionToken }),
		]);

		return {
			post: {
				id: post.id,
				content: post.content,
				createdAt: fromProtoTimestamp(post.createdAt),
				likeCount: post.likeCount,
				commentCount: post.commentCount,
				author: post.author
					? {
							id: post.author.id,
							username: post.author.username,
							displayName: post.author.displayName,
						}
					: null,
			},
			comments: commentsResponse.comments.map((comment) => ({
				id: comment.id,
				content: comment.content,
				createdAt: fromProtoTimestamp(comment.createdAt),
				authorUsername: comment.author?.username ?? "unknown",
				authorDisplayName: comment.author?.displayName ?? "Deleted account",
			})),
		};
	});

/** Posts authored by one user - backs the admin user detail page. */
export const listUserPosts = createServerFn()
	.inputValidator((d: string) => d)
	.handler(async ({ data: username }) => {
		const sessionToken = await requireAdminGrpcSessionToken();
		const { response } = await getGrpcClient().posts.getUserPosts({ username, sessionToken });

		return response.posts.map((post: PostResponse) => ({
			id: post.id,
			content: post.content,
			createdAt: fromProtoTimestamp(post.createdAt),
			likeCount: post.likeCount,
			commentCount: post.commentCount,
		}));
	});

export const listComments = createServerFn()
	.inputValidator((d?: { limit?: number; offset?: number; search?: string }) => d)
	.handler(async ({ data }) => {
		const sessionToken = await requireAdminGrpcSessionToken();
		const { response } = await getGrpcClient().admin.listComments({
			sessionToken,
			pagination: { limit: data?.limit ?? 50, offset: data?.offset ?? 0 },
			searchQuery: data?.search,
		});

		return {
			comments: response.comments.map((comment: AdminCommentResponse) => ({
				id: comment.id,
				content: comment.content,
				postId: comment.postId,
				authorId: comment.authorId,
				authorUsername: comment.authorUsername,
				authorDisplayName: comment.authorDisplayName,
				likeCount: comment.likeCount,
				reportCount: comment.reportCount,
				createdAt: fromProtoTimestamp(comment.createdAt),
			})),
			total: response.total,
		};
	});

export const deletePostAdmin = createServerFn({ method: "POST" })
	.inputValidator((d: { postId: string; reason: string }) => d)
	.handler(async ({ data }) => {
		const sessionToken = await requireAdminGrpcSessionToken();
		const { response } = await getGrpcClient().admin.deletePostAdmin({
			sessionToken,
			postId: data.postId,
			reason: data.reason,
		});

		if (!response.success) throw new Error(response.error || "Failed to delete post");
		return { success: true };
	});

export const deleteCommentAdmin = createServerFn({ method: "POST" })
	.inputValidator((d: { commentId: string; reason: string }) => d)
	.handler(async ({ data }) => {
		const sessionToken = await requireAdminGrpcSessionToken();
		const { response } = await getGrpcClient().admin.deleteCommentAdmin({
			sessionToken,
			commentId: data.commentId,
			reason: data.reason,
		});

		if (!response.success) throw new Error(response.error || "Failed to delete comment");
		return { success: true };
	});

/* -------------------------------------------------------------------------- */
/* Reports                                                                     */
/* -------------------------------------------------------------------------- */

export const listReports = createServerFn()
	.inputValidator((d?: { limit?: number; offset?: number; status?: string; type?: string }) => d)
	.handler(async ({ data }) => {
		const sessionToken = await requireAdminGrpcSessionToken();
		const { response } = await getGrpcClient().admin.listReports({
			sessionToken,
			pagination: { limit: data?.limit ?? 50, offset: data?.offset ?? 0 },
			statusFilter: data?.status,
			typeFilter: data?.type,
		});

		return { reports: response.reports.map(mapReport), total: response.total };
	});

export const reviewReport = createServerFn({ method: "POST" })
	.inputValidator((d: { reportId: string; action: string; notes?: string }) => d)
	.handler(async ({ data }) => {
		const sessionToken = await requireAdminGrpcSessionToken();
		const { response } = await getGrpcClient().admin.reviewReport({
			sessionToken,
			reportId: data.reportId,
			action: data.action,
			notes: data.notes,
		});

		if (!response.success) throw new Error(response.error || "Failed to review report");
		return { success: true };
	});

/* -------------------------------------------------------------------------- */
/* Audit                                                                       */
/* -------------------------------------------------------------------------- */

export const getAuditLogs = createServerFn()
	.inputValidator((d?: { limit?: number; offset?: number; adminId?: string; action?: string }) => d)
	.handler(async ({ data }) => {
		const sessionToken = await requireAdminGrpcSessionToken();
		const { response } = await getGrpcClient().admin.getAuditLogs({
			sessionToken,
			pagination: { limit: data?.limit ?? 50, offset: data?.offset ?? 0 },
			adminIdFilter: data?.adminId,
			actionFilter: data?.action,
		});

		return { logs: response.logs.map(mapAuditLog), total: response.total };
	});
