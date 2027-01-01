/**
 * Preloaded before the Next.js server (node --import). Next.js passes
 * X-Forwarded-For of the client on unchanged and does not expose the address of
 * the connection, so this appends it. See middleware/src/utils/client-address.js.
 */
import http from 'node:http';

const emit = http.Server.prototype.emit;
http.Server.prototype.emit = function emitWithPeerAddress(event, request, ...rest) {
  if ((event === 'request' || event === 'upgrade') && request?.headers) {
    const claimed = request.headers['x-forwarded-for'];
    const peer = request.socket?.remoteAddress;
    if (peer) request.headers['x-forwarded-for'] = claimed ? `${claimed}, ${peer}` : peer;
  }
  return emit.call(this, event, request, ...rest);
};
