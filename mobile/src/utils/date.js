export function calculateAge(dob) {
    if (!dob)
        return 0;
    const parsed = new Date(dob);
    if (Number.isNaN(parsed.getTime()))
        return 0;
    const now = new Date();
    let age = now.getFullYear() - parsed.getFullYear();
    const monthDiff = now.getMonth() - parsed.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < parsed.getDate())) {
        age -= 1;
    }
    return Math.max(0, age);
}
export function isAtLeast18(dob) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dob))
        return false;
    const parsed = new Date(`${dob}T00:00:00`);
    if (Number.isNaN(parsed.getTime()))
        return false;
    const age = calculateAge(dob);
    return age >= 18 && age <= 85;
}
export function formatShortTime(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime()))
        return '';
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
export function formatRelativeTime(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime()))
        return '';
    const diffMs = Date.now() - date.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1)
        return 'Just now';
    if (diffMin < 60)
        return `${diffMin}m ago`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24)
        return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1)
        return 'Yesterday';
    if (diffDays < 7)
        return `${diffDays}d ago`;
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}
