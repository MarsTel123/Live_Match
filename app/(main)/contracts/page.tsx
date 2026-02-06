'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useAppStore } from '../../store';
import { 
  Plus, FileText, Clock, CheckCircle, 
  Send, XCircle, ChevronRight, Trash2
} from 'lucide-react';
import type { LeaseContract } from '../../types';

const statusConfig = {
  draft: { label: 'Draft', icon: FileText, color: 'text-slate-400', bg: 'bg-slate-600/20' },
  pending_signature: { label: 'Pending Signature', icon: Send, color: 'text-amber-400', bg: 'bg-amber-600/20' },
  signed: { label: 'Signed', icon: CheckCircle, color: 'text-emerald-400', bg: 'bg-emerald-600/20' },
  active: { label: 'Active', icon: CheckCircle, color: 'text-purple-400', bg: 'bg-purple-600/20' },
  expired: { label: 'Expired', icon: XCircle, color: 'text-red-400', bg: 'bg-red-600/20' },
};

export default function ContractsPage() {
  const router = useRouter();
  const { leaseContracts, deleteLeaseContract } = useAppStore();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);

  const handleDelete = (id: string) => {
    deleteLeaseContract(id);
    setShowDeleteConfirm(null);
  };

  return (
    <div className="min-h-screen px-4 py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 
          className="text-2xl font-bold text-slate-100"
          style={{ fontFamily: 'var(--font-bricolage)' }}
        >
          Contracts
        </h1>
        <button
          onClick={() => router.push('/contracts/create')}
          className="btn btn-primary"
        >
          <Plus size={18} />
          New Contract
        </button>
      </div>

      {/* Contracts List */}
      {leaseContracts.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center py-16"
        >
          <div className="w-20 h-20 rounded-full bg-purple-600/20 border border-purple-500/30 flex items-center justify-center mx-auto mb-4">
            <FileText className="text-purple-400" size={32} />
          </div>
          <h2 className="text-xl font-semibold text-slate-100 mb-2">No contracts yet</h2>
          <p className="text-slate-400 mb-6">
            Create your first lease contract to get started
          </p>
          <button
            onClick={() => router.push('/contracts/create')}
            className="btn btn-primary"
          >
            <Plus size={18} />
            Create Contract
          </button>
        </motion.div>
      ) : (
        <div className="space-y-3">
          {leaseContracts.map((contract, index) => {
            const status = statusConfig[contract.status];
            const StatusIcon = status.icon;
            
            return (
              <motion.div
                key={contract.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="bg-dark-800/50 border border-dark-700 rounded-2xl p-4 hover:border-dark-600 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${status.bg}`}>
                    <StatusIcon className={status.color} size={24} />
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-slate-100 truncate">
                      {contract.propertyAddress}
                    </h3>
                    <p className="text-sm text-slate-400 truncate">
                      {contract.tenantNames.length > 0 
                        ? contract.tenantNames.join(', ') 
                        : 'No tenants assigned'}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`text-xs ${status.color}`}>
                        {status.label}
                      </span>
                      <span className="text-xs text-slate-500">•</span>
                      <span className="text-xs text-slate-500">
                        ${contract.monthlyRent}/mo
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {showDeleteConfirm === contract.id ? (
                      <>
                        <button
                          onClick={() => handleDelete(contract.id)}
                          className="btn bg-red-600/20 text-red-400 border border-red-500/30 hover:bg-red-600/30 text-sm px-3 py-1.5"
                        >
                          Delete
                        </button>
                        <button
                          onClick={() => setShowDeleteConfirm(null)}
                          className="btn btn-secondary text-sm px-3 py-1.5"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => setShowDeleteConfirm(contract.id)}
                          className="w-10 h-10 rounded-full hover:bg-dark-700 flex items-center justify-center transition-colors"
                        >
                          <Trash2 size={18} className="text-slate-500 hover:text-red-400" />
                        </button>
                        <button
                          onClick={() => router.push(`/contracts/${contract.id}`)}
                          className="w-10 h-10 rounded-full hover:bg-dark-700 flex items-center justify-center transition-colors"
                        >
                          <ChevronRight size={20} className="text-slate-400" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
