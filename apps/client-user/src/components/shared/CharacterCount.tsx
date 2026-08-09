import * as stylex from "@stylexjs/stylex";
import { semanticColors, spacing } from "../../tokens.stylex";

const styles = stylex.create({
	container: {
		display: "flex",
		alignItems: "center",
		gap: spacing.sm,
	},
	count: {
		fontSize: "0.875rem",
	},
	normal: {
		color: semanticColors.textMuted,
	},
	warning: {
		color: semanticColors.accentAmber,
	},
	error: {
		color: semanticColors.error,
	},
});

export function CharacterCount({ count, max }: { count: number; max: number }) {
	const percentage = (count / max) * 100;
	const isNearLimit = percentage > 90;
	const isOverLimit = count > max;

	const colorStyle = isOverLimit ? styles.error : isNearLimit ? styles.warning : styles.normal;

	return (
		<div {...stylex.props(styles.container)}>
			<span {...stylex.props(styles.count, colorStyle)}>
				{count}/{max}
			</span>
		</div>
	);
}
