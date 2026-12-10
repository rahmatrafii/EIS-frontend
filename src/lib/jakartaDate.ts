export function jakartaDay(date: Date = new Date(), daysAgo = 0) {
  return new Date(date.getTime() + 7 * 3_600_000 - daysAgo * 86_400_000).toISOString().slice(0, 10);
}
