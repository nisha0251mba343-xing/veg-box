import React, { useMemo, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { Trash2 } from 'lucide-react';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import type { Expense, FinancialSettings, Order } from '../../types';

interface Props {
  orders: Order[];
  expenses: Expense[];
  financialSettings: FinancialSettings;
  customerCount: number;
}

export function AdminFinancialsTab({
  orders,
  expenses,
  financialSettings,
  customerCount,
}: Props) {
  const { firebaseUser } = useAuth();
  const [form, setForm] = useState<FinancialSettings>(financialSettings);
  const [savingAssumptions, setSavingAssumptions] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  // Expense form
  const [expTitle, setExpTitle] = useState('');
  const [expCategory, setExpCategory] = useState('Produce Sourcing');
  const [expAmount, setExpAmount] = useState('');
  const [expDate, setExpDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [expNotes, setExpNotes] = useState('');
  const [addingExpense, setAddingExpense] = useState(false);

  // Dynamic Unit Economics calculations from assumptions
  const contributionPerBox = form.weeklyBoxSellingPrice - form.variableCostPerBox;
  const expectedMonthlyBoxes =
    form.expectedMonthlyCustomers * form.purchasesPerCustomerPerMonth;
  const expectedMonthlyRevenue = expectedMonthlyBoxes * form.weeklyBoxSellingPrice;
  const expectedMonthlyContribution = expectedMonthlyBoxes * contributionPerBox;
  const expectedMonthlySurplus =
    expectedMonthlyContribution - form.monthlyFixedOperatingCost;
  const breakEvenBoxes =
    contributionPerBox > 0
      ? Math.ceil(form.monthlyFixedOperatingCost / contributionPerBox)
      : 0;
  const breakEvenCustomers =
    form.purchasesPerCustomerPerMonth > 0
      ? Math.ceil(breakEvenBoxes / form.purchasesPerCustomerPerMonth)
      : 0;

  // Actuals from Firestore orders & expenses
  const validOrders = useMemo(
    () => orders.filter((o) => o.status !== 'Cancelled'),
    [orders]
  );
  const actualRevenue = useMemo(
    () => validOrders.reduce((acc, o) => acc + Number(o.totalAmount || 0), 0),
    [validOrders]
  );
  const actualExpensesTotal = useMemo(
    () => expenses.reduce((acc, e) => acc + Number(e.amount || 0), 0),
    [expenses]
  );
  const actualNet = actualRevenue - actualExpensesTotal;

  const productSalesBreakdown = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; revenue: number }>();
    for (const ord of validOrders) {
      for (const item of ord.items || []) {
        const prev = map.get(item.productId) || { name: item.name, qty: 0, revenue: 0 };
        prev.qty += item.quantity;
        prev.revenue += item.lineTotal;
        map.set(item.productId, prev);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
  }, [validOrders]);

  const saveAssumptions = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAssumptions(true);
    setStatusMsg('');
    try {
      await setDoc(doc(db, 'businessSettings', 'financial'), {
        weeklyBoxSellingPrice: Number(form.weeklyBoxSellingPrice),
        variableCostPerBox: Number(form.variableCostPerBox),
        monthlyFixedOperatingCost: Number(form.monthlyFixedOperatingCost),
        expectedMonthlyCustomers: Number(form.expectedMonthlyCustomers),
        purchasesPerCustomerPerMonth: Number(form.purchasesPerCustomerPerMonth),
        updatedAt: serverTimestamp(),
      });
      setStatusMsg('Financial assumptions saved to Firestore.');
    } finally {
      setSavingAssumptions(false);
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    const amt = Number(expAmount);
    if (!Number.isFinite(amt) || amt < 0) return;

    setAddingExpense(true);
    setStatusMsg('');
    try {
      await addDoc(collection(db, 'expenses'), {
        title: expTitle.trim().slice(0, 160),
        category: expCategory.trim().slice(0, 80),
        amount: amt,
        expenseDate: expDate,
        notes: expNotes.trim().slice(0, 500),
        createdBy: firebaseUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setExpTitle('');
      setExpAmount('');
      setExpNotes('');
      setStatusMsg('Expense entry recorded.');
    } finally {
      setAddingExpense(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#111C16]">
          Financial Analytics & Unit Economics (Admin-Only)
        </h2>
        <p className="text-sm text-[#4F6056]">
          Internal cost structures and projections are strictly hidden from customers. Actual recorded transactions are separated from business-plan estimates below.
        </p>
      </div>

      {statusMsg && (
        <p className="text-xs text-[#14472B] bg-[#EEF5F0] px-4 py-2.5 rounded-lg">{statusMsg}</p>
      )}

      {/* Actual Performance Summary */}
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-[#111C16]">
          Actual Recorded Performance (Live Firestore Data)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#E2E8E3] rounded-xl p-5">
            <p className="text-xs text-[#5B6D62]">Actual Non-Cancelled Revenue</p>
            <p className="font-mono text-2xl font-semibold text-[#111C16] mt-1">
              ₹{actualRevenue.toFixed(2)}
            </p>
            <p className="text-xs text-[#4F6056] mt-1">{validOrders.length} active/completed orders</p>
          </div>
          <div className="bg-white border border-[#E2E8E3] rounded-xl p-5">
            <p className="text-xs text-[#5B6D62]">Actual Recorded Expenses</p>
            <p className="font-mono text-2xl font-semibold text-[#111C16] mt-1">
              ₹{actualExpensesTotal.toFixed(2)}
            </p>
            <p className="text-xs text-[#4F6056] mt-1">{expenses.length} expense entries</p>
          </div>
          <div className="bg-white border border-[#E2E8E3] rounded-xl p-5">
            <p className="text-xs text-[#5B6D62]">Actual Net Cash Balance</p>
            <p
              className={`font-mono text-2xl font-semibold mt-1 ${
                actualNet >= 0 ? 'text-[#1B5E3A]' : 'text-[#B91C1C]'
              }`}
            >
              ₹{actualNet.toFixed(2)}
            </p>
            <p className="text-xs text-[#4F6056] mt-1">Revenue minus recorded expenses</p>
          </div>
          <div className="bg-white border border-[#E2E8E3] rounded-xl p-5">
            <p className="text-xs text-[#5B6D62]">Registered Customers</p>
            <p className="font-mono text-2xl font-semibold text-[#111C16] mt-1">
              {customerCount}
            </p>
            <p className="text-xs text-[#4F6056] mt-1">Real Firestore user accounts</p>
          </div>
        </div>
      </section>

      {/* Unit Economics Model (Editable Assumptions) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={saveAssumptions}
          className="lg:col-span-5 bg-white border border-[#E2E8E3] rounded-xl p-6 space-y-4"
        >
          <div>
            <h3 className="font-semibold text-base text-[#111C16]">
              Editable Unit Economics Assumptions
            </h3>
            <p className="text-xs text-[#5B6D62]">
              Proposed venture estimates (not actual verified sales).
            </p>
          </div>
          <div className="space-y-3 text-sm">
            <div>
              <label className="block text-xs font-medium text-[#4F6056] mb-1">
                Weekly Box Selling Price (₹)
              </label>
              <input
                type="number"
                min={0}
                value={form.weeklyBoxSellingPrice}
                onChange={(e) =>
                  setForm({ ...form, weeklyBoxSellingPrice: Number(e.target.value) })
                }
                className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4F6056] mb-1">
                Variable Cost per Box (₹)
              </label>
              <input
                type="number"
                min={0}
                value={form.variableCostPerBox}
                onChange={(e) =>
                  setForm({ ...form, variableCostPerBox: Number(e.target.value) })
                }
                className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4F6056] mb-1">
                Monthly Fixed Operating Cost (₹)
              </label>
              <input
                type="number"
                min={0}
                value={form.monthlyFixedOperatingCost}
                onChange={(e) =>
                  setForm({ ...form, monthlyFixedOperatingCost: Number(e.target.value) })
                }
                className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg font-mono"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#4F6056] mb-1">
                  Expected Monthly Customers
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.expectedMonthlyCustomers}
                  onChange={(e) =>
                    setForm({ ...form, expectedMonthlyCustomers: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4F6056] mb-1">
                  Boxes / Customer / Month
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.purchasesPerCustomerPerMonth}
                  onChange={(e) =>
                    setForm({ ...form, purchasesPerCustomerPerMonth: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-[#DCE5DF] rounded-lg font-mono"
                />
              </div>
            </div>
          </div>
          <button
            type="submit"
            disabled={savingAssumptions}
            className="w-full py-2.5 bg-[#1B5E3A] text-white text-sm font-medium rounded-lg cursor-pointer"
          >
            {savingAssumptions ? 'Saving...' : 'Save Assumptions'}
          </button>
        </form>

        <div className="lg:col-span-7 bg-white border border-[#E2E8E3] rounded-xl p-6 space-y-4">
          <div>
            <h3 className="font-semibold text-base text-[#111C16]">
              Break-Even & Monthly Forecast (Calculated from Assumptions)
            </h3>
            <p className="text-xs text-[#5B6D62]">
              Dynamically derived from the configurable inputs on the left.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-[#EEF2EF]">
                <tr>
                  <td className="py-2.5 text-[#4F6056]">Weekly box selling price</td>
                  <td className="py-2.5 text-right font-mono font-medium">
                    ₹{form.weeklyBoxSellingPrice.toLocaleString('en-IN')}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 text-[#4F6056]">Variable cost per box</td>
                  <td className="py-2.5 text-right font-mono font-medium">
                    ₹{form.variableCostPerBox.toLocaleString('en-IN')}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 text-[#4F6056]">Contribution per box</td>
                  <td className="py-2.5 text-right font-mono font-semibold text-[#1B5E3A]">
                    ₹{contributionPerBox.toLocaleString('en-IN')}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 text-[#4F6056]">Expected monthly boxes</td>
                  <td className="py-2.5 text-right font-mono font-medium">
                    {expectedMonthlyBoxes.toLocaleString('en-IN')} boxes
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 text-[#4F6056]">Expected monthly revenue</td>
                  <td className="py-2.5 text-right font-mono font-medium">
                    ₹{expectedMonthlyRevenue.toLocaleString('en-IN')}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 text-[#4F6056]">Expected monthly contribution</td>
                  <td className="py-2.5 text-right font-mono font-medium">
                    ₹{expectedMonthlyContribution.toLocaleString('en-IN')}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 text-[#4F6056]">Monthly fixed operating cost</td>
                  <td className="py-2.5 text-right font-mono font-medium">
                    ₹{form.monthlyFixedOperatingCost.toLocaleString('en-IN')}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 font-medium text-[#111C16]">
                    Expected monthly operating surplus
                  </td>
                  <td
                    className={`py-2.5 text-right font-mono font-semibold ${
                      expectedMonthlySurplus >= 0 ? 'text-[#1B5E3A]' : 'text-[#B91C1C]'
                    }`}
                  >
                    ₹{expectedMonthlySurplus.toLocaleString('en-IN')}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 text-[#4F6056]">Break-even volume</td>
                  <td className="py-2.5 text-right font-mono font-semibold">
                    {breakEvenBoxes} boxes
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 text-[#4F6056]">Break-even customers</td>
                  <td className="py-2.5 text-right font-mono font-semibold">
                    {breakEvenCustomers} customers
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Product Sales & Expense Ledger */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 bg-white border border-[#E2E8E3] rounded-xl p-6 space-y-4">
          <h3 className="font-semibold text-base text-[#111C16]">Product-Wise Actual Sales</h3>
          {productSalesBreakdown.length === 0 ? (
            <p className="text-sm text-[#5B6D62]">No completed or pending orders recorded yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-[#5B6D62] border-b border-[#EEF2EF]">
                  <th className="py-2">Product</th>
                  <th className="py-2 text-right">Qty</th>
                  <th className="py-2 text-right">Sales</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2EF]">
                {productSalesBreakdown.map((row) => (
                  <tr key={row.name}>
                    <td className="py-2.5 text-[#111C16]">{row.name}</td>
                    <td className="py-2.5 text-right font-mono">{row.qty}</td>
                    <td className="py-2.5 text-right font-mono font-medium">
                      ₹{row.revenue.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="lg:col-span-6 bg-white border border-[#E2E8E3] rounded-xl p-6 space-y-5">
          <h3 className="font-semibold text-base text-[#111C16]">Expense Tracker</h3>
          <form onSubmit={handleAddExpense} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={expTitle}
              onChange={(e) => setExpTitle(e.target.value)}
              placeholder="Expense title *"
              className="px-3 py-2 text-sm border border-[#DCE5DF] rounded-lg"
            />
            <select
              value={expCategory}
              onChange={(e) => setExpCategory(e.target.value)}
              className="px-3 py-2 text-sm border border-[#DCE5DF] rounded-lg bg-white"
            >
              <option>Produce Sourcing</option>
              <option>Packaging & Boxes</option>
              <option>Delivery & Fuel</option>
              <option>Operations & Rent</option>
              <option>Marketing</option>
              <option>Other</option>
            </select>
            <input
              type="number"
              required
              min={0}
              step="0.01"
              value={expAmount}
              onChange={(e) => setExpAmount(e.target.value)}
              placeholder="Amount (₹) *"
              className="px-3 py-2 text-sm border border-[#DCE5DF] rounded-lg font-mono"
            />
            <input
              type="date"
              required
              value={expDate}
              onChange={(e) => setExpDate(e.target.value)}
              className="px-3 py-2 text-sm border border-[#DCE5DF] rounded-lg"
            />
            <input
              type="text"
              value={expNotes}
              onChange={(e) => setExpNotes(e.target.value)}
              placeholder="Notes (optional)"
              className="sm:col-span-2 px-3 py-2 text-sm border border-[#DCE5DF] rounded-lg"
            />
            <button
              type="submit"
              disabled={addingExpense}
              className="sm:col-span-2 py-2 bg-[#1B5E3A] text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              {addingExpense ? 'Saving...' : 'Record Expense'}
            </button>
          </form>

          <div className="divide-y divide-[#EEF2EF] max-h-64 overflow-y-auto">
            {expenses.length === 0 ? (
              <p className="text-xs text-[#5B6D62]">No operating expenses logged yet.</p>
            ) : (
              expenses.map((exp) => (
                <div key={exp.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                  <div>
                    <p className="font-medium text-[#111C16]">{exp.title}</p>
                    <p className="text-xs text-[#5B6D62]">
                      {exp.category} · {exp.expenseDate}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-medium">₹{exp.amount.toFixed(2)}</span>
                    <button
                      type="button"
                      onClick={() => void deleteDoc(doc(db, 'expenses', exp.id))}
                      aria-label="Delete expense"
                      className="text-[#78887F] hover:text-[#B91C1C] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
