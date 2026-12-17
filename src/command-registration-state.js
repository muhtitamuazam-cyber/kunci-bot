let state = { ok: null, globalCount: 0, guildCount: null, scopes: [], syncedAt: null, lastErrorCode: null };

export function setCommandRegistrationState(next) {
  state = {
    ok: next.ok === true ? true : next.ok === false ? false : null,
    globalCount: Number.isInteger(next.globalCount) ? next.globalCount : 0,
    guildCount: Number.isInteger(next.guildCount) ? next.guildCount : null,
    scopes: Array.isArray(next.scopes) ? [...next.scopes] : [],
    syncedAt: next.syncedAt || null,
    lastErrorCode: next.ok === true || !next.lastErrorCode ? null : String(next.lastErrorCode).slice(0, 40),
  };
}

export function getCommandRegistrationState() {
  return { ...state, scopes: [...state.scopes] };
}
