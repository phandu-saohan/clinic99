import React, { useState, useMemo } from 'react';
import type { Expense, StaffMember, Permission, ExpenseStatus } from '../../types';
import Card from '../common/Card';
import Modal from '../common/Modal';
import { format, parse, startOfMonth, endOfMonth } from 'date-fns';
import { 
    PencilIcon, TrashIcon, CheckIcon, XIcon, MarketingIcon, SuppliesIcon, RentIcon, SalaryIcon,
    UtilitiesIcon, MaintenanceIcon, TrainingIcon, AdminIcon, ExpensesIcon
} from '../icons/Icons';

interface ExpensesProps {
    expenses: Expense[];
    staff: StaffMember[];
    onAddExpense: (expenseData: Omit<Expense, 'id' | 'staffName' | 'status'>) => void;
    onUpdateExpense: (expense: Expense) => void;
    onDeleteExpense: (expenseId: string) => void;
    permissions: Set<Permission>;
    currentUser: StaffMember;
}

const expenseCategories = [
    'Marketing & Quảng cáo',
    'Vật tư & Thiết bị',
    'Thuê mặt bằng',
    'Lương nhân viên',
    'Tiện ích (Điện, nước, internet)',
    'Sửa chữa & Bảo trì',
    'Đào tạo & Phát triển',
    'Chi phí hành chính',
    'Khác',
];

const getStatusClass = (status: ExpenseStatus) => {
  switch (status) {
    case 'Chờ duyệt': return { bg: 'bg-yellow-100', text: 'text-yellow-800', border: 'border-yellow-400' };
    case 'Đã duyệt': return { bg: 'bg-green-100', text: 'text-green-800', border: 'border-green-400' };
    case 'Từ chối': return { bg: 'bg-red-100', text: 'text-red-800', border: 'border-red-400' };
    default: return { bg: 'bg-gray-100', text: 'text-gray-800', border: 'border-gray-400' };
  }
};

const getCategoryIcon = (category: string) => {
    const iconProps = { className: "h-6 w-6" };
    if (category.includes('Marketing')) return <MarketingIcon {...iconProps} />;
    if (category.includes('Vật tư')) return <SuppliesIcon {...iconProps} />;
    if (category.includes('Thuê')) return <RentIcon {...iconProps} />;
    if (category.includes('Lương')) return <SalaryIcon {...iconProps} />;
    if (category.includes('Tiện ích')) return <UtilitiesIcon {...iconProps} />;
    if (category.includes('Sửa chữa')) return <MaintenanceIcon {...iconProps} />;
    if (category.includes('Đào tạo')) return <TrainingIcon {...iconProps} />;
    if (category.includes('hành chính')) return <AdminIcon {...iconProps} />;
    return <ExpensesIcon {...iconProps} />;
};

const ExpenseItem: React.FC<{ expense: Expense; staffList: StaffMember[]; canEdit: boolean; onEdit: () => void; onDelete: () => void; }> = ({ expense, staffList, canEdit, onEdit, onDelete }) => {
    const statusStyle = getStatusClass(expense.status);
    const recorder = expense.staff_id ? staffList.find(s => s.id === expense.staff_id) : null;
    
    return (
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm transition-shadow hover:shadow-md">
            <div className="p-4">
                <div className="flex justify-between items-start">
                    <div className="flex items-center gap-3">
                        <div className={`flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-full ${statusStyle.bg} ${statusStyle.text}`}>
                            {getCategoryIcon(expense.category)}
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-slate-600">{expense.category}</p>
                            <p className="font-bold text-2xl text-slate-800">{expense.amount.toLocaleString('vi-VN')}₫</p>
                        </div>
                    </div>
                     <span className={`px-2 py-1 text-xs font-semibold rounded-full ${statusStyle.bg} ${statusStyle.text}`}>{expense.status}</span>
                </div>
                <p className="text-slate-700 mt-3 text-sm">{expense.description}</p>
            </div>
            <div className="bg-slate-50 px-4 py-2 border-t border-slate-200 flex justify-between items-center text-xs text-slate-500">
                <div className="flex items-center gap-2">
                    {recorder ? (
                        <img src={recorder.avatar} alt={recorder.name} className="w-5 h-5 rounded-full" />
                    ) : (
                        <div className="w-5 h-5 rounded-full bg-slate-300 flex items-center justify-center text-white font-bold text-[10px]">?</div>
                    )}
                    <span>{expense.staffName}</span>
                    <span className="text-slate-300">|</span>
                    <span>{format(expense.expense_date, 'dd/MM/yyyy')}</span>
                </div>
                {canEdit && (
                     <div className="flex items-center space-x-2">
                        <button onClick={onEdit} className="text-slate-400 hover:text-primary-600" title="Sửa"><PencilIcon className="h-4 w-4" /></button>
                        <button onClick={onDelete} className="text-slate-400 hover:text-red-600" title="Xóa"><TrashIcon className="h-4 w-4" /></button>
                    </div>
                )}
            </div>
        </div>
    );
};

const Expenses: React.FC<ExpensesProps> = ({ expenses, staff, onAddExpense, onUpdateExpense, onDeleteExpense, permissions, currentUser }) => {
    const today = new Date();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [currentExpense, setCurrentExpense] = useState<Partial<Expense> | null>(null);
    const [recorderSelection, setRecorderSelection] = useState<string>(currentUser.id);


    const [startDate, setStartDate] = useState(format(startOfMonth(today), 'yyyy-MM-dd'));
    const [endDate, setEndDate] = useState(format(endOfMonth(today), 'yyyy-MM-dd'));
    const [selectedStaffId, setSelectedStaffId] = useState('all');

    const emptyExpenseForm = {
        expense_date: new Date(),
        category: expenseCategories[0],
        description: '',
        amount: 0,
        staff_id: currentUser.id,
        recorder_name: '',
    };
    
    const { pendingExpenses, filteredExpenses } = useMemo(() => {
        const start = parse(startDate, 'yyyy-MM-dd', new Date());
        start.setHours(0,0,0,0);
        const end = parse(endDate, 'yyyy-MM-dd', new Date());
        end.setHours(23, 59, 59, 999);

        const pending: Expense[] = [];
        const filtered: Expense[] = [];

        expenses.forEach(exp => {
            if (exp.status === 'Chờ duyệt') {
                pending.push(exp);
            }

            const expDate = exp.expense_date;
            const staffMatch = selectedStaffId === 'all' || exp.staff_id === selectedStaffId || (!exp.staff_id && selectedStaffId === 'other');
            const dateMatch = expDate >= start && expDate <= end;
            if (staffMatch && dateMatch) {
                filtered.push(exp);
            }
        });

        return { 
            pendingExpenses: pending.sort((a,b) => a.expense_date.getTime() - b.expense_date.getTime()), 
            filteredExpenses: filtered.sort((a,b) => b.expense_date.getTime() - a.expense_date.getTime())
        };
    }, [expenses, startDate, endDate, selectedStaffId]);

    const handleOpenAddModal = () => {
        setCurrentExpense(emptyExpenseForm);
        setRecorderSelection(currentUser.id);
        setIsEditing(false);
        setIsModalOpen(true);
    };

    const handleOpenEditModal = (expense: Expense) => {
        setCurrentExpense(expense);
        setRecorderSelection(expense.staff_id || 'other');
        setIsEditing(true);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setCurrentExpense(null);
    };
    
    const handleStatusUpdate = (expense: Expense, newStatus: ExpenseStatus) => {
        if(window.confirm(`Bạn có chắc muốn ${newStatus === 'Đã duyệt' ? 'DUYỆT' : 'TỪ CHỐI'} khoản chi phí này?`)) {
            onUpdateExpense({ ...expense, status: newStatus });
        }
    };


    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        if (!currentExpense) return;
        const { name, value } = e.target;
        
        let processedValue: string | number | Date | null = value;
        if (name === 'amount') {
            processedValue = Number(value);
        } else if (name === 'expense_date') {
            processedValue = parse(value, 'yyyy-MM-dd', new Date());
        }

        setCurrentExpense({ ...currentExpense, [name]: processedValue });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!currentExpense || !currentExpense.category || !currentExpense.amount) return;
        
        const isOtherRecorder = recorderSelection === 'other';
        
        const payload: Omit<Expense, 'id' | 'staffName' | 'status'> = {
            expense_date: currentExpense.expense_date!,
            category: currentExpense.category!,
            description: currentExpense.description!,
            amount: currentExpense.amount!,
            staff_id: isOtherRecorder ? null : recorderSelection,
            recorder_name: isOtherRecorder ? currentExpense.recorder_name : undefined,
        };

        if (isEditing) {
            onUpdateExpense({ ...(currentExpense as Expense), ...payload });
        } else {
            onAddExpense(payload);
        }
        handleCloseModal();
    };

    const { totalApproved, totalPending } = useMemo(() => {
        const approved = filteredExpenses
            .filter(exp => exp.status === 'Đã duyệt')
            .reduce((sum, exp) => sum + exp.amount, 0);
        
        const pending = pendingExpenses.reduce((sum, exp) => sum + exp.amount, 0);

        return { totalApproved: approved, totalPending: pending };
    }, [filteredExpenses, pendingExpenses]);

    const PendingApprovalCard = () => (
        currentUser.role === 'Quản lý' && pendingExpenses.length > 0 ? (
            <Card title={`Chi phí cần duyệt (${pendingExpenses.length})`} className="mb-6 border-yellow-400 border-2">
                 <div className="overflow-x-auto">
                    <table className="min-w-full bg-white">
                        <thead className="bg-yellow-50">
                            <tr>
                                <th className="py-2 px-3 text-left text-xs font-medium text-yellow-800 uppercase">Ngày</th>
                                <th className="py-2 px-3 text-left text-xs font-medium text-yellow-800 uppercase">Mô tả</th>
                                <th className="py-2 px-3 text-left text-xs font-medium text-yellow-800 uppercase">Người ghi nhận</th>
                                <th className="py-2 px-3 text-left text-xs font-medium text-yellow-800 uppercase">Số tiền</th>
                                <th className="py-2 px-3 text-left text-xs font-medium text-yellow-800 uppercase">Hành động</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-yellow-200">
                            {pendingExpenses.map(expense => (
                                <tr key={expense.id}>
                                    <td className="py-3 px-3 text-sm text-gray-600">{format(expense.expense_date, 'dd/MM/yyyy')}</td>
                                    <td className="py-3 px-3 text-sm text-gray-800 font-medium">{expense.description}</td>
                                    <td className="py-3 px-3 text-sm text-gray-600">{expense.staffName}</td>
                                    <td className="py-3 px-3 text-sm font-semibold text-red-600">{expense.amount.toLocaleString('vi-VN')}₫</td>
                                    <td className="py-3 px-3 text-sm">
                                        <div className="flex items-center space-x-2">
                                            <button onClick={() => handleStatusUpdate(expense, 'Đã duyệt')} className="flex items-center px-3 py-1 bg-green-500 text-white rounded-md text-xs font-semibold hover:bg-green-600" title="Duyệt">
                                                <CheckIcon className="h-4 w-4 mr-1"/> Duyệt
                                            </button>
                                            <button onClick={() => handleStatusUpdate(expense, 'Từ chối')} className="flex items-center px-3 py-1 bg-red-500 text-white rounded-md text-xs font-semibold hover:bg-red-600" title="Từ chối">
                                                <XIcon className="h-4 w-4 mr-1"/> Từ chối
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                 </div>
            </Card>
        ) : null
    );

    return (
        <>
            <h2 className="text-3xl font-bold text-slate-900 mb-6">Quản lý chi phí</h2>

            <PendingApprovalCard />

            <Card>
                <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full md:w-auto">
                        <div>
                            <label htmlFor="start-date" className="block text-sm font-medium text-gray-700 mb-1">Từ ngày</label>
                            <input type="date" id="start-date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"/>
                        </div>
                        <div>
                            <label htmlFor="end-date" className="block text-sm font-medium text-gray-700 mb-1">Đến ngày</label>
                            <input type="date" id="end-date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"/>
                        </div>
                        <div>
                            <label htmlFor="staff-select" className="block text-sm font-medium text-gray-700 mb-1">Người ghi nhận</label>
                            <select id="staff-select" value={selectedStaffId} onChange={e => setSelectedStaffId(e.target.value)} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm">
                                <option value="all">Tất cả</option>
                                {staff.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                <option value="other">Người khác</option>
                            </select>
                        </div>
                    </div>
                     {permissions.has('manage_expenses') && (
                        <button onClick={handleOpenAddModal} className="w-full md:w-auto bg-primary-600 text-white px-4 py-2 rounded-md text-sm font-semibold hover:bg-primary-700 transition-colors">
                            + Thêm chi phí
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    <div className="bg-indigo-50 p-4 rounded-lg">
                        <p className="text-sm text-slate-500">Tổng chi phí đã duyệt</p>
                        <p className="text-2xl font-bold text-primary-600">{totalApproved.toLocaleString('vi-VN')}₫</p>
                    </div>
                    <div className="bg-yellow-50 p-4 rounded-lg">
                        <p className="text-sm text-slate-500">Tổng chi phí chờ duyệt</p>
                        <p className="text-2xl font-bold text-yellow-600">{totalPending.toLocaleString('vi-VN')}₫</p>
                    </div>
                </div>
                
                <div className="space-y-4">
                     {filteredExpenses.map(expense => {
                        const canEdit = currentUser.role === 'Quản lý' || (expense.staff_id === currentUser.id && expense.status === 'Chờ duyệt');
                        return (
                            <ExpenseItem
                                key={expense.id}
                                expense={expense}
                                staffList={staff}
                                canEdit={canEdit}
                                onEdit={() => handleOpenEditModal(expense)}
                                onDelete={() => onDeleteExpense(expense.id)}
                            />
                        );
                     })}
                </div>
                 {filteredExpenses.length === 0 && <p className="text-center text-gray-500 py-10">Không có dữ liệu chi phí cho bộ lọc này.</p>}
            </Card>

            {currentExpense && (
                <Modal isOpen={isModalOpen} onClose={handleCloseModal} title={isEditing ? 'Chỉnh sửa chi phí' : 'Thêm chi phí mới'}>
                    <form onSubmit={handleSubmit}>
                        <div className="p-6 space-y-4">
                            <div>
                                <label htmlFor="recorder_selection" className="block text-sm font-medium">Người ghi nhận</label>
                                <select id="recorder_selection" value={recorderSelection} onChange={e => setRecorderSelection(e.target.value)} className="mt-1 block w-full">
                                    {staff.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                    <option value="other">Người khác...</option>
                                </select>
                            </div>

                            {recorderSelection === 'other' && (
                                <div>
                                    <label htmlFor="recorder_name" className="block text-sm font-medium">Tên người ghi nhận</label>
                                    <input type="text" name="recorder_name" id="recorder_name" value={currentExpense.recorder_name || ''} onChange={handleInputChange} className="mt-1 block w-full" required />
                                </div>
                            )}

                            <div>
                                <label htmlFor="expense_date" className="block text-sm font-medium">Ngày chi</label>
                                <input type="date" name="expense_date" id="expense_date" value={format(currentExpense.expense_date || new Date(), 'yyyy-MM-dd')} onChange={handleInputChange} className="mt-1 block w-full" required />
                            </div>
                            <div>
                                <label htmlFor="category" className="block text-sm font-medium">Danh mục</label>
                                <select name="category" id="category" value={currentExpense.category} onChange={handleInputChange} className="mt-1 block w-full" required>
                                    {expenseCategories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                                </select>
                            </div>
                             <div>
                                <label htmlFor="amount" className="block text-sm font-medium">Số tiền (VND)</label>
                                <input type="number" name="amount" id="amount" value={currentExpense.amount} onChange={handleInputChange} className="mt-1 block w-full" required min="0" />
                            </div>
                            <div>
                                <label htmlFor="description" className="block text-sm font-medium">Mô tả</label>
                                <textarea name="description" id="description" value={currentExpense.description} onChange={handleInputChange} rows={3} className="mt-1 block w-full" required></textarea>
                            </div>
                        </div>
                        <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                            <button type="submit" className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-primary-600 text-base font-medium text-white hover:bg-primary-700 sm:ml-3 sm:w-auto sm:text-sm">Lưu</button>
                            <button type="button" onClick={handleCloseModal} className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 sm:mt-0 sm:w-auto sm:text-sm">Hủy</button>
                        </div>
                    </form>
                </Modal>
            )}
        </>
    );
};

export default Expenses;