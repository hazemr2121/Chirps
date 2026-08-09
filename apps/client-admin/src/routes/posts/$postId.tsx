import * as stylex from "@stylexjs/stylex";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Calendar, Heart, MessageSquare, Trash2, User } from "lucide-react";
import { useCallback, useState } from "react";
import { requireAdminAccess } from "../../lib/auth-guard";
import { formatRelativeTime } from "../../lib/format";
import { deletePostAdmin, getPostDetail, listReports } from "../../server/functions/admin";
import { colors, radii, semanticColors, spacing } from "../../tokens.stylex";

const styles = stylex.create({
	container: {
		maxWidth: "1000px",
		marginInline: "auto",
		paddingInline: spacing.lg,
		paddingBlock: spacing.xl,
	},
	backLink: {
		display: "inline-flex",
		alignItems: "center",
		gap: spacing.sm,
		color: semanticColors.textSecondary,
		textDecoration: "none",
		fontSize: "0.875rem",
		marginBottom: spacing.lg,
		":hover": {
			color: semanticColors.textPrimary,
		},
	},
	card: {
		backgroundColor: semanticColors.surfaceCard,
		borderRadius: radii.lg,
		border: `1px solid ${semanticColors.borderSubtle}`,
		overflow: "hidden",
		marginBottom: spacing.lg,
	},
	cardHeader: {
		padding: spacing.lg,
		borderBottom: `1px solid ${semanticColors.borderSubtle}`,
		display: "flex",
		alignItems: "center",
		justifyContent: "space-between",
	},
	cardTitle: {
		fontSize: "1.125rem",
		fontWeight: 600,
		color: semanticColors.textPrimary,
	},
	cardContent: {
		padding: spacing.lg,
	},
	authorSection: {
		display: "flex",
		alignItems: "center",
		gap: spacing.md,
		marginBottom: spacing.lg,
	},
	avatar: {
		width: "48px",
		height: "48px",
		borderRadius: "50%",
		backgroundColor: semanticColors.bgSecondary,
		display: "flex",
		alignItems: "center",
		justifyContent: "center",
		color: semanticColors.textSecondary,
	},
	authorInfo: {
		display: "flex",
		flexDirection: "column",
	},
	authorName: {
		color: semanticColors.textPrimary,
		fontWeight: 500,
		textDecoration: "none",
		":hover": {
			textDecoration: "underline",
		},
	},
	authorHandle: {
		color: semanticColors.textTertiary,
		fontSize: "0.875rem",
	},
	postContent: {
		color: semanticColors.textPrimary,
		fontSize: "1.125rem",
		lineHeight: 1.7,
		marginBottom: spacing.lg,
	},
	postMeta: {
		display: "flex",
		alignItems: "center",
		gap: spacing.lg,
		paddingTop: spacing.md,
		borderTop: `1px solid ${semanticColors.borderSubtle}`,
	},
	metaItem: {
		display: "flex",
		alignItems: "center",
		gap: spacing.xs,
		color: semanticColors.textSecondary,
		fontSize: "0.875rem",
	},
	deleteButton: {
		display: "flex",
		alignItems: "center",
		gap: spacing.sm,
		paddingInline: spacing.md,
		paddingBlock: spacing.sm,
		borderRadius: radii.md,
		border: "none",
		backgroundColor: colors.red600,
		// Solid destructive button - the label stays white in both themes.
		color: colors.white,
		fontSize: "0.875rem",
		fontWeight: 500,
		cursor: "pointer",
		":hover": {
			backgroundColor: colors.red700,
		},
	},
	reportsSection: {
		marginTop: spacing.lg,
	},
	reportItem: {
		padding: spacing.md,
		borderBottom: `1px solid ${semanticColors.borderSubtle}`,
	},
	reportItemLast: {
		borderBottom: "none",
	},
	reportHeader: {
		display: "flex",
		alignItems: "center",
		justifyContent: "space-between",
		marginBottom: spacing.sm,
	},
	reportReason: {
		color: semanticColors.textPrimary,
		fontWeight: 500,
		fontSize: "0.875rem",
	},
	reportTime: {
		color: semanticColors.textTertiary,
		fontSize: "0.75rem",
	},
	reportUser: {
		color: semanticColors.textSecondary,
		fontSize: "0.875rem",
	},
	emptyState: {
		textAlign: "center",
		color: semanticColors.textSecondary,
		paddingBlock: spacing.lg,
	},
	commentsSection: {
		marginTop: spacing.lg,
	},
	comment: {
		padding: spacing.md,
		borderBottom: `1px solid ${semanticColors.borderSubtle}`,
	},
	commentLast: {
		borderBottom: "none",
	},
	commentHeader: {
		display: "flex",
		alignItems: "center",
		gap: spacing.sm,
		marginBottom: spacing.sm,
	},
	commentAvatar: {
		width: "24px",
		height: "24px",
		borderRadius: "50%",
		backgroundColor: semanticColors.bgSecondary,
		display: "flex",
		alignItems: "center",
		justifyContent: "center",
		color: semanticColors.textSecondary,
	},
	commentAuthor: {
		color: semanticColors.textPrimary,
		fontWeight: 500,
		fontSize: "0.875rem",
	},
	commentTime: {
		color: semanticColors.textTertiary,
		fontSize: "0.75rem",
	},
	commentContent: {
		color: semanticColors.textSecondary,
		fontSize: "0.875rem",
	},
});

export const Route = createFileRoute("/posts/$postId")({
	beforeLoad: requireAdminAccess,
	loader: async ({ params }) => {
		const [detail, reportsResult] = await Promise.all([
			getPostDetail({ data: params.postId }),
			listReports({ data: { type: "post" } }),
		]);
		return {
			...detail,
			reports: reportsResult.reports.filter((r) => r.targetId === params.postId),
		};
	},
	component: PostDetailPage,
});

function PostDetailPage() {
	const navigate = useNavigate();
	const { post, comments, reports } = Route.useLoaderData();
	const [busy, setBusy] = useState(false);

	const handleDelete = useCallback(async () => {
		setBusy(true);
		try {
			await deletePostAdmin({ data: { postId: post.id, reason: "Removed by moderator" } });
			await navigate({ to: "/posts" });
		} catch (error) {
			console.error("Failed to delete post:", error);
			setBusy(false);
		}
	}, [navigate, post.id]);

	return (
		<main {...stylex.props(styles.container)}>
			<Link to="/posts" {...stylex.props(styles.backLink)}>
				<ArrowLeft size={16} />
				Back to Posts
			</Link>

			<div {...stylex.props(styles.card)}>
				<div {...stylex.props(styles.cardHeader)}>
					<h1 {...stylex.props(styles.cardTitle)}>Post Details</h1>
					<button
						type="button"
						onClick={handleDelete}
						disabled={busy}
						{...stylex.props(styles.deleteButton)}
					>
						<Trash2 size={16} />
						Delete Post
					</button>
				</div>
				<div {...stylex.props(styles.cardContent)}>
					<div {...stylex.props(styles.authorSection)}>
						<div {...stylex.props(styles.avatar)}>
							<User size={24} />
						</div>
						<div {...stylex.props(styles.authorInfo)}>
							<Link
								to="/users/$userId"
								params={{ userId: post.author?.id ?? "" }}
								{...stylex.props(styles.authorName)}
							>
								{post.author?.displayName ?? "Deleted account"}
							</Link>
							<span {...stylex.props(styles.authorHandle)}>@{post.author?.username ?? "unknown"}</span>
						</div>
					</div>

					<p {...stylex.props(styles.postContent)}>{post.content}</p>

					<div {...stylex.props(styles.postMeta)}>
						<span {...stylex.props(styles.metaItem)}>
							<Heart size={14} /> {post.likeCount} likes
						</span>
						<span {...stylex.props(styles.metaItem)}>
							<MessageSquare size={14} /> {post.commentCount} comments
						</span>
						<span {...stylex.props(styles.metaItem)}>
							<Calendar size={14} /> {formatRelativeTime(post.createdAt)}
						</span>
					</div>
				</div>
			</div>

			<div {...stylex.props(styles.card)}>
				<div {...stylex.props(styles.cardHeader)}>
					<h2 {...stylex.props(styles.cardTitle)}>Reports ({reports.length})</h2>
				</div>
				<div>
					{reports.length === 0 ? (
						<p {...stylex.props(styles.emptyState)}>No reports for this post</p>
					) : (
						reports.map((report, index) => {
							const isLast = index === reports.length - 1;
							return (
								<div
									key={report.id}
									{...stylex.props(styles.reportItem, isLast && styles.reportItemLast)}
								>
									<div {...stylex.props(styles.reportHeader)}>
										<span {...stylex.props(styles.reportReason)}>{report.reason}</span>
										<span {...stylex.props(styles.reportTime)}>{formatRelativeTime(report.createdAt)}</span>
									</div>
									<span {...stylex.props(styles.reportUser)}>Reported by @{report.reporterUsername}</span>
								</div>
							);
						})
					)}
				</div>
			</div>

			<div {...stylex.props(styles.card)}>
				<div {...stylex.props(styles.cardHeader)}>
					<h2 {...stylex.props(styles.cardTitle)}>Comments ({comments.length})</h2>
				</div>
				<div>
					{comments.length === 0 ? (
						<p {...stylex.props(styles.emptyState)}>No comments on this post</p>
					) : (
						comments.map((comment, index) => {
							const isLast = index === comments.length - 1;
							return (
								<div
									key={comment.id}
									{...stylex.props(styles.comment, isLast && styles.commentLast)}
								>
									<div {...stylex.props(styles.commentHeader)}>
										<div {...stylex.props(styles.commentAvatar)}>
											<User size={12} />
										</div>
										<span {...stylex.props(styles.commentAuthor)}>
											{comment.authorDisplayName}
										</span>
										<span {...stylex.props(styles.commentTime)}>{formatRelativeTime(comment.createdAt)}</span>
									</div>
									<p {...stylex.props(styles.commentContent)}>{comment.content}</p>
								</div>
							);
						})
					)}
				</div>
			</div>
		</main>
	);
}
