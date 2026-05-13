/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState, useMemo, useEffect } from 'react';
import { addDoc, collection, getDocs, query, where, doc, getDoc, getDocFromServer } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './lib/firebase';
import firebaseConfig from '../firebase-applet-config.json';
import { ROOMS, HOTEL_INFO } from './constants';
import { Room, PriceAlert } from './types';
import { motion, AnimatePresence } from 'motion/react';
import { CalendarDays, Users, BedDouble, MapPin, Star, Utensils, Hotel, Bath, Plane, Wifi, Clock, ChevronLeft, ChevronRight, MessageCircle, Settings, ChevronDown, ConciergeBell, Tag, Copy, X, Bell, Sun, Moon } from 'lucide-react';
import { MapWithUserLocation } from './components/MapWithUserLocation';
import L from 'leaflet';
import { RoomCard } from './components/RoomCard';
import { BookingModal } from './components/BookingModal';
import { CheckoutModal } from './components/CheckoutModal';
import { useAuth } from './contexts/AuthContext';
import { Chat } from './components/Chat';
import { Admin } from './components/Admin';
import { SettingsModal } from './components/SettingsModal';
import { ADMIN_EMAIL } from './constants';

L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png'
});

export default function App() {
  const { user, loading, signIn, logout } = useAuth();
  const [selectedRoomId, setSelectedRoomId] = useState<string>("1");
  const [currentImageIndex, setCurrentImageIndex] = useState<number>(0);
  const [adults, setAdults] = useState<number>(2);
  const [children, setChildren] = useState<number>(0);
  const [checkIn, setCheckIn] = useState<string>('2026-05-20');
  const [checkOut, setCheckOut] = useState<string>('2026-05-23');
  const [view, setView] = useState<'booking' | 'admin'>('booking');
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [showCheckoutModal, setShowCheckoutModal] = useState<boolean>(false);
  const [roomToCheckout, setRoomToCheckout] = useState<Room | null>(null);
  const [isBooking, setIsBooking] = useState<boolean>(false);
  const [showMap, setShowMap] = useState<boolean>(false);
  const [showChat, setShowChat] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [roomBookings, setRoomBookings] = useState<any[]>([]);
  const [dbRooms, setDbRooms] = useState<Room[]>([]);
  const [isStaff, setIsStaff] = useState(false);
  const [hotelConfig, setHotelConfig] = useState<any>(HOTEL_INFO);
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null);

  const [showReviews, setShowReviews] = useState<boolean>(false);
  const [showServicesModal, setShowServicesModal] = useState<boolean>(false);
  const [selectedAmenity, setSelectedAmenity] = useState<any>(null);

  useEffect(() => {
    if (user) {
      console.log("Current User Info:", {
        uid: user.uid,
        email: user.email,
        emailVerified: user.emailVerified
      });
    }
  }, [user]);

  useEffect(() => {
    const fetchInitData = async () => {
      try {
        console.log("Fetching initial data for DB:", firebaseConfig.firestoreDatabaseId);
        
        // Connectivity check as per Firebase integration guidelines
        try {
          await getDocFromServer(doc(db, 'test', 'connection')).catch(e => console.log("Init connection test (expected fail):", e.message));
        } catch (e) {
          console.warn("Connection test failed", e);
        }

        // Fetch rooms and config in parallel
        const [rSnap, cSnap] = await Promise.all([
          getDocs(collection(db, 'rooms')).catch(err => {
            console.error("Rooms fetch failed with error details:", {
              code: err.code,
              message: err.message,
              path: 'rooms'
            });
            return { docs: [] } as any; 
          }),
          getDocs(collection(db, 'hotelConfig')).catch(err => {
            console.error("Config fetch failed with error details:", {
              code: err.code,
              message: err.message,
              path: 'hotelConfig'
            });
            return { empty: true, docs: [] } as any; 
          })
        ]);
        
        // Handle Rooms
        let hasInitializedConfig = false;
        if (cSnap && !cSnap.empty && cSnap.docs.length > 0) {
          hasInitializedConfig = true;
          const cData = cSnap.docs[0].data();
          setHotelConfig({
            ...HOTEL_INFO,
            name: cData.name || 'Canopy Crest',
            address: cData.address || HOTEL_INFO.address,
            categories: cData.categories || HOTEL_INFO.categories
          });
        } else {
          setHotelConfig({ ...HOTEL_INFO, name: 'Canopy Crest' });
        }

        if (rSnap && rSnap.docs && rSnap.docs.length > 0) {
          const fetchedRooms = rSnap.docs.map((doc: any) => ({ id: doc.id, ...doc.data() } as Room));
          setDbRooms(fetchedRooms);
          if (fetchedRooms.length > 0) {
            setSelectedRoomId(fetchedRooms[0].id!);
          }
        } else {
          // Only show mock data if config hasn't been set either (meaning completely new site)
          if (!hasInitializedConfig) {
            console.warn("No rooms found in firestore, using fallback data.");
            setDbRooms(ROOMS);
          } else {
             setDbRooms([]);
          }
        }
      } catch (e) {
        console.error("Initial load error handled:", e);
      }
    };
    fetchInitData();
  }, []);

  useEffect(() => {
    const checkStaffStatus = async () => {
      if (user && user.email) {
        try {
          const emailLower = user.email.toLowerCase();
          const sDoc = await getDoc(doc(db, 'staff_roles', emailLower));
          if (sDoc.exists() && sDoc.data()?.isActive) {
            setIsStaff(true);
          } else {
            setIsStaff(false);
          }
        } catch (e) {
          console.error("Staff status check error", e);
          setIsStaff(false);
        }
      } else {
        setIsStaff(false);
      }
    };
    checkStaffStatus();
  }, [user]);

  const selectedRoom = useMemo(() => dbRooms.find(r => r.id === selectedRoomId) || dbRooms[0] || ROOMS[0], [selectedRoomId, dbRooms]);

  useEffect(() => {
    setCurrentImageIndex(0);
    // Fetch bookings for selected room
    const fetchRoomBookings = async () => {
      if (!user) return;
      try {
        const adminEmail = (import.meta.env.VITE_ADMIN_EMAIL || ADMIN_EMAIL).toLowerCase();
        let q;
        if (user.email?.toLowerCase() === adminEmail) {
            q = query(collection(db, 'bookings'), where('roomId', '==', selectedRoomId));
        } else {
            // Guests can only query their own data per security rules
            q = query(collection(db, 'bookings'), where('roomId', '==', selectedRoomId), where('userId', '==', user.uid));
        }
        const snapshot = await getDocs(q);
        setRoomBookings(snapshot.docs.map(doc => doc.data()));
      } catch (error) {
        console.error("Failed to fetch room availability", error);
      }
    };
    fetchRoomBookings();
  }, [selectedRoomId]);

  const nights = useMemo(() => {
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const diffTime = end.getTime() - start.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  }, [checkIn, checkOut]);

  const hasDateOverlap = useMemo(() => {
    return roomBookings.some((b) => {
      const bIn = new Date(b.checkIn).getTime();
      const bOut = new Date(b.checkOut).getTime();
      const cIn = new Date(checkIn).getTime();
      const cOut = new Date(checkOut).getTime();
      
      return (cIn < bOut && cOut > bIn);
    });
  }, [checkIn, checkOut, roomBookings]);

  const totalPrice = nights * selectedRoom.pricePerNight;
  const isOverCapacity = (adults + children) > selectedRoom.capacity;
  const today = new Date().toISOString().split('T')[0];

  const handleDateChange = (type: 'checkIn' | 'checkOut', value: string) => {
    // Validate if the selected dates overlap with existing bookings
    const isOverlapping = roomBookings.some((b) => {
      const bIn = new Date(b.checkIn).getTime();
      const bOut = new Date(b.checkOut).getTime();
      const cIn = new Date(type === 'checkIn' ? value : checkIn).getTime();
      const cOut = new Date(type === 'checkOut' ? value : checkOut).getTime();
      
      return (cIn < bOut && cOut > bIn);
    });

    if (isOverlapping && value) {
      alert("Selected dates are not available – please choose another range.");
    }
    
    if (type === 'checkIn') setCheckIn(value);
    else setCheckOut(value);
  };

  const handlePriceAlert = async (room: Room) => {
    if (!user) {
      signIn();
      return;
    }
    
    try {
      await addDoc(collection(db, 'priceAlerts'), {
        userId: user.uid,
        userEmail: user.email || '',
        roomId: room.id,
        roomName: room.name,
        currentPrice: room.pricePerNight,
        createdAt: new Date().toISOString()
      });
      setToast({ message: `Price alert set for ${room.name}! We'll notify you if the price drops.`, type: 'success' });
      setTimeout(() => setToast(null), 4000);
    } catch (e) {
      console.error("Price alert error", e);
      setToast({ message: "Failed to set price alert.", type: 'error' });
      setTimeout(() => setToast(null), 3000);
    }
  };

  const initiateBooking = (roomToBook?: Room) => {
    const room = roomToBook || selectedRoom;
    if (!user) {
      signIn();
      return;
    }
    
    if (!nights || isNaN(nights) || nights <= 0) {
      alert("Invalid dates: Please select a valid check-in and check-out date.");
      return;
    }
    const isRoomOverCapacity = (adults + children) > room.capacity;
    if (isRoomOverCapacity) {
      alert(`Capacity exceeded: This room holds up to ${room.capacity} guests.`);
      return;
    }
    if (!user.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.email)) {
       alert("Invalid email.");
       return;
    }

    setRoomToCheckout(room);
    setShowCheckoutModal(true);
  };

  const confirmReservation = async (paymentMethod: string) => {
    if (!user || !roomToCheckout) return;

    setIsBooking(true);
    try {
      // 1. Call Backend Payment API
      const bookingData = {
        userId: user.uid,
        email: user.email || '',
        roomId: roomToCheckout.id,
        checkIn,
        checkOut,
        adults,
        children,
        totalPrice: nights * roomToCheckout.pricePerNight,
        paymentMethod,
        createdAt: new Date().toISOString()
      };

      console.log("Initiating booking with data:", bookingData);

      const response = await fetch('/api/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
           amount: bookingData.totalPrice,
           currency: 'USD',
           method: paymentMethod,
           bookingDetails: bookingData
        })
      });

      if (!response.ok) throw new Error("Payment initialization failed");
      const session = await response.json();
      console.log("Payment session created:", session);

      // If it's a card, we might normally redirect here
      // window.location.href = session.url; 
      
      // 2. Save Booking to Firestore
      await addDoc(collection(db, 'bookings'), bookingData);

      setShowCheckoutModal(false);
      setIsModalOpen(true);
      alert("Booking confirmed successfully! You can view your details in the confirmation modal.");
      setToast({ message: "Success! Your reservation has been placed.", type: 'success' });
      setTimeout(() => setToast(null), 5000);
    } catch (error) {
      console.error("Booking failed details:", error);
      setToast({ message: "Reservation failed. Please check your connection and try again.", type: 'error' });
      
      // Specifically handle permission denied or other Firestore errors
      if (error && typeof error === 'object' && 'code' in error && error.code === 'permission-denied') {
          console.error("DEBUG: Permission denied for bookings. Check rules and auth state.");
      }
      
      handleFirestoreError(error, OperationType.CREATE, 'bookings');
    } finally {
      setIsBooking(false);
    }
  };

  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return document.body.classList.contains('dark') || localStorage.getItem('theme') === 'dark';
    }
    return false;
  });

  useEffect(() => {
    if (isDarkMode) {
      document.body.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.body.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  return (
    <div className="min-h-screen bg-[#f4f6fc] dark:bg-[#0f172a] text-slate-900 dark:text-slate-100 p-4 md:p-8 font-sans transition-colors duration-300">
      <div className="max-w-7xl mx-auto">
        <header className="flex justify-between items-center mb-10 glass neo-shadow px-8 py-4 rounded-[2.5rem] sticky top-4 z-[60]">
          <div className="flex items-baseline gap-1">
            <h1 className="text-3xl font-extrabold tracking-tighter bg-linear-to-br from-sky-500 to-indigo-600 bg-clip-text text-transparent">CANOPY CREST</h1>
            <span className="text-xl font-light tracking-widest text-slate-400 dark:text-slate-500 uppercase">Hotel</span>
          </div>
          <div className="flex items-center gap-6">
            <button 
              onClick={() => setIsDarkMode(!isDarkMode)} 
              className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition text-slate-700 dark:text-slate-300"
            >
              {isDarkMode ? <Sun size={22} /> : <Moon size={22} />}
            </button>

            {!loading && (
              user ? (
                <div className="flex items-center gap-4">
                  <span className="text-sm font-medium hidden md:inline">Hello, {user.displayName}</span>
                  {(user.email === (import.meta.env.VITE_ADMIN_EMAIL || ADMIN_EMAIL) || isStaff) && (
                    <button 
                      onClick={() => setView(view === 'booking' ? 'admin' : 'booking')} 
                      className="bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-5 py-2.5 rounded-full font-bold text-sm transition-transform active:scale-95"
                    >
                      {view === 'booking' ? 'Dashboard' : 'Back to Home'}
                    </button>
                  )}
                  <button onClick={logout} className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-5 py-2.5 rounded-full font-bold text-sm hover:bg-slate-200 dark:hover:bg-slate-700 transition">Logout</button>
                </div>
              ) : (
                <button onClick={signIn} className="bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-6 py-2.5 rounded-full font-bold text-sm transition-transform active:scale-95">Sign In</button>
              )
            )}
            <button onClick={() => setIsSettingsOpen(true)} className="p-2.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition">
              <Settings size={22} className="text-slate-700 dark:text-slate-300" />
            </button>
          </div>
        </header>

        {view === 'admin' ? (
          <Admin />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-4 space-y-6">
              <motion.div 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="glass neo-shadow p-8 rounded-[2.5rem]"
              >
 <h1 
                 className="text-2xl lg:text-3xl font-bold mb-2 dark:text-white cursor-pointer hover:text-sky-600 transition flex items-center gap-2 group"
                 onClick={() => setShowServicesModal(true)}
               >
                 🏨 {hotelConfig.name} <ChevronDown className="opacity-0 group-hover:opacity-100 transition-opacity text-sky-600" size={24} />
               </h1>
               <div className="text-slate-500 dark:text-slate-400 mb-4 flex items-center gap-1 text-sm">
                 <MapPin size={16} /> {hotelConfig.address} · <button onClick={() => setShowMap(!showMap)} className="text-sky-600 dark:text-sky-400 font-medium">Show on map</button>
               </div>
               
               <div className="flex items-center gap-3 mb-4">
                 <div className="flex text-amber-500">
                   {[...Array(5)].map((_,i) => <Star key={i} size={16} fill={i < HOTEL_INFO.stars ? "currentColor" : "none"} />)}
                 </div>
                 <span className="bg-slate-900 dark:bg-sky-600 text-white px-2 py-0.5 rounded-lg font-bold">{HOTEL_INFO.rating}</span>
                 <button onClick={() => setShowReviews(true)} className="text-sm font-medium hover:underline focus:outline-none dark:text-slate-300">Very good · {HOTEL_INFO.reviewsCount} reviews</button>
               </div>

               <div className="grid grid-cols-2 gap-2 mt-6">
                 {HOTEL_INFO.amenities.map(a => (
                    <button key={a.name} title={a.description} onClick={() => setSelectedAmenity(a)} className="bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-300 p-2 rounded-lg flex items-center gap-2 text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition text-left cursor-pointer">
                      {a.icon === 'Utensils' && <Utensils size={14} />}
                      {a.icon === 'Hotel' && <Hotel size={14} />}
                      {a.icon === 'Bath' && <Bath size={14} />}
                      {a.icon === 'Plane' && <Plane size={14} />}
                      {a.icon === 'Wifi' && <Wifi size={14} />}
                      {a.icon === 'Clock' && <Clock size={14} />}
                      {a.name}
                    </button>
                 ))}
               </div>
              </motion.div>
            </div>
          
            <div className="lg:col-span-8 glass neo-shadow rounded-[2.5rem] overflow-hidden h-fit">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-8 border-b border-slate-100 dark:border-slate-800">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <CalendarDays size={14} /> Check-in
                </label>
                <input type="date" min={today} value={checkIn} onChange={(e) => handleDateChange('checkIn', e.target.value)} className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <CalendarDays size={14} /> Check-out
                </label>
                <input type="date" min={checkIn || today} value={checkOut} onChange={(e) => handleDateChange('checkOut', e.target.value)} className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <Users size={14} /> Guests
                </label>
                <div className="flex bg-slate-100 dark:bg-slate-800 rounded-xl p-1 items-center justify-between">
                  <button onClick={() => setAdults(Math.max(1, adults - 1))} className="w-8 h-8 rounded-lg bg-white dark:bg-slate-700 flex items-center justify-center font-bold dark:text-white">−</button>
                  <span className="text-sm font-medium dark:text-slate-200">{adults} A, {children} C</span>
                  <button onClick={() => setAdults(Math.min(8, adults + 1))} className="w-8 h-8 rounded-lg bg-white dark:bg-slate-700 flex items-center justify-center font-bold dark:text-white">+</button>
                </div>
              </div>
            </div>

            <div className="p-6">
              <h2 className="text-xl font-semibold flex items-center gap-2 mb-6 dark:text-white">
                <BedDouble size={20} /> Choose your sanctuary
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {dbRooms.map(room => (
                  <RoomCard 
                    key={room.id}
                    room={room}
                    isSelected={selectedRoomId === room.id}
                    onSelect={() => setSelectedRoomId(room.id!)}
                    onReserve={(user?.email?.toLowerCase() === (import.meta.env.VITE_ADMIN_EMAIL || ADMIN_EMAIL).toLowerCase() || isStaff) ? undefined : () => initiateBooking(room)}
                    onPriceAlert={() => handlePriceAlert(room)}
                    nights={nights}
                    guests={adults + children}
                    isOverlapping={selectedRoomId === room.id ? hasDateOverlap : false}
                  />
                ))}
                {dbRooms.length === 0 && (
                   <div className="col-span-1 md:col-span-3 py-16 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-[2rem]">
                      <BedDouble size={48} className="mx-auto mb-4 text-slate-300 dark:text-slate-600" />
                      <h3 className="text-xl font-bold dark:text-white">No sanctuaries available</h3>
                      <p className="text-slate-500 dark:text-slate-400 mt-2">Check back later or contact us for private arrangements.</p>
                   </div>
                )}
              </div>
              
              <div className="mt-8 p-8 bg-slate-50/50 dark:bg-slate-800/30 rounded-3xl border border-slate-100 dark:border-slate-800">
                 <div className="grid md:grid-cols-2 gap-8">
                    <div className="relative group">
                      <img src={selectedRoom.images?.[currentImageIndex] || selectedRoom.imageUrl} alt={selectedRoom.name} className="rounded-xl w-full h-64 object-cover" />
                      {selectedRoom.images && selectedRoom.images.length > 1 && (
                        <>
                          <button 
                            onClick={() => setCurrentImageIndex((prev) => (prev - 1 + (selectedRoom.images?.length || 1)) % (selectedRoom.images?.length || 1))}
                            className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/80 p-2 rounded-full opacity-0 group-hover:opacity-100 transition"
                          >
                            <ChevronLeft size={20} />
                          </button>
                          <button 
                            onClick={() => setCurrentImageIndex((prev) => (prev + 1) % (selectedRoom.images?.length || 1))}
                            className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/80 p-2 rounded-full opacity-0 group-hover:opacity-100 transition"
                          >
                            <ChevronRight size={20} />
                          </button>
                        </>
                      )}
                    </div>
                    <div>
                      <h3 className="text-xl font-bold mb-3 dark:text-white">{selectedRoom.name} - Details</h3>
                      <p className="text-slate-600 dark:text-slate-300 mb-4">{selectedRoom.description || selectedRoom.feature}</p>
                      
                      <div className="space-y-4">
                        <div>
                          <p className="font-semibold text-sm mb-2 dark:text-slate-300">Amenities:</p>
                          <ul className="grid grid-cols-2 gap-2">
                            {selectedRoom.amenities?.map(a => <li key={a} className="text-xs text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-800 p-2 rounded border border-slate-200 dark:border-slate-700 flex items-center gap-1">• {a}</li>)}
                          </ul>
                        </div>
                        
                        {roomBookings.length > 0 && (
                          <div className="bg-white dark:bg-red-900/20 p-3 rounded-lg border border-red-100 dark:border-red-900/30">
                            <p className="font-semibold text-sm text-red-800 dark:text-red-400 mb-1">Unavailable Dates:</p>
                            <div className="flex flex-wrap gap-2 text-xs text-red-600 dark:text-red-300">
                                {roomBookings.map((b, i) => (
                                  <span key={i} className="bg-red-50 dark:bg-red-900/40 px-2 py-1 rounded">
                                    {b.checkIn} to {b.checkOut}
                                  </span>
                                ))}
                            </div>
                          </div>
                        )}
                        
                        {selectedRoom.userPhotos && selectedRoom.userPhotos.length > 0 && (
                           <div>
                             <p className="font-semibold text-sm mb-2 dark:text-slate-300">Guest Photos:</p>
                             <div className="flex gap-2 overflow-x-auto pb-2">
                               {selectedRoom.userPhotos.map((photo, i) => (
                                  <img key={i} src={photo} alt="Guest uploaded" className="w-24 h-24 object-cover rounded-lg flex-shrink-0 border border-slate-200 dark:border-slate-700" />
                               ))}
                             </div>
                           </div>
                        )}
                      </div>
                    </div>
                 </div>
                 
                 {user?.email?.toLowerCase() !== (import.meta.env.VITE_ADMIN_EMAIL || ADMIN_EMAIL).toLowerCase() && (
                   <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between">
                     <div>
                       <div className="text-xs text-slate-500 dark:text-slate-400 uppercase">Total stay</div>
                       <div className="text-3xl font-extrabold dark:text-white">${totalPrice}</div>
                       <div className="text-xs text-slate-500 dark:text-slate-400">{nights} nights</div>
                     </div>
                     <button 
                       onClick={() => initiateBooking(selectedRoom)}
                       disabled={isOverCapacity || isBooking || nights <= 0 || hasDateOverlap}
                       className={`px-8 py-3 rounded-full text-white font-semibold transition ${isOverCapacity || isBooking || nights <= 0 || hasDateOverlap ? 'bg-slate-300 dark:bg-slate-700 text-slate-500 dark:text-slate-400 cursor-not-allowed' : 'bg-slate-900 dark:bg-sky-600 hover:bg-slate-800 dark:hover:bg-sky-500'}`}
                     >
                       {isBooking ? 'Processing...' : 'Reserve Experience'}
                     </button>
                   </div>
                 )}
              </div>
            </div>
          </div>
        </div>
        )}
      </div>

      <CheckoutModal 
        isOpen={showCheckoutModal}
        onClose={() => setShowCheckoutModal(false)}
        onConfirm={confirmReservation}
        room={roomToCheckout}
        nights={nights}
        guests={adults + children}
        checkIn={checkIn}
        checkOut={checkOut}
        isBooking={isBooking}
      />

      <BookingModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Booking Confirmed"
        details={`${selectedRoom.name} <br/> ${nights} nights for ${adults + children} guests.`}
      />

      {showReviews && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl relative">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
              <h2 className="text-xl font-bold flex items-center gap-2 dark:text-white">Guest Reviews</h2>
              <button 
                onClick={() => setShowReviews(false)}
                className="text-slate-400 hover:text-slate-800 dark:hover:text-white bg-white dark:bg-slate-800 p-1 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition"
              >
                ✕
              </button>
            </div>
            <div className="p-6 max-h-[60vh] overflow-y-auto space-y-6">
              {[
                { name: "Sarah Jenkins", date: "May 2026", rating: 5, comment: "Absolutely wonderful stay! The staff went above and beyond." },
                { name: "Michael Chen", date: "April 2026", rating: 4, comment: "Great location and very clean. Breakfast could have more variety." },
                { name: "Emma Thompson", date: "March 2026", rating: 5, comment: "The panorama suite was breathtaking. Would definitely return." }
              ].map((review, i) => (
                <div key={i} className="border-b border-slate-100 dark:border-slate-800 pb-4 last:border-0 last:pb-0">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <div className="font-semibold dark:text-white">{review.name}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{review.date}</div>
                    </div>
                    <div className="flex text-amber-500">
                      {[...Array(5)].map((_,starId) => <Star key={starId} size={12} fill={starId < review.rating ? "currentColor" : "none"} />)}
                    </div>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300">{review.comment}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {showMap && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl relative">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
              <h2 className="text-lg font-bold flex items-center gap-2 dark:text-white"><MapPin size={18} /> Location</h2>
              <button 
                onClick={() => setShowMap(false)}
                className="text-slate-400 hover:text-slate-800 dark:hover:text-white bg-white dark:bg-slate-800 p-1 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition"
              >
                ✕
              </button>
            </div>
            <div className="h-96 w-full relative z-0">
              <MapWithUserLocation />
            </div>
          </div>
        </div>
      )}

      {showChat && user && (
        <div className="fixed bottom-24 right-8 z-50 w-80 shadow-2xl rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700">
          <Chat targetUserId={user.uid} />
        </div>
      )}
      <button 
        onClick={() => setShowChat(!showChat)} 
        className="fixed bottom-8 right-8 z-40 bg-sky-600 text-white p-4 rounded-full shadow-lg hover:bg-sky-700 hover:scale-105 transition-all flex items-center justify-center transform"
      >
        <MessageCircle size={24} />
      </button>

      {showServicesModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl relative my-8">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
              <h2 className="text-xl font-bold flex items-center gap-2 dark:text-white"><ConciergeBell size={20} /> Today's Menu & Services</h2>
              <button 
                onClick={() => setShowServicesModal(false)}
                className="text-slate-400 hover:text-slate-800 dark:hover:text-white bg-white dark:bg-slate-800 p-1.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-6">
              <div className="space-y-4 mb-8">
                {[
                  { name: "Buffet Breakfast", price: "$15 per person", desc: "7am–10am, includes local & continental" },
                  { name: "Lunch Special", price: "$22", desc: "Grilled fish / chicken with rice" },
                  { name: "Dinner Buffet", price: "$30", desc: "Live cooking station, dessert bar" },
                  { name: "Spa Massage", price: "$45", desc: "30 min full body massage" },
                  { name: "Airport Shuttle", price: "$25 one way", desc: "Private car, meet & greet" }
                ].map((s, i) => (
                  <div key={i} className="flex justify-between items-start pb-4 border-b border-slate-100 dark:border-slate-800 last:border-0 last:pb-0">
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-white">{s.name}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{s.desc}</div>
                    </div>
                    <div className="font-semibold text-sky-600 dark:text-sky-400">{s.price}</div>
                  </div>
                ))}
              </div>
              
              <div className="bg-slate-50 dark:bg-slate-800/50 p-5 rounded-2xl border border-slate-100 dark:border-slate-700">
                <h4 className="font-bold flex items-center gap-2 text-slate-900 dark:text-white mb-4">✈️ Airport Pickup Request</h4>
                <div className="space-y-3">
                  <input type="text" placeholder="Flight number..." className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
                  <input type="datetime-local" className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
                  <button 
                    onClick={() => { alert("Pickup requested! We will confirm shortly."); setShowServicesModal(false); }}
                    className="w-full bg-slate-900 dark:bg-sky-600 hover:bg-slate-800 dark:hover:bg-sky-500 text-white p-3 rounded-xl font-semibold transition"
                  >
                    Request Pickup
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedAmenity && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl relative">
            <div className="p-6 text-center">
              <div className="w-16 h-16 bg-sky-50 dark:bg-sky-900/30 text-sky-600 dark:text-sky-400 flex items-center justify-center rounded-2xl mx-auto mb-4">
                {selectedAmenity.icon === 'Utensils' && <Utensils size={32} />}
                {selectedAmenity.icon === 'Hotel' && <Hotel size={32} />}
                {selectedAmenity.icon === 'Bath' && <Bath size={32} />}
                {selectedAmenity.icon === 'Plane' && <Plane size={32} />}
                {selectedAmenity.icon === 'Wifi' && <Wifi size={32} />}
                {selectedAmenity.icon === 'Clock' && <Clock size={32} />}
              </div>
              <h3 className="text-xl font-bold mb-2 dark:text-white">{selectedAmenity.name}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 mb-6">{selectedAmenity.description}</p>
              
              <button 
                onClick={() => setSelectedAmenity(null)}
                className="w-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white p-3 rounded-xl font-semibold transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div 
            initial={{ opacity: 0, y: 50, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 20, x: '-50%' }}
            className={`fixed bottom-10 left-1/2 z-[100] px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border ${
              toast.type === 'success' ? 'bg-sky-600 border-sky-500 text-white' : 'bg-rose-600 border-rose-500 text-white'
            }`}
          >
            {toast.type === 'success' ? <Bell size={18} /> : <X size={18} />}
            <span className="font-medium">{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}


