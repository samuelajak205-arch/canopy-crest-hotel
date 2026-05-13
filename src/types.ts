export interface Room {
  id?: string;
  name: string;
  pricePerNight: number;
  category: string;
  capacity: number;
  imageUrl: string;
  description: string;
  amenities: string[];
  images: string[];
  sizeSqM: number;
  bedType: string;
  feature?: string;
  userPhotos?: string[];
  badge?: string;
}

export interface HotelConfig {
  id?: string;
  name: string;
  address: string;
  coordinates: { lat: number; lng: number };
  categories: string[];
  description: string;
}

export interface Booking {
  id?: string;
  userId: string;
  email: string;
  roomId: number;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  totalPrice: number;
  createdAt: string;
}

export interface HotelImage {
  id?: string;
  url: string;
  altText: string;
}

export interface Feedback {
  id?: string;
  userId: string;
  userName: string;
  comment: string;
  reply?: string;
  createdAt: string;
}

export interface Message {
  id?: string;
  userId: string;
  sender: 'admin' | 'user';
  content: string;
  createdAt: string;
}

export interface PriceAlert {
  id?: string;
  userId: string;
  userEmail: string;
  roomId: string;
  roomName: string;
  currentPrice: number;
  targetPrice?: number;
  createdAt: string;
}
