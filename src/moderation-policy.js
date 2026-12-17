export function isAutomodExempt(member) {
  const permissions = member?.permissions;
  return Boolean(permissions?.has('Administrator') || permissions?.has('ManageMessages') || permissions?.has('ManageGuild'));
}

export function classifyAutomod({ recentCount = 0, massMention = false, phishing = false } = {}) {
  if (phishing) return 'phishing';
  if (massMention) return 'mass_mention';
  if (recentCount >= 7) return 'spam';
  return null;
}
