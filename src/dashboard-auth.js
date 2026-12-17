export function isDashboardStaffMember(member, guild) {
  return Boolean(member && guild && (
    member.id === guild.ownerId ||
    member.permissions?.has('Administrator') ||
    member.permissions?.has('ManageGuild')
  ));
}

export async function fetchCurrentDashboardStaffMember(guild, userId) {
  if (!guild || typeof userId !== 'string') return null;
  try {
    const member = await guild.members.fetch({ user: userId, force: true });
    return isDashboardStaffMember(member, guild) ? member : null;
  } catch {
    return null;
  }
}
