import * as stylex from "@stylexjs/stylex";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AlertCircle, ArrowLeft, MessageCircle } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { CommentCard } from "../../components/comments/CommentCard";
import { CommentForm } from "../../components/comments/CommentForm";
import { PostCard } from "../../components/posts/PostCard";
import { LoadingSpinner } from "../../components/shared/LoadingSpinner";
import { getCurrentUser } from "../../server/functions/auth";
import { getPostComments } from "../../server/functions/comments";
import { getPost } from "../../server/functions/posts";
import { colors, radii, semanticColors, shadows, spacing } from "../../tokens.stylex";

const styles = stylex.create({
	container: {
		maxWidth: "42rem",
		marginLeft: "auto",
		marginRight: "auto",
		paddingLeft: spacing.lg,
		paddingRight: spacing.lg,
		paddingTop: spacing["2xl"],
		paddingBottom: spacing["3xl"],
	},
	header: {
		display: "flex",
		alignItems: "center",
		gap: spacing.md,
		marginBottom: spacing["2xl"],
	},
	backLink: {
		display: "flex",
		alignItems: "center",
		justifyContent: "center",
		flexShrink: 0,
		padding: spacing.sm,
		borderRadius: radii.lg,
		color: semanticColors.textSecondary,
		textDecoration: "none",
		transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
		":hover": {
			backgroundColor: semanticColors.bgHover,
			color: semanticColors.textPrimary,
		},
	},
	iconBox: {
		width: "2.25rem",
		height: "2.25rem",
		borderRadius: radii.lg,
		backgroundImage: `linear-gradient(135deg, ${colors.blue500}, ${colors.cyan500})`,
		display: "flex",
		alignItems: "center",
		justifyContent: "center",
		flexShrink: 0,
		boxShadow: "0 4px 12px -2px rgba(59, 130, 246, 0.25)",
	},
	title: {
		fontSize: "1.25rem",
		fontWeight: 700,
		color: semanticColors.textPrimary,
		letterSpacing: "-0.025em",
		margin: 0,
	},
	subtitle: {
		fontSize: "0.75rem",
		color: semanticColors.textSecondary,
		margin: 0,
	},
	card: {
		backgroundColor: semanticColors.surfaceCard,
		borderRadius: radii.xl,
		borderWidth: "1px",
		borderStyle: "solid",
		borderColor: semanticColors.borderSubtle,
		boxShadow: shadows.card,
		overflow: "hidden",
	},
	commentsCard: {
		marginTop: spacing["2xl"],
	},
	commentsHeader: {
		padding: spacing.xl,
		borderBottomWidth: "1px",
		borderBottomStyle: "solid",
		borderBottomColor: semanticColors.borderSubtle,
	},
	commentsHeading: {
		display: "flex",
		alignItems: "center",
		gap: spacing.md,
	},
	commentsTitle: {
		fontSize: "1rem",
		fontWeight: 700,
		color: semanticColors.textPrimary,
		margin: 0,
	},
	formWrapper: {
		marginTop: spacing.lg,
	},
	signInPrompt: {
		marginTop: spacing.lg,
		padding: spacing.lg,
		borderRadius: radii.lg,
		backgroundColor: semanticColors.bgSecondary,
		textAlign: "center",
		color: semanticColors.textSecondary,
		fontSize: "0.875rem",
	},
	signInLink: {
		color: colors.indigo500,
		fontWeight: 600,
		textDecoration: "none",
		":hover": {
			textDecoration: "underline",
		},
	},
	commentsList: {
		paddingLeft: spacing.xl,
		paddingRight: spacing.xl,
	},
	replyWrapper: {
		marginLeft: spacing.xl,
		paddingLeft: spacing.lg,
		borderLeftWidth: "2px",
		borderLeftStyle: "solid",
		borderLeftColor: semanticColors.borderSubtle,
	},
	emptyState: {
		paddingTop: spacing["4xl"],
		paddingBottom: spacing["4xl"],
		textAlign: "center",
	},
	emptyIcon: {
		width: "3rem",
		height: "3rem",
		borderRadius: radii.full,
		backgroundColor: semanticColors.bgSecondary,
		display: "flex",
		alignItems: "center",
		justifyContent: "center",
		marginLeft: "auto",
		marginRight: "auto",
		marginBottom: spacing.md,
	},
	emptyTitle: {
		color: semanticColors.textSecondary,
		fontSize: "0.9375rem",
		margin: 0,
	},
	emptyText: {
		color: semanticColors.textTertiary,
		fontSize: "0.875rem",
		marginTop: spacing.xs,
		marginBottom: 0,
	},
	loadingState: {
		display: "flex",
		alignItems: "center",
		justifyContent: "center",
		minHeight: "16rem",
	},
	notFound: {
		paddingTop: spacing["5xl"],
		paddingBottom: spacing["5xl"],
		paddingLeft: spacing.xl,
		paddingRight: spacing.xl,
		textAlign: "center",
	},
	notFoundIcon: {
		width: "4rem",
		height: "4rem",
		borderRadius: radii.xl,
		backgroundColor: semanticColors.tintRed,
		color: semanticColors.accentRed,
		display: "flex",
		alignItems: "center",
		justifyContent: "center",
		marginLeft: "auto",
		marginRight: "auto",
		marginBottom: spacing.lg,
	},
	notFoundTitle: {
		fontSize: "1.125rem",
		fontWeight: 600,
		color: semanticColors.textPrimary,
		marginTop: 0,
		marginBottom: spacing.sm,
	},
	notFoundText: {
		color: semanticColors.textSecondary,
		fontSize: "0.875rem",
		marginTop: 0,
		marginBottom: spacing["2xl"],
	},
	homeButton: {
		display: "inline-flex",
		alignItems: "center",
		gap: spacing.sm,
		paddingLeft: spacing["2xl"],
		paddingRight: spacing["2xl"],
		paddingTop: "0.625rem",
		paddingBottom: "0.625rem",
		backgroundImage: `linear-gradient(135deg, ${colors.indigo500}, ${colors.blue600})`,
		color: colors.white,
		borderRadius: radii.full,
		fontWeight: 600,
		fontSize: "0.875rem",
		textDecoration: "none",
		transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
		boxShadow: "0 4px 14px -2px rgba(99, 102, 241, 0.3)",
		":hover": {
			boxShadow: "0 8px 20px -2px rgba(99, 102, 241, 0.4)",
			transform: "translateY(-1px)",
		},
	},
	iconWhite: {
		color: colors.white,
	},
});

export const Route = createFileRoute("/posts/$postId")({
	component: PostPage,
});

type Post = Awaited<ReturnType<typeof getPost>>;
type Comment = Awaited<ReturnType<typeof getPostComments>>[number];
type CurrentUser = Awaited<ReturnType<typeof getCurrentUser>>;

function PostPage() {
	const { postId } = Route.useParams();
	const navigate = useNavigate();
	const [post, setPost] = useState<Post | null>(null);
	const [comments, setComments] = useState<Comment[]>([]);
	const [user, setUser] = useState<CurrentUser | null>(null);
	const [loading, setLoading] = useState(true);

	const loadData = useCallback(async () => {
		try {
			const [currentUser, postData, commentsData] = await Promise.all([
				getCurrentUser(),
				getPost({ data: postId }),
				getPostComments({ data: postId }),
			]);
			setUser(currentUser);
			setPost(postData);
			setComments(commentsData);
		} catch (error) {
			console.error("Failed to load post:", error);
		} finally {
			setLoading(false);
		}
	}, [postId]);

	useEffect(() => {
		loadData();
	}, [loadData]);

	if (loading) {
		return (
			<div {...stylex.props(styles.container)}>
				<div {...stylex.props(styles.loadingState)}>
					<LoadingSpinner size="lg" />
				</div>
			</div>
		);
	}

	// A post whose author record is gone cannot be rendered - the API models
	// `author` as optional, so treat that the same as a missing post.
	if (!post || !post.author) {
		return (
			<div {...stylex.props(styles.container)}>
				<div {...stylex.props(styles.card, styles.notFound)}>
					<div {...stylex.props(styles.notFoundIcon)}>
						<AlertCircle size={32} aria-hidden="true" />
					</div>
					<h1 {...stylex.props(styles.notFoundTitle)}>Post not found</h1>
					<p {...stylex.props(styles.notFoundText)}>
						This post may have been deleted or never existed.
					</p>
					<Link to="/" {...stylex.props(styles.homeButton)}>
						<ArrowLeft size={16} aria-hidden="true" />
						Back to Home
					</Link>
				</div>
			</div>
		);
	}

	return (
		<div {...stylex.props(styles.container)}>
			<div {...stylex.props(styles.header)}>
				<Link to="/" {...stylex.props(styles.backLink)} title="Go back" aria-label="Go back">
					<ArrowLeft size={20} aria-hidden="true" />
				</Link>
				<div {...stylex.props(styles.iconBox)}>
					<MessageCircle size={20} {...stylex.props(styles.iconWhite)} aria-hidden="true" />
				</div>
				<div>
					<h1 {...stylex.props(styles.title)}>Post</h1>
					<p {...stylex.props(styles.subtitle)}>View post and comments</p>
				</div>
			</div>

			<PostCard
				post={{ ...post, author: post.author }}
				currentUserId={user?.id}
				onDelete={() => navigate({ to: "/" })}
			/>

			<section {...stylex.props(styles.card, styles.commentsCard)}>
				<div {...stylex.props(styles.commentsHeader)}>
					<div {...stylex.props(styles.commentsHeading)}>
						<div {...stylex.props(styles.iconBox)}>
							<MessageCircle size={20} {...stylex.props(styles.iconWhite)} aria-hidden="true" />
						</div>
						<div>
							<h2 {...stylex.props(styles.commentsTitle)}>Comments</h2>
							<p {...stylex.props(styles.subtitle)}>
								{comments.length} {comments.length === 1 ? "comment" : "comments"}
							</p>
						</div>
					</div>

					{user ? (
						<div {...stylex.props(styles.formWrapper)}>
							<CommentForm postId={postId} onSuccess={loadData} />
						</div>
					) : (
						<p {...stylex.props(styles.signInPrompt)}>
							<Link to="/auth/login" {...stylex.props(styles.signInLink)}>
								Sign in
							</Link>{" "}
							to leave a comment
						</p>
					)}
				</div>

				<div {...stylex.props(styles.commentsList)}>
					{comments.length === 0 ? (
						<div {...stylex.props(styles.emptyState)}>
							<div {...stylex.props(styles.emptyIcon)}>
								<MessageCircle size={24} color={semanticColors.textTertiary} aria-hidden="true" />
							</div>
							<p {...stylex.props(styles.emptyTitle)}>No comments yet</p>
							<p {...stylex.props(styles.emptyText)}>Be the first to comment!</p>
						</div>
					) : (
						comments.map((comment) =>
							// A comment whose author has been removed has no author record to
							// render - skip it rather than crashing on `author.id`.
							comment.author ? (
								<div key={comment.id}>
									<CommentCard
										comment={{ ...comment, author: comment.author }}
										currentUserId={user?.id}
										onDelete={loadData}
									/>
									{comment.replies.map((reply) =>
										reply.author ? (
											<div key={reply.id} {...stylex.props(styles.replyWrapper)}>
												<CommentCard
													comment={{ ...reply, author: reply.author }}
													currentUserId={user?.id}
													onDelete={loadData}
												/>
											</div>
										) : null,
									)}
								</div>
							) : null,
						)
					)}
				</div>
			</section>
		</div>
	);
}
