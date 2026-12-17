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

export function tryWriteAudit(writeAudit, args, logError = () => {}) {
  try {
    writeAudit(...args);
    return true;
  } catch (error) {
    logError(error);
    return false;
  }
}

export function auditNotice(audited) {
  return audited ? '' : '\n⚠️ Tindakan berhasil, tetapi audit log tidak tersimpan.';
}
