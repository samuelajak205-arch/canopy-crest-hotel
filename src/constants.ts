import { Room } from './types';

export const HOTEL_INFO = {
  name: "Lumina Hotel",
  address: "Kibuloka Matatu Stage, Kampala",
  rating: 8.3,
  reviewsCount: 55,
  stars: 5,
  categories: ["Standard", "Suite", "Family", "Luxe"],
  amenities: [
    { name: "Breakfast", icon: "Utensils", description: "Complimentary buffet breakfast from 7–10 AM" },
    { name: "Restaurant", icon: "Hotel", description: "On-site restaurant offering local and international cuisine" },
    { name: "Private bathroom", icon: "Bath", description: "En-suite bathroom with premium toiletries" },
    { name: "Airport shuttle", icon: "Plane", description: "Airport shuttle available at $15 per person, must book 24h in advance" },
    { name: "Free Wi-Fi", icon: "Wifi", description: "High-speed optical fiber internet available throughout the hotel" },
    { name: "24h front desk", icon: "Clock", description: "Our friendly staff is available 24/7 to assist you" }
  ]
};

export const ROOMS: Room[] = [
  { 
    id: "1", 
    name: "Cozy Urban", 
    pricePerNight: 189, 
    category: "Standard",
    capacity: 2,
    imageUrl: "https://images.unsplash.com/photo-1549294413-26f195720977?auto=format&fit=crop&q=80&w=800",
    feature: "city view · queen bed", 
    amenities: ["Free Wi-Fi", "Espresso Machine", "Blackout Curtains", "Air Conditioning"],
    images: [
      "https://images.unsplash.com/photo-1549294413-26f195720977?auto=format&fit=crop&q=80&w=800",
      "https://images.unsplash.com/photo-1522771739844-6a9f6d5f44af?auto=format&fit=crop&q=80&w=800"
    ],
    description: "Our Cozy Urban room offers a sleek, modern design tailored for solo travelers and couples. Enjoy uninterrupted views of the city skyline through soundproof floor-to-ceiling windows, ensuring a serene escape amid the bustling metropolis.",
    userPhotos: [
      "https://images.unsplash.com/photo-1533633310920-cc9bf1e7f9b0?auto=format&fit=crop&q=80&w=300",
      "https://images.unsplash.com/photo-1533759413974-9e15f3b745ac?auto=format&fit=crop&q=80&w=300"
    ],
    badge: "💰 Best value",
    sizeSqM: 28,
    bedType: "1 Queen Bed"
  },
  { 
    id: "2", 
    name: "Panorama Suite", 
    pricePerNight: 329, 
    category: "Suite",
    capacity: 3,
    imageUrl: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&q=80&w=800",
    feature: "ocean view · king bed · terrace", 
    amenities: ["Private Terrace", "Rain Shower", "King Bed", "Ocean View", "Minibar"],
    images: [
      "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&q=80&w=800",
      "https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&q=80&w=800"
    ],
    description: "The Panorama Suite provides an opulent experience featuring expansive ocean views and premium furnishings. A spacious private terrace allows you to bask in the ocean breeze in ultimate luxury.",
    userPhotos: [
      "https://images.unsplash.com/photo-1445019980597-93fa8acb246c?auto=format&fit=crop&q=80&w=300",
      "https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?auto=format&fit=crop&q=80&w=300"
    ],
    badge: "⭐ Most booked",
    sizeSqM: 55,
    bedType: "1 King Bed"
  },
  { 
    id: "3", 
    name: "Family Loft", 
    pricePerNight: 279, 
    category: "Family",
    capacity: 4,
    imageUrl: "https://images.unsplash.com/photo-1574643156828-565516089025?auto=format&fit=crop&q=80&w=800",
    feature: "2 queen beds · living area", 
    amenities: ["Kitchenette", "Living Area", "2 Queen Beds", "Board Games", "Air Conditioning"],
    images: [
      "https://images.unsplash.com/photo-1574643156828-565516089025?auto=format&fit=crop&q=80&w=800",
      "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&q=80&w=800"
    ],
    description: "Perfect for families and small groups. The Family Loft combines practicality and comfort, featuring a cozy living area for gatherings and a well-equipped kitchenette. Enjoy quality time with board games and entertainment provided.",
    userPhotos: [
      "https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&q=80&w=300",
      "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&q=80&w=300"
    ],
    sizeSqM: 45,
    bedType: "2 Queen Beds"
  }
];

export const ADMIN_EMAIL = 'samuelajak205@gmail.com';