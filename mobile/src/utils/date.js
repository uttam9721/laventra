/**
 * Auto-formats raw digits into DD-MM-YYYY as the user types.
 */
export function formatDobInput(raw) {
  const digits = String(raw || '').replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}-${digits.slice(2)}`;
  return `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4)}`;
}

/**
 * Parses DD-MM-YYYY or YYYY-MM-DD into a valid YYYY-MM-DD ISO string, or null if invalid.
 */
export function parseDobToIso(dob) {
  const val = String(dob || '').trim();
  let day;
  let month;
  let year;

  if (/^\d{2}-\d{2}-\d{4}$/.test(val)) {
    const [dd, mm, yyyy] = val.split('-').map(Number);
    day = dd;
    month = mm;
    year = yyyy;
  } else if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
    const [yyyy, mm, dd] = val.split('-').map(Number);
    day = dd;
    month = mm;
    year = yyyy;
  } else {
    return null;
  }

  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1920) {
    return null;
  }

  const dt = new Date(year, month - 1, day);
  if (
    dt.getFullYear() !== year ||
    dt.getMonth() !== month - 1 ||
    dt.getDate() !== day
  ) {
    return null;
  }

  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Formats stored YYYY-MM-DD (or DD-MM-YYYY) for display as DD-MM-YYYY.
 */
export function formatDobDisplay(dob) {
  const val = String(dob || '').trim();
  if (/^\d{2}-\d{2}-\d{4}$/.test(val)) return val;
  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
    const [yyyy, mm, dd] = val.split('-');
    return `${dd}-${mm}-${yyyy}`;
  }
  return formatDobInput(val);
}

export function calculateAge(dob) {
  const iso = parseDobToIso(dob);
  if (!iso) return 0;
  const parsed = new Date(`${iso}T00:00:00`);
  const now = new Date();
  let age = now.getFullYear() - parsed.getFullYear();
  const monthDiff = now.getMonth() - parsed.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < parsed.getDate())) {
    age -= 1;
  }
  return Math.max(0, age);
}

export function isAtLeast18(dob) {
  const iso = parseDobToIso(dob);
  if (!iso) return false;
  const age = calculateAge(iso);
  return age >= 18 && age <= 85;
}

export function formatShortTime(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatRelativeTime(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}
