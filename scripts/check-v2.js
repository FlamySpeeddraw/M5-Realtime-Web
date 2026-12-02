const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const { io } = createRequire(require.resolve("../frontend/package.json"))("socket.io-client");

const url = process.env.SOCKET_URL ?? "http://localhost:3001";
const stage = Number(process.env.STAGE ?? 3);
const clients = [];

function wait(socket, event, filter = () => true) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      socket.off(event, listener);
      reject(new Error("Événement manquant : " + event));
    }, 5000);
    function listener(data) {
      if (!filter(data)) return;
      clearTimeout(timeout);
      socket.off(event, listener);
      resolve(data);
    }
    socket.on(event, listener);
  });
}

function create(userId) {
  const socket = io(url, { auth: { userId }, autoConnect: false, transports: ["websocket"], reconnectionDelay: 100 });
  clients.push(socket);
  return socket;
}

async function connect(userId) {
  const socket = create(userId);
  const connected = wait(socket, "connect");
  socket.connect();
  await connected;
  return socket;
}

function request(socket, event, data) {
  return socket.timeout(3000).emitWithAck(event, data);
}

async function check() {
  assert.ok([1, 2, 3].includes(stage), "STAGE doit valoir 1, 2 ou 3.");
  const invalid = create("absent");
  const denied = wait(invalid, "connect_error");
  invalid.connect();
  assert.match((await denied).message, /inconnu/);
  const [alice, bob, carol] = await Promise.all([connect("1"), connect("2"), connect("3")]);
  if (stage === 1) return;

  const join = (socket, room) => request(socket, "room:join", { room });
  const send = (socket, room, text) => request(socket, "message:send", { room, text });
  assert.equal((await join(bob, "staff")).code, "FORBIDDEN");
  assert.equal((await join(bob, "absent")).code, "ROOM_NOT_FOUND");
  assert.equal((await send(bob, "general", "")).code, "INVALID_PAYLOAD");
  assert.equal((await send(bob, "general", "hors du salon")).code, "NOT_JOINED");
  assert.equal((await join(alice, "general")).ok, true);
  assert.equal((await join(bob, "general")).ok, true);
  assert.equal((await join(carol, "tech")).ok, true);
  let leaked = false;
  carol.on("message:new", () => { leaked = true; });
  const message = wait(bob, "message:new");
  const ownMessage = wait(alice, "message:new");
  const ack = await send(alice, "general", "message du contrôle");
  assert.equal(ack.ok, true);
  assert.deepEqual(await message, ack.data.message);
  assert.deepEqual(await ownMessage, ack.data.message);
  assert.equal(ack.data.message.auteur, "1");
  const replay = await join(carol, "general");
  assert.equal(leaked, false);
  assert.equal(replay.data.messages.at(-1).id, ack.data.message.id);
  assert.equal((await request(carol, "room:leave", { room: "general" })).ok, true);
  assert.equal((await send(carol, "general", "après sortie")).code, "NOT_JOINED");
  if (stage === 2) return;

  const secondBob = await connect("2");
  const presence = await join(secondBob, "general");
  assert.deepEqual([...presence.data.present].sort(), ["1", "2"]);
  const typing = wait(alice, "typing:update");
  bob.emit("typing:start", { room: "general" });
  assert.deepEqual(await typing, { room: "general", userId: "2" });
  const stillThere = wait(alice, "presence:update", ({ present }) => present.includes("2"));
  secondBob.disconnect();
  assert.deepEqual((await stillThere).present.sort(), ["1", "2"]);
  const left = wait(alice, "presence:update", ({ present }) => !present.includes("2"));
  const reconnected = wait(bob, "connect");
  bob.io.engine.close();
  assert.deepEqual((await left).present, ["1"]);
  await reconnected;
  assert.equal((await send(bob, "general", "après coupure")).code, "NOT_JOINED");
  assert.deepEqual((await join(bob, "general")).data.present.sort(), ["1", "2"]);
}

check()
  .then(() => console.log("Contrôle v2 réussi — étape " + stage))
  .catch((error) => { console.error(error); process.exitCode = 1; })
  .finally(() => clients.forEach((socket) => socket.disconnect()));
