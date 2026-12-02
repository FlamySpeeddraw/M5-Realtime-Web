const express = require("express");
const { createServer } = require("node:http");
const { Server } = require("socket.io");
const { randomUUID } = require("node:crypto");
const { rooms: catalogRooms } = require("../shared/catalog.json");
const { login, verify } = require("./auth");
const { canAccess } = require("./access");
const { installValidation } = require("./protocol");
const connections = new Map();
const connectionLimit = 4;

const origins = new Set((process.env.ALLOWED_ORIGINS ?? "http://localhost:3000,http://127.0.0.1:3000").split(",").map((origin) => origin.trim()).filter(Boolean));
const originAllowed = (origin) => origin === undefined || origins.has(origin);
const app = express();
app.post("/api/login", (req, res, next) => {
  if (!originAllowed(req.headers.origin)) return res.status(403).json({ message: "Origine refusée." });
  if (!req.is("application/json")) return res.status(415).json({ message: "Un corps JSON est requis." });
  next();
}, express.json({ limit: "2kb" }), login);
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const status = [400, 413, 415].includes(error.status) ? error.status : 500;
  res.status(status).json({ message: status === 500 ? "Connexion indisponible." : "Corps de requête invalide." });
});
const server = createServer(app);
const io = new Server(server, {
  maxHttpBufferSize: 16 * 1024,
  cors: { origin: [...origins] },
  allowRequest: (req, callback) => callback(null, originAllowed(req.headers.origin)),
});
io.use((socket, next) => {
  const { user, exp, expired } = verify(socket.handshake.auth.token);
  if (!user) {
    const error = new Error(expired ? "Votre session a expiré." : "Session invalide.");
    error.data = { code: expired ? "AUTH_EXPIRED" : "AUTH_INVALID" };
    return next(error);
  }
  if ((connections.get(user.id) ?? 0) >= connectionLimit) {
    const error = new Error("Limite de connexions atteinte.");
    error.data = { code: "CONNECTION_LIMIT" };
    return next(error);
  }
  socket.data.user = user;
  socket.data.exp = exp;
  connections.set(user.id, (connections.get(user.id) ?? 0) + 1);
  let released = false;
  function release() {
    if (released) return;
    released = true;
    socket.conn.off("close", release);
    socket.off("disconnect", release);
    const count = connections.get(user.id) - 1;
    if (count) connections.set(user.id, count);
    else connections.delete(user.id);
  }
  socket.conn.once("close", release);
  socket.once("disconnect", release);
  next();
});


const epoch = randomUUID();
const historySize = Number(process.env.HISTORY_SIZE ?? 50);
if (!Number.isSafeInteger(historySize) || historySize < 1 || historySize > 1000) throw new Error("HISTORY_SIZE doit être compris entre 1 et 1000.");
const rooms = new Map(catalogRooms.map(({ id }) => [id, {
  messages: [], latest: 0, note: { salon: id, text: "", version: randomUUID() },
}]));
const channel = (room) => "chat:" + room;
const ok = (data) => ({ ok: true, data });
const fail = (code, message) => ({ ok: false, code, message });
const recentSends = new Map();
const retryWindow = 10 * 60_000;
setInterval(() => {
  const cutoff = Date.now() - retryWindow;
  for (const [key, message] of recentSends) if (message.date <= cutoff) recentSends.delete(key);
}, 60_000).unref();

function roomError(socket, id) {
  if (typeof id !== "string") return fail("INVALID_PAYLOAD", "Salon requis.");
  const room = rooms.get(id);
  if (!room) return fail("ROOM_NOT_FOUND", "Salon inconnu.");
  if (!canAccess(socket.data.user, id)) return fail("FORBIDDEN", "Accès au salon refusé.");
}

function present(id) {
  const members = io.sockets.adapter.rooms.get(channel(id)) ?? [];
  return [...new Set([...members].map((socketId) => io.sockets.sockets.get(socketId).data.user.id))];
}

function publishPresence(id) {
  io.to(channel(id)).emit("presence:update", { room: id, present: present(id) });
}

io.on("connection", (socket) => {
  installValidation(socket, fail);
  const expiration = setTimeout(() => {
    socket.emit("session:expired");
    socket.disconnect(true);
  }, socket.data.exp * 1000 - Date.now());
  socket.once("disconnect", () => clearTimeout(expiration));
  socket.on("disconnecting", () => {
    const affected = [...socket.rooms].filter((room) => room.startsWith("chat:"));
    queueMicrotask(() => affected.forEach((room) => publishPresence(room.slice(5))));
  });
  socket.on("typing:start", (payload) => {
    const id = payload.room;
    if (roomError(socket, id) || !socket.rooms.has(channel(id))) return;
    socket.to(channel(id)).volatile.emit("typing:update", { room: id, userId: socket.data.user.id });
  });

  socket.on("room:join", (payload, ack) => {
    if (typeof ack !== "function") return;
    const { room: id, cursor } = payload;
    const error = roomError(socket, id);
    if (error) return ack(error);
    socket.join(channel(id));
    const { messages, latest, note } = rooms.get(id);
    const canResume = cursor?.epoch === epoch && cursor.after <= latest &&
      cursor.after >= (messages[0]?.num ?? 1) - 1;
    ack(ok({
      mode: canResume ? "resume" : "snapshot",
      epoch,
      messages: canResume ? messages.filter(({ num }) => num > cursor.after) : messages,
      present: present(id),
      note,
    }));
    publishPresence(id);
  });

  socket.on("room:leave", (payload, ack) => {
    const id = payload.room;
    const error = roomError(socket, id);
    if (!error && socket.rooms.has(channel(id))) {
      socket.leave(channel(id));
      publishPresence(id);
    }
    if (typeof ack === "function") ack(error ?? ok({}));
  });

  socket.on("message:send", (payload, ack) => {
    if (typeof ack !== "function") return;
    const { room: id, text, clientId } = payload;
    const error = roomError(socket, id);
    if (error) return ack(error);
    if (!socket.rooms.has(channel(id))) return ack(fail("NOT_JOINED", "Rejoignez le salon avant d’écrire."));

    const key = JSON.stringify([socket.data.user.id, id, clientId]);
    const existing = recentSends.get(key);
    if (existing && existing.date > Date.now() - retryWindow) {
      if (existing.text !== text.trim()) return ack(fail("CLIENT_ID_CONFLICT", "Cet identifiant désigne déjà un autre message."));
      return ack(ok({ message: existing }));
    }
    if (recentSends.size >= 30000 && !existing) return ack(fail("SERVER_BUSY", "Trop d’envois récents. Réessayez dans un instant."));
    const room = rooms.get(id);
    const message = {
      id: randomUUID(), num: ++room.latest, salon: id,
      auteur: socket.data.user.id, text: text.trim(), date: Date.now(),
    };
    recentSends.set(key, message);
    room.messages.push(message);
    if (room.messages.length > historySize) room.messages.shift();
    io.to(channel(id)).emit("message:new", message);
    ack(ok({ message }));
  });

  socket.on("note:update", ({ room: id, baseVersion, text }, ack) => {
    if (typeof ack !== "function") return;
    const error = roomError(socket, id);
    if (error) return ack(error);
    if (!socket.rooms.has(channel(id))) return ack(fail("NOT_JOINED", "Rejoignez le salon avant de modifier la note."));
    const room = rooms.get(id);
    if (room.note.version !== baseVersion) {
      return ack({ ...fail("NOTE_CONFLICT", "La note a été modifiée entre-temps."), note: room.note });
    }
    if (text !== room.note.text) {
      room.note = { salon: id, text, version: randomUUID(), auteur: socket.data.user.id, date: Date.now() };
      socket.to(channel(id)).emit("note:changed", room.note);
    }
    ack(ok({ note: room.note }));
  });
});

server.listen(Number(process.env.PORT ?? 3001));
