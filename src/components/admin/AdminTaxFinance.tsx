import React, { useState, useEffect, useMemo } from 'react';
import {
  DollarSign,
  TrendingUp,
  Receipt,
  FileText,
  Building,
  RefreshCcw,
  Plus,
  Trash2,
  Download,
  Printer,
  X,
  CheckCircle2,
  AlertCircle,
  Eye,
  Sliders,
  Calendar,
  Filter,
  Search,
  ExternalLink,
  ShieldCheck,
  CreditCard,
  ArrowDownLeft,
  ArrowUpRight,
  ChevronDown
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface IncomeEntry {
  id: string;
  transaction_id: string;
  date: string;
  client_name: string;
  client_email?: string;
  client_phone?: string;
  service_category: string;
  gross_amount: number;
  tax_rate: number;
  tax_amount: number;
  net_amount: number;
  payment_mode: string;
  reference_no?: string;
  notes?: string;
  created_at: string;
}

interface ExpenseEntry {
  id: string;
  expense_id: string;
  date: string;
  vendor_name: string;
  category: string;
  subcategory?: string;
  payment_mode: string;
  reference_no?: string;
  gross_amount: number;
  tax_rate: number;
  tax_amount: number;
  net_amount: number;
  bank_account_id?: string;
  invoice_receipt_url?: string;
  notes?: string;
  is_recurring: number;
  created_at: string;
}

interface RefundEntry {
  id: string;
  refund_id: string;
  client_name: string;
  refund_date: string;
  reason: string;
  original_amount: number;
  refund_amount: number;
  tax_adjustment_amount: number;
  net_refund_deduction: number;
  refund_mode: string;
  bank_transaction_ref?: string;
  status: string;
  created_at: string;
}

interface BankAccount {
  id: string;
  bank_name: string;
  account_number: string;
  ifsc_code: string;
  branch?: string;
  account_type: string;
  opening_balance: number;
  current_balance: number;
  is_primary: number;
}

interface BankTransaction {
  id: string;
  bank_account_id: string;
  transaction_date: string;
  type: string;
  amount: number;
  balance_after?: number;
  party_name?: string;
  reference_no?: string;
  description?: string;
  status: string;
  created_at: string;
}

interface InvoiceRecord {
  id: string;
  invoice_number?: string;
  customer_name: string;
  customer_email: string;
  customer_phone?: string;
  billing_address?: string;
  product_name: string;
  description?: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  tax_amount: number;
  tax_rate?: number;
  cgst_amount?: number;
  sgst_amount?: number;
  igst_amount?: number;
  final_total: number;
  currency: string;
  status: string;
  payment_method: string;
  payment_reference?: string;
  notes?: string;
  invoice_date: string;
  created_at: string;
}

interface TaxSettings {
  id?: string;
  business_name: string;
  legal_entity: string;
  gstin: string;
  pan: string;
  state: string;
  state_code: string;
  registered_address: string;
  default_currency: string;
  invoice_prefix: string;
  next_invoice_number: number;
}

interface ReportSummary {
  grossIncome: number;
  taxCollected: number;
  totalRefunds: number;
  taxAdjustedOnRefunds: number;
  netRevenue: number;
  totalExpenses: number;
  taxPaidOnExpenses: number;
  netProfit: number;
  netTaxPayable: number;
  incomeCount: number;
  expenseCount: number;
  refundCount: number;
  categoryBreakdown: Record<string, number>;
  expenseCategoryBreakdown: Record<string, number>;
}

export const AdminTaxFinance: React.FC = () => {
  const { token } = useAuth();
  const [subTab, setSubTab] = useState<'overview' | 'income' | 'expenses' | 'refunds' | 'bank' | 'invoices' | 'settings'>('overview');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Data states
  const [report, setReport] = useState<ReportSummary | null>(null);
  const [incomeList, setIncomeList] = useState<IncomeEntry[]>([]);
  const [expenseList, setExpenseList] = useState<ExpenseEntry[]>([]);
  const [refundList, setRefundList] = useState<RefundEntry[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [bankTransactions, setBankTransactions] = useState<BankTransaction[]>([]);
  const [invoicesList, setInvoicesList] = useState<InvoiceRecord[]>([]);
  const [settings, setSettings] = useState<TaxSettings>({
    business_name: 'VIB Digital Services',
    legal_entity: 'Proprietorship',
    gstin: '',
    pan: '',
    state: 'Assam',
    state_code: '18',
    registered_address: 'Guwahati, Assam, India',
    default_currency: 'INR',
    invoice_prefix: 'VIB-INV-',
    next_invoice_number: 1001
  });

  // Filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // Modals
  const [showIncomeModal, setShowIncomeModal] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [showBankModal, setShowBankModal] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceRecord | null>(null);

  // Form states
  const [incomeForm, setIncomeForm] = useState({
    date: new Date().toISOString().split('T')[0],
    client_name: '',
    client_email: '',
    client_phone: '',
    service_category: 'Account Sales',
    gross_amount: '',
    tax_rate: '0',
    payment_mode: 'UPI',
    reference_no: '',
    bank_account_id: '',
    notes: ''
  });

  const [expenseForm, setExpenseForm] = useState({
    date: new Date().toISOString().split('T')[0],
    vendor_name: '',
    category: 'Server & Infrastructure',
    subcategory: '',
    payment_mode: 'Bank Transfer',
    reference_no: '',
    gross_amount: '',
    tax_rate: '0',
    bank_account_id: '',
    invoice_receipt_url: '',
    notes: '',
    is_recurring: false
  });

  const [refundForm, setRefundForm] = useState({
    client_name: '',
    refund_date: new Date().toISOString().split('T')[0],
    reason: '',
    original_amount: '',
    refund_amount: '',
    tax_adjustment_amount: '0',
    refund_mode: 'UPI',
    bank_account_id: '',
    bank_transaction_ref: ''
  });

  const [bankForm, setBankForm] = useState({
    bank_name: '',
    account_number: '',
    ifsc_code: '',
    branch: '',
    account_type: 'CURRENT',
    opening_balance: '0',
    is_primary: false
  });

  const [invoiceForm, setInvoiceForm] = useState({
    customer_name: '',
    customer_email: '',
    customer_phone: '',
    billing_address: '',
    client_state: 'Assam',
    product_name: '',
    description: '',
    quantity: '1',
    unit_price: '',
    tax_rate: '0',
    payment_method: 'UPI',
    payment_reference: '',
    notes: ''
  });

  const authHeader = useMemo(() => ({
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  }), [token]);

  const showNotification = (msg: string, isErr = false) => {
    if (isErr) {
      setErrorMsg(msg);
      setTimeout(() => setErrorMsg(''), 4500);
    } else {
      setSuccessMsg(msg);
      setTimeout(() => setSuccessMsg(''), 4500);
    }
  };

  const fetchReports = async () => {
    try {
      let url = '/api/admin/tax/reports';
      const params = new URLSearchParams();
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);
      if (params.toString()) url += `?${params.toString()}`;

      const res = await fetch(url, { headers: authHeader });
      if (res.ok) {
        const data = await res.json();
        setReport(data);
      }
    } catch (e) {
      console.error('Fetch reports error:', e);
    }
  };

  const fetchIncome = async () => {
    try {
      const res = await fetch('/api/admin/tax/income', { headers: authHeader });
      if (res.ok) setIncomeList(await res.json());
    } catch (e) {
      console.error('Fetch income error:', e);
    }
  };

  const fetchExpenses = async () => {
    try {
      const res = await fetch('/api/admin/tax/expenses', { headers: authHeader });
      if (res.ok) setExpenseList(await res.json());
    } catch (e) {
      console.error('Fetch expenses error:', e);
    }
  };

  const fetchRefunds = async () => {
    try {
      const res = await fetch('/api/admin/tax/refunds', { headers: authHeader });
      if (res.ok) setRefundList(await res.json());
    } catch (e) {
      console.error('Fetch refunds error:', e);
    }
  };

  const fetchBankData = async () => {
    try {
      const res = await fetch('/api/admin/tax/bank', { headers: authHeader });
      if (res.ok) {
        const data = await res.json();
        setBankAccounts(data.accounts || []);
        setBankTransactions(data.transactions || []);
      }
    } catch (e) {
      console.error('Fetch bank data error:', e);
    }
  };

  const fetchInvoices = async () => {
    try {
      const res = await fetch('/api/admin/tax/invoices', { headers: authHeader });
      if (res.ok) setInvoicesList(await res.json());
    } catch (e) {
      console.error('Fetch invoices error:', e);
    }
  };

  const fetchSettings = async () => {
    try {
      const res = await fetch('/api/admin/tax/settings', { headers: authHeader });
      if (res.ok) {
        const data = await res.json();
        if (data && data.business_name) setSettings(data);
      }
    } catch (e) {
      console.error('Fetch settings error:', e);
    }
  };

  const loadAll = async () => {
    setLoading(true);
    await Promise.all([
      fetchReports(),
      fetchIncome(),
      fetchExpenses(),
      fetchRefunds(),
      fetchBankData(),
      fetchInvoices(),
      fetchSettings()
    ]);
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
  }, [startDate, endDate]);

  // Form Submissions
  const handleCreateIncome = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incomeForm.client_name || !incomeForm.gross_amount) {
      showNotification('Client name and gross amount are required', true);
      return;
    }
    try {
      const res = await fetch('/api/admin/tax/income', {
        method: 'POST',
        headers: authHeader,
        body: JSON.stringify({
          ...incomeForm,
          gross_amount: Number(incomeForm.gross_amount),
          tax_rate: Number(incomeForm.tax_rate)
        })
      });
      if (res.ok) {
        showNotification('Income entry recorded successfully');
        setShowIncomeModal(false);
        setIncomeForm({
          date: new Date().toISOString().split('T')[0],
          client_name: '',
          client_email: '',
          client_phone: '',
          service_category: 'Account Sales',
          gross_amount: '',
          tax_rate: '0',
          payment_mode: 'UPI',
          reference_no: '',
          bank_account_id: '',
          notes: ''
        });
        loadAll();
      } else {
        const err = await res.json();
        showNotification(err.error || 'Failed to save income', true);
      }
    } catch {
      showNotification('Network error while saving income', true);
    }
  };

  const handleDeleteIncome = async (id: string) => {
    if (!confirm('Are you sure you want to delete this income entry?')) return;
    try {
      const res = await fetch(`/api/admin/tax/income/${id}`, { method: 'DELETE', headers: authHeader });
      if (res.ok) {
        showNotification('Income entry deleted');
        loadAll();
      }
    } catch {
      showNotification('Failed to delete income', true);
    }
  };

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseForm.vendor_name || !expenseForm.gross_amount) {
      showNotification('Vendor name and amount are required', true);
      return;
    }
    try {
      const res = await fetch('/api/admin/tax/expenses', {
        method: 'POST',
        headers: authHeader,
        body: JSON.stringify({
          ...expenseForm,
          gross_amount: Number(expenseForm.gross_amount),
          tax_rate: Number(expenseForm.tax_rate)
        })
      });
      if (res.ok) {
        showNotification('Expense recorded successfully');
        setShowExpenseModal(false);
        setExpenseForm({
          date: new Date().toISOString().split('T')[0],
          vendor_name: '',
          category: 'Server & Infrastructure',
          subcategory: '',
          payment_mode: 'Bank Transfer',
          reference_no: '',
          gross_amount: '',
          tax_rate: '0',
          bank_account_id: '',
          invoice_receipt_url: '',
          notes: '',
          is_recurring: false
        });
        loadAll();
      } else {
        const err = await res.json();
        showNotification(err.error || 'Failed to record expense', true);
      }
    } catch {
      showNotification('Network error while recording expense', true);
    }
  };

  const handleDeleteExpense = async (id: string) => {
    if (!confirm('Are you sure you want to delete this expense?')) return;
    try {
      const res = await fetch(`/api/admin/tax/expenses/${id}`, { method: 'DELETE', headers: authHeader });
      if (res.ok) {
        showNotification('Expense deleted');
        loadAll();
      }
    } catch {
      showNotification('Failed to delete expense', true);
    }
  };

  const handleCreateRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundForm.client_name || !refundForm.refund_amount) {
      showNotification('Client name and refund amount are required', true);
      return;
    }
    try {
      const res = await fetch('/api/admin/tax/refunds', {
        method: 'POST',
        headers: authHeader,
        body: JSON.stringify({
          ...refundForm,
          original_amount: Number(refundForm.original_amount || refundForm.refund_amount),
          refund_amount: Number(refundForm.refund_amount),
          tax_adjustment_amount: Number(refundForm.tax_adjustment_amount || 0)
        })
      });
      if (res.ok) {
        showNotification('Refund logged and deducted from tax ledger');
        setShowRefundModal(false);
        setRefundForm({
          client_name: '',
          refund_date: new Date().toISOString().split('T')[0],
          reason: '',
          original_amount: '',
          refund_amount: '',
          tax_adjustment_amount: '0',
          refund_mode: 'UPI',
          bank_account_id: '',
          bank_transaction_ref: ''
        });
        loadAll();
      }
    } catch {
      showNotification('Failed to record refund', true);
    }
  };

  const handleCreateBankAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bankForm.bank_name || !bankForm.account_number || !bankForm.ifsc_code) {
      showNotification('Bank name, account number, and IFSC are required', true);
      return;
    }
    try {
      const res = await fetch('/api/admin/tax/bank/accounts', {
        method: 'POST',
        headers: authHeader,
        body: JSON.stringify({
          ...bankForm,
          opening_balance: Number(bankForm.opening_balance || 0),
          is_primary: bankForm.is_primary ? 1 : 0
        })
      });
      if (res.ok) {
        showNotification('Bank account registered');
        setShowBankModal(false);
        setBankForm({
          bank_name: '',
          account_number: '',
          ifsc_code: '',
          branch: '',
          account_type: 'CURRENT',
          opening_balance: '0',
          is_primary: false
        });
        fetchBankData();
      }
    } catch {
      showNotification('Failed to create bank account', true);
    }
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceForm.customer_name || !invoiceForm.product_name || !invoiceForm.unit_price) {
      showNotification('Customer name, product name, and unit price are required', true);
      return;
    }
    try {
      const res = await fetch('/api/admin/tax/invoices', {
        method: 'POST',
        headers: authHeader,
        body: JSON.stringify({
          ...invoiceForm,
          quantity: Number(invoiceForm.quantity || 1),
          unit_price: Number(invoiceForm.unit_price),
          tax_rate: Number(invoiceForm.tax_rate || 0)
        })
      });
      if (res.ok) {
        showNotification('Tax invoice generated successfully');
        setShowInvoiceModal(false);
        setInvoiceForm({
          customer_name: '',
          customer_email: '',
          customer_phone: '',
          billing_address: '',
          client_state: 'Assam',
          product_name: '',
          description: '',
          quantity: '1',
          unit_price: '',
          tax_rate: '0',
          payment_method: 'UPI',
          payment_reference: '',
          notes: ''
        });
        fetchInvoices();
      } else {
        const err = await res.json();
        showNotification(err.error || 'Failed to create invoice', true);
      }
    } catch {
      showNotification('Failed to generate invoice', true);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/tax/settings', {
        method: 'POST',
        headers: authHeader,
        body: JSON.stringify(settings)
      });
      if (res.ok) {
        showNotification('Tax & Business settings saved');
      }
    } catch {
      showNotification('Failed to save settings', true);
    }
  };

  // CSV Export for CA filing
  const exportToCSV = (type: 'income' | 'expenses' | 'invoices') => {
    let rows: string[][] = [];
    let filename = `VIB_${type}_${new Date().toISOString().split('T')[0]}.csv`;

    if (type === 'income') {
      rows.push(['Date', 'Txn ID', 'Client Name', 'Category', 'Gross (INR)', 'Tax Rate (%)', 'Tax (INR)', 'Net (INR)', 'Mode', 'Ref No']);
      incomeList.forEach(r => {
        rows.push([
          r.date,
          r.transaction_id,
          `"${r.client_name}"`,
          `"${r.service_category}"`,
          String(r.gross_amount),
          String(r.tax_rate),
          String(r.tax_amount),
          String(r.net_amount),
          r.payment_mode,
          r.reference_no || ''
        ]);
      });
    } else if (type === 'expenses') {
      rows.push(['Date', 'Expense ID', 'Vendor', 'Category', 'Subcategory', 'Gross (INR)', 'Tax Rate (%)', 'Tax (INR)', 'Net (INR)', 'Mode', 'Ref No']);
      expenseList.forEach(r => {
        rows.push([
          r.date,
          r.expense_id,
          `"${r.vendor_name}"`,
          `"${r.category}"`,
          `"${r.subcategory || ''}"`,
          String(r.gross_amount),
          String(r.tax_rate),
          String(r.tax_amount),
          String(r.net_amount),
          r.payment_mode,
          r.reference_no || ''
        ]);
      });
    } else {
      rows.push(['Invoice Number', 'Date', 'Customer Name', 'Product', 'Qty', 'Unit Price', 'Subtotal', 'Tax Rate', 'Tax Amount', 'Final Total', 'Status']);
      invoicesList.forEach(r => {
        rows.push([
          r.invoice_number || r.id,
          r.invoice_date,
          `"${r.customer_name}"`,
          `"${r.product_name}"`,
          String(r.quantity),
          String(r.unit_price),
          String(r.subtotal),
          String(r.tax_rate || 0),
          String(r.tax_amount),
          String(r.final_total),
          r.status
        ]);
      });
    }

    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map(e => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 animate-in fade-in pb-16">
      {/* Header Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-purple-950/40 via-[#0e0f24] to-[#0c0d1c] border border-purple-500/20">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold font-mono tracking-wider bg-purple-500/20 text-purple-300 border border-purple-500/30">
              LEGAL ENTITY: {settings.legal_entity.toUpperCase()} ({settings.state.toUpperCase()})
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold font-mono tracking-wider bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
              GUWAHATI JURISDICTION
            </span>
          </div>
          <h2 className="text-2xl font-black font-rajdhani text-white uppercase tracking-wider mt-1.5 flex items-center gap-2">
            <span>Tax & Financial Administration</span>
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">
            Document-aligned accounting ledger, GST calculations, verified tax income, deductible operational expenses, bank tracker, and compliant invoices.
          </p>
        </div>

        {/* Global Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => loadAll()}
            disabled={loading}
            className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 font-bold text-xs uppercase font-rajdhani tracking-wider flex items-center gap-1.5 border border-white/10 cursor-pointer"
          >
            <RefreshCcw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>

          <button
            type="button"
            onClick={() => setShowIncomeModal(true)}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase font-rajdhani tracking-wider flex items-center gap-1.5 shadow-md cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Tax Income</span>
          </button>

          <button
            type="button"
            onClick={() => setShowExpenseModal(true)}
            className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs uppercase font-rajdhani tracking-wider flex items-center gap-1.5 shadow-md cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Record Expense</span>
          </button>

          <button
            type="button"
            onClick={() => setShowInvoiceModal(true)}
            className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs uppercase font-rajdhani tracking-wider flex items-center gap-1.5 shadow-md cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Invoice</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {successMsg && (
        <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2 animate-in fade-in">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Sub-Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-2">
        {[
          { key: 'overview', label: 'Financial Overview', icon: TrendingUp },
          { key: 'income', label: 'Tax Income', count: incomeList.length, icon: ArrowDownLeft },
          { key: 'expenses', label: 'Operational Expenses', count: expenseList.length, icon: ArrowUpRight },
          { key: 'refunds', label: 'Tax Refunds & Adjustments', count: refundList.length, icon: RefreshCcw },
          { key: 'bank', label: 'Bank Accounts & Cash Flow', count: bankAccounts.length, icon: Building },
          { key: 'invoices', label: 'Invoices & Billing', count: invoicesList.length, icon: FileText },
          { key: 'settings', label: 'Entity Profile & CA Filing', icon: Sliders }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = subTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSubTab(tab.key as any)}
              className={`px-3.5 py-2 rounded-xl font-rajdhani font-bold text-xs tracking-wider uppercase flex items-center gap-1.5 transition-all cursor-pointer ${
                isActive
                  ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
                  : 'bg-[#0f1026] text-gray-400 hover:text-white hover:bg-white/5 border border-white/5'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${isActive ? 'bg-purple-800 text-purple-200' : 'bg-white/10 text-gray-400'}`}>
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* 1. OVERVIEW TAB */}
      {/* ========================================================================= */}
      {subTab === 'overview' && (
        <div className="space-y-6">
          {/* Date Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-[#0c0d1c] border border-white/5 text-xs font-mono">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-gray-400 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-purple-400" /> Range:
              </span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-purple-500"
              />
              <span className="text-gray-500">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-purple-500"
              />
              {(startDate || endDate) && (
                <button
                  type="button"
                  onClick={() => { setStartDate(''); setEndDate(''); }}
                  className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-gray-300 text-[10px]"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => exportToCSV('income')}
                className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 text-xs font-bold font-rajdhani uppercase tracking-wider flex items-center gap-1 border border-white/10"
              >
                <Download className="w-3 h-3" />
                <span>Export Income CSV</span>
              </button>
              <button
                type="button"
                onClick={() => exportToCSV('expenses')}
                className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 text-xs font-bold font-rajdhani uppercase tracking-wider flex items-center gap-1 border border-white/10"
              >
                <Download className="w-3 h-3" />
                <span>Export Expenses CSV</span>
              </button>
            </div>
          </div>

          {/* Key Metrics Grid */}
          {report && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl bg-[#0c0d1c] border border-white/5">
                <div className="text-[10px] font-mono uppercase text-gray-400">Gross Tax Income</div>
                <div className="text-2xl font-black font-rajdhani text-emerald-400 mt-1">
                  ₹{Number(report.grossIncome || 0).toLocaleString('en-IN')}
                </div>
                <div className="text-[10px] text-gray-500 font-mono mt-2">{report.incomeCount} manual tax entries</div>
              </div>

              <div className="p-4 rounded-2xl bg-[#0c0d1c] border border-white/5">
                <div className="text-[10px] font-mono uppercase text-gray-400">Total Refunds Issued</div>
                <div className="text-2xl font-black font-rajdhani text-rose-400 mt-1">
                  -₹{Number(report.totalRefunds || 0).toLocaleString('en-IN')}
                </div>
                <div className="text-[10px] text-gray-500 font-mono mt-2">{report.refundCount} customer refunds</div>
              </div>

              <div className="p-4 rounded-2xl bg-[#0c0d1c] border border-white/5">
                <div className="text-[10px] font-mono uppercase text-gray-400">Net Business Revenue</div>
                <div className="text-2xl font-black font-rajdhani text-white mt-1">
                  ₹{Number(report.netRevenue || 0).toLocaleString('en-IN')}
                </div>
                <div className="text-[10px] text-purple-400 font-mono mt-2">Gross minus refunds</div>
              </div>

              <div className="p-4 rounded-2xl bg-[#0c0d1c] border border-white/5">
                <div className="text-[10px] font-mono uppercase text-gray-400">Operating Expenses</div>
                <div className="text-2xl font-black font-rajdhani text-amber-400 mt-1">
                  ₹{Number(report.totalExpenses || 0).toLocaleString('en-IN')}
                </div>
                <div className="text-[10px] text-gray-500 font-mono mt-2">{report.expenseCount} deductible expenses</div>
              </div>

              <div className="p-4 rounded-2xl bg-[#0c0d1c] border border-white/5">
                <div className="text-[10px] font-mono uppercase text-gray-400">Net Business Profit</div>
                <div className={`text-2xl font-black font-rajdhani mt-1 ${report.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  ₹{Number(report.netProfit || 0).toLocaleString('en-IN')}
                </div>
                <div className="text-[10px] text-gray-500 font-mono mt-2">Revenue minus expenses</div>
              </div>

              <div className="p-4 rounded-2xl bg-[#0c0d1c] border border-white/5">
                <div className="text-[10px] font-mono uppercase text-gray-400">GST Collected</div>
                <div className="text-2xl font-black font-rajdhani text-purple-300 mt-1">
                  ₹{Number(report.taxCollected || 0).toLocaleString('en-IN')}
                </div>
                <div className="text-[10px] text-gray-500 font-mono mt-2">From taxable digital sales</div>
              </div>

              <div className="p-4 rounded-2xl bg-[#0c0d1c] border border-white/5">
                <div className="text-[10px] font-mono uppercase text-gray-400">Tax Paid on Expenses (ITC)</div>
                <div className="text-2xl font-black font-rajdhani text-blue-300 mt-1">
                  ₹{Number(report.taxPaidOnExpenses || 0).toLocaleString('en-IN')}
                </div>
                <div className="text-[10px] text-gray-500 font-mono mt-2">Eligible input tax credit</div>
              </div>

              <div className="p-4 rounded-2xl bg-[#0c0d1c] border border-purple-500/30 bg-purple-950/20">
                <div className="text-[10px] font-mono uppercase text-purple-300 font-bold">Estimated Net Tax Liability</div>
                <div className="text-2xl font-black font-rajdhani text-purple-200 mt-1">
                  ₹{Number(report.netTaxPayable || 0).toLocaleString('en-IN')}
                </div>
                <div className="text-[10px] text-purple-400 font-mono mt-2">Collected minus credits/refunds</div>
              </div>
            </div>
          )}

          {/* Breakdowns */}
          {report && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-[#0c0d1c] border border-white/5 space-y-3">
                <h3 className="text-sm font-bold font-rajdhani uppercase text-white tracking-wider flex items-center gap-1.5">
                  <ArrowDownLeft className="w-4 h-4 text-emerald-400" />
                  <span>Income by Service Category</span>
                </h3>
                <div className="space-y-2 font-mono text-xs">
                  {Object.entries(report.categoryBreakdown || {}).length === 0 ? (
                    <div className="text-gray-500 py-3 text-center">No income records in range</div>
                  ) : (
                    Object.entries(report.categoryBreakdown).map(([cat, amt]) => (
                      <div key={cat} className="flex items-center justify-between p-2 rounded bg-white/5 border border-white/5">
                        <span className="text-gray-300">{cat}</span>
                        <span className="font-bold text-emerald-400">₹{Number(amt).toLocaleString('en-IN')}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-[#0c0d1c] border border-white/5 space-y-3">
                <h3 className="text-sm font-bold font-rajdhani uppercase text-white tracking-wider flex items-center gap-1.5">
                  <ArrowUpRight className="w-4 h-4 text-rose-400" />
                  <span>Expenses by Department / Category</span>
                </h3>
                <div className="space-y-2 font-mono text-xs">
                  {Object.entries(report.expenseCategoryBreakdown || {}).length === 0 ? (
                    <div className="text-gray-500 py-3 text-center">No expense records in range</div>
                  ) : (
                    Object.entries(report.expenseCategoryBreakdown).map(([cat, amt]) => (
                      <div key={cat} className="flex items-center justify-between p-2 rounded bg-white/5 border border-white/5">
                        <span className="text-gray-300">{cat}</span>
                        <span className="font-bold text-rose-400">₹{Number(amt).toLocaleString('en-IN')}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. TAX INCOME TAB */}
      {/* ========================================================================= */}
      {subTab === 'income' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold font-rajdhani uppercase text-white tracking-wider">
                Official Tax Income Registry ({incomeList.length})
              </h3>
              <p className="text-xs text-gray-400">
                Audited digital service receipts with applied GST rates and net calculations.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowIncomeModal(true)}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase font-rajdhani tracking-wider flex items-center gap-1.5 cursor-pointer shadow-md"
            >
              <Plus className="w-4 h-4" />
              <span>Record Tax Income</span>
            </button>
          </div>

          <div className="rounded-2xl bg-[#0c0d1c] border border-white/5 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-white/5 text-gray-400 uppercase tracking-wider border-b border-white/10">
                  <tr>
                    <th className="p-3">Date</th>
                    <th className="p-3">Txn ID / Ref</th>
                    <th className="p-3">Client</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Gross</th>
                    <th className="p-3">GST Rate</th>
                    <th className="p-3">GST Amount</th>
                    <th className="p-3">Net Income</th>
                    <th className="p-3">Mode</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-gray-300">
                  {incomeList.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="p-8 text-center text-gray-500 font-sans">
                        No tax income recorded. Click "Record Tax Income" to log verified earnings.
                      </td>
                    </tr>
                  ) : (
                    incomeList.map((item) => (
                      <tr key={item.id} className="hover:bg-white/[0.02]">
                        <td className="p-3 text-gray-400">{item.date}</td>
                        <td className="p-3 text-purple-300 font-bold">{item.transaction_id}</td>
                        <td className="p-3 text-white font-sans font-medium">{item.client_name}</td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded bg-white/5 text-[10px] text-gray-300 border border-white/10">
                            {item.service_category}
                          </span>
                        </td>
                        <td className="p-3 font-bold text-white">₹{Number(item.gross_amount).toLocaleString('en-IN')}</td>
                        <td className="p-3 text-gray-400">{item.tax_rate}%</td>
                        <td className="p-3 text-amber-300">₹{Number(item.tax_amount).toLocaleString('en-IN')}</td>
                        <td className="p-3 font-bold text-emerald-400">₹{Number(item.net_amount).toLocaleString('en-IN')}</td>
                        <td className="p-3 text-gray-400">{item.payment_mode}</td>
                        <td className="p-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteIncome(item.id)}
                            className="p-1 rounded hover:bg-rose-500/20 text-rose-400 hover:text-rose-300"
                            title="Delete entry"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. OPERATIONAL EXPENSES TAB */}
      {/* ========================================================================= */}
      {subTab === 'expenses' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold font-rajdhani uppercase text-white tracking-wider">
                Operational Expenses Ledger ({expenseList.length})
              </h3>
              <p className="text-xs text-gray-400">
                Authorized tax-deductible expenditures, server costs, licenses, and inventory purchases.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowExpenseModal(true)}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs uppercase font-rajdhani tracking-wider flex items-center gap-1.5 cursor-pointer shadow-md"
            >
              <Plus className="w-4 h-4" />
              <span>Record Expense</span>
            </button>
          </div>

          <div className="rounded-2xl bg-[#0c0d1c] border border-white/5 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-white/5 text-gray-400 uppercase tracking-wider border-b border-white/10">
                  <tr>
                    <th className="p-3">Date</th>
                    <th className="p-3">Expense ID</th>
                    <th className="p-3">Vendor</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Gross</th>
                    <th className="p-3">Tax Paid</th>
                    <th className="p-3">Net</th>
                    <th className="p-3">Mode</th>
                    <th className="p-3">Receipt</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-gray-300">
                  {expenseList.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="p-8 text-center text-gray-500 font-sans">
                        No operational expenses recorded. Click "Record Expense" to log business costs.
                      </td>
                    </tr>
                  ) : (
                    expenseList.map((item) => (
                      <tr key={item.id} className="hover:bg-white/[0.02]">
                        <td className="p-3 text-gray-400">{item.date}</td>
                        <td className="p-3 text-gray-400">{item.expense_id}</td>
                        <td className="p-3 font-sans font-medium text-white">{item.vendor_name}</td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded bg-white/5 text-[10px] text-gray-300 border border-white/10">
                            {item.category}
                          </span>
                        </td>
                        <td className="p-3 font-bold text-rose-400">₹{Number(item.gross_amount).toLocaleString('en-IN')}</td>
                        <td className="p-3 text-gray-400">₹{Number(item.tax_amount).toLocaleString('en-IN')}</td>
                        <td className="p-3 font-bold text-white">₹{Number(item.net_amount).toLocaleString('en-IN')}</td>
                        <td className="p-3 text-gray-400">{item.payment_mode}</td>
                        <td className="p-3">
                          {item.invoice_receipt_url ? (
                            <a
                              href={item.invoice_receipt_url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-purple-400 hover:underline flex items-center gap-1"
                            >
                              <span>View</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ) : (
                            <span className="text-gray-600">—</span>
                          )}
                        </td>
                        <td className="p-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteExpense(item.id)}
                            className="p-1 rounded hover:bg-rose-500/20 text-rose-400 hover:text-rose-300"
                            title="Delete expense"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. REFUNDS TAB */}
      {/* ========================================================================= */}
      {subTab === 'refunds' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold font-rajdhani uppercase text-white tracking-wider">
                Tax Refunds & Revenue Reversals ({refundList.length})
              </h3>
              <p className="text-xs text-gray-400">
                Official refunds reducing gross taxable income and balancing GST liabilities.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowRefundModal(true)}
              className="px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-600 text-white font-bold text-xs uppercase font-rajdhani tracking-wider flex items-center gap-1.5 cursor-pointer shadow-md"
            >
              <Plus className="w-4 h-4" />
              <span>Record Refund</span>
            </button>
          </div>

          <div className="rounded-2xl bg-[#0c0d1c] border border-white/5 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-white/5 text-gray-400 uppercase tracking-wider border-b border-white/10">
                  <tr>
                    <th className="p-3">Date</th>
                    <th className="p-3">Refund ID</th>
                    <th className="p-3">Client</th>
                    <th className="p-3">Reason</th>
                    <th className="p-3">Original Amt</th>
                    <th className="p-3">Refund Amt</th>
                    <th className="p-3">Tax Adjustment</th>
                    <th className="p-3">Net Deducted</th>
                    <th className="p-3">Mode</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-gray-300">
                  {refundList.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="p-8 text-center text-gray-500 font-sans">
                        No customer refunds logged. All gross income remains intact.
                      </td>
                    </tr>
                  ) : (
                    refundList.map((item) => (
                      <tr key={item.id} className="hover:bg-white/[0.02]">
                        <td className="p-3 text-gray-400">{item.refund_date}</td>
                        <td className="p-3 text-purple-300">{item.refund_id}</td>
                        <td className="p-3 font-sans font-medium text-white">{item.client_name}</td>
                        <td className="p-3 text-gray-300">{item.reason}</td>
                        <td className="p-3 text-gray-400">₹{Number(item.original_amount).toLocaleString('en-IN')}</td>
                        <td className="p-3 font-bold text-rose-400">₹{Number(item.refund_amount).toLocaleString('en-IN')}</td>
                        <td className="p-3 text-amber-300">₹{Number(item.tax_adjustment_amount).toLocaleString('en-IN')}</td>
                        <td className="p-3 font-bold text-white">₹{Number(item.net_refund_deduction).toLocaleString('en-IN')}</td>
                        <td className="p-3 text-gray-400">{item.refund_mode}</td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 text-[10px]">
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. BANK ACCOUNTS & CASH FLOW TAB */}
      {/* ========================================================================= */}
      {subTab === 'bank' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold font-rajdhani uppercase text-white tracking-wider">
                Corporate Bank Accounts & Real-Time Cash Flow
              </h3>
              <p className="text-xs text-gray-400">
                Opening balance reconciliation, automated deposit credits, expense withdrawals, and ledger.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowBankModal(true)}
              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs uppercase font-rajdhani tracking-wider flex items-center gap-1.5 cursor-pointer shadow-md"
            >
              <Plus className="w-4 h-4" />
              <span>Link Bank Account</span>
            </button>
          </div>

          {/* Accounts Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {bankAccounts.length === 0 ? (
              <div className="col-span-3 p-8 rounded-2xl bg-[#0c0d1c] border border-white/5 text-center text-gray-500 text-xs font-sans">
                No bank accounts linked yet. Click "Link Bank Account" to monitor financial institution balances.
              </div>
            ) : (
              bankAccounts.map((acc) => (
                <div key={acc.id} className="p-5 rounded-2xl bg-[#0c0d1c] border border-white/10 space-y-3 relative overflow-hidden">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Building className="w-4 h-4 text-purple-400" />
                      <span className="font-bold text-sm text-white font-sans">{acc.bank_name}</span>
                    </div>
                    {acc.is_primary ? (
                      <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
                        PRIMARY
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-white/5 text-gray-400 text-[10px]">
                        {acc.account_type}
                      </span>
                    )}
                  </div>

                  <div className="text-xs font-mono text-gray-400 space-y-0.5">
                    <div>A/C: •••• {acc.account_number.slice(-4)}</div>
                    <div>IFSC: {acc.ifsc_code}</div>
                    {acc.branch && <div>Branch: {acc.branch}</div>}
                  </div>

                  <div className="pt-2 border-t border-white/5 flex items-baseline justify-between">
                    <span className="text-[10px] uppercase font-mono text-gray-400">Reconciled Balance</span>
                    <span className="text-xl font-black font-rajdhani text-white">
                      ₹{Number(acc.current_balance || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Bank Transaction Ledger */}
          <div className="rounded-2xl bg-[#0c0d1c] border border-white/5 overflow-hidden space-y-3 p-4">
            <h4 className="text-sm font-bold font-rajdhani uppercase text-white tracking-wider">
              Bank Cash Flow Ledger ({bankTransactions.length})
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-white/5 text-gray-400 uppercase tracking-wider border-b border-white/10">
                  <tr>
                    <th className="p-3">Date</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Amount</th>
                    <th className="p-3">Party / Vendor</th>
                    <th className="p-3">Ref No</th>
                    <th className="p-3">Description</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-gray-300">
                  {bankTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-6 text-center text-gray-500 font-sans">
                        No banking movements recorded yet.
                      </td>
                    </tr>
                  ) : (
                    bankTransactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-white/[0.02]">
                        <td className="p-3 text-gray-400">{tx.transaction_date}</td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              tx.type === 'DEPOSIT' || tx.type === 'INTEREST'
                                ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
                                : 'bg-rose-500/10 text-rose-300 border border-rose-500/20'
                            }`}
                          >
                            {tx.type}
                          </span>
                        </td>
                        <td className={`p-3 font-bold ${tx.type === 'DEPOSIT' || tx.type === 'INTEREST' ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {tx.type === 'DEPOSIT' || tx.type === 'INTEREST' ? '+' : '-'}₹{Number(tx.amount).toLocaleString('en-IN')}
                        </td>
                        <td className="p-3 text-white font-sans">{tx.party_name || '—'}</td>
                        <td className="p-3 text-gray-400">{tx.reference_no || '—'}</td>
                        <td className="p-3 text-gray-300 font-sans">{tx.description || '—'}</td>
                        <td className="p-3">
                          <span className="text-[10px] text-gray-400 uppercase">{tx.status}</span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. INVOICES & BILLING TAB */}
      {/* ========================================================================= */}
      {subTab === 'invoices' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold font-rajdhani uppercase text-white tracking-wider">
                Tax & Commercial Invoices ({invoicesList.length})
              </h3>
              <p className="text-xs text-gray-400">
                Official invoices with conditional tax breakdown. (Note: 0% tax orders hide all GST rows per document rules).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => exportToCSV('invoices')}
                className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 font-bold text-xs uppercase font-rajdhani tracking-wider flex items-center gap-1.5 border border-white/10 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Invoices CSV</span>
              </button>
              <button
                type="button"
                onClick={() => setShowInvoiceModal(true)}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs uppercase font-rajdhani tracking-wider flex items-center gap-1.5 cursor-pointer shadow-md"
              >
                <Plus className="w-4 h-4" />
                <span>Create New Invoice</span>
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-[#0c0d1c] border border-white/5 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-white/5 text-gray-400 uppercase tracking-wider border-b border-white/10">
                  <tr>
                    <th className="p-3">Invoice #</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Customer</th>
                    <th className="p-3">Product / Service</th>
                    <th className="p-3">Subtotal</th>
                    <th className="p-3">Tax Rate</th>
                    <th className="p-3">Tax Amount</th>
                    <th className="p-3">Final Total</th>
                    <th className="p-3">Payment</th>
                    <th className="p-3 text-right">View / Print</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-gray-300">
                  {invoicesList.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="p-8 text-center text-gray-500 font-sans">
                        No invoices generated. Click "Create New Invoice" to issue a compliant tax invoice.
                      </td>
                    </tr>
                  ) : (
                    invoicesList.map((inv) => (
                      <tr key={inv.id} className="hover:bg-white/[0.02]">
                        <td className="p-3 font-bold text-purple-300">{inv.invoice_number || inv.id}</td>
                        <td className="p-3 text-gray-400">{inv.invoice_date}</td>
                        <td className="p-3 font-sans font-medium text-white">{inv.customer_name}</td>
                        <td className="p-3 text-gray-300 font-sans">{inv.product_name}</td>
                        <td className="p-3 text-gray-400">₹{Number(inv.subtotal).toLocaleString('en-IN')}</td>
                        <td className="p-3 text-gray-400">
                          {inv.tax_rate && Number(inv.tax_rate) > 0 ? `${inv.tax_rate}%` : 'Exempt / 0%'}
                        </td>
                        <td className="p-3 text-amber-300">₹{Number(inv.tax_amount || 0).toLocaleString('en-IN')}</td>
                        <td className="p-3 font-bold text-white">₹{Number(inv.final_total).toLocaleString('en-IN')}</td>
                        <td className="p-3 text-gray-400">{inv.payment_method}</td>
                        <td className="p-3 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedInvoice(inv)}
                            className="px-2.5 py-1 rounded bg-purple-600/20 hover:bg-purple-600/40 text-purple-300 font-bold text-[10px] uppercase font-rajdhani tracking-wider inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Preview</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 7. SETTINGS & ENTITY PROFILE TAB */}
      {/* ========================================================================= */}
      {subTab === 'settings' && (
        <div className="max-w-3xl space-y-6">
          <div>
            <h3 className="text-lg font-bold font-rajdhani uppercase text-white tracking-wider">
              Legal Business Entity & GST Profile
            </h3>
            <p className="text-xs text-gray-400">
              Company information printed on official invoices and used for state tax calculations (Assam Jurisdiction).
            </p>
          </div>

          <form onSubmit={handleSaveSettings} className="p-6 rounded-2xl bg-[#0c0d1c] border border-white/5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[11px] font-mono text-gray-400 uppercase">Trade / Business Name</label>
                <input
                  type="text"
                  value={settings.business_name}
                  onChange={(e) => setSettings({ ...settings, business_name: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-purple-500"
                  required
                />
              </div>

              <div>
                <label className="text-[11px] font-mono text-gray-400 uppercase">Legal Entity Structure</label>
                <select
                  value={settings.legal_entity}
                  onChange={(e) => setSettings({ ...settings, legal_entity: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-purple-500"
                >
                  <option value="Proprietorship">Proprietorship</option>
                  <option value="Partnership">Partnership</option>
                  <option value="Private Limited">Private Limited (Pvt Ltd)</option>
                  <option value="LLP">Limited Liability Partnership (LLP)</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-mono text-gray-400 uppercase">GSTIN (Goods & Services Tax ID)</label>
                <input
                  type="text"
                  value={settings.gstin}
                  onChange={(e) => setSettings({ ...settings, gstin: e.target.value })}
                  placeholder="e.g. 18AAAAA0000A1Z5"
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-purple-500 font-mono"
                />
              </div>

              <div>
                <label className="text-[11px] font-mono text-gray-400 uppercase">Permanent Account Number (PAN)</label>
                <input
                  type="text"
                  value={settings.pan}
                  onChange={(e) => setSettings({ ...settings, pan: e.target.value })}
                  placeholder="e.g. ABCDE1234F"
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-purple-500 font-mono"
                />
              </div>

              <div>
                <label className="text-[11px] font-mono text-gray-400 uppercase">Registered State</label>
                <input
                  type="text"
                  value={settings.state}
                  onChange={(e) => setSettings({ ...settings, state: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="text-[11px] font-mono text-gray-400 uppercase">State Code (GST)</label>
                <input
                  type="text"
                  value={settings.state_code}
                  onChange={(e) => setSettings({ ...settings, state_code: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-purple-500 font-mono"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-[11px] font-mono text-gray-400 uppercase">Registered Business Address</label>
                <textarea
                  rows={2}
                  value={settings.registered_address}
                  onChange={(e) => setSettings({ ...settings, registered_address: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="text-[11px] font-mono text-gray-400 uppercase">Invoice Number Prefix</label>
                <input
                  type="text"
                  value={settings.invoice_prefix}
                  onChange={(e) => setSettings({ ...settings, invoice_prefix: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-purple-500 font-mono"
                />
              </div>

              <div>
                <label className="text-[11px] font-mono text-gray-400 uppercase">Next Invoice Counter</label>
                <input
                  type="number"
                  value={settings.next_invoice_number}
                  onChange={(e) => setSettings({ ...settings, next_invoice_number: Number(e.target.value) })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-purple-500 font-mono"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 flex justify-end">
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs uppercase font-rajdhani tracking-wider cursor-pointer shadow-lg shadow-purple-600/30"
              >
                Save Entity Settings
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ADD TAX INCOME */}
      {/* ========================================================================= */}
      {showIncomeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-lg rounded-2xl bg-[#0f1026] border border-white/10 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="text-base font-bold font-rajdhani uppercase text-white tracking-wider flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-400" />
                <span>Record Taxable Income Entry</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowIncomeModal(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateIncome} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-mono uppercase text-gray-400">Date</label>
                  <input
                    type="date"
                    value={incomeForm.date}
                    onChange={(e) => setIncomeForm({ ...incomeForm, date: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-emerald-500"
                    required
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-gray-400">Gross Amount (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={incomeForm.gross_amount}
                    onChange={(e) => setIncomeForm({ ...incomeForm, gross_amount: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-emerald-500 font-bold"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-mono uppercase text-gray-400">Client / Customer Name</label>
                <input
                  type="text"
                  placeholder="e.g. Rahul Sharma"
                  value={incomeForm.client_name}
                  onChange={(e) => setIncomeForm({ ...incomeForm, client_name: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-emerald-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-mono uppercase text-gray-400">Service Category</label>
                  <select
                    value={incomeForm.service_category}
                    onChange={(e) => setIncomeForm({ ...incomeForm, service_category: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-emerald-500"
                  >
                    <option value="Account Sales">Account Sales</option>
                    <option value="VP Points Delivery">VP Points Delivery</option>
                    <option value="Esports Coaching">Esports Coaching</option>
                    <option value="Profile Rentals">Profile Rentals</option>
                    <option value="Escrow Fee">Escrow Fee</option>
                    <option value="Custom Demand Order">Custom Demand Order</option>
                    <option value="General Digital Services">General Digital Services</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-gray-400">GST / Tax Rate (%)</label>
                  <select
                    value={incomeForm.tax_rate}
                    onChange={(e) => setIncomeForm({ ...incomeForm, tax_rate: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-emerald-500"
                  >
                    <option value="0">0% (Exempt / Untaxed)</option>
                    <option value="5">5% GST</option>
                    <option value="12">12% GST</option>
                    <option value="18">18% GST (Standard Digital)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-mono uppercase text-gray-400">Payment Mode</label>
                  <select
                    value={incomeForm.payment_mode}
                    onChange={(e) => setIncomeForm({ ...incomeForm, payment_mode: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-emerald-500"
                  >
                    <option value="UPI">UPI</option>
                    <option value="IMPS / NEFT">IMPS / NEFT</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cash">Cash</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-gray-400">UTR / Ref No</label>
                  <input
                    type="text"
                    placeholder="Reference number"
                    value={incomeForm.reference_no}
                    onChange={(e) => setIncomeForm({ ...incomeForm, reference_no: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {bankAccounts.length > 0 && (
                <div>
                  <label className="text-[10px] font-mono uppercase text-gray-400">Auto-Deposit to Bank Account (Optional)</label>
                  <select
                    value={incomeForm.bank_account_id}
                    onChange={(e) => setIncomeForm({ ...incomeForm, bank_account_id: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-emerald-500"
                  >
                    <option value="">Do not log into bank tracker</option>
                    {bankAccounts.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.bank_name} (•••• {b.account_number.slice(-4)})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="pt-3 border-t border-white/10 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowIncomeModal(false)}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 font-bold text-xs uppercase font-rajdhani tracking-wider cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase font-rajdhani tracking-wider cursor-pointer shadow-md"
                >
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: RECORD OPERATIONAL EXPENSE */}
      {/* ========================================================================= */}
      {showExpenseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-lg rounded-2xl bg-[#0f1026] border border-white/10 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="text-base font-bold font-rajdhani uppercase text-white tracking-wider flex items-center gap-2">
                <Plus className="w-4 h-4 text-rose-400" />
                <span>Record Operational Expense</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowExpenseModal(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateExpense} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-mono uppercase text-gray-400">Date</label>
                  <input
                    type="date"
                    value={expenseForm.date}
                    onChange={(e) => setExpenseForm({ ...expenseForm, date: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-rose-500"
                    required
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-gray-400">Amount (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={expenseForm.gross_amount}
                    onChange={(e) => setExpenseForm({ ...expenseForm, gross_amount: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-rose-500 font-bold"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-mono uppercase text-gray-400">Vendor / Payee</label>
                <input
                  type="text"
                  placeholder="e.g. AWS Cloud / Discord / Meta Ads"
                  value={expenseForm.vendor_name}
                  onChange={(e) => setExpenseForm({ ...expenseForm, vendor_name: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-rose-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-mono uppercase text-gray-400">Category</label>
                  <select
                    value={expenseForm.category}
                    onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-rose-500"
                  >
                    <option value="Server & Infrastructure">Server & Infrastructure</option>
                    <option value="Advertising & Marketing">Advertising & Marketing</option>
                    <option value="Software & Subscriptions">Software & Subscriptions</option>
                    <option value="Contractor & Staff">Contractor & Staff</option>
                    <option value="Inventory Acquisition">Inventory Acquisition</option>
                    <option value="Payment Gateway Fees">Payment Gateway Fees</option>
                    <option value="Office & Administrative">Office & Administrative</option>
                    <option value="Legal & Professional">Legal & Professional</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-gray-400">GST Paid on Expense (%)</label>
                  <select
                    value={expenseForm.tax_rate}
                    onChange={(e) => setExpenseForm({ ...expenseForm, tax_rate: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-rose-500"
                  >
                    <option value="0">0% (No GST)</option>
                    <option value="5">5% GST</option>
                    <option value="12">12% GST</option>
                    <option value="18">18% GST (Eligible ITC)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-mono uppercase text-gray-400">Payment Mode</label>
                  <select
                    value={expenseForm.payment_mode}
                    onChange={(e) => setExpenseForm({ ...expenseForm, payment_mode: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-rose-500"
                  >
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Corporate Card">Corporate Card</option>
                    <option value="UPI">UPI</option>
                    <option value="Cash">Cash</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-gray-400">Receipt URL (Optional)</label>
                  <input
                    type="text"
                    placeholder="https://..."
                    value={expenseForm.invoice_receipt_url}
                    onChange={(e) => setExpenseForm({ ...expenseForm, invoice_receipt_url: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-rose-500"
                  />
                </div>
              </div>

              {bankAccounts.length > 0 && (
                <div>
                  <label className="text-[10px] font-mono uppercase text-gray-400">Auto-Deduct from Bank Account (Optional)</label>
                  <select
                    value={expenseForm.bank_account_id}
                    onChange={(e) => setExpenseForm({ ...expenseForm, bank_account_id: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-rose-500"
                  >
                    <option value="">Do not log into bank tracker</option>
                    {bankAccounts.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.bank_name} (•••• {b.account_number.slice(-4)})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="pt-3 border-t border-white/10 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowExpenseModal(false)}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 font-bold text-xs uppercase font-rajdhani tracking-wider cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs uppercase font-rajdhani tracking-wider cursor-pointer shadow-md"
                >
                  Save Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: RECORD REFUND */}
      {/* ========================================================================= */}
      {showRefundModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md rounded-2xl bg-[#0f1026] border border-white/10 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="text-base font-bold font-rajdhani uppercase text-white tracking-wider flex items-center gap-2">
                <RefreshCcw className="w-4 h-4 text-rose-400" />
                <span>Record Customer Refund</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowRefundModal(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateRefund} className="space-y-3">
              <div>
                <label className="text-[10px] font-mono uppercase text-gray-400">Client Name</label>
                <input
                  type="text"
                  placeholder="Client name"
                  value={refundForm.client_name}
                  onChange={(e) => setRefundForm({ ...refundForm, client_name: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-rose-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-mono uppercase text-gray-400">Refund Amount (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={refundForm.refund_amount}
                    onChange={(e) => setRefundForm({ ...refundForm, refund_amount: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-rose-500 font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-gray-400">Tax Adjustment (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={refundForm.tax_adjustment_amount}
                    onChange={(e) => setRefundForm({ ...refundForm, tax_adjustment_amount: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-rose-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-mono uppercase text-gray-400">Reason for Refund</label>
                <input
                  type="text"
                  placeholder="Reason for return/cancellation"
                  value={refundForm.reason}
                  onChange={(e) => setRefundForm({ ...refundForm, reason: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-rose-500"
                  required
                />
              </div>

              <div className="pt-3 border-t border-white/10 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRefundModal(false)}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 font-bold text-xs uppercase font-rajdhani tracking-wider cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs uppercase font-rajdhani tracking-wider cursor-pointer shadow-md"
                >
                  Save Refund
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: LINK BANK ACCOUNT */}
      {/* ========================================================================= */}
      {showBankModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md rounded-2xl bg-[#0f1026] border border-white/10 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="text-base font-bold font-rajdhani uppercase text-white tracking-wider flex items-center gap-2">
                <Building className="w-4 h-4 text-purple-400" />
                <span>Link Corporate Bank Account</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowBankModal(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateBankAccount} className="space-y-3">
              <div>
                <label className="text-[10px] font-mono uppercase text-gray-400">Bank Name</label>
                <input
                  type="text"
                  placeholder="e.g. HDFC Bank, SBI, ICICI"
                  value={bankForm.bank_name}
                  onChange={(e) => setBankForm({ ...bankForm, bank_name: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-purple-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-mono uppercase text-gray-400">Account Number</label>
                  <input
                    type="text"
                    placeholder="Account number"
                    value={bankForm.account_number}
                    onChange={(e) => setBankForm({ ...bankForm, account_number: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-purple-500 font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-gray-400">IFSC Code</label>
                  <input
                    type="text"
                    placeholder="e.g. HDFC0001234"
                    value={bankForm.ifsc_code}
                    onChange={(e) => setBankForm({ ...bankForm, ifsc_code: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-purple-500 font-mono"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-mono uppercase text-gray-400">Account Type</label>
                  <select
                    value={bankForm.account_type}
                    onChange={(e) => setBankForm({ ...bankForm, account_type: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-purple-500"
                  >
                    <option value="CURRENT">Current Account</option>
                    <option value="SAVINGS">Savings Account</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-gray-400">Opening Balance (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={bankForm.opening_balance}
                    onChange={(e) => setBankForm({ ...bankForm, opening_balance: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-purple-500 font-mono font-bold"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="primaryAcc"
                  checked={bankForm.is_primary}
                  onChange={(e) => setBankForm({ ...bankForm, is_primary: e.target.checked })}
                  className="rounded border-white/20 bg-black/40 text-purple-600 focus:ring-purple-500"
                />
                <label htmlFor="primaryAcc" className="text-xs text-gray-300">
                  Set as Primary Operating Account
                </label>
              </div>

              <div className="pt-3 border-t border-white/10 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowBankModal(false)}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 font-bold text-xs uppercase font-rajdhani tracking-wider cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs uppercase font-rajdhani tracking-wider cursor-pointer shadow-md"
                >
                  Save Bank Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: CREATE INVOICE */}
      {/* ========================================================================= */}
      {showInvoiceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-xl rounded-2xl bg-[#0f1026] border border-white/10 p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="text-base font-bold font-rajdhani uppercase text-white tracking-wider flex items-center gap-2">
                <FileText className="w-4 h-4 text-purple-400" />
                <span>Create Commercial / Tax Invoice</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowInvoiceModal(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateInvoice} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-mono uppercase text-gray-400">Customer Name</label>
                  <input
                    type="text"
                    placeholder="Customer full name"
                    value={invoiceForm.customer_name}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, customer_name: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-purple-500"
                    required
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-gray-400">Customer Email</label>
                  <input
                    type="email"
                    placeholder="email@example.com"
                    value={invoiceForm.customer_email}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, customer_email: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-mono uppercase text-gray-400">Customer State (for GST)</label>
                  <input
                    type="text"
                    placeholder="e.g. Assam, Delhi, Karnataka"
                    value={invoiceForm.client_state}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, client_state: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-gray-400">Phone</label>
                  <input
                    type="text"
                    placeholder="10-digit phone"
                    value={invoiceForm.customer_phone}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, customer_phone: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-purple-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-mono uppercase text-gray-400">Product / Service Item</label>
                <input
                  type="text"
                  placeholder="e.g. Radiant Valorant Profile #924"
                  value={invoiceForm.product_name}
                  onChange={(e) => setInvoiceForm({ ...invoiceForm, product_name: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-purple-500"
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-mono uppercase text-gray-400">Quantity</label>
                  <input
                    type="number"
                    min="1"
                    value={invoiceForm.quantity}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, quantity: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-purple-500 font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-gray-400">Unit Price (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={invoiceForm.unit_price}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, unit_price: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-purple-500 font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-gray-400">Tax Rate (%)</label>
                  <select
                    value={invoiceForm.tax_rate}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, tax_rate: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-purple-500"
                  >
                    <option value="0">0% (Untaxed / No GST rows)</option>
                    <option value="5">5% GST</option>
                    <option value="12">12% GST</option>
                    <option value="18">18% GST</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-mono uppercase text-gray-400">Payment Mode</label>
                  <select
                    value={invoiceForm.payment_method}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, payment_method: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-purple-500"
                  >
                    <option value="UPI">UPI</option>
                    <option value="IMPS / NEFT">IMPS / NEFT</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-gray-400">Payment Reference (UTR)</label>
                  <input
                    type="text"
                    placeholder="UTR / Txn ID"
                    value={invoiceForm.payment_reference}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, payment_reference: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-purple-500 font-mono"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-purple-950/20 border border-purple-500/20 text-xs font-mono flex items-center justify-between text-purple-200">
                <span>Calculated Total:</span>
                <span className="font-bold text-base text-white">
                  ₹
                  {Math.round(
                    (Number(invoiceForm.quantity || 1) * Number(invoiceForm.unit_price || 0) * (1 + Number(invoiceForm.tax_rate || 0) / 100)) * 100
                  ) / 100}
                </span>
              </div>

              <div className="pt-3 border-t border-white/10 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowInvoiceModal(false)}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 font-bold text-xs uppercase font-rajdhani tracking-wider cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs uppercase font-rajdhani tracking-wider cursor-pointer shadow-md"
                >
                  Generate Invoice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: INVOICE PREVIEW & PRINT (DOCUMENT-ALIGNED CONDITIONAL TAX) */}
      {/* ========================================================================= */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-2xl rounded-2xl bg-white text-gray-900 p-8 space-y-6 shadow-2xl max-h-[95vh] overflow-y-auto">
            {/* Modal Actions */}
            <div className="flex items-center justify-between border-b border-gray-200 pb-3 print:hidden">
              <span className="text-xs font-bold uppercase tracking-wider text-purple-700 font-rajdhani">
                Tax Invoice Preview
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold font-rajdhani uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print / PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedInvoice(null)}
                  className="p-1 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-900"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Invoice Sheet */}
            <div className="space-y-6 font-sans">
              {/* Header */}
              <div className="flex justify-between items-start">
                <div>
                  <h1 className="text-2xl font-black font-rajdhani tracking-wider text-purple-900 uppercase">
                    {settings.business_name}
                  </h1>
                  <p className="text-xs text-gray-600 mt-1">
                    {settings.registered_address}
                  </p>
                  <div className="text-[11px] text-gray-600 font-mono mt-1 space-y-0.5">
                    {settings.gstin && <div>GSTIN: {settings.gstin}</div>}
                    {settings.pan && <div>PAN: {settings.pan}</div>}
                    <div>Jurisdiction: Kamrup Metropolitan, Guwahati, Assam</div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-lg font-black font-rajdhani text-gray-800 uppercase">
                    {selectedInvoice.tax_rate && Number(selectedInvoice.tax_rate) > 0 ? 'TAX INVOICE' : 'COMMERCIAL INVOICE'}
                  </div>
                  <div className="text-xs font-bold font-mono text-purple-700 mt-1">
                    #{selectedInvoice.invoice_number || selectedInvoice.id}
                  </div>
                  <div className="text-xs text-gray-500 font-mono mt-0.5">
                    Date: {selectedInvoice.invoice_date}
                  </div>
                </div>
              </div>

              {/* Billed To */}
              <div className="p-3 rounded-lg bg-gray-50 border border-gray-200 text-xs">
                <div className="font-bold text-gray-700 uppercase font-mono text-[10px]">Billed To:</div>
                <div className="font-bold text-sm text-gray-900 mt-0.5">{selectedInvoice.customer_name}</div>
                {selectedInvoice.customer_email && <div className="text-gray-600">{selectedInvoice.customer_email}</div>}
                {selectedInvoice.customer_phone && <div className="text-gray-600">{selectedInvoice.customer_phone}</div>}
                {selectedInvoice.billing_address && <div className="text-gray-600">{selectedInvoice.billing_address}</div>}
              </div>

              {/* Line Items Table */}
              <div className="border border-gray-200 rounded-lg overflow-hidden">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-gray-100 text-gray-700 border-b border-gray-200">
                    <tr>
                      <th className="p-3">Description</th>
                      <th className="p-3 text-center">Qty</th>
                      <th className="p-3 text-right">Unit Price</th>
                      <th className="p-3 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 text-gray-800">
                    <tr>
                      <td className="p-3 font-medium">
                        <div>{selectedInvoice.product_name}</div>
                        {selectedInvoice.description && (
                          <div className="text-[11px] text-gray-500">{selectedInvoice.description}</div>
                        )}
                      </td>
                      <td className="p-3 text-center">{selectedInvoice.quantity || 1}</td>
                      <td className="p-3 text-right">₹{Number(selectedInvoice.unit_price).toLocaleString('en-IN')}</td>
                      <td className="p-3 text-right font-bold">₹{Number(selectedInvoice.subtotal).toLocaleString('en-IN')}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Financial Totals (DOCUMENT RULE: If Tax Rate is 0%, DO NOT display any tax rows or 'GST 0%') */}
              <div className="flex justify-end">
                <div className="w-64 space-y-1.5 text-xs font-mono">
                  <div className="flex justify-between text-gray-600">
                    <span>Subtotal:</span>
                    <span>₹{Number(selectedInvoice.subtotal).toLocaleString('en-IN')}</span>
                  </div>

                  {selectedInvoice.tax_rate && Number(selectedInvoice.tax_rate) > 0 ? (
                    <>
                      {selectedInvoice.cgst_amount && Number(selectedInvoice.cgst_amount) > 0 ? (
                        <div className="flex justify-between text-gray-600">
                          <span>CGST ({(Number(selectedInvoice.tax_rate) / 2)}%):</span>
                          <span>₹{Number(selectedInvoice.cgst_amount).toLocaleString('en-IN')}</span>
                        </div>
                      ) : null}

                      {selectedInvoice.sgst_amount && Number(selectedInvoice.sgst_amount) > 0 ? (
                        <div className="flex justify-between text-gray-600">
                          <span>SGST ({(Number(selectedInvoice.tax_rate) / 2)}%):</span>
                          <span>₹{Number(selectedInvoice.sgst_amount).toLocaleString('en-IN')}</span>
                        </div>
                      ) : null}

                      {selectedInvoice.igst_amount && Number(selectedInvoice.igst_amount) > 0 ? (
                        <div className="flex justify-between text-gray-600">
                          <span>IGST ({Number(selectedInvoice.tax_rate)}%):</span>
                          <span>₹{Number(selectedInvoice.igst_amount).toLocaleString('en-IN')}</span>
                        </div>
                      ) : null}
                    </>
                  ) : null}

                  <div className="pt-2 border-t border-gray-300 flex justify-between font-bold text-sm text-gray-900">
                    <span>Total Amount:</span>
                    <span>₹{Number(selectedInvoice.final_total).toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>

              {/* Terms & Footer */}
              <div className="pt-4 border-t border-gray-200 text-[11px] text-gray-500 space-y-2">
                <div>
                  <strong>Terms & Conditions:</strong> Payment is non-refundable upon transfer of credentials and digital asset delivery.
                </div>
                <div>
                  <strong>Declaration:</strong> We declare that this invoice shows the actual price of the digital services/goods described and that all particulars are true and correct. Subject to Guwahati, Assam jurisdiction.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminTaxFinance;
