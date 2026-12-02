const { rooms } = require("../shared/catalog.json");

const allowedRoles = new Map([
  ["general", new Set(["user", "staff"])],
  ["tech", new Set(["user", "staff"])],
  ["random", new Set(["user", "staff"])],
  ["staff", new Set(["staff"])],
]);

function canAccess(user, room) {
  return allowedRoles.get(room)?.has(user.role) === true;
}

function visibleRooms(user) {
  return rooms.filter(({ id }) => canAccess(user, id));
}

module.exports = { canAccess, visibleRooms };
