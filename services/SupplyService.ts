import AsyncStorage from "@react-native-async-storage/async-storage";
import STORAGE_KEYS from "../constants/StorageKeys";
import Supply from "../types/Supply";

const DEMO_SUPPLIES: Supply[] = [
  { id: "g7", name: "Dexcom G7 Sensors", qty: 6, minQty: 3, unit: "sensors" },
  {
    id: "pen-needles",
    name: "Pen Needles",
    qty: 40,
    minQty: 10,
    unit: "needles",
  },
  {
    id: "alcohol-swabs",
    name: "Alcohol Swabs",
    qty: 80,
    minQty: 20,
    unit: "swabs",
  },
];

export async function loadSupplies(): Promise<Supply[]> {
  try {
		const raw = await AsyncStorage.getItem(STORAGE_KEYS.supplies);
    return raw ? JSON.parse(raw) : DEMO_SUPPLIES;
  } catch {
    return DEMO_SUPPLIES;
  }
}

export async function addSupply(s: Supply) {
  const items = await loadSupplies();
  items.push(s);
  await saveSupplies(items);
}

export async function removeSupply(id: string) {
  let items = await loadSupplies();
  items = items.filter((s) => s.id !== id);
  await saveSupplies(items);
}

async function saveSupplies(items: Supply[]) {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.supplies, JSON.stringify(items));
  } catch {}
}
