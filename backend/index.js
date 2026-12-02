const express = require("express");
const { WebSocket, WebSocketServer } = require("ws");

const app = express();
const server = app.listen(Number(process.env.PORT ?? 3001));
const sockets = new WebSocketServer({ server, path: "/ws", maxPayload: 16 * 1024 });
let nextId = 1;

function emit(socket, type, payload) {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ v: 1, type, payload }));
}

function validText(value, maxLength) {
  return typeof value === "string" && value.trim().length > 0 && value.trim().length <= maxLength;
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

sockets.on("connection", (socket) => {
  let author;
  socket.on("error", (error) => console.warn(error.message));
  socket.on("close", (code) => console.info("WebSocket fermé", code));
  function reject(code, message, closeCode) {
    emit(socket, "error", { code, message });
    if (closeCode) socket.close(closeCode);
  }

  socket.on("message", (data, binary) => {
    if (binary) return reject("UNSUPPORTED_DATA", "Trame texte requise.", 1003);
    let frame;
    try {
      frame = JSON.parse(data.toString());
    } catch {
      return reject("BAD_JSON", "JSON invalide.");
    }
    if (!isObject(frame)) return reject("BAD_JSON", "Objet JSON requis.");
    if (!isObject(frame.payload) || typeof frame.type !== "string" || !("v" in frame)) {
      return reject("INVALID_PAYLOAD", "Enveloppe invalide.");
    }
    if (frame.v !== 1) return reject("BAD_VERSION", "Version non prise en charge.", 1002);

    if (frame.type === "hello") {
      if (author) return reject("ALREADY_IDENTIFIED", "Connexion déjà identifiée.");
      if (!validText(frame.payload.author, 40)) return reject("INVALID_PAYLOAD", "Auteur invalide.");
      author = frame.payload.author.trim();
      socket.author = author;
      return emit(socket, "welcome", { author });
    }
    if (frame.type !== "send") return reject("UNKNOWN_TYPE", "Type inconnu.");
    if (!author) return reject("HELLO_REQUIRED", "Identifiez-vous.");
    if (!validText(frame.payload.text, 2000)) return reject("INVALID_PAYLOAD", "Message invalide.");

    const message = { id: nextId++, author, text: frame.payload.text.trim(), at: new Date().toISOString() };
    for (const client of sockets.clients) if (client.author) emit(client, "message", message);
  });
});

const heartbeat = setInterval(() => {
  for (const socket of sockets.clients) {
    if (socket.alive === false) {
      socket.terminate();
    } else {
      socket.alive = false;
      socket.ping();
    }
  }
}, 15000);
sockets.on("connection", (socket) => socket.on("pong", () => { socket.alive = true; }));
sockets.on("close", () => clearInterval(heartbeat));
