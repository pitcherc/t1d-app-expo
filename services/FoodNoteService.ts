import AsyncStorage from "@react-native-async-storage/async-storage";
import STORAGE_KEYS from "../constants/StorageKeys";
import FoodNote from "../types/FoodNote";

export async function loadFoodNotes(): Promise<FoodNote[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.food);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function addFoodNote(n: FoodNote) {
  const notes = await loadFoodNotes();
  notes.push(n);
  await saveFoodNotes(notes);
}

export async function removeFoodNote(id: string) {
  let notes = await loadFoodNotes();
  notes = notes.filter((n) => n.id !== id);
  await saveFoodNotes(notes);
}

async function saveFoodNotes(notes: FoodNote[]) {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.food, JSON.stringify(notes));
  } catch {}
}
