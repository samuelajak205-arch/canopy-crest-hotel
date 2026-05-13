import React, { useEffect, useState, useMemo } from 'react';
import { collection, getDocs, addDoc, onSnapshot, query, orderBy, limit, doc, updateDoc, deleteDoc, setDoc, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { Booking, Room, PriceAlert } from '../types';
import { ADMIN_EMAIL } from '../constants';
import { Chat } from './Chat';
import { motion, AnimatePresence } from 'motion/react';
import { Download, CalendarIcon, Sun, Moon, Bell, Users, Shield, ShieldOff, MapPin, Tag, Info, List, Image as ImageIcon, MessageCircle, Maximize, MessageSquare, X, Star } from 'lucide-react';

interface StaffMember {
  id: string;
  email: string;
  role: string;
  isActive: boolean;
}

export const Admin = () => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [hotelConfig, setHotelConfig] = useState<{address: string, categories: string[], lat: number, lng: number, name?: string}>({ 
    address: 'Mabira Forest, Jinja Road', 
    categories: ['Standard', 'Suite', 'Family', 'Luxe'], 
    lat: 0.3833, 
    lng: 32.9667,
    name: 'Canopy Crest'
  });
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [view, setView] = useState<'bookings' | 'rooms' | 'messages' | 'staff' | 'settings' | 'alerts' | 'reviews'>('bookings');
  const [loading, setLoading] = useState(true);
  const [isStaff, setIsStaff] = useState(false);
  const [feedbacks, setFeedbacks] = useState<any[]>([]);
  
  // Notifications & Staff
  const [unreadCount, setUnreadCount] = useState(0);
  const [showToast, setShowToast] = useState<{message: string, id: number, type?: 'booking' | 'message' | 'alert'} | null>(null);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffRole, setNewStaffRole] = useState('front_desk');
  const [errorStatus, setErrorStatus] = useState<string | null>(null);
  
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  const [newRoom, setNewRoom] = useState<Room>({ 
    name: '', 
    pricePerNight: 0, 
    category: '', 
    capacity: 1, 
    imageUrl: '',
    description: '',
    amenities: [],
    images: [],
    sizeSqM: 30,
    bedType: 'King'
  });
  const [amenityInput, setAmenityInput] = useState('');
  const [imageInput, setImageInput] = useState('');

  // Load Staff & Permissions
  const fetchStaff = async () => {
    try {
      const snap = await getDocs(collection(db, 'staff_roles'));
      const staffList = snap.docs.map(d => ({ id: d.id, ...d.data() } as StaffMember));
      setStaff(staffList);
      
      const currentUserStaff = staffList.find(s => s.id === user?.email && s.isActive);
      if (currentUserStaff) {
        setIsStaff(true);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchHotelConfig = async () => {
    try {
      const snap = await getDocs(collection(db, 'hotelConfig'));
      if (!snap.empty) {
        const data = snap.docs[0].data();
        setHotelConfig({
          address: data.address || '',
          categories: data.categories || [],
          lat: data.coordinates?.lat || 0,
          lng: data.coordinates?.lng || 0,
          name: data.name || 'Canopy Crest'
        });
      }
    } catch (e) {
      console.error("Error fetching config", e);
    }
  };

  const updateHotelConfig = async () => {
    try {
      const snap = await getDocs(collection(db, 'hotelConfig'));
      const data = {
        name: hotelConfig.name || 'Canopy Crest',
        address: hotelConfig.address,
        categories: hotelConfig.categories,
        coordinates: { lat: Number(hotelConfig.lat), lng: Number(hotelConfig.lng) },
        updatedAt: new Date().toISOString()
      };
      if (snap.empty) {
        await addDoc(collection(db, 'hotelConfig'), data);
      } else {
        await updateDoc(doc(db, 'hotelConfig', snap.docs[0].id), data);
      }
      setShowToast({ message: 'Canopy Crest branding updated!', id: Date.now() });
    } catch (e) {
      console.error(e);
      handleFirestoreError(e, OperationType.UPDATE, 'hotelConfig');
    }
  };

  const addStaff = async () => {
    if (!newStaffEmail) return;
    try {
      const emailLower = newStaffEmail.toLowerCase();
      await setDoc(doc(db, 'staff_roles', emailLower), { email: emailLower, role: newStaffRole, isActive: true });
      setNewStaffEmail('');
      fetchStaff();
    } catch (e) {
      console.error(e);
    }
  };

  const revokeStaff = async (id: string, active: boolean) => {
    try {
      await updateDoc(doc(db, 'staff_roles', id), { isActive: !active });
      fetchStaff();
    } catch (e) {
      console.error(e);
    }
  };

  const updateStaffRole = async (id: string, role: string) => {
    try {
      await updateDoc(doc(db, 'staff_roles', id), { role });
      fetchStaff();
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    const adminEmail = import.meta.env.VITE_ADMIN_EMAIL || ADMIN_EMAIL;
    if (user?.email?.toLowerCase() === adminEmail.toLowerCase()) {
      // Listen to bookings for real-time notifications
      const qb = query(collection(db, 'bookings'), orderBy('createdAt', 'desc'));
      let initialBookingLoad = true;
      const unsubscribeBookings = onSnapshot(qb, (snapshot) => {
        snapshot.docChanges().forEach((change) => {
          if (change.type === 'added') {
            const data = change.doc.data() as Booking;
            if (!initialBookingLoad) {
               // New booking
               setUnreadCount(prev => prev + 1);
               const tId = Date.now();
               setShowToast({ message: `📅 New booking: ${data.roomId} by ${data.email}`, id: tId, type: 'booking' });
               setTimeout(() => {
                 setShowToast(current => current?.id === tId ? null : current);
               }, 7000);
            }
          }
        });
        
        // Update total bookings
        const allBookings = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking));
        setBookings(allBookings);
        initialBookingLoad = false;
      }, (e) => {
        console.error("Error listening to bookings", e);
        if (e.code === 'permission-denied') setErrorStatus("You don't have permission to access bookings.");
      });

      // Listen to messages for real-time notifications
      const qm = query(collection(db, 'messages'), orderBy('createdAt', 'desc'), limit(1));
      let initialMessageLoad = true;
      const unsubscribeMessages = onSnapshot(qm, (snapshot) => {
        snapshot.docChanges().forEach((change) => {
          if (change.type === 'added') {
            const data = change.doc.data();
            // notify if from guest
            if (!initialMessageLoad && data.sender === 'user') {
               // Only show toast if we are NOT already looking at this user's chat
               if (view !== 'messages' || selectedUserId !== data.userId) {
                 setUnreadCount(prev => prev + 1);
                 const tId = Date.now();
                 setShowToast({ message: `💬 New message from ${data.userId.substring(0,8)}...`, id: tId, type: 'message' });
                 setTimeout(() => {
                   setShowToast(current => current?.id === tId ? null : current);
                 }, 7000);
               }
            }
          }
        });
        initialMessageLoad = false;
      }, (e) => {
        console.error("Error listening to messages", e);
      });

      return () => {
        unsubscribeBookings();
        unsubscribeMessages();
      };
    }
  }, [user]);

  useEffect(() => {
    const fetchData = async () => {
        const adminEmail = (import.meta.env.VITE_ADMIN_EMAIL || ADMIN_EMAIL).toLowerCase();
        const isOfficialAdmin = user?.email?.toLowerCase() === adminEmail;
        
        // Either admin or established staff
        if (isOfficialAdmin || isStaff) {
          try {
            console.log("Admin/Staff verified, fetching administrative data...");
            const results = await Promise.allSettled([
              getDocs(collection(db, 'bookings')),
              getDocs(collection(db, 'rooms')),
              getDocs(collection(db, 'staff_roles')),
              getDocs(collection(db, 'hotelConfig')),
              getDocs(collection(db, 'priceAlerts')),
              getDocs(collection(db, 'feedback'))
            ]);

            results.forEach((res, i) => {
              if (res.status === 'fulfilled') {
                const snap = res.value;
                if (i === 0) setBookings(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking)));
                if (i === 1) setRooms(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Room)));
                if (i === 2) setStaff(snap.docs.map(d => ({ id: d.id, ...d.data() } as StaffMember)));
                if (i === 3 && !snap.empty) {
                  const data = snap.docs[0].data();
                  setHotelConfig({
                    address: data.address || '',
                    categories: data.categories || [],
                    lat: data.coordinates?.lat || 0,
                    lng: data.coordinates?.lng || 0,
                    name: data.name || ''
                  });
                }
                if (i === 4) setAlerts(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as PriceAlert)));
                if (i === 5) setFeedbacks(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
              } else {
                console.warn(`Fetch ${i} failed:`, res.reason);
              }
            });
          } catch (error) {
            console.error("Critical admin data fetch error", error);
          } finally {
            setLoading(false);
          }
        }
    };
    fetchData();
  }, [user, isStaff]);

  const fetchAlerts = async () => {
    try {
      const snap = await getDocs(collection(db, 'priceAlerts'));
      setAlerts(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as PriceAlert)));
    } catch (e) {
      console.error("Error fetching alerts", e);
    }
  };

  const exportCSV = () => {
    const headers = ['Guest Email', 'Room ID', 'Check-In', 'Check-Out', 'Guests', 'Total($)'];
    const csvContent = [
      headers.join(','),
      ...bookings.map(b => `${b.email},${b.roomId},${b.checkIn},${b.checkOut},${b.adults + b.children},${b.totalPrice}`)
    ].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bookings-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };
  
  const [messageUsers, setMessageUsers] = useState<string[]>([]);
  
  useEffect(() => {
    const q = query(collection(db, 'messages'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const users = new Set<string>();
      snapshot.docs.forEach(doc => {
        const data = doc.data();
        if (data.userId) users.add(data.userId);
      });
      setMessageUsers(Array.from(users));
    });
    return () => unsubscribe();
  }, []);

  const uniqueUsers = useMemo(() => Array.from(new Set([...bookings.map(b => b.userId), ...messageUsers])), [bookings, messageUsers]);

  const addRoom = async () => {
    try {
      if (editingRoomId) {
        await updateDoc(doc(db, 'rooms', editingRoomId), { ...newRoom });
        setShowToast({ message: 'Room updated successfully!', id: Date.now() });
      } else {
        await addDoc(collection(db, 'rooms'), newRoom);
        setShowToast({ message: 'New room added!', id: Date.now() });
      }
      
      setEditingRoomId(null);
      setNewRoom({ 
        name: '', pricePerNight: 0, category: '', capacity: 1, imageUrl: '',
        description: '', amenities: [], images: [], sizeSqM: 30, bedType: 'King' 
      });
      const rSnap = await getDocs(collection(db, 'rooms'));
      setRooms(rSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Room)));
    } catch (error) {
      handleFirestoreError(error, editingRoomId ? OperationType.UPDATE : OperationType.CREATE, 'rooms');
    }
  };

  const deleteRoom = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this room? This will not delete historical bookings.')) return;
    try {
      await deleteDoc(doc(db, 'rooms', id));
      setRooms(prev => prev.filter(r => r.id !== id));
      setShowToast({ message: 'Room deleted.', id: Date.now() });
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `rooms/${id}`);
    }
  };

  const editRoom = (room: Room) => {
    setNewRoom({ ...room });
    setEditingRoomId(room.id || null);
    // Scroll to form if needed
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const deleteBooking = async (id: string) => {
    if (!window.confirm('Delete this booking record?')) return;
    try {
      await deleteDoc(doc(db, 'bookings', id));
      setBookings(prev => prev.filter(b => b.id !== id));
      setShowToast({ message: 'Booking removed.', id: Date.now() });
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `bookings/${id}`);
    }
  };

  const clearUserMessages = async (userId: string) => {
    if (!window.confirm(`Clear all messages for user ${userId}? This cannot be undone.`)) return;
    try {
      const q = query(collection(db, 'messages'), where('userId', '==', userId));
      const snap = await getDocs(q);
      const batchPromises = snap.docs.map(d => deleteDoc(d.ref));
      await Promise.all(batchPromises);
      setShowToast({ message: 'Conversation cleared.', id: Date.now() });
      if (selectedUserId === userId) setSelectedUserId(null);
    } catch (e) {
      console.error(e);
      handleFirestoreError(e, OperationType.DELETE, 'messages');
    }
  };

  const deleteAlert = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'priceAlerts', id));
      setAlerts(prev => prev.filter(a => a.id !== id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `priceAlerts/${id}`);
    }
  };

  const deleteFeedback = async (id: string) => {
    if (!window.confirm('Delete this review?')) return;
    try {
      await deleteDoc(doc(db, 'feedback', id));
      setFeedbacks(prev => prev.filter(f => f.id !== id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `feedback/${id}`);
    }
  };

  const deleteStaff = async (id: string) => {
    if (!window.confirm('Remove this staff member permanently?')) return;
    try {
      await deleteDoc(doc(db, 'staff_roles', id));
      setStaff(prev => prev.filter(s => s.id !== id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `staff_roles/${id}`);
    }
  };

  const adminEmails = [
    (import.meta.env.VITE_ADMIN_EMAIL || ADMIN_EMAIL).toLowerCase(),
    'samilutads28@gmail.com'
  ];
  
  const isUserAdmin = useMemo(() => {
    return user?.email && adminEmails.includes(user.email.toLowerCase());
  }, [user]);

  if (loading && !isStaff && !isUserAdmin) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[400px]">
        <div className="w-8 h-8 border-4 border-sky-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!isUserAdmin && !isStaff) {
    return <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800">
      <ShieldOff size={48} className="mx-auto mb-4 text-slate-300" />
      <h2 className="text-xl font-bold mb-2">Access Denied</h2>
      <p className="text-slate-500">You do not have permission to view this dashboard.</p>
      <p className="text-xs text-slate-400 mt-4">Current user: {user?.email}</p>
    </div>;
  }

  return (
    <div className="glass neo-shadow p-8 rounded-[2.5rem] transition-colors duration-300 relative">
        {showToast && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className={`fixed bottom-10 right-10 z-[100] px-8 py-5 rounded-[2rem] shadow-2xl flex items-center gap-4 border border-white/20 ${
              showToast.type === 'message' ? 'bg-indigo-600' : 'bg-slate-900'
            } text-white`}
          >
            <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center animate-pulse">
              {showToast.type === 'message' ? <MessageCircle size={22} className="text-white" /> : <Bell size={22} className="text-sky-400" />}
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-widest font-bold opacity-60 mb-0.5">{showToast.type || 'Notification'}</p>
              <span className="font-bold text-sm">{showToast.message}</span>
            </div>
          </motion.div>
        )}

      <div className="flex justify-between items-center mb-10 gap-6 overflow-x-auto pb-4 scrollbar-hide">
        <div className="flex gap-2 p-1.5 bg-slate-100/50 dark:bg-slate-800/50 rounded-full border border-slate-200/50 dark:border-slate-700/50">
          {['bookings', 'rooms', 'alerts', 'messages', 'staff', 'reviews', 'settings'].map(v => (
            <button 
              key={v} 
              onClick={() => setView(v as any)} 
              className={`relative px-6 py-2.5 rounded-full font-bold text-sm transition-all focus:outline-none whitespace-nowrap ${view === v ? 'bg-white dark:bg-slate-700 text-sky-600 shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
            >
              {v === 'settings' ? 'Branding' : v.charAt(0).toUpperCase() + v.slice(1)}
              {v === 'bookings' && unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white animate-pulse text-[10px] w-5 h-5 rounded-full inline-flex items-center justify-center border-2 border-white dark:border-slate-800">
                  {unreadCount}
                </span>
              )}
            </button>
          ))}
        </div>
        
        <div className="flex items-center gap-4 ml-auto">
          <div className="relative">
            <button 
              onClick={() => { setUnreadCount(0); setShowNotifDropdown(!showNotifDropdown); }}
              className="relative w-12 h-12 flex items-center justify-center bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-sky-600 transition neo-shadow"
            >
              <Bell size={22} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 rounded-full w-4 h-4 border-2 border-white dark:border-slate-900"></span>
              )}
            </button>
            <AnimatePresence>
              {showNotifDropdown && (
                <motion.div 
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute right-0 mt-4 w-80 bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl border border-slate-200 dark:border-slate-700 z-[70] overflow-hidden"
                >
                  <div className="p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
                    <h3 className="font-bold text-sm tracking-tight">Recent Activity</h3>
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {bookings.slice(0, 5).map(b => (
                      <div key={b.id} className="p-5 border-b border-slate-100 dark:border-slate-800 last:border-0 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                        <div className="text-sm font-bold truncate">Room: {b.roomId}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
                          <Users size={12} /> {b.email}
                        </div>
                      </div>
                    ))}
                    {bookings.length === 0 && (
                      <div className="p-8 text-center text-sm text-slate-400">No activity yet</div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
      
      <AnimatePresence mode="wait">
        {view === 'bookings' && (
        <motion.div 
          key="bookings"
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
          className="space-y-6"
        >
          <div className="flex justify-between items-center bg-white/50 dark:bg-slate-900/50 p-6 rounded-[2rem] border border-white/20 neo-shadow">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Recent Bookings</h2>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Real-time update</p>
            </div>
            <button onClick={exportCSV} className="flex items-center gap-2 bg-slate-900 dark:bg-sky-600 text-white px-6 py-3 rounded-2xl font-bold text-sm transition-all hover:bg-sky-600 active:scale-95 neo-shadow shadow-sky-500/10">
              <Download size={18} strokeWidth={2.5} /> Export Sheet
            </button>
          </div>

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-20 rounded-3xl bg-slate-100/50 dark:bg-slate-800/50 animate-pulse w-full border border-white/10"></div>
              ))}
            </div>
          ) : (
            <div className="bg-white/30 dark:bg-slate-900/30 rounded-[2.5rem] border border-white/20 neo-shadow overflow-hidden">
              <div className="overflow-x-auto scrollbar-hide">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/50 dark:bg-slate-800/30 text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
                      <th className="px-8 py-5">Guest</th>
                      <th className="px-8 py-5">Stay Period</th>
                      <th className="px-8 py-5">Capacity</th>
                      <th className="px-8 py-5">Total Pay</th>
                      <th className="px-8 py-5">Booking Date</th>
                      <th className="px-8 py-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.map(b => (
                      <motion.tr 
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                        key={b.id} 
                        className="group border-b border-white/10 dark:border-slate-800/50 last:border-0 hover:bg-white/40 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="px-8 py-6">
                            <div className="font-bold text-slate-900 dark:text-white">{b.email}</div>
                            <div className="text-[10px] font-bold text-sky-500 uppercase tracking-wide mt-0.5">Room ID: {b.roomId}</div>
                        </td>
                        <td className="px-8 py-6">
                            <div className="text-sm font-bold text-slate-700 dark:text-slate-200">{b.checkIn} — {b.checkOut}</div>
                        </td>
                        <td className="px-8 py-6">
                            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-100 dark:bg-slate-800 rounded-full text-[10px] font-bold text-slate-500 dark:text-slate-400">
                                <Users size={12} /> {b.adults + (b.children || 0)} Guests
                            </div>
                        </td>
                        <td className="px-8 py-6">
                            <div className="text-lg font-black text-emerald-600 dark:text-emerald-400 tracking-tight">${b.totalPrice}</div>
                        </td>
                        <td className="px-8 py-6 text-xs font-bold text-slate-400">
                            {new Date(b.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                        </td>
                        <td className="px-8 py-6 text-right">
                          <button 
                            onClick={() => deleteBooking(b.id!)}
                            className="p-2 text-rose-500 hover:bg-rose-500/10 rounded-xl transition-all"
                            title="Delete Booking Record"
                          >
                            <ShieldOff size={16} />
                          </button>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </motion.div>
        )}
        
        {view === 'rooms' && (
          <motion.div 
            key="rooms"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
          >
            <div className="glass p-8 rounded-[2.5rem] mb-10 border border-white/20 neo-shadow">
              <h2 className="font-black text-2xl tracking-tighter mb-8 flex items-center gap-3">
                <div className="w-10 h-10 bg-indigo-600 rounded-2xl flex items-center justify-center neo-shadow">
                    <ImageIcon className="text-white" size={20} />
                </div>
                {editingRoomId ? 'Modify Space' : 'Forge New Space'}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                <div className="space-y-6">
                  <div>
                      <label className="block text-[10px] font-extrabold uppercase tracking-widest text-slate-400 mb-2 ml-1">Identity & Cost</label>
                      <input placeholder="Room Name" value={newRoom.name} onChange={e => setNewRoom({...newRoom, name: e.target.value})} className="w-full glass-input p-4 outline-none focus:ring-2 ring-indigo-500/20" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <input type="number" placeholder="Price ($)" value={newRoom.pricePerNight} onChange={e => setNewRoom({...newRoom, pricePerNight: Number(e.target.value)})} className="glass-input p-4 outline-none focus:ring-2 ring-indigo-500/20" />
                    <input type="number" placeholder="Capacity" value={newRoom.capacity} onChange={e => setNewRoom({...newRoom, capacity: Number(e.target.value)})} className="glass-input p-4 outline-none focus:ring-2 ring-indigo-500/20" />
                  </div>
                  <select 
                    value={newRoom.category} 
                    onChange={e => setNewRoom({...newRoom, category: e.target.value})} 
                    className="w-full glass-input p-4 outline-none appearance-none cursor-pointer focus:ring-2 ring-indigo-500/20"
                  >
                    <option value="">Space Category</option>
                    {hotelConfig.categories.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                <div className="space-y-6">
                   <div>
                      <label className="block text-[10px] font-extrabold uppercase tracking-widest text-slate-400 mb-2 ml-1">Composition</label>
                      <textarea placeholder="Tell a story about this space..." value={newRoom.description} onChange={e => setNewRoom({...newRoom, description: e.target.value})} className="w-full glass-input p-4 outline-none h-[116px] resize-none focus:ring-2 ring-indigo-500/20" />
                   </div>
                  <div className="grid grid-cols-2 gap-4">
                    <input type="number" placeholder="Size (m²)" value={newRoom.sizeSqM} onChange={e => setNewRoom({...newRoom, sizeSqM: Number(e.target.value)})} className="glass-input p-4 outline-none focus:ring-2 ring-indigo-500/20" />
                    <input placeholder="Bed Layout" value={newRoom.bedType} onChange={e => setNewRoom({...newRoom, bedType: e.target.value})} className="glass-input p-4 outline-none focus:ring-2 ring-indigo-500/20" />
                  </div>
                </div>

                <div className="space-y-6">
                  <label className="block text-[10px] font-extrabold uppercase tracking-widest text-slate-400 mb-2 ml-1">Capabilities & Visuals</label>
                  <div className="flex gap-2">
                    <input placeholder="Add Feature..." value={amenityInput} onChange={e => setAmenityInput(e.target.value)} className="flex-1 glass-input p-4 outline-none focus:ring-2 ring-indigo-500/20" />
                    <button onClick={() => { if(amenityInput) { setNewRoom({...newRoom, amenities: [...newRoom.amenities, amenityInput]}); setAmenityInput(''); } }} className="w-14 h-14 glass flex items-center justify-center rounded-2xl neo-shadow hover:scale-110 active:scale-95 transition">+</button>
                  </div>
                  <div className="flex flex-wrap gap-2 max-h-20 overflow-y-auto scrollbar-hide py-1">
                    {newRoom.amenities.map((a, i) => <span key={i} className="text-[10px] font-bold bg-indigo-500/10 text-indigo-500 px-3 py-1 rounded-lg uppercase tracking-wide border border-indigo-500/20">{a}</span>)}
                  </div>
                  
                  <div className="flex gap-2">
                    <input placeholder="Asset URL..." value={imageInput} onChange={e => setImageInput(e.target.value)} className="flex-1 glass-input p-4 outline-none focus:ring-2 ring-indigo-500/20" />
                    <button onClick={() => { if(imageInput) { 
                      const updatedImages = [...newRoom.images, imageInput];
                      setNewRoom({...newRoom, images: updatedImages, imageUrl: newRoom.imageUrl || imageInput}); 
                      setImageInput(''); 
                    } }} className="w-14 h-14 glass flex items-center justify-center rounded-2xl neo-shadow hover:scale-110 active:scale-95 transition text-indigo-500"><ImageIcon size={18}/></button>
                  </div>
                </div>
              </div>
              <div className="mt-10 flex justify-end items-center gap-6">
                <button onClick={() => {
                  setEditingRoomId(null);
                  setNewRoom({ name:'', pricePerNight:0, category:'', capacity:1, imageUrl:'', description:'', amenities:[], images:[], sizeSqM:30, bedType:'King' });
                }} className="text-xs font-bold text-slate-400 uppercase tracking-widest hover:text-slate-600 dark:hover:text-slate-200 transition">Discard Draft</button>
                <button onClick={addRoom} className="bg-slate-900 dark:bg-sky-600 text-white rounded-2xl px-12 py-4 font-bold transition-all active:scale-95 shadow-2xl neo-shadow">
                  {editingRoomId ? 'Commit Changes' : 'Ship New Room'}
                </button>
              </div>
            </div>
            
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-80 rounded-[2.5rem] bg-slate-100/50 dark:bg-slate-800/50 animate-pulse w-full border border-white/10"></div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {rooms.map(r => (
                  <motion.div 
                    whileHover={{ y: -8, scale: 1.02 }}
                    key={r.id} 
                    className="glass overflow-hidden rounded-[2.5rem] border border-white/20 neo-shadow transition-all group"
                  >
                    <div className="relative h-48">
                        <img src={r.imageUrl} alt={r.name} className="w-full h-full object-cover group-hover:scale-110 transition duration-700" />
                        <div className="absolute top-4 right-4 px-4 py-1.5 glass rounded-full text-[10px] font-black text-indigo-600 bg-white/90 uppercase tracking-widest border border-white/50">
                            {r.category}
                        </div>
                    </div>
                    <div className="p-8">
                      <h3 className="font-bold text-xl mb-2 tracking-tight">{r.name}</h3>
                      <div className="text-2xl font-black text-slate-900 dark:text-sky-400 mb-4 tracking-tighter">${r.pricePerNight}<span className="text-[10px] uppercase font-bold text-slate-400 tracking-widest ml-1">Nightly</span></div>
                      
                      <div className="flex gap-4 pt-4 border-t border-white/10">
                        <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                            <Users size={12} strokeWidth={3} /> {r.capacity} GUESTS
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                            <Maximize size={12} strokeWidth={3} /> {r.sizeSqM} m²
                        </div>
                        <div className="ml-auto flex gap-2">
                           <button onClick={(e) => { e.stopPropagation(); editRoom(r); }} className="p-2 hover:bg-sky-500/10 text-sky-600 rounded-lg transition-colors">
                             <List size={14} />
                           </button>
                           <button onClick={(e) => { e.stopPropagation(); deleteRoom(r.id!); }} className="p-2 hover:bg-rose-500/10 text-rose-500 rounded-lg transition-colors">
                             <ShieldOff size={14} />
                           </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}
  
        {view === 'messages' && (
        <motion.div 
          key="messages"
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
          className="glass p-8 rounded-[2.5rem] border border-white/20 neo-shadow"
        >
          <div className="flex justify-between items-center mb-8">
            <h2 className="text-2xl font-black tracking-tight flex items-center gap-3">
                <div className="w-10 h-10 bg-indigo-600 rounded-2xl flex items-center justify-center neo-shadow">
                    <MessageSquare className="text-white" size={20} />
                </div>
                Signal Center
            </h2>
            {selectedUserId && (
              <button 
                onClick={() => setSelectedUserId(null)}
                className="md:hidden glass px-5 py-2.5 rounded-full text-[10px] font-black uppercase tracking-widest text-indigo-600 border border-indigo-500/20"
              >
                ← Return to List
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 min-h-[600px]">
            <div className={`md:col-span-4 glass p-6 rounded-[2rem] border border-white/20 neo-shadow flex flex-col ${selectedUserId ? 'hidden md:flex' : 'flex'}`}>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-6 ml-2">Active Channels</p>
              <div className="flex-1 overflow-y-auto scrollbar-hide space-y-3">
                {uniqueUsers.map(u => (
                    <button 
                    key={u} 
                    onClick={() => setSelectedUserId(u)} 
                    className={`block w-full text-left p-5 rounded-3xl transition-all duration-300 relative group ${selectedUserId === u ? 'bg-slate-900 dark:bg-sky-600 text-white shadow-xl translate-x-2' : 'hover:bg-white/50 dark:hover:bg-slate-800/50'}`}
                    >
                    <div className="flex justify-between items-center pr-6">
                      <div className="font-bold text-sm truncate max-w-[140px]">{u}</div>
                      <button 
                        onClick={(e) => { e.stopPropagation(); clearUserMessages(u); }}
                        className={`opacity-0 group-hover:opacity-100 p-1.5 hover:bg-rose-500/20 rounded-lg text-rose-500 transition-all ${selectedUserId === u ? 'text-white' : ''}`}
                      >
                        <X size={14} />
                      </button>
                    </div>
                    <div className={`text-[10px] font-bold uppercase tracking-wider mt-1 ${selectedUserId === u ? 'text-sky-100/60' : 'text-slate-400'}`}>
                        {selectedUserId === u ? 'Connected' : 'Tap to engage'}
                    </div>
                    {selectedUserId === u && (
                        <div className="absolute right-4 top-1/2 -translate-y-1/2 w-2 h-2 bg-sky-400 rounded-full animate-pulse shadow-[0_0_10px_#38bdf8]" />
                    )}
                    </button>
                ))}
                {uniqueUsers.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-40 text-center opacity-40">
                        <MessageSquare size={32} className="mb-2" />
                        <p className="text-xs font-bold uppercase tracking-widest">No Signals</p>
                    </div>
                )}
              </div>
            </div>
            <div className={`md:col-span-8 glass rounded-[2rem] border border-white/20 neo-shadow overflow-hidden flex flex-col ${!selectedUserId ? 'hidden md:flex' : 'flex'}`}>
              {selectedUserId ? (
                <div className="flex-1 flex flex-col h-full overflow-hidden">
                    <Chat targetUserId={selectedUserId} />
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-12">
                   <div className="w-24 h-24 bg-slate-100/50 dark:bg-slate-800/50 rounded-full flex items-center justify-center mb-6 animate-bounce">
                        <MessageCircle size={40} className="text-slate-300 dark:text-slate-600" />
                   </div>
                   <h3 className="font-bold text-xl mb-2">Initialize Communication</h3>
                   <p className="text-sm text-slate-400 max-w-xs mx-auto">Select a participant from the secure channels list to begin messaging.</p>
                </div>
              )}
            </div>
          </div>
        </motion.div>
        )}

        {view === 'staff' && (
        <motion.div 
          key="staff"
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
          className="space-y-6"
        >
          <div className="flex flex-col md:flex-row justify-between items-center bg-white/50 dark:bg-slate-900/50 p-6 rounded-[2rem] border border-white/20 neo-shadow gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <Shield size={22} className="text-indigo-500" /> Crew Management
              </h2>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Personnel access control</p>
            </div>
            <div className="flex glass p-1.5 rounded-2xl border border-white/20 gap-2">
               <input 
                 type="email" 
                 placeholder="Staff Email..." 
                 value={newStaffEmail} 
                 onChange={(e) => setNewStaffEmail(e.target.value)} 
                 className="bg-transparent px-4 py-2 outline-none text-sm min-w-[180px] font-medium"
               />
               <select 
                 value={newStaffRole} 
                 onChange={(e) => setNewStaffRole(e.target.value)}
                 className="bg-white/50 dark:bg-slate-800/50 border-none outline-none rounded-xl px-4 text-[10px] font-bold uppercase tracking-widest cursor-pointer"
               >
                 <option value="front_desk">Front Desk</option>
                 <option value="housekeeping">Housekeeping</option>
                 <option value="manager">Manager</option>
                 <option value="admin">Admin</option>
               </select>
               <button onClick={addStaff} className="bg-slate-900 dark:bg-indigo-600 text-white px-6 py-2 rounded-xl text-xs font-bold uppercase tracking-widest transition hover:bg-sky-600 active:scale-95 shadow-lg shadow-indigo-500/10">
                 Invite
               </button>
            </div>
          </div>

          <div className="bg-white/30 dark:bg-slate-900/30 rounded-[2.5rem] border border-white/20 neo-shadow overflow-hidden">
            <div className="overflow-x-auto scrollbar-hide">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 dark:bg-slate-800/30 text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
                    <th className="px-8 py-5">Personnel</th>
                    <th className="px-8 py-5">Specialization</th>
                    <th className="px-8 py-5">Clearance</th>
                    <th className="px-8 py-5 text-right">Administrative</th>
                  </tr>
                </thead>
                <tbody>
                  {staff.map(s => (
                    <tr key={s.id} className="border-b border-white/10 dark:border-slate-800/50 last:border-0 hover:bg-white/40 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-8 py-6 font-bold">{s.email}</td>
                      <td className="px-8 py-6">
                         <select 
                           disabled={!s.isActive}
                           value={s.role} 
                           onChange={(e) => updateStaffRole(s.id, e.target.value)}
                           className={`bg-white/50 dark:bg-slate-800/50 border border-white/20 rounded-xl px-4 py-2 text-[10px] font-bold uppercase tracking-widest outline-none cursor-pointer focus:ring-2 focus:ring-sky-500 transition-all ${!s.isActive && 'opacity-50 cursor-not-allowed'}`}
                         >
                           <option value="front_desk">Front Desk</option>
                           <option value="housekeeping">Housekeeping</option>
                           <option value="manager">Manager</option>
                           <option value="admin">Admin</option>
                         </select>
                      </td>
                      <td className="px-8 py-6">
                        {s.isActive ? (
                          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> Active
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-rose-500/10 text-rose-500 border border-rose-500/20">
                            <ShieldOff size={10} /> Suspended
                          </div>
                        )}
                      </td>
                      <td className="px-8 py-6 text-right">
                         <div className="flex justify-end gap-2">
                           <button 
                             onClick={() => revokeStaff(s.id, s.isActive)}
                             className={`text-[10px] font-black uppercase tracking-widest px-5 py-2.5 rounded-xl transition-all active:scale-95 ${s.isActive ? 'text-rose-500 bg-rose-500/10 hover:bg-rose-500/20' : 'text-emerald-500 bg-emerald-500/10 hover:bg-emerald-500/20'}`}
                           >
                             {s.isActive ? 'Revoke' : 'Restore'}
                           </button>
                           <button 
                             onClick={() => deleteStaff(s.id)}
                             className="bg-rose-500 text-white p-2.5 rounded-xl hover:bg-rose-600 transition shadow-lg shadow-rose-500/20"
                             title="Delete Permanently"
                           >
                             <ShieldOff size={14} />
                           </button>
                         </div>
                      </td>
                    </tr>
                  ))}
                  {staff.length === 0 && (
                    <tr>
                      <td colSpan={4} className="p-12 text-center text-slate-400">
                        <Users size={40} className="mx-auto mb-4 opacity-20" />
                        <p className="text-xs font-bold uppercase tracking-widest">No Personnel Deployed</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </motion.div>
        )}
        {view === 'alerts' && (
          <motion.div 
            key="alerts"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <div className="bg-white/50 dark:bg-slate-900/50 p-8 rounded-[2.5rem] border border-white/20 neo-shadow">
              <h2 className="text-2xl font-black tracking-tight flex items-center gap-3">
                <div className="w-10 h-10 bg-indigo-600 rounded-2xl flex items-center justify-center neo-shadow">
                    <Bell className="text-white" size={20} />
                </div>
                Market Sentinels
              </h2>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Real-time market surveillance</p>
            </div>
            
            <div className="bg-white/30 dark:bg-slate-900/30 rounded-[2.5rem] border border-white/20 neo-shadow overflow-hidden">
              <div className="overflow-x-auto scrollbar-hide">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/50 dark:bg-slate-800/30 text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
                      <th className="px-8 py-5">Watcher</th>
                      <th className="px-8 py-5">Target Room</th>
                      <th className="px-8 py-5">Trigger Point</th>
                      <th className="px-8 py-5 text-right">Deployment Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {alerts.map(a => (
                      <tr key={a.id} className="border-b border-white/10 dark:border-slate-800/50 last:border-0 hover:bg-white/40 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="px-8 py-6 font-bold">{a.userEmail}</td>
                        <td className="px-8 py-6">
                            <span className="text-[10px] font-black uppercase tracking-widest bg-sky-500/10 text-sky-600 px-3 py-1.5 rounded-lg border border-sky-500/20">{a.roomName}</span>
                        </td>
                        <td className="px-8 py-6">
                            <div className="text-lg font-black text-slate-900 dark:text-sky-400 tracking-tight">Below ${a.currentPrice}</div>
                        </td>
                        <td className="px-8 py-6 text-right">
                           <div className="flex flex-col items-end gap-1">
                             <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                               {new Date(a.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                             </span>
                             <button onClick={() => deleteAlert(a.id!)} className="text-[10px] font-bold text-rose-500 hover:underline">Dismiss</button>
                           </div>
                        </td>
                      </tr>
                    ))}
                    {alerts.length === 0 && (
                      <tr>
                        <td colSpan={4} className="p-16 text-center text-slate-400">
                            <Bell size={40} className="mx-auto mb-4 opacity-10" />
                            <p className="text-xs font-bold uppercase tracking-widest">No Active Watchers</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {view === 'reviews' && (
          <motion.div 
            key="reviews"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <div className="bg-white/50 dark:bg-slate-900/50 p-8 rounded-[2.5rem] border border-white/20 neo-shadow">
              <h2 className="text-2xl font-black tracking-tight flex items-center gap-3">
                <div className="w-10 h-10 bg-indigo-600 rounded-2xl flex items-center justify-center neo-shadow">
                    <Star className="text-white" size={20} />
                </div>
                Guest Voices
              </h2>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Review moderation portal</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {feedbacks.map(f => (
                <div key={f.id} className="glass p-6 rounded-[2rem] border border-white/20 neo-shadow relative group">
                   <div className="flex justify-between mb-4">
                      <div className="font-bold text-slate-900 dark:text-white">{f.userName}</div>
                      <div className="text-[10px] text-slate-400 uppercase font-bold">{new Date(f.createdAt).toLocaleDateString()}</div>
                   </div>
                   <p className="text-sm text-slate-600 dark:text-slate-300 italic mb-6">"{f.comment}"</p>
                   <div className="flex justify-between items-center">
                      <button onClick={() => deleteFeedback(f.id)} className="text-rose-500 text-[10px] font-bold uppercase tracking-widest hover:underline opacity-0 group-hover:opacity-100 transition-opacity">Delete Permanently</button>
                      <button className="text-sky-600 text-[10px] font-bold uppercase tracking-widest hover:underline">Reply to guest</button>
                   </div>
                </div>
              ))}
              {feedbacks.length === 0 && (
                <div className="col-span-full py-20 text-center glass rounded-[2.5rem] opacity-40">
                   <Star size={48} className="mx-auto mb-4" />
                   <p className="font-bold uppercase tracking-widest text-sm">No feedback received via app yet</p>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {view === 'settings' && (
          <motion.div 
            key="settings"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            className="space-y-8"
          >
            <div className="glass p-10 rounded-[3rem] border border-white/20 neo-shadow">
               <h2 className="text-3xl font-black mb-10 tracking-tighter flex items-center gap-4">
                  <div className="w-14 h-14 bg-rose-500 rounded-[1.5rem] flex items-center justify-center neo-shadow">
                    <MapPin className="text-white" size={28} />
                  </div>
                  Core Identity
               </h2>
               
               <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                  <div className="space-y-8">
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3 ml-2">Broadcast Station</label>
                      <input 
                        value={hotelConfig.address} 
                        onChange={e => setHotelConfig({...hotelConfig, address: e.target.value})}
                        className="w-full glass-input p-5 rounded-2xl outline-none focus:ring-2 ring-rose-500/20 transition-all font-bold"
                        placeholder="Establishment Address..."
                      />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-6">
                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3 ml-2">Latitude</label>
                        <input 
                          type="number"
                          value={hotelConfig.lat} 
                          onChange={e => setHotelConfig({...hotelConfig, lat: Number(e.target.value)})}
                          className="w-full glass-input p-4 rounded-xl outline-none focus:ring-2 ring-rose-500/20 font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3 ml-2">Longitude</label>
                        <input 
                          type="number"
                          value={hotelConfig.lng} 
                          onChange={e => setHotelConfig({...hotelConfig, lng: Number(e.target.value)})}
                          className="w-full glass-input p-4 rounded-xl outline-none focus:ring-2 ring-rose-500/20 font-bold"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-8">
                    <div>
                        <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3 ml-2">Service Categories</label>
                        <div className="flex gap-2 mb-4">
                            <input 
                                placeholder="Define New Category..." 
                                id="catInput"
                                className="flex-1 glass-input p-4 rounded-xl outline-none focus:ring-2 ring-indigo-500/20 font-bold" 
                            />
                            <button 
                                onClick={() => {
                                    const input = document.getElementById('catInput') as HTMLInputElement;
                                    if(input.value) {
                                        setHotelConfig({...hotelConfig, categories: [...hotelConfig.categories, input.value]});
                                        input.value = '';
                                    }
                                }}
                                className="w-14 h-14 glass flex items-center justify-center rounded-2xl neo-shadow hover:scale-110 transition text-indigo-500"
                            >+</button>
                        </div>
                        <div className="flex flex-wrap gap-3">
                            {hotelConfig.categories.map((c, i) => (
                                <div key={i} className="group relative">
                                    <span className="inline-block px-5 py-2.5 glass rounded-2xl text-[10px] font-black uppercase tracking-widest text-indigo-600 border border-indigo-500/20 neo-shadow">
                                        {c}
                                    </span>
                                    <button 
                                        onClick={() => setHotelConfig({...hotelConfig, categories: hotelConfig.categories.filter((_, idx) => idx !== i)})}
                                        className="absolute -top-2 -right-2 w-5 h-5 bg-rose-500 text-white rounded-full flex items-center justify-center text-[10px] opacity-0 group-hover:opacity-100 transition-all shadow-lg"
                                    >×</button>
                                </div>
                            ))}
                        </div>
                    </div>
                  </div>
               </div>

               <div className="mt-12 pt-10 border-t border-white/10 flex justify-end">
                  <button 
                    onClick={updateHotelConfig} 
                    className="bg-slate-900 dark:bg-rose-500 text-white rounded-[2rem] px-16 py-5 font-black text-sm uppercase tracking-widest transition-all active:scale-95 shadow-2xl neo-shadow"
                  >
                    Sync Branding
                  </button>
               </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
