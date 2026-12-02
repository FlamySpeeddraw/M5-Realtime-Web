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
  auteur?: string;
  date?: number;
};

export type Room = { id: string; name: string; description: string; staffOnly: boolean };


