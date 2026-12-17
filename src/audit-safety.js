export async function recordAuditSafely(loadAudit, args, logError = () => {}) {
  try {
    const writeAudit = await loadAudit();
    writeAudit(...args);
    return true;
  } catch (error) {
    logError(error);
    return false;
  }
}
