import * as stylex from "@stylexjs/stylex";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { ExternalLink, Eye, Flag, Search, Trash2, User } from "lucide-react";
import { useCallback, useState } from "react";
import { requireAdminAccess } from "../lib/auth-guard";
import { formatRelativeTime } from "../lib/format";
import { deleteCommentAdmin, listComments } from "../server/functions/admin";
import { colors, radii, semanticColors, spacing } from "../tokens.stylex";

const styles = stylex.create({
	container: {
		maxWidth: "1400px",
		marginInline: "auto",
		paddingInline: spacing.lg,
		paddingBlock: spacing.xl,
	},
	header: {
		display: "flex",
		alignItems: "center",
		justifyContent: "space-between",
		marginBottom: spacing.xl,
	},
	title: {
		fontSize: "1.875rem",
		fontWeight: 700,
		color: semanticColors.textPrimary,
	},
	filters: {
		display: "flex",
		alignItems: "center",
		gap: spacing.md,
	},
	searchContainer: {
		position: "relative",
		width: "300px",
	},
	searchIcon: {
		position: "absolute",
		left: spacing.md,
		top: "50%",
		transform: "translateY(-50%)",
		color: semanticColors.textTertiary,
	},
	searchInput: {
		width: "100%",
		paddingBlock: spacing.sm,
		paddingLeft: "40px",
		paddingRight: spacing.md,
		borderRadius: radii.md,
		border: `1px solid ${semanticColors.borderDefault}`,
		backgroundColor: semanticColors.surfaceInput,
		color: semanticColors.textPrimary,
		fontSize: "0.875rem",
		"::placeholder": {
			color: semanticColors.textTertiary,
		},
		":focus": {
			outline: "none",
			borderColor: semanticColors.borderFocus,
		},
	},
	filterSelect: {
		paddingBlock: spacing.sm,
		paddingInline: spacing.md,
		borderRadius: radii.md,
		border: `1px solid ${semanticColors.borderDefault}`,
		backgroundColor: semanticColors.surfaceInput,
		color: semanticColors.textPrimary,
		fontSize: "0.875rem",
		cursor: "pointer",
	},
	table: {
		width: "100%",
		backgroundColor: semanticColors.surfaceCard,
		borderRadius: radii.lg,
		border: `1px solid ${semanticColors.borderSubtle}`,
		overflow: "hidden",
	},
	tableHeader: {
		backgroundColor: semanticColors.bgSecondary,
	},
	tableRow: {
		borderBottom: `1px solid ${semanticColors.borderSubtle}`,
		":hover": {
			backgroundColor: semanticColors.bgHover,
		},
	},
	tableRowLast: {
		borderBottom: "none",
	},
	th: {
		textAlign: "left",
		padding: spacing.md,
		color: semanticColors.textTertiary,
		fontSize: "0.75rem",
		fontWeight: 600,
		textTransform: "uppercase",
		letterSpacing: "0.05em",
	},
	td: {
		padding: spacing.md,
		color: semanticColors.textSecondary,
		fontSize: "0.875rem",
	},
	userCell: {
		display: "flex",
		alignItems: "center",
		gap: spacing.sm,
	},
	avatar: {
		width: "32px",
		height: "32px",
		borderRadius: "50%",
		backgroundColor: semanticColors.bgSecondary,
		display: "flex",
		alignItems: "center",
		justifyContent: "center",
		color: semanticColors.textTertiary,
	},
	userName: {
		color: semanticColors.textPrimary,
		fontWeight: 500,
		textDecoration: "none",
		":hover": {
			textDecoration: "underline",
		},
	},
	commentContent: {
		maxWidth: "400px",
		overflow: "hidden",
		textOverflow: "ellipsis",
		whiteSpace: "nowrap",
	},
	postLink: {
		display: "flex",
		alignItems: "center",
		gap: spacing.xs,
		color: colors.blue400,
		textDecoration: "none",
		fontSize: "0.875rem",
		":hover": {
			textDecoration: "underline",
		},
	},
	flagged: {
		display: "flex",
		alignItems: "center",
		gap: spacing.xs,
		color: semanticColors.accentAmber,
	},
	actionsCell: {
		display: "flex",
		alignItems: "center",
		gap: spacing.sm,
	},
	actionButton: {
		padding: spacing.sm,
		borderRadius: radii.md,
		border: "none",
		backgroundColor: "transparent",
		color: semanticColors.textTertiary,
		cursor: "pointer",
		":hover": {
			backgroundColor: semanticColors.bgHover,
			color: semanticColors.textPrimary,
		},
	},
	deleteButton: {
		":hover": {
			backgroundColor: semanticColors.tintRed,
			color: semanticColors.accentRed,
		},
	},
});

export const Route = createFileRoute("/comments")({
	beforeLoad: requireAdminAccess,
	loader: async () => listComments({ data: {} }),
	component: CommentsPage,
});

function CommentsPage() {
	const router = useRouter();
	const { comments } = Route.useLoaderData();
	const [search, setSearch] = useState("");
	const [pendingId, setPendingId] = useState<string | null>(null);

	const term = search.trim().toLowerCase();
	const visibleComments = comments.filter(
		(comment) =>
			!term ||
			comment.content.toLowerCase().includes(term) ||
			comment.authorUsername.toLowerCase().includes(term),
	);

	const handleDelete = useCallback(
		async (commentId: string) => {
			setPendingId(commentId);
			try {
				await deleteCommentAdmin({ data: { commentId, reason: "Removed by moderator" } });
				await router.invalidate();
			} catch (error) {
				console.error("Failed to delete comment:", error);
			} finally {
				setPendingId(null);
			}
		},
		[router],
	);

	return (
		<main {...stylex.props(styles.container)}>
			<header {...stylex.props(styles.header)}>
				<h1 {...stylex.props(styles.title)}>Comments</h1>
				<div {...stylex.props(styles.filters)}>
					<div {...stylex.props(styles.searchContainer)}>
						<Search size={16} {...stylex.props(styles.searchIcon)} />
						<input
							type="search"
							placeholder="Search comments..."
							value={search}
							onChange={(e) => setSearch(e.target.value)}
							aria-label="Search comments"
							{...stylex.props(styles.searchInput)}
						/>
					</div>
				</div>
			</header>

			<table {...stylex.props(styles.table)}>
				<thead {...stylex.props(styles.tableHeader)}>
					<tr>
						<th {...stylex.props(styles.th)}>Author</th>
						<th {...stylex.props(styles.th)}>Comment</th>
						<th {...stylex.props(styles.th)}>Post</th>
						<th {...stylex.props(styles.th)}>Reports</th>
						<th {...stylex.props(styles.th)}>Date</th>
						<th {...stylex.props(styles.th)}>Actions</th>
					</tr>
				</thead>
				<tbody>
					{visibleComments.map((comment, index) => {
						const isLast = index === visibleComments.length - 1;
						return (
							<tr
								key={comment.id}
								{...stylex.props(styles.tableRow, isLast && styles.tableRowLast)}
							>
								<td {...stylex.props(styles.td)}>
									<div {...stylex.props(styles.userCell)}>
										<div {...stylex.props(styles.avatar)}>
											<User size={16} />
										</div>
										<Link
											to="/users/$userId"
											params={{ userId: comment.authorId }}
											{...stylex.props(styles.userName)}
										>
											{comment.authorDisplayName}
										</Link>
									</div>
								</td>
								<td {...stylex.props(styles.td)}>
									<span {...stylex.props(styles.commentContent)}>{comment.content}</span>
								</td>
								<td {...stylex.props(styles.td)}>
									<Link
										to="/posts/$postId"
										params={{ postId: comment.postId }}
										{...stylex.props(styles.postLink)}
									>
										View post
										<ExternalLink size={12} />
									</Link>
								</td>
								<td {...stylex.props(styles.td)}>
									{comment.reportCount > 0 ? (
										<span {...stylex.props(styles.flagged)}>
											<Flag size={14} /> {comment.reportCount}
										</span>
									) : (
										"-"
									)}
								</td>
								<td {...stylex.props(styles.td)}>{formatRelativeTime(comment.createdAt)}</td>
								<td {...stylex.props(styles.td)}>
									<div {...stylex.props(styles.actionsCell)}>
										<Link
											to="/posts/$postId"
											params={{ postId: comment.postId }}
											title="View in context"
											aria-label="View in context"
											{...stylex.props(styles.actionButton)}
										>
											<Eye size={16} />
										</Link>
										<button
											type="button"
											onClick={() => handleDelete(comment.id)}
											disabled={pendingId === comment.id}
											title="Delete comment"
											aria-label="Delete comment"
											{...stylex.props(styles.actionButton, styles.deleteButton)}
										>
											<Trash2 size={16} />
										</button>
									</div>
								</td>
							</tr>
						);
					})}
				</tbody>
			</table>
		</main>
	);
}
