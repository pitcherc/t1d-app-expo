// T1D Supplies Tracker + Food Notes (React Native + TypeScript via Expo)
// -------------------------------------------------------------------
// 🔒 DISCLAIMER: This app is NOT a medical device.
// Inventory + food logging only. Verify dosing with your clinician.
// -------------------------------------------------------------------
// Quick start (paste into App.tsx of a new Expo TypeScript project):
//   1) npm i -g expo && npx create-expo-app t1d-app -t expo-template-blank-typescript
//   2) Replace the auto-generated App.tsx with this file
//   3) Install deps:
//        npm i @react-native-async-storage/async-storage
//        expo install expo-notifications expo-task-manager expo-background-fetch
//   4) npx expo start
//
// Notifications:
// - Immediate local alert when stock CROSSES to <= minimum.
// - Background daily reminder while low (min 1/day, capped by max/day up to 4), even if the app isn't open.
//   Enable background in Settings. System controls exact run timing.
//
// New: Food Notes screen to save meal name, carbs, pre/post BG, and reaction notes.

import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import * as TaskManager from "expo-task-manager";
import * as BackgroundFetch from "expo-background-fetch";
import AlertSettings from "../types/AlertSettings";
import Supply from "../types/Supply";
import FoodNote from "../types/FoodNote";
import DEFAULT_ALERT_SETTINGS from "../constants/DefaultAlertSettings";
import STORAGE_KEYS from "../constants/StorageKeys";
import {
  NavigationContainer,
} from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import AddFoodScreen from "../app/AddFood";
import AddSupplyScreen from "../app/AddSupply";
import FoodListScreen from "../app/FoodList";
import SettingsScreen from "../app/Settings";
import InventoryScreen from "../app/Inventory";
import NavigationTabParamList from "../types/NavigationTabsParamList";
import { useEffect, useState } from "react";

const NavigationTabs = createBottomTabNavigator<NavigationTabParamList>();

// Some environments with TypeScript may not have the __DEV__ global typed
// (React Native defines it at runtime). This ensures TS build success.
// Remove if your tsconfig already includes React Native globals.
declare const __DEV__: boolean;

// ----------------------------
// Notifications setup
// ----------------------------

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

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
// Storage helpers
// ----------------------------

async function loadAlertSettings(): Promise<AlertSettings> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.alertSettings);
    return raw
      ? { ...DEFAULT_ALERT_SETTINGS, ...JSON.parse(raw) }
      : DEFAULT_ALERT_SETTINGS;
  } catch {
    return DEFAULT_ALERT_SETTINGS;
  }
}

async function saveAlertSettings(s: AlertSettings) {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.alertSettings, JSON.stringify(s));
  } catch {}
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

// Daily reminder (called on app start / settings changes / background fetch)
async function maybeDailyReminders(
  items: Supply[],
  settings: AlertSettings,
  now = Date.now()
): Promise<Supply[]> {
  const out: Supply[] = [];
  for (const s of items) {
    const s0 = withDayRollover(s, now);
    if (s0.qty <= s0.minQty) {
      const { allow, next } = rateLimitDecision(s0, settings, "daily", now);
      if (allow) {
        await fireNotification(
          "Low stock reminder",
          `${next.name} still at ${next.qty} ${next.unit ?? "left"} (min ${
            next.minQty
          }).`
        );
        out.push(next);
        continue;
      }
    }
    out.push(s0);
  }
  return out;
}

// ----------------------------
// Background task for daily reminders
// ----------------------------

const TASK_NAME = "LOW_STOCK_DAILY_CHECK";

TaskManager.defineTask(TASK_NAME, async () => {
  try {
    const [settingsRaw, suppliesRaw] = await Promise.all([
      AsyncStorage.getItem(STORAGE_KEYS.alertSettings),
      AsyncStorage.getItem(STORAGE_KEYS.supplies),
    ]);
    const settings: AlertSettings = settingsRaw
      ? { ...DEFAULT_ALERT_SETTINGS, ...JSON.parse(settingsRaw) }
      : DEFAULT_ALERT_SETTINGS;
    if (!settings.backgroundEnabled)
      return BackgroundFetch.BackgroundFetchResult.NoData;

    const supplies: Supply[] = suppliesRaw ? JSON.parse(suppliesRaw) : [];
    if (!supplies.length) return BackgroundFetch.BackgroundFetchResult.NoData;

    const updated = await maybeDailyReminders(supplies, settings);
    await AsyncStorage.setItem(STORAGE_KEYS.supplies, JSON.stringify(updated));
    return BackgroundFetch.BackgroundFetchResult.NewData;
  } catch (e) {
    console.warn("Background task error", e);
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

// async function registerBackgroundTask() {
//   try {
//     const status = await BackgroundFetch.getStatusAsync();
//     if (
//       status === BackgroundFetch.BackgroundFetchStatus.Restricted ||
//       status === BackgroundFetch.BackgroundFetchStatus.Denied
//     ) {
//       return;
//     }
//     await BackgroundFetch.registerTaskAsync(TASK_NAME, {
//       minimumInterval: 60 * 60, // try hourly; system decides actual cadence
//       stopOnTerminate: false,
//       startOnBoot: true,
//     });
//   } catch (e) {
//     console.warn("registerBackgroundTask error", e);
//   }
// }

// async function unregisterBackgroundTask() {
//   try {
//     await BackgroundFetch.unregisterTaskAsync(TASK_NAME);
//   } catch {}
// }

// ----------------------------
// App Shell
// ----------------------------

export default function App() {
  const [alertSettings, setAlertSettings] = useState<AlertSettings>(
    DEFAULT_ALERT_SETTINGS
  );

  // // Load settings; prep notifications/background
  useEffect(() => {
    (async () => {
      const [s] = await Promise.all([
        loadAlertSettings(),
      ]);
      setAlertSettings(s);
      // await ensureNotificationPermissions();
      // await ensureAndroidChannel();
      // if (s.backgroundEnabled) await registerBackgroundTask();
      // else await unregisterBackgroundTask();
    })();
  }, []);

  // Persist
  useEffect(() => {
    saveAlertSettings(alertSettings);
  }, [alertSettings]);

  // Apply background registration changes when toggled
  useEffect(() => {
    (async () => {
      // if (alertSettings.backgroundEnabled) await registerBackgroundTask();
      // else await unregisterBackgroundTask();
    })();
  }, [alertSettings.backgroundEnabled]);

  return (
    <NavigationContainer>
      <NavigationTabs.Navigator initialRouteName="Inventory">
        <NavigationTabs.Screen
          name="Inventory"
          component={InventoryScreen}
        />
        <NavigationTabs.Screen
          name="AddItem"
          component={AddSupplyScreen}
        />
        <NavigationTabs.Screen
          name="Food"
          component={FoodListScreen}
        />
        <NavigationTabs.Screen
          name="AddFood"
          component={AddFoodScreen}
        />
        <NavigationTabs.Screen name="Settings" component={SettingsScreen}
          initialParams={{
            settings: alertSettings,
						// onUpdate: saveAlertSettings
          }} />
      </NavigationTabs.Navigator>
    </NavigationContainer>
  );
}

// ----------------------------
// Dev-only tests (run in development; no effect in production)
// ----------------------------

function devAssert(name: string, condition: boolean) {
  if (!__DEV__) return;
  if (!condition) {
    console.warn(`TEST FAILED: ${name}`);
  }
}

if (__DEV__) {
  // Existing tests for crossing logic — DO NOT CHANGE
  const A: Supply = { id: "x", name: "X", qty: 5, minQty: 3 };
  const B: Supply = { id: "x", name: "X", qty: 3, minQty: 3 };
  const C: Supply = { id: "x", name: "X", qty: 2, minQty: 3 };
  const D: Supply = { id: "x", name: "X", qty: 4, minQty: 5 }; // raise min => now low
  const E: Supply = { id: "x", name: "X", qty: 6, minQty: 3 };
  const F: Supply = { id: "x", name: "X", qty: 3, minQty: 3 }; // still low at boundary
  const G: Supply = { id: "x", name: "X", qty: 2, minQty: 2 }; // boundary exactly low
  const H_prevLow: Supply = { id: "x", name: "X", qty: 2, minQty: 3 };
  const H_nextHigherButLow: Supply = { id: "x", name: "X", qty: 3, minQty: 3 };
  const I_minLowerPrevLow: Supply = { id: "x", name: "X", qty: 2, minQty: 3 };
  const I_minLowerNextOk: Supply = { id: "x", name: "X", qty: 2, minQty: 1 };
  const J_prevLowNextOk: Supply = { id: "x", name: "X", qty: 4, minQty: 4 }; // prev ok? 4>4 false => low
  const J_nextOk: Supply = { id: "x", name: "X", qty: 5, minQty: 4 };

  devAssert(
    "Crossing to exactly min alerts",
    shouldAlertLowStock(A, B) === true
  );
  devAssert("Crossing below min alerts", shouldAlertLowStock(A, C) === true);
  devAssert(
    "Staying low and decreasing does NOT alert",
    shouldAlertLowStock(B, C) === false
  );
  devAssert(
    "Raising min that causes low alerts",
    shouldAlertLowStock(A, D) === true
  );
  devAssert(
    "Increasing while fine does not alert",
    shouldAlertLowStock(A, E) === false
  );
  devAssert(
    "Initial load never alerts",
    shouldAlertLowStock(null, B) === false
  );
  devAssert(
    "Increasing while still low (e.g., 2→3 at min=3) does NOT alert",
    shouldAlertLowStock(H_prevLow, H_nextHigherButLow) === false
  );
  devAssert(
    "Lowering min so state becomes OK should NOT alert",
    shouldAlertLowStock(I_minLowerPrevLow, I_minLowerNextOk) === false
  );
  devAssert(
    "Boundary low to boundary low should NOT alert",
    shouldAlertLowStock(B, F) === false
  );
  devAssert(
    "Boundary ok to boundary low at new min alerts",
    shouldAlertLowStock(E, G) === true
  );
  devAssert(
    "Low to OK (4 at min 4 → 5 at min 4) should NOT alert",
    shouldAlertLowStock(J_prevLowNextOk, J_nextOk) === false
  );

  // New tests for rate limiting
  const S0: Supply = {
    id: "y",
    name: "Y",
    qty: 2,
    minQty: 3,
    alertsToday: 0,
    alertDayKey: undefined,
  };
  const settingsMax2: AlertSettings = {
    minPerDay: 1,
    maxPerDay: 2,
    dailyReminderEnabled: true,
    backgroundEnabled: true,
  };
  const settingsMax4: AlertSettings = {
    minPerDay: 1,
    maxPerDay: 4,
    dailyReminderEnabled: true,
    backgroundEnabled: true,
  };
  const today = Date.now();

  let r1 = rateLimitDecision(S0, settingsMax2, "cross", today);
  devAssert(
    "First cross allowed (count 1)",
    r1.allow === true && (r1.next.alertsToday ?? 0) === 1
  );
  let r2 = rateLimitDecision(r1.next, settingsMax2, "cross", today);
  devAssert(
    "Second cross allowed (count 2)",
    r2.allow === true && (r2.next.alertsToday ?? 0) === 2
  );
  let r3 = rateLimitDecision(r2.next, settingsMax2, "cross", today);
  devAssert(
    "Third cross blocked by cap",
    r3.allow === false && (r3.next.alertsToday ?? 0) === 2
  );

  const lowNoAlerts: Supply = {
    id: "z",
    name: "Z",
    qty: 1,
    minQty: 2,
    alertsToday: 0,
    alertDayKey: dayKey(today),
  };
  let d1 = rateLimitDecision(lowNoAlerts, settingsMax4, "daily", today);
  devAssert(
    "Daily reminder allowed when none yet",
    d1.allow === true && (d1.next.alertsToday ?? 0) === 1
  );
  let d2 = rateLimitDecision(d1.next, settingsMax4, "daily", today);
  devAssert("Daily reminder blocked after one alert", d2.allow === false);
  const tomorrow = today + 24 * 60 * 60 * 1000;
  let rTomorrow = rateLimitDecision(d1.next, settingsMax4, "daily", tomorrow);
  devAssert(
    "New day resets counter so daily allowed again",
    rTomorrow.allow === true && (rTomorrow.next.alertsToday ?? 0) === 1
  );

  // New tests for Food reaction helper
  devAssert(
    "Food reaction unknown if missing values",
    evaluateReaction(undefined, 150) === "unknown"
  );
  devAssert(
    "Food reaction low on hypo or big drop",
    evaluateReaction(120, 80) === "low"
  );
  devAssert(
    "Food reaction spike on large rise",
    evaluateReaction(100, 170) === "spike"
  );
  devAssert(
    "Food reaction stable otherwise",
    evaluateReaction(110, 140) === "stable"
  );
}
