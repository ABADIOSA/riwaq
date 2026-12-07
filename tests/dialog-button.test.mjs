// The Windows dialog rows (D2–D4, scripts/test-hud-order-native.mjs) press
// a message box's Wait button with a real mouse press. Round 7: the button
// sits below the dialog's DirectUIHWND, so it is found among the dialog's
// descendants (scripts/fixtures/dialog-button.mjs), and a press is sent only
// when every fact read right before it holds.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  centre,
  inside,
  parseUiaAnswer,
  pickDialogButton,
  pressAllowed,
  shownLabel,
} from "../scripts/fixtures/dialog-button.mjs";

const read = (path) =>
  readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8");

const dialog = "4001";
const pid = 77;
const dialogRect = { x: 100, y: 100, width: 400, height: 200 };
const button = (over = {}) => ({
  hwnd: "4010",
  pid,
  cls: "Button",
  id: 100,
  text: "Wait",
  visible: true,
  enabled: true,
  root: dialog,
  rect: { x: 300, y: 250, width: 80, height: 30 },
  ...over,
});
// A task dialog's tree: the dialog, its DirectUIHWND, the CtrlNotifySink and
// the two custom buttons (IDs 100 and 101 with noLink).
const tree = (wait = {}, reload = {}) => [
  {
    hwnd: "4002",
    pid,
    cls: "DirectUIHWND",
    id: 0,
    visible: true,
    root: dialog,
    rect: dialogRect,
  },
  {
    hwnd: "4003",
    pid,
    cls: "CtrlNotifySink",
    id: 0,
    visible: true,
    root: dialog,
    rect: dialogRect,
  },
  button(wait),
  button({
    hwnd: "4011",
    id: 101,
    text: "Reload",
    rect: { x: 390, y: 250, width: 90, height: 30 },
    ...reload,
  }),
];
const want = { dialog, pid, label: "Wait", id: 100, rect: dialogRect };

test("shown labels drop access-key ampersands the way Windows draws them", () => {
  assert.equal(shownLabel("&Wait"), "Wait");
  assert.equal(shownLabel("Rock && Roll"), "Rock & Roll");
  assert.equal(shownLabel(null), "");
});

test("the Wait button is found below DirectUIHWND by its ID and label", () => {
  const found = pickDialogButton(tree(), want);
  assert.equal(found.hwnd, "4010");
  assert.equal(found.by, "id-and-label");
  assert.deepEqual(found.point, { x: 340, y: 265 });
  assert.equal(found.descendants, 4);
  assert.equal(found.buttons, 2);
  // An access key in the label still matches.
  assert.equal(pickDialogButton(tree({ text: "&Wait" }), want).hwnd, "4010");
});

test("an ID alone or a label alone answers only when it is unique, and says so", () => {
  assert.equal(pickDialogButton(tree({ text: "" }), want).by, "id");
  assert.equal(pickDialogButton(tree({ id: 1 }), want).by, "label");
  // The two facts naming different buttons is refused, not guessed.
  const crossed = pickDialogButton(tree({ id: 1 }, { id: 100 }), want);
  assert.equal(crossed.error, "id-and-label-disagree");
});

test("anything that is not the dialog's own visible, enabled button is never picked", () => {
  for (const [over, error] of [
    [{ pid: 78 }, "no-match"],
    [{ root: "9999" }, "no-match"],
    [{ visible: false }, "no-match"],
    [{ enabled: false }, "no-match"],
    [{ cls: "Static" }, "no-match"],
    [{ rect: { x: 300, y: 250, width: 0, height: 30 } }, "no-match"],
    // Its centre outside the dialog's rectangle.
    [{ rect: { x: 900, y: 250, width: 80, height: 30 } }, "no-match"],
  ]) {
    const found = pickDialogButton(tree(over), want);
    assert.equal(found.error, error, JSON.stringify(over));
    assert.equal(found.hwnd, undefined);
  }
  assert.equal(pickDialogButton([], want).error, "no-button");
  assert.equal(pickDialogButton(null, want).error, "no-button");
  // Two Wait buttons with the same ID: refused.
  assert.equal(
    pickDialogButton([...tree(), button({ hwnd: "4012" })], want).error,
    "ambiguous",
  );
});

test("UI Automation's answer is read strictly", () => {
  assert.deepEqual(
    parseUiaAnswer(
      '{"x":300,"y":250,"width":80,"height":30,"hwnd":"4010"}\r\n',
    ),
    {
      rect: { x: 300, y: 250, width: 80, height: 30 },
      point: { x: 340, y: 265 },
      hwnd: "4010",
    },
  );
  assert.equal(
    parseUiaAnswer('{"x":300,"y":250,"width":80,"height":30,"hwnd":"0"}').hwnd,
    null,
  );
  assert.equal(parseUiaAnswer("").error, "unreadable");
  assert.equal(
    parseUiaAnswer('{"error":"not-found","buttons":3}').error,
    "not-found",
  );
  assert.equal(
    parseUiaAnswer('{"x":1,"y":1,"width":-4,"height":2}').error,
    "no-bounds",
  );
  assert.equal(
    parseUiaAnswer('{"x":1.5,"y":1,"width":4,"height":2}').error,
    "no-bounds",
  );
});

test("a press is allowed only while every fact read right before it holds", () => {
  const point = { x: 340, y: 265 };
  const facts = {
    dialog,
    owned: true,
    front: dialog,
    dialogRect,
    point,
    rootHit: dialog,
    childHit: "4010",
    button: "4010",
  };
  assert.deepEqual(pressAllowed(facts), { ok: true });
  for (const [over, reason] of [
    [{ owned: false }, "dialog-changed"],
    [{ front: "5000" }, "dialog-not-in-front"],
    [{ point: { x: 10, y: 10 } }, "point-outside-dialog"],
    [{ rootHit: "5000" }, "point-covered"],
    [{ childHit: "4011" }, "button-not-hit"],
  ])
    assert.equal(pressAllowed({ ...facts, ...over }).reason, reason);
  // Bounds from UI Automation without a handle: the dialog's hit suffices.
  assert.deepEqual(pressAllowed({ ...facts, button: null, childHit: "4002" }), {
    ok: true,
  });
  assert.ok(inside(centre(dialogRect), dialogRect));
});

test("the Windows dialog rows use this locator and never invoke a button", () => {
  const script = read("../scripts/test-hud-order-native.mjs");
  const native = read("../scripts/native-fixture.mjs");
  assert.match(script, /pickDialogButton\(\s*dialogDescendants\(/);
  assert.match(script, /pressAllowed\(/);
  assert.match(script, /parseUiaAnswer\(/);
  assert.match(native, /export function dialogDescendants\(/);
  assert.match(native, /enumChildren\(/);
  // No UI Automation Invoke, no keyboard answer to the dialog.
  assert.doesNotMatch(script, /InvokePattern|\.Invoke\(\)/);
  // GetDlgItem searches direct children only: never called again.
  assert.doesNotMatch(script, /GetDlgItem\s*\(/);
  assert.doesNotMatch(native, /GetDlgItem\s*\(/);
});
