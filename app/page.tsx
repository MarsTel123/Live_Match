"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import Image from "next/image";
import {
  GraduationCap,
  Building2,
  ArrowRight,
  CheckCircle,
  Shield,
  Calendar,
  MapPin,
  Menu,
  X,
  LogOut,
  Clock,
  DollarSign,
  Heart,
  Search,
  Home,
  FileText,
  MessageSquare,
  Sparkles,
  ShieldCheck,
  Phone,
  Bed,
  Bath,
  PawPrint,
  Car,
  Users,
} from "lucide-react";
import { useAppStore } from "./store";

const sectionFade = {
  hidden: { opacity: 0, y: 40 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: "easeOut" as const } },
};

function StudentBrowseMock() {
  return (
    <div className="mock-ui-frame w-full max-w-[320px]">
      <div className="relative h-44 bg-gradient-to-br from-purple-900/60 via-dark-700 to-dark-800 flex items-end p-4">
        <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald/20 border border-emerald/30 text-emerald text-xs font-semibold">
          <Sparkles size={12} /> 92% Match
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-dark-950/80 to-transparent" />
      </div>
      <div className="p-4 space-y-3">
        <div className="flex items-baseline justify-between">
          <span className="text-xl font-bold text-slate-100" style={{ fontFamily: "var(--font-bricolage)" }}>$2,400<span className="text-sm font-normal text-slate-400">/mo</span></span>
          <span className="tag text-xs py-0.5 px-2">Apartment</span>
        </div>
        <div className="flex items-center gap-3 text-sm text-slate-300">
          <span className="flex items-center gap-1"><Bed size={14} /> 2 bed</span>
          <span className="text-dark-500">&middot;</span>
          <span className="flex items-center gap-1"><Bath size={14} /> 1 bath</span>
          <span className="text-dark-500">&middot;</span>
          <span>850 sqft</span>
        </div>
        <div className="flex items-center gap-1.5 text-sm text-slate-400">
          <MapPin size={14} className="text-purple-400 shrink-0" />
          Westwood, CA 90024
        </div>
        <div className="flex items-center gap-1.5 text-sm text-slate-400">
          <Calendar size={14} className="text-purple-400 shrink-0" />
          Available Aug 15
        </div>
        <div className="flex gap-2 pt-1">
          <span className="tag tag-purple text-xs py-0.5 px-2"><PawPrint size={12} /> Pet Friendly</span>
          <span className="tag tag-purple text-xs py-0.5 px-2"><Car size={12} /> Parking</span>
        </div>
      </div>
      <div className="flex items-center justify-center gap-8 px-4 pb-4 pt-1">
        <div className="w-12 h-12 rounded-full border-2 border-dark-500 flex items-center justify-center text-slate-400">
          <X size={22} />
        </div>
        <div className="w-14 h-14 rounded-full bg-purple-600 flex items-center justify-center text-white shadow-lg shadow-purple-600/30">
          <Heart size={24} />
        </div>
      </div>
    </div>
  );
}

function LandlordApplicantMock() {
  return (
    <div className="mock-ui-frame w-full max-w-[320px]">
      <div className="relative h-32 bg-gradient-to-br from-purple-800/40 via-dark-700 to-dark-800 flex items-center justify-center">
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-500 to-purple-700 flex items-center justify-center text-white text-2xl font-bold">
          SM
        </div>
      </div>
      <div className="p-4 space-y-3">
        <div className="text-center">
          <h4 className="text-lg font-bold text-slate-100">Sarah M., 20</h4>
          <div className="flex items-center justify-center gap-2 mt-1 text-sm text-slate-400">
            <span>UCLA</span>
            <span className="text-dark-500">&middot;</span>
            <span>Junior</span>
            <span className="text-dark-500">&middot;</span>
            <span className="flex items-center gap-1 text-emerald"><ShieldCheck size={14} /> Verified</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5 justify-center">
          <span className="tag text-xs py-0.5 px-2">Pre-Med</span>
          <span className="tag text-xs py-0.5 px-2">Part-time Tutor</span>
        </div>
        <div className="flex items-center gap-1.5 text-sm text-slate-400">
          <DollarSign size={14} className="text-purple-400 shrink-0" />
          Parents + Financial Aid
        </div>
        <div className="glass-card rounded-xl p-3 text-sm">
          <div className="text-slate-500 text-xs mb-1">Interested in your property</div>
          <div className="flex items-center gap-1.5 text-slate-300">
            <Building2 size={14} className="text-purple-400 shrink-0" />
            123 Westwood Blvd &middot; $2,400/mo
          </div>
        </div>
      </div>
      <div className="flex items-center justify-center gap-8 px-4 pb-4 pt-1">
        <div className="w-12 h-12 rounded-full border-2 border-rose/30 flex items-center justify-center text-rose">
          <X size={22} />
        </div>
        <div className="w-14 h-14 rounded-full bg-emerald flex items-center justify-center text-white shadow-lg shadow-emerald/30">
          <CheckCircle size={24} />
        </div>
      </div>
    </div>
  );
}

function MatchesPreviewMock() {
  const stages = ["Interest", "Approved", "Intro Call", "Tour", "Lease"];
  const activeIndex = 2;
  return (
    <div className="mock-ui-frame w-full max-w-[320px] p-4 space-y-3">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-purple-700 flex items-center justify-center text-white text-sm font-bold shrink-0">
          JD
        </div>
        <div className="min-w-0">
          <div className="text-sm font-semibold text-slate-100">James D.</div>
          <div className="text-xs text-slate-400 flex items-center gap-1">
            <Building2 size={11} /> 456 Gayley Ave &middot; $1,800/mo
          </div>
        </div>
        <button className="ml-auto btn btn-primary text-xs py-1.5 px-3">
          <MessageSquare size={12} /> Chat
        </button>
      </div>
      <div className="flex items-center gap-1">
        {stages.map((stage, i) => (
          <div key={stage} className="flex-1 flex flex-col items-center gap-1">
            <div className={`h-1.5 w-full rounded-full ${i <= activeIndex ? "bg-purple-500" : "bg-dark-600"}`} />
            <span className={`text-[10px] ${i <= activeIndex ? "text-purple-300" : "text-slate-500"}`}>{stage}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ListingWizardMock() {
  return (
    <div className="mock-ui-frame w-full max-w-[320px] p-4 space-y-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Step 3 of 6</span>
          <span>50%</span>
        </div>
        <div className="h-1.5 bg-dark-700 rounded-full overflow-hidden">
          <div className="h-full w-1/2 bg-gradient-to-r from-purple-600 to-purple-400 rounded-full" />
        </div>
      </div>
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-purple-600/20 flex items-center justify-center text-purple-400">
          <Home size={20} />
        </div>
        <span className="font-semibold text-slate-100">Rooms</span>
      </div>
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-300">Bedrooms</span>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-dark-700 border border-dark-500 flex items-center justify-center text-slate-400 text-sm">-</div>
            <span className="text-lg font-bold text-slate-100 w-6 text-center">2</span>
            <div className="w-8 h-8 rounded-lg bg-purple-600/20 border border-purple-600/30 flex items-center justify-center text-purple-400 text-sm">+</div>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-300">Bathrooms</span>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-dark-700 border border-dark-500 flex items-center justify-center text-slate-400 text-sm">-</div>
            <span className="text-lg font-bold text-slate-100 w-6 text-center">1</span>
            <div className="w-8 h-8 rounded-lg bg-purple-600/20 border border-purple-600/30 flex items-center justify-center text-purple-400 text-sm">+</div>
          </div>
        </div>
      </div>
      <div className="btn btn-primary w-full text-sm py-2.5 pointer-events-none">Continue</div>
    </div>
  );
}

export default function LandingPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const { logout } = useAppStore();
  const [menuOpen, setMenuOpen] = useState(false);

  const appUrl =
    session?.user?.userType === "landlord" ? "/applicants" : "/browse";

  const handleSignOut = async () => {
    logout();
    await signOut({ callbackUrl: "/" });
  };

  const handleNavigate = (path: string) => {
    setMenuOpen(false);
    router.push(path);
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-radial pattern-grid relative overflow-hidden">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-purple-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-purple-700/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-purple-800/10 rounded-full blur-[100px] pointer-events-none" />

      {/* Nav */}
      <motion.header
        className="sticky top-0 z-50 px-6 py-4 bg-dark-950/80 backdrop-blur-xl border-b border-dark-700/50"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <button
            onClick={() => handleNavigate("/")}
            className="flex items-center gap-3 group"
          >
            <Image
              src="/logo.svg"
              alt="LiveMatch"
              width={40}
              height={40}
              className="group-hover:scale-105 transition-transform"
            />
            <span
              className="text-xl font-bold text-slate-100 hidden sm:block"
              style={{ fontFamily: "var(--font-bricolage)" }}
            >
              LiveMatch
            </span>
          </button>
          <nav className="hidden md:flex items-center gap-8">
            <a href="#students" className="text-slate-400 hover:text-slate-100 transition-colors text-sm font-medium">
              For Students
            </a>
            <a href="#landlords" className="text-slate-400 hover:text-slate-100 transition-colors text-sm font-medium">
              For Landlords
            </a>
            <a href="#how-it-works" className="text-slate-400 hover:text-slate-100 transition-colors text-sm font-medium">
              How It Works
            </a>
          </nav>
          <div className="hidden md:flex items-center gap-3">
            {session ? (
              <>
                <button
                  onClick={() => handleNavigate(appUrl)}
                  className="btn btn-primary text-sm py-2 px-4"
                >
                  Go to App
                </button>
                <button
                  onClick={handleSignOut}
                  className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-rose transition-colors flex items-center gap-2"
                >
                  <LogOut size={16} /> Sign Out
                </button>
              </>
            ) : (
              <button
                onClick={() => handleNavigate("/auth?mode=login")}
                className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-slate-100 transition-colors"
              >
                Sign In
              </button>
            )}
          </div>
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden w-10 h-10 flex items-center justify-center rounded-lg hover:bg-dark-700 transition-colors"
          >
            {menuOpen ? (
              <X size={22} className="text-slate-200" />
            ) : (
              <Menu size={22} className="text-slate-200" />
            )}
          </button>
        </div>
        {menuOpen && (
          <motion.div
            className="md:hidden absolute top-full left-0 right-0 bg-dark-900/95 backdrop-blur-xl border-b border-dark-700"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="px-6 py-4 flex flex-col gap-4">
              <a href="#students" onClick={() => setMenuOpen(false)} className="text-slate-300 hover:text-slate-100 transition-colors py-2">
                For Students
              </a>
              <a href="#landlords" onClick={() => setMenuOpen(false)} className="text-slate-300 hover:text-slate-100 transition-colors py-2">
                For Landlords
              </a>
              <a href="#how-it-works" onClick={() => setMenuOpen(false)} className="text-slate-300 hover:text-slate-100 transition-colors py-2">
                How It Works
              </a>
              <div className="border-t border-dark-700 pt-4 flex flex-col gap-3">
                {session ? (
                  <>
                    <button onClick={() => handleNavigate(appUrl)} className="btn btn-primary w-full py-3">
                      Go to App
                    </button>
                    <button onClick={handleSignOut} className="btn btn-secondary w-full py-3 text-rose">
                      <LogOut size={16} /> Sign Out
                    </button>
                  </>
                ) : (
                  <>
                    <button onClick={() => handleNavigate("/auth?mode=login")} className="btn btn-secondary w-full py-3">
                      Sign In
                    </button>
                    <button onClick={() => handleNavigate("/auth")} className="btn btn-primary w-full py-3">
                      Get Started
                    </button>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </motion.header>

      {/* Hero */}
      <div className="flex flex-col items-center justify-center px-6 pt-24 pb-20 sm:pt-32 sm:pb-28 relative z-10">
        <motion.div
          className="text-center mb-10 relative z-10 max-w-3xl mx-auto"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          <h1
            className="text-5xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.1] mb-6"
            style={{ fontFamily: "var(--font-bricolage)" }}
          >
            <span className="text-slate-100">Off-campus housing,</span>
            <br />
            <span className="text-gradient">built for college</span>
          </h1>
          <p className="text-lg sm:text-xl text-slate-400 max-w-2xl mx-auto leading-relaxed">
            LiveMatch connects students with verified landlords near campus.
            Browse properties, express interest, and sign leases — all in one
            structured workflow.
          </p>
        </motion.div>

        <motion.div
          className="flex flex-col sm:flex-row gap-4 w-full max-w-md relative z-10"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          {session ? (
            <button
              onClick={() => handleNavigate(appUrl)}
              className="btn btn-primary flex-1 text-center py-4 text-base"
            >
              Go to App <ArrowRight size={18} />
            </button>
          ) : (
            <>
              <button
                onClick={() => handleNavigate("/auth")}
                className="btn btn-primary flex-1 text-center py-4 text-base"
              >
                <GraduationCap size={18} /> I&apos;m a Student
              </button>
              <button
                onClick={() => handleNavigate("/auth")}
                className="btn btn-secondary flex-1 text-center py-4 text-base border border-dark-500"
              >
                <Building2 size={18} /> I Own Property
              </button>
            </>
          )}
        </motion.div>



      </div>

      <div className="section-divider mx-auto w-full max-w-7xl" />

      {/* Product showcase */}
      <motion.section
        className="px-6 py-24 relative z-10"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-80px" }}
        variants={sectionFade}
      >
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2
              className="text-3xl sm:text-4xl font-bold text-slate-100 mb-4"
              style={{ fontFamily: "var(--font-bricolage)" }}
            >
              Two sides, one platform
            </h2>
            <p className="text-slate-400 max-w-xl mx-auto text-lg">
              Whether you&apos;re searching for a place or filling a vacancy, LiveMatch gives both sides purpose-built tools.
            </p>
          </div>
          <div className="grid md:grid-cols-2 gap-8 lg:gap-16 items-start justify-items-center">
            <div className="text-center space-y-4">
              <div className="tag tag-purple text-xs mx-auto">
                <GraduationCap size={14} /> Student View
              </div>
              <StudentBrowseMock />
              <p className="text-slate-500 text-sm max-w-[280px] mx-auto">
                Swipe through properties near campus with match scores, photos, and details.
              </p>
            </div>
            <div className="text-center space-y-4">
              <div className="tag tag-purple text-xs mx-auto">
                <Building2 size={14} /> Landlord View
              </div>
              <LandlordApplicantMock />
              <p className="text-slate-500 text-sm max-w-[280px] mx-auto">
                Review pre-screened student applicants with verified profiles and funding info.
              </p>
            </div>
          </div>
        </div>
      </motion.section>

      <div className="section-divider mx-auto w-full max-w-7xl" />

      {/* For Students — split layout */}
      <motion.section
        id="students"
        className="px-6 py-24 relative z-10"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-80px" }}
        variants={sectionFade}
      >
        <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-12 lg:gap-20 items-center">
          <div>
            <div className="tag tag-purple text-xs mb-6">
              <GraduationCap size={14} /> For Students
            </div>
            <h2
              className="text-3xl sm:text-4xl font-bold text-slate-100 mb-4"
              style={{ fontFamily: "var(--font-bricolage)" }}
            >
              Find your next home
            </h2>
            <p className="text-slate-400 mb-8 leading-relaxed">
              Housing that understands your academic life, student budget, and
              campus proximity needs.
            </p>
            <div className="space-y-5">
              {[
                { icon: <Search size={18} />, title: "Campus-Centered Search", desc: "Browse listings pre-filtered by your school, budget, and term dates." },
                { icon: <Calendar size={18} />, title: "Academic Calendar Aware", desc: "Find housing aligned with your school terms, not arbitrary lease dates." },
                { icon: <Shield size={18} />, title: "Verified Landlords", desc: "Every landlord is vetted. Only serious, student-friendly properties." },
              ].map((f) => (
                <div key={f.title} className="flex gap-4 items-start">
                  <div className="w-9 h-9 rounded-xl bg-purple-600/20 flex items-center justify-center text-purple-400 shrink-0 mt-0.5">
                    {f.icon}
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-100 mb-0.5">{f.title}</h3>
                    <p className="text-slate-400 text-sm leading-relaxed">{f.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-col items-center gap-4">
            <StudentBrowseMock />
            <MatchesPreviewMock />
          </div>
        </div>
      </motion.section>

      <div className="section-divider mx-auto w-full max-w-7xl" />

      {/* For Landlords — reversed split layout */}
      <motion.section
        id="landlords"
        className="px-6 py-24 relative z-10"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-80px" }}
        variants={sectionFade}
      >
        <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-12 lg:gap-20 items-center">
          <div className="flex flex-col items-center gap-4 md:order-1 order-2">
            <LandlordApplicantMock />
            <ListingWizardMock />
          </div>
          <div className="md:order-2 order-1">
            <div className="tag tag-purple text-xs mb-6">
              <Building2 size={14} /> For Landlords
            </div>
            <h2
              className="text-3xl sm:text-4xl font-bold text-slate-100 mb-4"
              style={{ fontFamily: "var(--font-bricolage)" }}
            >
              Fill vacancies faster
            </h2>
            <p className="text-slate-400 mb-8 leading-relaxed">
              Reduce vacancy and risk with pre-screened student tenants matched
              to your requirements.
            </p>
            <div className="space-y-5">
              {[
                { icon: <CheckCircle size={18} />, title: "Pre-Screened Students", desc: "See verified students who match your criteria before opening conversations." },
                { icon: <DollarSign size={18} />, title: "Funding Transparency", desc: "Know how tenants pay — job, parents, financial aid — before you connect." },
                { icon: <Clock size={18} />, title: "Structured Workflow", desc: "From interest to signed lease, a guided process that reduces back-and-forth." },
              ].map((f) => (
                <div key={f.title} className="flex gap-4 items-start">
                  <div className="w-9 h-9 rounded-xl bg-purple-600/20 flex items-center justify-center text-purple-400 shrink-0 mt-0.5">
                    {f.icon}
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-100 mb-0.5">{f.title}</h3>
                    <p className="text-slate-400 text-sm leading-relaxed">{f.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.section>

      <div className="section-divider mx-auto w-full max-w-7xl" />

      {/* How It Works — dual track */}
      <motion.section
        id="how-it-works"
        className="px-6 py-24 relative z-10"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-80px" }}
        variants={sectionFade}
      >
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2
              className="text-3xl sm:text-4xl font-bold text-slate-100 mb-4"
              style={{ fontFamily: "var(--font-bricolage)" }}
            >
              How It Works
            </h2>
            <p className="text-slate-400 max-w-lg mx-auto text-lg">
              A structured path from first browse to signed lease — for both sides.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 lg:gap-16">
            {/* Student track */}
            <div>
              <div className="flex items-center gap-2 mb-8">
                <div className="w-8 h-8 rounded-lg bg-purple-600/20 flex items-center justify-center text-purple-400">
                  <GraduationCap size={18} />
                </div>
                <span className="font-semibold text-slate-200">Student</span>
              </div>
              <div className="space-y-0">
                {[
                  { num: "1", icon: <Search size={16} />, title: "Browse homes near campus", desc: "See only properties that match your budget, term dates, and preferences. Each card shows a match score." },
                  { num: "2", icon: <Heart size={16} />, title: "Express interest", desc: "Swipe right on properties you like. Your verified profile is sent to the landlord automatically." },
                  { num: "3", icon: <FileText size={16} />, title: "Get approved and sign your lease", desc: "Once approved, chat with the landlord, schedule tours, and move through each stage to a signed lease." },
                ].map((step, i) => (
                  <div key={step.num} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="w-8 h-8 rounded-full bg-purple-600 flex items-center justify-center text-white font-bold text-sm shrink-0">
                        {step.num}
                      </div>
                      {i < 2 && <div className="w-px flex-1 bg-dark-600 my-2" />}
                    </div>
                    <div className="pb-8">
                      <h3 className="font-semibold text-slate-100 mb-1 flex items-center gap-2">
                        {step.icon} {step.title}
                      </h3>
                      <p className="text-slate-400 text-sm leading-relaxed">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Landlord track */}
            <div>
              <div className="flex items-center gap-2 mb-8">
                <div className="w-8 h-8 rounded-lg bg-purple-600/20 flex items-center justify-center text-purple-400">
                  <Building2 size={18} />
                </div>
                <span className="font-semibold text-slate-200">Landlord</span>
              </div>
              <div className="space-y-0">
                {[
                  { num: "1", icon: <Home size={16} />, title: "List your property", desc: "Add your property in minutes with a guided 6-step wizard. Upload photos and ownership documents." },
                  { num: "2", icon: <Users size={16} />, title: "Review applicants", desc: "See pre-screened students who already match your requirements. Review profiles, funding, and verification status." },
                  { num: "3", icon: <FileText size={16} />, title: "Approve, chat, and create leases", desc: "Approve the right tenants, message them directly, and move through structured stages to a signed lease." },
                ].map((step, i) => (
                  <div key={step.num} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="w-8 h-8 rounded-full bg-purple-600 flex items-center justify-center text-white font-bold text-sm shrink-0">
                        {step.num}
                      </div>
                      {i < 2 && <div className="w-px flex-1 bg-dark-600 my-2" />}
                    </div>
                    <div className="pb-8">
                      <h3 className="font-semibold text-slate-100 mb-1 flex items-center gap-2">
                        {step.icon} {step.title}
                      </h3>
                      <p className="text-slate-400 text-sm leading-relaxed">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Convergence */}
          <div className="mt-4 text-center">
            <div className="inline-flex items-center gap-3 glass-card rounded-2xl px-6 py-4">
              <div className="w-10 h-10 rounded-full bg-purple-600 flex items-center justify-center text-white">
                <CheckCircle size={20} />
              </div>
              <div className="text-left">
                <div className="font-semibold text-slate-100">Lease signed</div>
                <div className="text-sm text-slate-400">Both sides meet at the finish line</div>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      <div className="section-divider mx-auto w-full max-w-7xl" />

      {/* Trust strip */}
      <motion.section
        className="px-6 py-16 relative z-10"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-80px" }}
        variants={sectionFade}
      >
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
          {[
            { value: "Verified", label: "Landlords & Students" },
            { value: "6-Step", label: "Listing Wizard" },
            { value: "Term-Aligned", label: "Lease Scheduling" },
            { value: "Guided", label: "Interest to Lease" },
          ].map((stat) => (
            <div key={stat.label} className="text-center">
              <div
                className="text-2xl sm:text-3xl font-bold text-slate-100 mb-1"
                style={{ fontFamily: "var(--font-bricolage)" }}
              >
                {stat.value}
              </div>
              <div className="text-sm text-slate-500">{stat.label}</div>
            </div>
          ))}
        </div>
      </motion.section>

      <div className="section-divider mx-auto w-full max-w-7xl" />

      {/* Final CTA */}
      <motion.section
        className="px-6 py-24 relative z-10"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-80px" }}
        variants={sectionFade}
      >
        <div className="max-w-2xl mx-auto text-center">
          <h2
            className="text-3xl sm:text-4xl font-bold text-slate-100 mb-4"
            style={{ fontFamily: "var(--font-bricolage)" }}
          >
            Ready to find your place?
          </h2>


          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            {session ? (
              <button
                onClick={() => handleNavigate(appUrl)}
                className="btn btn-primary py-4 px-8 text-base"
              >
                Go to App <ArrowRight size={18} />
              </button>
            ) : (
              <>
                <button
                  onClick={() => handleNavigate("/auth")}
                  className="btn btn-primary py-4 px-8 text-base"
                >
                  <GraduationCap size={18} /> I&apos;m a Student
                </button>
                <button
                  onClick={() => handleNavigate("/auth")}
                  className="btn btn-secondary py-4 px-8 text-base border border-dark-500"
                >
                  <Building2 size={18} /> I Own Property
                </button>
              </>
            )}
          </div>
        </div>
      </motion.section>

      {/* Footer */}
      <footer className="px-6 py-10 border-t border-dark-700 relative z-10">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Image src="/logo.svg" alt="LiveMatch" width={24} height={24} />
            <span className="font-medium text-slate-400" style={{ fontFamily: "var(--font-bricolage)" }}>LiveMatch</span>
            <span className="text-slate-600 text-sm">Off-campus housing built for college life.</span>
          </div>
          <div className="flex items-center gap-6 text-sm text-slate-500">
            <a href="#students" className="hover:text-slate-300 transition-colors">Students</a>
            <a href="#landlords" className="hover:text-slate-300 transition-colors">Landlords</a>
            <a href="#how-it-works" className="hover:text-slate-300 transition-colors">How It Works</a>
            <span>&copy; 2026 LiveMatch</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
