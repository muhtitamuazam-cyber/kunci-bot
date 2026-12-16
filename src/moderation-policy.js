export function isAutomodExempt(member) {
  const permissions = member?.permissions;
  return Boolean(permissions?.has('Administrator') || permissions?.has('ManageMessages') || permissions?.has('ManageGuild'));
}
