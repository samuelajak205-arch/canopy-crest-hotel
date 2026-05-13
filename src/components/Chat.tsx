import React, { useState, useEffect } from 'react';
import { collection, addDoc, query, where, orderBy, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { Message } from '../types';
import { ADMIN_EMAIL } from '../constants';
import { motion } from 'motion/react';
import { MessageSquare, Send } from 'lucide-react';

export const Chat = ({ targetUserId }: { targetUserId: string }) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');

  const [isSuggestion, setIsSuggestion] = useState(false);

  useEffect(() => {
    if (!user) return;
    
    const q = query(
      collection(db, 'messages'),
      where('userId', '==', targetUserId),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Message)));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'messages');
    });

    return () => unsubscribe();
  }, [targetUserId, user]);

  const sendMessage = async () => {
    if (!user || !newMessage.trim()) return;

    const isAdminEmail = user.email?.toLowerCase() === (import.meta.env.VITE_ADMIN_EMAIL || ADMIN_EMAIL).toLowerCase();

    try {
      await addDoc(collection(db, 'messages'), {
        userId: targetUserId,
        sender: isAdminEmail ? 'admin' : 'user',
        content: newMessage,
        isSuggestion: !isAdminEmail && isSuggestion,
        createdAt: serverTimestamp(),
      });
      setNewMessage('');
      if (!isAdminEmail) setIsSuggestion(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'messages');
    }
  };

  const formatTime = (timestamp: any) => {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const isAdminSenderCheck = (sender: string) => sender === 'admin';

  return (
    <div className="flex flex-col h-full min-h-[500px] overflow-hidden bg-transparent">
      <div className="flex-1 overflow-y-auto p-8 space-y-6 scrollbar-hide">
        {messages.length === 0 ? (
           <div className="h-full flex flex-col items-center justify-center text-slate-300 dark:text-slate-600 opacity-50">
             <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-3xl flex items-center justify-center mb-4 neo-shadow border border-white/10">
                <MessageSquare size={24} />
             </div>
             <p className="text-xs font-bold uppercase tracking-widest">Awaiting Communication</p>
           </div>
        ) : (
          messages.map((m: any) => {
            const isMsgAdmin = isAdminSenderCheck(m.sender);
            return (
              <motion.div 
                initial={{ opacity: 0, x: isMsgAdmin ? 20 : -20 }}
                animate={{ opacity: 1, x: 0 }}
                key={m.id} 
                className={`flex flex-col max-w-[85%] ${isMsgAdmin ? 'self-end items-end ml-auto' : 'self-start items-start mr-auto'}`}
              >
                <div 
                  className={`px-6 py-3.5 rounded-[1.8rem] shadow-sm text-sm font-medium leading-relaxed border ${
                    isMsgAdmin 
                      ? 'bg-slate-900 dark:bg-sky-600 text-white rounded-br-none border-transparent neo-shadow' 
                      : 'glass text-slate-900 dark:text-slate-100 rounded-bl-none border-white/20 neo-shadow'
                  }`}
                >
                  {m.isSuggestion && <span className="mr-2 inline-flex items-center justify-center w-5 h-5 bg-yellow-400 rounded-full text-[10px] shadow-lg">💡</span>}
                  {m.content}
                </div>
                <div className={`flex gap-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 mt-2 px-1 ${isMsgAdmin ? 'justify-end' : ''}`}>
                  <span>{isMsgAdmin ? 'Operational Admin' : 'Secure Participant'}</span>
                  <span className="opacity-40">•</span>
                  <span>{formatTime(m.createdAt)}</span>
                </div>
              </motion.div>
            );
          })
        )}
      </div>
      <div className="p-6 glass border-t border-white/20">
        {!isAdminSenderCheck(user?.email?.toLowerCase() === (import.meta.env.VITE_ADMIN_EMAIL || ADMIN_EMAIL).toLowerCase() ? 'admin' : 'user') && (
          <label className="flex items-center gap-3 mb-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest cursor-pointer group hover:text-sky-500 transition-colors">
            <input 
              type="checkbox" 
              checked={isSuggestion} 
              onChange={(e) => setIsSuggestion(e.target.checked)} 
              className="w-4 h-4 rounded-md text-sky-600 focus:ring-0 bg-white/20 border-white/20 cursor-pointer"
            />
            Tag as <span className="text-yellow-500">Suggestion</span>
          </label>
        )}
        <div className="flex gap-3">
          <input 
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
            className="flex-1 glass-input px-6 py-4 rounded-2xl text-sm outline-none focus:ring-2 ring-sky-500/20 transition-all font-medium"
            placeholder="Broadcast a message..."
          />
          <button 
            onClick={sendMessage} 
            disabled={!newMessage.trim()}
            className="w-14 h-14 bg-slate-900 dark:bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white flex items-center justify-center rounded-2xl transition-all shadow-xl active:scale-90"
          >
            <Send size={20} strokeWidth={2.5} />
          </button>
        </div>
      </div>
    </div>
  );
};
