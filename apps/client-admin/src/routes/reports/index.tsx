import * as stylex from "@stylexjs/stylex";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { Check, Clock, Eye, FileText, MessageSquare, User, X } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { requireAdminAccess } from "../../lib/auth-guard";
import { formatRelativeTime } from "../../lib/format";
import { listReports, reviewReport } from "../../server/functions/admin";
import { colors, radii, semanticColors, spacing } from "../../tokens.stylex";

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
	tabs: {
		display: "flex",
		gap: spacing.sm,
	},
	tab: {
		paddingInline: spacing.md,
		paddingBlock: spacing.sm,
		borderRadius: radii.md,
		border: "none",
		backgroundColor: "transparent",
		color: semanticColors.textTertiary,
		fontSize: "0.875rem",
		fontWeight: 500,
		cursor: "pointer",
		":hover": {
			backgroundColor: semanticColors.bgSecondary,
			color: semanticColors.textPrimary,
		},
	},
	tabActive: {
		backgroundColor: semanticColors.bgSecondary,
		color: semanticColors.textPrimary,
	},
	reportsList: {
		display: "flex",
		flexDirection: "column",
		gap: spacing.md,
	},
	reportCard: {
		backgroundColor: semanticColors.surfaceCard,
		borderRadius: radii.lg,
		border: `1px solid ${semanticColors.borderSubtle}`,
		overflow: "hidden",
	},
	reportHeader: {
		padding: spacing.md,
		backgroundColor: semanticColors.bgSecondary,
		display: "flex",
		alignItems: "center",
		justifyContent: "space-between",
	},
	reportInfo: {
		display: "flex",
		alignItems: "center",
		gap: spacing.md,
	},
	reportBadge: {
		display: "flex",
		alignItems: "center",
		gap: spacing.xs,
		paddingInline: spacing.sm,
		paddingBlock: "4px",
		borderRadius: radii.full,
		fontSize: "0.75rem",
		fontWeight: 500,
	},
	badgePost: {
		backgroundColor: semanticColors.tintBlue,
		color: semanticColors.accentBlue,
	},
	badgeComment: {
		backgroundColor: semanticColors.tintPurple,
		color: semanticColors.accentPurple,
	},
	badgeUser: {
		backgroundColor: semanticColors.tintGreen,
		color: semanticColors.accentGreen,
	},
	reportId: {
		color: semanticColors.textTertiary,
		fontSize: "0.75rem",
	},
	reportStatus: {
		display: "flex",
		alignItems: "center",
		gap: spacing.xs,
		fontSize: "0.75rem",
	},
	statusPending: {
		color: semanticColors.accentAmber,
	},
	statusResolved: {
		color: semanticColors.accentGreen,
	},
	statusDismissed: {
		color: semanticColors.textTertiary,
	},
	reportContent: {
		padding: spacing.lg,
	},
	reportReason: {
		marginBottom: spacing.md,
	},
	reasonLabel: {
		color: semanticColors.textTertiary,
		fontSize: "0.75rem",
		marginBottom: spacing.xs,
	},
	reasonText: {
		color: semanticColors.textPrimary,
		fontWeight: 500,
	},
	targetSection: {
		backgroundColor: semanticColors.bgSecondary,
		borderRadius: radii.md,
		padding: spacing.md,
		marginBottom: spacing.md,
	},
	targetHeader: {
		display: "flex",
		alignItems: "center",
		gap: spacing.sm,
		marginBottom: spacing.sm,
	},
	targetLabel: {
		color: semanticColors.textTertiary,
		fontSize: "0.75rem",
	},
	targetContent: {
		color: semanticColors.textSecondary,
		fontSize: "0.875rem",
	},
	reportMeta: {
		display: "flex",
		alignItems: "center",
		gap: spacing.lg,
		color: semanticColors.textTertiary,
		fontSize: "0.75rem",
	},
	metaItem: {
		display: "flex",
		alignItems: "center",
		gap: spacing.xs,
	},
	reportFooter: {
		padding: spacing.md,
		borderTop: `1px solid ${semanticColors.borderSubtle}`,
		display: "flex",
		alignItems: "center",
		justifyContent: "space-between",
	},
	viewLink: {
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
	actions: {
		display: "flex",
		gap: spacing.sm,
	},
	actionButton: {
		display: "flex",
		alignItems: "center",
		gap: spacing.xs,
		paddingInline: spacing.md,
		paddingBlock: spacing.sm,
		borderRadius: radii.md,
		border: "none",
		fontSize: "0.875rem",
		fontWeight: 500,
		cursor: "pointer",
	},
	resolveButton: {
		backgroundColor: colors.green600,
		color: colors.white,
		":hover": {
			backgroundColor: colors.green700,
		},
	},
	dismissButton: {
		backgroundColor: semanticColors.bgSecondary,
		color: semanticColors.textPrimary,
		":hover": {
			backgroundColor: semanticColors.bgHover,
		},
	},
});

export const Route = createFileRoute("/reports/")({
	beforeLoad: requireAdminAccess,
	loader: async () => listReports({ data: {} }),
	component: ReportsPage,
});

const TABS = [
	{ key: "pending", label: "Pending" },
	{ key: "reviewed", label: "Reviewed" },
	{ key: "dismissed", label: "Dismissed" },
	{ key: "all", label: "All" },
] as const;

function ReportsPage() {
	const router = useRouter();
	const { reports } = Route.useLoaderData();
	const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("pending");
	const [pendingId, setPendingId] = useState<string | null>(null);

	const counts = useMemo(
		() =>
			reports.reduce<Record<string, number>>((acc, report) => {
				acc[report.status] = (acc[report.status] || 0) + 1;
				return acc;
			}, {}),
		[reports],
	);

	const visibleReports = tab === "all" ? reports : reports.filter((r) => r.status === tab);

	const handleReview = useCallback(
		async (reportId: string, action: "dismiss" | "remove_content") => {
			setPendingId(reportId);
			try {
				await reviewReport({ data: { reportId, action } });
				await router.invalidate();
			} catch (error) {
				console.error("Failed to review report:", error);
			} finally {
				setPendingId(null);
			}
		},
		[router],
	);

	const getTargetIcon = (type: string) => {
		switch (type) {
			case "post":
				return FileText;
			case "comment":
				return MessageSquare;
			default:
				return User;
		}
	};

	const getTargetBadgeStyle = (type: string) => {
		switch (type) {
			case "post":
				return styles.badgePost;
			case "comment":
				return styles.badgeComment;
			default:
				return styles.badgeUser;
		}
	};

	const getStatusStyle = (status: string) => {
		switch (status) {
			case "resolved":
				return styles.statusResolved;
			case "dismissed":
				return styles.statusDismissed;
			default:
				return styles.statusPending;
		}
	};

	const getTargetLink = (type: string, id: string) => {
		switch (type) {
			case "post":
				return { to: "/posts/$postId" as const, params: { postId: id } };
			case "user":
				return { to: "/users/$userId" as const, params: { userId: id } };
			default:
				return { to: "/posts/$postId" as const, params: { postId: id } };
		}
	};

	return (
		<main {...stylex.props(styles.container)}>
			<header {...stylex.props(styles.header)}>
				<h1 {...stylex.props(styles.title)}>Reports</h1>
				<div {...stylex.props(styles.tabs)}>
					{TABS.map((t) => (
						<button
							key={t.key}
							type="button"
							onClick={() => setTab(t.key)}
							aria-pressed={tab === t.key}
							{...stylex.props(styles.tab, tab === t.key && styles.tabActive)}
						>
							{t.label} ({t.key === "all" ? reports.length : (counts[t.key] ?? 0)})
						</button>
					))}
				</div>
			</header>

			<div {...stylex.props(styles.reportsList)}>
				{visibleReports.length === 0 && (
					<p {...stylex.props(styles.reportId)}>Nothing in this queue.</p>
				)}
				{visibleReports.map((report) => {
					const TargetIcon = getTargetIcon(report.targetType);
					const targetLink = getTargetLink(report.targetType, report.targetId);

					return (
						<article key={report.id} {...stylex.props(styles.reportCard)}>
							<div {...stylex.props(styles.reportHeader)}>
								<div {...stylex.props(styles.reportInfo)}>
									<span
										{...stylex.props(styles.reportBadge, getTargetBadgeStyle(report.targetType))}
									>
										<TargetIcon size={12} />
										{report.targetType}
									</span>
									<span {...stylex.props(styles.reportId)}>Report #{report.id}</span>
								</div>
								<div {...stylex.props(styles.reportStatus, getStatusStyle(report.status))}>
									<Clock size={12} />
									{report.status}
								</div>
							</div>

							<div {...stylex.props(styles.reportContent)}>
								<div {...stylex.props(styles.reportReason)}>
									<div {...stylex.props(styles.reasonLabel)}>Reason</div>
									<div {...stylex.props(styles.reasonText)}>{report.reason}</div>
								</div>

								<div {...stylex.props(styles.targetSection)}>
									<div {...stylex.props(styles.targetHeader)}>
										<TargetIcon size={14} />
										<span {...stylex.props(styles.targetLabel)}>Reported {report.targetType}</span>
									</div>
									<p {...stylex.props(styles.targetContent)}>
										{report.description ?? "No further detail supplied."}
									</p>
								</div>

								<div {...stylex.props(styles.reportMeta)}>
									<span {...stylex.props(styles.metaItem)}>
										<User size={12} />
										Reported by @{report.reporterUsername}
									</span>
									<span {...stylex.props(styles.metaItem)}>
										<Clock size={12} />
										{formatRelativeTime(report.createdAt)}
									</span>
								</div>
							</div>

							<div {...stylex.props(styles.reportFooter)}>
								<Link {...targetLink} {...stylex.props(styles.viewLink)}>
									<Eye size={14} />
									View {report.targetType}
								</Link>

								{report.status === "pending" && (
									<div {...stylex.props(styles.actions)}>
										<button
											type="button"
											onClick={() => handleReview(report.id, "dismiss")}
											disabled={pendingId === report.id}
											{...stylex.props(styles.actionButton, styles.dismissButton)}
										>
											<X size={14} />
											Dismiss
										</button>
										<button
											type="button"
											onClick={() => handleReview(report.id, "remove_content")}
											disabled={pendingId === report.id}
											{...stylex.props(styles.actionButton, styles.resolveButton)}
										>
											<Check size={14} />
											Take Action
										</button>
									</div>
								)}
							</div>
						</article>
					);
				})}
			</div>
		</main>
	);
}
