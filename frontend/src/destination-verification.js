const phases = new Set(['wire_ack', 'sdk_ack', 'readback']);
const fields = new Set([
  'response',
  'destinationId',
  'name',
  'status',
  'contactInformation',
  'metadataVersions',
  'publicServices',
  'processMessages',
  'callback',
  'senderAccessRestricted',
  'publicForRouting',
]);

// Log fixed phase and field names, never response values or target identifiers.
export function validDestinationVerification(value) {
  if (typeof value !== 'string') return false;
  const [phase, field, ...extra] = value.split(':');
  return extra.length === 0 && phases.has(phase) && fields.has(field);
}
