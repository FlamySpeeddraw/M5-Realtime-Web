const assert = require("node:assert/strict");
const { createHmac } = require("node:crypto");
const { createRequire } = require("node:module");
const { io } = createRequire(require.resolve("../frontend/package.json"))("socket.io-client");
const url = process.env.SOCKET_URL ?? "http://localhost:3001";
const secret = process.env.JWT_SECRET;

async function login(username) {
  const response = await fetch(url + "/api/login", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password: username + "123" }),
  });
  assert.equal(response.status, 200);
  return (await response.json()).token;
}

function handshake(auth, transport = "websocket", origin) {
  return new Promise((resolve) => {
    const socket = io(url, {
      auth, transports: [transport], autoConnect: false, reconnection: false, timeout: 3000,
      extraHeaders: origin ? { Origin: origin } : undefined,
    });
    socket.once("connect", () => resolve(socket));
    socket.once("connect_error", (error) => { socket.disconnect(); resolve(error); });
    socket.connect();
  });
}

function signed(alg, exp, key) {
  const unsigned = [{ alg, typ: "JWT" }, { sub: "1", exp }]
    .map((value) => Buffer.from(JSON.stringify(value)).toString("base64url")).join(".");
  return unsigned + "." + (key ? createHmac("sha256", key).update(unsigned).digest("base64url") : "");
}

async function check() {
  assert.ok(secret, "JWT_SECRET est requis.");
  const now = Math.floor(Date.now() / 1000);
  const token = await login("alice");
  for (const [label, invalid, code] of [
    ["absent", undefined, "AUTH_INVALID"],
    ["malformé", "incorrect", "AUTH_INVALID"],
    ["expiré", signed("HS256", now - 60, secret), "AUTH_EXPIRED"],
    ["autre secret", signed("HS256", now + 60, "another-key"), "AUTH_INVALID"],
    ["algorithme none", signed("none", now + 60), "AUTH_INVALID"],
  ]) {
    assert.equal((await handshake({ token: invalid })).data?.code, code, label);
  }
  for (const transport of ["websocket", "polling"]) {
    assert.ok(await handshake({ token }, transport, "https://example.invalid") instanceof Error);
    const socket = await handshake({ token }, transport, process.env.TEST_ORIGIN ?? "http://localhost:3000");
    assert.equal(socket.connected, true);
    try {
      assert.equal((await socket.timeout(3000).emitWithAck("room:join", { room: "general" })).ok, true);
      const ack = await socket.timeout(3000).emitWithAck("message:send", {
        room: "general", text: "Contrôle de l’identité", author: "2",
      });
      assert.equal(ack.data.message.auteur, "1");
    } finally {
      socket.disconnect();
    }
  }
  console.log("Contrôles v2.5 réussis.");
}

module.exports = { login, handshake };
if (require.main === module) check().catch((error) => { console.error(error); process.exitCode = 1; });
