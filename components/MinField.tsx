import { useState } from "react";
import { View, TextInput } from "react-native";
import Button from "./Button";

function MinField({ current, onSubmit }: { current: string; onSubmit: (v: number) => void }) {
  const [value, setValue] = useState(current);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
      <TextInput
        value={value}
        onChangeText={setValue}
        keyboardType="numeric"
        style={{ borderWidth: 1, borderColor: '#ddd', padding: 8, borderRadius: 10, minWidth: 80, marginRight: 8 }}
      />
      <Button title="Save" onPress={() => onSubmit(Number(value) || 0)} />
    </View>
  );
}

export default MinField;
