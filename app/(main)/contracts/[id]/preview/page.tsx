'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAppStore } from '../../../../store';
import { ArrowLeft, Download } from 'lucide-react';
import type { LeaseContract } from '../../../../types';

// Helpers
const cb = (checked: boolean) => checked ? '☒' : '☐';
const fmt = (amount: number | undefined) =>
  amount !== undefined && amount !== null
    ? amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : '___________';
const fmtDate = (d: string | undefined) => {
  if (!d) return '___________';
  try {
    return new Date(d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  } catch { return d; }
};
const blank = (v: string | undefined) => v || '___________';
const ordinal = (n: number) => {
  const s = ['th','st','nd','rd'];
  const v = n % 100;
  return n + (s[(v-20)%10] || s[v] || s[0]);
};

export default function ContractPreviewPage() {
  const router = useRouter();
  const params = useParams();
  const { leaseContracts } = useAppStore();
  const [contract, setContract] = useState<LeaseContract | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    const found = leaseContracts.find(c => c.id === params.id);
    if (found) setContract(found);
    else router.push('/contracts');
  }, [params.id, leaseContracts, router]);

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
    } finally {
      setIsDownloading(false);
    }
  };

  if (!contract) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
      </div>
    );
  }

  const c = contract;
  const firstMonthRent = c.monthlyRent ?? 0;
  const secDeposit = c.hasSecurityDeposit ? (c.securityDepositAmount ?? 0) : 0;
  const earlyMoveInAmt = c.allowEarlyMoveIn ? (c.earlyMoveInProrated ?? 0) : 0;
  const prePayAmt = c.requiresPrePayment ? (c.prePaymentAmount ?? 0) : 0;
  const petDepositAmt = c.petsAllowed ? (c.petDeposit ?? 0) : 0;
  const totalDue = firstMonthRent + secDeposit + earlyMoveInAmt + prePayAmt + petDepositAmt;

  return (
    <div className="min-h-screen bg-dark-950">
      {/* Sticky header */}
      <div className="sticky top-0 z-50 bg-dark-950/95 backdrop-blur-lg border-b border-dark-800 px-4 py-3">
        <div className="flex items-center justify-between max-w-3xl mx-auto">
          <button
            onClick={() => router.push(`/contracts/${c.id}`)}
            className="flex items-center gap-2 text-slate-400 hover:text-slate-200 transition-colors"
          >
            <ArrowLeft size={20} />
            <span className="text-sm font-medium">Back</span>
          </button>
          <span className="text-sm text-slate-500">Document Preview</span>
          <button
            onClick={handleDownload}
            disabled={isDownloading}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
          >
            {isDownloading ? (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Download size={16} />
            )}
            {isDownloading ? 'Generating...' : 'Download'}
          </button>
        </div>
      </div>

      {/* Document */}
      <div className="max-w-3xl mx-auto px-4 py-8 pb-24">
        <div className="bg-white text-gray-900 rounded-lg shadow-2xl shadow-black/50 overflow-hidden">
          <div className="px-8 py-10 sm:px-12 sm:py-14 space-y-6 text-[14px] leading-relaxed" style={{ fontFamily: 'Georgia, Times New Roman, serif' }}>

            {/* Title */}
            <h1 className="text-center text-xl font-bold tracking-wide uppercase">
              California Standard Lease Agreement
            </h1>

            {/* Preamble */}
            <p>
              <strong>THE PARTIES.</strong> This Residential Lease Agreement (&ldquo;Agreement&rdquo;) is made on the undersigned date by and between:
            </p>

            {/* Section 1: Parties */}
            <div className="space-y-3">
              <div>
                <p className="font-bold underline">Landlord</p>
                <p>Landlord&apos;s Name: <span className="underline">{blank(c.landlordName)}</span></p>
                <p>Mailing Address: <span className="underline">{blank(c.landlordMailingAddress)}</span></p>
              </div>
              <div>
                <p className="font-bold underline">Tenant</p>
                <p>Tenant&apos;s Name: <span className="underline">{c.tenantNames?.filter(n => n).join(', ') || '___________'}</span></p>
                <p>Additional Occupants: <span className="underline">{c.additionalOccupants?.filter(o => o).join(', ') || 'N/A'}</span></p>
              </div>
            </div>

            <hr className="border-gray-300" />

            {/* Section 2: Property */}
            <div className="space-y-2">
              <p className="font-bold">PROPERTY.</p>
              <p>Property Address: <span className="underline">{blank(c.propertyAddress)}</span></p>
              <p>
                Residence Type:&ensp;
                {cb(c.residenceType === 'apartment')} Apartment&ensp;
                {cb(c.residenceType === 'house')} House&ensp;
                {cb(c.residenceType === 'condo')} Condo&ensp;
                {cb(c.residenceType === 'other')} Other: <span className="underline">{c.residenceType === 'other' ? blank(c.residenceTypeOther) : ''}</span>
              </p>
              <p>Bedroom(s): <span className="underline">{c.bedrooms}</span>&emsp;Bathroom(s): <span className="underline">{c.bathrooms}</span></p>
            </div>

            <hr className="border-gray-300" />

            {/* Section 3: Term */}
            <div className="space-y-2">
              <p className="font-bold">TERM.</p>
              <p>Start Date: <span className="underline">{fmtDate(c.leaseStartDate)}</span></p>
              <p>End Date: <span className="underline">{fmtDate(c.leaseEndDate)}</span></p>
            </div>

            <hr className="border-gray-300" />

            {/* Section 4: Rent */}
            <div className="space-y-2">
              <p className="font-bold">RENT.</p>
              <p>Monthly Rent: $<span className="underline">{fmt(c.monthlyRent)}</span></p>
              <p>Due Date: <span className="underline">{ordinal(c.rentDueDay)}</span> day of each month.</p>
            </div>

            <hr className="border-gray-300" />

            {/* Section 5: Security Deposit */}
            <div className="space-y-2">
              <p className="font-bold">SECURITY DEPOSIT.</p>
              <p>{cb(!c.hasSecurityDeposit)} - No Security Deposit.</p>
              <p>{cb(c.hasSecurityDeposit)} - Security Deposit.</p>
              {c.hasSecurityDeposit && (
                <div className="pl-6 space-y-1">
                  <p>Amount: $<span className="underline">{fmt(c.securityDepositAmount)}</span></p>
                  <p>Returning to Tenant: <span className="underline">{c.depositReturnDays ?? '___'}</span> days after lease termination.</p>
                </div>
              )}
            </div>

            <hr className="border-gray-300" />

            {/* Section 6: Late Fee */}
            <div className="space-y-2">
              <p className="font-bold">LATE FEE.</p>
              <p>{cb(!c.hasLateFee)} - No Late Fee.</p>
              <p>{cb(c.hasLateFee)} - Late Fee:</p>
              {c.hasLateFee && (
                <div className="pl-6 space-y-1">
                  <p>
                    {cb(c.lateFeeType === 'fixed')} - Fixed Amount. ${c.lateFeeType === 'fixed' ? <span className="underline">{fmt(c.lateFeeFixedAmount)}</span> : '___________'} for each{' '}
                    {cb(c.lateFeeType === 'fixed' && c.lateFeeFixedPer === 'occurrence')} occurrence{' '}
                    {cb(c.lateFeeType === 'fixed' && c.lateFeeFixedPer === 'day')} day rent is late.
                  </p>
                  <p>
                    {cb(c.lateFeeType === 'interest')} - Interest. <span className="underline">{c.lateFeeType === 'interest' ? `${c.lateFeeInterestRate}` : '___'}</span>% per annum.
                  </p>
                </div>
              )}
            </div>

            <hr className="border-gray-300" />

            {/* Section 7: NSF Fee */}
            <div className="space-y-2">
              <p className="font-bold">NSF FEE.</p>
              <p>{cb(!c.hasNsfFee)} - No NSF Fee.</p>
              <p>{cb(c.hasNsfFee)} - NSF Fee: ${c.hasNsfFee ? <span className="underline">{fmt(c.nsfFeeAmount)}</span> : '___________'}</p>
            </div>

            <hr className="border-gray-300" />

            {/* Section 8: Early Move-in */}
            <div className="space-y-2">
              <p className="font-bold">EARLY MOVE-IN.</p>
              <p>{cb(!c.allowEarlyMoveIn)} - No Early Move-in.</p>
              <p>{cb(c.allowEarlyMoveIn)} - Early Move-in.</p>
              {c.allowEarlyMoveIn && (
                <div className="pl-6 space-y-1">
                  <p>Date: <span className="underline">{fmtDate(c.earlyMoveInDate)}</span></p>
                  <p>Prorated Rent. $<span className="underline">{fmt(c.earlyMoveInProrated)}</span></p>
                </div>
              )}
            </div>

            <hr className="border-gray-300" />

            {/* Section 9: Pre-Payment */}
            <div className="space-y-2">
              <p className="font-bold">PRE-PAYMENT OF RENT.</p>
              <p>{cb(!c.requiresPrePayment)} - No Pre-Payment of Rent is Required.</p>
              <p>{cb(c.requiresPrePayment)} - Pre-Payment of Rent is Required.</p>
              {c.requiresPrePayment && (
                <div className="pl-6 space-y-1">
                  <p>Pre-Payment Amount: $<span className="underline">{fmt(c.prePaymentAmount)}</span></p>
                  <p>Pre-Payment Period:</p>
                  <p className="pl-4">Start Date: <span className="underline">{fmtDate(c.prePaymentStartDate)}</span></p>
                  <p className="pl-4">End Date: <span className="underline">{fmtDate(c.prePaymentEndDate)}</span></p>
                </div>
              )}
            </div>

            <hr className="border-gray-300" />

            {/* Section 10: Payment Methods */}
            <div className="space-y-2">
              <p className="font-bold">ACCEPTABLE PAYMENT METHODS.</p>
              <p className="text-[13px] text-gray-600">The Landlord accepts any of the following payment methods from the Tenant:</p>
              <div className="pl-2 space-y-1">
                <p>{cb(c.paymentMethods?.includes('ach'))} - ACH (electronic bank transfer)</p>
                <p>{cb(c.paymentMethods?.includes('cash'))} - Cash</p>
                <p>{cb(c.paymentMethods?.includes('check'))} - Check</p>
                <p>{cb(c.paymentMethods?.includes('credit_card'))} - Credit Card</p>
                <p>{cb(c.paymentMethods?.includes('paypal'))} - PayPal (e-mail is: <span className="underline">{c.paymentMethods?.includes('paypal') ? blank(c.paypalEmail) : ''}</span>)</p>
                <p>{cb(c.paymentMethods?.includes('venmo'))} - Venmo (e-mail/username is: <span className="underline">{c.paymentMethods?.includes('venmo') ? blank(c.venmoUsername) : ''}</span>)</p>
                <p>{cb(c.paymentMethods?.includes('zelle'))} - Zelle (e-mail/phone number is: <span className="underline">{c.paymentMethods?.includes('zelle') ? blank(c.zelleContact) : ''}</span>)</p>
                <p>{cb(c.paymentMethods?.includes('other'))} - Other: <span className="underline">{c.paymentMethods?.includes('other') ? blank(c.otherPaymentMethod) : ''}</span></p>
              </div>
            </div>

            <hr className="border-gray-300" />

            {/* Section 11: Pets */}
            <div className="space-y-2">
              <p className="font-bold">PETS.</p>
              <p>{cb(!c.petsAllowed)} - No Pets Allowed.</p>
              <p>{cb(c.petsAllowed)} - Pets are Allowed.</p>
              {c.petsAllowed && (
                <div className="pl-6 space-y-1">
                  <p>Number of Pets: <span className="underline">{c.petCount ?? '___'}</span></p>
                  <p>Types: <span className="underline">{blank(c.petTypes)}</span></p>
                  <p>Maximum Weight (per pet): <span className="underline">{c.petMaxWeight ?? '___'}</span> Pounds</p>
                  <p>
                    Deposit (for all pets): $<span className="underline">{fmt(c.petDeposit)}</span>{' '}
                    {cb(c.petDepositRefundable ?? false)} refundable{' '}
                    {cb(!(c.petDepositRefundable ?? true))} non-refundable
                  </p>
                </div>
              )}
            </div>

            <hr className="border-gray-300" />

            {/* Section 12: Smoking */}
            <div className="space-y-2">
              <p className="font-bold">SMOKING POLICY.</p>
              <p>{cb(!c.smokingAllowed)} - No Smoking Allowed.</p>
              <p>{cb(c.smokingAllowed)} - Smoking is Allowed.</p>
            </div>

            <hr className="border-gray-300" />

            {/* Section 13: Parking */}
            <div className="space-y-2">
              <p className="font-bold">PARKING.</p>
              <p>{cb(!c.parkingProvided)} - No Parking Provided.</p>
              <p>{cb(c.parkingProvided)} - Parking is Provided. <span className="underline">{c.parkingSpaces ?? '___'}</span> parking spaces are provided with:</p>
              {c.parkingProvided && (
                <div className="pl-6 space-y-1">
                  <p>{cb(!c.parkingFee || c.parkingFee === 0)} - No Fee.</p>
                  <p>{cb((c.parkingFee ?? 0) > 0)} - Fee (describe). <span className="underline">{blank(c.parkingFeeDescription)}</span></p>
                </div>
              )}
            </div>

            <hr className="border-gray-300" />

            {/* Section 14: Furniture */}
            <div className="space-y-2">
              <p className="font-bold">FURNITURE.</p>
              <p>{cb(!c.isFurnished)} - Property is Not Furnished.</p>
              <p>{cb(c.isFurnished)} - Property is Furnished:</p>
              {c.isFurnished && (
                <div className="pl-6 space-y-1">
                  <p>{cb(c.furnishedAreas?.includes('bathroom') ?? false)} - Bathroom(s)</p>
                  <p>{cb(c.furnishedAreas?.includes('bedroom') ?? false)} - Bedroom(s)</p>
                  <p>{cb(c.furnishedAreas?.includes('dining') ?? false)} - Dining Room</p>
                  <p>{cb(c.furnishedAreas?.includes('kitchen') ?? false)} - Kitchen</p>
                  <p>{cb(c.furnishedAreas?.includes('living') ?? false)} - Living Room</p>
                  <p>{cb(c.furnishedAreas?.includes('other') ?? false)} - Other: <span className="underline">{c.furnishedAreas?.includes('other') ? blank(c.furnishedAreasOther) : ''}</span></p>
                </div>
              )}
            </div>

            <hr className="border-gray-300" />

            {/* Section 15: Appliances */}
            <div className="space-y-2">
              <p className="font-bold">APPLIANCES.</p>
              <p>{cb(!c.hasAppliances)} - Property Has No Appliances.</p>
              <p>{cb(c.hasAppliances)} - Property Has Appliances:</p>
              {c.hasAppliances && (
                <div className="pl-6 space-y-1">
                  <p>{cb(c.appliances?.includes('ceiling_fans') ?? false)} - Ceiling Fans</p>
                  <p>{cb(c.appliances?.includes('dishwasher') ?? false)} - Dishwasher</p>
                  <p>{cb(c.appliances?.includes('dryer') ?? false)} - Dryer (for laundry)</p>
                  <p>{cb(c.appliances?.includes('disposal') ?? false)} - Garbage Disposal</p>
                  <p>{cb(c.appliances?.includes('microwave') ?? false)} - Microwave</p>
                  <p>{cb(c.appliances?.includes('refrigerator') ?? false)} - Refrigerator</p>
                  <p>{cb(c.appliances?.includes('stove_oven') ?? false)} - Stove / Oven</p>
                  <p>{cb(c.appliances?.includes('washer') ?? false)} - Washing Machine</p>
                  <p>{cb(c.appliances?.includes('water_heater') ?? false)} - Water Heater</p>
                  <p>{cb(c.appliances?.includes('other') ?? false)} - Other. <span className="underline">{c.appliances?.includes('other') ? blank(c.appliancesOther) : ''}</span></p>
                </div>
              )}
            </div>

            <hr className="border-gray-300" />

            {/* Section 16: Utilities */}
            <div className="space-y-2">
              <p className="font-bold">UTILITIES & SERVICES.</p>
              <p className="text-[13px] text-gray-600">The Landlord is responsible for:</p>
              <p>{cb(!c.landlordCoversUtilities)} - No Utilities & Services.</p>
              <p>{cb(c.landlordCoversUtilities)} - Utilities & Services:</p>
              {c.landlordCoversUtilities && (
                <div className="pl-6 space-y-1">
                  <p>{cb(c.coveredUtilities?.includes('cable') ?? false)} - Cable (TV)</p>
                  <p>{cb(c.coveredUtilities?.includes('gas_oil_propane') ?? false)} - Gas / Oil / Propane</p>
                  <p>{cb(c.coveredUtilities?.includes('electricity') ?? false)} - Electricity</p>
                  <p>{cb(c.coveredUtilities?.includes('internet') ?? false)} - Internet</p>
                  <p>{cb(c.coveredUtilities?.includes('landscaping') ?? false)} - Landscaping</p>
                  <p>{cb(c.coveredUtilities?.includes('water_sewer') ?? false)} - Water / Sewer</p>
                  <p>{cb(c.coveredUtilities?.includes('trash') ?? false)} - Trash Removal</p>
                  <p>{cb(c.coveredUtilities?.includes('other') ?? false)} - Other: <span className="underline">{c.coveredUtilities?.includes('other') ? blank(c.coveredUtilitiesOther) : ''}</span></p>
                </div>
              )}
            </div>

            <hr className="border-gray-300" />

            {/* Section 17: Renters Insurance */}
            <div className="space-y-2">
              <p className="font-bold">RENTERS INSURANCE.</p>
              <p>{cb(!c.requiresRentersInsurance)} - No Renters Insurance Requirement.</p>
              <p>
                {cb(c.requiresRentersInsurance)} - Renters Insurance is Required. $<span className="underline">{c.requiresRentersInsurance ? fmt(c.minCoverageAmount) : '___________'}</span> is the minimum limit for property damage/loss and liability coverage per occurrence.
              </p>
            </div>

            <hr className="border-gray-300" />

            {/* Section 18: Move-in Inspection */}
            <div className="space-y-2">
              <p className="font-bold">MOVE-IN INSPECTION.</p>
              <p>{cb(!c.requiresMoveInInspection)} - No Move-In Inspection.</p>
              <p>{cb(c.requiresMoveInInspection)} - Move-In Inspection is Required.</p>
            </div>

            <hr className="border-gray-300" />

            {/* Section 19: Subletting */}
            <div className="space-y-2">
              <p className="font-bold">SUBLETTING.</p>
              <p>{cb(c.sublettingPolicy === 'not_allowed')} - No Subletting Allowed.</p>
              <p>{cb(c.sublettingPolicy === 'with_consent')} - Subletting Allowed with the Landlord&apos;s Consent.</p>
            </div>

            <hr className="border-gray-300" />

            {/* Section 20: Notices */}
            <div className="space-y-2">
              <p className="font-bold">NOTICES.</p>
              <p className="text-[13px] text-gray-600">If notice is sent by either Party, it shall be sent to:</p>
              <div className="pl-2 space-y-1">
                <p className="font-semibold">Landlord.</p>
                <p>{cb(c.useLandlordAddressForNotice)} - The address mentioned in Section 1.</p>
                <p>{cb(!c.useLandlordAddressForNotice)} - <span className="underline">{!c.useLandlordAddressForNotice ? blank(c.landlordNoticeAddress) : ''}</span></p>
              </div>
              <div className="pl-2 space-y-1">
                <p className="font-semibold">Tenant.</p>
                <p>{cb(c.usePropertyAddressForTenantNotice)} - The address of the Property.</p>
                <p>{cb(!c.usePropertyAddressForTenantNotice)} - <span className="underline">{!c.usePropertyAddressForTenantNotice ? blank(c.tenantNoticeAddress) : ''}</span></p>
              </div>
            </div>

            <hr className="border-gray-300" />

            {/* Section 21: Additional Terms */}
            <div className="space-y-2">
              <p className="font-bold">ADDITIONAL TERMS & CONDITIONS.</p>
              <p className="whitespace-pre-wrap">{c.additionalTerms || 'N/A'}</p>
            </div>

            <hr className="border-gray-300" />

            {/* Section 22: Disclosures */}
            <div className="space-y-2">
              <p className="font-bold">DISCLOSURES.</p>
              <p className="text-[13px] text-gray-600">The Landlord agrees to deliver the following to the Tenant:</p>
              <div className="pl-2 space-y-1">
                <p>{cb(c.providesLeadPaintDisclosure)} - Lead-Based Paint Disclosure</p>
                <p>{cb(c.providesEpaPamphlet)} - Protect Your Family From Lead in Your Home - Pamphlet</p>
                <p>{cb(c.providesMoveInChecklist)} - Move-In Inspection Checklist</p>
                {c.additionalDisclosures?.map((d, i) => (
                  <p key={i}>{cb(!!d)} - {d || 'N/A'}</p>
                ))}
              </div>
            </div>

            <hr className="border-gray-300" />

            {/* Definitions (abbreviated) */}
            <div className="space-y-2">
              <p className="font-bold">DEFINITIONS.</p>
              <p className="text-[13px] text-gray-600">The terms mentioned in this Agreement are defined below:</p>
              <div className="space-y-3 text-[13px] text-gray-700">
                <p><strong>Abandonment.</strong> If the Tenant vacates or abandons the Property for a period of up to seven days without informing the Landlord, the Tenant will be considered in default of this Agreement.</p>
                <p><strong>Access.</strong> Upon the start of the Early Move-In or the Term, whichever is applicable, the Landlord agrees to provide entry to the Tenant in the form of keys, fobs, cards, or any type of keyless access to the Property.</p>
                <p><strong>Additional Occupants.</strong> Also referred to simply as &ldquo;Occupants,&rdquo; these are individuals who have a legal right to reside on the Property with the Tenant.</p>
                <p><strong>Disclosures.</strong> The Disclosures mentioned under Section 22 are accepted, acknowledged, and understood by the Tenant upon their execution of this Agreement.</p>
                <p><strong>Early Move-In.</strong> If the Tenant is permitted an Early Move-In, and any pro-rated rent is required to be paid, such payment must be made by the Tenant at the execution of this Agreement.</p>
                <p><strong>Governing Law.</strong> This Agreement shall be governed by and construed in accordance with the laws of the jurisdiction where the Property is located.</p>
                <p><strong>Guests.</strong> Refers to individuals who are not a Tenant or an Occupant but are invited onto the Property. Guests are permitted to stay on the Property for a period of no more than 48 hours.</p>
                <p><strong>Late Fee.</strong> Refers to a penalty accrued by the Tenant in connection to any Rent payment due to the Landlord.</p>
                <p><strong>Move-In Inspection.</strong> A Move-In Inspection, if required, shall be to protect the liability of the Tenant and the Security Deposit.</p>
                <p><strong>NSF Fee.</strong> If a Non-Sufficient Funds (NSF) Fee is mentioned herein, it shall be due and payable immediately.</p>
                <p><strong>Parking.</strong> Any Parking provided by the Landlord shall be at the Tenant&apos;s discretion. The Landlord is not responsible for any damage to the Tenant&apos;s vehicle.</p>
                <p><strong>Pets.</strong> If any property repairs, odor removal, or other maintenance is required due to the Tenant&apos;s Pets, the costs shall be deducted from the Pet Fee or Security Deposit.</p>
                <p><strong>Pre-Payment of Rent.</strong> If applicable, the Pre-Payment of Rent is applied to the dates mentioned herein and is non-refundable.</p>
                <p><strong>Rent.</strong> The first payment of Rent shall be due and payable at the execution of this Agreement.</p>
                <p><strong>Renters Insurance.</strong> It is strongly recommended that the Tenant secures a Renters Insurance policy to cover personal property.</p>
              </div>
            </div>

            <hr className="border-gray-300" />

            {/* Amount Due at Signing */}
            <div className="space-y-2">
              <p className="font-bold">AMOUNT DUE AT SIGNING</p>
              <table className="w-full text-sm">
                <tbody>
                  <tr className="border-b border-gray-200">
                    <td className="py-2">First (1st) Month&apos;s Rent:</td>
                    <td className="py-2 text-right">${fmt(firstMonthRent)}</td>
                  </tr>
                  <tr className="border-b border-gray-200">
                    <td className="py-2">Security Deposit:</td>
                    <td className="py-2 text-right">${fmt(secDeposit)}</td>
                  </tr>
                  <tr className="border-b border-gray-200">
                    <td className="py-2">Early Move-in (Proration Amount):</td>
                    <td className="py-2 text-right">${fmt(earlyMoveInAmt)}</td>
                  </tr>
                  <tr className="border-b border-gray-200">
                    <td className="py-2">Pre-Payment of Rent:</td>
                    <td className="py-2 text-right">${fmt(prePayAmt)}</td>
                  </tr>
                  <tr className="border-b border-gray-200">
                    <td className="py-2">Pet Deposit:</td>
                    <td className="py-2 text-right">${fmt(petDepositAmt)}</td>
                  </tr>
                  <tr className="font-bold border-t-2 border-gray-400">
                    <td className="py-2">Total Amount Due:</td>
                    <td className="py-2 text-right">${fmt(totalDue)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <hr className="border-gray-300" />

            {/* California Lease Disclosures */}
            <div className="space-y-4">
              <p className="font-bold text-center uppercase">California Lease Disclosures</p>

              {/* 1. AB 1482 */}
              <div className="space-y-2">
                <p className="font-semibold">1.) AB 1482 (Just Cause and Rent Limit Addendum)</p>
                <p className="text-[13px] text-gray-600">California law limits the amount your rent can be increased. See Section 1947.12 of the Civil Code for more information.</p>
                <p className="pl-4">
                  {cb(c.ab1482Exempt)} - Landlord hereby notifies the Tenant that the property is exempt from the rent cap provisions specified in Civil Code Section 1947.12 and the just cause eviction provisions specified in Civil Code 1946.2.
                </p>
              </div>

              {/* 2. Bed Bug */}
              <div className="space-y-1">
                <p className="font-semibold">2.) Bed Bug Addendum</p>
                <p className="text-[13px] text-gray-600">The Tenant acknowledges that the Landlord has inspected the Property and is unaware of any bedbug infestation.</p>
              </div>

              {/* 3. Carbon Monoxide & Smoke Detectors */}
              <div className="space-y-1">
                <p className="font-semibold">3.) Carbon Monoxide & Smoke Detectors</p>
                {c.smokeCODetectorsBatteryOperated && (
                  <p className="text-[13px] text-gray-600 pl-4">______ (Tenant&apos;s initial IF battery operated) &ndash; Detectors are battery operated. The Tenant is responsible for ensuring batteries are in operating condition at all times.</p>
                )}
                <p className="text-[13px] text-gray-600">The Property was delivered with installed and functional smoke and carbon monoxide detector devices.</p>
              </div>

              {/* 4. Carcinogenic Material */}
              {c.prop65Applicable && (
                <div className="space-y-1">
                  <p className="font-semibold">4.) Carcinogenic Material (Proposition 65)</p>
                  <p className="pl-4">Describe: <span className="underline">{blank(c.prop65Description)}</span></p>
                </div>
              )}

              {/* 5. Demolition */}
              {c.hasDemolitionPermit && (
                <div className="space-y-1">
                  <p className="font-semibold">5.) Demolition</p>
                  <p className="pl-4">Describe: <span className="underline">{blank(c.demolitionPermitDescription)}</span></p>
                </div>
              )}

              {/* 6. Death in Property */}
              {c.hasDeathInProperty && (
                <div className="space-y-1">
                  <p className="font-semibold">6.) Death in the Property</p>
                  <p className="pl-4">Describe: <span className="underline">{blank(c.deathDescription)}</span></p>
                </div>
              )}

              {/* 7. Flood Area */}
              <div className="space-y-1">
                <p className="font-semibold">7.) Flood Area</p>
                <p className="pl-4">{cb(c.floodAreaStatus === 'no_knowledge')} - The Landlord has NO KNOWLEDGE of the Property being in a special flood hazard area.</p>
                <p className="pl-4">{cb(c.floodAreaStatus === 'aware')} - The Landlord IS AWARE and discloses to the Tenant that the Property is in a flood hazard area.{c.floodAreaStatus === 'aware' && c.floodAreaReason ? ` ${c.floodAreaReason}` : ''}</p>
              </div>

              {/* 8. Lead-Based Paint */}
              {c.builtBefore1978 && (
                <div className="space-y-1">
                  <p className="font-semibold">8.) Lead-Based Paint Disclosure & EPA Pamphlet</p>
                  <p className="text-[13px] text-gray-600 pl-4">The residence was constructed before January 1, 1978. Lead-based paint disclosure forms have been provided.</p>
                </div>
              )}

              {/* 9. Megan&apos;s Law */}
              <div className="space-y-1">
                <p className="font-semibold">9.) Megan&apos;s Law</p>
                <p className="text-[13px] text-gray-600 pl-4">Notice: Pursuant to Section 290.46 of the Penal Code, information about specified registered sex offenders is made available to the public via an Internet Web site maintained by the Department of Justice at www.meganslaw.ca.gov.</p>
              </div>

              {/* 10. Mold */}
              <div className="space-y-1">
                <p className="font-semibold">10.) Mold Disclosure</p>
                {c.previouslyTreatedForMold && (
                  <p className="text-[13px] text-gray-600 pl-4">{cb(true)} The Property was previously treated for elevated levels of mold that were detected.</p>
                )}
              </div>

              {/* 11. Ordnance Location */}
              {c.nearOrdnanceLocation && (
                <div className="space-y-1">
                  <p className="font-semibold">11.) Ordnance Location</p>
                  <p className="pl-4">Describe: <span className="underline">{blank(c.ordnanceDescription)}</span></p>
                </div>
              )}

              {/* 12. Pest Control */}
              {c.usesPestControl && (
                <div className="space-y-1">
                  <p className="font-semibold">12.) Pest Control</p>
                  <p className="pl-4">Describe: <span className="underline">{blank(c.pestControlDescription)}</span></p>
                </div>
              )}

              {/* 13. Shared Utilities */}
              {c.hasSharedMeteredUtilities && (
                <div className="space-y-1">
                  <p className="font-semibold">13.) Shared Utilities</p>
                  <p className="pl-4">Describe: <span className="underline">{blank(c.sharedUtilitiesBillingDescription)}</span></p>
                </div>
              )}

              {/* 14. Methamphetamine or Fentanyl */}
              <div className="space-y-1">
                <p className="font-semibold">14.) Methamphetamine or Fentanyl Contamination</p>
                <div className="pl-4 space-y-1">
                  <p>{cb(c.methFentanylStatus === 'contaminated_decontaminating')} - Property has been found to be contaminated above safe levels and is in the process of decontamination.</p>
                  <p>{cb(c.methFentanylStatus === 'contaminated_safe')} - Property has been found to be contaminated but falls within safe levels after tests were conducted.</p>
                  <p>{cb(c.methFentanylStatus === 'no_knowledge')} - Landlord has no suspicion and knowledge of contamination.</p>
                </div>
              </div>

              {/* 15. Water Submetering */}
              <div className="space-y-1">
                <p className="font-semibold">15.) Water Submetering</p>
                <div className="pl-4 space-y-1">
                  <p>{cb(c.waterBilling === 'included')} - Not separately charged (included in the Rent).</p>
                  <p>{cb(c.waterBilling === 'separately_charged')} - Separately charged and a Submetering Addendum shall be attached to this Agreement.</p>
                </div>
              </div>
            </div>

            <hr className="border-gray-300" />

            {/* Signature Blocks */}
            <div className="space-y-8 pt-4">
              <p className="font-bold text-center">SIGNATURES</p>
              <p className="text-[13px] text-gray-600">
                By signing below, the Parties agree to be bound by the terms and conditions of this Residential Lease Agreement.
              </p>

              {/* Landlord Signature */}
              <div className="space-y-4">
                <p className="font-semibold">Landlord:</p>
                <div className="flex items-end gap-4">
                  <div className="flex-1">
                    <div className="border-b border-gray-400 h-10" />
                    <p className="text-xs text-gray-500 mt-1">Signature</p>
                  </div>
                  <div className="w-48">
                    <div className="border-b border-gray-400 h-10 flex items-end pb-1 px-1">
                      <span className="text-sm">{c.landlordSignatureDate ? fmtDate(c.landlordSignatureDate) : ''}</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">Date</p>
                  </div>
                </div>
                <p>Print Name: <span className="underline">{blank(c.landlordName)}</span></p>
              </div>

              {/* Tenant Signatures */}
              {c.tenantNames?.filter(n => n).map((name, i) => (
                <div key={i} className="space-y-4">
                  <p className="font-semibold">Tenant {c.tenantNames.length > 1 ? `(${i + 1})` : ''}:</p>
                  <div className="flex items-end gap-4">
                    <div className="flex-1">
                      <div className="border-b border-gray-400 h-10" />
                      <p className="text-xs text-gray-500 mt-1">Signature</p>
                    </div>
                    <div className="w-48">
                      <div className="border-b border-gray-400 h-10 flex items-end pb-1 px-1">
                        <span className="text-sm">
                          {c.tenantSignatureDates?.find(t => t.name === name)?.date
                            ? fmtDate(c.tenantSignatureDates.find(t => t.name === name)?.date)
                            : ''}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">Date</p>
                    </div>
                  </div>
                  <p>Print Name: <span className="underline">{name}</span></p>
                </div>
              ))}
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
