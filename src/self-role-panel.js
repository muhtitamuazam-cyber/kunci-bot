import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';

const idPattern = /^\d{17,20}$/;

export function isSelfRole(role) {
  return Boolean(role && typeof role.name === 'string' && /^self[-:]/i.test(role.name));
}

export function createSelfRolePanelRow(guildId, roles) {
  if (!idPattern.test(String(guildId)) || !Array.isArray(roles) || roles.length < 1 || roles.length > 5) {
    throw new TypeError('A role panel requires a valid guild ID and one to five roles.');
  }
  const ids = new Set();
  for (const role of roles) {
    if (!idPattern.test(String(role?.id)) || !isSelfRole(role) || ids.has(role.id)) {
      throw new TypeError('Role panel entries must be unique, self-service roles with valid IDs.');
    }
    ids.add(role.id);
  }
  return new ActionRowBuilder().addComponents(roles.map(role => new ButtonBuilder()
    .setCustomId(`kunci-selfrole:${guildId}:${role.id}`)
    .setLabel(role.name.slice(0, 80))
    .setStyle(ButtonStyle.Secondary)));
}

export function parseSelfRoleButton(customId, guildId) {
  const match = /^kunci-selfrole:(\d{17,20}):(\d{17,20})$/.exec(String(customId ?? ''));
  return match && match[1] === String(guildId) ? match[2] : null;
}

export async function toggleSelfRole(member, role, { recordAudit, logError = () => {} } = {}) {
  const removing = member.roles.cache.has(role.id);
  if (removing) await member.roles.remove(role, 'Self-role panel button');
  else await member.roles.add(role, 'Self-role panel button');

  let audited = true;
  try { recordAudit(member.guild.id, removing ? 'selfrole_button_remove' : 'selfrole_button_add', member.id, role.id, role.name); }
  catch (error) { audited = false; logError('selfrole_button_audit_error', error); }
  return { action: removing ? 'removed' : 'added', audited };
}
