/**
 * Derive a versioned KIDEX score from a pinned content snapshot.
 * Match the source implementation: keep domain means at full precision and
 * round only the final weighted score to four decimal places.
 */
export function scoreKidexResult(content, answers) {
  const valueById = new Map(
    answers.map((answer) => [answer.itemId, answer.value]),
  );
  const domains = { movement: [], social: [], mental: [] };
  for (const section of content.sections) {
    if (!Object.hasOwn(domains, section.domain)) continue;
    for (const item of content.items.filter(
      (candidate) => candidate.sectionId === section.id,
    )) {
      const value = valueById.get(item.id);
      if (
        item.type === "rating" &&
        Number.isSafeInteger(value) &&
        value >= 1 &&
        value <= 6
      )
        domains[section.domain].push(value);
    }
  }
  const domainAverages = Object.fromEntries(
    Object.entries(domains).map(([domain, values]) => [
      domain,
      values.length
        ? values.reduce((sum, value) => sum + value, 0) / values.length
        : null,
    ]),
  );
  const weights = { movement: 0.5, social: 0.3, mental: 0.2 };
  const ski =
    content.scoringModelRef === "kidex-standard-0.5-0.3-0.2-v1" &&
    Object.values(domainAverages).every((value) => value !== null)
      ? Number(
          Object.entries(weights)
            .reduce(
              (total, [domain, weight]) =>
                total + domainAverages[domain] * weight,
              0,
            )
            .toFixed(4),
        )
      : null;
  return {
    domainAverages,
    ski,
    answered: answers.length,
    total: content.items.length,
  };
}
