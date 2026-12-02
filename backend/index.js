const express = require("express");
const { createServer } = require("node:http");
const { Server } = require("socket.io");
const { randomUUID } = require("node:crypto");
const { users, rooms: catalogRooms } = require("../shared/catalog.json");

const server = createServer(express());
const io = new Server(server, { maxHttpBufferSize: 16 * 1024 });
io.use((socket, next) => {
  const user = users.find(({ id }) => id === socket.handshake.auth.userId);
  if (!user) return next(new Error("Compte de démonstration inconnu."));
  socket.data.user = user;
  next();
});


const rooms = new Map(catalogRooms.map((room) => [room.id, { ...room, messages: [] }]));
const channel = (room) => "chat:" + room;
const ok = (data) => ({ ok: true, data });
const fail = (code, message) => ({ ok: false, code, message });
let nextMessageNum = 1;

function roomError(socket, id) {
  if (typeof id !== "string") return fail("INVALID_PAYLOAD", "Salon requis.");
  const room = rooms.get(id);
  if (!room) return fail("ROOM_NOT_FOUND", "Salon inconnu.");
  if (room.staffOnly && socket.data.user.role !== "staff") return fail("FORBIDDEN", "Salon réservé au staff.");
}

function present(id) {
  const members = io.sockets.adapter.rooms.get(channel(id)) ?? [];
  return [...new Set([...members].map((socketId) => io.sockets.sockets.get(socketId).data.user.id))];
}

function publishPresence(id) {
  io.to(channel(id)).emit("presence:update", { room: id, present: present(id) });
}

io.on("connection", (socket) => {
  socket.on("disconnecting", () => {
    const affected = [...socket.rooms].filter((room) => room.startsWith("chat:"));
    queueMicrotask(() => affected.forEach((room) => publishPresence(room.slice(5))));
  });
  socket.on("typing:start", (payload) => {
    const id = payload?.room;
    if (typeof id !== "string" || !socket.rooms.has(channel(id))) return;
    socket.to(channel(id)).volatile.emit("typing:update", { room: id, userId: socket.data.user.id });
  });

  socket.on("room:join", (payload, ack) => {
    if (typeof ack !== "function") return;
    const id = payload?.room;
    const error = roomError(socket, id);
    if (error) return ack(error);
    socket.join(channel(id));
    ack(ok({ messages: rooms.get(id).messages, present: present(id) }));
    publishPresence(id);
  });

  socket.on("room:leave", (payload, ack) => {
    const id = payload?.room;
    const error = roomError(socket, id);
    if (!error && socket.rooms.has(channel(id))) {
      socket.leave(channel(id));
      publishPresence(id);
    }
    if (typeof ack === "function") ack(error ?? ok({}));
  });

  socket.on("message:send", (payload, ack) => {
    if (typeof ack !== "function") return;
    const { room: id, text } = payload ?? {};
    if (typeof text !== "string" || !text.trim() || text.trim().length > 2000) {
      return ack(fail("INVALID_PAYLOAD", "Message invalide."));
    }
    const error = roomError(socket, id);
    if (error) return ack(error);
    if (!socket.rooms.has(channel(id))) return ack(fail("NOT_JOINED", "Rejoignez le salon avant d’écrire."));

    const message = {
      id: randomUUID(), num: nextMessageNum++, salon: id,
      auteur: socket.data.user.id, text: text.trim(), date: Date.now(),
    };
    const history = rooms.get(id).messages;
    history.push(message);
    if (history.length > 50) history.shift();
    io.to(channel(id)).emit("message:new", message);
    ack(ok({ message }));
  });
});

server.listen(Number(process.env.PORT ?? 3001));
