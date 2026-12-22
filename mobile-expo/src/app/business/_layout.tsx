
import { Stack } from 'expo-router';

export default function BusinessLayout() {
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
          title: 'Mis comercios',
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="create"
        options={{
          title: 'Crear comercio',
          headerTitle: 'Crear comercio',
          headerShown: true,
        }}
      />

      <Stack.Screen
        name="edit/[id]"
        options={{
          title: 'Editar comercio',
          headerTitle: 'Editar comercio',
          headerShown: true,
        }}
      />

      <Stack.Screen
        name="profile/[id]"
        options={{
          title: 'Comercio',
          headerShown: true,
        }}
      />

      <Stack.Screen
        name="[id]/posts"
        options={{
          title: 'Publicaciones',
          headerShown: true,
        }}
      />
    </Stack>
  );
}
