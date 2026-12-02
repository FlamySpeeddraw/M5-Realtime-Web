const { createHmac, scrypt, timingSafeEqual } = require("node:crypto");
const { promisify } = require("node:util");
const { users } = require("../shared/catalog.json");
const { visibleRooms } = require("./access");

const secret = process.env.JWT_SECRET;
if (!secret || Buffer.byteLength(secret) < 32) throw new Error("JWT_SECRET doit contenir au moins 32 octets.");

const derive = promisify(scrypt);
const accounts = new Map([
  ["alice", ["d38b62cfa9af040d21a799d1146637f3", "dc5d7acecaacb112f9b459f77cbeea286f7f487fa90826a0b7e69e96b6bce491"]],
  ["bob", ["c63e80e9500676b71c86766237c2a74e", "98c2e230f117324db39626d55e19dea41324e8aec639a5bc9a76c5823b1986a9"]],
  ["carol", ["8ec683fb8953b71e1012db065f7749cd", "d0d10daa9d5417a7e014404840c47404fad4ae935023f508cb16fce5c8da7ad0"]],
]);
const now = () => Math.floor(Date.now() / 1000);
const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
const sign = (value) => createHmac("sha256", secret).update(value).digest();

function verify(token) {
  if (typeof token !== "string" || token.length > 1024 || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) return {};
  const [header, payload, signature] = token.split(".");
  const expected = sign(header + "." + payload);
  const received = Buffer.from(signature, "base64url");
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) return {};
  try {
    if (JSON.parse(Buffer.from(header, "base64url")).alg !== "HS256") return {};
    const { sub, exp } = JSON.parse(Buffer.from(payload, "base64url"));
    const user = users.find(({ id }) => id === sub);
    if (!user || !Number.isSafeInteger(exp)) return {};
    return exp <= now() ? { expired: true } : { user, exp };
  } catch {
    return {};
  }
}

async function login(req, res) {
  res.set("Cache-Control", "no-store");
  const { username, password } = req.body ?? {};
  if (typeof username !== "string" || typeof password !== "string" ||
      !username.trim() || username.length > 64 || !password || password.length > 256) {
    return res.status(400).json({ message: "Identifiants invalides." });
  }
  const name = username.trim().toLowerCase();
  const account = accounts.get(name);
  const [salt, hash] = account ?? accounts.get("alice");
  const candidate = await derive(password, salt, 32);
  if (!timingSafeEqual(candidate, Buffer.from(hash, "hex")) || !account) {
    return res.status(401).json({ message: "Nom d’utilisateur ou mot de passe incorrect." });
  }
  const user = users.find(({ username }) => username.toLowerCase() === name);
  const iat = now();
  const exp = iat + 3600;
  const unsigned = encode({ alg: "HS256", typ: "JWT" }) + "." + encode({ sub: user.id, iat, exp });
  res.json({ user, rooms: visibleRooms(user), expiresAt: exp * 1000, token: unsigned + "." + sign(unsigned).toString("base64url") });
}

module.exports = { login, verify };
