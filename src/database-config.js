export function assertSafePostgresConnectionString(value) {
  if (typeof value !== 'string' || !value) return value;
  // CVE-2026-142201 can split startup parameters when a NUL reaches the
  // pg-protocol serializer. Reject both literal and URL-encoded NUL bytes
  // before node-postgres parses credentials, database names, or query values.
  if (value.includes('\0') || /%00/i.test(value)) {
    throw new Error('database_connection_string_contains_nul');
  }
  return value;
}
