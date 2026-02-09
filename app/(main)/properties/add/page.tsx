"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowLeft,
  MapPin,
  Building2,
  Bed,
  Bath,
  DollarSign,
  Calendar,
  PawPrint,
  Car,
  Sofa,
  CheckCircle,
  Droplets,
  FileCheck,
  Upload,
  Loader2,
} from "lucide-react";
import { LocationSearch } from "../../../components";
import type { LocationResult } from "../../../components/LocationSearch";

const STEPS = [
  { id: "address", title: "Property Address", icon: MapPin },
  { id: "type", title: "Property Type", icon: Building2 },
  { id: "rooms", title: "Rooms", icon: Bed },
  { id: "rent", title: "Rent & Availability", icon: DollarSign },
  { id: "features", title: "Features", icon: CheckCircle },
  { id: "ownership", title: "Legal Documentation", icon: FileCheck },
];

type PropertyType = "apartment" | "house" | "condo" | "townhouse" | "studio";

export default function AddPropertyPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Form state
  const [address, setAddress] = useState("");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [propertyType, setPropertyType] = useState<PropertyType>("apartment");
  const [bedrooms, setBedrooms] = useState(1);
  const [bathrooms, setBathrooms] = useState(1);
  const [rent, setRent] = useState(1500);
  const [deposit, setDeposit] = useState(1500);
  const [availableDate, setAvailableDate] = useState("");
  const [description, setDescription] = useState("");
  const [petFriendly, setPetFriendly] = useState(false);
  const [parking, setParking] = useState(false);
  const [laundry, setLaundry] = useState<
    "in_unit" | "in_building" | "nearby" | "none"
  >("none");
  const [furnished, setFurnished] = useState(false);
  const [utilities, setUtilities] = useState<
    "included" | "partial" | "not_included"
  >("not_included");
  // Ownership documentation (required to list property)
  const [ownershipDeedUrl, setOwnershipDeedUrl] = useState("");
  const [ownershipTitleRecordUrl, setOwnershipTitleRecordUrl] = useState("");
  const [ownershipTaxRecordsUrl, setOwnershipTaxRecordsUrl] = useState("");
  const [uploadingDoc, setUploadingDoc] = useState<
    "deed" | "title_record" | "tax_records" | null
  >(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const currentStep = STEPS[step];
  const isLastStep = step === STEPS.length - 1;
  const progress = ((step + 1) / STEPS.length) * 100;

  const canProceed = () => {
    switch (currentStep.id) {
      case "address":
        return address.trim().length > 0;
      case "type":
        return true;
      case "rooms":
        return bedrooms >= 0 && bathrooms > 0;
      case "rent":
        return rent > 0 && availableDate !== "";
      case "features":
        return true;
      case "ownership":
        return (
          !!ownershipDeedUrl &&
          !!ownershipTitleRecordUrl &&
          !!ownershipTaxRecordsUrl
        );
      default:
        return true;
    }
  };

  const handleOwnershipUpload = async (
    type: "deed" | "title_record" | "tax_records",
    file: File,
  ) => {
    setUploadError(null);
    setUploadingDoc(type);
    try {
      const formData = new FormData();
      formData.set("file", file);
      formData.set("documentType", type);
      const res = await fetch("/api/upload/ownership-document", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setUploadError(data.error || "Upload failed");
        return;
      }
      if (type === "deed") setOwnershipDeedUrl(data.url || "");
      if (type === "title_record") setOwnershipTitleRecordUrl(data.url || "");
      if (type === "tax_records") setOwnershipTaxRecordsUrl(data.url || "");
    } finally {
      setUploadingDoc(null);
    }
  };

  const handleSubmit = async () => {
    setSubmitError(null);
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/houses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          formatted_address: address,
          latitude,
          longitude,
          property_type: propertyType,
          bedrooms,
          bathrooms,
          rent,
          deposit,
          available_date: availableDate,
          description: description || undefined,
          pet_friendly: petFriendly,
          parking,
          laundry,
          furnished,
          utilities,
          ownership_deed_url: ownershipDeedUrl,
          ownership_title_record_url: ownershipTitleRecordUrl,
          ownership_tax_records_url: ownershipTaxRecordsUrl,
        }),
      });

      if (res.ok) {
        router.push("/properties");
      } else {
        const data = await res.json().catch(() => ({}));
        setSubmitError(data.error || "Failed to create property");
      }
    } catch (err) {
      console.error("Error creating property:", err);
      setSubmitError("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNext = () => {
    if (isLastStep) {
      handleSubmit();
    } else {
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    if (step > 0) setStep(step - 1);
    else router.push("/properties");
  };

  return (
    <div className="min-h-screen flex flex-col px-4 py-6">
      {/* Progress */}
      <div className="mb-6">
        <div className="flex items-center justify-between text-sm mb-2">
          <span className="text-slate-400">
            Step {step + 1} of {STEPS.length}
          </span>
          <span className="text-purple-400 font-medium">
            {Math.round(progress)}%
          </span>
        </div>
        <div className="h-2 bg-dark-700 rounded-full overflow-hidden border border-dark-600">
          <motion.div
            className="h-full bg-gradient-to-r from-purple-600 to-purple-400 rounded-full"
            animate={{ width: `${progress}%` }}
            transition={{ type: "spring", stiffness: 100 }}
          />
        </div>
      </div>

      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={handleBack}
          className="w-10 h-10 rounded-full hover:bg-dark-700 flex items-center justify-center transition-colors"
        >
          <ArrowLeft size={20} className="text-slate-200" />
        </button>
        <div className="flex items-center gap-3 flex-1">
          <div className="w-10 h-10 rounded-xl bg-purple-600/20 flex items-center justify-center">
            <currentStep.icon className="text-purple-400" size={20} />
          </div>
          <h1
            className="text-xl font-bold text-slate-100"
            style={{ fontFamily: "var(--font-bricolage)" }}
          >
            {currentStep.title}
          </h1>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto pb-24">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
          >
            {/* Address */}
            {currentStep.id === "address" && (
              <div className="space-y-6">
                <div className="text-center mb-4">
                  <div className="w-20 h-20 rounded-full bg-purple-600/20 border border-purple-500/30 flex items-center justify-center mx-auto mb-4">
                    <MapPin className="text-purple-400" size={32} />
                  </div>
                  <p className="text-slate-400">
                    Enter the full address of your rental property
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Property Address *
                  </label>
                  <LocationSearch
                    value={
                      address
                        ? {
                            address,
                            latitude: latitude || 0,
                            longitude: longitude || 0,
                          }
                        : null
                    }
                    onChange={(location: LocationResult | null) => {
                      setAddress(location?.address || "");
                      setLatitude(location?.latitude || null);
                      setLongitude(location?.longitude || null);
                    }}
                    placeholder="Search for your property address..."
                  />
                </div>
              </div>
            )}

            {/* Type */}
            {currentStep.id === "type" && (
              <div className="space-y-6">
                <div className="text-center mb-4">
                  <div className="w-20 h-20 rounded-full bg-purple-600/20 border border-purple-500/30 flex items-center justify-center mx-auto mb-4">
                    <Building2 className="text-purple-400" size={32} />
                  </div>
                  <p className="text-slate-400">
                    What type of property is this?
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { value: "apartment" as PropertyType, label: "Apartment" },
                    { value: "house" as PropertyType, label: "House" },
                    { value: "condo" as PropertyType, label: "Condo" },
                    { value: "townhouse" as PropertyType, label: "Townhouse" },
                    { value: "studio" as PropertyType, label: "Studio" },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => setPropertyType(opt.value)}
                      className={`p-4 rounded-2xl border-2 transition-all text-left ${
                        propertyType === opt.value
                          ? "border-purple-500 bg-purple-600/10"
                          : "border-dark-600 bg-dark-800/50 hover:border-dark-500"
                      }`}
                    >
                      <p
                        className={`font-semibold ${propertyType === opt.value ? "text-purple-300" : "text-slate-300"}`}
                      >
                        {opt.label}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Rooms */}
            {currentStep.id === "rooms" && (
              <div className="space-y-6">
                <div className="text-center mb-4">
                  <div className="w-20 h-20 rounded-full bg-purple-600/20 border border-purple-500/30 flex items-center justify-center mx-auto mb-4">
                    <Bed className="text-purple-400" size={32} />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    <Bed size={14} className="inline mr-1" /> Bedrooms *
                  </label>
                  <div className="flex items-center gap-4">
                    <button
                      onClick={() => setBedrooms(Math.max(0, bedrooms - 1))}
                      className="w-12 h-12 rounded-xl bg-dark-700 flex items-center justify-center text-slate-300 hover:bg-dark-600 text-xl font-bold"
                    >
                      -
                    </button>
                    <span className="text-3xl font-bold text-slate-100 w-12 text-center">
                      {bedrooms}
                    </span>
                    <button
                      onClick={() => setBedrooms(bedrooms + 1)}
                      className="w-12 h-12 rounded-xl bg-dark-700 flex items-center justify-center text-slate-300 hover:bg-dark-600 text-xl font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    <Bath size={14} className="inline mr-1" /> Bathrooms *
                  </label>
                  <div className="flex items-center gap-4">
                    <button
                      onClick={() =>
                        setBathrooms(Math.max(0.5, bathrooms - 0.5))
                      }
                      className="w-12 h-12 rounded-xl bg-dark-700 flex items-center justify-center text-slate-300 hover:bg-dark-600 text-xl font-bold"
                    >
                      -
                    </button>
                    <span className="text-3xl font-bold text-slate-100 w-12 text-center">
                      {bathrooms}
                    </span>
                    <button
                      onClick={() => setBathrooms(bathrooms + 0.5)}
                      className="w-12 h-12 rounded-xl bg-dark-700 flex items-center justify-center text-slate-300 hover:bg-dark-600 text-xl font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Rent & Availability */}
            {currentStep.id === "rent" && (
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    <DollarSign size={14} className="inline mr-1" /> Monthly
                    Rent *
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-medium">
                      $
                    </span>
                    <input
                      type="number"
                      value={rent}
                      onChange={(e) => setRent(parseInt(e.target.value) || 0)}
                      className="input pl-8 text-lg"
                      min="0"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Security Deposit
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-medium">
                      $
                    </span>
                    <input
                      type="number"
                      value={deposit}
                      onChange={(e) =>
                        setDeposit(parseInt(e.target.value) || 0)
                      }
                      className="input pl-8"
                      min="0"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    <Calendar size={14} className="inline mr-1" /> Available
                    Date *
                  </label>
                  <input
                    type="date"
                    value={availableDate}
                    onChange={(e) => setAvailableDate(e.target.value)}
                    className="input"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Description (optional)
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe your property..."
                    rows={3}
                    maxLength={1000}
                    className="input resize-none"
                  />
                </div>
              </div>
            )}

            {/* Features */}
            {currentStep.id === "features" && (
              <div className="space-y-6">
                <div className="text-center mb-4">
                  <div className="w-20 h-20 rounded-full bg-purple-600/20 border border-purple-500/30 flex items-center justify-center mx-auto mb-4">
                    <CheckCircle className="text-purple-400" size={32} />
                  </div>
                  <p className="text-slate-400">Select property features</p>
                </div>

                {/* Toggle features */}
                <div className="space-y-3">
                  {[
                    {
                      key: "petFriendly",
                      label: "Pet Friendly",
                      icon: PawPrint,
                      value: petFriendly,
                      set: setPetFriendly,
                    },
                    {
                      key: "parking",
                      label: "Parking Available",
                      icon: Car,
                      value: parking,
                      set: setParking,
                    },
                    {
                      key: "furnished",
                      label: "Furnished",
                      icon: Sofa,
                      value: furnished,
                      set: setFurnished,
                    },
                  ].map((feat) => (
                    <div
                      key={feat.key}
                      className="flex items-center justify-between p-4 rounded-2xl border-2 border-dark-600 bg-dark-800/50"
                    >
                      <div className="flex items-center gap-3">
                        <feat.icon size={20} className="text-slate-400" />
                        <span className="text-slate-200 font-medium">
                          {feat.label}
                        </span>
                      </div>
                      <button
                        onClick={() => feat.set(!feat.value)}
                        className={`w-12 h-6 rounded-full transition-colors ${feat.value ? "bg-purple-600" : "bg-dark-600"}`}
                      >
                        <motion.div
                          className="w-5 h-5 bg-white rounded-full shadow-md"
                          animate={{ x: feat.value ? 26 : 2 }}
                          transition={{
                            type: "spring",
                            stiffness: 500,
                            damping: 30,
                          }}
                        />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Laundry */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    <Droplets size={14} className="inline mr-1" /> Laundry
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { value: "in_unit" as const, label: "In Unit" },
                      { value: "in_building" as const, label: "In Building" },
                      { value: "nearby" as const, label: "Nearby" },
                      { value: "none" as const, label: "None" },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => setLaundry(opt.value)}
                        className={`p-3 rounded-xl border-2 text-sm font-medium transition-all ${
                          laundry === opt.value
                            ? "border-purple-500 bg-purple-600/10 text-purple-300"
                            : "border-dark-600 bg-dark-800/50 text-slate-400 hover:border-dark-500"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Utilities */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Utilities
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { value: "included" as const, label: "Included" },
                      { value: "partial" as const, label: "Partial" },
                      { value: "not_included" as const, label: "Not Included" },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => setUtilities(opt.value)}
                        className={`p-3 rounded-xl border-2 text-sm font-medium transition-all ${
                          utilities === opt.value
                            ? "border-purple-500 bg-purple-600/10 text-purple-300"
                            : "border-dark-600 bg-dark-800/50 text-slate-400 hover:border-dark-500"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Legal Documentation (ownership proof) */}
            {currentStep.id === "ownership" && (
              <div className="space-y-6">
                <div className="text-center mb-4">
                  <div className="w-20 h-20 rounded-full bg-purple-600/20 border border-purple-500/30 flex items-center justify-center mx-auto mb-4">
                    <FileCheck className="text-purple-400" size={32} />
                  </div>
                  <p className="text-slate-400">
                    Upload legal documents to verify property ownership
                  </p>
                  <p className="text-slate-500 text-sm mt-1">
                    PDF or image (JPEG, PNG, WebP). Max 10MB each.
                  </p>
                </div>

                {uploadError && (
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
                    {uploadError}
                  </div>
                )}

                {[
                  {
                    key: "deed" as const,
                    label: "Deed",
                    description: "Property deed proving ownership",
                    url: ownershipDeedUrl,
                    setUrl: setOwnershipDeedUrl,
                  },
                  {
                    key: "title_record" as const,
                    label: "Title record",
                    description: "Official title record for the property",
                    url: ownershipTitleRecordUrl,
                    setUrl: setOwnershipTitleRecordUrl,
                  },
                  {
                    key: "tax_records" as const,
                    label: "Tax records",
                    description: "Property tax records (e.g. current year)",
                    url: ownershipTaxRecordsUrl,
                    setUrl: setOwnershipTaxRecordsUrl,
                  },
                ].map(({ key, label, description, url }) => (
                  <div
                    key={key}
                    className="p-4 rounded-2xl border-2 border-dark-600 bg-dark-800/50"
                  >
                    <label className="block text-sm font-medium text-slate-300 mb-1">
                      {label} *
                    </label>
                    <p className="text-slate-500 text-xs mb-3">{description}</p>
                    <div className="flex items-center gap-3">
                      <label className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl border-2 border-dashed border-dark-500 bg-dark-700/50 hover:border-purple-500/50 cursor-pointer transition-colors">
                        <input
                          type="file"
                          accept=".pdf,image/jpeg,image/png,image/webp,application/pdf"
                          className="sr-only"
                          disabled={!!uploadingDoc}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleOwnershipUpload(key, f);
                            e.target.value = "";
                          }}
                        />
                        {uploadingDoc === key ? (
                          <Loader2
                            size={18}
                            className="text-purple-400 animate-spin"
                          />
                        ) : (
                          <Upload size={18} className="text-slate-400" />
                        )}
                        <span className="text-slate-300 text-sm">
                          {url ? "Replace file" : "Choose file"}
                        </span>
                      </label>
                      {url && (
                        <span className="text-green-400 text-sm flex items-center gap-1 shrink-0">
                          <CheckCircle size={16} /> Uploaded
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Continue Button */}
      <div className="fixed bottom-20 left-0 right-0 px-4 py-4 bg-dark-950/90 backdrop-blur-lg border-t border-dark-800">
        {submitError && (
          <p className="text-red-400 text-sm mb-2 text-center">{submitError}</p>
        )}
        <button
          onClick={handleNext}
          disabled={isSubmitting || !canProceed()}
          className="btn btn-primary w-full py-4 disabled:opacity-70"
        >
          {isSubmitting ? (
            <span className="flex items-center gap-2">
              <motion.span
                className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full"
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              />
              Saving...
            </span>
          ) : isLastStep ? (
            <>
              Add Property <Building2 size={18} />
            </>
          ) : (
            <>
              Continue <ArrowRight size={18} />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
