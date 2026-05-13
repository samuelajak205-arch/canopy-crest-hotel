import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CreditCard, Wallet, CalendarCheck, X } from 'lucide-react';
import { Room } from '../types';

interface CheckoutModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: (paymentMethod: string) => void;
    room: Room | null;
    nights: number;
    guests: number;
    checkIn: string;
    checkOut: string;
    isBooking: boolean;
}

export const CheckoutModal = ({ isOpen, onClose, onConfirm, room, nights, guests, checkIn, checkOut, isBooking }: CheckoutModalProps) => {
    const [step, setStep] = useState<1 | 2>(1);
    const [paymentMethod, setPaymentMethod] = useState<'card' | 'mobile_money' | 'onsite' | null>(null);
    const [phoneNumber, setPhoneNumber] = useState<string>('');

    if (!room) return null;

    const totalPrice = nights * room.pricePerNight;

    const handleConfirm = () => {
        if (!paymentMethod) return;
        if (paymentMethod === 'mobile_money' && !phoneNumber) {
            alert('Please enter your mobile money phone number.');
            return;
        }
        onConfirm(paymentMethod === 'mobile_money' ? `mobile_money:${phoneNumber}` : paymentMethod);
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                    <motion.div
                        initial={{ scale: 0.95, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.95, opacity: 0 }}
                        className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md overflow-hidden relative"
                    >
                        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
                            <h2 className="text-xl font-bold dark:text-white">Complete Reservation</h2>
                            <button onClick={onClose} className="p-1.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition">
                                <X size={20} className="text-slate-500" />
                            </button>
                        </div>
                        
                        <div className="p-6">
                            {step === 1 ? (
                                <div className="space-y-6">
                                    <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-2xl space-y-3">
                                        <h3 className="font-semibold text-lg dark:text-white">{room.name}</h3>
                                        <div className="flex justify-between text-sm text-slate-600 dark:text-slate-300">
                                            <span>Check-in:</span>
                                            <span className="font-medium">{checkIn}</span>
                                        </div>
                                        <div className="flex justify-between text-sm text-slate-600 dark:text-slate-300">
                                            <span>Check-out:</span>
                                            <span className="font-medium">{checkOut}</span>
                                        </div>
                                        <div className="flex justify-between text-sm text-slate-600 dark:text-slate-300">
                                            <span>Duration:</span>
                                            <span className="font-medium">{nights} nights</span>
                                        </div>
                                        <div className="flex justify-between text-sm text-slate-600 dark:text-slate-300">
                                            <span>Guests:</span>
                                            <span className="font-medium">{guests}</span>
                                        </div>
                                        <div className="pt-3 border-t border-slate-200 dark:border-slate-700 flex justify-between font-bold text-lg dark:text-white">
                                            <span>Total:</span>
                                            <span>${totalPrice}</span>
                                        </div>
                                    </div>
                                    <button 
                                        onClick={() => setStep(2)}
                                        className="w-full bg-slate-900 dark:bg-sky-600 hover:bg-slate-800 dark:hover:bg-sky-500 text-white py-3 rounded-xl font-semibold transition"
                                    >
                                        Proceed to Payment
                                    </button>
                                </div>
                            ) : (
                                <div className="space-y-6">
                                    <h3 className="font-semibold text-slate-900 dark:text-white">Select Payment Method</h3>
                                    <div className="space-y-3">
                                        <button 
                                            onClick={() => setPaymentMethod('card')}
                                            className={`w-full flex items-center gap-3 p-4 rounded-xl border-2 transition ${paymentMethod === 'card' ? 'border-sky-500 bg-sky-50 dark:bg-sky-900/20' : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'}`}
                                        >
                                            <CreditCard className={paymentMethod === 'card' ? 'text-sky-500' : 'text-slate-400'} />
                                            <span className={`font-medium ${paymentMethod === 'card' ? 'text-sky-700 dark:text-sky-300' : 'text-slate-600 dark:text-slate-300'}`}>Pay Now (Credit Card)</span>
                                        </button>

                                        <button 
                                            onClick={() => setPaymentMethod('mobile_money')}
                                            className={`w-full flex items-center gap-3 p-4 rounded-xl border-2 transition ${paymentMethod === 'mobile_money' ? 'border-sky-500 bg-sky-50 dark:bg-sky-900/20' : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'}`}
                                        >
                                            <div className="w-6 h-6 flex items-center justify-center bg-amber-400 rounded-full text-[10px] font-bold text-slate-900">M</div>
                                            <span className={`font-medium ${paymentMethod === 'mobile_money' ? 'text-sky-700 dark:text-sky-300' : 'text-slate-600 dark:text-slate-300'}`}>Mobile Money (MTN/Airtel)</span>
                                        </button>

                                        {paymentMethod === 'mobile_money' && (
                                            <motion.div 
                                                initial={{ opacity: 0, height: 0 }}
                                                animate={{ opacity: 1, height: 'auto' }}
                                                className="px-2 space-y-3"
                                            >
                                                <div className="p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 rounded-xl text-xs text-amber-800 dark:text-amber-400">
                                                    <p className="font-bold mb-1">Payment Instructions:</p>
                                                    <p>Send mobile money to: <span className="font-mono font-black select-all">+256756407586</span></p>
                                                    <p className="mt-1 opacity-80 italic">Enter your transaction reference or phone number below for verification.</p>
                                                </div>
                                                <input 
                                                    type="tel"
                                                    placeholder="Your phone number (verification)"
                                                    value={phoneNumber}
                                                    onChange={(e) => setPhoneNumber(e.target.value)}
                                                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white focus:ring-2 focus:ring-sky-500 outline-none"
                                                />
                                            </motion.div>
                                        )}
                                        
                                        <button 
                                            onClick={() => setPaymentMethod('onsite')}
                                            className={`w-full flex items-center gap-3 p-4 rounded-xl border-2 transition ${paymentMethod === 'onsite' ? 'border-sky-500 bg-sky-50 dark:bg-sky-900/20' : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'}`}
                                        >
                                            <Wallet className={paymentMethod === 'onsite' ? 'text-sky-500' : 'text-slate-400'} />
                                            <div className="text-left">
                                                <span className={`block font-medium ${paymentMethod === 'onsite' ? 'text-sky-700 dark:text-sky-300' : 'text-slate-600 dark:text-slate-300'}`}>Verify On-Site / Manual Pay</span>
                                                {paymentMethod === 'onsite' && <span className="text-[10px] text-slate-500 dark:text-slate-400">Pay at front desk or via +256756407586</span>}
                                            </div>
                                        </button>
                                    </div>
                                    
                                    <button 
                                        onClick={handleConfirm}
                                        disabled={!paymentMethod || isBooking}
                                        className="w-full bg-slate-900 dark:bg-sky-600 hover:bg-slate-800 dark:hover:bg-sky-500 disabled:bg-slate-300 disabled:dark:bg-slate-700 text-white py-3 rounded-xl font-semibold transition flex items-center justify-center gap-2"
                                    >
                                        <CalendarCheck size={18} />
                                        {isBooking ? 'Confirming...' : 'Confirm Reservation'}
                                    </button>
                                    
                                    <button 
                                        onClick={() => setStep(1)}
                                        className="w-full text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 font-medium"
                                    >
                                        ← Back to Summary
                                    </button>
                                </div>
                            )}
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};
