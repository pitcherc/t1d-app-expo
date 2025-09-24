import React, { useState } from "react";
import { Alert, View, Button } from "react-native";
import Field from "../components/Field";
import Label from "../components/Label";
import FoodNote from "../types/FoodNote";
import H from "../components/Heading";
import { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import NavigationTabParamList from "../types/NavigationTabsParamList";
import { addFoodNote } from "../services/FoodNoteService";

type AddFoodScreenProps = BottomTabScreenProps<
  NavigationTabParamList,
  "AddFood"
>;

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

function AddFoodScreen() {
  const [name, setName] = useState("");
  const [carbs, setCarbs] = useState("");
  const [preBG, setPreBG] = useState("");
  const [postBG, setPostBG] = useState("");
  const [note, setNote] = useState("");

  const submit = () => {
    if (!name.trim()) {
      Alert.alert("Meal name required");
      return;
    }

    const pre = preBG ? Number(preBG) : undefined;
    const post = postBG ? Number(postBG) : undefined;
    const entry: FoodNote = {
      id: Math.random().toString(36).slice(2),
      when: Date.now(),
      name: name.trim(),
      carbs: Number(carbs) || 0,
      preBG: pre,
      postBG: post,
      reaction: evaluateReaction(pre, post),
      note: note.trim() || undefined,
    };

    addFoodNote(entry);
  };

  return (
    <View>
      <H>Add Food Note</H>
      <Label text="Meal name" />
      <Field
        value={name}
        onChangeText={setName}
        placeholder="e.g., Spaghetti"
      />

      <Label text="Carbs (g)" />
      <Field
        value={carbs}
        onChangeText={setCarbs}
        placeholder="e.g., 60"
        keyboardType="numeric"
      />

      <Label text="Pre-meal BG (mg/dL)" />
      <Field
        value={preBG}
        onChangeText={setPreBG}
        placeholder="e.g., 120"
        keyboardType="numeric"
      />

      <Label text="Post-meal BG (mg/dL)" />
      <Field
        value={postBG}
        onChangeText={setPostBG}
        placeholder="e.g., 190"
        keyboardType="numeric"
      />

      <Label text="Notes (reaction, dose, timing, exercise, etc.)" />
      <Field
        value={note}
        onChangeText={setNote}
        placeholder="e.g., spiked at 1h, needed 1U correction"
      />

      <Button title="Save" onPress={submit} />
    </View>
  );
}

export default AddFoodScreen;
