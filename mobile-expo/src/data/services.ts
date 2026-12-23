export type Service = {
  id: string;
  name: string;
  profession: string;
  category: string;
  location: string;
  rating: string;
  price: string;
  emoji: string;
  featured: boolean;
  description: string;
  experience: string;
  availability: string;
  ownerId?: string;
  avatarUrl?: string | null;
};

export const services: Service[] = [
  {
    id: '1',
    name: 'María González',
    profession: 'Electricista profesional',
    category: 'Hogar',
    location: 'Formosa Capital',
    rating: '4.9',
    price: 'Consultar precio',
    emoji: '⚡',
    featured: true,
    description:
      'Servicios de electricidad para hogares y comercios. Instalaciones, mantenimiento, reparación de fallas y trabajos eléctricos generales.',
    experience: '5 años de experiencia',
    availability: 'Consultar disponibilidad',
  },
  {
    id: '2',
    name: 'Carlos Benítez',
    profession: 'Albañilería y refacciones',
    category: 'Construcción',
    location: 'Formosa Capital',
    rating: '4.8',
    price: 'Consultar precio',
    emoji: '🧱',
    featured: true,
    description:
      'Trabajos de albañilería, mantenimiento, remodelaciones y refacciones para viviendas y locales comerciales.',
    experience: '8 años de experiencia',
    availability: 'Consultar disponibilidad',
  },
  {
    id: '3',
    name: 'Lucía Fernández',
    profession: 'Repostería artesanal',
    category: 'Gastronomía',
    location: 'Formosa Capital',
    rating: '5.0',
    price: 'Consultar precio',
    emoji: '🧁',
    featured: false,
    description:
      'Preparación de tortas, postres, mesas dulces y productos de repostería artesanal para eventos y ocasiones especiales.',
    experience: '3 años de experiencia',
    availability: 'Pedidos con anticipación',
  },
  {
    id: '4',
    name: 'Diego Ramírez',
    profession: 'Servicio técnico de PC',
    category: 'Tecnología',
    location: 'Formosa Capital',
    rating: '4.9',
    price: 'Consultar precio',
    emoji: '💻',
    featured: false,
    description:
      'Diagnóstico y reparación de computadoras, instalación de programas, mantenimiento y optimización de equipos.',
    experience: '6 años de experiencia',
    availability: 'Consultar disponibilidad',
  },
  {
    id: '5',
    name: 'Sofía Martínez',
    profession: 'Peluquería y estética',
    category: 'Belleza',
    location: 'Formosa Capital',
    rating: '4.9',
    price: 'Consultar precio',
    emoji: '💇',
    featured: false,
    description:
      'Servicios de peluquería y cuidado personal. Atención personalizada con turnos previamente coordinados.',
    experience: '4 años de experiencia',
    availability: 'Con turno previo',
  },
];