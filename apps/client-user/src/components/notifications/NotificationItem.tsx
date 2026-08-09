import * as stylex from "@stylexjs/stylex";
import { useNavigate } from "@tanstack/react-router";
import { AtSign, Heart, MessageCircle, UserPlus, X } from "lucide-react";
import { useState } from "react";
import { deleteNotification, markAsRead } from "../../server/functions/notifications";
import { radii, semanticColors, spacing } from "../../tokens.stylex";
import { RelativeTime } from "../shared/RelativeTime";
import { UserAvatar } from "../users/UserAvatar";

const styles = stylex.create({
	item: {
		display: "flex",
		alignItems: "flex-start",
		gap: spacing.md,
		padding: spacing.lg,
		transition: "background-color 0.2s",
		cursor: "pointer",
		borderBottomWidth: "1px",
		borderBottomStyle: "solid",
		borderBottomColor: semanticColors.borderSubtle,
		":hover": {
			backgroundColor: semanticColors.bgHover,
		},
	},
	itemUnread: {
		backgroundColor: semanticColors.tintBlue,
		":hover": {
			backgroundColor: semanticColors.tintBlueHover,
		},
	},
	// Small badge pinned to the avatar so the notification type is readable at a
	// glance. Previously these styles existed but were never rendered, leaving
	// every notification looking identical.
	iconContainer: {
		position: "absolute",
		right: "-2px",
		bottom: "-2px",
		width: "18px",
		height: "18px",
		borderRadius: radii.full,
		display: "flex",
		alignItems: "center",
		justifyContent: "center",
		flexShrink: 0,
		borderWidth: "2px",
		borderStyle: "solid",
		borderColor: semanticColors.bgPrimary,
	},
	iconLike: {
		backgroundColor: semanticColors.tintRed,
		color: semanticColors.accentRed,
	},
	iconComment: {
		backgroundColor: semanticColors.tintBlue,
		color: semanticColors.accentBlue,
	},
	iconFollow: {
		backgroundColor: semanticColors.tintPurple,
		color: semanticColors.accentPurple,
	},
	iconMention: {
		backgroundColor: semanticColors.tintGreen,
		color: semanticColors.accentGreen,
	},
	content: {
		flex: 1,
		minWidth: 0,
	},
	textRow: {
		display: "flex",
		alignItems: "center",
		gap: spacing.xs,
		flexWrap: "wrap",
	},
	actorName: {
		fontWeight: 600,
		color: semanticColors.textPrimary,
	},
	message: {
		color: semanticColors.textSecondary,
	},
	preview: {
		marginTop: spacing.xs,
		marginBottom: 0,
		color: semanticColors.textMuted,
		fontSize: "0.875rem",
		overflow: "hidden",
		textOverflow: "ellipsis",
		whiteSpace: "nowrap",
	},
	meta: {
		display: "flex",
		alignItems: "center",
		gap: spacing.sm,
		marginTop: spacing.xs,
	},
	unreadDot: {
		width: "8px",
		height: "8px",
		borderRadius: radii.full,
		backgroundColor: semanticColors.primary,
		flexShrink: 0,
	},
	deleteButton: {
		display: "flex",
		alignItems: "center",
		justifyContent: "center",
		padding: spacing.sm,
		borderRadius: radii.full,
		backgroundColor: "transparent",
		border: "none",
		cursor: "pointer",
		color: semanticColors.textTertiary,
		transition: "all 0.2s",
		flexShrink: 0,
		":hover": {
			backgroundColor: semanticColors.tintRed,
			color: semanticColors.accentRed,
		},
		":disabled": {
			opacity: 0.5,
			cursor: "not-allowed",
		},
	},
	avatarWrapper: {
		position: "relative",
		flexShrink: 0,
	},
});

const TYPE_BADGES = {
	like: { icon: Heart, style: styles.iconLike },
	comment: { icon: MessageCircle, style: styles.iconComment },
	follow: { icon: UserPlus, style: styles.iconFollow },
	mention: { icon: AtSign, style: styles.iconMention },
} as const;

interface NotificationItemProps {
	notification: {
		id: string;
		type: string;
		read: boolean;
		actor?: {
			id: string;
			username: string;
			displayName: string;
			avatarUrl?: string;
		};
		postId?: string;
		commentId?: string;
		postContent?: string;
		commentContent?: string;
		createdAt: Date;
	};
	onRead?: () => void;
	onDelete?: () => void;
}

export function NotificationItem({ notification, onRead, onDelete }: NotificationItemProps) {
	const navigate = useNavigate();
	const [loading, setLoading] = useState(false);

	const getMessage = () => {
		switch (notification.type) {
			case "like":
				return notification.commentId ? "liked your comment" : "liked your post";
			case "comment":
				return "commented on your post";
			case "follow":
				return "started following you";
			case "mention":
				return "mentioned you";
			default:
				return "interacted with you";
		}
	};

	const getPreview = () => {
		if (notification.commentContent) {
			return notification.commentContent;
		}
		if (notification.postContent) {
			return notification.postContent;
		}
		return null;
	};

	const handleClick = async () => {
		// Mark as read if unread
		if (!notification.read) {
			try {
				await markAsRead({ data: notification.id });
				onRead?.();
			} catch (error) {
				console.error("Failed to mark as read:", error);
			}
		}

		// Navigate to relevant content
		if (notification.type === "follow" && notification.actor) {
			navigate({ to: "/users/$username", params: { username: notification.actor.username } });
		} else if (notification.postId) {
			navigate({ to: "/posts/$postId", params: { postId: notification.postId } });
		}
	};

	const handleDelete = async (e: React.MouseEvent) => {
		e.stopPropagation();
		if (loading) return;

		setLoading(true);
		try {
			await deleteNotification({ data: notification.id });
			onDelete?.();
		} catch (error) {
			console.error("Failed to delete notification:", error);
		} finally {
			setLoading(false);
		}
	};

	const preview = getPreview();
	const badge = TYPE_BADGES[notification.type as keyof typeof TYPE_BADGES];
	const BadgeIcon = badge?.icon;

	return (
		<div
			{...stylex.props(styles.item, !notification.read && styles.itemUnread)}
			onClick={handleClick}
			onKeyDown={(e) => e.key === "Enter" && handleClick()}
			role="button"
			tabIndex={0}
		>
			<div {...stylex.props(styles.avatarWrapper)}>
				{notification.actor && (
					<UserAvatar
						avatarUrl={notification.actor.avatarUrl}
						username={notification.actor.username}
						size="sm"
					/>
				)}
				{BadgeIcon && (
					<span {...stylex.props(styles.iconContainer, badge.style)}>
						<BadgeIcon size={10} aria-hidden="true" />
					</span>
				)}
			</div>

			<div {...stylex.props(styles.content)}>
				<div {...stylex.props(styles.textRow)}>
					<span {...stylex.props(styles.actorName)}>
						{notification.actor?.displayName || "Someone"}
					</span>
					<span {...stylex.props(styles.message)}>{getMessage()}</span>
				</div>

				{preview && <p {...stylex.props(styles.preview)}>"{preview}"</p>}

				<div {...stylex.props(styles.meta)}>
					<RelativeTime date={notification.createdAt} />
					{!notification.read && <span {...stylex.props(styles.unreadDot)} />}
				</div>
			</div>

			<button
				type="button"
				onClick={handleDelete}
				disabled={loading}
				{...stylex.props(styles.deleteButton)}
				title="Delete notification"
			>
				<X size={16} />
			</button>
		</div>
	);
}
