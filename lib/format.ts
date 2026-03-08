export function formatCurrency(value: number) {
  return `RM${value.toFixed(2)}`;
}

export function formatDateTime(value: string | Date) {
  return new Date(value).toLocaleString();
}

export function formatDuration(seconds: number) {
  const remaining = Math.max(seconds, 0);
  const hours = Math.floor(remaining / 3600);
  const minutes = Math.floor((remaining % 3600) / 60);
  const secs = remaining % 60;

  const parts = [minutes, secs].map((part) => String(part).padStart(2, "0"));
  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${parts.join(":")}`;
  }
  return parts.join(":");
}
