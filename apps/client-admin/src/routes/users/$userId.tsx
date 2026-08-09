import * as stylex from "@stylexjs/stylex";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { ArrowLeft, Ban, Calendar, Heart, Mail, MessageSquare, Shield, User } from "lucide-react";
import { useCallback, useState } from "react";
import { requireAdminAccess } from "../../lib/auth-guard";
import { formatDate, formatRelativeTime } from "../../lib/format";
import {
	banUser,
	getUserDetails,
	listUserPosts,
	unbanUser,
	updateUserRole,
} from "../../server/functions/admin";
import { colors, radii, semanticColors, spacing } from "../../tokens.stylex";

const styles = stylex.create({
	container: {
		maxWidth: "1400px",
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
	header: {
		display: "flex",
		alignItems: "flex-start",
		justifyContent: "space-between",
		marginBottom: spacing.xl,
	},
	userSection: {
		display: "flex",
		alignItems: "center",
		gap: spacing.lg,
	},
	avatar: {
		width: "80px",
		height: "80px",
		borderRadius: "50%",
		backgroundColor: semanticColors.bgSecondary,
		display: "flex",
		alignItems: "center",
		justifyContent: "center",
		color: semanticColors.textSecondary,
	},
	userInfo: {
		display: "flex",
		flexDirection: "column",
		gap: spacing.xs,
	},
	displayName: {
		fontSize: "1.5rem",
		fontWeight: 700,
		color: semanticColors.textPrimary,
	},
	username: {
		color: semanticColors.textSecondary,
		fontSize: "1rem",
	},
	badges: {
		display: "flex",
		gap: spacing.sm,
		marginTop: spacing.sm,
	},
	badge: {
		display: "inline-flex",
		alignItems: "center",
		paddingInline: spacing.sm,
		paddingBlock: "4px",
		borderRadius: radii.full,
		fontSize: "0.75rem",
		fontWeight: 500,
	},
	badgeUser: {
		backgroundColor: semanticColors.bgSecondary,
		color: semanticColors.textSecondary,
	},
	badgeAdmin: {
		backgroundColor: semanticColors.tintPurple,
		color: semanticColors.accentPurple,
	},
	badgeActive: {
		backgroundColor: semanticColors.tintGreen,
		color: semanticColors.accentGreen,
	},
	badgeBanned: {
		backgroundColor: semanticColors.tintRed,
		color: semanticColors.accentRed,
	},
	actions: {
		display: "flex",
		gap: spacing.sm,
	},
	actionButton: {
		display: "flex",
		alignItems: "center",
		gap: spacing.sm,
		paddingInline: spacing.md,
		paddingBlock: spacing.sm,
		borderRadius: radii.md,
		border: "none",
		fontSize: "0.875rem",
		fontWeight: 500,
		cursor: "pointer",
	},
	banButton: {
		backgroundColor: colors.red600,
		// Solid destructive button - the label stays white in both themes.
		color: colors.white,
		":hover": {
			backgroundColor: colors.red700,
		},
	},
	roleButton: {
		backgroundColor: semanticColors.bgSecondary,
		color: semanticColors.textPrimary,
		":hover": {
			backgroundColor: semanticColors.bgHover,
		},
	},
	grid: {
		display: "grid",
		gridTemplateColumns: "1fr 2fr",
		gap: spacing.lg,
	},
	sidebar: {
		display: "flex",
		flexDirection: "column",
		gap: spacing.lg,
	},
	card: {
		backgroundColor: semanticColors.surfaceCard,
		borderRadius: radii.lg,
		border: `1px solid ${semanticColors.borderSubtle}`,
		overflow: "hidden",
	},
	cardHeader: {
		padding: spacing.md,
		borderBottom: `1px solid ${semanticColors.borderSubtle}`,
	},
	cardTitle: {
		fontSize: "1rem",
		fontWeight: 600,
		color: semanticColors.textPrimary,
	},
	cardContent: {
		padding: spacing.md,
	},
	infoList: {
		display: "flex",
		flexDirection: "column",
		gap: spacing.md,
	},
	infoItem: {
		display: "flex",
		alignItems: "center",
		gap: spacing.md,
	},
	infoIcon: {
		color: semanticColors.textTertiary,
	},
	infoLabel: {
		color: semanticColors.textSecondary,
		fontSize: "0.875rem",
	},
	infoValue: {
		color: semanticColors.textPrimary,
		fontSize: "0.875rem",
	},
	statsGrid: {
		display: "grid",
		gridTemplateColumns: "repeat(3, 1fr)",
		gap: spacing.md,
	},
	stat: {
		textAlign: "center",
		paddingBlock: spacing.md,
	},
	statValue: {
		fontSize: "1.5rem",
		fontWeight: 700,
		color: semanticColors.textPrimary,
	},
	statLabel: {
		fontSize: "0.75rem",
		color: semanticColors.textSecondary,
		marginTop: "4px",
	},
	mainContent: {
		display: "flex",
		flexDirection: "column",
		gap: spacing.lg,
	},
	postsList: {
		display: "flex",
		flexDirection: "column",
	},
	post: {
		padding: spacing.md,
		borderBottom: `1px solid ${semanticColors.borderSubtle}`,
	},
	postLast: {
		borderBottom: "none",
	},
	postContent: {
		color: semanticColors.textSecondary,
		fontSize: "0.875rem",
		marginBottom: spacing.sm,
	},
	postMeta: {
		display: "flex",
		alignItems: "center",
		gap: spacing.md,
		color: semanticColors.textTertiary,
		fontSize: "0.75rem",
	},
	postMetaItem: {
		display: "flex",
		alignItems: "center",
		gap: "4px",
	},
	emptyState: {
		textAlign: "center",
		color: semanticColors.textSecondary,
		paddingBlock: spacing.xl,
	},
});

export const Route = createFileRoute("/users/$userId")({
	beforeLoad: requireAdminAccess,
	loader: async ({ params }) => {
		const user = await getUserDetails({ data: params.userId });
		const posts = user ? await listUserPosts({ data: user.username }) : [];
		return { user, posts };
	},
	component: UserDetailPage,
});

function UserDetailPage() {
	const router = useRouter();
	const { user, posts } = Route.useLoaderData();
	const [busy, setBusy] = useState(false);

	// The admin user payload has no like count; sum the likes their posts received.
	const likesReceived = posts.reduce((total, post) => total + post.likeCount, 0);

	const handleToggleBan = useCallback(async () => {
		if (!user) return;
		setBusy(true);
		try {
			if (user.status === "banned") {
				await unbanUser({ data: user.id });
			} else {
				await banUser({ data: { userId: user.id, reason: "Violated community guidelines" } });
			}
			await router.invalidate();
		} catch (error) {
			console.error("Failed to update ban status:", error);
		} finally {
			setBusy(false);
		}
	}, [router, user]);

	const handleCycleRole = useCallback(async () => {
		if (!user) return;
		const next = user.role === "user" ? "moderator" : user.role === "moderator" ? "admin" : "user";
		setBusy(true);
		try {
			await updateUserRole({ data: { userId: user.id, role: next } });
			await router.invalidate();
		} catch (error) {
			console.error("Failed to update role:", error);
		} finally {
			setBusy(false);
		}
	}, [router, user]);

	if (!user) {
		return (
			<main {...stylex.props(styles.container)}>
				<Link to="/users" {...stylex.props(styles.backLink)}>
					<ArrowLeft size={16} />
					Back to users
				</Link>
				<p>User not found.</p>
			</main>
		);
	}

	return (
		<main {...stylex.props(styles.container)}>
			<Link to="/users" {...stylex.props(styles.backLink)}>
				<ArrowLeft size={16} />
				Back to Users
			</Link>

			<header {...stylex.props(styles.header)}>
				<div {...stylex.props(styles.userSection)}>
					<div {...stylex.props(styles.avatar)}>
						<User size={40} />
					</div>
					<div {...stylex.props(styles.userInfo)}>
						<h1 {...stylex.props(styles.displayName)}>{user.displayName}</h1>
						<span {...stylex.props(styles.username)}>@{user.username}</span>
						<div {...stylex.props(styles.badges)}>
							<span {...stylex.props(styles.badge, styles.badgeUser)}>{user.role}</span>
							<span
								{...stylex.props(
									styles.badge,
									user.status === "active" ? styles.badgeActive : styles.badgeBanned,
								)}
							>
								{user.status}
							</span>
						</div>
					</div>
				</div>

				<div {...stylex.props(styles.actions)}>
					<button
						type="button"
						onClick={handleCycleRole}
						disabled={busy}
						{...stylex.props(styles.actionButton, styles.roleButton)}
					>
						<Shield size={16} />
						Change Role
					</button>
					<button
						type="button"
						onClick={handleToggleBan}
						disabled={busy}
						{...stylex.props(styles.actionButton, styles.banButton)}
					>
						<Ban size={16} />
						{user.status === "banned" ? "Unban User" : "Ban User"}
					</button>
				</div>
			</header>

			<div {...stylex.props(styles.grid)}>
				<div {...stylex.props(styles.sidebar)}>
					<div {...stylex.props(styles.card)}>
						<div {...stylex.props(styles.cardHeader)}>
							<h2 {...stylex.props(styles.cardTitle)}>User Information</h2>
						</div>
						<div {...stylex.props(styles.cardContent)}>
							<div {...stylex.props(styles.infoList)}>
								<div {...stylex.props(styles.infoItem)}>
									<Mail size={16} {...stylex.props(styles.infoIcon)} />
									<div>
										<div {...stylex.props(styles.infoLabel)}>Email</div>
										<div {...stylex.props(styles.infoValue)}>{user.email}</div>
									</div>
								</div>
								<div {...stylex.props(styles.infoItem)}>
									<Calendar size={16} {...stylex.props(styles.infoIcon)} />
									<div>
										<div {...stylex.props(styles.infoLabel)}>Joined</div>
										<div {...stylex.props(styles.infoValue)}>{formatDate(user.createdAt)}</div>
									</div>
								</div>
								<div {...stylex.props(styles.infoItem)}>
									<User size={16} {...stylex.props(styles.infoIcon)} />
									<div>
										<div {...stylex.props(styles.infoLabel)}>User ID</div>
										<div {...stylex.props(styles.infoValue)}>{user.id}</div>
									</div>
								</div>
							</div>
						</div>
					</div>

					<div {...stylex.props(styles.card)}>
						<div {...stylex.props(styles.cardHeader)}>
							<h2 {...stylex.props(styles.cardTitle)}>Statistics</h2>
						</div>
						<div {...stylex.props(styles.cardContent)}>
							<div {...stylex.props(styles.statsGrid)}>
								<div {...stylex.props(styles.stat)}>
									<div {...stylex.props(styles.statValue)}>{user.postCount}</div>
									<div {...stylex.props(styles.statLabel)}>Posts</div>
								</div>
								<div {...stylex.props(styles.stat)}>
									<div {...stylex.props(styles.statValue)}>{user.commentCount}</div>
									<div {...stylex.props(styles.statLabel)}>Comments</div>
								</div>
								<div {...stylex.props(styles.stat)}>
									<div {...stylex.props(styles.statValue)}>{likesReceived}</div>
									<div {...stylex.props(styles.statLabel)}>Likes received</div>
								</div>
							</div>
						</div>
					</div>
				</div>

				<div {...stylex.props(styles.mainContent)}>
					<div {...stylex.props(styles.card)}>
						<div {...stylex.props(styles.cardHeader)}>
							<h2 {...stylex.props(styles.cardTitle)}>Recent Posts</h2>
						</div>
						<div {...stylex.props(styles.postsList)}>
							{posts.map((post, index) => {
								const isLast = index === posts.length - 1;
								return (
									<div key={post.id} {...stylex.props(styles.post, isLast && styles.postLast)}>
										<p {...stylex.props(styles.postContent)}>{post.content}</p>
										<div {...stylex.props(styles.postMeta)}>
											<span {...stylex.props(styles.postMetaItem)}>
												<Heart size={12} /> {post.likeCount}
											</span>
											<span {...stylex.props(styles.postMetaItem)}>
												<MessageSquare size={12} /> {post.commentCount}
											</span>
											<span>{formatRelativeTime(post.createdAt)}</span>
										</div>
									</div>
								);
							})}
						</div>
					</div>
				</div>
			</div>
		</main>
	);
}
