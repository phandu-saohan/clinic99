import React, { useState, useMemo, useRef, useEffect } from 'react';
import type { StaffMember, Notification } from '../../types';
import { 
    LogoutIcon, BellIcon, MenuIcon, AppointmentsIcon, 
    ShoppingCartIcon, ExclamationIcon, InfoIcon, LeadsIcon, LeaveIcon, ExpensesIcon
} from '../icons/Icons';
import { formatDistanceToNow } from 'date-fns';
import { vi } from 'date-fns/locale';

interface HeaderProps {
  currentUser: StaffMember;
  onLogout: () => void;
  viewTitle: string;
  onToggleSidebar: () => void;
  notifications: Notification[];
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  onNavigate: (view: string, data?: any) => void;
}

const NotificationIcon: React.FC<{ type: Notification['type'] }> = ({ type }) => {
    switch (type) {
        case 'new_appointment':
            return <AppointmentsIcon className="h-5 w-5 text-blue-500" />;
        case 'appointment_updated':
            return <AppointmentsIcon className="h-5 w-5 text-indigo-500" />;
        case 'completed_sale':
            return <ShoppingCartIcon className="h-5 w-5 text-green-500" />;
        case 'low_stock':
            return <ExclamationIcon className="h-5 w-5 text-yellow-500" />;
        case 'lead_assigned':
            return <LeadsIcon className="h-5 w-5 text-purple-500" />;
        case 'leave_request_new':
        case 'leave_request_update':
            return <LeaveIcon className="h-5 w-5 text-teal-500" />;
        case 'expense_approval':
        case 'expense_status':
            return <ExpensesIcon className="h-5 w-5 text-orange-500" />;
        case 'system_message':
        default:
            return <InfoIcon className="h-5 w-5 text-gray-500" />;
    }
};

const Header: React.FC<HeaderProps> = ({ 
    currentUser, 
    onLogout, 
    viewTitle, 
    onToggleSidebar, 
    notifications,
    onMarkAsRead,
    onMarkAllAsRead,
    onNavigate
}) => {
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const notificationRef = useRef<HTMLDivElement>(null);

  const unreadCount = useMemo(() => notifications.filter(n => !n.isRead).length, [notifications]);
  
  // Close notification panel on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setIsNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleNotificationClick = (notification: Notification) => {
    onMarkAsRead(notification.id);
    if (notification.link) {
      onNavigate(notification.link.view, notification.link.data);
    }
    setIsNotificationsOpen(false);
  };


  return (
    <header className="h-20 bg-white/80 backdrop-blur-sm border-b border-slate-200 flex items-center justify-between px-4 sm:px-6 lg:px-8 flex-shrink-0 sticky top-0 z-20 shadow-sm">
      <div className="flex items-center">
        <button 
          onClick={onToggleSidebar} 
          className="lg:hidden p-2 rounded-full hover:bg-slate-100 text-slate-500 -ml-2 mr-2"
          aria-label="Mở menu"
        >
          <MenuIcon />
        </button>
        <h1 className="text-2xl font-bold text-slate-900 hidden sm:block">{viewTitle}</h1>
      </div>
      <div className="flex items-center space-x-3 sm:space-x-5">
        <div className="relative" ref={notificationRef}>
            <button 
                onClick={() => setIsNotificationsOpen(prev => !prev)}
                className="relative p-2 rounded-full hover:bg-slate-100 text-slate-500 transition-colors"
                aria-label="Thông báo"
            >
                <BellIcon />
                {unreadCount > 0 && (
                    <span className="absolute top-0 right-0 block h-5 w-5 text-xs flex items-center justify-center rounded-full bg-red-500 text-white transform -translate-y-1/2 translate-x-1/2 ring-2 ring-white">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </button>
            {isNotificationsOpen && (
                <div className="absolute right-0 mt-3 w-80 sm:w-96 bg-white rounded-xl shadow-2xl border border-slate-200 z-50 animate-fade-in">
                    <div className="p-4 flex justify-between items-center border-b">
                        <h3 className="font-semibold text-slate-900">Thông báo</h3>
                        {unreadCount > 0 && (
                             <button onClick={onMarkAllAsRead} className="text-sm text-primary-600 hover:underline font-semibold">Đánh dấu tất cả đã đọc</button>
                        )}
                    </div>
                    <div className="max-h-96 overflow-y-auto">
                        {notifications.length > 0 ? (
                            notifications.map(notification => (
                                <div 
                                    key={notification.id} 
                                    onClick={() => handleNotificationClick(notification)}
                                    className={`flex items-start p-4 hover:bg-slate-50 cursor-pointer border-b last:border-b-0 transition-colors ${!notification.isRead ? 'bg-primary-50' : ''}`}
                                >
                                    <div className="flex-shrink-0 mt-1 p-2 bg-white rounded-full shadow-sm">
                                        <NotificationIcon type={notification.type} />
                                    </div>
                                    <div className="ml-3 w-0 flex-1">
                                        <p className="text-sm text-slate-800 leading-relaxed">{notification.message}</p>
                                        <p className="mt-1.5 text-xs text-slate-500">
                                            {formatDistanceToNow(notification.timestamp, { addSuffix: true, locale: vi })}
                                        </p>
                                    </div>
                                    {!notification.isRead && (
                                        <div className="ml-2 flex-shrink-0 mt-1.5">
                                            <span className="w-2 h-2 bg-primary-500 rounded-full block"></span>
                                        </div>
                                    )}
                                </div>
                            ))
                        ) : (
                            <p className="text-center text-slate-500 py-10 text-sm">Không có thông báo mới.</p>
                        )}
                    </div>
                </div>
            )}
        </div>
        <div className="flex items-center space-x-3">
            <img src={currentUser.avatar} className="w-10 h-10 rounded-full ring-2 ring-offset-2 ring-primary-100" alt={currentUser.name} />
            <div className="text-right hidden md:block">
                <p className="font-semibold text-sm text-slate-800">{currentUser.name}</p>
                <p className="text-xs text-slate-500">{currentUser.role}</p>
            </div>
        </div>
        <button onClick={onLogout} className="flex items-center p-2 rounded-full hover:bg-slate-100 text-slate-500 hover:text-red-600 transition-colors" title="Đăng xuất">
          <LogoutIcon />
        </button>
      </div>
    </header>
  );
};

export default Header;