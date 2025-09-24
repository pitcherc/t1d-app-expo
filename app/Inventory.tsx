import { View, Text, FlatList, Platform } from "react-native";
import * as Notifications from "expo-notifications";
import AlertSettings from "../types/AlertSettings";
import Supply from "../types/Supply";
import FoodNote from "../types/FoodNote";
import H from "../components/Heading";
import Button from "../components/Button";
import MinField from "../components/MinField";
import { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import NavigationTabParamList from "../types/NavigationTabsParamList";
import { useEffect, useState } from "react";
import { loadSupplies, removeSupply } from "../services/SupplyService";

async function ensureNotificationPermissions() {
  const settings = await Notifications.getPermissionsAsync();
  if (settings.status !== "granted") {
    const req = await Notifications.requestPermissionsAsync();
    return req.status === "granted";
  }
  return true;
}

async function ensureAndroidChannel() {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("alerts", {
      name: "Alerts",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#FF231F7C",
    });
  }
}

// ----------------------------
// Date helpers
// ----------------------------

function dayKey(ts = Date.now()): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

function withDayRollover(s: Supply, now = Date.now()): Supply {
  const today = dayKey(now);
  if (s.alertDayKey !== today) {
    return { ...s, alertDayKey: today, alertsToday: 0 };
  }
  return s;
}

// ----------------------------
// Food helpers (pure + testable)
// ----------------------------

export function evaluateReaction(
  pre?: number,
  post?: number
): FoodNote["reaction"] {
  if (pre == null || post == null) return "unknown";
  const delta = post - pre;
  if (post < 70 || delta <= -30) return "low";
  if (delta >= 50 || post >= 200) return "spike";
  return "stable";
}

// ----------------------------
// Low-stock alert logic (pure + testable)
// ----------------------------

/**
 * Should we alert now?
 * Fires when we CROSS the threshold: previously above min, now at/below min.
 * - Changing the minimum upward may also trigger if it causes a new low.
 * - Initial load (no prev) never triggers.
 */
export function shouldAlertLowStock(
  prev: Supply | null,
  next: Supply
): boolean {
  if (!next) return false;
  if (!prev) return false; // avoid alerts on first render/load
  const prevWasOk = prev.qty > prev.minQty;
  const nextIsLow = next.qty <= next.minQty;
  return prevWasOk && nextIsLow;
}

/**
 * Rate-limit decision. Returns tuple { allow, nextSupply }
 * Reasons:
 * - 'cross': crossing at/under min right now.
 * - 'daily': still low, enforce at least minPerDay if none yet.
 */
export function rateLimitDecision(
  supply: Supply,
  settings: AlertSettings,
  reason: "cross" | "daily",
  now = Date.now()
): { allow: boolean; next: Supply } {
  const s0 = withDayRollover(supply, now);
  const todayCount = s0.alertsToday ?? 0;
  const max = Math.max(1, Math.min(4, settings.maxPerDay));

  if (reason === "cross") {
    if (todayCount >= max) return { allow: false, next: s0 };
    return {
      allow: true,
      next: {
        ...s0,
        alertsToday: todayCount + 1,
        alertDayKey: dayKey(now),
        lastAlertAt: now,
      },
    };
  }

  // reason === 'daily'
  if (!settings.dailyReminderEnabled) return { allow: false, next: s0 };
  const min = Math.max(0, Math.min(1, settings.minPerDay)); // minPerDay is 0 or 1 by product spec
  if (min === 0) return { allow: false, next: s0 };
  if (todayCount >= 1) return { allow: false, next: s0 };
  if (todayCount >= max) return { allow: false, next: s0 };
  return {
    allow: true,
    next: {
      ...s0,
      alertsToday: todayCount + 1,
      alertDayKey: dayKey(now),
      lastAlertAt: now,
    },
  };
}

async function fireNotification(title: string, body: string) {
  const granted = await ensureNotificationPermissions();
  if (!granted) return false;
  await ensureAndroidChannel();
  await Notifications.scheduleNotificationAsync({
    content: { title, body, sound: true },
    trigger: null,
  });
  return true;
}

async function maybeNotifyLowStock(
  prev: Supply | null,
  next: Supply,
  settings: AlertSettings
): Promise<Supply> {
  try {
    if (shouldAlertLowStock(prev, next)) {
      const { allow, next: s1 } = rateLimitDecision(next, settings, "cross");
      if (allow) {
        await fireNotification(
          "Low stock alert",
          `${next.name} is at ${next.qty} ${next.unit ?? "left"} (min ${
            next.minQty
          }).`
        );
        return s1;
      }
    }
  } catch (e) {
    console.warn("Notification error", e);
  }
  return next;
}

// ----------------------------
// Inventory Screens
// ----------------------------

type InventoryScreenProps = BottomTabScreenProps<
  NavigationTabParamList,
  "Inventory"
>;

function InventoryScreen() {
  const [supplies, setSupplies] = useState<Supply[]>([]);

  useEffect(() => {
      (async () => {
        setSupplies(await loadSupplies());
      })();
    }, []);

  // Helper to apply changes and run notification logic with access to previous values
//   const applyUpdate = async (updater: (prev: Supply[]) => Supply[]) => {
//     const prev = supplies;
//     const nextDraft = updater(prev);
//     const next = await Promise.all(
//       nextDraft.map((n) => {
//         const p = prev.find((x) => x.id === n.id) || null;
//         return maybeNotifyLowStock(p, n, alertSettings);
//       })
//     );
//     onChange(next);
//   };

//   const useOne = async (id: string) => {
//     await applyUpdate((prev) =>
//       prev.map((s) => (s.id === id ? { ...s, qty: Math.max(0, s.qty - 1) } : s))
//     );
//   };
//   const addOne = async (id: string) => {
//     await applyUpdate((prev) =>
//       prev.map((s) => (s.id === id ? { ...s, qty: s.qty + 1 } : s))
//     );
//   };
//   const adjustBy = async (id: string, delta: number) => {
//     await applyUpdate((prev) =>
//       prev.map((s) =>
//         s.id === id ? { ...s, qty: Math.max(0, s.qty + delta) } : s
//       )
//     );
//   };
//   const setMin = async (id: string, minQty: number) => {
//     await applyUpdate((prev) =>
//       prev.map((s) => (s.id === id ? { ...s, minQty } : s))
//     );
//   };

  return (
    <View>
      <H>Supplies</H>
      <FlatList
        data={supplies}
        keyExtractor={(e) => e.id}
        renderItem={({ item }) => (
          <View
            style={{
              padding: 12,
              borderWidth: 1,
              borderColor: "#eee",
              borderRadius: 16,
              marginBottom: 12,
            }}
          >
            <Text style={{ fontWeight: "800", fontSize: 16 }}>{item.name}</Text>
            <Text style={{ marginTop: 2, opacity: 0.8 }}>
              On hand: {item.qty} {item.unit ?? ""}
            </Text>
            <Text style={{ opacity: 0.6 }}>Minimum: {item.minQty}</Text>

            {item.qty <= item.minQty ? (
              <Text style={{ color: "#b91c1c", marginTop: 6 }}>
                Low stock — consider reordering
              </Text>
            ) : null}

            <View style={{ flexDirection: "row", marginTop: 10 }}>
              <View style={{ marginRight: 8 }}>
                <Button
                  title="−1"
                  onPress={() => {}}//useOne(item.id)}
                  variant="danger"
                />
              </View>
              <View style={{ marginRight: 8 }}>
                <Button title="+1" onPress={() => {}}/*addOne(item.id)}*/ />
              </View>
              <View style={{ marginRight: 8 }}>
                <Button
                  title="−5"
                  onPress={() => {}}//adjustBy(item.id, -5)}
                  variant="ghost"
                />
              </View>
              <View>
                <Button
                  title="+5"
                  onPress={() => {}}//adjustBy(item.id, 5)}
                  variant="ghost"
                />
              </View>
            </View>

            <View
              style={{
                flexDirection: "row",
                marginTop: 8,
                alignItems: "center",
              }}
            >
              <Text style={{ width: 90 }}>Set Min:</Text>
              <MinField
                current={String(item.minQty)}
                onSubmit={(v) => {}}//setMin(item.id, v)}
              />
            </View>

            <View style={{ flexDirection: "row", marginTop: 8 }}>
              <Button
                title="Delete"
                onPress={() => removeSupply(item.id)}
                variant="ghost"
              />
            </View>
          </View>
        )}
        ListEmptyComponent={<Text>No supplies yet. Add one!</Text>}
      />
    </View>
  );
}

export default InventoryScreen;
