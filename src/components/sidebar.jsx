// src/components/sidebar.jsx
"use client";
import { useSession } from '@/context/SessionContext';
import Link from "next/link";
import { usePathname } from "next/navigation";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FaBars,
  FaBox,
  FaBuilding,
  FaClipboard,
  FaClock,
  FaCog,
  FaExchangeAlt,
  FaFileAlt,
  FaFileInvoice,
  FaHistory,
  FaHome,
  FaIndustry,
  FaMoneyBill,
  FaPaw,
  FaShieldAlt,
  FaSignOutAlt,
  FaStickyNote,
  FaTimes,
  FaTruck,
  FaTruckMoving,
  FaUsers,
  FaUserTie,
  FaWarehouse,
} from "react-icons/fa";

// Static data को component से बाहर रखने पर हर render में दोबारा नहीं बनता
const MENU_ITEMS = [
  { name: "Dashboard", icon: FaHome, module: "dashboard", path: "/dashboard" },
  { name: "Customers", icon: FaUsers, module: "customers", path: "/customers" },
  { name: "Purchase Request", icon: FaFileInvoice, module: "filling_requests", path: "/filling-requests" },
  { name: "Stock", icon: FaUsers, module: "stock", path: "/stock" },
  { name: "Stock History", icon: FaHistory, module: "stock_history", path: "/stock-history" },
  { name: "Stock Requests", icon: FaClipboard, module: "stock_requests", path: "/stock-requests" },
  { name: "Stock Transfer", icon: FaExchangeAlt, module: "stock_transfers", path: "/stock-transfers" },
  { name: "Loading Stations", icon: FaTruck, module: "loading_stations", path: "/loading-stations" },
  { name: "Schedule Prices", icon: FaMoneyBill, module: "schedule_price", path: "/schedule-price" },
  { name: "Products", icon: FaBox, module: "products", path: "/products" },
  { name: "Employees", icon: FaUserTie, module: "employees", path: "/employees" },
  { name: "Attendance", icon: FaClock, module: "attendance", path: "/attendance/dashboard" },
  { name: "HR Dashboard", icon: FaUsers, module: "hr_dashboard", path: "/hr-dashboard" },
  { name: "Suppliers", icon: FaBuilding, module: "suppliers", path: "/suppliers" },
  { name: "Parking", icon: FaBuilding, module: "vendors", path: "/packing" },
  { name: "Transporters", icon: FaTruck, module: "transporters", path: "/transporters" },
  { name: "NB Accounts", icon: FaClipboard, module: "nb_balance", path: "/nb-balance" },
  { name: "NB Expenses", icon: FaMoneyBill, module: "nb_expenses", path: "/nb-expenses" },
  { name: "NB Stock", icon: FaBox, module: "nb_stock", path: "/nb-stock" },
  { name: "Reports", icon: FaFileAlt, module: "reports", path: "/reports" },
  { name: "Agent Management", icon: FaUserTie, module: "agent_management", path: "/agent-management" },
  { name: "Vehicles", icon: FaTruckMoving, module: "vehicles", path: "/vehicles" },
  { name: "LR Management", icon: FaClipboard, module: "lr_management", path: "/lr-list" },
  { name: "SHIPMENT", icon: FaHistory, module: "history", path: "/loading-unloading-history" },
  { name: "Tanker History", icon: FaHistory, module: "tanker_history", path: "/tanker-history" },
  { name: "Deepo History", icon: FaHistory, module: "deepo_history", path: "/deepo-history" },
  { name: "Vouchers", icon: FaFileInvoice, module: "vouchers", path: "/voucher-wallet-driver" },
  { name: "Remarks", icon: FaStickyNote, module: "remarks", path: "/deepo-items" },
  { name: "Tank Allocation", icon: FaExchangeAlt, module: "tanker_allocation", path: "/manufacturing/tank-allocation" },
  { name: "Batch Production", icon: FaIndustry, module: "manufacturing_entry", path: "/manufacturing/production" },
  { name: "Manufacturing Transfer", icon: FaExchangeAlt, module: "manufacturing_transfer", path: "/manufacturing/tank-to-station" },
  { name: "Tank Master", icon: FaWarehouse, module: "manufacturing", path: "/manufacturing/tanks" },
  { name: "Security Gate", icon: FaShieldAlt, module: "security_gate", path: "/manufacturing/security-gate" },
  { name: "Rental Trips", icon: FaTruck, module: "rental_trips", path: "/rental-trips" },
  { name: "Route History", icon: FaHistory, module: "rental_trips", path: "/rental-route-history" },
  { name: "Items", icon: FaCog, module: "items", path: "/items" },
  { name: "Farming CRM", icon: FaPaw, module: "farming", path: "/farming" },
];

const MODULE_MAPPING = {
  dashboard: "Dashboard",
  reports: "Reports",
  filling_requests: "Filling Requests",
  customers: "Customers",
  stock: "Stock",
  stock_history: "Stock History",
  stock_requests: "Stock Requests",
  stock_transfers: "Stock Transfer",
  stock_transfer_logs: "Transfer Logs",
  loading_stations: "Loading Station",
  products: "Products",
  employees: "Employees",
  attendance: "Attendance",
  hr_dashboard: "HR Dashboard",
  vehicles: "Vehicles",
  schedule_price: "Schedule Prices",
  lr_management: "LR Management",
  history: "Loading History",
  suppliers: "Suppliers",
  vendors: "Packing",
  outstanding_history: "Outstanding History",
  transporters: "Transporters",
  nb_balance: "NB Accounts",
  nb_stock: "NB Stock",
  nb_expenses: "NB Expenses",
  vouchers: "Vouchers",
  remarks: "Remarks",
  items: "Items",
  tanker_history: "Tanker History",
  deepo_history: "Deepo History",
  agent_management: "Agent Management",
  manufacturing: "Manufacturing",
  raw_materials: "Raw Materials",
  tanker_stock: "Tank",
  filling_tank_stocks: "Filling Tank Stocks",
  tank_stock_caret: "Tank Stock Caret",
  tanker_allocation: "Tanker Allocation",
  lab_testing: "Lab Testing",
  manufacturing_process: "Manufacturing Process",
  security_gate: "Security Gate",
  manufacturing_entry: "Manufacturing Entry",
  manufacturing_transfer: "Manufacturing Transfer",
  rental_customer: "Rental-Customer",
  rental_trips: "Rental Trips",
  farming: "Farming",
};

const MFG_MODULES = [
  'Manufacturing',
  'Raw Materials',
  'Tank',
  'Tanker Allocation',
  'Lab Testing',
  'Manufacturing Process',
  'Manufacturing Entry',
];

const Sidebar = memo(function Sidebar() {
  const { user, logout } = useSession();
  const [isCollapsed, setIsCollapsed] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const pathname = usePathname();
  const sidebarRef = useRef(null);

  // Client-side initialization & resize listener
  useEffect(() => {
    const syncViewport = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      setIsCollapsed(mobile);
      setIsInitialized(true);
    };

    syncViewport();
    window.addEventListener('resize', syncViewport);
    return () => window.removeEventListener('resize', syncViewport);
  }, []);

  // Outside click listener (sirf mobile par jab sidebar open ho)
  useEffect(() => {
    if (!isMobile || isCollapsed) return;

    const handleClickOutside = (event) => {
      if (sidebarRef.current && !sidebarRef.current.contains(event.target)) {
        setIsCollapsed(true);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isCollapsed, isMobile]);

  const handleLogout = useCallback(async () => {
    if (isLoggingOut) return;
    try {
      setIsLoggingOut(true);
      await logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setIsLoggingOut(false);
    }
  }, [isLoggingOut, logout]);

  const handleToggle = useCallback(() => {
    setIsCollapsed((prev) => !prev);
  }, []);

  const handleLinkClick = useCallback(() => {
    if (isMobile) setIsCollapsed(true);
  }, [isMobile]);

  // Role-based menu filtering
  const allowedMenu = useMemo(() => {
    if (!user) return [];
    const userRole = Number(user.role);

    if (userRole === 5) return MENU_ITEMS;

    if (userRole === 8) {
      return MENU_ITEMS.filter((item) => item.path.includes('/manufacturing/security-gate'));
    }

    const perms = user.permissions;
    if (!perms || typeof perms !== 'object' || Object.keys(perms).length === 0) {
      return [];
    }

    const isRestrictedRole = [1, 2, 3, 4, 7].includes(userRole);

    return MENU_ITEMS.filter((item) => {
      if (!isRestrictedRole && item.adminOnly && userRole !== 5) return false;

      const backendModuleName = MODULE_MAPPING[item.module];
      if (!backendModuleName) return false;

      if (isRestrictedRole && item.module === 'manufacturing') {
        return MFG_MODULES.some((mod) => perms[mod]?.can_view === true);
      }

      if (item.module === 'history') {
        return (
          perms["Loading History"]?.can_view === true ||
          perms["SHIPMENT"]?.can_view === true ||
          perms["history"]?.can_view === true
        );
      }

      return !!perms[backendModuleName]?.can_view;
    });
  }, [user]);

  const showLabels = isInitialized && !isCollapsed;

  return (
    <>
      {/* Mobile Toggle Button */}
      {isInitialized && isMobile && (
        <button
          onClick={handleToggle}
          className="fixed top-5 right-[7.5rem] z-[9999] p-2 bg-blue-600 text-white rounded-lg shadow-lg hover:bg-blue-700 flex items-center justify-center transition-colors duration-200"
          title={isCollapsed ? "Open Sidebar" : "Close Sidebar"}
        >
          {isCollapsed ? <FaBars className="w-5 h-5" /> : <FaTimes className="w-5 h-5" />}
        </button>
      )}

      {/* Mobile Overlay */}
      {isInitialized && isMobile && !isCollapsed && (
        <div
          className="fixed inset-0 bg-black/50 z-[9998]"
          onClick={() => setIsCollapsed(true)}
        />
      )}

      {/* Sidebar */}
      <aside
        ref={sidebarRef}
        className={`h-screen bg-[#dbeafe] text-black flex flex-col z-[9999] overflow-hidden left-0 top-0 ${isInitialized ? 'transition-all duration-300' : ''
          } ${isInitialized && isMobile
            ? isCollapsed
              ? 'fixed w-0 min-w-0'
              : 'fixed w-64 min-w-[16rem]'
            : isInitialized
              ? 'relative w-64'
              : 'relative w-16'
          }`}
      >
        {/* User Info */}
        <div
          className={`border-b border-gray-300 bg-[#93c5fd] min-h-[80px] flex items-center ${showLabels ? 'p-4 justify-start' : 'p-2 justify-center'
            }`}
        >
          <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold shrink-0">
            {user?.name?.charAt(0).toUpperCase() || 'U'}
          </div>

          {isInitialized && (!isMobile || !isCollapsed) && (
            <div className="ml-3 flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">
                {user?.name || 'User'}
              </p>
              <p className="text-xs text-gray-600 truncate">
                {Number(user?.role) === 5 ? 'Admin' : (user?.role_name || 'Employee')}
              </p>
              {Number(user?.role) === 5 && (
                <p className="text-xs text-blue-600 font-semibold mt-0.5">
                  Administrator
                </p>
              )}
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav
          className="flex-1 overflow-y-auto p-2"
          style={{ msOverflowStyle: 'none', scrollbarWidth: 'none' }}
        >
          {allowedMenu.length > 0 ? (
            allowedMenu.map((item) => {
              const isActive = pathname === item.path;
              const Icon = item.icon;

              return (
                <Link
                  key={item.name}
                  href={item.path}
                  prefetch={false} // सभी 37 पेजों की एक साथ loading बंद करता है
                  onClick={handleLinkClick}
                  title={!showLabels ? item.name : undefined}
                  className={`flex items-center w-full p-3 mb-2 rounded-md cursor-pointer transition-colors duration-200 ${isInitialized && isMobile && isCollapsed ? 'justify-center' : 'justify-start'
                    } ${isActive
                      ? 'bg-blue-500 text-white shadow-md'
                      : 'bg-transparent text-black hover:bg-[#93c5fd] hover:text-gray-900'
                    }`}
                >
                  <span className="text-lg flex shrink-0">
                    <Icon />
                  </span>
                  {showLabels && (
                    <span className="text-sm font-medium ml-3 truncate">
                      {item.name}
                    </span>
                  )}
                </Link>
              );
            })
          ) : user ? (
            <div className="p-3 text-center text-gray-600 text-sm">
              <p className="font-semibold">No modules available</p>
              <p className="text-xs text-gray-500 mt-1">
                Contact admin for permissions
              </p>
            </div>
          ) : null}
        </nav>

        {/* Logout Button */}
        <div
          className={`border-t border-gray-300 bg-[#93c5fd] mb-2 pb-4 ${showLabels ? 'pt-3 px-3' : 'pt-2 px-2'
            }`}
        >
          <button
            onClick={handleLogout}
            disabled={isLoggingOut}
            title={!showLabels ? 'Logout' : undefined}
            className={`flex items-center justify-center w-full p-3 rounded-md transition-colors duration-200 ${isLoggingOut
              ? 'bg-gray-400 text-black cursor-not-allowed'
              : 'bg-transparent text-black hover:bg-red-500 hover:text-white cursor-pointer'
              }`}
          >
            {isLoggingOut ? (
              <>
                <div className="animate-spin rounded-full w-4 h-4 border-2 border-transparent border-t-white border-r-white shrink-0" />
                {showLabels && <span className="font-medium ml-3">Logging out...</span>}
              </>
            ) : (
              <>
                <FaSignOutAlt className={`shrink-0 ${showLabels ? 'mr-3' : ''}`} />
                {showLabels && <span className="font-medium">Logout</span>}
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
});

Sidebar.displayName = 'Sidebar';

export default Sidebar;