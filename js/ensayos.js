function partsAtTimeZone(timeZone, now) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).formatToParts(now);
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));

  return `${value.year}-${value.month}-${value.day}T${value.hour}:${value.minute}`;
}

export function rehearsalStatus(
  rehearsal,
  timeZone = "America/Chicago",
  now = new Date()
) {
  if (!rehearsal?.date) {
    return "unpublished";
  }

  const end = `${rehearsal.date}T${rehearsal.time || "23:59"}`;
  return end <= partsAtTimeZone(timeZone, now) ? "completed" : "scheduled";
}

export function formatRehearsalDate(date) {
  if (!date) {
    return "Por publicar";
  }

  const [year, month, day] = date.split("-").map(Number);

  if (!year || !month || !day) {
    return "Por publicar";
  }

  return new Intl.DateTimeFormat("es-US", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(new Date(Date.UTC(year, month - 1, day)));
}
