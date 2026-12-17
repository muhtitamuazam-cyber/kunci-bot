export async function setupGiveaway({ postMessage, persist, addReaction, cancel, rollbackMessage, schedule, recordAudit, guildId, actorId, logError = () => {} }) {
  const message = await postMessage();
  let giveaway;
  try { giveaway = await persist(message); }
  catch (error) {
    let rolledBack = false;
    try { await rollbackMessage(message); rolledBack = true; }
    catch (rollbackError) { logError('giveaway_persistence_rollback_error', rollbackError); }
    logError('giveaway_persistence_error', error);
    return { ok: false, reason: 'persistence_failed', rolledBack, message };
  }

  try { await addReaction(message); }
  catch (error) {
    try { cancel(giveaway.messageId, 'reaction_setup_failed'); }
    catch (cancelError) { logError('giveaway_cancel_error', cancelError); }
    let rolledBack = false;
    try { await rollbackMessage(message); rolledBack = true; }
    catch (rollbackError) { logError('giveaway_reaction_rollback_error', rollbackError); }
    try { recordAudit(guildId, 'giveaway_create_failed', actorId, null, `message:${message.id}; rollback:${rolledBack}; code:${String(error?.code ?? 'unknown').slice(0, 40)}`); }
    catch (auditError) { logError('giveaway_failure_audit_error', auditError); }
    return { ok: false, reason: 'reaction_failed', rolledBack, message, giveaway };
  }

  schedule(giveaway);
  return { ok: true, message, giveaway };
}
