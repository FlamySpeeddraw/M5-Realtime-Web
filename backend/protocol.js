const room = (value) => typeof value === "string" && /^[a-z][a-z0-9-]{0,31}$/.test(value);
const messageText = (value) => typeof value === "string" && value.length <= 2000 && Boolean(value.trim());
const uuid = (value) => typeof value === "string" && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(value);
const sequence = (value) => Number.isSafeInteger(value) && value >= 0;
const schemas = {
  "room:join": { room, cursor: { optional: true, check: (value) => Boolean(validate({ epoch: uuid, after: sequence }, value)) } },
  "room:leave": { room },
  "typing:start": { room },
  "message:send": { room, text: messageText, clientId: uuid },
  "note:update": { room, baseVersion: uuid, text: (value) => typeof value === "string" && value.length <= 2000 },
};

function validate(schema, payload) {
  if (!payload || Object.getPrototypeOf(Object(payload)) !== Object.prototype) return;
  const keys = Object.keys(payload);
  if (keys.some((key) => !Object.hasOwn(schema, key))) return;
  const validated = {};
  for (const [field, rule] of Object.entries(schema)) {
    if (rule.optional && !Object.hasOwn(payload, field)) continue;
    const check = rule.check ?? rule;
    if (!Object.hasOwn(payload, field) || !check(payload[field])) return;
    validated[field] = payload[field];
  }
  return validated;
}

const capacity = 40;
const refillPerSecond = 10;
const buckets = new Map();

function consume(userId) {
  const now = performance.now();
  const bucket = buckets.get(userId) ?? { tokens: capacity, at: now };
  bucket.tokens = Math.min(capacity, bucket.tokens + (now - bucket.at) * refillPerSecond / 1000);
  bucket.at = now;
  buckets.set(userId, bucket);
  if (bucket.tokens < 1) return false;
  bucket.tokens -= 1;
  return true;
}

setInterval(() => {
  const cutoff = performance.now() - 60_000;
  for (const [id, bucket] of buckets) if (bucket.at < cutoff) buckets.delete(id);
}, 60_000).unref();

function installValidation(socket, fail) {
  socket.use((packet, next) => {
    const [event, ...args] = packet;
    const ack = typeof args.at(-1) === "function" ? args.pop() : undefined;
    if (!consume(socket.data.user.id)) {
      ack?.(fail("RATE_LIMITED", "Trop d’événements. Réessayez dans un instant."));
      return;
    }
    const schema = Object.hasOwn(schemas, event) ? schemas[event] : undefined;
    const payload = schema && args.length === 1 && validate(schema, args[0]);
    if (!payload) {
      ack?.(fail("INVALID_PAYLOAD", "Événement ou données invalides."));
      return;
    }
    packet.splice(1, packet.length - 1, payload, ack);
    next();
  });
}

module.exports = { installValidation };
