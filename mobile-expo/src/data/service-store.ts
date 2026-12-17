
import AsyncStorage from '@react-native-async-storage/async-storage';

import { services, type Service } from '@/data/services';
import { CURRENT_USER_ID } from '@/data/conversations';

export type PublishedService = Service & {
  ownerId: string;
  createdAt: string;
};

const STORAGE_KEY = '@formo/published_services';

async function readPublishedServices(): Promise<PublishedService[]> {
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);

    if (!stored) {
      return [];
    }

    return JSON.parse(stored) as PublishedService[];
  } catch {
    return [];
  }
}

async function savePublishedServices(
  items: PublishedService[],
): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

// Obtiene los servicios de ejemplo y las publicaciones guardadas.
export async function getServices(): Promise<Service[]> {
  const publishedServices = await readPublishedServices();

  return [...publishedServices, ...services];
}

// Obtiene un servicio por su identificador.
export async function getService(
  id: string,
): Promise<Service | undefined> {
  const publishedServices = await readPublishedServices();

  const published = publishedServices.find(
    (service) => service.id === id,
  );

  if (published) {
    return published;
  }

  return services.find((service) => service.id === id);
}

// Obtiene únicamente las publicaciones del usuario local.
export async function getMyServices(): Promise<PublishedService[]> {
  const publishedServices = await readPublishedServices();

  return publishedServices.filter(
    (service) => service.ownerId === CURRENT_USER_ID,
  );
}

// Crea una nueva publicación.
export async function createService(
  data: Omit<Service, 'id' | 'rating' | 'featured'>,
): Promise<PublishedService> {
  const publishedServices = await readPublishedServices();

  const newService: PublishedService = {
    ...data,
    id: `service-${Date.now()}`,
    rating: 'Nuevo',
    featured: false,
    ownerId: CURRENT_USER_ID,
    createdAt: new Date().toISOString(),
  };

  await savePublishedServices([
    newService,
    ...publishedServices,
  ]);

  return newService;
}

// Actualiza una publicación propia.
export async function updateService(
  id: string,
  changes: Partial<Omit<Service, 'id'>>,
): Promise<PublishedService> {
  const publishedServices = await readPublishedServices();

  const index = publishedServices.findIndex(
    (service) =>
      service.id === id &&
      service.ownerId === CURRENT_USER_ID,
  );

  if (index === -1) {
    throw new Error('No se encontró tu publicación.');
  }

  const updatedService: PublishedService = {
    ...publishedServices[index],
    ...changes,
    id: publishedServices[index].id,
    ownerId: publishedServices[index].ownerId,
    createdAt: publishedServices[index].createdAt,
  };

  const updatedServices = [...publishedServices];
  updatedServices[index] = updatedService;

  await savePublishedServices(updatedServices);

  return updatedService;
}

// Elimina una publicación propia.
export async function deleteService(id: string): Promise<void> {
  const publishedServices = await readPublishedServices();

  const exists = publishedServices.some(
    (service) =>
      service.id === id &&
      service.ownerId === CURRENT_USER_ID,
  );

  if (!exists) {
    throw new Error('No se encontró tu publicación.');
  }

  const updatedServices = publishedServices.filter(
    (service) => service.id !== id,
  );

  await savePublishedServices(updatedServices);
}
