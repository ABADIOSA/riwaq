/**
 * What a restart of the same viewing carries over (Codex's 0.58 review,
 * P1): MPV is started again from the same moment, paused if it was paused,
 * at the same speed, volume and mute, with the same audio and subtitle
 * tracks and the same subtitle and audio delays. Every automatic restart
 * (a stall's reconnect, a surface that would not take its size) and every
 * one the viewer asks for (the recovery key, "the picture is missing") goes
 * through it, so none of them starts a paused viewing playing.
 *
 * Pure: the player captures a point from its state before the old MPV goes,
 * sends `restartCommands` to the new one before `loadfile` (so the file
 * opens paused, never playing for a moment) and `trackCommands` once the
 * new file's track list is known. External subtitle addresses stay in main
 * (electron/player.mjs); nothing here reaches a page.
 */

const finite = (value) => typeof value === "number" && Number.isFinite(value);

/** A track as it can be found again in the same source. */
function trackRef(track, raw = []) {
  if (!track) return null;
  const source = raw.find((t) => t.id === track.id && t.type === track.type);
  return {
    id: track.id,
    type: track.type,
    lang: track.lang || "",
    title: track.title || "",
    codec: track.codec || "",
    external: !!track.external,
    // An addon or dropped subtitle: loaded again from main's own record.
    file:
      track.external && typeof source?.["external-filename"] === "string"
        ? source["external-filename"]
        : "",
  };
}

/**
 * The point to restart from. `state` is the player's state; `raw` MPV's own
 * track list (main only: it holds external file names).
 */
export function restartPoint(state = {}, raw = []) {
  const tracks = Array.isArray(state.tracks) ? state.tracks : [];
  const of = (type) => tracks.filter((t) => t.type === type);
  const subs = of("sub");
  const point = {
    position: Math.max(0, Number(state.position) || 0),
    pause: state.pause === true,
  };
  if (finite(state.speed) && state.speed > 0) point.speed = state.speed;
  if (finite(state.volume) && state.volume >= 0) point.volume = state.volume;
  if (typeof state.muted === "boolean") point.muted = state.muted;
  if (finite(state.subtitleDelay)) point.subtitleDelay = state.subtitleDelay;
  if (finite(state.audioDelay)) point.audioDelay = state.audioDelay;
  const audio = of("audio").find((t) => t.selected);
  if (audio) point.audio = trackRef(audio, raw);
  const main = subs.find((t) => t.selected && !t.secondary);
  // Subtitles turned off stay off; with no subtitles at all, nothing to say.
  if (main) point.subtitle = trackRef(main, raw);
  else if (subs.length) point.subtitle = false;
  const second = subs.find((t) => t.secondary);
  if (second) point.secondary = trackRef(second, raw);
  return point;
}

/** Sent to the idle MPV before `loadfile`: the file opens in this state. */
export function restartCommands(point = {}) {
  const out = [];
  if (point.pause) out.push(["set_property", "pause", true]);
  if (finite(point.speed) && point.speed !== 1)
    out.push([
      "set_property",
      "speed",
      Math.max(0.25, Math.min(4, point.speed)),
    ]);
  if (finite(point.volume)) out.push(["set_property", "volume", point.volume]);
  if (point.muted === true) out.push(["set_property", "mute", true]);
  if (finite(point.subtitleDelay))
    out.push(["set_property", "sub-delay", point.subtitleDelay]);
  if (finite(point.audioDelay))
    out.push(["set_property", "audio-delay", point.audioDelay]);
  return out;
}

/**
 * The same track in the new file's list: the same number with the same
 * language and codec (the same source numbers its tracks the same way),
 * else the only one with that language, title and codec. Null when it
 * cannot be told apart: MPV's own choice stands rather than a guess.
 */
export function findTrack(tracks = [], ref) {
  if (!ref) return null;
  const same = tracks.filter((t) => t.type === ref.type && !t.external);
  const exact = same.find(
    (t) =>
      t.id === ref.id &&
      (t.lang || "") === ref.lang &&
      (t.codec || "") === ref.codec,
  );
  if (exact) return exact.id;
  const alike = same.filter(
    (t) =>
      (t.lang || "") === ref.lang &&
      (t.title || "") === ref.title &&
      (t.codec || "") === ref.codec,
  );
  return alike.length === 1 ? alike[0].id : null;
}

/**
 * After the new file's tracks are known: the selections to make, and the
 * external subtitles to load again (by file, as main loaded them).
 */
export function trackCommands(point = {}, tracks = []) {
  const select = [];
  const reload = [];
  if (point.audio) {
    const id = findTrack(tracks, point.audio);
    if (id !== null) select.push(["set_property", "aid", id]);
  }
  if (point.subtitle === false) select.push(["set_property", "sid", "no"]);
  else if (point.subtitle?.external && point.subtitle.file)
    reload.push({ file: point.subtitle.file, secondary: false });
  else if (point.subtitle) {
    const id = findTrack(tracks, point.subtitle);
    if (id !== null) select.push(["set_property", "sid", id]);
  }
  if (point.secondary?.external && point.secondary.file)
    reload.push({ file: point.secondary.file, secondary: true });
  else if (point.secondary) {
    const id = findTrack(tracks, point.secondary);
    if (id !== null) select.push(["set_property", "secondary-sid", id]);
  }
  return { select, reload };
}
