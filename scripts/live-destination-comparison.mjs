// Destination API reply standards and public services are membership lists.
// Preserve duplicates and every other field so readback cannot hide content changes.
import { isDeepStrictEqual } from 'node:util';
function stable(value) {
  return Array.isArray(value)
    ? value.map(stable)
    : value && typeof value === 'object'
      ? Object.fromEntries(
          Object.keys(value)
            .sort()
            .map((key) => [key, stable(value[key])]),
        )
      : value;
}
function sortMembership(values) {
  if (Array.isArray(values)) {
    values.sort((a, b) => JSON.stringify(stable(a)).localeCompare(JSON.stringify(stable(b))));
  }
}
function normalized(value) {
  const copy = structuredClone(value);
  // Only these list paths are Sets in the SDK. Sort without deduplicating,
  // and do not normalize unknown arrays or discard values.
  if (Array.isArray(copy?.publicServices)) {
    for (const service of copy.publicServices) {
      sortMembership(service?.regions);
      sortMembership(service?.submissionSchemas);
      sortMembership(service?.replyChannels?.fitConnect?.processStandards);
    }
    sortMembership(copy.publicServices);
  }
  if (Array.isArray(copy?.processMessages)) {
    for (const message of copy.processMessages) {
      sortMembership(message?.regions);
      sortMembership(message?.schemas);
    }
    sortMembership(copy.processMessages);
  }
  return copy;
}
export function sameDestinationOffers(left, right) {
  return isDeepStrictEqual(normalized(left), normalized(right));
}
