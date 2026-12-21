export function parseDeadlineState(data) {
  if (!data || !data.deadline_unix) return null;
  const serverNowMs = (data.server_now_unix || Math.floor(Date.now() / 1000)) * 1000;
  return {
    section: data.section || null,
    deadlineIso: data.deadline_iso,
    deadlineUnix: Number(data.deadline_unix),
    isEnabled: Boolean(data.is_enabled),
    clockOffsetMs: serverNowMs - Date.now(),
  };
}

export function computeRemainingSeconds(deadlineState) {
  if (!deadlineState || !deadlineState.deadlineUnix) return 0;
  const nowSyncedMs = Date.now() + (deadlineState.clockOffsetMs || 0);
  return Math.max(0, Math.floor((deadlineState.deadlineUnix * 1000 - nowSyncedMs) / 1000));
}

export function formatTimerParts(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds || 0));
  const days = Math.floor(safe / 86400);
  const hours = Math.floor((safe % 86400) / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const pad = (n) => String(n).padStart(2, '0');

  return {
    days,
    hours: pad(hours),
    minutes: pad(minutes),
    seconds: pad(seconds),
    formatted:
      days > 0
        ? `${days}d ${pad(hours)}h : ${pad(minutes)}m : ${pad(seconds)}s`
        : `${pad(hours)}h : ${pad(minutes)}m : ${pad(seconds)}s`,
  };
}

export function formatDeadlinePkt(isoString) {
  if (!isoString) return 'Dec 21, 2026, 12:00 PM PKT';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  try {
    const formatted = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Karachi',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(d);
    return `${formatted} PKT`;
  } catch {
    return d.toLocaleString();
  }
}

export function toPktDatetimeLocal(isoString) {
  const d = isoString ? new Date(isoString) : new Date();
  if (Number.isNaN(d.getTime())) return '';
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Karachi',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(d);
    const get = (type) => parts.find((p) => p.type === type)?.value || '00';
    const hh = get('hour') === '24' ? '00' : get('hour');
    return `${get('year')}-${get('month')}-${get('day')}T${hh}:${get('minute')}`;
  } catch {
    return '';
  }
}
