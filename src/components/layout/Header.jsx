import React, { useState, useRef, useEffect } from 'react';
import { Search, Bell, ChevronDown, Menu } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useQuery } from '@tanstack/react-query';
import apiClient from '../../api/apiClient';
import { FitCoreLogoIcon } from './Sidebar';

export const Header = ({ onOpenMobileMenu }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [gymSelectorOpen, setGymSelectorOpen] = useState(false);
  const gymSelectorRef = useRef(null);
  const navigate = useNavigate();
  const { gym } = useAuth();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (gymSelectorRef.current && !gymSelectorRef.current.contains(event.target)) {
        setGymSelectorOpen(false);
      }
    };
    if (gymSelectorOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [gymSelectorOpen]);

  // Real unread notification count with non-intrusive 3-minute background sync
  const { data: notifData } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const res = await apiClient.get('/notifications');
      return res.data;
    },
    staleTime: 60 * 1000,
    refetchInterval: 180 * 1000,
  });

  const unreadCount = notifData?.unreadCount || 0;

  const handleSearch = (e) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      navigate(`/members?search=${encodeURIComponent(searchQuery)}`);
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-100 px-4 sm:px-8 py-3.5 flex items-center justify-between">
      {/* Left: Mobile hamburger & Search bar */}
      <div className="flex items-center gap-3 sm:gap-6 flex-1 max-w-xl">
        <button
          onClick={onOpenMobileMenu}
          className="p-2 rounded-xl text-gray-600 hover:bg-gray-100 lg:hidden"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="relative w-full max-w-md">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={handleSearch}
            placeholder="Search members, phone, plans..."
            className="w-full pl-10 pr-4 py-2 bg-gray-50/80 hover:bg-gray-50 focus:bg-white text-xs sm:text-sm text-[#171717] rounded-full border border-gray-200/80 focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/20 outline-none transition-all placeholder:text-gray-400"
          />
        </div>
      </div>

      {/* Right: Notifications & Gym Selector */}
      <div className="flex items-center gap-3 sm:gap-4">
        {/* Notification Bell */}
        <button
          onClick={() => navigate('/notifications')}
          className="relative p-2.5 rounded-full text-gray-600 hover:bg-gray-100 transition-colors"
          title="Notifications"
        >
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#FF7A00] rounded-full ring-2 ring-white"></span>
          )}
        </button>

        {/* Dynamic Gym Selector */}
        <div className="relative" ref={gymSelectorRef}>
          <button
            onClick={() => setGymSelectorOpen(!gymSelectorOpen)}
            className="flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-gray-50 hover:bg-gray-100 border border-gray-200 transition-colors shadow-2xs"
          >
            <div className="w-6 h-6 rounded-full bg-[#FFF5EB] text-[#FF7A00] flex items-center justify-center">
              <FitCoreLogoIcon className="w-3.5 h-3.5 text-[#FF7A00]" />
            </div>
            <span className="text-xs sm:text-sm font-semibold text-[#171717]">
              {gym?.name || 'My Gym Workspace'}
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-gray-400 transition-transform duration-200 ${
                gymSelectorOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {gymSelectorOpen && (
            <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-2xl border border-gray-100 py-1.5 z-50 animate-in fade-in slide-in-from-top-2">
              <div className="px-3.5 py-2.5 border-b border-gray-100 bg-gray-50/50 rounded-t-2xl">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                  Active Tenant
                </p>
                <p className="text-xs font-extrabold text-[#171717] truncate mt-0.5">
                  {gym?.name || 'Active Gym'}
                </p>
              </div>
              <button
                onClick={() => {
                  setGymSelectorOpen(false);
                  navigate('/settings');
                }}
                className="w-full text-left px-3.5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 hover:text-[#FF7A00] transition-colors"
              >
                Gym Settings
              </button>
              <button
                onClick={() => {
                  setGymSelectorOpen(false);
                  navigate('/register');
                }}
                className="w-full text-left px-3.5 py-2 text-xs font-semibold text-[#FF7A00] hover:bg-orange-50 border-t border-gray-100 transition-colors"
              >
                + Register Another Gym
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
