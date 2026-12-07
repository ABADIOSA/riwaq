// Finding one button of a message box Riwaq's own main process opened, for
// the Windows dialog rows (D2–D4 of scripts/test-hud-order-native.mjs).
// Round 7 review: the earlier lookup asked GetDlgItem(dialog, 100), which
// searches only the dialog's direct children. Electron 44.9.3 opens a
// message box with TaskDialogIndirect (shell/browser/ui/message_box_win.cc:
// with `noLink`, custom button i gets the ID 100 + i). A task dialog draws
// its content in a DirectUIHWND, and its buttons are Button controls further
// down (dialog → DirectUIHWND → CtrlNotifySink → Button), so GetDlgItem
// found nothing and every native Wait click was skipped.
//
// This module holds only the decisions, so Linux can test them: which of the
// dialog's descendants is the button, and whether a physical press may be
// sent. The Win32 reads live in scripts/native-fixture.mjs (EnumChildWindows,
// read only); the press itself in its clickAt. Nothing here invokes a button
// through UI Automation or sends a key: the row needs a real press.

/** A button label as Windows shows it: "&Wait" → "Wait", "&&" → "&". */
export function shownLabel(text) {
  return String(text ?? "").replace(/&(&?)/g, "$1");
}

const positive = (r) =>
  !!r &&
  [r.x, r.y, r.width, r.height].every(Number.isSafeInteger) &&
  r.width > 0 &&
  r.height > 0;

/** Whether a point lies inside a rectangle (right and bottom excluded). */
export const inside = (p, r) =>
  !!p &&
  positive(r) &&
  p.x >= r.x &&
  p.y >= r.y &&
  p.x < r.x + r.width &&
  p.y < r.y + r.height;

export const centre = (r) => ({
  x: r.x + Math.floor(r.width / 2),
  y: r.y + Math.floor(r.height / 2),
});

/**
 * The one descendant of `dialog` that is the wanted button, from read-only
 * facts about each descendant: `{hwnd, pid, cls, id, text, visible, enabled,
 * root, rect}` (text is read only for Button controls). A candidate must be
 * a visible, enabled Button control of the dialog's own process whose root
 * is the dialog and whose rectangle lies inside the dialog's. It is matched
 * by control ID and shown label together; an ID alone or a label alone is
 * accepted only when exactly one candidate has it, and the answer says which
 * (`by`). Two candidates for the same answer are refused: a guess could
 * press the other button.
 */
export function pickDialogButton(children, { dialog, pid, label, id, rect }) {
  const list = Array.isArray(children) ? children : [];
  const own = list.filter(
    (c) =>
      c &&
      String(c.cls).toLowerCase() === "button" &&
      c.pid === pid &&
      String(c.root) === String(dialog) &&
      c.visible === true &&
      c.enabled !== false &&
      positive(c.rect) &&
      (!rect || inside(centre(c.rect), rect)),
  );
  const named = own.filter((c) => shownLabel(c.text) === label);
  const numbered = own.filter((c) => c.id === id);
  const both = named.filter((c) => c.id === id);
  const summary = {
    descendants: list.length,
    buttons: own.length,
    named: named.length,
    numbered: numbered.length,
  };
  const answer = (c, by) => ({
    hwnd: String(c.hwnd),
    rect: c.rect,
    point: centre(c.rect),
    by,
    ...summary,
  });
  if (both.length === 1) return answer(both[0], "id-and-label");
  if (both.length > 1) return { error: "ambiguous", ...summary };
  if (numbered.length === 1 && named.length === 0)
    return answer(numbered[0], "id");
  if (named.length === 1 && numbered.length === 0)
    return answer(named[0], "label");
  if (named.length > 1 || numbered.length > 1)
    return { error: "ambiguous", ...summary };
  if (named.length === 1 && numbered.length === 1)
    return { error: "id-and-label-disagree", ...summary };
  return { error: own.length ? "no-match" : "no-button", ...summary };
}

/**
 * The UI Automation probe's answer (one compact JSON line): the exact
 * button's bounds and, when UI Automation knows it, its native handle.
 * Anything else is refused.
 */
export function parseUiaAnswer(stdout) {
  let value;
  try {
    value = JSON.parse(String(stdout).trim());
  } catch {
    return { error: "unreadable" };
  }
  if (!value || typeof value !== "object") return { error: "unreadable" };
  if (value.error) return { error: String(value.error).slice(0, 40) };
  const rect = {
    x: value.x,
    y: value.y,
    width: value.width,
    height: value.height,
  };
  if (!positive(rect)) return { error: "no-bounds" };
  const hwnd =
    typeof value.hwnd === "string" && /^[1-9][0-9]{0,19}$/.test(value.hwnd)
      ? value.hwnd
      : null;
  return { rect, point: centre(rect), hwnd };
}

/**
 * Whether a physical press may be sent at `point` now. Every fact is read
 * right before the press: the dialog is still the same window of the same
 * process, it holds the foreground, the button's point lies inside the
 * dialog, Windows' hit at that point is the dialog (root) and, when the
 * button has its own handle, that very button (deepest window). The answer
 * names the first fact that failed.
 */
export function pressAllowed({
  dialog,
  owned,
  front,
  dialogRect,
  point,
  rootHit,
  childHit,
  button,
}) {
  if (!owned) return { ok: false, reason: "dialog-changed" };
  if (String(front) !== String(dialog))
    return { ok: false, reason: "dialog-not-in-front" };
  if (!inside(point, dialogRect))
    return { ok: false, reason: "point-outside-dialog" };
  if (String(rootHit) !== String(dialog))
    return { ok: false, reason: "point-covered" };
  if (button && String(childHit) !== String(button))
    return { ok: false, reason: "button-not-hit" };
  return { ok: true };
}
