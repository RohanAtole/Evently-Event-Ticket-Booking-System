import { useState } from 'react';
import { bookingsApi, eventsApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatEventDate, formatPrice } from '../utils/formatters';
import { loadRazorpayScript } from '../utils/razorpay';

export default function BookingModal({ event, initialTickets = 1, onClose, onBooked, onViewBookings }) {
  const { user } = useAuth();
  const [step, setStep] = useState('select'); // 'select' | 'checkout' | 'result'
  const [tickets, setTickets] = useState(initialTickets);
  const [paymentMode, setPaymentMode] = useState('razorpay'); // 'razorpay' | 'direct'
  const [attendeeName, setAttendeeName] = useState(user?.full_name || user?.username || '');
  const [attendeeEmail, setAttendeeEmail] = useState(user?.email || '');
  const [attendeeContact, setAttendeeContact] = useState('9999999999');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  if (!event) return null;

  const maxTickets = Math.max(1, Number(event.seats_available || 0));
  const totalPrice = Number(event.ticket_price) * tickets;

  const handleDirectBooking = async () => {
    const booking = await eventsApi.book(event.id, tickets);
    setConfirmedBooking(booking);
    setStep('result');
    onBooked(event.id, tickets, booking);
  };

  const handleRazorpayPayment = async () => {
    const loaded = await loadRazorpayScript();
    if (!loaded) {
      throw new Error('Could not load Razorpay Checkout SDK. Check your internet connection.');
    }

    const order = await bookingsApi.createPaymentOrder(event.id, tickets);

    await new Promise((resolve, reject) => {
      const options = {
        key: order.key_id,
        amount: order.amount,
        currency: order.currency,
        name: 'evently.',
        description: `${tickets} × ${event.name}`,
        order_id: order.order_id,
        prefill: {
          name: attendeeName,
          email: attendeeEmail,
          contact: attendeeContact,
        },
        theme: {
          color: '#064E3B',
        },
        handler: async (response) => {
          try {
            const verifiedBooking = await bookingsApi.verifyPayment({
              event_id: event.id,
              tickets,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            setConfirmedBooking(verifiedBooking);
            setStep('result');
            onBooked(event.id, tickets, verifiedBooking);
            resolve();
          } catch (err) {
            reject(err);
          }
        },
        modal: {
          ondismiss: () => reject(new Error('Payment cancelled before completion.')),
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp) => {
        reject(new Error(resp?.error?.description || 'Payment failed in Razorpay.'));
      });
      rzp.open();
    });
  };

  const handleConfirm = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (paymentMode === 'razorpay' && totalPrice >= 1) {
        await handleRazorpayPayment();
      } else {
        await handleDirectBooking();
      }
    } catch (err) {
      setError(err.message || 'Unable to complete booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      className="fixed inset-0 z-50 bg-primary-text/50 backdrop-blur-sm flex items-center justify-center p-gutter-md overflow-y-auto"
    >
      <div className="bg-pure-white border border-subtle-green-grey rounded-xl max-w-lg w-full p-gutter-lg sm:p-gutter-xl shadow-xl flex flex-col gap-gutter-lg my-auto">
        <div className="flex items-start justify-between gap-gutter-md">
          <div>
            <span className="font-label text-label-sm text-deep-forest-green uppercase tracking-wider">
              {step === 'select'
                ? 'Step 1 of 2 • Select Tickets'
                : step === 'checkout'
                  ? 'Step 2 of 2 • Payment & Checkout'
                  : 'Payment Successful • Booking Confirmed'}
            </span>
            <h2 id="booking-modal-title" className="font-headline text-headline-sm text-primary-text">
              {event.name}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close booking dialog"
            onClick={onClose}
            className="p-gutter-xs rounded-full border border-subtle-green-grey text-secondary-text hover:bg-soft-mint"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        {step === 'result' && confirmedBooking ? (
          <div className="flex flex-col gap-gutter-md">
            <div className="bg-soft-mint border border-subtle-green-grey rounded-xl p-gutter-lg flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <span className="px-gutter-sm py-gutter-xs rounded-full bg-vibrant-lime text-on-vibrant-lime font-label text-label-sm">
                  Confirmed
                </span>
                <span className="font-label text-label-md text-primary-text tabular-nums">
                  {confirmedBooking.booking_reference}
                </span>
              </div>
              <p className="font-body text-body-sm text-secondary-text">
                {formatEventDate(event.date_time)} • {event.venue}
              </p>
              {confirmedBooking.payment_id && (
                <p className="font-label text-label-sm text-deep-forest-green tabular-nums">
                  Razorpay Payment ID: {confirmedBooking.payment_id}
                </p>
              )}
              <div className="pt-gutter-sm border-t border-subtle-green-grey flex items-center justify-between font-label text-label-lg text-primary-text">
                <span>{confirmedBooking.tickets} Ticket(s)</span>
                <span className="tabular-nums">{formatPrice(confirmedBooking.total_price)}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-gutter-sm justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-subtle-green-grey px-gutter-lg py-gutter-sm font-label text-label-md text-primary-text hover:bg-warm-ivory"
              >
                Keep Browsing
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewBookings();
                }}
                className="rounded-full bg-deep-forest-green text-on-deep-forest-green px-gutter-lg py-gutter-sm font-label text-label-md hover:bg-dark-green"
              >
                View My Bookings
              </button>
            </div>
          </div>
        ) : step === 'checkout' ? (
          <form onSubmit={handleConfirm} className="flex flex-col gap-gutter-md">
            <div className="bg-warm-ivory border border-subtle-green-grey rounded-lg p-gutter-md flex flex-col gap-gutter-sm">
              <p className="font-label text-label-sm text-secondary-text uppercase">Attendee Details</p>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-secondary-text">Attendee Name</span>
                <input
                  required
                  value={attendeeName}
                  onChange={(e) => setAttendeeName(e.target.value)}
                  className="rounded-md border border-subtle-green-grey bg-pure-white px-gutter-md py-gutter-xs text-body-sm"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-secondary-text">Ticket Delivery Email</span>
                <input
                  required
                  type="email"
                  value={attendeeEmail}
                  onChange={(e) => setAttendeeEmail(e.target.value)}
                  className="rounded-md border border-subtle-green-grey bg-pure-white px-gutter-md py-gutter-xs text-body-sm"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-secondary-text">Mobile Number</span>
                <input
                  required
                  type="tel"
                  value={attendeeContact}
                  onChange={(e) => setAttendeeContact(e.target.value)}
                  placeholder="9999999999"
                  className="rounded-md border border-subtle-green-grey bg-pure-white px-gutter-md py-gutter-xs text-body-sm tabular-nums"
                />
              </label>
            </div>

            {/* Payment Method Section */}
            <div className="border border-subtle-green-grey rounded-lg p-gutter-md flex flex-col gap-gutter-sm">
              <p className="font-label text-label-sm text-secondary-text uppercase">Payment Method</p>
              <label
                className={`flex items-start gap-gutter-sm rounded-lg border p-gutter-sm cursor-pointer ${
                  paymentMode === 'razorpay'
                    ? 'border-deep-forest-green bg-soft-mint'
                    : 'border-subtle-green-grey bg-pure-white'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMode"
                  value="razorpay"
                  checked={paymentMode === 'razorpay'}
                  onChange={() => setPaymentMode('razorpay')}
                  className="mt-1 text-deep-forest-green focus:ring-deep-forest-green"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-primary-text">
                      Razorpay Checkout (UPI / Card / NetBanking)
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-vibrant-lime text-on-vibrant-lime font-label text-label-sm">
                      Test Mode
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-secondary-text">
                    Test Mode does not send real SMS OTPs. Use UPI{' '}
                    <code className="px-1 py-0.5 rounded bg-pure-white border border-subtle-green-grey">
                      success@razorpay
                    </code>{' '}
                    or any 6-digit OTP (e.g. <code>123456</code>) on the mock bank page.
                  </p>
                </div>
              </label>

              <label
                className={`flex items-start gap-gutter-sm rounded-lg border p-gutter-sm cursor-pointer ${
                  paymentMode === 'direct'
                    ? 'border-deep-forest-green bg-soft-mint'
                    : 'border-subtle-green-grey bg-pure-white'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMode"
                  value="direct"
                  checked={paymentMode === 'direct'}
                  onChange={() => setPaymentMode('direct')}
                  className="mt-1 text-deep-forest-green focus:ring-deep-forest-green"
                />
                <div>
                  <span className="font-label text-label-md text-primary-text">
                    Instant Direct Booking
                  </span>
                  <p className="font-body text-body-sm text-secondary-text">
                    Reserve seats directly without launching the Razorpay gateway popup.
                  </p>
                </div>
              </label>
            </div>

            <div className="bg-soft-mint border border-subtle-green-grey rounded-lg p-gutter-md flex flex-col gap-gutter-xs">
              <div className="flex justify-between text-body-sm text-secondary-text">
                <span>
                  {tickets} × General Admission ({formatPrice(event.ticket_price)})
                </span>
                <span className="tabular-nums">{formatPrice(totalPrice)}</span>
              </div>
              <div className="flex justify-between text-body-sm text-secondary-text">
                <span>Platform &amp; Digital Pass Fee</span>
                <span>₹0</span>
              </div>
              <div className="pt-gutter-xs border-t border-subtle-green-grey flex justify-between font-label text-label-lg text-primary-text">
                <span>Total Payable</span>
                <span className="font-headline text-title-lg text-deep-forest-green tabular-nums">
                  {formatPrice(totalPrice)}
                </span>
              </div>
            </div>

            {error && (
              <p role="alert" className="text-body-sm font-label text-light-error bg-red-50 border border-red-200 rounded-md px-gutter-md py-gutter-sm">
                {error}
              </p>
            )}

            <div className="flex justify-between gap-gutter-sm pt-gutter-xs">
              <button
                type="button"
                onClick={() => setStep('select')}
                className="rounded-full border border-subtle-green-grey px-gutter-lg py-gutter-sm font-label text-label-md text-primary-text hover:bg-warm-ivory"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-full bg-deep-forest-green text-on-deep-forest-green px-gutter-xl py-gutter-sm font-label text-label-lg hover:bg-dark-green disabled:opacity-60"
              >
                {submitting
                  ? 'Processing...'
                  : paymentMode === 'razorpay'
                    ? `Pay ${formatPrice(totalPrice)} with Razorpay`
                    : `Confirm Booking (${formatPrice(totalPrice)})`}
              </button>
            </div>
          </form>
        ) : (
          <div className="flex flex-col gap-gutter-md">
            <div className="bg-warm-ivory border border-subtle-green-grey rounded-lg p-gutter-md flex flex-col gap-gutter-xs">
              <p className="font-body text-body-sm text-secondary-text tabular-nums">
                {formatEventDate(event.date_time)}
              </p>
              <p className="font-body text-body-sm text-secondary-text">{event.venue}</p>
              <p className="font-label text-label-md text-deep-forest-green tabular-nums">
                {event.seats_available} seats currently available
              </p>
            </div>

            <div className="flex items-center justify-between border border-subtle-green-grey rounded-lg p-gutter-md">
              <div>
                <p className="font-label text-label-lg text-primary-text">Number of Tickets</p>
                <p className="font-body text-body-sm text-secondary-text tabular-nums">
                  {formatPrice(event.ticket_price)} per ticket
                </p>
              </div>

              <div className="flex items-center gap-gutter-sm">
                <button
                  type="button"
                  aria-label="Decrease ticket count"
                  disabled={tickets <= 1}
                  onClick={() => setTickets((t) => Math.max(1, t - 1))}
                  className="w-9 h-9 rounded-full border border-subtle-green-grey flex items-center justify-center font-label text-title-md disabled:opacity-40 hover:bg-soft-mint"
                >
                  -
                </button>
                <input
                  aria-label="Ticket count"
                  type="number"
                  min={1}
                  max={maxTickets}
                  value={tickets}
                  onChange={(e) => {
                    const parsed = parseInt(e.target.value, 10);
                    if (!Number.isNaN(parsed)) {
                      setTickets(Math.max(1, Math.min(maxTickets, parsed)));
                    }
                  }}
                  className="w-16 text-center rounded-md border border-subtle-green-grey bg-warm-ivory py-gutter-xs font-label text-label-lg tabular-nums"
                />
                <button
                  type="button"
                  aria-label="Increase ticket count"
                  disabled={tickets >= maxTickets}
                  onClick={() => setTickets((t) => Math.min(maxTickets, t + 1))}
                  className="w-9 h-9 rounded-full border border-subtle-green-grey flex items-center justify-center font-label text-title-md disabled:opacity-40 hover:bg-soft-mint"
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between bg-soft-mint border border-subtle-green-grey rounded-lg p-gutter-md">
              <span className="font-label text-label-lg text-primary-text">Total Amount</span>
              <span className="font-headline text-headline-sm text-deep-forest-green tabular-nums">
                {formatPrice(totalPrice)}
              </span>
            </div>

            <div className="flex justify-end gap-gutter-sm pt-gutter-xs">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-subtle-green-grey px-gutter-lg py-gutter-sm font-label text-label-md text-primary-text hover:bg-warm-ivory"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="rounded-full bg-deep-forest-green text-on-deep-forest-green px-gutter-xl py-gutter-sm font-label text-label-lg hover:bg-dark-green"
              >
                Proceed to Checkout
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
