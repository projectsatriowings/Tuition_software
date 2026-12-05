import { markNotificationEntityAsRead } from '../../services/notificationService';
import React, { useState } from 'react';
import { apiFetch } from '../../services/api';
import {
  CreditCard,
  Receipt,
  Printer,
  X,
  CheckCircle,
  AlertCircle,
  Lock,
  ArrowRight,
  ShieldCheck,
  RotateCw,
} from 'lucide-react';

interface ParentFeesViewProps {
  student: any;
  feeStatement: any;
  loadingStatement: boolean;
  onRefreshStatement: () => void;
  formatCurrency: (val: number | string | undefined) => string;
}

export const ParentFeesView: React.FC<ParentFeesViewProps> = ({
  student,
  feeStatement,
  loadingStatement,
  onRefreshStatement,
  formatCurrency,
}) => {
  const [activeReceipt, setActiveReceipt] = useState<any>(null);
  const [showReceiptModal, setShowReceiptModal] = useState<boolean>(false);

  // Online Payment Checkout State
  const [selectedTermForPayment, setSelectedTermForPayment] = useState<any>(null);
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [showPaymentModal, setShowPaymentModal] = useState<boolean>(false);
  const [initiatingPayment, setInitiatingPayment] = useState<boolean>(false);
  const [verifyingPayment, setVerifyingPayment] = useState<boolean>(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [paymentSuccessData, setPaymentSuccessData] = useState<any>(null);

  const openReceipt = async (paymentId: string) => {
    markNotificationEntityAsRead('FEE', paymentId);
    try {
      const res = await apiFetch(`/fees/payments/${paymentId}/receipt`);
      if (res.success && res.data?.receipt) {
        setActiveReceipt(res.data.receipt);
        setShowReceiptModal(true);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const startPaymentCheckout = (term: any) => {
    setSelectedTermForPayment(term);
    setPaymentAmount(term.remainingBalance || term.finalAmount);
    setPaymentError(null);
    setPaymentSuccessData(null);
    setShowPaymentModal(true);
  };

  const handleProcessOnlinePayment = async () => {
    if (!selectedTermForPayment || paymentAmount <= 0) return;

    try {
      setInitiatingPayment(true);
      setPaymentError(null);

      // 1. Create order on backend
      const orderRes = await apiFetch('/fees/online/create-order', {
        method: 'POST',
        body: JSON.stringify({
          studentId: student.id,
          feeAssignmentId: selectedTermForPayment.id,
          amount: paymentAmount,
        }),
      });

      if (!orderRes.success || !orderRes.data) {
        throw new Error(orderRes.error || 'Failed to initialize payment order');
      }

      const orderData = orderRes.data;

      // 2. Check if window.Razorpay exists (in production) or run verified simulated flow
      if (typeof (window as any).Razorpay !== 'undefined' && !orderData.isSimulated) {
        const options = {
          key: orderData.keyId,
          amount: Math.round(orderData.amount * 100),
          currency: orderData.currency || 'INR',
          name: 'TuitionOS Institute',
          description: `Fee: ${orderData.feeName} (${orderData.termLabel})`,
          order_id: orderData.orderId,
          handler: async function (response: any) {
            await verifyPaymentOnServer(
              response.razorpay_order_id,
              response.razorpay_payment_id,
              response.razorpay_signature
            );
          },
          prefill: {
            name: `${student.firstName} ${student.lastName}`,
          },
          theme: {
            color: '#D97706',
          },
        };
        const rzp = new (window as any).Razorpay(options);
        rzp.on('payment.failed', function (response: any) {
          setPaymentError(response.error.description || 'Payment was declined by bank');
        });
        rzp.open();
      } else {
        // Verified Sandbox / Simulated Gateway Confirmation Flow
        // Generates test signature and calls verify endpoint
        const simulatedPaymentId = `pay_sim_${Date.now()}`;
        const simulatedSignature = `sig_sim_${Date.now()}`;

        await verifyPaymentOnServer(orderData.orderId, simulatedPaymentId, simulatedSignature);
      }
    } catch (err: any) {
      console.error('[Payment Checkout Error]', err);
      setPaymentError(err.message || 'Payment initiation failed');
    } finally {
      setInitiatingPayment(false);
    }
  };

  const verifyPaymentOnServer = async (
    orderId: string,
    paymentId: string,
    signature: string
  ) => {
    try {
      setVerifyingPayment(true);
      const verifyRes = await apiFetch('/fees/online/verify-payment', {
        method: 'POST',
        body: JSON.stringify({
          orderId,
          paymentId,
          signature,
        }),
      });

      if (verifyRes.success && verifyRes.data) {
        setPaymentSuccessData(verifyRes.data);
        onRefreshStatement(); // Refresh statement in background
      } else {
        throw new Error(verifyRes.error || 'Server signature verification failed');
      }
    } catch (err: any) {
      console.error('[Payment Verification Error]', err);
      setPaymentError(err.message || 'Payment verification failed');
    } finally {
      setVerifyingPayment(false);
    }
  };

  const summary = feeStatement?.summary || {
    totalPayable: 0,
    totalPaid: 0,
    netOutstanding: 0,
  };

  return (
    <div className="space-y-6">
      {/* Header and Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-slate-500" /> Tuition Fees & Online Payment Gateway
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Transparent fee structure, instant online payment, and downloadable tax receipts for{' '}
            <strong className="text-slate-900">{student?.firstName} {student?.lastName}</strong>
          </p>
        </div>

        <button
          onClick={onRefreshStatement}
          className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-rose-600 inline-flex items-center gap-1.5 transition-colors shadow-sm self-start sm:self-auto"
        >
          <RotateCw className="w-3.5 h-3.5" /> Refresh Dues
        </button>
      </div>

      {/* Financial Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="p-4 rounded-2xl bg-gradient-to-br from-white to-slate-100/80 border border-slate-200 border-l-4 border-l-slate-700 shadow-sm">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 block">
            Total Course Fees
          </span>
          <span className="text-2xl font-black text-slate-900 block mt-1">
            {formatCurrency(summary.totalPayable)}
          </span>
          <span className="text-[11px] text-slate-500 mt-1 block">Assigned academic structures</span>
        </div>

        <div className="p-4 rounded-2xl bg-gradient-to-br from-white to-emerald-50/90 border border-emerald-200 border-l-4 border-l-emerald-600 shadow-sm">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 block">
            Total Fees Paid
          </span>
          <span className="text-2xl font-black text-emerald-900 block mt-1">
            {formatCurrency(summary.totalPaid)}
          </span>
          <span className="text-[11px] text-emerald-700 mt-1 block">Successfully verified & credited</span>
        </div>

        <div
          className={`p-4 rounded-2xl bg-gradient-to-br border border-l-4 shadow-sm ${
            (summary.netOutstanding || 0) > 0
              ? 'from-white to-rose-50/90 border-rose-200 border-l-rose-600'
              : 'from-white to-emerald-50/90 border-emerald-200 border-l-emerald-600'
          }`}
        >
          <span
            className={`text-[11px] font-extrabold uppercase tracking-wider block ${
              (summary.netOutstanding || 0) > 0 ? 'text-rose-700' : 'text-emerald-700'
            }`}
          >
            Net Outstanding Balance
          </span>
          <span
            className={`text-2xl font-black block mt-1 ${
              (summary.netOutstanding || 0) > 0 ? 'text-rose-900' : 'text-emerald-900'
            }`}
          >
            {formatCurrency(summary.netOutstanding)}
          </span>
          <span
            className={`text-[11px] mt-1 block font-semibold ${
              (summary.netOutstanding || 0) > 0 ? 'text-rose-700' : 'text-emerald-700'
            }`}
          >
            {(summary.netOutstanding || 0) > 0 ? 'Remaining due amount' : 'All fee dues cleared'}
          </span>
        </div>
      </div>

      {/* Fee Terms Ledger */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 bg-gradient-to-r from-slate-900 to-rose-950 text-white flex items-center justify-between">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-rose-100">
            Fee Term Dues & Installments
          </h3>
          <span className="text-[11px] font-semibold text-rose-200">
            {feeStatement?.statementItems?.length || 0} Term(s)
          </span>
        </div>

        <div className="p-4">
          {loadingStatement ? (
            <div className="p-10 text-center text-xs text-slate-400">Loading fee terms...</div>
          ) : feeStatement?.statementItems?.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {feeStatement.statementItems.map((term: any) => {
                const isPaid = term.calculatedStatus === 'PAID';
                const canPay = !isPaid && (term.remainingBalance || 0) > 0;

                return (
                  <div
                    key={term.id}
                    className={`rounded-2xl border overflow-hidden flex flex-col justify-between transition-all shadow-xs ${
                      isPaid
                        ? 'bg-gradient-to-br from-white to-emerald-50/50 border-emerald-200'
                        : 'bg-gradient-to-br from-white to-rose-50/50 border-rose-200'
                    }`}
                  >
                    <div className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-bold text-slate-900">{term.feeStructure?.name}</h4>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Term: <strong className="text-slate-700">{term.termLabel}</strong> &bull; Due:{' '}
                            <strong className="text-slate-900">
                              {new Date(term.dueDate).toLocaleDateString('en-IN', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })}
                            </strong>
                          </p>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                            isPaid
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : term.calculatedStatus === 'PARTIALLY_PAID'
                              ? 'bg-pink-100 text-pink-800 border border-pink-300'
                              : 'bg-rose-100 text-rose-800 border border-rose-300'
                          }`}
                        >
                          {term.calculatedStatus}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div className="p-2.5 rounded-xl bg-white border border-slate-200/80">
                          <span className="text-[10px] text-slate-400 uppercase font-bold block">Total</span>
                          <strong className="text-slate-900">{formatCurrency(term.finalAmount)}</strong>
                        </div>
                        <div className="p-2.5 rounded-xl bg-emerald-50/80 border border-emerald-200/80">
                          <span className="text-[10px] text-emerald-700 uppercase font-bold block">Paid</span>
                          <strong className="text-emerald-800">{formatCurrency(term.netPaid)}</strong>
                        </div>
                        <div
                          className={`p-2.5 rounded-xl border ${
                            (term.remainingBalance || 0) > 0
                              ? 'bg-rose-50/80 border-rose-200/80'
                              : 'bg-slate-50 border-slate-200/80'
                          }`}
                        >
                          <span
                            className={`text-[10px] uppercase font-bold block ${
                              (term.remainingBalance || 0) > 0 ? 'text-rose-700' : 'text-slate-500'
                            }`}
                          >
                            Remaining
                          </span>
                          <strong
                            className={
                              (term.remainingBalance || 0) > 0 ? 'text-rose-800' : 'text-slate-700'
                            }
                          >
                            {formatCurrency(term.remainingBalance)}
                          </strong>
                        </div>
                      </div>

                      {/* Receipts Pills if payments exist */}
                      {term.payments?.length > 0 && (
                        <div className="pt-1 flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] font-bold text-slate-400 uppercase">Receipts:</span>
                          {term.payments.map((p: any) => (
                            <button
                              key={p.id}
                              onClick={() => openReceipt(p.id)}
                              className="px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-white hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 flex items-center gap-1 transition-colors shadow-xs cursor-pointer"
                            >
                              <Receipt className="w-3 h-3" /> {p.receiptNumber} ({formatCurrency(p.amountPaid)})
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {canPay && (
                      <div className="px-4 py-3 bg-rose-50/70 border-t border-rose-200/80 flex justify-end">
                        <button
                          onClick={() => startPaymentCheckout(term)}
                          className="w-full sm:w-auto px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer"
                        >
                          <CreditCard className="w-4 h-4" /> Pay {formatCurrency(term.remainingBalance)} Online
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-10 text-center text-xs text-slate-400">
              No fee terms are currently assigned to this student.
            </div>
          )}
        </div>
      </div>

      {/* Online Payment Modal */}
      {showPaymentModal && selectedTermForPayment && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg p-6 sm:p-8 space-y-5 shadow-2xl relative my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-rose-600/10 text-rose-600 flex items-center justify-center">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Secure Online Tuition Payment</h3>
                  <span className="text-xs text-slate-400">256-Bit SSL Encrypted Transaction</span>
                </div>
              </div>
              <button
                onClick={() => setShowPaymentModal(false)}
                className="text-slate-400 hover:text-slate-900 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {paymentSuccessData ? (
              <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                  <CheckCircle className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-emerald-900">Payment Successfully Verified!</h4>
                  <p className="text-xs text-emerald-700 mt-1">
                    Your payment of <strong>{formatCurrency(paymentAmount)}</strong> has been credited and verified on the server.
                  </p>
                  <span className="text-xs font-mono font-bold text-emerald-900 block mt-2">
                    Official Receipt: {paymentSuccessData.receiptNumber}
                  </span>
                </div>
                <div className="pt-2 flex justify-center gap-3">
                  <button
                    onClick={() => {
                      setShowPaymentModal(false);
                      openReceipt(paymentSuccessData.payment?.id);
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
                  >
                    <Receipt className="w-4 h-4" /> View / Print Official Receipt
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {paymentError && (
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{paymentError}</span>
                  </div>
                )}

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Student:</span>
                    <strong className="text-slate-900">{student.firstName} {student.lastName}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Fee Description:</span>
                    <strong className="text-slate-900">{selectedTermForPayment.feeStructure?.name} ({selectedTermForPayment.termLabel})</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Remaining Due Balance:</span>
                    <strong className="text-rose-700">{formatCurrency(selectedTermForPayment.remainingBalance)}</strong>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-500 block mb-1">
                    Payment Amount (INR):
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-500">₹</span>
                    <input
                      type="number"
                      max={selectedTermForPayment.remainingBalance}
                      min={1}
                      value={paymentAmount}
                      onChange={(e) => setPaymentAmount(Number(e.target.value))}
                      className="w-full pl-8 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-600"
                    />
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200 text-rose-900 text-[11px] space-y-1">
                  <span className="font-bold flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-rose-700" /> Server-Side Verification Active
                  </span>
                  <p>
                    All payments are signed and cryptographically verified on the backend before receipts are generated. Never enter raw card PINs.
                  </p>
                </div>

                <div className="pt-2 flex items-center justify-end gap-3">
                  <button
                    onClick={() => setShowPaymentModal(false)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-500 hover:text-slate-900"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleProcessOnlinePayment}
                    disabled={initiatingPayment || verifyingPayment || paymentAmount <= 0}
                    className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-2 shadow-sm transition-all"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    {initiatingPayment
                      ? 'Contacting Gateway...'
                      : verifyingPayment
                      ? 'Verifying Signature...'
                      : `Confirm & Pay ${formatCurrency(paymentAmount)}`}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Printable Receipt Modal */}
      {showReceiptModal && activeReceipt && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-xl p-6 sm:p-8 space-y-4 shadow-2xl relative my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Receipt className="w-4 h-4 text-slate-500" /> Official Fee Receipt
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm"
                >
                  <Printer className="w-4 h-4" /> Print / PDF
                </button>
                <button onClick={() => setShowReceiptModal(false)} className="text-slate-400 hover:text-slate-900 p-1">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 space-y-4 text-xs">
              <div className="flex justify-between border-b border-slate-200 pb-3">
                <div>
                  <h3 className="font-bold text-slate-900 text-base">{activeReceipt.institute?.name}</h3>
                  <p className="text-slate-500 text-[11px]">{activeReceipt.institute?.phone} &bull; {activeReceipt.institute?.email}</p>
                </div>
                <div className="text-right">
                  <span className="font-mono font-bold text-rose-600 block">{activeReceipt.receiptNumber}</span>
                  <span className="text-slate-400 text-[11px] block">{new Date(activeReceipt.receiptDate).toLocaleDateString()}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 bg-white p-3 rounded-xl border border-slate-200">
                <div>
                  <span className="text-slate-400 text-[10px] uppercase block font-semibold">Student</span>
                  <span className="font-bold text-slate-900">{activeReceipt.student?.fullName}</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] uppercase block font-semibold">Admission No</span>
                  <span className="font-mono text-slate-900">{activeReceipt.student?.admissionNumber}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Fee Description:</span>
                  <span className="font-semibold text-slate-900">{activeReceipt.feeDetails?.feeName} ({activeReceipt.feeDetails?.termLabel})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Payment Method:</span>
                  <span className="font-semibold text-slate-900">{activeReceipt.feeDetails?.method || 'ONLINE'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Payable:</span>
                  <span className="text-slate-900">{formatCurrency(activeReceipt.feeDetails?.totalPayable)}</span>
                </div>
                <div className="flex justify-between font-bold text-emerald-800 text-sm">
                  <span>Amount Paid:</span>
                  <span>{formatCurrency(activeReceipt.feeDetails?.amountPaid)}</span>
                </div>
                <div className="flex justify-between font-semibold text-rose-700">
                  <span>Remaining Balance:</span>
                  <span>{formatCurrency(activeReceipt.feeDetails?.remainingBalanceAfter)}</span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 text-[10px] text-slate-400 text-center">
                {activeReceipt.disclaimer}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
