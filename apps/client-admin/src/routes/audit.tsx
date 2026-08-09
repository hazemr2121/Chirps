import * as stylex from "@stylexjs/stylex";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
	Ban,
	Calendar,
	Check,
	FileText,
	MessageSquare,
	Search,
	Shield,
	Trash2,
	User,
} from "lucide-react";
import { requireAdminAccess } from "../lib/auth-guard";
import { formatAuditDetails, formatRelativeTime } from "../lib/format";
import { getAuditLogs } from "../server/functions/admin";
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
	timeline: {
		position: "relative",
		paddingLeft: "32px",
	},
	timelineLine: {
		position: "absolute",
		left: "11px",
		top: 0,
		bottom: 0,
		width: "2px",
		backgroundColor: semanticColors.borderSubtle,
	},
	logEntry: {
		position: "relative",
		marginBottom: spacing.lg,
	},
	logEntryLast: {
		marginBottom: 0,
	},
	logIcon: {
		position: "absolute",
		left: "-32px",
		width: "24px",
		height: "24px",
		borderRadius: "50%",
		display: "flex",
		alignItems: "center",
		justifyContent: "center",
		backgroundColor: semanticColors.surfaceCard,
		border: `2px solid ${semanticColors.borderSubtle}`,
	},
	logIconBan: {
		backgroundColor: semanticColors.tintRed,
		borderColor: semanticColors.accentRed,
		color: semanticColors.accentRed,
	},
	logIconDelete: {
		backgroundColor: semanticColors.tintRed,
		borderColor: semanticColors.accentRed,
		color: semanticColors.accentRed,
	},
	logIconRole: {
		backgroundColor: semanticColors.tintPurple,
		borderColor: semanticColors.accentPurple,
		color: semanticColors.accentPurple,
	},
	logIconResolve: {
		backgroundColor: semanticColors.tintGreen,
		borderColor: semanticColors.accentGreen,
		color: semanticColors.accentGreen,
	},
	logIconDefault: {
		backgroundColor: semanticColors.surfaceCard,
		borderColor: semanticColors.borderDefault,
		color: semanticColors.textTertiary,
	},
	logCard: {
		backgroundColor: semanticColors.surfaceCard,
		borderRadius: radii.lg,
		border: `1px solid ${semanticColors.borderSubtle}`,
		padding: spacing.md,
	},
	logHeader: {
		display: "flex",
		alignItems: "flex-start",
		justifyContent: "space-between",
		marginBottom: spacing.sm,
	},
	logAction: {
		color: semanticColors.textPrimary,
		fontWeight: 500,
		fontSize: "0.9375rem",
	},
	logTime: {
		color: semanticColors.textTertiary,
		fontSize: "0.75rem",
		display: "flex",
		alignItems: "center",
		gap: spacing.xs,
	},
	logDescription: {
		color: semanticColors.textTertiary,
		fontSize: "0.875rem",
		marginBottom: spacing.md,
	},
	logMeta: {
		display: "flex",
		alignItems: "center",
		gap: spacing.lg,
		paddingTop: spacing.sm,
		borderTop: `1px solid ${semanticColors.borderSubtle}`,
	},
	logMetaItem: {
		display: "flex",
		alignItems: "center",
		gap: spacing.xs,
		color: semanticColors.textTertiary,
		fontSize: "0.75rem",
	},
	adminLink: {
		color: colors.blue400,
		textDecoration: "none",
		":hover": {
			textDecoration: "underline",
		},
	},
	targetLink: {
		color: semanticColors.textSecondary,
		textDecoration: "none",
		":hover": {
			textDecoration: "underline",
		},
	},
	dateHeader: {
		color: semanticColors.textTertiary,
		fontSize: "0.875rem",
		fontWeight: 600,
		marginBottom: spacing.md,
		marginTop: spacing.xl,
	},
	dateHeaderFirst: {
		marginTop: 0,
	},
});

export const Route = createFileRoute("/audit")({
	beforeLoad: requireAdminAccess,
	loader: async () => getAuditLogs({ data: { limit: 100 } }),
	component: AuditPage,
});

type AuditAction =
	| "ban_user"
	| "unban_user"
	| "delete_post"
	| "delete_comment"
	| "delete_user"
	| "update_role"
	| "review_report";

function AuditPage() {
	const { logs } = Route.useLoaderData();
	const [search, setSearch] = useState("");

	const term = search.trim().toLowerCase();
	const visibleLogs = logs.filter(
		(log) =>
			!term ||
			log.action.toLowerCase().includes(term) ||
			log.adminUsername.toLowerCase().includes(term) ||
			(log.details ?? "").toLowerCase().includes(term),
	);

	const getActionIcon = (action: AuditAction) => {
		switch (action) {
			case "ban_user":
			case "unban_user":
				return Ban;
			case "delete_post":
			case "delete_comment":
				return Trash2;
			case "update_role":
				return Shield;
			case "review_report":
				return Check;
			default:
				return FileText;
		}
	};

	const getIconStyle = (action: AuditAction) => {
		switch (action) {
			case "ban_user":
			case "delete_post":
			case "delete_comment":
			case "delete_user":
				return styles.logIconDelete;
			case "update_role":
				return styles.logIconRole;
			case "review_report":
				return styles.logIconResolve;
			default:
				return styles.logIconDefault;
		}
	};

	const getActionLabel = (action: AuditAction) => {
		switch (action) {
			case "ban_user":
				return "Banned User";
			case "unban_user":
				return "Unbanned User";
			case "delete_post":
				return "Deleted Post";
			case "delete_comment":
				return "Deleted Comment";
			case "delete_user":
				return "Deleted User";
			case "update_role":
				return "Changed Role";
			case "review_report":
				return "Reviewed Report";
			default:
				return action;
		}
	};

	const getTargetIcon = (type: string) => {
		switch (type) {
			case "user":
				return User;
			case "post":
				return FileText;
			case "comment":
				return MessageSquare;
			default:
				return FileText;
		}
	};

	// Group by calendar day, newest first.
	const groupedLogs = visibleLogs.reduce<Record<string, typeof visibleLogs>>((acc, log) => {
		const today = new Date().toDateString();
		const label = log.createdAt.toDateString() === today ? "Today" : log.createdAt.toDateString();
		(acc[label] ||= []).push(log);
		return acc;
	}, {});

	return (
		<main {...stylex.props(styles.container)}>
			<header {...stylex.props(styles.header)}>
				<h1 {...stylex.props(styles.title)}>Audit Log</h1>
				<div {...stylex.props(styles.filters)}>
					<div {...stylex.props(styles.searchContainer)}>
						<Search size={16} {...stylex.props(styles.searchIcon)} />
						<input
							type="search"
							placeholder="Search logs..."
							value={search}
							onChange={(e) => setSearch(e.target.value)}
							aria-label="Search audit logs"
							{...stylex.props(styles.searchInput)}
						/>
					</div>
				</div>
			</header>

			{Object.entries(groupedLogs).map(([date, logs], dateIndex) => (
				<div key={date}>
					<h2 {...stylex.props(styles.dateHeader, dateIndex === 0 && styles.dateHeaderFirst)}>
						{date}
					</h2>
					<div {...stylex.props(styles.timeline)}>
						<div {...stylex.props(styles.timelineLine)} />
						{logs.map((log, index) => {
							const ActionIcon = getActionIcon(log.action as AuditAction);
							const TargetIcon = getTargetIcon(log.targetType ?? "");
							const isLast = index === logs.length - 1;

							return (
								<div key={log.id} {...stylex.props(styles.logEntry, isLast && styles.logEntryLast)}>
									<div {...stylex.props(styles.logIcon, getIconStyle(log.action as AuditAction))}>
										<ActionIcon size={12} />
									</div>
									<div {...stylex.props(styles.logCard)}>
										<div {...stylex.props(styles.logHeader)}>
											<span {...stylex.props(styles.logAction)}>
												{getActionLabel(log.action as AuditAction)}
											</span>
											<span {...stylex.props(styles.logTime)}>
												<Calendar size={12} />
												{formatRelativeTime(log.createdAt)}
											</span>
										</div>
										{formatAuditDetails(log.details) && (
											<p {...stylex.props(styles.logDescription)}>
												{formatAuditDetails(log.details)}
											</p>
										)}
										<div {...stylex.props(styles.logMeta)}>
											<span {...stylex.props(styles.logMetaItem)}>
												<Shield size={12} />
												By{" "}
												<Link
													to="/users/$userId"
													params={{ userId: log.adminId }}
													{...stylex.props(styles.adminLink)}
												>
													@{log.adminUsername}
												</Link>
											</span>
											{log.targetType && log.targetId && (
												<span {...stylex.props(styles.logMetaItem)}>
													<TargetIcon size={12} />
													Target:{" "}
													{log.targetType === "user" ? (
														<Link
															to="/users/$userId"
															params={{ userId: log.targetId }}
															{...stylex.props(styles.targetLink)}
														>
															{log.targetType}
														</Link>
													) : log.targetType === "post" ? (
														<Link
															to="/posts/$postId"
															params={{ postId: log.targetId }}
															{...stylex.props(styles.targetLink)}
														>
															{log.targetType}
														</Link>
													) : (
														<span {...stylex.props(styles.targetLink)}>{log.targetType}</span>
													)}
												</span>
											)}
										</div>
									</div>
								</div>
							);
						})}
					</div>
				</div>
			))}
		</main>
	);
}
