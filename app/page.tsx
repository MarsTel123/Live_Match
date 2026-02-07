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
} from "lucide-react";
import { useAppStore } from "./store";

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

  const studentFeatures = [
    {
      icon: <GraduationCap size={24} />,
      title: "Campus-Centered Search",
      description:
        "Browse listings pre-filtered by your school, budget, and term dates",
    },
    {
      icon: <Calendar size={24} />,
      title: "Academic Calendar Aware",
      description:
        "Find housing aligned with your school terms, not arbitrary dates",
    },
    {
      icon: <Shield size={24} />,
      title: "Verified Landlords",
      description:
        "Every landlord is vetted. Only serious, student-friendly properties.",
    },
  ];

  const landlordFeatures = [
    {
      icon: <CheckCircle size={24} />,
      title: "Pre-Screened Students",
      description:
        "See verified students who match your criteria before opening conversations",
    },
    {
      icon: <DollarSign size={24} />,
      title: "Funding Transparency",
      description:
        "Know how tenants pay — job, parents, financial aid — before you connect",
    },
    {
      icon: <Clock size={24} />,
      title: "Structured Workflow",
      description:
        "From interest to signed lease, a guided process that reduces back-and-forth",
    },
  ];

  const benefits = [
    { icon: <MapPin size={16} />, text: "UCLA & USC" },
    { icon: <Shield size={16} />, text: ".edu verified" },
    { icon: <Calendar size={16} />, text: "Term-aligned" },
  ];

  const handleNavigate = (path: string) => {
    setMenuOpen(false);
    router.push(path);
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-radial pattern-grid relative overflow-hidden">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-purple-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-purple-700/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-purple-800/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute top-1/4 left-0 right-0 glow-line opacity-30" />

      {/* Nav */}
      <motion.header
        className="sticky top-0 z-50 px-6 py-4 bg-dark-950/80 backdrop-blur-xl border-b border-dark-700/50"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className="max-w-6xl mx-auto flex items-center justify-between">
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
            <a
              href="#students"
              className="text-slate-400 hover:text-slate-100 transition-colors text-sm font-medium"
            >
              For Students
            </a>
            <a
              href="#landlords"
              className="text-slate-400 hover:text-slate-100 transition-colors text-sm font-medium"
            >
              For Landlords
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
              <>
                <button
                  onClick={() => handleNavigate("/auth?mode=login")}
                  className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-slate-100 transition-colors"
                >
                  Sign In
                </button>
                <button
                  onClick={() => handleNavigate("/auth")}
                  className="btn btn-primary text-sm py-2 px-4"
                >
                  Get Started
                </button>
              </>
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
              <a
                href="#students"
                onClick={() => setMenuOpen(false)}
                className="text-slate-300 hover:text-slate-100 transition-colors py-2"
              >
                For Students
              </a>
              <a
                href="#landlords"
                onClick={() => setMenuOpen(false)}
                className="text-slate-300 hover:text-slate-100 transition-colors py-2"
              >
                For Landlords
              </a>
              <div className="border-t border-dark-700 pt-4 flex flex-col gap-3">
                {session ? (
                  <>
                    <button
                      onClick={() => handleNavigate(appUrl)}
                      className="btn btn-primary w-full py-3"
                    >
                      Go to App
                    </button>
                    <button
                      onClick={handleSignOut}
                      className="btn btn-secondary w-full py-3 text-rose"
                    >
                      <LogOut size={16} /> Sign Out
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => handleNavigate("/auth?mode=login")}
                      className="btn btn-secondary w-full py-3"
                    >
                      Sign In
                    </button>
                    <button
                      onClick={() => handleNavigate("/auth")}
                      className="btn btn-primary w-full py-3"
                    >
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
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-16 relative z-10">
        <motion.div
          className="text-center mb-8 relative z-10"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          <h1
            className="text-4xl sm:text-5xl lg:text-6xl font-extrabold mb-4"
            style={{ fontFamily: "var(--font-bricolage)" }}
          >
            <span className="text-slate-100">Off-Campus Housing </span>
            <br />
            <span className="text-gradient">Built for College</span>
          </h1>
          <p className="text-lg sm:text-xl text-slate-400 max-w-xl mx-auto leading-relaxed">
            Stop scrolling Zillow. Find housing that fits your school schedule,
            student budget, and campus life.
          </p>
        </motion.div>

        <motion.div
          className="flex flex-wrap justify-center gap-3 mb-10"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          {benefits.map((benefit, i) => (
            <motion.div
              key={i}
              className="tag tag-purple"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.5 + i * 0.1 }}
            >
              {benefit.icon} {benefit.text}
            </motion.div>
          ))}
        </motion.div>

        {/* Dual CTAs */}
        <motion.div
          className="flex flex-col sm:flex-row gap-4 w-full max-w-md relative z-10"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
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
                className="btn btn-secondary flex-1 text-center py-4 text-base"
              >
                <Building2 size={18} /> I Own Property
              </button>
            </>
          )}
        </motion.div>
      </div>

      {/* For Students */}
      <motion.div
        id="students"
        className="px-6 py-16 relative z-10"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
      >
        <div className="max-w-4xl mx-auto">
          <motion.h2
            className="text-2xl sm:text-3xl font-bold text-slate-100 text-center mb-2"
            style={{ fontFamily: "var(--font-bricolage)" }}
          >
            For Students
          </motion.h2>
          <p className="text-slate-400 text-center mb-10 max-w-lg mx-auto">
            Housing that understands your academic life, student budget, and
            campus proximity needs
          </p>
          <div className="grid md:grid-cols-3 gap-6">
            {studentFeatures.map((feature, index) => (
              <motion.div
                key={feature.title}
                className="glass-card rounded-2xl p-6 text-center group hover:border-purple-600/50 transition-all duration-300"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.9 + index * 0.15 }}
                whileHover={{ y: -5 }}
              >
                <div className="w-14 h-14 rounded-2xl bg-purple-600/20 flex items-center justify-center text-purple-400 mx-auto mb-4 group-hover:bg-purple-600/30 transition-colors">
                  {feature.icon}
                </div>
                <h3 className="font-semibold text-slate-100 mb-2 text-lg">
                  {feature.title}
                </h3>
                <p className="text-slate-400 text-sm leading-relaxed">
                  {feature.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* For Landlords */}
      <motion.div
        id="landlords"
        className="px-6 py-16 relative z-10"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.1 }}
      >
        <div className="max-w-4xl mx-auto">
          <motion.h2
            className="text-2xl sm:text-3xl font-bold text-slate-100 text-center mb-2"
            style={{ fontFamily: "var(--font-bricolage)" }}
          >
            For Landlords
          </motion.h2>
          <p className="text-slate-400 text-center mb-10 max-w-lg mx-auto">
            Reduce vacancy and risk with pre-screened student tenants matched to
            your requirements
          </p>
          <div className="grid md:grid-cols-3 gap-6">
            {landlordFeatures.map((feature, index) => (
              <motion.div
                key={feature.title}
                className="glass-card rounded-2xl p-6 text-center group hover:border-purple-600/50 transition-all duration-300"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.2 + index * 0.15 }}
                whileHover={{ y: -5 }}
              >
                <div className="w-14 h-14 rounded-2xl bg-purple-600/20 flex items-center justify-center text-purple-400 mx-auto mb-4 group-hover:bg-purple-600/30 transition-colors">
                  {feature.icon}
                </div>
                <h3 className="font-semibold text-slate-100 mb-2 text-lg">
                  {feature.title}
                </h3>
                <p className="text-slate-400 text-sm leading-relaxed">
                  {feature.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* How it Works */}
      <div className="px-6 py-16 relative z-10">
        <div className="max-w-3xl mx-auto">
          <h2
            className="text-2xl sm:text-3xl font-bold text-slate-100 text-center mb-10"
            style={{ fontFamily: "var(--font-bricolage)" }}
          >
            How It Works
          </h2>
          <div className="space-y-6">
            {[
              {
                num: "1",
                title: "Students browse & express interest",
                desc: "See only properties near your campus that match your budget, term dates, and landlord criteria. Swipe right to express interest.",
              },
              {
                num: "2",
                title: "Landlords review & approve",
                desc: "See pre-screened students who already match your requirements. Approve to open a conversation.",
              },
              {
                num: "3",
                title: "Guided path to lease signing",
                desc: "From intro call to virtual tour to application to signed lease — a structured workflow, not endless DMs.",
              },
            ].map((step, i) => (
              <motion.div
                key={i}
                className="flex gap-4 items-start"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 1.4 + i * 0.15 }}
              >
                <div className="w-10 h-10 rounded-full bg-purple-600 flex items-center justify-center text-white font-bold text-lg shrink-0">
                  {step.num}
                </div>
                <div>
                  <h3 className="font-semibold text-slate-100 mb-1">
                    {step.title}
                  </h3>
                  <p className="text-slate-400 text-sm leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="px-6 py-8 text-center text-slate-500 text-sm border-t border-dark-700 relative z-10">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Image src="/logo.svg" alt="LiveMatch" width={24} height={24} />
          <span className="font-medium text-slate-400">LiveMatch</span>
        </div>
        <p>Off-campus housing built for college life. UCLA & USC.</p>
        <p className="mt-1">© 2026 LiveMatch</p>
      </footer>
    </div>
  );
}
