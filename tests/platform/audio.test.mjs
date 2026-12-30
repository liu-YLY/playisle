import assert from "node:assert/strict";
import test from "node:test";
import { store } from "../fixtures/storage.mjs";

const storage = store();
Object.defineProperty(globalThis, "localStorage", { value: storage });
globalThis.document = Object.assign(new EventTarget(), { hidden: false });
globalThis.window = new EventTarget();
const { tone } = await import("../../src/shared/audio/tone.ts");

function parameter() {
  return {
    points: [],
    setValueAtTime(value, time) {
      this.points.push([value, time]);
    },
    linearRampToValueAtTime(value, time) {
      this.points.push([value, time]);
    },
    exponentialRampToValueAtTime(value, time) {
      this.points.push([value, time]);
    },
  };
}

function node() {
  return {
    connect(other) {
      return other;
    },
    disconnect() {
      this.disconnected = true;
    },
  };
}

function gesture(type) {
  const event = new Event(type);
  Object.defineProperty(event, "isTrusted", { value: true });
  globalThis.document.dispatchEvent(event);
}

test("short cues drop while locked, stay monophonic, and reset on background and mute", async () => {
  assert.doesNotThrow(() => tone("tap"));
  globalThis.window.AudioContext = class {
    constructor() {
      throw new Error("Audio device unavailable");
    }
  };
  assert.doesNotThrow(() => tone("tap"));

  const notes = [];
  let audio;
  let attempts = 0;
  globalThis.window.AudioContext = class {
    currentTime = 1;
    state = "suspended";
    constructor() {
      audio = this;
    }
    async resume() {
      if (!attempts++) throw new Error("Playback blocked");
      this.state = "running";
    }
    createOscillator() {
      const source = {
        ...node(),
        frequency: parameter(),
        stops: [],
        start(time) {
          this.started = time;
        },
        stop(time) {
          this.stops.push(time);
        },
      };
      notes.push(source);
      return source;
    }
    createGain() {
      const gain = { ...node(), gain: parameter() };
      notes.at(-1).envelope = gain;
      return gain;
    }
  };

  globalThis.document.dispatchEvent(new Event("click"));
  assert.equal(audio, undefined);
  gesture("click");
  await Promise.resolve();
  for (let index = 0; index < 30; index++) tone("hit");
  assert.equal(notes.length, 0);
  gesture("pointerup");
  await Promise.resolve();
  assert.equal(notes.length, 0);

  tone("place");
  for (let index = 0; index < 30; index++) tone("hit");
  assert.equal(notes.length, 1);
  assert.equal(notes[0].type, "triangle");
  assert.deepEqual(notes[0].frequency.points[0], [275, 1]);

  tone("win");
  tone("tap");
  assert.equal(notes.length, 2);
  assert.equal(notes[0].disconnected, true);
  assert.equal(notes[0].envelope.disconnected, true);
  assert.equal(notes[1].type, "sine");
  assert.equal(notes[1].stops[0], 1.17);
  notes[1].onended();
  assert.equal(notes[1].disconnected, true);

  audio.currentTime = 2;
  tone("clear", 1);
  const unboosted = notes.at(-1).frequency.points[0][0];
  audio.currentTime = 3;
  tone("clear", 5);
  const boosted = notes.at(-1).frequency.points[0][0];
  audio.currentTime = 4;
  tone("clear", 50);
  assert(boosted > unboosted);
  assert.equal(notes.at(-1).frequency.points[0][0], boosted);
  const noteCount = notes.length;

  globalThis.document.hidden = true;
  globalThis.document.dispatchEvent(new Event("visibilitychange"));
  assert.equal(notes.at(-1).disconnected, true);
  tone("loss");
  globalThis.document.hidden = false;
  globalThis.document.dispatchEvent(new Event("visibilitychange"));
  assert.equal(notes.length, noteCount);

  tone("tap");
  assert.equal(notes.length, noteCount + 1);
  storage.setItem("arcade:v1:muted", "true");
  tone("tap");
  assert.equal(notes.length, noteCount + 1);
  assert.equal(notes.at(-1).disconnected, true);

  storage.setItem("arcade:v1:muted", "false");
  tone("tap");
  globalThis.window.dispatchEvent(new Event("pagehide"));
  assert.equal(notes.length, noteCount + 2);
  assert.equal(notes.at(-1).disconnected, true);
});
