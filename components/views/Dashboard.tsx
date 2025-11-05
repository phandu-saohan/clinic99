import React, { useState, useMemo, useRef } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';
import Card from '../common/Card';
import Modal from '../common/Modal';
import type { Sale, Appointment, Customer, Feedback, StaffMember, TimekeepingRecord } from '../../types';
import { isToday, isThisMonth, subMonths, format, getMonth, getYear, startOfDay, endOfDay } from 'date-fns';
import { vi } from 'date-fns/locale';
import { MenuIcon, DollarSignIcon, AppointmentsIcon, UsersIcon, HeartIcon, TrendingUpIcon, StaffIcon } from '../icons/Icons';

interface DashboardProps {
  sales: Sale[];
  appointments: Appointment[];
  customers: Customer[];
  feedback: Feedback[];
  staff: StaffMember[];
  timekeepingRecords: TimekeepingRecord[];
  currentUser: StaffMember;
  onUpdateLayout: (layout: StaffMember['dashboard_layout']) => void;
}

const WIDGETS_CONFIG = [
  { id: 'todaysRevenue', title: 'Doanh thu hôm nay', type: 'stat', icon: <DollarSignIcon className="w-8 h-8"/>, color: 'text-green-500' },
  { id: 'todaysAppointments', title: 'Lịch hẹn hôm nay', type: 'stat', icon: <AppointmentsIcon className="w-8 h-8"/>, color: 'text-blue-500' },
  { id: 'newCustomersThisMonth', title: 'Khách hàng mới (tháng)', type: 'stat', icon: <UsersIcon className="w-8 h-8"/>, color: 'text-indigo-500' },
  { id: 'satisfactionRate', title: 'Tỷ lệ hài lòng', type: 'stat', icon: <HeartIcon className="w-8 h-8"/>, color: 'text-pink-500' },
  { id: 'onlineStaff', title: 'Nhân viên Online', type: 'stat', icon: <StaffIcon className="w-8 h-8"/>, color: 'text-teal-500' },
  { id: 'revenueChart', title: 'Tổng quan doanh thu', type: 'chart' },
  { id: 'serviceChart', title: 'Dịch vụ phổ biến', type: 'chart' },
  { id: 'upcomingAppointments', title: 'Lịch hẹn sắp tới', type: 'list' },
  { id: 'topStaff', title: 'Nhân viên hoạt động tốt', type: 'list' },
];

const DEFAULT_LAYOUT = {
  order: WIDGETS_CONFIG.map(w => w.id),
  visible: WIDGETS_CONFIG.map(w => w.id),
};

// FIX: Changed StatCard to be a React.FC to allow for special props like 'key'.
const StatCard: React.FC<{ icon: React.ReactNode, color: string, title: string, value: string, subtext: React.ReactNode }> = ({ icon, color, title, value, subtext }) => (
    <Card bodyClassName="p-5">
        <div className="flex items-center">
            <div className={`flex-shrink-0 p-3 bg-opacity-10 rounded-lg ${color.replace('text-', 'bg-')}`}>
                <div className={color}>{icon}</div>
            </div>
            <div className="ml-4">
                <p className="text-sm font-medium text-slate-500 truncate">{title}</p>
                <p className="text-2xl font-bold text-slate-900">{value}</p>
            </div>
        </div>
        <div className="text-sm mt-2 ml-1 text-slate-500">{subtext}</div>
    </Card>
);

const DashboardCustomizationModal: React.FC<{
    isOpen: boolean,
    onClose: () => void,
    onSave: (layout: StaffMember['dashboard_layout']) => void,
    currentLayout: StaffMember['dashboard_layout']
}> = ({ isOpen, onClose, onSave, currentLayout }) => {
    
    const [order, setOrder] = useState(currentLayout?.order || DEFAULT_LAYOUT.order);
    const [visible, setVisible] = useState(new Set(currentLayout?.visible || DEFAULT_LAYOUT.visible));
    const dragItem = useRef<number | null>(null);
    const dragOverItem = useRef<number | null>(null);

    const handleVisibilityChange = (id: string, isChecked: boolean) => {
        setVisible(prev => {
            const newSet = new Set(prev);
            if (isChecked) {
                newSet.add(id);
            } else {
                newSet.delete(id);
            }
            return newSet;
        });
    };

    const handleDragStart = (e: React.DragEvent, index: number) => {
        dragItem.current = index;
        e.dataTransfer.effectAllowed = 'move';
    };

    const handleDragEnter = (e: React.DragEvent, index: number) => {
        e.preventDefault();
        dragOverItem.current = index;
    };
    
    const handleDrop = () => {
        if (dragItem.current === null || dragOverItem.current === null) return;
        
        const newOrder = [...order];
        const draggedItemContent = newOrder.splice(dragItem.current, 1)[0];
        newOrder.splice(dragOverItem.current, 0, draggedItemContent);
        
        dragItem.current = null;
        dragOverItem.current = null;
        
        setOrder(newOrder);
    };

    const handleSave = () => {
        onSave({ order, visible: Array.from(visible) });
        onClose();
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Tùy chỉnh Bảng điều khiển">
            <div className="p-6">
                <p className="text-sm text-slate-500 mb-4">Kéo thả để sắp xếp lại thứ tự. Bỏ chọn để ẩn khỏi Bảng điều khiển.</p>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                    {order.map((widgetId, index) => {
                        const widget = WIDGETS_CONFIG.find(w => w.id === widgetId);
                        if (!widget) return null;
                        return (
                            <div 
                                key={widget.id}
                                className="flex items-center p-3 bg-slate-100 rounded-lg border cursor-grab active:cursor-grabbing"
                                draggable
                                onDragStart={(e) => handleDragStart(e, index)}
                                onDragEnter={(e) => handleDragEnter(e, index)}
                                onDragEnd={handleDrop}
                                onDragOver={(e) => e.preventDefault()}
                            >
                                <MenuIcon className="h-5 w-5 text-slate-400 mr-3" />
                                <input
                                    type="checkbox"
                                    id={`vis-${widget.id}`}
                                    checked={visible.has(widget.id)}
                                    onChange={(e) => handleVisibilityChange(widget.id, e.target.checked)}
                                    className="h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                                />
                                <label htmlFor={`vis-${widget.id}`} className="ml-3 text-sm font-medium text-slate-800">{widget.title}</label>
                            </div>
                        )
                    })}
                </div>
            </div>
            <div className="bg-slate-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                <button onClick={handleSave} type="button" className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-primary-600 text-base font-medium text-white hover:bg-primary-700 sm:ml-3 sm:w-auto sm:text-sm">Lưu</button>
                <button type="button" onClick={onClose} className="mt-3 w-full inline-flex justify-center rounded-md border border-slate-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-slate-700 hover:bg-slate-50 sm:mt-0 sm:w-auto sm:text-sm">Hủy</button>
            </div>
        </Modal>
    )
};


const Dashboard: React.FC<DashboardProps> = ({ sales, appointments, customers, feedback, staff, timekeepingRecords, currentUser, onUpdateLayout }) => {
  const [isCustomizeModalOpen, setIsCustomizeModalOpen] = useState(false);
  
  const userLayout = useMemo(() => (
    (currentUser.dashboard_layout && currentUser.dashboard_layout.order && currentUser.dashboard_layout.visible)
      ? currentUser.dashboard_layout
      : DEFAULT_LAYOUT
  ), [currentUser.dashboard_layout]);


  // --- Data Calculation Memos ---
  const { todaysRevenue, revenueChange } = useMemo(() => {
    const todaysSales = sales.filter(s => isToday(s.date));
    const startOfYesterday = startOfDay(subMonths(new Date(), 1));
    startOfYesterday.setDate(startOfYesterday.getDate() -1);
    const endOfYesterday = endOfDay(subMonths(new Date(), 1));
    endOfYesterday.setDate(endOfYesterday.getDate() - 1);
    const yesterdaySales = sales.filter(s => s.date >= startOfYesterday && s.date <= endOfYesterday);
    const todaysRevenue = todaysSales.reduce((acc, sale) => acc + sale.total, 0);
    const yesterdaysRevenue = yesterdaySales.reduce((acc, sale) => acc + sale.total, 0);
    let revenueChange = 0;
    if (yesterdaysRevenue > 0) revenueChange = ((todaysRevenue - yesterdaysRevenue) / yesterdaysRevenue) * 100;
    else if (todaysRevenue > 0) revenueChange = 100;
    return { todaysRevenue, revenueChange };
  }, [sales]);

  const { todaysAppointmentsCount, pendingAppointmentsCount } = useMemo(() => {
    const todaysAppointments = appointments.filter(apt => isToday(apt.startTime));
    return { todaysAppointmentsCount: todaysAppointments.length, pendingAppointmentsCount: todaysAppointments.filter(apt => apt.status === 'Chờ xác nhận').length };
  }, [appointments]);

  const newCustomersThisMonth = useMemo(() => customers.filter(c => isThisMonth(c.joinDate)).length, [customers]);
  
  const satisfactionRate = useMemo(() => {
    if (!feedback || feedback.length === 0) return { percentage: 0, count: 0 };
    const averageRating = feedback.reduce((sum, f) => sum + f.rating, 0) / feedback.length;
    return { percentage: (averageRating / 5) * 100, count: feedback.length };
  }, [feedback]);

  const onlineStaffCount = useMemo(() => staff.filter(s => timekeepingRecords.some(r => r.staff_id === s.id && isToday(r.check_in_time) && !r.check_out_time)).length, [staff, timekeepingRecords]);

  const revenueData = useMemo(() => {
    const months = Array.from({ length: 6 }, (_, i) => subMonths(new Date(), 5 - i));
    const monthlyRevenue = months.map(month => ({ name: format(month, 'MMM', { locale: vi }), DoanhThu: 0, year: getYear(month), month: getMonth(month) }));
    sales.forEach(sale => {
      const saleMonthData = monthlyRevenue.find(m => m.month === getMonth(sale.date) && m.year === getYear(sale.date));
      if (saleMonthData) saleMonthData.DoanhThu += sale.total;
    });
    return monthlyRevenue.map(({ name, DoanhThu }) => ({ name, DoanhThu }));
  }, [sales]);

  const serviceData = useMemo(() => {
    const serviceCount: { [key: string]: number } = {};
    sales.forEach(sale => sale.items.forEach(item => { if (item.type === 'service') serviceCount[item.itemName] = (serviceCount[item.itemName] || 0) + item.quantity; }));
    return Object.entries(serviceCount).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 6);
  }, [sales]);

  const upcomingAppointments = useMemo(() => {
    return appointments.filter(apt => isToday(apt.startTime) && apt.status !== 'Hoàn thành' && apt.status !== 'Đã hủy')
      .sort((a, b) => a.startTime.getTime() - b.startTime.getTime()).slice(0, 5)
      .map(apt => ({ ...apt, avatar: customers.find(c => c.id === apt.customerId)?.avatar || `https://i.pravatar.cc/150?u=${apt.customerId}` }));
  }, [appointments, customers]);
  
  // --- Widget Component Map ---
  const widgetComponentMap = useMemo(() => {
    const getWidgetConfig = (id: string) => WIDGETS_CONFIG.find(w => w.id === id) || { id, title: '', type: 'stat' as const, icon: <div/>, color: '' };
    
    const todaysRevenueConfig = getWidgetConfig('todaysRevenue');
    const todaysAppointmentsConfig = getWidgetConfig('todaysAppointments');
    const newCustomersThisMonthConfig = getWidgetConfig('newCustomersThisMonth');
    const onlineStaffConfig = getWidgetConfig('onlineStaff');
    const satisfactionRateConfig = getWidgetConfig('satisfactionRate');

    return {
    todaysRevenue: (
      <StatCard 
        key="todaysRevenue"
        icon={todaysRevenueConfig.icon}
        color={todaysRevenueConfig.color}
        title="Doanh thu hôm nay"
        value={`${todaysRevenue.toLocaleString('vi-VN')}₫`}
        subtext={<span className={`flex items-center text-sm ${revenueChange >= 0 ? 'text-green-500' : 'text-red-500'}`}><TrendingUpIcon className="w-4 h-4 mr-1"/>{revenueChange.toFixed(1)}% so với hôm qua</span>}
      />
    ),
    todaysAppointments: (
       <StatCard 
        key="todaysAppointments"
        icon={todaysAppointmentsConfig.icon}
        color={todaysAppointmentsConfig.color}
        title="Lịch hẹn hôm nay"
        value={String(todaysAppointmentsCount)}
        subtext={<span><b>{pendingAppointmentsCount}</b> ca chờ xác nhận</span>}
      />
    ),
    newCustomersThisMonth: (
        <StatCard 
            key="newCustomersThisMonth"
            icon={newCustomersThisMonthConfig.icon}
            color={newCustomersThisMonthConfig.color}
            title="Khách hàng mới"
            value={String(newCustomersThisMonth)}
            subtext={<span>trong tháng này</span>}
        />
    ),
    onlineStaff: (
         <StatCard 
            key="onlineStaff"
            icon={onlineStaffConfig.icon}
            color={onlineStaffConfig.color}
            title="Nhân viên Online"
            value={`${onlineStaffCount} / ${staff.length}`}
            subtext={<span>đang trong ca làm việc</span>}
        />
    ),
    satisfactionRate: (
         <StatCard 
            key="satisfactionRate"
            icon={satisfactionRateConfig.icon}
            color={satisfactionRateConfig.color}
            title="Tỷ lệ hài lòng"
            value={`${satisfactionRate.percentage.toFixed(0)}%`}
            subtext={<span>dựa trên <b>{satisfactionRate.count}</b> đánh giá</span>}
        />
    ),
    revenueChart: (
        <Card key="revenueChart" title="Tổng quan doanh thu (6 tháng gần nhất)" className="lg:col-span-2">
            <ResponsiveContainer width="100%" height={300}>
                <LineChart data={revenueData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis tickFormatter={(v) => new Intl.NumberFormat('vi-VN',{notation:'compact'}).format(v)} /><Tooltip formatter={(v:number) => `${v.toLocaleString('vi-VN')}₫`}/><Legend /><Line type="monotone" dataKey="DoanhThu" stroke="#4F46E5" strokeWidth={2} activeDot={{ r: 8 }} /></LineChart>
            </ResponsiveContainer>
        </Card>
    ),
    serviceChart: (
        <Card key="serviceChart" title="Dịch vụ phổ biến">
            <ResponsiveContainer width="100%" height={300}>
                <BarChart data={serviceData} layout="vertical"><CartesianGrid strokeDasharray="3 3" /><XAxis type="number" hide /><YAxis dataKey="name" type="category" width={100} tick={{fontSize: 12}} /><Tooltip formatter={(v: number) => `${v} lượt`}/><Bar dataKey="value" name="Số lượt" fill="#EC4899" /></BarChart>
            </ResponsiveContainer>
        </Card>
    ),
    upcomingAppointments: (
        <Card key="upcomingAppointments" title="Lịch hẹn sắp tới">
            {upcomingAppointments.length > 0 ? (
                <div className="space-y-3">{upcomingAppointments.map((apt) => (<div key={apt.id} className="flex items-center justify-between p-3 bg-indigo-50 rounded-lg border border-indigo-100"><div className="flex items-center"><img src={apt.avatar} className="w-10 h-10 rounded-full" alt={apt.customerName} /><div className="ml-3"><p className="font-semibold text-sm text-slate-900">{apt.customerName}</p><p className="text-xs text-slate-500">{apt.service}</p></div></div><span className="text-sm font-medium text-primary-600">{format(apt.startTime, 'HH:mm')}</span></div>))}</div>
            ) : <p className="text-slate-500 text-center py-8">Không có lịch hẹn nào sắp tới.</p>}
        </Card>
    ),
    topStaff: (
        <Card key="topStaff" title="Nhân viên hoạt động tốt">
            <p className="text-slate-500 text-center py-8">Tính năng đang được phát triển.</p>
        </Card>
    ),
  }}, [sales, appointments, customers, feedback, staff, timekeepingRecords, todaysRevenue, revenueChange, todaysAppointmentsCount, pendingAppointmentsCount, newCustomersThisMonth, onlineStaffCount, satisfactionRate, revenueData, serviceData, upcomingAppointments]);

  // --- Render Logic ---
  const { visibleStats, visibleChartsAndLists } = useMemo(() => {
    const orderedVisibleIds = userLayout.order.filter(id => userLayout.visible.includes(id));
    const stats: React.ReactElement[] = [];
    const chartsAndLists: React.ReactElement[] = [];
    
    orderedVisibleIds.forEach(id => {
      const config = WIDGETS_CONFIG.find(w => w.id === id);
      const component = widgetComponentMap[id as keyof typeof widgetComponentMap];
      if (!config || !component) return;

      if(config.type === 'stat') stats.push(component);
      else chartsAndLists.push(component);
    });
    return { visibleStats: stats, visibleChartsAndLists: chartsAndLists };
  }, [userLayout, widgetComponentMap]);


  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold text-slate-900">Bảng điều khiển</h2>
        <button 
            onClick={() => setIsCustomizeModalOpen(true)}
            className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-semibold text-slate-800 bg-white hover:bg-slate-50 transition-colors shadow-sm"
        >
            Tùy chỉnh
        </button>
      </div>
      
      {visibleStats.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6 mb-6">
              {visibleStats}
          </div>
      )}
      
      {visibleChartsAndLists.length > 0 && (
           <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {visibleChartsAndLists}
          </div>
      )}

      <DashboardCustomizationModal 
        isOpen={isCustomizeModalOpen}
        onClose={() => setIsCustomizeModalOpen(false)}
        onSave={onUpdateLayout}
        currentLayout={userLayout}
      />
    </div>
  );
};

export default Dashboard;