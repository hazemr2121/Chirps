/** Formatting helpers shared across the admin screens. */

/** "3m ago", "2h ago", "5d ago" - falls back to a date past a week. */
export function formatRelativeTime(date: Date): string {
	const seconds = Math.floor((Date.now() - date.getTime()) / 1000);

	if (seconds < 60) return "just now";
	const minutes = Math.floor(seconds / 60);
	if (minutes < 60) return `${minutes}m ago`;
	const hours = Math.floor(minutes / 60);
	if (hours < 24) return `${hours}h ago`;
	const days = Math.floor(hours / 24);
	if (days < 7) return `${days}d ago`;

	return date.toLocaleDateString();
}

/** ISO date, used in table cells where an exact day matters more than recency. */
export function formatDate(date: Date): string {
	return date.toISOString().slice(0, 10);
}

/**
 * Turns an audit action key into readable prose. The service writes `verb_noun`
 * keys, e.g. `ban_user` -> `banned a user`, `review_report` -> `reviewed a report`.
 */
const PAST_TENSE: Record<string, string> = {
	ban: "banned",
	unban: "unbanned",
	delete: "deleted",
	update: "updated",
	review: "reviewed",
	create: "created",
};

export function humaniseAction(action: string): string {
	const [verb, ...rest] = action.split("_");
	if (rest.length === 0) return action.replace(/_/g, " ");
	const noun = rest.join(" ");
	// "u" words here ("user") take "a", so it is deliberately excluded.
	const article = /^[aeio]/i.test(noun) ? "an" : "a";
	return `${PAST_TENSE[verb] ?? verb} ${article} ${noun}`;
}

/**
 * Audit `details` is stored as a JSON string. Render it as readable prose
 * rather than dumping the raw object into the UI.
 */
export function formatAuditDetails(details: string | null): string | null {
	if (!details) return null;
	try {
		const parsed = JSON.parse(details);
		if (typeof parsed !== "object" || parsed === null) return String(parsed);
		return Object.entries(parsed)
			.map(([key, value]) => `${key.replace(/_/g, " ")}: ${value}`)
			.join(" \u00b7 ");
	} catch {
		return details;
	}
}
