import { Buffer } from "buffer";

const g = (typeof globalThis !== "undefined"
  ? globalThis
  : typeof self !== "undefined"
  ? self
  : {}) as Record<string, unknown>;

g.Buffer = g.Buffer || Buffer;
g.global = g.global || g;
if (typeof g.window === "undefined") {
  g.window = g;
}
