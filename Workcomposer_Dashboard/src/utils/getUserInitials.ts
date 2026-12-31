/**
 * Computes consistent uppercase avatar initials across the dashboard:
 * - Multi-word name: first character of first word + first character of last word
 *   (e.g., "Rahul Yadav" -> "RY", "Satyam Gupta" -> "SG").
 * - Single-word name: first character of that name (uppercase), e.g., "Rahul" -> "R".
 * - Missing/empty name: first character of email prefix (uppercase), or "?".
 */
export function getUserInitials(
    name?: string | null,
    email?: string | null
): string {
    const cleanedName = typeof name === "string" ? name.trim() : "";
    if (cleanedName) {
        const parts = cleanedName.split(/\s+/).filter(Boolean);
        const first = parts[0];
        const last = parts[parts.length - 1];
        if (parts.length >= 2 && first && last) {
            return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
        }
        if (first) {
            return first.charAt(0).toUpperCase();
        }
    }

    const cleanedEmail = typeof email === "string" ? email.trim() : "";
    if (cleanedEmail) {
        const localPart = cleanedEmail.split("@")[0]?.trim() || "";
        if (localPart) {
            return localPart.charAt(0).toUpperCase();
        }
    }

    return "?";
}

export function getUserInitialsFromRecord(
    user?: {
        firstName?: string | null | undefined;
        lastName?: string | null | undefined;
        name?: string | null | undefined;
        email?: string | null | undefined;
    } | null
): string {
    if (!user) return "?";
    const combined = `${user.firstName || ""} ${user.lastName || ""}`.trim();
    const resolvedName =
        combined || (typeof user.name === "string" ? user.name : "");
    return getUserInitials(resolvedName, user.email);
}
