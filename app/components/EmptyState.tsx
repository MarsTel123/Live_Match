'use client';

import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: {
    label: string;
    href?: string;
    onClick?: () => void;
  };
}

export default function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  const router = useRouter();

  const handleAction = () => {
    if (action?.onClick) {
      action.onClick();
    } else if (action?.href) {
      router.push(action.href);
    }
  };

  return (
    <motion.div
      className="flex flex-col items-center justify-center text-center px-6 py-16"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
    >
      <motion.div
        className="w-20 h-20 rounded-full bg-dark-700 border border-dark-600 flex items-center justify-center mb-4 text-slate-500"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 400, delay: 0.3 }}
      >
        {icon}
      </motion.div>
      <h3 
        className="text-xl font-bold text-slate-100 mb-2"
        style={{ fontFamily: 'var(--font-bricolage)' }}
      >
        {title}
      </h3>
      <p className="text-slate-400 max-w-xs mb-6">
        {description}
      </p>
      {action && (
        <button onClick={handleAction} className="btn btn-primary">
          {action.label}
        </button>
      )}
    </motion.div>
  );
}
