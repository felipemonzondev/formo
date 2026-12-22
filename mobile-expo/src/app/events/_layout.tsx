
import { Stack } from 'expo-router';

export default function EventsLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        headerBackButtonDisplayMode: 'minimal',
        animation: 'slide_from_right',
        gestureEnabled: true,
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: 'Eventos',
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="create"
        options={{
          title: 'Crear evento',
          headerTitle: 'Crear evento',
          headerShown: true,
        }}
      />

      <Stack.Screen
        name="my"
        options={{
          title: 'Mis eventos',
          headerTitle: 'Mis eventos',
          headerShown: true,
        }}
      />

      <Stack.Screen
        name="[id]"
        options={{
          title: 'Evento',
          headerShown: true,
        }}
      />

      <Stack.Screen
        name="edit/[id]"
        options={{
          title: 'Editar evento',
          headerTitle: 'Editar evento',
          headerShown: true,
        }}
      />
    </Stack>
  );
}
