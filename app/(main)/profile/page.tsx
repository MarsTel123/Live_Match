"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useAppStore } from "../../store";
import Header from "../../components/Header";
import {
  User,
  LogOut,
  ChevronRight,
  Home,
  Users,
  Heart,
  Shield,
  DollarSign,
  MapPin,
  Calendar,
  Sliders,
  Edit2,
  Camera,
  FileText,
  MessageCircle,
} from "lucide-react";

export default function ProfilePage() {
  const router = useRouter();
  const { data: session } = useSession();
  const {
    currentUser,
    logout,
    savedHomes,
    matches,
    userType,
    leaseContracts,
    messages,
  } = useAppStore();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const isLandlord = userType === "landlord" || session?.user?.userType === "landlord" || currentUser?.userType === "landlord";

  // Get user data from session (preferred) or fall back to Zustand store
  const userName = session?.user?.name || currentUser?.name || "User";
  const userEmail = session?.user?.email || currentUser?.email;
  const userPhoto = session?.user?.image || currentUser?.photos?.[0];

  const handleLogout = async () => {
    // Clear Zustand store
    logout();
    // Sign out of NextAuth session
    await signOut({ callbackUrl: "/" });
  };

  const messageConversationCount = new Set(messages.map((m) => m.matchId)).size;

  const stats = isLandlord
    ? [
        { label: "Contracts", value: leaseContracts.length, icon: <FileText size={18} /> },
        { label: "Messages", value: messageConversationCount, icon: <MessageCircle size={18} /> },
      ]
    : [
        { label: "Saved", value: savedHomes.length, icon: <Heart size={18} /> },
        { label: "Matches", value: matches.length, icon: <Users size={18} /> },
      ];

  const menuItems = isLandlord
    ? [
        {
          section: "Landlord",
          items: [
            {
              label: "Lease Contracts",
              href: "/contracts",
              icon: <FileText size={20} />,
              description: "View and manage lease contracts",
            },
          ],
        },
        {
          section: "Account",
          items: [
            {
              label: "Edit Profile",
              href: "/profile/edit",
              icon: <Edit2 size={20} />,
              description: "Name, bio, photos",
            },
            {
              label: "Privacy & Safety",
              href: "/profile/safety",
              icon: <Shield size={20} />,
              description: "Blocked users, data",
            },
          ],
        },
      ]
    : [
        {
          section: "Preferences",
          items: [
            {
              label: "Search Preferences",
              href: "/preferences",
              icon: <Sliders size={20} />,
              description: "Budget, location, must-haves",
            },
            {
              label: "Lifestyle Profile",
              href: "/profile/lifestyle",
              icon: <User size={20} />,
              description: "For roommate matching",
            },
          ],
        },
        {
          section: "Account",
          items: [
            {
              label: "Edit Profile",
              href: "/profile/edit",
              icon: <Edit2 size={20} />,
              description: "Name, bio, photos",
            },
            {
              label: "Privacy & Safety",
              href: "/profile/safety",
              icon: <Shield size={20} />,
              description: "Blocked users, data",
            },
          ],
        },
      ];

  return (
    <div className="min-h-screen flex flex-col">
      <Header title="Profile" />

      <main className="flex-1 px-4 py-6">
        {/* Profile Header */}
        <motion.div
          className="card p-6 mb-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex items-center gap-4 mb-6">
            <div className="relative">
              <div className="w-20 h-20 rounded-full bg-purple-600/20 border border-purple-500/30 flex items-center justify-center overflow-hidden">
                {userPhoto ? (
                  <img
                    src={userPhoto}
                    alt={userName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-3xl text-purple-400">
                    {userName.charAt(0)}
                  </span>
                )}
              </div>
              <button className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-purple-600 text-white flex items-center justify-center shadow-lg">
                <Camera size={14} />
              </button>
            </div>
            <div className="flex-1">
              <h2
                className="text-xl font-bold text-slate-100"
                style={{ fontFamily: "var(--font-bricolage)" }}
              >
                {userName}
              </h2>
              <p className="text-slate-400 text-sm">{userEmail}</p>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="flex gap-4">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="flex-1 flex items-center gap-3 p-3 bg-dark-700 rounded-xl border border-dark-600"
              >
                <div className="w-10 h-10 rounded-full bg-dark-600 flex items-center justify-center text-purple-400">
                  {stat.icon}
                </div>
                <div>
                  <p className="text-xl font-bold text-slate-100">
                    {stat.value}
                  </p>
                  <p className="text-xs text-slate-400">{stat.label}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Current Preferences (tenant) or Landlord Summary */}
        <motion.div
          className="card p-4 mb-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          {isLandlord ? (
            <>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-slate-100">Your listings</h3>
                <button
                  onClick={() => router.push("/contracts")}
                  className="text-purple-400 text-sm font-medium"
                >
                  Manage
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center gap-2 text-sm">
                  <FileText size={16} className="text-slate-500" />
                  <span className="text-slate-300">
                    {leaseContracts.length} contract
                    {leaseContracts.length !== 1 ? "s" : ""}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <MapPin size={16} className="text-slate-500" />
                  <span className="text-slate-300">
                    {currentUser?.propertyAddress || "No property added"}
                  </span>
                </div>
              </div>
              {leaseContracts.length > 0 && (
                <div className="mt-3 pt-3 border-t border-dark-600">
                  <p className="text-xs text-slate-500 mb-2">Recent contracts</p>
                  <div className="flex flex-wrap gap-1">
                    {leaseContracts.slice(0, 3).map((c) => (
                      <span
                        key={c.id}
                        className="tag tag-purple text-xs"
                        title={c.propertyAddress}
                      >
                        {c.propertyAddress?.slice(0, 20) || c.id.slice(0, 8)}
                        {(c.propertyAddress?.length ?? 0) > 20 ? "…" : ""}
                      </span>
                    ))}
                    {leaseContracts.length > 3 && (
                      <span className="tag text-xs">
                        +{leaseContracts.length - 3} more
                      </span>
                    )}
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-slate-100">Your Preferences</h3>
                <button
                  onClick={() => router.push("/preferences")}
                  className="text-purple-400 text-sm font-medium"
                >
                  Edit
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center gap-2 text-sm">
                  <DollarSign size={16} className="text-slate-500" />
                  <span className="text-slate-300">
                    $
                    {currentUser?.preferences.budgetMin?.toLocaleString() ||
                      "1,000"}{" "}
                    - $
                    {currentUser?.preferences.budgetMax?.toLocaleString() ||
                      "3,000"}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <MapPin size={16} className="text-slate-500" />
                  <span className="text-slate-300">
                    {currentUser?.preferences.locationRadius || 15} mi radius
                  </span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Calendar size={16} className="text-slate-500" />
                  <span className="text-slate-300">
                    {currentUser?.preferences.moveInDate
                      ? new Date(
                          currentUser.preferences.moveInDate,
                        ).toLocaleDateString("en-US", {
                          month: "short",
                          year: "numeric",
                        })
                      : "Flexible"}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Home size={16} className="text-slate-500" />
                  <span className="text-slate-300 capitalize">
                    {currentUser?.preferences.lookingFor?.replace("_", " ") ||
                      "Both"}
                  </span>
                </div>
              </div>
              {currentUser?.preferences.mustHaves &&
                currentUser.preferences.mustHaves.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-dark-600">
                    <p className="text-xs text-slate-500 mb-2">Must-haves:</p>
                    <div className="flex flex-wrap gap-1">
                      {currentUser.preferences.mustHaves.slice(0, 4).map((item) => (
                        <span key={item} className="tag tag-purple text-xs">
                          {item}
                        </span>
                      ))}
                      {currentUser.preferences.mustHaves.length > 4 && (
                        <span className="tag text-xs">
                          +{currentUser.preferences.mustHaves.length - 4}
                        </span>
                      )}
                    </div>
                  </div>
                )}
            </>
          )}
        </motion.div>

        {/* Menu Sections */}
        {menuItems.map((section, sectionIndex) => (
          <motion.div
            key={section.section}
            className="mb-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 + sectionIndex * 0.05 }}
          >
            <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-2 px-1">
              {section.section}
            </h3>
            <div className="card overflow-hidden">
              {section.items.map((item, itemIndex) => (
                <button
                  key={item.label}
                  onClick={() => router.push(item.href)}
                  className={`w-full flex items-center gap-4 p-4 hover:bg-dark-700 transition-colors text-left ${
                    itemIndex < section.items.length - 1
                      ? "border-b border-dark-600"
                      : ""
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-dark-700 flex items-center justify-center text-slate-400">
                    {item.icon}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-slate-100">{item.label}</p>
                    <p className="text-sm text-slate-500">{item.description}</p>
                  </div>
                  <ChevronRight size={20} className="text-slate-500" />
                </button>
              ))}
            </div>
          </motion.div>
        ))}

        {/* Logout Button */}
        <motion.button
          onClick={() => setShowLogoutConfirm(true)}
          className="w-full flex items-center justify-center gap-2 py-4 text-rose font-medium hover:bg-rose/10 rounded-xl transition-colors"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          <LogOut size={20} />
          Sign Out
        </motion.button>

        {/* Logout Confirmation */}
        {showLogoutConfirm && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-dark-950/80"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <motion.div
              className="card p-6 max-w-sm w-full"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
            >
              <h3 className="text-lg font-bold text-slate-100 mb-2">
                Sign Out?
              </h3>
              <p className="text-slate-400 mb-6">
                You'll need to sign in again to access your{" "}
                {isLandlord ? "contracts and messages" : "saved homes and matches"}.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowLogoutConfirm(false)}
                  className="btn btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  onClick={handleLogout}
                  className="btn flex-1 bg-rose text-white hover:bg-rose/90"
                >
                  Sign Out
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </main>
    </div>
  );
}
