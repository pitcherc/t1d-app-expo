import React, { useState } from "react";
import { Alert, View, Button } from "react-native";
import Field from "../components/Field";
import Label from "../components/Label";
import Supply from "../types/Supply";
import H from "../components/Heading";
import { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import NavigationTabParamList from "../types/NavigationTabsParamList";
import { addSupply } from "../services/SupplyService";

type AddSupplyScreenProps = BottomTabScreenProps<
  NavigationTabParamList,
  "AddItem"
>;

function AddSupplyScreen() {
  const [name, setName] = useState("");
  const [qty, setQty] = useState("");
  const [minQty, setMinQty] = useState("");
  const [unit, setUnit] = useState("");
  const [note, setNote] = useState("");

  const submit =  async () => {
    if (!name.trim()) {
      Alert.alert("Name required", "Add a supply name.");
      return;
    }

    const s: Supply = {
      id: Math.random().toString(36).slice(2),
      name: name.trim(),
      qty: Number(qty) || 0,
      minQty: Number(minQty) || 0,
      unit: unit.trim() || undefined,
      note: note.trim() || undefined,
    };

    addSupply(s);
  };

  return (
    <View>
      <H>Add Supply</H>
      <Label text="Name" />
      <Field
        value={name}
        onChangeText={setName}
        placeholder="e.g., Dexcom G7 Sensors"
      />

      <Label text="Starting Quantity" />
      <Field
        value={qty}
        onChangeText={setQty}
        placeholder="e.g., 9"
        keyboardType="numeric"
      />

      <Label text="Minimum (alert when at or below)" />
      <Field
        value={minQty}
        onChangeText={setMinQty}
        placeholder="e.g., 3"
        keyboardType="numeric"
      />

      <Label text="Unit (optional)" />
      <Field
        value={unit}
        onChangeText={setUnit}
        placeholder="e.g., sensors, boxes"
      />

      <Label text="Note (optional)" />
      <Field
        value={note}
        onChangeText={setNote}
        placeholder="e.g., 3-pack boxes"
      />

      <Button title="Add" onPress={submit} />
    </View>
  );
}

export default AddSupplyScreen;
