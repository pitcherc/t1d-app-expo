import React, { useState, useEffect } from "react";
import { View, Switch, Text, TextInput } from "react-native";
import Label from "../components/Label";
import H from "../components/Heading";
import NavigationTabParamList from "../types/NavigationTabsParamList";
import { BottomTabScreenProps } from "@react-navigation/bottom-tabs";

type SettingsScreenProps = BottomTabScreenProps<
  NavigationTabParamList,
  "Settings"
>;

function SettingsScreen({ route }: SettingsScreenProps) {
  const { settings } = route.params;

  const [dailyReminderEnabled, setDailyReminderEnabled] = useState(
    settings.dailyReminderEnabled
  );
  const [maxPerDay, setMaxPerDay] = useState(String(settings.maxPerDay));
  const [backgroundEnabled, setBackgroundEnabled] = useState(
    settings.backgroundEnabled
  );

  useEffect(() => {
    // Sanitize and persist via parent callback
    const m = Math.max(1, Math.min(4, Number(maxPerDay) || 1));
    // onUpdate({
    //   ...settings,
    //   dailyReminderEnabled,
    //   maxPerDay: m,
    //   minPerDay: dailyReminderEnabled ? 1 : 0,
    //   backgroundEnabled,
    // });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dailyReminderEnabled, maxPerDay, backgroundEnabled]);

  return (
    <View>
      <H>Alert Settings</H>
      <View
        style={{ flexDirection: "row", alignItems: "center", marginBottom: 12 }}
      >
        <Text style={{ flex: 1 }}>Daily reminder while low</Text>
        <Switch
          value={dailyReminderEnabled}
          onValueChange={setDailyReminderEnabled}
        />
      </View>

      <Label text="Max alerts per day (1–4)" />
      <TextInput
        value={maxPerDay}
        onChangeText={setMaxPerDay}
        keyboardType="numeric"
        style={{
          borderWidth: 1,
          borderColor: "#ddd",
          padding: 12,
          borderRadius: 12,
          marginBottom: 6,
        }}
        placeholder="e.g., 4"
      />

      <View
        style={{ flexDirection: "row", alignItems: "center", marginBottom: 12 }}
      >
        <Text style={{ flex: 1 }}>Background reminders</Text>
        <Switch
          value={backgroundEnabled}
          onValueChange={setBackgroundEnabled}
        />
      </View>

      <Text style={{ opacity: 0.7, fontSize: 12 }}>
        Alerts fire when stock CROSSES to or below the minimum. If enabled,
        you'll also get at least one reminder per day while still low. Alerts
        are capped at the max per day across both types. Background timing is
        controlled by the OS and may not fire at the exact same clock time each
        day.
      </Text>
    </View>
  );
}

export default SettingsScreen;
