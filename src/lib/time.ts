const DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const p2 = (n: number) => String(n).padStart(2, '0');

/** "Jum, 25 Des 15:00" dalam WIB (UTC+7), tanpa bergantung pada Intl */
export function formatWIB(iso: string): string {
  const d = new Date(new Date(iso).getTime() + 7 * 3600e3);
  return `${DAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`;
}

export function countdown(iso: string, now = Date.now()): string {
  const t = Math.max(0, new Date(iso).getTime() - now);
  const d = Math.floor(t / 864e5), h = Math.floor((t % 864e5) / 36e5), m = Math.floor((t % 36e5) / 6e4);
  return `${d}h ${h}j ${p2(m)}m`;
}
