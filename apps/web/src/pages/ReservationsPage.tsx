import { Calendar, CheckCircle, Users } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import type { Reservation, TableAvailability } from '../types';

export function ReservationsPage() {
  const { user } = useAuth();
  const today = new Date().toISOString().slice(0, 10);

  const [date, setDate] = useState(today);
  const [timeSlot, setTimeSlot] = useState('19:30');
  const [partySize, setPartySize] = useState(2);
  const [timeSlots, setTimeSlots] = useState<string[]>(['12:00', '13:30', '18:00', '19:30', '21:00']);
  const [tables, setTables] = useState<TableAvailability[]>([]);
  const [selectedTableId, setSelectedTableId] = useState<number | null>(null);

  const [customerName, setCustomerName] = useState(user?.name ?? '');
  const [customerEmail, setCustomerEmail] = useState(user?.email ?? '');
  const [specialRequests, setSpecialRequests] = useState('');
  const [myReservations, setMyReservations] = useState<Reservation[]>([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function loadAvailability() {
    const res = await apiRequest<{ timeSlots: string[]; tables: TableAvailability[] }>(
      `/api/reservations/availability?date=${date}&timeSlot=${timeSlot}&partySize=${partySize}`,
    );
    setTimeSlots(res.timeSlots);
    setTables(res.tables);
    setSelectedTableId(null);
  }

  async function loadMyReservations() {
    if (!user) return;
    const res = await apiRequest<{ reservations: Reservation[] }>('/api/reservations');
    setMyReservations(res.reservations);
  }

  useEffect(() => {
    void loadAvailability();
  }, [date, timeSlot, partySize]);

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.name);
      setCustomerEmail((prev) => prev || user.email);
    }
    void loadMyReservations();
  }, [user]);

  async function handleBook(e: FormEvent) {
    e.preventDefault();
    if (!selectedTableId) {
      setError('Please select an available table from the floor plan.');
      return;
    }
    setError('');
    setMessage('');
    try {
      const res = await apiRequest<{ reservation: Reservation }>('/api/reservations', {
        method: 'POST',
        body: JSON.stringify({
          customerName: customerName.trim() || user?.name || 'Guest',
          customerEmail: customerEmail.trim() || user?.email || 'guest@restrobuddy.dev',
          partySize,
          tableId: selectedTableId,
          reservationDate: date,
          timeSlot,
          specialRequests: specialRequests.trim() || null,
        }),
      });
      setMessage(
        `Confirmed! Table ${res.reservation.table_number} reserved for ${date} at ${timeSlot}.`,
      );
      setSpecialRequests('');
      await loadAvailability();
      await loadMyReservations();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed');
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-5 lg:col-span-2">
        <div className="rounded-3xl border border-white/15 bg-[#131722] p-6 shadow-[6px_6px_0px_rgba(252,208,47,0.2)]">
          <h1 className="font-display text-3xl uppercase tracking-wide text-[#FCD02F]">
            INTERACTIVE FLOOR PLAN &amp; RESERVATIONS
          </h1>
          <p className="font-mono-tech mt-1 text-xs uppercase text-stone-400">
            PICK YOUR DATE, TIME SLOT, AND PARTY SIZE TO SEE LIVE TABLE AVAILABILITY.
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-stone-300">
                <Calendar className="h-3.5 w-3.5 text-[#FCD02F]" /> Date
              </label>
              <input
                type="date"
                min={today}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-white/20 bg-[#0B0D12] px-3 py-2 text-sm text-white focus:border-[#FCD02F] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-300">Time Slot</label>
              <select
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                className="w-full rounded-xl border border-white/20 bg-[#0B0D12] px-3 py-2 text-sm text-white focus:border-[#FCD02F] focus:outline-none"
              >
                {timeSlots.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-stone-300">
                <Users className="h-3.5 w-3.5 text-[#FCD02F]" /> Party Size
              </label>
              <select
                value={partySize}
                onChange={(e) => setPartySize(Number(e.target.value))}
                className="w-full rounded-xl border border-white/20 bg-[#0B0D12] px-3 py-2 text-sm text-white focus:border-[#FCD02F] focus:outline-none"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? 'Guest' : 'Guests'}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {tables.map((t) => {
              const isSelected = selectedTableId === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  disabled={!t.available}
                  onClick={() => setSelectedTableId(t.id)}
                  className={`flex flex-col items-start rounded-2xl border p-3.5 text-left transition ${
                    isSelected
                      ? 'border-[#FCD02F] bg-[#FCD02F]/15 ring-2 ring-[#FCD02F]/40'
                      : t.available
                        ? 'border-white/20 bg-[#0B0D12] hover:border-[#FCD02F]'
                        : 'cursor-not-allowed border-white/10 bg-[#0B0D12]/50 opacity-45'
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="font-display text-xl text-white">{t.tableNumber}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        t.isBooked
                          ? 'bg-red-500/20 text-red-300'
                          : t.available
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-stone-700 text-stone-300'
                      }`}
                    >
                      {t.isBooked ? 'Booked' : t.available ? 'Open' : 'Small'}
                    </span>
                  </div>
                  <span className="mt-1 text-xs text-stone-300">{t.zone}</span>
                  <span className="mt-0.5 text-[11px] text-stone-500">Seats up to {t.capacity}</span>
                </button>
              );
            })}
          </div>
        </div>

        {myReservations.length > 0 && (
          <div className="rounded-3xl border border-white/15 bg-[#131722] p-5">
            <h2 className="font-display mb-3 text-xl uppercase text-[#FCD02F]">YOUR RESERVATIONS</h2>
            <div className="space-y-2">
              {myReservations.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0B0D12] p-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-white">
                      Table {r.table_number} ({r.zone}) • {r.party_size} guests
                    </p>
                    <p className="text-xs text-stone-400">
                      {r.reservation_date} at {r.time_slot}
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold capitalize text-emerald-300">
                    {r.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Booking Form */}
      <form
        onSubmit={handleBook}
        className="h-fit space-y-4 rounded-3xl border border-white/15 bg-[#131722] p-6 shadow-[6px_6px_0px_#FCD02F]"
      >
        <h2 className="font-display text-2xl uppercase text-[#FCD02F]">COMPLETE BOOKING</h2>
        <div>
          <label className="mb-1 block text-xs font-medium text-stone-300">Guest Name</label>
          <input
            type="text"
            required
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Your full name"
            className="w-full rounded-xl border border-white/20 bg-[#0B0D12] px-3 py-2 text-sm text-white focus:border-[#FCD02F] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-stone-300">Email</label>
          <input
            type="email"
            required
            value={customerEmail}
            onChange={(e) => setCustomerEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-white/20 bg-[#0B0D12] px-3 py-2 text-sm text-white focus:border-[#FCD02F] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-stone-300">Special Requests</label>
          <textarea
            rows={3}
            value={specialRequests}
            onChange={(e) => setSpecialRequests(e.target.value)}
            placeholder="Anniversary, high chair, quiet corner..."
            className="w-full rounded-xl border border-white/20 bg-[#0B0D12] px-3 py-2 text-sm text-white focus:border-[#FCD02F] focus:outline-none"
          />
        </div>

        {error && <p className="text-xs font-medium text-red-400">{error}</p>}
        {message && (
          <div className="flex items-start gap-2 rounded-xl bg-emerald-500/20 p-3 text-xs font-medium text-emerald-300">
            <CheckCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{message}</span>
          </div>
        )}

        <button
          type="submit"
          className="font-display w-full rounded-full bg-[#FCD02F] py-2.5 text-base uppercase tracking-wider text-[#0B0D12] hover:bg-[#FF6B35] hover:text-white"
        >
          CONFIRM RESERVATION
        </button>
      </form>
    </div>
  );
}
