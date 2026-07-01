import React, { useState, useEffect } from "react";
import Layout from "../components/Layout";
import { billingAPI, patientAPI } from "../utils/api";
import { 
  CreditCard, 
  CheckCircle2, 
  Coins, 
  FileText, 
  HelpCircle, 
  ArrowRight,
  ShieldCheck,
  Sparkles,
  Wallet
} from "lucide-react";

export default function Billing() {
  const [plans, setPlans] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [patients, setPatients] = useState([]);

  // Simulation State
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [activeTab, setActiveTab] = useState("pricing"); // "pricing", "invoices"
  const [payingInvoice, setPayingInvoice] = useState(null);
  
  // Payment Form State
  const [cardNumber, setCardNumber] = useState("4242 •••• •••• 4242");
  const [cardExpiry, setCardExpiry] = useState("12/28");
  const [cardCvc, setCardCvc] = useState("***");
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(false);

  // New Invoice State
  const [newInvoicePatientId, setNewInvoicePatientId] = useState("");
  const [newInvoiceAmount, setNewInvoiceAmount] = useState(75.0);
  const [newInvoicePlan, setNewInvoicePlan] = useState("Pay-Per-Scan");
  const [creatingInvoice, setCreatingInvoice] = useState(false);

  const fetchBillingData = () => {
    setLoading(true);
    Promise.all([
      billingAPI.getPlans(),
      billingAPI.getHistory(),
      patientAPI.getAll()
    ])
      .then(([plansData, historyData, patientsData]) => {
        setPlans(plansData);
        setHistory(historyData);
        setPatients(patientsData);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchBillingData();
  }, []);

  const handlePayInvoice = async (e) => {
    e.preventDefault();
    if (!payingInvoice) return;

    setProcessingPayment(true);
    try {
      await billingAPI.payInvoice(payingInvoice.id, "Visa credit card");
      setPaymentSuccess(true);
      setTimeout(() => {
        setPaymentSuccess(false);
        setPayingInvoice(null);
        fetchBillingData();
      }, 1500);
    } catch (err) {
      alert("Payment failed: " + err.message);
    } finally {
      setProcessingPayment(false);
    }
  };

  const handleCreateInvoice = async (e) => {
    e.preventDefault();
    if (!newInvoicePatientId) {
      alert("Please select a patient.");
      return;
    }
    setCreatingInvoice(true);
    try {
      await billingAPI.createInvoice({
        patient_id: parseInt(newInvoicePatientId),
        amount: parseFloat(newInvoiceAmount),
        pricing_plan: newInvoicePlan,
        payment_method: "Credit Card"
      });
      fetchBillingData();
      setActiveTab("invoices");
      // Clear form
      setNewInvoicePatientId("");
      setNewInvoiceAmount(75.0);
    } catch (err) {
      alert("Failed to create charge: " + err.message);
    } finally {
      setCreatingInvoice(false);
    }
  };

  return (
    <Layout>
      <div className="space-y-8 relative">
        {/* Glow Effects */}
        <div className="absolute top-1/3 left-1/2 h-[350px] w-[350px] rounded-full bg-sky-500/5 blur-[120px] pointer-events-none" />
        <div className="absolute bottom-10 right-10 h-[300px] w-[300px] rounded-full bg-indigo-500/5 blur-[100px] pointer-events-none" />

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-100">Billing & Charges Hub</h1>
            <p className="text-slate-400 mt-1">Manage clinical software subscription plans, transaction statements, and invoices.</p>
          </div>

          {/* Tab buttons */}
          <div className="flex rounded-xl bg-slate-900/60 p-0.5 border border-brand-border text-xs">
            <button
              onClick={() => setActiveTab("pricing")}
              className={`px-4 py-2 rounded-lg font-semibold transition-all ${activeTab === "pricing" ? "bg-sky-500/15 text-sky-400 border border-sky-500/10" : "text-slate-400 hover:text-slate-200"}`}
            >
              Subscription Plans
            </button>
            <button
              onClick={() => setActiveTab("invoices")}
              className={`px-4 py-2 rounded-lg font-semibold transition-all ${activeTab === "invoices" ? "bg-sky-500/15 text-sky-400 border border-sky-500/10" : "text-slate-400 hover:text-slate-200"}`}
            >
              Transactions & Invoices
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex h-96 items-center justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-sky-400 border-t-transparent"></div>
          </div>
        ) : activeTab === "pricing" ? (
          /* Subscription Plans Page */
          <div className="space-y-12">
            
            {/* Pricing Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {plans.map((plan) => (
                <div 
                  key={plan.id}
                  style={{
                    transform: "perspective(1000px) rotateX(2deg)",
                    transformStyle: "preserve-3d"
                  }}
                  className={`glass-panel p-6 rounded-3xl flex flex-col justify-between transition-all duration-300 relative border ${plan.popular ? "border-sky-500/40 shadow-lg shadow-sky-500/5 scale-[1.02]" : "border-brand-border hover:border-slate-800"}`}
                >
                  {plan.popular && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider bg-gradient-to-r from-sky-400 to-indigo-500 text-slate-950">
                      Most Popular
                    </span>
                  )}

                  <div className="space-y-4">
                    <div>
                      <h3 className="text-lg font-bold text-slate-100">{plan.name}</h3>
                      <p className="text-xs text-slate-400 mt-1 h-[48px]">{plan.description}</p>
                    </div>

                    <div className="flex items-baseline gap-1 py-4 border-y border-brand-border">
                      <span className="text-4xl font-extrabold text-slate-100">{plan.price}</span>
                      <span className="text-xs text-slate-400">{plan.billing_cycle}</span>
                    </div>

                    <ul className="space-y-3 pt-2 text-xs text-slate-300">
                      {plan.features.map((feature, idx) => (
                        <li key={idx} className="flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 text-sky-400 shrink-0" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    onClick={() => {
                      alert(`Subscribed to ${plan.name} Plan (Simulated)!`);
                    }}
                    className={`w-full mt-8 py-3 rounded-xl font-bold transition-all text-xs uppercase tracking-wider ${plan.popular ? "bg-gradient-to-r from-sky-400 to-indigo-500 text-slate-950 hover:shadow-lg hover:shadow-sky-500/10 active:scale-[0.98]" : "bg-slate-900 border border-brand-border text-slate-300 hover:bg-slate-800"}`}
                  >
                    Activate {plan.name}
                  </button>
                </div>
              ))}
            </div>

            {/* Quick Charge / Invoice Generator panel */}
            <div className="glass-panel p-6 rounded-3xl">
              <h3 className="text-lg font-semibold text-slate-200 flex items-center gap-2 border-b border-brand-border pb-3">
                <Coins className="h-5 w-5 text-sky-400" />
                Quick Clinical Invoice Generator
              </h3>

              <form onSubmit={handleCreateInvoice} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end mt-6">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-400 tracking-wider mb-2">Select Patient Profile</label>
                  <select
                    required
                    value={newInvoicePatientId}
                    onChange={(e) => setNewInvoicePatientId(e.target.value)}
                    className="glass-input block w-full px-4 py-2.5 rounded-xl text-xs"
                  >
                    <option value="">-- Choose Patient --</option>
                    {patients.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.patient_id} ({p.last_name}, {p.first_name})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-400 tracking-wider mb-2">Pricing Segment</label>
                  <select
                    value={newInvoicePlan}
                    onChange={(e) => setNewInvoicePlan(e.target.value)}
                    className="glass-input block w-full px-4 py-2.5 rounded-xl text-xs"
                  >
                    <option value="Pay-Per-Scan">Pay-Per-Scan ($75)</option>
                    <option value="Research Consultation">Research Consultation ($150)</option>
                    <option value="Lab Diagnostics Custom">Lab Diagnostics Custom</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-400 tracking-wider mb-2">Charge Amount ($)</label>
                  <input
                    type="number"
                    required
                    value={newInvoiceAmount}
                    onChange={(e) => setNewInvoiceAmount(e.target.value)}
                    className="glass-input block w-full px-4 py-2.5 rounded-xl text-xs"
                  />
                </div>

                <button
                  type="submit"
                  disabled={creatingInvoice}
                  className="py-3 px-4 rounded-xl text-slate-950 font-bold bg-gradient-to-r from-sky-400 to-indigo-400 hover:from-sky-350 hover:to-indigo-350 transition-all text-xs uppercase tracking-wider"
                >
                  {creatingInvoice ? "Creating..." : "Create Invoice Record"}
                </button>
              </form>
            </div>

          </div>
        ) : (
          /* Transactions & Invoices History */
          <div className="glass-panel p-6 rounded-3xl">
            <h3 className="text-lg font-semibold text-slate-200 flex items-center gap-2 border-b border-brand-border pb-3">
              <FileText className="h-5 w-5 text-sky-400" />
              Invoice Transaction Audit Log
            </h3>

            {history.length > 0 ? (
              <div className="overflow-x-auto mt-6">
                <table className="min-w-full divide-y divide-brand-border text-sm text-left">
                  <thead>
                    <tr className="text-slate-400 font-medium">
                      <th className="py-3 px-4">Invoice Number</th>
                      <th className="py-3 px-4">Pricing Plan</th>
                      <th className="py-3 px-4">Amount</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Date Created</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-border text-slate-300">
                    {history.map((inv) => (
                      <tr key={inv.id} className="hover:bg-slate-900/10">
                        <td className="py-4 px-4 font-mono font-semibold text-sky-400">{inv.invoice_number}</td>
                        <td className="py-4 px-4 font-medium">{inv.pricing_plan}</td>
                        <td className="py-4 px-4 font-mono font-bold text-slate-100">${inv.amount.toFixed(2)}</td>
                        <td className="py-4 px-4">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${inv.payment_status === "paid" ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" : "bg-amber-500/10 border-amber-500/20 text-amber-400 animate-pulse"}`}>
                            {inv.payment_status.toUpperCase()}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-xs text-slate-450">{new Date(inv.created_at).toLocaleDateString()}</td>
                        <td className="py-4 px-4 text-right">
                          {inv.payment_status === "unpaid" ? (
                            <button
                              onClick={() => setPayingInvoice(inv)}
                              className="px-3 py-1.5 rounded-lg text-slate-950 font-bold bg-sky-500 hover:bg-sky-400 text-xs transition-colors flex items-center gap-1.5 ml-auto"
                            >
                              <Wallet className="h-3.5 w-3.5" /> Pay Now
                            </button>
                          ) : (
                            <span className="text-slate-450 text-xs flex items-center justify-end gap-1 font-medium text-emerald-400">
                              <CheckCircle2 className="h-4 w-4" /> Finalized
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-slate-500 text-center py-12 text-sm">No transaction invoices recorded yet.</p>
            )}
          </div>
        )}

        {/* Stripe-like Payment Modal Overlay */}
        {payingInvoice && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
            <div className="relative w-full max-w-md glass-panel rounded-3xl p-6 md:p-8 space-y-6">
              
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-brand-border pb-4">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-sky-400" />
                  <h3 className="text-lg font-bold text-slate-100">Secure Payment Terminal</h3>
                </div>
                <button 
                  onClick={() => setPayingInvoice(null)}
                  className="text-slate-450 hover:text-slate-200"
                >
                  ✕
                </button>
              </div>

              {paymentSuccess ? (
                /* Success view */
                <div className="text-center py-8 space-y-4">
                  <div className="h-14 w-14 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto text-emerald-400 animate-bounce">
                    <ShieldCheck className="h-8 w-8" />
                  </div>
                  <h4 className="text-lg font-bold text-slate-200">Payment Authorized Successfully</h4>
                  <p className="text-xs text-slate-450 leading-relaxed">
                    Stripe transaction id processed. PDF receipt catalog updated.
                  </p>
                </div>
              ) : (
                /* Card Input form */
                <form onSubmit={handlePayInvoice} className="space-y-4">
                  
                  {/* Bill Details */}
                  <div className="p-4 rounded-2xl bg-slate-900/50 border border-brand-border flex justify-between items-center text-xs">
                    <div>
                      <span className="text-slate-450 font-medium">Invoice: {payingInvoice.invoice_number}</span>
                      <span className="block font-bold text-slate-200 mt-1">{payingInvoice.pricing_plan}</span>
                    </div>
                    <span className="text-lg font-extrabold text-sky-400 font-mono">${payingInvoice.amount.toFixed(2)}</span>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-2">Card Number</label>
                    <input
                      type="text"
                      required
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      className="glass-input block w-full px-4 py-3 rounded-xl text-xs font-mono"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-2">Expiration Date</label>
                      <input
                        type="text"
                        required
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        className="glass-input block w-full px-4 py-3 rounded-xl text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-2">CVC Code</label>
                      <input
                        type="text"
                        required
                        value={cardCvc}
                        onChange={(e) => setCardCvc(e.target.value)}
                        className="glass-input block w-full px-4 py-3 rounded-xl text-xs font-mono"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={processingPayment}
                    className="w-full mt-4 py-3 rounded-xl text-slate-950 font-bold bg-gradient-to-r from-sky-400 to-indigo-500 hover:from-sky-350 hover:to-indigo-350 transition-all text-xs uppercase tracking-wider flex justify-center items-center gap-1.5"
                  >
                    {processingPayment ? (
                      <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-950 border-t-transparent"></div>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" /> Authorize Charge
                      </>
                    )}
                  </button>
                </form>
              )}

              {/* Secure footer */}
              <div className="text-center pt-2">
                <span className="text-[9px] text-slate-450 leading-relaxed block border-t border-brand-border pt-4">
                  🔒 SSL 256-bit Encrypted. Compliant with PCI-DSS guidelines.
                </span>
              </div>

            </div>
          </div>
        )}

      </div>
    </Layout>
  );
}
