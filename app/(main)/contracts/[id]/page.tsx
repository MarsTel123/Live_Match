'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useRouter, useParams } from 'next/navigation';
import { useAppStore } from '../../../store';
import { 
  ArrowLeft, FileText, Users, Home, Calendar, 
  DollarSign, Shield, Clock, CreditCard, PawPrint,
  Cigarette, Car, Sofa, Plug, Droplets, FileCheck,
  Key, Bell, AlertTriangle, CheckCircle, Send,
  XCircle, Edit, Trash2, Download, Eye
} from 'lucide-react';
import type { LeaseContract } from '../../../types';

const statusConfig = {
  draft: { label: 'Draft', icon: FileText, color: 'text-slate-400', bg: 'bg-slate-600/20' },
  pending_signature: { label: 'Pending Signature', icon: Send, color: 'text-amber-400', bg: 'bg-amber-600/20' },
  signed: { label: 'Signed', icon: CheckCircle, color: 'text-emerald-400', bg: 'bg-emerald-600/20' },
  active: { label: 'Active', icon: CheckCircle, color: 'text-purple-400', bg: 'bg-purple-600/20' },
  expired: { label: 'Expired', icon: XCircle, color: 'text-red-400', bg: 'bg-red-600/20' },
};

export default function ContractDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { leaseContracts, deleteLeaseContract, updateLeaseContract } = useAppStore();
  const [contract, setContract] = useState<LeaseContract | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    const found = leaseContracts.find(c => c.id === params.id);
    if (found) {
      setContract(found);
    } else {
      router.push('/contracts');
    }
  }, [params.id, leaseContracts, router]);

  if (!contract) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
      </div>
    );
  }

  const status = statusConfig[contract.status];
  const StatusIcon = status.icon;

  const handleDelete = () => {
    deleteLeaseContract(contract.id);
    router.push('/contracts');
  };

  const handleDownload = async () => {
    if (!contract) return;
    setIsDownloading(true);
    try {
      const response = await fetch('/api/contracts/generate-docx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(contract),
      });
      if (!response.ok) throw new Error('Failed to generate document');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Lease-Agreement-${contract.propertyAddress?.replace(/[^a-zA-Z0-9]/g, '-') || 'Contract'}.docx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading contract:', error);
      alert('Failed to download contract. Please try again.');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleStatusChange = (newStatus: LeaseContract['status']) => {
    updateLeaseContract(contract.id, { status: newStatus });
    setContract({ ...contract, status: newStatus });
  };

  const Section = ({ title, icon: Icon, children }: { title: string; icon: React.ElementType; children: React.ReactNode }) => (
    <div className="bg-dark-800/50 border border-dark-700 rounded-xl p-4 mb-4">
      <div className="flex items-center gap-2 mb-3">
        <Icon size={18} className="text-purple-400" />
        <h3 className="font-semibold text-slate-100">{title}</h3>
      </div>
      <div className="space-y-2 text-sm">{children}</div>
    </div>
  );

  const Field = ({ label, value }: { label: string; value: string | number | boolean | undefined }) => {
    if (value === undefined || value === '') return null;
    const displayValue = typeof value === 'boolean' ? (value ? 'Yes' : 'No') : value;
    return (
      <div className="flex justify-between">
        <span className="text-slate-400">{label}</span>
        <span className="text-slate-100">{displayValue}</span>
      </div>
    );
  };

  return (
    <div className="min-h-screen px-4 py-6 pb-32">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() => router.push('/contracts')}
          className="w-10 h-10 rounded-full hover:bg-dark-700 flex items-center justify-center transition-colors"
        >
          <ArrowLeft size={20} className="text-slate-200" />
        </button>
        <div className="flex-1">
          <h1 
            className="text-xl font-bold text-slate-100 truncate"
            style={{ fontFamily: 'var(--font-bricolage)' }}
          >
            Contract Details
          </h1>
        </div>
      </div>

      {/* Status Card */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className={`${status.bg} border border-dark-700 rounded-xl p-4 mb-6`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <StatusIcon className={status.color} size={24} />
            <div>
              <p className={`font-semibold ${status.color}`}>{status.label}</p>
              <p className="text-xs text-slate-400">
                Created {new Date(contract.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>
          {contract.status === 'draft' && (
            <select
              value={contract.status}
              onChange={(e) => handleStatusChange(e.target.value as LeaseContract['status'])}
              className="bg-dark-700 border border-dark-600 rounded-lg px-3 py-1.5 text-sm text-slate-100"
            >
              <option value="draft">Draft</option>
              <option value="pending_signature">Send for Signature</option>
              <option value="signed">Mark as Signed</option>
              <option value="active">Mark as Active</option>
            </select>
          )}
        </div>
      </motion.div>

      {/* Property Info */}
      <Section title="Property" icon={Home}>
        <Field label="Address" value={contract.propertyAddress} />
        <Field label="Type" value={contract.residenceType} />
        <Field label="Bedrooms" value={contract.bedrooms} />
        <Field label="Bathrooms" value={contract.bathrooms} />
      </Section>

      {/* Parties */}
      <Section title="Parties" icon={Users}>
        <Field label="Landlord" value={contract.landlordName} />
        <Field label="Landlord Address" value={contract.landlordMailingAddress} />
        <div className="pt-2 border-t border-dark-600 mt-2">
          <p className="text-slate-400 mb-1">Tenant(s):</p>
          {contract.tenantNames.map((name, i) => (
            <p key={i} className="text-slate-100">{name}</p>
          ))}
        </div>
        {contract.additionalOccupants.length > 0 && (
          <div className="pt-2 border-t border-dark-600 mt-2">
            <p className="text-slate-400 mb-1">Additional Occupants:</p>
            {contract.additionalOccupants.map((name, i) => (
              <p key={i} className="text-slate-100">{name}</p>
            ))}
          </div>
        )}
      </Section>

      {/* Lease Term */}
      <Section title="Lease Term" icon={Calendar}>
        <Field label="Start Date" value={contract.leaseStartDate} />
        <Field label="End Date" value={contract.leaseEndDate} />
      </Section>

      {/* Rent */}
      <Section title="Rent" icon={DollarSign}>
        <Field label="Monthly Rent" value={`$${contract.monthlyRent}`} />
        <Field label="Due Day" value={`${contract.rentDueDay}${contract.rentDueDay === 1 ? 'st' : contract.rentDueDay === 2 ? 'nd' : contract.rentDueDay === 3 ? 'rd' : 'th'} of month`} />
      </Section>

      {/* Security Deposit */}
      {contract.hasSecurityDeposit && (
        <Section title="Security Deposit" icon={Shield}>
          <Field label="Amount" value={`$${contract.securityDepositAmount}`} />
          <Field label="Return Within" value={`${contract.depositReturnDays} days`} />
        </Section>
      )}

      {/* Late Fee */}
      {contract.hasLateFee && (
        <Section title="Late Fee" icon={Clock}>
          <Field label="Type" value={contract.lateFeeType === 'fixed' ? 'Fixed Amount' : 'Interest Rate'} />
          {contract.lateFeeType === 'fixed' && (
            <>
              <Field label="Amount" value={`$${contract.lateFeeFixedAmount}`} />
              <Field label="Per" value={contract.lateFeeFixedPer} />
            </>
          )}
          {contract.lateFeeType === 'interest' && (
            <Field label="Annual Rate" value={`${contract.lateFeeInterestRate}%`} />
          )}
        </Section>
      )}

      {/* Payment Methods */}
      <Section title="Payment Methods" icon={CreditCard}>
        <div className="flex flex-wrap gap-2">
          {contract.paymentMethods.map((method) => (
            <span key={method} className="tag tag-purple text-xs capitalize">
              {method.replace('_', ' ')}
            </span>
          ))}
        </div>
      </Section>

      {/* Pets */}
      <Section title="Pets" icon={PawPrint}>
        <Field label="Pets Allowed" value={contract.petsAllowed} />
        {contract.petsAllowed && (
          <>
            <Field label="Max Pets" value={contract.petCount} />
            <Field label="Pet Types" value={contract.petTypes} />
            <Field label="Max Weight" value={contract.petMaxWeight ? `${contract.petMaxWeight} lbs` : undefined} />
            <Field label="Pet Deposit" value={contract.petDeposit ? `$${contract.petDeposit}` : undefined} />
            <Field label="Refundable" value={contract.petDepositRefundable} />
          </>
        )}
      </Section>

      {/* Policies */}
      <Section title="Policies" icon={FileCheck}>
        <Field label="Smoking Allowed" value={contract.smokingAllowed} />
        <Field label="Parking Provided" value={contract.parkingProvided} />
        {contract.parkingProvided && (
          <Field label="Parking Spaces" value={contract.parkingSpaces} />
        )}
        <Field label="Furnished" value={contract.isFurnished} />
        <Field label="Subletting" value={contract.sublettingPolicy === 'with_consent' ? 'With Consent' : 'Not Allowed'} />
      </Section>

      {/* Insurance */}
      <Section title="Requirements" icon={Shield}>
        <Field label="Renters Insurance Required" value={contract.requiresRentersInsurance} />
        {contract.requiresRentersInsurance && (
          <Field label="Min Coverage" value={`$${contract.minCoverageAmount}`} />
        )}
        <Field label="Move-in Inspection" value={contract.requiresMoveInInspection} />
      </Section>

      {/* California Disclosures */}
      <Section title="California Disclosures" icon={AlertTriangle}>
        <Field label="AB 1482 Exempt" value={contract.ab1482Exempt} />
        <Field label="Bed Bug Acknowledgment" value={contract.bedBugAcknowledgment} />
        <Field label="Built Before 1978" value={contract.builtBefore1978} />
        <Field label="Mold Treatment History" value={contract.previouslyTreatedForMold} />
      </Section>

      {/* Additional Terms */}
      {contract.additionalTerms && (
        <Section title="Additional Terms" icon={FileText}>
          <p className="text-slate-300 whitespace-pre-wrap">{contract.additionalTerms}</p>
        </Section>
      )}

      {/* Actions */}
      <div className="fixed bottom-20 left-0 right-0 px-4 py-4 bg-dark-950/90 backdrop-blur-lg border-t border-dark-800">
        <div className="flex flex-col gap-3">
          <div className="flex gap-3">
            <button
              onClick={() => router.push(`/contracts/${contract.id}/preview`)}
              className="btn btn-secondary flex-1 py-3"
            >
              <Eye size={18} />
              Preview
            </button>
            <button
              onClick={handleDownload}
              disabled={isDownloading}
              className="btn btn-primary flex-1 py-3"
            >
              {isDownloading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Generating...
                </span>
              ) : (
                <>
                  <Download size={18} />
                  Download
                </>
              )}
            </button>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => router.push(`/contracts/create?edit=${contract.id}`)}
              className="btn btn-secondary flex-1"
            >
              <Edit size={18} />
              Edit
            </button>
            {showDeleteConfirm ? (
              <>
                <button
                  onClick={handleDelete}
                  className="btn bg-red-600/20 text-red-400 border border-red-500/30 flex-1"
                >
                  Confirm Delete
                </button>
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="btn bg-red-600/10 text-red-400 border border-red-500/20 hover:bg-red-600/20"
              >
                <Trash2 size={18} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
