import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Room } from '../types';
import { Heart, Maximize, User, Users, CheckCircle, AlertCircle, Info, X, ChevronLeft, ChevronRight, Bell } from 'lucide-react';

interface RoomCardProps {
  room: Room;
  isSelected: boolean;
  onSelect: () => void;
  onReserve?: () => void;
  onPriceAlert?: () => void;
  nights?: number;
  guests?: number;
  isOverlapping?: boolean;
  key?: React.Key;
}

export const RoomCard = ({ room, isSelected, onSelect, onReserve, onPriceAlert, nights = 0, guests = 2, isOverlapping = false }: RoomCardProps) => {
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [isAlertSet, setIsAlertSet] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [currentGalleryIdx, setCurrentGalleryIdx] = useState(0);
  
  useEffect(() => {
    const saved = localStorage.getItem(`wishlist_${room.id}`);
    if (saved) setIsWishlisted(true);
  }, [room.id]);

  const toggleWishlist = (e: React.MouseEvent) => {
    e.stopPropagation();
    const newState = !isWishlisted;
    setIsWishlisted(newState);
    if (newState) {
      localStorage.setItem(`wishlist_${room.id}`, 'true');
    } else {
      localStorage.removeItem(`wishlist_${room.id}`);
    }
  };

  const isOverCapacity = guests > room.capacity;
  const totalPrice = nights * room.pricePerNight * quantity;

  return (
    <>
      <motion.div
        whileHover={{ y: -8, scale: 1.01 }}
        onClick={onSelect}
        className={`relative flex flex-col p-5 rounded-[2rem] border-2 cursor-pointer transition-all duration-300 glass ${
          isSelected ? 'border-sky-500 shadow-2xl shadow-sky-100 dark:shadow-indigo-900/40 ring-4 ring-sky-50 dark:ring-sky-900/20' : 'border-transparent neo-shadow hover:border-sky-200 dark:hover:border-slate-700'
        }`}
      >
        {room.badge && (
          <div className="absolute top-8 left-8 z-10 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm px-4 py-1.5 rounded-full text-[10px] font-extrabold uppercase tracking-widest text-sky-600 dark:text-sky-400 shadow-sm border border-white/50 dark:border-white/10">
            {room.badge}
          </div>
        )}

        <button 
          onClick={toggleWishlist}
          className="absolute top-8 right-8 z-10 p-2.5 bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl text-rose-500 hover:bg-white dark:hover:bg-slate-700 hover:scale-110 transition shadow-sm border border-white/50"
        >
          <Heart size={18} className={isWishlisted ? "fill-current" : ""} />
        </button>

        {onPriceAlert && (
          <button 
            onClick={(e) => { e.stopPropagation(); setIsAlertSet(!isAlertSet); onPriceAlert(); }}
            className={`absolute top-8 right-20 z-10 p-2.5 backdrop-blur-sm rounded-2xl transition shadow-sm border ${isAlertSet ? 'bg-sky-500 text-white border-sky-400' : 'bg-white/80 text-slate-400 hover:bg-white hover:text-sky-500 border-white/50'}`}
            title="Notify me of price drops"
          >
            <Bell size={18} className={isAlertSet ? "fill-current" : ""} />
          </button>
        )}

        <div className="relative h-56 w-full rounded-3xl overflow-hidden mb-6 group">
          <div className="absolute inset-0 bg-black/5 group-hover:bg-black/0 transition-colors z-[1]" />
          <motion.img 
            whileHover={{ scale: 1.08 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            src={room.imageUrl} 
            alt={room.name} 
            className="w-full h-full object-cover"
          />
        </div>

        <div className="flex-1 flex flex-col">
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">{room.category}</p>
              <h3 className="font-bold text-xl text-slate-900 dark:text-white leading-tight">{room.name}</h3>
            </div>
            <div className="text-right">
              <div className="font-extrabold text-2xl text-slate-900 dark:text-sky-400 tracking-tight">${room.pricePerNight}</div>
              <div className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase">Per night</div>
            </div>
          </div>
          
          <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2 mb-6 leading-relaxed">
            {room.description.split('.')[0]}.
          </p>

          <div className="flex flex-wrap items-center gap-3 mb-6 mt-auto">
            <div className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-full ${isOverCapacity ? 'bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'}`}>
              <User size={12} strokeWidth={3} />
              <span>{room.capacity} GUESTS</span>
            </div>
            
            <div className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-full ${isOverlapping ? 'bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400' : 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400'}`}>
               {isOverlapping ? <><AlertCircle size={12} strokeWidth={3}/> SOLD OUT</> : <><CheckCircle size={12} strokeWidth={3}/> AVAILABLE</>}
            </div>
            
            <button 
              onClick={(e) => { e.stopPropagation(); setShowDetails(true); }}
              className="ml-auto text-xs font-semibold text-sky-600 hover:text-sky-700 flex items-center gap-1"
            >
              <Info size={14} /> <span className="hidden sm:inline">Details</span>
            </button>
          </div>

          <div className="flex items-center justify-between pt-6 border-t border-slate-100 dark:border-slate-800/50">
             <div className="flex items-center bg-slate-50 dark:bg-slate-800/50 rounded-full p-1 border border-slate-100 dark:border-slate-800">
               <button 
                 onClick={(e) => { e.stopPropagation(); setQuantity(Math.max(1, quantity - 1)); }}
                 className="w-8 h-8 flex items-center justify-center rounded-full bg-white dark:bg-slate-700 shadow-sm text-slate-600 dark:text-slate-300 disabled:opacity-50 hover:bg-slate-50 transition"
                 disabled={quantity <= 1}
               >-</button>
               <span className="w-8 text-center text-xs font-bold dark:text-white">{quantity}</span>
               <button 
                 onClick={(e) => { e.stopPropagation(); setQuantity(Math.min(5, quantity + 1)); }}
                 className="w-8 h-8 flex items-center justify-center rounded-full bg-white dark:bg-slate-700 shadow-sm text-slate-600 dark:text-slate-300 disabled:opacity-50 hover:bg-slate-50 transition"
                 disabled={quantity >= 5}
               >+</button>
             </div>
             
             {onReserve && (
               <button 
                 onClick={(e) => { e.stopPropagation(); onReserve(); }}
                 disabled={isOverCapacity || isOverlapping}
                 className={`group px-6 py-3 rounded-2xl font-bold text-sm transition-all duration-300 ${
                   isOverCapacity || isOverlapping 
                     ? 'bg-slate-100 dark:bg-slate-800 text-slate-300 dark:text-slate-600 cursor-not-allowed' 
                     : 'bg-slate-900 dark:bg-sky-600 text-white hover:bg-sky-700 dark:hover:bg-indigo-600 active:scale-95 shadow-lg shadow-slate-200 dark:shadow-indigo-900/20'
                 }`}
               >
                 Reserve
               </button>
             )}
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {showDetails && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl w-full max-w-3xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col md:flex-row"
            >
              <div className="w-full md:w-1/2 relative bg-slate-900 h-64 md:h-auto">
                <img 
                  src={room.images?.[currentGalleryIdx] || room.imageUrl} 
                  alt={room.name} 
                  className="w-full h-full object-cover opacity-90"
                />
                
                {room.images && room.images.length > 1 && (
                  <>
                    <button 
                      onClick={(e) => { e.stopPropagation(); setCurrentGalleryIdx((prev) => (prev - 1 + room.images!.length) % room.images!.length); }}
                      className="absolute left-4 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-white/20 hover:bg-white/40 backdrop-blur text-white rounded-full transition"
                    >
                      <ChevronLeft size={20} />
                    </button>
                    <button 
                      onClick={(e) => { e.stopPropagation(); setCurrentGalleryIdx((prev) => (prev + 1) % room.images!.length); }}
                      className="absolute right-4 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-white/20 hover:bg-white/40 backdrop-blur text-white rounded-full transition"
                    >
                      <ChevronRight size={20} />
                    </button>
                    
                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5">
                      {room.images.map((_, i) => (
                        <div key={i} className={`h-1.5 rounded-full transition-all ${i === currentGalleryIdx ? 'w-4 bg-white' : 'w-1.5 bg-white/50'}`} />
                      ))}
                    </div>
                  </>
                )}
                
                <button 
                  onClick={() => setShowDetails(false)}
                  className="absolute top-4 left-4 w-8 h-8 flex items-center justify-center bg-black/40 hover:bg-black/60 text-white rounded-full md:hidden transition"
                >
                  <X size={16} />
                </button>
              </div>
              
              <div className="w-full md:w-1/2 p-6 md:p-8 flex flex-col overflow-y-auto bg-white dark:bg-slate-900 border-l border-slate-100 dark:border-slate-800">
                <div className="flex justify-between items-start mb-4 relative">
                  <div>
                    <div className="text-sky-600 dark:text-sky-400 text-sm font-bold uppercase tracking-wider mb-1 mt-6 md:mt-0">Premium Room</div>
                    <h2 className="text-2xl font-bold dark:text-white">{room.name}</h2>
                  </div>
                  <button 
                    onClick={() => setShowDetails(false)}
                    className="hidden md:flex text-slate-400 hover:text-slate-800 dark:hover:text-white bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 p-2 rounded-full transition absolute -top-4 -right-4"
                  >
                    <X size={16} />
                  </button>
                </div>
                
                <p className="text-slate-600 dark:text-slate-300 text-sm mb-6 leading-relaxed">
                  {room.description}
                </p>
                
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-700">
                    <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Size</div>
                    <div className="font-semibold text-sm flex items-center gap-1.5 dark:text-white"><Maximize size={14} className="text-sky-500"/> {room.sizeSqM || '?'} m²</div>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-700">
                    <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Capacity</div>
                    <div className="font-semibold text-sm flex items-center gap-1.5 dark:text-white"><Users size={14} className="text-sky-500"/> Up to {room.capacity}</div>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-700 col-span-2">
                    <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Bed Type</div>
                    <div className="font-semibold text-sm dark:text-white">{room.bedType || 'Standard Bed'}</div>
                  </div>
                </div>
                
                <div className="mb-8">
                  <h4 className="font-bold text-sm mb-3 dark:text-white">Room Amenities</h4>
                  <ul className="grid grid-cols-2 gap-y-2 gap-x-4">
                    {room.amenities?.map((amenity, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                        <div className="w-1.5 h-1.5 bg-sky-400 rounded-full" />
                        {amenity}
                      </li>
                    ))}
                  </ul>
                </div>
                
                <div className="mt-auto pt-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="text-2xl font-bold dark:text-white">${room.pricePerNight}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">per night / inc. taxes</div>
                  </div>
                  <button 
                    onClick={() => {
                      onSelect();
                      setShowDetails(false);
                    }}
                    className="bg-slate-900 dark:bg-sky-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-sky-600 dark:hover:bg-sky-500 transition shadow-lg shadow-slate-200 dark:shadow-sky-900/20"
                  >
                    Select Room
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
