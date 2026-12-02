const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { once } = require("node:events");
const { login, handshake } = require("./check-v25");

const stage = Number(process.env.STAGE ?? 4);
const historySize = Number(process.env.HISTORY_SIZE ?? 10);
const url = process.env.SOCKET_URL ?? "http://localhost:3001";
const sockets = [];
const emit = (socket, event, ...args) => socket.timeout(3000).emitWithAck(event, ...args);
const join = (socket, room, cursor) => emit(socket, "room:join", { room, ...(cursor && { cursor }) });
const send = (socket, room, text, clientId = randomUUID()) => emit(socket, "message:send", { room, text, clientId });

async function connect(token) {
  const socket = await handshake({ token });
  assert.equal(socket.connected, true, socket.message);
  sockets.push(socket);
  return socket;
}

async function check() {
  assert.ok([1, 2, 3, 4].includes(stage), "STAGE doit être compris entre 1 et 4.");
  const [aliceToken, bobToken, carolToken] = await Promise.all(["alice", "bob", "carol"].map(login));
  const [alice, bob, carol] = await Promise.all([aliceToken, bobToken, carolToken].map(connect));
  const response = await fetch(url + "/api/login", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: "bob", password: "bob123" }),
  });
  assert.equal(response.status, 200);
  assert.ok(!(await response.json()).rooms.some(({ id }) => id === "staff"));
  assert.equal((await join(bob, "staff")).code, "FORBIDDEN");
  assert.equal((await join(bob, "inconnu")).code, "ROOM_NOT_FOUND");
  assert.equal((await join(alice, "staff")).ok, true);
  assert.equal((await send(bob, "general", "avant jonction")).code, "NOT_JOINED");
  if (stage === 1) return;

  for (const [event, ...args] of [
    ["room:join"], ["room:join", null], ["room:join", { room: "__proto__" }],
    ["room:join", { room: "general", cursor: { epoch: randomUUID(), after: -1 } }],
    ["room:leave", ["general"]], ["typing:start", { room: "general", author: "1" }],
    ["message:send", { room: "general", text: "texte", clientId: randomUUID(), author: "1" }],
    ["note:update", { room: "general", text: "", baseVersion: 1 }],
    ["event:inconnu", {}],
  ]) assert.equal((await emit(bob, event, ...args)).code, "INVALID_PAYLOAD", event);
  const extraCarol = await Promise.all(Array.from({ length: 3 }, () => connect(carolToken)));
  assert.equal((await handshake({ token: carolToken })).data?.code, "CONNECTION_LIMIT");
  const results = await Promise.all(Array.from({ length: 55 }, (_, i) =>
    emit(i % 2 ? carol : extraCarol[0], "room:join", null)));
  assert.ok(results.some(({ code }) => code === "INVALID_PAYLOAD"));
  assert.equal((await join(extraCarol[1], "general")).code, "RATE_LIMITED");
  extraCarol[2].disconnect();
  await new Promise((resolve) => setTimeout(resolve, 100));
  await connect(carolToken);
  assert.equal((await join(bob, "general")).ok, true);
  if (stage === 2) return;

  assert.equal((await join(alice, "tech")).ok, true);
  const initial = await join(bob, "tech");
  assert.equal(initial.data.mode, "snapshot");
  const cursor = { epoch: initial.data.epoch, after: initial.data.messages.at(-1)?.num ?? 0 };
  bob.disconnect();
  const clientId = randomUUID();
  const first = await send(alice, "tech", "Message manqué", clientId);
  assert.equal(first.data.message.auteur, "1");
  const duplicate = await send(alice, "tech", "Message manqué", clientId);
  assert.deepEqual(duplicate, first);
  assert.equal((await send(alice, "tech", "Autre texte", clientId)).code, "CLIENT_ID_CONFLICT");
  const second = await send(alice, "tech", "Deuxième message");
  const resumedBob = await connect(bobToken);
  const resumed = await join(resumedBob, "tech", cursor);
  assert.equal(resumed.data.mode, "resume");
  assert.deepEqual(resumed.data.messages.map(({ id }) => id), [first.data.message.id, second.data.message.id]);
  assert.deepEqual((await join(resumedBob, "tech", { ...cursor, after: second.data.message.num })).data.messages, []);
  for (let i = 0; i < historySize; i++) assert.equal((await send(alice, "tech", "Historique " + i)).ok, true);
  const snapshot = await join(resumedBob, "tech", cursor);
  assert.equal(snapshot.data.mode, "snapshot");
  assert.equal(snapshot.data.messages.length, historySize);
  assert.equal((await join(resumedBob, "tech", { epoch: randomUUID(), after: 0 })).data.mode, "snapshot");
  assert.equal((await join(resumedBob, "tech", { ...cursor, after: Number.MAX_SAFE_INTEGER })).data.mode, "snapshot");
  if (stage === 3) return;

  const baseVersion = snapshot.data.note.version;
  const forbidden = await emit(resumedBob, "note:update", { room: "staff", baseVersion, text: "Refus" });
  assert.equal(forbidden.code, "FORBIDDEN");
  const outside = await emit(resumedBob, "note:update", { room: "random", baseVersion, text: "Refus" });
  assert.equal(outside.code, "NOT_JOINED");
  const broadcast = once(resumedBob, "note:changed", { signal: AbortSignal.timeout(3000) });
  const published = await emit(alice, "note:update", { room: "tech", baseVersion, text: "Partagée " + randomUUID() });
  assert.equal(published.ok, true);
  assert.deepEqual((await broadcast)[0], published.data.note);
  const conflict = await emit(resumedBob, "note:update", { room: "tech", baseVersion, text: "Autre brouillon" });
  assert.equal(conflict.code, "NOTE_CONFLICT");
  assert.deepEqual(conflict.note, published.data.note);
  assert.deepEqual((await join(resumedBob, "tech")).data.note, published.data.note);
}

check().then(() => console.log("Contrôles v3 réussis, étape " + stage + ".")).catch((error) => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => sockets.forEach((socket) => socket.disconnect()));
