const express = require("express");
const { createServer } = require("node:http");
const { Server } = require("socket.io");
const { users } = require("../shared/catalog.json");

const server = createServer(express());
const io = new Server(server, { maxHttpBufferSize: 16 * 1024 });
io.use((socket, next) => {
  const user = users.find(({ id }) => id === socket.handshake.auth.userId);
  if (!user) return next(new Error("Compte de démonstration inconnu."));
  socket.data.user = user;
  next();
});

server.listen(Number(process.env.PORT ?? 3001));
