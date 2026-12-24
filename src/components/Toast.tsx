import { AnimatePresence, motion } from 'framer-motion'
import { Check } from 'lucide-react'

export type ToastMessage = {
  id: number
  message: string
}

export function Toast({ toast }: { toast: ToastMessage | null }) {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          className="toast-notice"
          key={toast.id}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
        >
          <Check size={14} /> {toast.message}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
