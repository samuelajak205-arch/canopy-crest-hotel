import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2 } from 'lucide-react';

interface BookingModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    details: string;
}

export const BookingModal = ({ isOpen, onClose, title, details }: BookingModalProps) => (
  <AnimatePresence>
    {isOpen && (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 z-50"
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="bg-white dark:bg-slate-900 rounded-3xl p-8 max-w-sm w-full text-center"
        >
          <CheckCircle2 size={48} className="text-green-500 mx-auto mb-4" />
          <h3 className="text-2xl font-bold mb-2 dark:text-white">{title}</h3>
          <p className="text-slate-600 dark:text-slate-300 mb-6 font-medium" dangerouslySetInnerHTML={{ __html: details }} />
          <button onClick={onClose} className="bg-sky-50 dark:bg-sky-900/40 text-sky-700 dark:text-sky-300 px-6 py-2 rounded-full font-semibold hover:bg-sky-100 dark:hover:bg-sky-900/60 transition">Continue Exploring</button>
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);
