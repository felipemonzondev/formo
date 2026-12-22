import { Stack } from 'expo-router';

export default function MarketLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        gestureEnabled: true,
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: 'Mercado',
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="create"
        options={{
          title: 'Crear publicación',
        }}
      />

      <Stack.Screen
        name="edit/[id]"
        options={{
          title: 'Editar publicación',
        }}
      />

      <Stack.Screen
        name="[id]"
        options={{
          title: 'Publicación',
        }}
      />
    </Stack>
  );
}