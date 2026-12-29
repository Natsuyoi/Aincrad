import test from "node:test";
import assert from "node:assert/strict";
import { launchGate } from "../desktop/launch.cjs";

function fixture() {
  const calls = [];
  const win = {
    isDestroyed: () => false,
    isMinimized: () => false,
    restore: () => calls.push("restore"),
    show: () => calls.push("show"),
    focus: () => calls.push("focus"),
  };
  const gate = launchGate();
  return { calls, win, gate, open: (...args) => gate.second(null, ["Aincrad.exe", ...args]) };
}
test("silent login and duplicate silent requests never show the workbench", () => {
  const { calls, win, gate, open } = fixture();
  open("--silent");
  gate.loaded(win);
  open("--silent");
  assert.deepEqual(calls, []);
});
test("desktop double click during startup survives a second login command", () => {
  const { calls, win, gate, open } = fixture();
  open(); open(); open("--silent");
  assert.deepEqual(calls, []);
  gate.loaded(win);
  assert.deepEqual(calls, ["show", "focus"]);
});
test("desktop launch restores minimized workbench, not a destroyed window", () => {
  const { calls, win, gate, open } = fixture();
  gate.loaded(win);
  win.isMinimized = () => true;
  open("--silent");
  open();
  win.isDestroyed = () => true;
  open();
  assert.deepEqual(calls, ["restore", "show", "focus"]);
});
