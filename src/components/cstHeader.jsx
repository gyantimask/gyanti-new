'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  FaBars,
  FaBell,
  FaComments,
  FaKey,
  FaSearch,
  FaSignOutAlt,
  FaTimes,
  FaUser,
} from 'react-icons/fa';

export default function CstHeader({ user: propUser }) {
  const [user, setUser] = useState(propUser || null);
  const [notifCount, setNotifCount] = useState(0);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const profileMenuRef = useRef(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (propUser) {
      setUser(propUser);
      return;
    }

    try {
      const userData = localStorage.getItem('customer');
      if (userData) {
        const parsedUser = JSON.parse(userData);
        setUser((prevUser) =>
          JSON.stringify(prevUser) !== JSON.stringify(parsedUser)
            ? parsedUser
            : prevUser
        );
      }
    } catch (error) {
      console.error('Error parsing customer data in Header:', error);
    }

    try {
      const c = parseInt(sessionStorage.getItem('cst_notif_count') || '0', 10);
      setNotifCount(isNaN(c) ? 0 : c);
    } catch (e) { }
  }, [propUser]);

  useEffect(() => {
    const handler = (e) => {
      const count = e?.detail?.count;
      if (typeof count === 'number') {
        setNotifCount(count);
      } else {
        try {
          const c = parseInt(sessionStorage.getItem('cst_notif_count') || '0', 10);
          setNotifCount(isNaN(c) ? 0 : c);
        } catch (err) { }
      }
    };

    window.addEventListener('cst-notif-update', handler);
    return () => window.removeEventListener('cst-notif-update', handler);
  }, []);

  // Close desktop dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target)
      ) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    document.body.style.overflow = showSidebar ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [showSidebar]);

  const handleLogout = () => {
    localStorage.removeItem('customer');
    localStorage.removeItem('cst_token');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    sessionStorage.removeItem('customer');
    sessionStorage.removeItem('user');
    sessionStorage.removeItem('isLoggingOut');

    setShowProfileMenu(false);
    setShowSidebar(false);

    if (typeof window !== 'undefined') {
      window.location.replace('/cst/login');
    } else {
      router.push('/cst/login');
    }
  };

  if (pathname === '/cst/login') return null;

  const userInitial = user?.name?.charAt(0)?.toUpperCase() || 'U';
  const userName = user?.name || 'User';

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-3">
        {/* Left: Mobile Menu Toggle + Logo */}
        <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
          <button
            type="button"
            onClick={() => setShowSidebar(true)}
            className="p-2 -ml-1 rounded-lg hover:bg-gray-100 active:bg-gray-200 md:hidden transition-colors"
            aria-label="Open menu"
          >
            <FaBars className="text-gray-700 text-lg" />
          </button>

          <h1 className="text-xl sm:text-2xl font-bold text-blue-700 tracking-tight truncate pl-12 md:pl-0">
            MPCPL
          </h1>
        </div>

        {/* Center: Search Bar (Tablet & Desktop - Dashboard only) */}
        {pathname === '/cst/cstdashboard' && (
          <div className="hidden md:flex items-center flex-1 max-w-md mx-4">
            <div className="relative w-full flex">
              <input
                type="text"
                placeholder="Search requests, drivers..."
                className="w-full border border-gray-300 rounded-l-lg pl-3 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <button
                type="button"
                className="bg-gray-50 hover:bg-gray-100 border border-l-0 border-gray-300 px-3.5 rounded-r-lg text-gray-500 transition-colors"
                aria-label="Support chat"
              >
                <FaComments className="text-base" />
              </button>
            </div>
          </div>
        )}

        {/* Right: Notifications & Profile */}
        <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
          {/* Notification Bell (Visible on all screens) */}
          <button
            type="button"
            className="relative p-2 rounded-lg hover:bg-gray-100 active:bg-gray-200 transition-colors"
            aria-label="Notifications"
          >
            <FaBell className="text-gray-600 text-lg" />
            {notifCount > 0 && (
              <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center bg-red-500 text-white text-[10px] font-semibold rounded-full leading-none">
                {notifCount > 99 ? '99+' : notifCount}
              </span>
            )}
          </button>

          {/* Desktop Profile Dropdown */}
          <div className="relative hidden md:block" ref={profileMenuRef}>
            <button
              type="button"
              onClick={() => setShowProfileMenu((prev) => !prev)}
              className="flex items-center gap-2.5 p-1 pr-2 rounded-full hover:bg-gray-100 transition-colors"
            >
              <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-semibold">
                {userInitial}
              </div>
              <span className="text-gray-800 text-sm font-medium max-w-[120px] truncate">
                {userName}
              </span>
            </button>

            {showProfileMenu && (
              <div className="absolute right-0 mt-2 w-56 bg-white border border-gray-200 rounded-xl shadow-lg py-1.5 z-50">
                <div className="px-4 py-2 border-b border-gray-100">
                  <p className="text-sm font-semibold text-gray-800 truncate">
                    {userName}
                  </p>
                  <p className="text-xs text-gray-500 truncate">
                    {user?.email || 'Customer Account'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    router.push('/cst/cstprofile');
                    setShowProfileMenu(false);
                  }}
                  className="flex items-center gap-2.5 px-4 py-2.5 w-full text-left text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                >
                  <FaUser className="text-gray-400" /> My Profile
                </button>
                <button
                  type="button"
                  onClick={() => {
                    router.push('/cst/change-password');
                    setShowProfileMenu(false);
                  }}
                  className="flex items-center gap-2.5 px-4 py-2.5 w-full text-left text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                >
                  <FaKey className="text-gray-400" /> Change Password
                </button>
                <div className="border-t border-gray-100 my-1" />
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-2.5 px-4 py-2.5 w-full text-left text-sm text-red-600 hover:bg-red-50 transition-colors"
                >
                  <FaSignOutAlt /> Sign Out
                </button>
              </div>
            )}
          </div>

          {/* Mobile Avatar Button (opens drawer) */}
          <button
            type="button"
            onClick={() => setShowSidebar(true)}
            className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-semibold md:hidden active:scale-95 transition-transform"
            aria-label="Open profile menu"
          >
            {userInitial}
          </button>
        </div>
      </div>

      {/* Mobile Backdrop */}
      {showSidebar && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-[1px] z-40 md:hidden"
          onClick={() => setShowSidebar(false)}
        />
      )}

      {/* Mobile Slide-Over Drawer */}
      <aside
        className={`fixed top-0 right-0 w-[280px] max-w-[85vw] h-full bg-white shadow-2xl z-50 flex flex-col md:hidden transform transition-transform duration-200 ease-out ${showSidebar ? 'translate-x-0' : 'translate-x-full pointer-events-none'
          }`}
      >
        <div className="flex items-center justify-between px-4 py-4 border-b border-gray-100 bg-blue-50/50">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-semibold shrink-0">
              {userInitial}
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-gray-800 truncate">
                {userName}
              </h2>
              <p className="text-xs text-gray-500 truncate">
                {user?.email || 'Customer Profile'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowSidebar(false)}
            className="p-2 rounded-lg hover:bg-gray-200/60 text-gray-600"
            aria-label="Close menu"
          >
            <FaTimes className="text-lg" />
          </button>
        </div>

        <nav className="flex-1 flex flex-col p-3 gap-1 overflow-y-auto">
          <button
            type="button"
            onClick={() => {
              router.push('/cst/cstprofile');
              setShowSidebar(false);
            }}
            className="flex items-center gap-3 px-3 py-3 text-sm font-medium text-gray-700 hover:bg-blue-50 hover:text-blue-700 rounded-lg transition-colors"
          >
            <FaUser className="text-gray-400" /> My Profile
          </button>
          <button
            type="button"
            onClick={() => {
              router.push('/cst/change-password');
              setShowSidebar(false);
            }}
            className="flex items-center gap-3 px-3 py-3 text-sm font-medium text-gray-700 hover:bg-blue-50 hover:text-blue-700 rounded-lg transition-colors"
          >
            <FaKey className="text-gray-400" /> Change Password
          </button>

          <div className="flex items-center justify-between px-3 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-lg">
            <div className="flex items-center gap-3">
              <FaBell className="text-gray-400" />
              <span>Notifications</span>
            </div>
            <span className="bg-red-500 text-white text-xs font-semibold px-2 py-0.5 rounded-full">
              {notifCount}
            </span>
          </div>
        </nav>

        <div className="p-3 border-t border-gray-100">
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 w-full px-3 py-2.5 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
          >
            <FaSignOutAlt /> Sign Out
          </button>
        </div>
      </aside>
    </header>
  );
}