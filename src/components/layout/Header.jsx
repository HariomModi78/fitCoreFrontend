import React from 'react';
import { Bell, Menu } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import apiClient from '../../api/apiClient';

export const Header = ({ onOpenMobileMenu }) => {
  const navigate = useNavigate();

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

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-100 px-4 sm:px-8 py-3.5 flex items-center justify-between">
      {/* Left: Mobile hamburger */}
      <div className="flex items-center">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="p-2 rounded-xl text-gray-600 hover:bg-gray-100 lg:hidden"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* Right: Notifications */}
      <div className="flex items-center gap-3 sm:gap-4">
        {/* Notification Bell */}
        <button
          type="button"
          onClick={() => navigate('/notifications')}
          className="relative p-2.5 rounded-full text-gray-600 hover:bg-gray-100 transition-colors"
          title="Notifications"
          aria-label="Notifications"
        >
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#FF7A00] rounded-full ring-2 ring-white"></span>
          )}
        </button>
      </div>
    </header>
  );
};

export default Header;
