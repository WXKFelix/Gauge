import { validWeights } from "./planning";
import { validRatings, type Ratings } from "./dimensions";
import type { QuantifiedLifeInputs } from "./quantified-life";

export interface Entry {
  date: string;
  note: string;
  ratings?: Ratings;
  inputs?: QuantifiedLifeInputs;
}

export function localDate(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join("-");
}

export function lastWeek(today: string) {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today + "T12:00:00");
    date.setDate(date.getDate() + index - 6);
    return localDate(date);
  });
}

export function validEntry(entry: Entry | null): entry is Entry {
  if (!entry || typeof entry.note !== "string" || typeof entry.date !== "string" ||
      localDate(new Date(entry.date + "T12:00:00")) !== entry.date) return false;
  if (entry.ratings !== undefined && !validRatings(entry.ratings)) return false;
  if (!entry.inputs) return !!entry.note.trim() || !!entry.ratings;
  if (entry.inputs.weights !== undefined && !validWeights(entry.inputs.weights)) return false;
  const { age, assets, workload, wardrobeUtilization, outfitSatisfaction } = entry.inputs;
  return [age, assets, workload, wardrobeUtilization, outfitSatisfaction]
    .every(n => Number.isFinite(n) && n >= 0 && n <= 100);
}

export function readEntries(key: string): Entry[] {
  const data = JSON.parse(localStorage.getItem(key) ?? "[]");
  if (!Array.isArray(data) || !data.every(validEntry)) throw new Error("Invalid journal");
  return data;
}

export function writeEntry(key: string, date: string, entry?: Entry) {
  const entries = readEntries(key).filter(item => item.date !== date);
  if (entry) {
    if (!validEntry(entry) || entry.date !== date) throw new Error("Invalid entry");
    entries.push(entry);
  }
  entries.sort((a, b) => b.date.localeCompare(a.date));
  localStorage.setItem(key, JSON.stringify(entries));
  return entries;
}
