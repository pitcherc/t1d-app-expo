import React, { useEffect, useState } from "react";
import { View, FlatList, Text } from "react-native";
import Button from "../components/Button";
import H from "../components/Heading";
import { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import NavigationTabParamList from "../types/NavigationTabsParamList";
import { loadFoodNotes, removeFoodNote } from "../services/FoodNoteService";
import FoodNote from "../types/FoodNote";

type FoodScreenProps = BottomTabScreenProps<NavigationTabParamList, "Food">;

function FoodListScreen() {
  const [notes, setFoodNotes] = useState<FoodNote[]>([]);

	useEffect(() => {
		(async () => {
			const notes = await loadFoodNotes();
			setFoodNotes(notes.sort((a, b) => b.when - a.when));
		})();
	}, []);

  return (
    <View>
      <H>Food Notes</H>
      <FlatList
        data={notes}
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
            <Text style={{ fontWeight: "800", fontSize: 16 }}>
              {item.name} • {item.carbs} g carbs
            </Text>
            <Text style={{ opacity: 0.8 }}>
              {new Date(item.when).toLocaleString()} • Pre: {item.preBG ?? "—"}{" "}
              mg/dL • Post: {item.postBG ?? "—"} mg/dL
            </Text>
            <Text style={{ opacity: 0.7 }}>
              Reaction: {item.reaction ?? "unknown"}
              {item.note ? ` • ${item.note}` : ""}
            </Text>
            <View style={{ marginTop: 8 }}>
              <Button
                title="Delete"
                onPress={() => removeFoodNote(item.id)}
                variant="ghost"
              />
            </View>
          </View>
        )}
        ListEmptyComponent={<Text>No meals yet. Add one!</Text>}
      />
    </View>
  );
}

export default FoodListScreen;
