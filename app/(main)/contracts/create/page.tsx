'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useAppStore } from '../../../store';
import { generateId } from '../../../store';
import { 
  ArrowRight, ArrowLeft, Users, Home, Calendar, 
  DollarSign, Shield, Clock, CreditCard, PawPrint,
  Cigarette, Car, Sofa, Plug, Droplets, FileCheck,
  Key, Bell, FileText, CheckCircle, AlertTriangle,
  Building2
} from 'lucide-react';
import type { LeaseContract } from '../../../types';

// Define all form sections
const SECTIONS = [
  { id: 'parties', title: 'Parties', icon: Users },
  { id: 'property', title: 'Property Details', icon: Home },
  { id: 'lease-term', title: 'Lease Term', icon: Calendar },
  { id: 'rent', title: 'Rent', icon: DollarSign },
  { id: 'security-deposit', title: 'Security Deposit', icon: Shield },
  { id: 'late-fee', title: 'Late Fee', icon: Clock },
  { id: 'nsf-fee', title: 'NSF Fee', icon: AlertTriangle },
  { id: 'early-move-in', title: 'Early Move-in', icon: Key },
  { id: 'pre-payment', title: 'Pre-payment', icon: DollarSign },
  { id: 'payment-methods', title: 'Payment Methods', icon: CreditCard },
  { id: 'pets', title: 'Pets', icon: PawPrint },
  { id: 'smoking', title: 'Smoking Policy', icon: Cigarette },
  { id: 'parking', title: 'Parking', icon: Car },
  { id: 'furniture', title: 'Furniture', icon: Sofa },
  { id: 'appliances', title: 'Appliances', icon: Plug },
  { id: 'utilities', title: 'Utilities & Services', icon: Droplets },
  { id: 'renters-insurance', title: 'Renters Insurance', icon: Shield },
  { id: 'move-in-inspection', title: 'Move-in Inspection', icon: FileCheck },
  { id: 'subletting', title: 'Subletting', icon: Key },
  { id: 'notice-addresses', title: 'Notice Addresses', icon: Bell },
  { id: 'additional-terms', title: 'Additional Terms', icon: FileText },
  { id: 'disclosures', title: 'Disclosures', icon: FileText },
  { id: 'ca-disclosures', title: 'California Disclosures', icon: AlertTriangle },
  { id: 'review', title: 'Review & Create', icon: CheckCircle },
];

type ResidenceType = 'apartment' | 'house' | 'condo' | 'other';
type LateFeeType = 'fixed' | 'interest';
type LateFeePerType = 'occurrence' | 'day';
type PaymentMethodType = 'ach' | 'cash' | 'check' | 'credit_card' | 'paypal' | 'venmo' | 'zelle' | 'other';
type FurnishedAreaType = 'bathroom' | 'bedroom' | 'dining' | 'kitchen' | 'living' | 'other';
type ApplianceType = 'ceiling_fans' | 'dishwasher' | 'dryer' | 'disposal' | 'microwave' | 'refrigerator' | 'stove_oven' | 'washer' | 'water_heater' | 'other';
type UtilityType = 'cable' | 'gas_oil_propane' | 'electricity' | 'internet' | 'landscaping' | 'water_sewer' | 'trash' | 'other';
type SublettingPolicyType = 'not_allowed' | 'with_consent';
type FloodAreaStatusType = 'no_knowledge' | 'aware';
type MethFentanylStatusType = 'contaminated_decontaminating' | 'contaminated_safe' | 'no_knowledge';
type WaterBillingType = 'included' | 'separately_charged';

export default function CreateContractPage() {
  const router = useRouter();
  const { addLeaseContract, currentUser } = useAppStore();
  const [currentSection, setCurrentSection] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state - Section 1: Parties
  const [landlordName, setLandlordName] = useState(currentUser?.name || '');
  const [landlordMailingAddress, setLandlordMailingAddress] = useState('');
  const [tenantNames, setTenantNames] = useState<string[]>(['']);
  const [additionalOccupants, setAdditionalOccupants] = useState<string[]>([]);

  // Section 2: Property Details
  const [propertyAddress, setPropertyAddress] = useState(currentUser?.propertyAddress || '');
  const [residenceType, setResidenceType] = useState<ResidenceType>('apartment');
  const [residenceTypeOther, setResidenceTypeOther] = useState('');
  const [bedrooms, setBedrooms] = useState(1);
  const [bathrooms, setBathrooms] = useState(1);

  // Section 3: Lease Term
  const [leaseStartDate, setLeaseStartDate] = useState('');
  const [leaseEndDate, setLeaseEndDate] = useState('');

  // Section 4: Rent
  const [monthlyRent, setMonthlyRent] = useState(1500);
  const [rentDueDay, setRentDueDay] = useState(1);

  // Section 5: Security Deposit
  const [hasSecurityDeposit, setHasSecurityDeposit] = useState(true);
  const [securityDepositAmount, setSecurityDepositAmount] = useState(1500);
  const [depositReturnDays, setDepositReturnDays] = useState(21);

  // Section 6: Late Fee
  const [hasLateFee, setHasLateFee] = useState(true);
  const [lateFeeType, setLateFeeType] = useState<LateFeeType>('fixed');
  const [lateFeeFixedAmount, setLateFeeFixedAmount] = useState(50);
  const [lateFeeFixedPer, setLateFeeFixedPer] = useState<LateFeePerType>('occurrence');
  const [lateFeeInterestRate, setLateFeeInterestRate] = useState(5);

  // Section 7: NSF Fee
  const [hasNsfFee, setHasNsfFee] = useState(true);
  const [nsfFeeAmount, setNsfFeeAmount] = useState(25);

  // Section 8: Early Move-in
  const [allowEarlyMoveIn, setAllowEarlyMoveIn] = useState(false);
  const [earlyMoveInDate, setEarlyMoveInDate] = useState('');
  const [earlyMoveInProrated, setEarlyMoveInProrated] = useState(0);

  // Section 9: Pre-payment
  const [requiresPrePayment, setRequiresPrePayment] = useState(false);
  const [prePaymentAmount, setPrePaymentAmount] = useState(0);
  const [prePaymentStartDate, setPrePaymentStartDate] = useState('');
  const [prePaymentEndDate, setPrePaymentEndDate] = useState('');

  // Section 10: Payment Methods
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodType[]>(['check']);
  const [paypalEmail, setPaypalEmail] = useState('');
  const [venmoUsername, setVenmoUsername] = useState('');
  const [zelleContact, setZelleContact] = useState('');
  const [otherPaymentMethod, setOtherPaymentMethod] = useState('');

  // Section 11: Pets
  const [petsAllowed, setPetsAllowed] = useState(false);
  const [petCount, setPetCount] = useState(0);
  const [petTypes, setPetTypes] = useState('');
  const [petMaxWeight, setPetMaxWeight] = useState(0);
  const [petDeposit, setPetDeposit] = useState(0);
  const [petDepositRefundable, setPetDepositRefundable] = useState(true);

  // Section 12: Smoking
  const [smokingAllowed, setSmokingAllowed] = useState(false);

  // Section 13: Parking
  const [parkingProvided, setParkingProvided] = useState(false);
  const [parkingSpaces, setParkingSpaces] = useState(0);
  const [parkingFee, setParkingFee] = useState(0);
  const [parkingFeeDescription, setParkingFeeDescription] = useState('');

  // Section 14: Furniture
  const [isFurnished, setIsFurnished] = useState(false);
  const [furnishedAreas, setFurnishedAreas] = useState<FurnishedAreaType[]>([]);
  const [furnishedAreasOther, setFurnishedAreasOther] = useState('');

  // Section 15: Appliances
  const [hasAppliances, setHasAppliances] = useState(true);
  const [appliances, setAppliances] = useState<ApplianceType[]>(['refrigerator', 'stove_oven']);
  const [appliancesOther, setAppliancesOther] = useState('');

  // Section 16: Utilities & Services
  const [landlordCoversUtilities, setLandlordCoversUtilities] = useState(false);
  const [coveredUtilities, setCoveredUtilities] = useState<UtilityType[]>([]);
  const [coveredUtilitiesOther, setCoveredUtilitiesOther] = useState('');

  // Section 17: Renters Insurance
  const [requiresRentersInsurance, setRequiresRentersInsurance] = useState(true);
  const [minCoverageAmount, setMinCoverageAmount] = useState(100000);

  // Section 18: Move-in Inspection
  const [requiresMoveInInspection, setRequiresMoveInInspection] = useState(true);

  // Section 19: Subletting
  const [sublettingPolicy, setSublettingPolicy] = useState<SublettingPolicyType>('not_allowed');

  // Section 20: Notice Addresses
  const [useLandlordAddressForNotice, setUseLandlordAddressForNotice] = useState(true);
  const [landlordNoticeAddress, setLandlordNoticeAddress] = useState('');
  const [usePropertyAddressForTenantNotice, setUsePropertyAddressForTenantNotice] = useState(true);
  const [tenantNoticeAddress, setTenantNoticeAddress] = useState('');

  // Section 21: Additional Terms
  const [additionalTerms, setAdditionalTerms] = useState('');

  // Section 22: Disclosures
  const [providesLeadPaintDisclosure, setProvidesLeadPaintDisclosure] = useState(false);
  const [providesEpaPamphlet, setProvidesEpaPamphlet] = useState(false);
  const [providesMoveInChecklist, setProvidesMoveInChecklist] = useState(true);
  const [additionalDisclosures, setAdditionalDisclosures] = useState<string[]>([]);

  // California-specific Disclosures
  const [ab1482Exempt, setAb1482Exempt] = useState(false);
  const [bedBugAcknowledgment, setBedBugAcknowledgment] = useState(true);
  const [smokeCODetectorsBatteryOperated, setSmokeCODetectorsBatteryOperated] = useState(false);
  const [prop65Applicable, setProp65Applicable] = useState(false);
  const [prop65Description, setProp65Description] = useState('');
  const [hasDemolitionPermit, setHasDemolitionPermit] = useState(false);
  const [demolitionPermitDescription, setDemolitionPermitDescription] = useState('');
  const [hasDeathInProperty, setHasDeathInProperty] = useState(false);
  const [deathDescription, setDeathDescription] = useState('');
  const [floodAreaStatus, setFloodAreaStatus] = useState<FloodAreaStatusType>('no_knowledge');
  const [floodAreaReason, setFloodAreaReason] = useState('');
  const [builtBefore1978, setBuiltBefore1978] = useState(false);
  const [previouslyTreatedForMold, setPreviouslyTreatedForMold] = useState(false);
  const [nearOrdnanceLocation, setNearOrdnanceLocation] = useState(false);
  const [ordnanceDescription, setOrdnanceDescription] = useState('');
  const [usesPestControl, setUsesPestControl] = useState(false);
  const [pestControlDescription, setPestControlDescription] = useState('');
  const [hasSharedMeteredUtilities, setHasSharedMeteredUtilities] = useState(false);
  const [sharedUtilitiesBillingDescription, setSharedUtilitiesBillingDescription] = useState('');
  const [methFentanylStatus, setMethFentanylStatus] = useState<MethFentanylStatusType>('no_knowledge');
  const [waterBilling, setWaterBilling] = useState<WaterBillingType>('included');

  const section = SECTIONS[currentSection];
  const isLastSection = currentSection === SECTIONS.length - 1;
  const progress = ((currentSection + 1) / SECTIONS.length) * 100;

  const handleNext = () => {
    if (isLastSection) {
      handleSubmit();
    } else {
      setCurrentSection(currentSection + 1);
    }
  };

  const handleBack = () => {
    if (currentSection > 0) {
      setCurrentSection(currentSection - 1);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    
    const contract: LeaseContract = {
      id: generateId(),
      landlordId: currentUser?.id || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      status: 'draft',
      
      // Section 1
      landlordName,
      landlordMailingAddress,
      tenantNames: tenantNames.filter(n => n.trim()),
      additionalOccupants: additionalOccupants.filter(o => o.trim()),
      
      // Section 2
      propertyAddress,
      residenceType,
      residenceTypeOther,
      bedrooms,
      bathrooms,
      
      // Section 3
      leaseStartDate,
      leaseEndDate,
      
      // Section 4
      monthlyRent,
      rentDueDay,
      
      // Section 5
      hasSecurityDeposit,
      securityDepositAmount: hasSecurityDeposit ? securityDepositAmount : undefined,
      depositReturnDays: hasSecurityDeposit ? depositReturnDays : undefined,
      
      // Section 6
      hasLateFee,
      lateFeeType: hasLateFee ? lateFeeType : undefined,
      lateFeeFixedAmount: hasLateFee && lateFeeType === 'fixed' ? lateFeeFixedAmount : undefined,
      lateFeeFixedPer: hasLateFee && lateFeeType === 'fixed' ? lateFeeFixedPer : undefined,
      lateFeeInterestRate: hasLateFee && lateFeeType === 'interest' ? lateFeeInterestRate : undefined,
      
      // Section 7
      hasNsfFee,
      nsfFeeAmount: hasNsfFee ? nsfFeeAmount : undefined,
      
      // Section 8
      allowEarlyMoveIn,
      earlyMoveInDate: allowEarlyMoveIn ? earlyMoveInDate : undefined,
      earlyMoveInProrated: allowEarlyMoveIn ? earlyMoveInProrated : undefined,
      
      // Section 9
      requiresPrePayment,
      prePaymentAmount: requiresPrePayment ? prePaymentAmount : undefined,
      prePaymentStartDate: requiresPrePayment ? prePaymentStartDate : undefined,
      prePaymentEndDate: requiresPrePayment ? prePaymentEndDate : undefined,
      
      // Section 10
      paymentMethods,
      paypalEmail: paymentMethods.includes('paypal') ? paypalEmail : undefined,
      venmoUsername: paymentMethods.includes('venmo') ? venmoUsername : undefined,
      zelleContact: paymentMethods.includes('zelle') ? zelleContact : undefined,
      otherPaymentMethod: paymentMethods.includes('other') ? otherPaymentMethod : undefined,
      
      // Section 11
      petsAllowed,
      petCount: petsAllowed ? petCount : undefined,
      petTypes: petsAllowed ? petTypes : undefined,
      petMaxWeight: petsAllowed ? petMaxWeight : undefined,
      petDeposit: petsAllowed ? petDeposit : undefined,
      petDepositRefundable: petsAllowed ? petDepositRefundable : undefined,
      
      // Section 12
      smokingAllowed,
      
      // Section 13
      parkingProvided,
      parkingSpaces: parkingProvided ? parkingSpaces : undefined,
      parkingFee: parkingProvided ? parkingFee : undefined,
      parkingFeeDescription: parkingProvided && parkingFee > 0 ? parkingFeeDescription : undefined,
      
      // Section 14
      isFurnished,
      furnishedAreas: isFurnished ? furnishedAreas : undefined,
      furnishedAreasOther: isFurnished && furnishedAreas.includes('other') ? furnishedAreasOther : undefined,
      
      // Section 15
      hasAppliances,
      appliances: hasAppliances ? appliances : undefined,
      appliancesOther: hasAppliances && appliances.includes('other') ? appliancesOther : undefined,
      
      // Section 16
      landlordCoversUtilities,
      coveredUtilities: landlordCoversUtilities ? coveredUtilities : undefined,
      coveredUtilitiesOther: landlordCoversUtilities && coveredUtilities.includes('other') ? coveredUtilitiesOther : undefined,
      
      // Section 17
      requiresRentersInsurance,
      minCoverageAmount: requiresRentersInsurance ? minCoverageAmount : undefined,
      
      // Section 18
      requiresMoveInInspection,
      
      // Section 19
      sublettingPolicy,
      
      // Section 20
      landlordNoticeAddress: useLandlordAddressForNotice ? landlordMailingAddress : landlordNoticeAddress,
      useLandlordAddressForNotice,
      tenantNoticeAddress: usePropertyAddressForTenantNotice ? propertyAddress : tenantNoticeAddress,
      usePropertyAddressForTenantNotice,
      
      // Section 21
      additionalTerms: additionalTerms || undefined,
      
      // Section 22
      providesLeadPaintDisclosure,
      providesEpaPamphlet,
      providesMoveInChecklist,
      additionalDisclosures: additionalDisclosures.filter(d => d.trim()),
      
      // California Disclosures
      ab1482Exempt,
      bedBugAcknowledgment,
      smokeCODetectorsBatteryOperated,
      prop65Applicable,
      prop65Description: prop65Applicable ? prop65Description : undefined,
      hasDemolitionPermit,
      demolitionPermitDescription: hasDemolitionPermit ? demolitionPermitDescription : undefined,
      hasDeathInProperty,
      deathDescription: hasDeathInProperty ? deathDescription : undefined,
      floodAreaStatus,
      floodAreaReason: floodAreaStatus === 'aware' ? floodAreaReason : undefined,
      builtBefore1978,
      previouslyTreatedForMold,
      nearOrdnanceLocation,
      ordnanceDescription: nearOrdnanceLocation ? ordnanceDescription : undefined,
      usesPestControl,
      pestControlDescription: usesPestControl ? pestControlDescription : undefined,
      hasSharedMeteredUtilities,
      sharedUtilitiesBillingDescription: hasSharedMeteredUtilities ? sharedUtilitiesBillingDescription : undefined,
      methFentanylStatus,
      waterBilling,
    };
    
    addLeaseContract(contract);
    
    // Generate and download the filled lease agreement DOCX
    try {
      const response = await fetch('/api/contracts/generate-docx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(contract),
      });
      if (response.ok) {
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Lease-Agreement-${propertyAddress?.replace(/[^a-zA-Z0-9]/g, '-') || 'Contract'}.docx`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Error generating contract document:', error);
    }
    
    setTimeout(() => {
      setIsSubmitting(false);
      router.push('/contracts');
    }, 500);
  };

  const togglePaymentMethod = (method: PaymentMethodType) => {
    if (paymentMethods.includes(method)) {
      setPaymentMethods(paymentMethods.filter(m => m !== method));
    } else {
      setPaymentMethods([...paymentMethods, method]);
    }
  };

  const toggleAppliance = (appliance: ApplianceType) => {
    if (appliances.includes(appliance)) {
      setAppliances(appliances.filter(a => a !== appliance));
    } else {
      setAppliances([...appliances, appliance]);
    }
  };

  const toggleFurnishedArea = (area: FurnishedAreaType) => {
    if (furnishedAreas.includes(area)) {
      setFurnishedAreas(furnishedAreas.filter(a => a !== area));
    } else {
      setFurnishedAreas([...furnishedAreas, area]);
    }
  };

  const toggleCoveredUtility = (utility: UtilityType) => {
    if (coveredUtilities.includes(utility)) {
      setCoveredUtilities(coveredUtilities.filter(u => u !== utility));
    } else {
      setCoveredUtilities([...coveredUtilities, utility]);
    }
  };

  const addTenant = () => setTenantNames([...tenantNames, '']);
  const removeTenant = (index: number) => setTenantNames(tenantNames.filter((_, i) => i !== index));
  const updateTenant = (index: number, value: string) => {
    const updated = [...tenantNames];
    updated[index] = value;
    setTenantNames(updated);
  };

  const addOccupant = () => setAdditionalOccupants([...additionalOccupants, '']);
  const removeOccupant = (index: number) => setAdditionalOccupants(additionalOccupants.filter((_, i) => i !== index));
  const updateOccupant = (index: number, value: string) => {
    const updated = [...additionalOccupants];
    updated[index] = value;
    setAdditionalOccupants(updated);
  };

  const renderSection = () => {
    switch (section.id) {
      case 'parties':
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Landlord's Full Legal Name *
              </label>
              <input
                type="text"
                value={landlordName}
                onChange={(e) => setLandlordName(e.target.value)}
                className="input"
                placeholder="John Doe"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Landlord's Mailing Address *
              </label>
              <input
                type="text"
                value={landlordMailingAddress}
                onChange={(e) => setLandlordMailingAddress(e.target.value)}
                className="input"
                placeholder="123 Main St, City, State 12345"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Tenant Name(s) *
              </label>
              {tenantNames.map((name, index) => (
                <div key={index} className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => updateTenant(index, e.target.value)}
                    className="input flex-1"
                    placeholder={`Tenant ${index + 1} full legal name`}
                  />
                  {tenantNames.length > 1 && (
                    <button
                      onClick={() => removeTenant(index)}
                      className="btn btn-secondary px-3"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
              <button
                onClick={addTenant}
                className="text-sm text-purple-400 hover:text-purple-300"
              >
                + Add another tenant
              </button>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Additional Occupants (non-signing residents)
              </label>
              {additionalOccupants.map((name, index) => (
                <div key={index} className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => updateOccupant(index, e.target.value)}
                    className="input flex-1"
                    placeholder="Occupant name"
                  />
                  <button
                    onClick={() => removeOccupant(index)}
                    className="btn btn-secondary px-3"
                  >
                    Remove
                  </button>
                </div>
              ))}
              <button
                onClick={addOccupant}
                className="text-sm text-purple-400 hover:text-purple-300"
              >
                + Add occupant
              </button>
            </div>
          </div>
        );

      case 'property':
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Property Address *
              </label>
              <input
                type="text"
                value={propertyAddress}
                onChange={(e) => setPropertyAddress(e.target.value)}
                className="input"
                placeholder="123 Rental St, City, State 12345"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Residence Type *
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['apartment', 'house', 'condo', 'other'] as ResidenceType[]).map((type) => (
                  <button
                    key={type}
                    onClick={() => setResidenceType(type)}
                    className={`p-3 rounded-xl border-2 transition-all capitalize ${
                      residenceType === type
                        ? 'border-purple-500 bg-purple-600/10'
                        : 'border-dark-600 bg-dark-800/50 hover:border-dark-500'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
              {residenceType === 'other' && (
                <input
                  type="text"
                  value={residenceTypeOther}
                  onChange={(e) => setResidenceTypeOther(e.target.value)}
                  className="input mt-2"
                  placeholder="Describe the residence type"
                />
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Bedrooms *
                </label>
                <input
                  type="number"
                  value={bedrooms}
                  onChange={(e) => setBedrooms(parseInt(e.target.value) || 0)}
                  className="input"
                  min="0"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Bathrooms *
                </label>
                <input
                  type="number"
                  value={bathrooms}
                  onChange={(e) => setBathrooms(parseFloat(e.target.value) || 0)}
                  className="input"
                  min="0"
                  step="0.5"
                />
              </div>
            </div>
          </div>
        );

      case 'lease-term':
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Lease Start Date *
              </label>
              <input
                type="date"
                value={leaseStartDate}
                onChange={(e) => setLeaseStartDate(e.target.value)}
                className="input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Lease End Date *
              </label>
              <input
                type="date"
                value={leaseEndDate}
                onChange={(e) => setLeaseEndDate(e.target.value)}
                className="input"
              />
            </div>
          </div>
        );

      case 'rent':
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Monthly Rent Amount *
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
                <input
                  type="number"
                  value={monthlyRent}
                  onChange={(e) => setMonthlyRent(parseInt(e.target.value) || 0)}
                  className="input pl-8"
                  min="0"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Rent Due Day of Month *
              </label>
              <input
                type="number"
                value={rentDueDay}
                onChange={(e) => setRentDueDay(parseInt(e.target.value) || 1)}
                className="input"
                min="1"
                max="31"
              />
              <p className="text-xs text-slate-500 mt-1">e.g., 1 for the 1st of each month</p>
            </div>
          </div>
        );

      case 'security-deposit':
        return (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setHasSecurityDeposit(!hasSecurityDeposit)}
                className={`w-12 h-6 rounded-full transition-colors ${
                  hasSecurityDeposit ? 'bg-purple-600' : 'bg-dark-600'
                }`}
              >
                <motion.div
                  className="w-5 h-5 bg-white rounded-full shadow-md"
                  animate={{ x: hasSecurityDeposit ? 26 : 2 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              </button>
              <span className="text-slate-300">Require security deposit</span>
            </div>

            {hasSecurityDeposit && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Security Deposit Amount
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
                    <input
                      type="number"
                      value={securityDepositAmount}
                      onChange={(e) => setSecurityDepositAmount(parseInt(e.target.value) || 0)}
                      className="input pl-8"
                      min="0"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Days to Return Deposit After Lease Ends
                  </label>
                  <input
                    type="number"
                    value={depositReturnDays}
                    onChange={(e) => setDepositReturnDays(parseInt(e.target.value) || 21)}
                    className="input"
                    min="1"
                  />
                  <p className="text-xs text-slate-500 mt-1">California law requires 21 days</p>
                </div>
              </>
            )}
          </div>
        );

      case 'late-fee':
        return (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setHasLateFee(!hasLateFee)}
                className={`w-12 h-6 rounded-full transition-colors ${
                  hasLateFee ? 'bg-purple-600' : 'bg-dark-600'
                }`}
              >
                <motion.div
                  className="w-5 h-5 bg-white rounded-full shadow-md"
                  animate={{ x: hasLateFee ? 26 : 2 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              </button>
              <span className="text-slate-300">Charge late fee for overdue rent</span>
            </div>

            {hasLateFee && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Late Fee Type
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['fixed', 'interest'] as LateFeeType[]).map((type) => (
                      <button
                        key={type}
                        onClick={() => setLateFeeType(type)}
                        className={`p-3 rounded-xl border-2 transition-all capitalize ${
                          lateFeeType === type
                            ? 'border-purple-500 bg-purple-600/10'
                            : 'border-dark-600 bg-dark-800/50 hover:border-dark-500'
                        }`}
                      >
                        {type === 'fixed' ? 'Fixed Amount' : 'Interest Rate'}
                      </button>
                    ))}
                  </div>
                </div>

                {lateFeeType === 'fixed' && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        Late Fee Amount
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
                        <input
                          type="number"
                          value={lateFeeFixedAmount}
                          onChange={(e) => setLateFeeFixedAmount(parseInt(e.target.value) || 0)}
                          className="input pl-8"
                          min="0"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-2">
                        Fee Applied Per
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {(['occurrence', 'day'] as LateFeePerType[]).map((per) => (
                          <button
                            key={per}
                            onClick={() => setLateFeeFixedPer(per)}
                            className={`p-3 rounded-xl border-2 transition-all capitalize ${
                              lateFeeFixedPer === per
                                ? 'border-purple-500 bg-purple-600/10'
                                : 'border-dark-600 bg-dark-800/50 hover:border-dark-500'
                            }`}
                          >
                            {per === 'occurrence' ? 'Per Occurrence' : 'Per Day Late'}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {lateFeeType === 'interest' && (
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      Annual Interest Rate (%)
                    </label>
                    <input
                      type="number"
                      value={lateFeeInterestRate}
                      onChange={(e) => setLateFeeInterestRate(parseFloat(e.target.value) || 0)}
                      className="input"
                      min="0"
                      step="0.1"
                    />
                  </div>
                )}
              </>
            )}
          </div>
        );

      case 'nsf-fee':
        return (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setHasNsfFee(!hasNsfFee)}
                className={`w-12 h-6 rounded-full transition-colors ${
                  hasNsfFee ? 'bg-purple-600' : 'bg-dark-600'
                }`}
              >
                <motion.div
                  className="w-5 h-5 bg-white rounded-full shadow-md"
                  animate={{ x: hasNsfFee ? 26 : 2 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              </button>
              <span className="text-slate-300">Charge NSF fee for bounced checks</span>
            </div>

            {hasNsfFee && (
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  NSF Fee Amount
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
                  <input
                    type="number"
                    value={nsfFeeAmount}
                    onChange={(e) => setNsfFeeAmount(parseInt(e.target.value) || 0)}
                    className="input pl-8"
                    min="0"
                  />
                </div>
              </div>
            )}
          </div>
        );

      case 'early-move-in':
        return (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setAllowEarlyMoveIn(!allowEarlyMoveIn)}
                className={`w-12 h-6 rounded-full transition-colors ${
                  allowEarlyMoveIn ? 'bg-purple-600' : 'bg-dark-600'
                }`}
              >
                <motion.div
                  className="w-5 h-5 bg-white rounded-full shadow-md"
                  animate={{ x: allowEarlyMoveIn ? 26 : 2 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              </button>
              <span className="text-slate-300">Allow early move-in</span>
            </div>

            {allowEarlyMoveIn && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Early Move-in Date
                  </label>
                  <input
                    type="date"
                    value={earlyMoveInDate}
                    onChange={(e) => setEarlyMoveInDate(e.target.value)}
                    className="input"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Prorated Rent for Early Period
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
                    <input
                      type="number"
                      value={earlyMoveInProrated}
                      onChange={(e) => setEarlyMoveInProrated(parseInt(e.target.value) || 0)}
                      className="input pl-8"
                      min="0"
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        );

      case 'pre-payment':
        return (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setRequiresPrePayment(!requiresPrePayment)}
                className={`w-12 h-6 rounded-full transition-colors ${
                  requiresPrePayment ? 'bg-purple-600' : 'bg-dark-600'
                }`}
              >
                <motion.div
                  className="w-5 h-5 bg-white rounded-full shadow-md"
                  animate={{ x: requiresPrePayment ? 26 : 2 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              </button>
              <span className="text-slate-300">Require pre-payment of rent</span>
            </div>

            {requiresPrePayment && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Pre-payment Amount
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
                    <input
                      type="number"
                      value={prePaymentAmount}
                      onChange={(e) => setPrePaymentAmount(parseInt(e.target.value) || 0)}
                      className="input pl-8"
                      min="0"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      Period Start Date
                    </label>
                    <input
                      type="date"
                      value={prePaymentStartDate}
                      onChange={(e) => setPrePaymentStartDate(e.target.value)}
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      Period End Date
                    </label>
                    <input
                      type="date"
                      value={prePaymentEndDate}
                      onChange={(e) => setPrePaymentEndDate(e.target.value)}
                      className="input"
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        );

      case 'payment-methods':
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-3">
                Accepted Payment Methods *
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { value: 'ach', label: 'ACH / Bank Transfer' },
                  { value: 'cash', label: 'Cash' },
                  { value: 'check', label: 'Check' },
                  { value: 'credit_card', label: 'Credit Card' },
                  { value: 'paypal', label: 'PayPal' },
                  { value: 'venmo', label: 'Venmo' },
                  { value: 'zelle', label: 'Zelle' },
                  { value: 'other', label: 'Other' },
                ].map((method) => (
                  <button
                    key={method.value}
                    onClick={() => togglePaymentMethod(method.value as PaymentMethodType)}
                    className={`p-3 rounded-xl border-2 transition-all text-left ${
                      paymentMethods.includes(method.value as PaymentMethodType)
                        ? 'border-purple-500 bg-purple-600/10'
                        : 'border-dark-600 bg-dark-800/50 hover:border-dark-500'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {paymentMethods.includes(method.value as PaymentMethodType) && (
                        <CheckCircle size={16} className="text-purple-400" />
                      )}
                      {method.label}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {paymentMethods.includes('paypal') && (
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  PayPal Email
                </label>
                <input
                  type="email"
                  value={paypalEmail}
                  onChange={(e) => setPaypalEmail(e.target.value)}
                  className="input"
                  placeholder="paypal@email.com"
                />
              </div>
            )}

            {paymentMethods.includes('venmo') && (
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Venmo Username
                </label>
                <input
                  type="text"
                  value={venmoUsername}
                  onChange={(e) => setVenmoUsername(e.target.value)}
                  className="input"
                  placeholder="@username"
                />
              </div>
            )}

            {paymentMethods.includes('zelle') && (
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Zelle Email or Phone
                </label>
                <input
                  type="text"
                  value={zelleContact}
                  onChange={(e) => setZelleContact(e.target.value)}
                  className="input"
                  placeholder="email@example.com or (555) 123-4567"
                />
              </div>
            )}

            {paymentMethods.includes('other') && (
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Other Payment Method Description
                </label>
                <input
                  type="text"
                  value={otherPaymentMethod}
                  onChange={(e) => setOtherPaymentMethod(e.target.value)}
                  className="input"
                  placeholder="Describe the payment method"
                />
              </div>
            )}
          </div>
        );

      case 'pets':
        return (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setPetsAllowed(!petsAllowed)}
                className={`w-12 h-6 rounded-full transition-colors ${
                  petsAllowed ? 'bg-purple-600' : 'bg-dark-600'
                }`}
              >
                <motion.div
                  className="w-5 h-5 bg-white rounded-full shadow-md"
                  animate={{ x: petsAllowed ? 26 : 2 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              </button>
              <span className="text-slate-300">Pets allowed</span>
            </div>

            {petsAllowed && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      Maximum Number of Pets
                    </label>
                    <input
                      type="number"
                      value={petCount}
                      onChange={(e) => setPetCount(parseInt(e.target.value) || 0)}
                      className="input"
                      min="0"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      Max Weight per Pet (lbs)
                    </label>
                    <input
                      type="number"
                      value={petMaxWeight}
                      onChange={(e) => setPetMaxWeight(parseInt(e.target.value) || 0)}
                      className="input"
                      min="0"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Allowed Pet Types
                  </label>
                  <input
                    type="text"
                    value={petTypes}
                    onChange={(e) => setPetTypes(e.target.value)}
                    className="input"
                    placeholder="e.g., Dogs, Cats, Fish"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Pet Deposit Amount
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
                    <input
                      type="number"
                      value={petDeposit}
                      onChange={(e) => setPetDeposit(parseInt(e.target.value) || 0)}
                      className="input pl-8"
                      min="0"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setPetDepositRefundable(!petDepositRefundable)}
                    className={`w-12 h-6 rounded-full transition-colors ${
                      petDepositRefundable ? 'bg-purple-600' : 'bg-dark-600'
                    }`}
                  >
                    <motion.div
                      className="w-5 h-5 bg-white rounded-full shadow-md"
                      animate={{ x: petDepositRefundable ? 26 : 2 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    />
                  </button>
                  <span className="text-slate-300">Pet deposit is refundable</span>
                </div>
              </>
            )}
          </div>
        );

      case 'smoking':
        return (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSmokingAllowed(!smokingAllowed)}
                className={`w-12 h-6 rounded-full transition-colors ${
                  smokingAllowed ? 'bg-purple-600' : 'bg-dark-600'
                }`}
              >
                <motion.div
                  className="w-5 h-5 bg-white rounded-full shadow-md"
                  animate={{ x: smokingAllowed ? 26 : 2 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              </button>
              <span className="text-slate-300">Smoking allowed on property</span>
            </div>
            {!smokingAllowed && (
              <p className="text-sm text-slate-500">
                Smoking will be prohibited on the property and in common areas.
              </p>
            )}
          </div>
        );

      case 'parking':
        return (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setParkingProvided(!parkingProvided)}
                className={`w-12 h-6 rounded-full transition-colors ${
                  parkingProvided ? 'bg-purple-600' : 'bg-dark-600'
                }`}
              >
                <motion.div
                  className="w-5 h-5 bg-white rounded-full shadow-md"
                  animate={{ x: parkingProvided ? 26 : 2 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              </button>
              <span className="text-slate-300">Parking provided</span>
            </div>

            {parkingProvided && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Number of Parking Spaces
                  </label>
                  <input
                    type="number"
                    value={parkingSpaces}
                    onChange={(e) => setParkingSpaces(parseInt(e.target.value) || 0)}
                    className="input"
                    min="0"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Monthly Parking Fee (0 for no fee)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
                    <input
                      type="number"
                      value={parkingFee}
                      onChange={(e) => setParkingFee(parseInt(e.target.value) || 0)}
                      className="input pl-8"
                      min="0"
                    />
                  </div>
                </div>

                {parkingFee > 0 && (
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      Parking Fee Description
                    </label>
                    <input
                      type="text"
                      value={parkingFeeDescription}
                      onChange={(e) => setParkingFeeDescription(e.target.value)}
                      className="input"
                      placeholder="e.g., Covered garage parking"
                    />
                  </div>
                )}
              </>
            )}
          </div>
        );

      case 'furniture':
        return (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsFurnished(!isFurnished)}
                className={`w-12 h-6 rounded-full transition-colors ${
                  isFurnished ? 'bg-purple-600' : 'bg-dark-600'
                }`}
              >
                <motion.div
                  className="w-5 h-5 bg-white rounded-full shadow-md"
                  animate={{ x: isFurnished ? 26 : 2 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              </button>
              <span className="text-slate-300">Property is furnished</span>
            </div>

            {isFurnished && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-3">
                    Furnished Areas
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { value: 'bathroom', label: 'Bathroom' },
                      { value: 'bedroom', label: 'Bedroom' },
                      { value: 'dining', label: 'Dining' },
                      { value: 'kitchen', label: 'Kitchen' },
                      { value: 'living', label: 'Living Room' },
                      { value: 'other', label: 'Other' },
                    ].map((area) => (
                      <button
                        key={area.value}
                        onClick={() => toggleFurnishedArea(area.value as FurnishedAreaType)}
                        className={`p-3 rounded-xl border-2 transition-all text-left ${
                          furnishedAreas.includes(area.value as FurnishedAreaType)
                            ? 'border-purple-500 bg-purple-600/10'
                            : 'border-dark-600 bg-dark-800/50 hover:border-dark-500'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          {furnishedAreas.includes(area.value as FurnishedAreaType) && (
                            <CheckCircle size={16} className="text-purple-400" />
                          )}
                          {area.label}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {furnishedAreas.includes('other') && (
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      Other Furnished Areas
                    </label>
                    <input
                      type="text"
                      value={furnishedAreasOther}
                      onChange={(e) => setFurnishedAreasOther(e.target.value)}
                      className="input"
                      placeholder="Describe other furnished areas"
                    />
                  </div>
                )}
              </>
            )}
          </div>
        );

      case 'appliances':
        return (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setHasAppliances(!hasAppliances)}
                className={`w-12 h-6 rounded-full transition-colors ${
                  hasAppliances ? 'bg-purple-600' : 'bg-dark-600'
                }`}
              >
                <motion.div
                  className="w-5 h-5 bg-white rounded-full shadow-md"
                  animate={{ x: hasAppliances ? 26 : 2 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              </button>
              <span className="text-slate-300">Property includes appliances</span>
            </div>

            {hasAppliances && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-3">
                    Included Appliances
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { value: 'ceiling_fans', label: 'Ceiling Fans' },
                      { value: 'dishwasher', label: 'Dishwasher' },
                      { value: 'dryer', label: 'Dryer' },
                      { value: 'disposal', label: 'Garbage Disposal' },
                      { value: 'microwave', label: 'Microwave' },
                      { value: 'refrigerator', label: 'Refrigerator' },
                      { value: 'stove_oven', label: 'Stove/Oven' },
                      { value: 'washer', label: 'Washer' },
                      { value: 'water_heater', label: 'Water Heater' },
                      { value: 'other', label: 'Other' },
                    ].map((appliance) => (
                      <button
                        key={appliance.value}
                        onClick={() => toggleAppliance(appliance.value as ApplianceType)}
                        className={`p-3 rounded-xl border-2 transition-all text-left ${
                          appliances.includes(appliance.value as ApplianceType)
                            ? 'border-purple-500 bg-purple-600/10'
                            : 'border-dark-600 bg-dark-800/50 hover:border-dark-500'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          {appliances.includes(appliance.value as ApplianceType) && (
                            <CheckCircle size={16} className="text-purple-400" />
                          )}
                          {appliance.label}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {appliances.includes('other') && (
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      Other Appliances
                    </label>
                    <input
                      type="text"
                      value={appliancesOther}
                      onChange={(e) => setAppliancesOther(e.target.value)}
                      className="input"
                      placeholder="Describe other appliances"
                    />
                  </div>
                )}
              </>
            )}
          </div>
        );

      case 'utilities':
        return (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setLandlordCoversUtilities(!landlordCoversUtilities)}
                className={`w-12 h-6 rounded-full transition-colors ${
                  landlordCoversUtilities ? 'bg-purple-600' : 'bg-dark-600'
                }`}
              >
                <motion.div
                  className="w-5 h-5 bg-white rounded-full shadow-md"
                  animate={{ x: landlordCoversUtilities ? 26 : 2 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              </button>
              <span className="text-slate-300">Landlord covers some utilities/services</span>
            </div>

            {landlordCoversUtilities && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-3">
                    Covered Utilities/Services
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { value: 'cable', label: 'Cable' },
                      { value: 'gas_oil_propane', label: 'Gas/Oil/Propane' },
                      { value: 'electricity', label: 'Electricity' },
                      { value: 'internet', label: 'Internet' },
                      { value: 'landscaping', label: 'Landscaping' },
                      { value: 'water_sewer', label: 'Water/Sewer' },
                      { value: 'trash', label: 'Trash' },
                      { value: 'other', label: 'Other' },
                    ].map((utility) => (
                      <button
                        key={utility.value}
                        onClick={() => toggleCoveredUtility(utility.value as UtilityType)}
                        className={`p-3 rounded-xl border-2 transition-all text-left ${
                          coveredUtilities.includes(utility.value as UtilityType)
                            ? 'border-purple-500 bg-purple-600/10'
                            : 'border-dark-600 bg-dark-800/50 hover:border-dark-500'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          {coveredUtilities.includes(utility.value as UtilityType) && (
                            <CheckCircle size={16} className="text-purple-400" />
                          )}
                          {utility.label}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {coveredUtilities.includes('other') && (
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      Other Covered Utilities
                    </label>
                    <input
                      type="text"
                      value={coveredUtilitiesOther}
                      onChange={(e) => setCoveredUtilitiesOther(e.target.value)}
                      className="input"
                      placeholder="Describe other covered utilities"
                    />
                  </div>
                )}
              </>
            )}
          </div>
        );

      case 'renters-insurance':
        return (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setRequiresRentersInsurance(!requiresRentersInsurance)}
                className={`w-12 h-6 rounded-full transition-colors ${
                  requiresRentersInsurance ? 'bg-purple-600' : 'bg-dark-600'
                }`}
              >
                <motion.div
                  className="w-5 h-5 bg-white rounded-full shadow-md"
                  animate={{ x: requiresRentersInsurance ? 26 : 2 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              </button>
              <span className="text-slate-300">Renters insurance required</span>
            </div>

            {requiresRentersInsurance && (
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Minimum Coverage Amount Per Occurrence
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
                  <input
                    type="number"
                    value={minCoverageAmount}
                    onChange={(e) => setMinCoverageAmount(parseInt(e.target.value) || 0)}
                    className="input pl-8"
                    min="0"
                  />
                </div>
              </div>
            )}
          </div>
        );

      case 'move-in-inspection':
        return (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setRequiresMoveInInspection(!requiresMoveInInspection)}
                className={`w-12 h-6 rounded-full transition-colors ${
                  requiresMoveInInspection ? 'bg-purple-600' : 'bg-dark-600'
                }`}
              >
                <motion.div
                  className="w-5 h-5 bg-white rounded-full shadow-md"
                  animate={{ x: requiresMoveInInspection ? 26 : 2 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              </button>
              <span className="text-slate-300">Require move-in inspection</span>
            </div>
            <p className="text-sm text-slate-500">
              A move-in inspection documents the property&apos;s condition at the start of the lease, protecting both parties.
            </p>
          </div>
        );

      case 'subletting':
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-3">
                Subletting Policy
              </label>
              <div className="space-y-2">
                {[
                  { value: 'not_allowed', label: 'Not Allowed', desc: 'Tenant cannot sublet the property' },
                  { value: 'with_consent', label: 'Allowed with Consent', desc: 'Tenant may sublet with landlord approval' },
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setSublettingPolicy(option.value as SublettingPolicyType)}
                    className={`w-full p-4 rounded-xl border-2 transition-all text-left ${
                      sublettingPolicy === option.value
                        ? 'border-purple-500 bg-purple-600/10'
                        : 'border-dark-600 bg-dark-800/50 hover:border-dark-500'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {sublettingPolicy === option.value && (
                        <CheckCircle size={20} className="text-purple-400" />
                      )}
                      <div>
                        <p className="font-medium text-slate-100">{option.label}</p>
                        <p className="text-sm text-slate-400">{option.desc}</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        );

      case 'notice-addresses':
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-3">
                Landlord Notice Address
              </label>
              <div className="flex items-center gap-3 mb-3">
                <button
                  onClick={() => setUseLandlordAddressForNotice(!useLandlordAddressForNotice)}
                  className={`w-12 h-6 rounded-full transition-colors ${
                    useLandlordAddressForNotice ? 'bg-purple-600' : 'bg-dark-600'
                  }`}
                >
                  <motion.div
                    className="w-5 h-5 bg-white rounded-full shadow-md"
                    animate={{ x: useLandlordAddressForNotice ? 26 : 2 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                  />
                </button>
                <span className="text-slate-300">Use landlord mailing address</span>
              </div>
              {!useLandlordAddressForNotice && (
                <input
                  type="text"
                  value={landlordNoticeAddress}
                  onChange={(e) => setLandlordNoticeAddress(e.target.value)}
                  className="input"
                  placeholder="Different notice address for landlord"
                />
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-3">
                Tenant Notice Address
              </label>
              <div className="flex items-center gap-3 mb-3">
                <button
                  onClick={() => setUsePropertyAddressForTenantNotice(!usePropertyAddressForTenantNotice)}
                  className={`w-12 h-6 rounded-full transition-colors ${
                    usePropertyAddressForTenantNotice ? 'bg-purple-600' : 'bg-dark-600'
                  }`}
                >
                  <motion.div
                    className="w-5 h-5 bg-white rounded-full shadow-md"
                    animate={{ x: usePropertyAddressForTenantNotice ? 26 : 2 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                  />
                </button>
                <span className="text-slate-300">Use property address</span>
              </div>
              {!usePropertyAddressForTenantNotice && (
                <input
                  type="text"
                  value={tenantNoticeAddress}
                  onChange={(e) => setTenantNoticeAddress(e.target.value)}
                  className="input"
                  placeholder="Different notice address for tenant"
                />
              )}
            </div>
          </div>
        );

      case 'additional-terms':
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Additional Terms & Conditions
              </label>
              <textarea
                value={additionalTerms}
                onChange={(e) => setAdditionalTerms(e.target.value)}
                className="input min-h-[200px] resize-none"
                placeholder="Enter any additional terms, conditions, or rules not covered above..."
              />
              <p className="text-xs text-slate-500 mt-2">
                These terms will be appended to the lease agreement.
              </p>
            </div>
          </div>
        );

      case 'disclosures':
        return (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setProvidesLeadPaintDisclosure(!providesLeadPaintDisclosure)}
                className={`w-12 h-6 rounded-full transition-colors ${
                  providesLeadPaintDisclosure ? 'bg-purple-600' : 'bg-dark-600'
                }`}
              >
                <motion.div
                  className="w-5 h-5 bg-white rounded-full shadow-md"
                  animate={{ x: providesLeadPaintDisclosure ? 26 : 2 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              </button>
              <span className="text-slate-300">Provide Lead-Based Paint Disclosure</span>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setProvidesEpaPamphlet(!providesEpaPamphlet)}
                className={`w-12 h-6 rounded-full transition-colors ${
                  providesEpaPamphlet ? 'bg-purple-600' : 'bg-dark-600'
                }`}
              >
                <motion.div
                  className="w-5 h-5 bg-white rounded-full shadow-md"
                  animate={{ x: providesEpaPamphlet ? 26 : 2 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              </button>
              <span className="text-slate-300">Provide EPA &quot;Protect Your Family From Lead&quot; pamphlet</span>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setProvidesMoveInChecklist(!providesMoveInChecklist)}
                className={`w-12 h-6 rounded-full transition-colors ${
                  providesMoveInChecklist ? 'bg-purple-600' : 'bg-dark-600'
                }`}
              >
                <motion.div
                  className="w-5 h-5 bg-white rounded-full shadow-md"
                  animate={{ x: providesMoveInChecklist ? 26 : 2 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              </button>
              <span className="text-slate-300">Provide Move-In Inspection Checklist</span>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Additional Disclosures (up to 4)
              </label>
              {additionalDisclosures.map((disclosure, index) => (
                <div key={index} className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={disclosure}
                    onChange={(e) => {
                      const updated = [...additionalDisclosures];
                      updated[index] = e.target.value;
                      setAdditionalDisclosures(updated);
                    }}
                    className="input flex-1"
                    placeholder={`Disclosure ${index + 1}`}
                  />
                  <button
                    onClick={() => setAdditionalDisclosures(additionalDisclosures.filter((_, i) => i !== index))}
                    className="btn btn-secondary px-3"
                  >
                    Remove
                  </button>
                </div>
              ))}
              {additionalDisclosures.length < 4 && (
                <button
                  onClick={() => setAdditionalDisclosures([...additionalDisclosures, ''])}
                  className="text-sm text-purple-400 hover:text-purple-300"
                >
                  + Add disclosure
                </button>
              )}
            </div>
          </div>
        );

      case 'ca-disclosures':
        return (
          <div className="space-y-6">
            <p className="text-sm text-amber-400 bg-amber-600/10 border border-amber-500/20 rounded-lg p-3">
              <AlertTriangle size={16} className="inline mr-2" />
              These disclosures are specific to California law.
            </p>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setAb1482Exempt(!ab1482Exempt)}
                className={`w-12 h-6 rounded-full transition-colors ${
                  ab1482Exempt ? 'bg-purple-600' : 'bg-dark-600'
                }`}
              >
                <motion.div
                  className="w-5 h-5 bg-white rounded-full shadow-md"
                  animate={{ x: ab1482Exempt ? 26 : 2 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              </button>
              <span className="text-slate-300">Property exempt from AB 1482 rent cap/just cause</span>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setBedBugAcknowledgment(!bedBugAcknowledgment)}
                className={`w-12 h-6 rounded-full transition-colors ${
                  bedBugAcknowledgment ? 'bg-purple-600' : 'bg-dark-600'
                }`}
              >
                <motion.div
                  className="w-5 h-5 bg-white rounded-full shadow-md"
                  animate={{ x: bedBugAcknowledgment ? 26 : 2 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              </button>
              <span className="text-slate-300">Include bed bug acknowledgment addendum</span>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setSmokeCODetectorsBatteryOperated(!smokeCODetectorsBatteryOperated)}
                className={`w-12 h-6 rounded-full transition-colors ${
                  smokeCODetectorsBatteryOperated ? 'bg-purple-600' : 'bg-dark-600'
                }`}
              >
                <motion.div
                  className="w-5 h-5 bg-white rounded-full shadow-md"
                  animate={{ x: smokeCODetectorsBatteryOperated ? 26 : 2 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              </button>
              <span className="text-slate-300">Smoke/CO detectors are battery operated</span>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setProp65Applicable(!prop65Applicable)}
                className={`w-12 h-6 rounded-full transition-colors ${
                  prop65Applicable ? 'bg-purple-600' : 'bg-dark-600'
                }`}
              >
                <motion.div
                  className="w-5 h-5 bg-white rounded-full shadow-md"
                  animate={{ x: prop65Applicable ? 26 : 2 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              </button>
              <span className="text-slate-300">Prop 65 carcinogenic material present (10+ employees)</span>
            </div>
            {prop65Applicable && (
              <input
                type="text"
                value={prop65Description}
                onChange={(e) => setProp65Description(e.target.value)}
                className="input"
                placeholder="Describe the carcinogenic material"
              />
            )}

            <div className="flex items-center gap-3">
              <button
                onClick={() => setHasDemolitionPermit(!hasDemolitionPermit)}
                className={`w-12 h-6 rounded-full transition-colors ${
                  hasDemolitionPermit ? 'bg-purple-600' : 'bg-dark-600'
                }`}
              >
                <motion.div
                  className="w-5 h-5 bg-white rounded-full shadow-md"
                  animate={{ x: hasDemolitionPermit ? 26 : 2 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              </button>
              <span className="text-slate-300">Property has demolition permit</span>
            </div>
            {hasDemolitionPermit && (
              <input
                type="text"
                value={demolitionPermitDescription}
                onChange={(e) => setDemolitionPermitDescription(e.target.value)}
                className="input"
                placeholder="Describe the demolition permit"
              />
            )}

            <div className="flex items-center gap-3">
              <button
                onClick={() => setHasDeathInProperty(!hasDeathInProperty)}
                className={`w-12 h-6 rounded-full transition-colors ${
                  hasDeathInProperty ? 'bg-purple-600' : 'bg-dark-600'
                }`}
              >
                <motion.div
                  className="w-5 h-5 bg-white rounded-full shadow-md"
                  animate={{ x: hasDeathInProperty ? 26 : 2 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              </button>
              <span className="text-slate-300">Death occurred in property within last 3 years</span>
            </div>
            {hasDeathInProperty && (
              <input
                type="text"
                value={deathDescription}
                onChange={(e) => setDeathDescription(e.target.value)}
                className="input"
                placeholder="Describe (excluding HIV-related deaths)"
              />
            )}

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-3">
                Flood Area Disclosure
              </label>
              <div className="space-y-2">
                {[
                  { value: 'no_knowledge', label: 'No knowledge of flood hazard' },
                  { value: 'aware', label: 'Aware property is in flood hazard area' },
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setFloodAreaStatus(option.value as FloodAreaStatusType)}
                    className={`w-full p-3 rounded-xl border-2 transition-all text-left ${
                      floodAreaStatus === option.value
                        ? 'border-purple-500 bg-purple-600/10'
                        : 'border-dark-600 bg-dark-800/50 hover:border-dark-500'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              {floodAreaStatus === 'aware' && (
                <input
                  type="text"
                  value={floodAreaReason}
                  onChange={(e) => setFloodAreaReason(e.target.value)}
                  className="input mt-2"
                  placeholder="Reason (flood insurance, agency notice, mortgage requirement)"
                />
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setBuiltBefore1978(!builtBefore1978)}
                className={`w-12 h-6 rounded-full transition-colors ${
                  builtBefore1978 ? 'bg-purple-600' : 'bg-dark-600'
                }`}
              >
                <motion.div
                  className="w-5 h-5 bg-white rounded-full shadow-md"
                  animate={{ x: builtBefore1978 ? 26 : 2 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              </button>
              <span className="text-slate-300">Property built before January 1, 1978</span>
            </div>
            {builtBefore1978 && (
              <p className="text-xs text-amber-400">
                Lead-based paint disclosure and EPA pamphlet are required.
              </p>
            )}

            <div className="flex items-center gap-3">
              <button
                onClick={() => setPreviouslyTreatedForMold(!previouslyTreatedForMold)}
                className={`w-12 h-6 rounded-full transition-colors ${
                  previouslyTreatedForMold ? 'bg-purple-600' : 'bg-dark-600'
                }`}
              >
                <motion.div
                  className="w-5 h-5 bg-white rounded-full shadow-md"
                  animate={{ x: previouslyTreatedForMold ? 26 : 2 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              </button>
              <span className="text-slate-300">Property previously treated for elevated mold</span>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setNearOrdnanceLocation(!nearOrdnanceLocation)}
                className={`w-12 h-6 rounded-full transition-colors ${
                  nearOrdnanceLocation ? 'bg-purple-600' : 'bg-dark-600'
                }`}
              >
                <motion.div
                  className="w-5 h-5 bg-white rounded-full shadow-md"
                  animate={{ x: nearOrdnanceLocation ? 26 : 2 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              </button>
              <span className="text-slate-300">Property within 1 mile of ordnance location</span>
            </div>
            {nearOrdnanceLocation && (
              <input
                type="text"
                value={ordnanceDescription}
                onChange={(e) => setOrdnanceDescription(e.target.value)}
                className="input"
                placeholder="Describe the ordnance location"
              />
            )}

            <div className="flex items-center gap-3">
              <button
                onClick={() => setUsesPestControl(!usesPestControl)}
                className={`w-12 h-6 rounded-full transition-colors ${
                  usesPestControl ? 'bg-purple-600' : 'bg-dark-600'
                }`}
              >
                <motion.div
                  className="w-5 h-5 bg-white rounded-full shadow-md"
                  animate={{ x: usesPestControl ? 26 : 2 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              </button>
              <span className="text-slate-300">Pest control company is used</span>
            </div>
            {usesPestControl && (
              <input
                type="text"
                value={pestControlDescription}
                onChange={(e) => setPestControlDescription(e.target.value)}
                className="input"
                placeholder="Describe pesticides used"
              />
            )}

            <div className="flex items-center gap-3">
              <button
                onClick={() => setHasSharedMeteredUtilities(!hasSharedMeteredUtilities)}
                className={`w-12 h-6 rounded-full transition-colors ${
                  hasSharedMeteredUtilities ? 'bg-purple-600' : 'bg-dark-600'
                }`}
              >
                <motion.div
                  className="w-5 h-5 bg-white rounded-full shadow-md"
                  animate={{ x: hasSharedMeteredUtilities ? 26 : 2 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              </button>
              <span className="text-slate-300">Utilities are shared/sub-metered</span>
            </div>
            {hasSharedMeteredUtilities && (
              <input
                type="text"
                value={sharedUtilitiesBillingDescription}
                onChange={(e) => setSharedUtilitiesBillingDescription(e.target.value)}
                className="input"
                placeholder="Describe how utilities are billed"
              />
            )}

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-3">
                Meth/Fentanyl Contamination Status
              </label>
              <div className="space-y-2">
                {[
                  { value: 'no_knowledge', label: 'No suspicion or knowledge of contamination' },
                  { value: 'contaminated_safe', label: 'Previously contaminated but within safe levels' },
                  { value: 'contaminated_decontaminating', label: 'Contaminated and in decontamination' },
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setMethFentanylStatus(option.value as MethFentanylStatusType)}
                    className={`w-full p-3 rounded-xl border-2 transition-all text-left ${
                      methFentanylStatus === option.value
                        ? 'border-purple-500 bg-purple-600/10'
                        : 'border-dark-600 bg-dark-800/50 hover:border-dark-500'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-3">
                Water Billing
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { value: 'included', label: 'Included in Rent' },
                  { value: 'separately_charged', label: 'Separately Charged' },
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setWaterBilling(option.value as WaterBillingType)}
                    className={`p-3 rounded-xl border-2 transition-all ${
                      waterBilling === option.value
                        ? 'border-purple-500 bg-purple-600/10'
                        : 'border-dark-600 bg-dark-800/50 hover:border-dark-500'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        );

      case 'review':
        return (
          <div className="space-y-6">
            <div className="bg-purple-600/10 border border-purple-500/20 rounded-xl p-4">
              <h3 className="text-lg font-semibold text-purple-300 mb-2">Contract Summary</h3>
              <div className="space-y-2 text-sm">
                <p><span className="text-slate-400">Property:</span> <span className="text-slate-100">{propertyAddress}</span></p>
                <p><span className="text-slate-400">Landlord:</span> <span className="text-slate-100">{landlordName}</span></p>
                <p><span className="text-slate-400">Tenant(s):</span> <span className="text-slate-100">{tenantNames.filter(n => n).join(', ') || 'Not specified'}</span></p>
                <p><span className="text-slate-400">Monthly Rent:</span> <span className="text-slate-100">${monthlyRent}</span></p>
                <p><span className="text-slate-400">Lease Term:</span> <span className="text-slate-100">{leaseStartDate} to {leaseEndDate}</span></p>
                {hasSecurityDeposit && (
                  <p><span className="text-slate-400">Security Deposit:</span> <span className="text-slate-100">${securityDepositAmount}</span></p>
                )}
              </div>
            </div>

            <div className="text-center">
              <CheckCircle size={48} className="text-purple-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-slate-100 mb-2">Ready to Create</h3>
              <p className="text-slate-400">
                Review your contract details above. You can edit the contract after creation.
              </p>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen flex flex-col px-4 py-6">
      {/* Progress Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between text-sm mb-2">
          <span className="text-slate-400">Section {currentSection + 1} of {SECTIONS.length}</span>
          <span className="text-purple-400 font-medium">{Math.round(progress)}%</span>
        </div>
        <div className="h-2 bg-dark-700 rounded-full overflow-hidden border border-dark-600">
          <motion.div
            className="h-full bg-gradient-to-r from-purple-600 to-purple-400 rounded-full"
            animate={{ width: `${progress}%` }}
            transition={{ type: 'spring', stiffness: 100 }}
          />
        </div>
      </div>

      {/* Section Header */}
      <div className="flex items-center gap-3 mb-6">
        {currentSection > 0 && (
          <button
            onClick={handleBack}
            className="w-10 h-10 rounded-full hover:bg-dark-700 flex items-center justify-center transition-colors"
          >
            <ArrowLeft size={20} className="text-slate-200" />
          </button>
        )}
        <div className="flex items-center gap-3 flex-1">
          <div className="w-10 h-10 rounded-xl bg-purple-600/20 flex items-center justify-center">
            <section.icon className="text-purple-400" size={20} />
          </div>
          <h1 
            className="text-xl font-bold text-slate-100"
            style={{ fontFamily: 'var(--font-bricolage)' }}
          >
            {section.title}
          </h1>
        </div>
        <button
          onClick={() => router.push('/contracts')}
          className="text-sm text-slate-500 hover:text-slate-300"
        >
          Cancel
        </button>
      </div>

      {/* Section Content */}
      <div className="flex-1 overflow-y-auto pb-24">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSection}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
          >
            {renderSection()}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Navigation Buttons */}
      <div className="fixed bottom-20 left-0 right-0 px-4 py-4 bg-dark-950/90 backdrop-blur-lg border-t border-dark-800">
        <button
          onClick={handleNext}
          disabled={isSubmitting}
          className="btn btn-primary w-full py-4"
        >
          {isSubmitting ? (
            <span className="flex items-center gap-2">
              <motion.span
                className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full"
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              />
              Creating Contract...
            </span>
          ) : isLastSection ? (
            <>
              Create Contract
              <Building2 size={18} />
            </>
          ) : (
            <>
              Continue
              <ArrowRight size={18} />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
