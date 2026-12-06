// Stops a test process from reaching anything but this computer (T-OFF-01; NFR-004, NFR-INT-09).
// `blockOutboundNetwork` replaces the socket connect call, so any address that is not loopback throws and the
// test that made the call fails. It is installed only by `offline-setup.ts`, for the offline run.
import net from "node:net";

const LOOPBACK = new Set(["127.0.0.1", "localhost", "::1", "[::1]", "0.0.0.0", ""]);

/** True for this computer: a loopback name or address, or any 127.x.x.x address. */
export function isLoopbackHost(host: string | undefined): boolean {
  const name = host ?? "";
  return LOOPBACK.has(name) || /^127\.\d+\.\d+\.\d+$/.test(name);
}

/** Replaces `Socket.prototype.connect` so a connection to another host throws. Returns a function that undoes it. */
export function blockOutboundNetwork(): () => void {
  const original = net.Socket.prototype.connect;
  net.Socket.prototype.connect = function blockedConnect(this: net.Socket, ...args: unknown[]): net.Socket {
    // `net.connect` hands this function its arguments already normalised, as `[options, callback]`.
    const first = Array.isArray(args[0]) ? args[0][0] : args[0];
    // A unix socket or pipe path is a string option or an object with `path`: it never leaves the computer.
    const options = typeof first === "object" && first !== null ? (first as { host?: string; path?: string }) : undefined;
    const isLocalPath = options?.path !== undefined;
    const host = options ? options.host : typeof args[1] === "string" ? args[1] : undefined;
    if (!isLocalPath && typeof first !== "string" && !isLoopbackHost(host)) {
      throw new Error(`Outbound network is blocked in the offline run: ${String(host)}`);
    }
    return (original as (...rest: unknown[]) => net.Socket).apply(this, args);
  } as typeof net.Socket.prototype.connect;
  return () => { net.Socket.prototype.connect = original; };
}
