import { Stack } from "expo-router";
import { StyleSheet, View } from "react-native";
import { FloatingDock } from "../../components/FloatingDock";
import { useVeilTheme } from "../../providers/themeStore";

export default function TabsLayout() {
  const theme = useVeilTheme();

  return (
    <View style={[styles.root, { backgroundColor: theme.surface }]}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.surface },
          animation: "none",
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="groups" />
        <Stack.Screen name="requests" />
        <Stack.Screen name="activity" />
      </Stack>
      <FloatingDock />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
