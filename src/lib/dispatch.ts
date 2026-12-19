/**
 * PART 2 - implement this.
 *
 * Return the UK calendar date ("YYYY-MM-DD") on which an order that our
 * prescriber approved at `approvedAt` will be dispatched by the pharmacy.
 *
 * Rules:
 *  - The pharmacy dispatches Monday to Friday only.
 *  - Orders approved BEFORE 12:00 (midday) UK time on a dispatch day go out
 *    the same day. At 12:00 or later, they go out on the next dispatch day.
 *  - `closures` lists extra closed dates ("YYYY-MM-DD", UK dates), e.g. bank
 *    holidays and Christmas. A closed date is never a dispatch day.
 *  - "UK time" means Europe/London, so remember GMT in winter and BST
 *    (GMT+1) in summer. The server itself runs in UTC.
 *
 * You may not add new npm dependencies for this part.
 */
export function nextDispatchDate(
  approvedAt: Date,
  closures: string[] = [],
): string {
  const ukParts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  })
    .formatToParts(approvedAt)
    .reduce<Record<string, string>>((parts, { type, value }) => {
      parts[type] = value;
      return parts;
    }, {});
  let dispatchDate = new Date(
    Date.UTC(Number(ukParts.year), Number(ukParts.month) - 1, Number(ukParts.day)),
  );
  const hour = Number(ukParts.hour);
  if (hour >= 12) {
    dispatchDate.setUTCDate(dispatchDate.getUTCDate() + 1);
  }
  while (true) {
    const dayOfWeek = dispatchDate.getUTCDay();
    const dateString = dispatchDate.toISOString().slice(0, 10);
    if (dayOfWeek !== 0 && dayOfWeek !== 6 && !closures.includes(dateString)) {
      return dateString;
    }
    dispatchDate.setUTCDate(dispatchDate.getUTCDate() + 1);
  }
}
