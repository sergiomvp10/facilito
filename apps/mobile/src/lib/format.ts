/** Hora estilo "3:45 pm". */
export function formatClock(date: Date): string {
  const hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, '0');
  return `${hours % 12 || 12}:${minutes} ${hours < 12 ? 'am' : 'pm'}`;
}

export function clockIn(minutes: number): string {
  return formatClock(new Date(Date.now() + minutes * 60_000));
}

export function formatKm(km: number): string {
  return `${km.toFixed(1).replace('.', ',')} km`;
}

export function errorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'message' in error) {
    return String((error as { message: unknown }).message);
  }
  return 'Ocurrió un error inesperado. Intenta de nuevo.';
}

/** "★ 4.8", o "Nuevo" si el usuario aún no tiene calificaciones. */
export function formatRating(
  avg: number | string | null | undefined,
  count: number | null | undefined,
) {
  return count ? `★ ${Number(avg).toFixed(1)}` : 'Nuevo';
}
