import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function Layout() {
    return (
        <Tabs
            screenOptions={({ route }) => ({
                tabBarIcon: ({ color, size }) => {
                    let iconName: keyof typeof Ionicons.glyphMap = 'ellipse';

                    switch (route.name) {
                        case 'inventory':
                            iconName = 'cube-outline';
                            break;
                        case 'add-item':
                            iconName = 'add-circle-outline';
                            break;
                        case 'food':
                            iconName = 'fast-food-outline';
                            break;
                        case 'add-food':
                            iconName = 'add-outline';
                            break;
                        case 'settings':
                            iconName = 'settings-outline';
                            break;
                    }

                    return <Ionicons name={iconName} size={size} color={color} />;
                },
                tabBarActiveTintColor: '#007AFF',
                tabBarInactiveTintColor: 'gray',
            })}
        >
            <Tabs.Screen name="Inventory" options={{ title: 'Inventory' }} />
            <Tabs.Screen name="AddItem" options={{ title: 'Add Item' }} />
            <Tabs.Screen name="FoodList" options={{ title: 'Food' }} />
            <Tabs.Screen name="AddFood" options={{ title: 'Add Food' }} />
            <Tabs.Screen name="Settings" options={{ title: 'Settings' }} />
        </Tabs>
    );
}
