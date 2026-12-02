import { rooms as catalogRooms } from "../../../shared/catalog.json";
import { type User } from "./users";

export type Message = {
  id: string;
  num: number;
  salon: string;
  auteur: string;
  text: string;
  date: number;
};

export type NoteData = {
  salon: string;
  version: string;
  text: string;
  auteur?: User;
  date: number;
};

export type Room = { id: string; name: string; description: string; staffOnly: boolean };

export const rooms: Room[] = catalogRooms;

export const initialNotes: Record<string, NoteData> = Object.fromEntries(
  rooms.map((room) => [room.id, {
    salon: room.id,
    version: "1",
    text: "",
    auteur: undefined,
    date: new Date("2026-11-04T09:00:00+01:00").getTime(),
  }]),
);

