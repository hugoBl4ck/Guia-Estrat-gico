import React, { useState, useEffect } from 'react';
import { Compass, Play, Square, Plus, DollarSign, MapPin, Clock, Calendar, ShieldCheck, Trash2, Pencil, X, ArrowUpDown, User, Gift, Trophy, Car, TrendingUp, TrendingDown } from 'lucide-react';
import { Shift, Earning, PlatformType, Driver, EarningType } from '../types';
import {
  calculateHoursBetween,
  buildDurationHmString,
  formatWorkedHoursHm,
  getEffectiveWorkedHours,
} from '../utils/financialCalculators';
import { getTodayLocalDateString, formatToBrazilianDate, formatToLocalDateString } from '../utils/dateUtils';

interface ShiftManagerProps {
  activeShift: Shift | null;
  earnings: Earning[];
  drivers?: Driver[];
  currentDriverName?: string;
  onStartShift: (startKm: number, driverName?: string) => void;
  onEndShift: (endKm?: number) => void;
  onAddEarning: (earning: Omit<Earning, 'id'>) => void;
  onDeleteEarning: (id: string) => void;
  onEditEarningClick?: (earning: Earning) => void;
  onOpenAddEarning?: () => void;
}

export const ShiftManager: React.FC<ShiftManagerProps> = ({
  activeShift,
  earnings,
  drivers = [],
  currentDriverName = '',
  onStartShift,
  onEndShift,
  onAddEarning,
  onDeleteEarning,
  onEditEarningClick,
  onOpenAddEarning,
}) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [sortOrder, setSortOrder] = useState<'DESC' | 'ASC'>('DESC');
  const [selectedDriverFilter, setSelectedDriverFilter] = useState<string>('ALL');
  const [compareMonthOffset, setCompareMonthOffset] = useState<number>(0);

  useEffect(() => {
    if (!showAddModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowAddModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showAddModal]);

  const [startKmInput, setStartKmInput] = useState('');
  const [endKmInput, setEndKmInput] = useState('');
  const [shiftDriverName, setShiftDriverName] = useState<string>(currentDriverName || '');

  // Form para novos ganhos
  const [earningType, setEarningType] = useState<EarningType>('RIDE');
  const [platform, setPlatform] = useState<PlatformType>('UBER');
  const [driverName, setDriverName] = useState<string>(currentDriverName || '');
  const [grossAmount, setGrossAmount] = useState('');
  const [tipsAmount, setTipsAmount] = useState('');
  const [totalTrips, setTotalTrips] = useState('');
  const [rideDistanceKm, setRideDistanceKm] = useState('');
  const [notes, setNotes] = useState('');
  const [recordedDate, setRecordedDate] = useState<string>(getTodayLocalDateString());
  const [startTime, setStartTime] = useState<string>('');
  const [endTime, setEndTime] = useState<string>('');
  const [workedHoursInt, setWorkedHoursInt] = useState<string>('');
  const [workedMinutesInt, setWorkedMinutesInt] = useState<string>('');

  useEffect(() => {
    if (currentDriverName) {
      setShiftDriverName(currentDriverName);
      setDriverName(currentDriverName);
    }
  }, [currentDriverName]);

  const handleStartTimeChange = (newStart: string) => {
    setStartTime(newStart);
    if (newStart && endTime) {
      const calc = calculateHoursBetween(newStart, endTime);
      if (calc !== undefined) {
        const totalMins = Math.round(calc * 60);
        setWorkedHoursInt(String(Math.floor(totalMins / 60)));
        setWorkedMinutesInt(String(totalMins % 60));
      }
    }
  };

  const handleEndTimeChange = (newEnd: string) => {
    setEndTime(newEnd);
    if (startTime && newEnd) {
      const calc = calculateHoursBetween(startTime, newEnd);
      if (calc !== undefined) {
        const totalMins = Math.round(calc * 60);
        setWorkedHoursInt(String(Math.floor(totalMins / 60)));
        setWorkedMinutesInt(String(totalMins % 60));
      }
    }
  };

  const handleHoursInputChange = (raw: string) => {
    const clean = raw.trim();
    if (clean.includes(':') || clean.includes(',') || clean.includes('.')) {
      const sep = clean.includes(':') ? ':' : clean.includes(',') ? ',' : '.';
      const [hPart, mPart] = clean.split(sep);
      const hNum = Math.max(0, parseInt(hPart, 10) || 0);
      setWorkedHoursInt(String(hNum));
      if (mPart !== undefined && mPart !== '') {
        const mVal =
          sep !== ':' && mPart.length === 1
            ? Math.min(59, (parseInt(mPart, 10) || 0) * 10)
            : Math.min(59, parseInt(mPart.slice(0, 2), 10) || 0);
        setWorkedMinutesInt(String(mVal));
      }
      return;
    }
    setWorkedHoursInt(clean.replace(/[^\d]/g, ''));
  };

  const handleStartSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const km = parseFloat(startKmInput);
    if (!isNaN(km)) {
      onStartShift(km, shiftDriverName);
      setStartKmInput('');
    }
  };

  const handleEndSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const km = parseFloat(endKmInput);
    if (!isNaN(km)) {
      onEndShift(km);
      setEndKmInput('');
    }
  };

  const handleAddEarningSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const gross = parseFloat(grossAmount);
    if (isNaN(gross)) return;

    const recordedAtIso = new Date(`${recordedDate}T12:00:00`).toISOString();
    const isReferralOrBonus = earningType === 'REFERRAL' || earningType === 'BONUS';
    const trips = isReferralOrBonus ? (totalTrips ? parseInt(totalTrips, 10) : 0) : (parseInt(totalTrips, 10) || 1);
    const distance = isReferralOrBonus ? 0 : (parseFloat(rideDistanceKm) || 0);
    const parsedH = Math.max(0, parseInt(workedHoursInt, 10) || 0);
    const parsedM = Math.min(59, Math.max(0, parseInt(workedMinutesInt, 10) || 0));
    const hasExplicitHm = workedHoursInt.trim() !== '' || workedMinutesInt.trim() !== '';
    const manualDecimalHours =
      hasExplicitHm && (parsedH > 0 || parsedM > 0)
        ? Math.round(((parsedH + parsedM / 60) + Number.EPSILON) * 10000) / 10000
        : undefined;
    const autoCalcHours =
      !manualDecimalHours && startTime && endTime ? calculateHoursBetween(startTime, endTime) : undefined;
    const parsedWorkedHours = isReferralOrBonus ? undefined : (manualDecimalHours ?? autoCalcHours);
    const finalDurationHm =
      !isReferralOrBonus && parsedWorkedHours && parsedWorkedHours > 0
        ? hasExplicitHm && (parsedH > 0 || parsedM > 0)
          ? buildDurationHmString(parsedH, parsedM)
          : buildDurationHmString(
              Math.floor(Math.round(parsedWorkedHours * 60) / 60),
              Math.round(parsedWorkedHours * 60) % 60
            )
        : undefined;

    const defaultNotes = earningType === 'REFERRAL' 
      ? `Indicação de Motorista/Passageiro (${platform === 'UBER' ? 'Uber' : platform === 'NINETY_NINE' ? '99' : platform})`
      : earningType === 'BONUS'
      ? `Bônus / Missão (${platform === 'UBER' ? 'Uber' : platform === 'NINETY_NINE' ? '99' : platform})`
      : undefined;

    onAddEarning({
      shiftId: activeShift?.id,
      platform,
      earningType,
      grossAmount: gross,
      tipsAmount: parseFloat(tipsAmount) || 0,
      totalTrips: trips,
      rideDistanceKm: distance,
      notes: notes.trim() || defaultNotes,
      recordedAt: recordedAtIso,
      driverName: driverName || currentDriverName || undefined,
      startTime: startTime.trim() || undefined,
      endTime: endTime.trim() || undefined,
      workedHours: parsedWorkedHours !== undefined && !isNaN(parsedWorkedHours) && parsedWorkedHours > 0 ? parsedWorkedHours : undefined,
      durationHm: finalDurationHm,
    });

    setGrossAmount('');
    setTipsAmount('');
    setTotalTrips('');
    setRideDistanceKm('');
    setNotes('');
    setStartTime('');
    setEndTime('');
    setWorkedHoursInt('');
    setWorkedMinutesInt('');
    setRecordedDate(getTodayLocalDateString());
    setShowAddModal(false);
  };

  // Filtragem e Ordenação por Data
  const filteredEarnings = earnings.filter((e) => {
    if (selectedDriverFilter === 'ALL') return true;
    return e.driverName === selectedDriverFilter;
  });

  const sortedEarnings = [...filteredEarnings].sort((a, b) => {
    const timeA = new Date(a.recordedAt).getTime();
    const timeB = new Date(b.recordedAt).getTime();
    return sortOrder === 'DESC' ? timeB - timeA : timeA - timeB;
  });

  // Agrupamento por Data (YYYY-MM-DD)
  const groupedByDate: { [dateStr: string]: Earning[] } = {};
  sortedEarnings.forEach((e) => {
    const dateKey = formatToBrazilianDate(e.recordedAt);
    if (!groupedByDate[dateKey]) groupedByDate[dateKey] = [];
    groupedByDate[dateKey].push(e);
  });

  const dateKeys = Object.keys(groupedByDate);

  return (
    <div className="space-y-6 pb-24">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-white flex items-center gap-2">
            <Compass className="w-5 h-5 sm:w-6 sm:h-6 text-pma-acid shrink-0" />
            Gestão de Turnos e Faturamento
          </h2>
          <p className="text-xs text-slate-400">Registre e classifique por data os blocos de corridas por motorista</p>
        </div>

        <button
          onClick={() => {
            if (onOpenAddEarning) {
              onOpenAddEarning();
            } else {
              setShowAddModal(true);
            }
          }}
          className="bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold px-4 py-3 sm:py-2.5 rounded-2xl text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-95 transition-all w-full sm:w-auto"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          Lançar Ganhos do Bloco
        </button>
      </div>

      {/* Turno Ativo ou Fechado Widget */}
      <div className="bg-pma-card border border-white/10 rounded-3xl p-4 sm:p-5 shadow-xl">
        {!activeShift ? (
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 shrink-0">
                <Clock className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-white">Nenhum Turno Aberto</h3>
                <p className="text-xs text-slate-400">Selecione o motorista e informe o odômetro do painel para abrir o turno</p>
              </div>
            </div>

            <form onSubmit={handleStartSubmit} className="space-y-2.5">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="w-full sm:w-1/3 flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-2xl px-3 py-2.5">
                  <User className="w-4 h-4 text-emerald-400 shrink-0" />
                  <select
                    value={shiftDriverName}
                    onChange={(e) => setShiftDriverName(e.target.value)}
                    className="w-full bg-transparent text-xs sm:text-sm text-emerald-400 font-bold outline-none cursor-pointer"
                  >
                    {drivers.map((d) => (
                      <option key={d.id} value={d.name} className="bg-slate-900 text-white">
                        👤 {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="number"
                  value={startKmInput}
                  onChange={(e) => setStartKmInput(e.target.value)}
                  placeholder="Odômetro Inicial (ex: 4500 km)"
                  required
                  className="w-full sm:flex-1 bg-slate-900 border border-slate-800 rounded-2xl px-4 py-2.5 text-xs sm:text-sm text-white font-mono outline-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold px-5 py-3 sm:py-2.5 rounded-2xl text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/20 active:scale-95 transition-all shrink-0"
                >
                  <Play className="w-4 h-4 fill-black" />
                  Abrir Turno
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-950 text-emerald-400 border border-emerald-800 flex items-center justify-center font-bold text-xs shrink-0">
                  EM ANDAMENTO
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-white flex items-center gap-2 flex-wrap">
                    Turno em Rodagem
                    <span className="text-[10px] bg-emerald-950 text-emerald-400 border border-emerald-800 font-bold px-2 py-0.5 rounded-full">
                      👤 {activeShift.driverName || currentDriverName || 'Motorista'}
                    </span>
                  </h3>
                  <p className="text-xs font-mono text-slate-400">KM Inicial: {activeShift.startOdometerKm} km</p>
                </div>
              </div>

              <span className="text-xs font-bold text-driver-profit bg-emerald-950 px-2.5 py-1 rounded-full border border-emerald-800 shrink-0">
                Ativo
              </span>
            </div>

            <form onSubmit={handleEndSubmit} className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-slate-800/80">
              <input
                type="number"
                value={endKmInput}
                onChange={(e) => setEndKmInput(e.target.value)}
                placeholder="Odômetro Final ao Guardar na Garagem"
                required
                className="w-full sm:flex-1 bg-slate-900 border border-slate-800 rounded-2xl px-4 py-2.5 text-xs sm:text-sm text-white font-mono outline-none focus:border-rose-500"
              />
              <button
                type="submit"
                className="w-full sm:w-auto bg-rose-600 hover:bg-rose-500 text-white font-extrabold px-5 py-3 sm:py-2.5 rounded-2xl text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-lg shadow-rose-600/20 active:scale-95 transition-all shrink-0"
              >
                <Square className="w-4 h-4 fill-white" />
                Fechar Turno
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Comparativo Rápido de Faturamento & Corridas: Mês Atual vs Mês Passado */}
      {(() => {
        const now = new Date();
        const curDate = new Date(now.getFullYear(), now.getMonth() - compareMonthOffset, 1);
        const prevDate = new Date(curDate.getFullYear(), curDate.getMonth() - 1, 1);
        const curMonthKey = `${curDate.getFullYear()}-${String(curDate.getMonth() + 1).padStart(2, '0')}`;
        const prevMonthKey = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;
        const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
        const curLabel = `${monthNames[curDate.getMonth()]}/${curDate.getFullYear()}`;
        const prevLabel = `${monthNames[prevDate.getMonth()]}/${prevDate.getFullYear()}`;

        const curList = filteredEarnings.filter((e) => formatToLocalDateString(e.recordedAt).startsWith(curMonthKey));
        const prevList = filteredEarnings.filter((e) => formatToLocalDateString(e.recordedAt).startsWith(prevMonthKey));

        const sumRev = (l: Earning[]) => l.reduce((s, e) => s + (e.grossAmount || 0) + (e.tipsAmount || 0), 0);
        const sumTrips = (l: Earning[]) =>
          l.reduce((s, e) => s + (e.earningType === 'BONUS' || e.earningType === 'REFERRAL' ? (e.totalTrips ?? 0) : (e.totalTrips ?? 1)), 0);
        const sumKm = (l: Earning[]) => l.reduce((s, e) => s + (e.rideDistanceKm || 0), 0);
        const sumHours = (l: Earning[]) => l.reduce((s, e) => s + getEffectiveWorkedHours(e), 0);

        const curRev = sumRev(curList);
        const prevRev = sumRev(prevList);
        const curTrips = sumTrips(curList);
        const prevTrips = sumTrips(prevList);
        const curKm = sumKm(curList);
        const prevKm = sumKm(prevList);
        const curHours = sumHours(curList);
        const prevHours = sumHours(prevList);
        const curAvg = curTrips > 0 ? curRev / curTrips : 0;
        const prevAvg = prevTrips > 0 ? prevRev / prevTrips : 0;
        const revPct = prevRev > 0 ? ((curRev - prevRev) / prevRev) * 100 : null;
        const tripsPct = prevTrips > 0 ? ((curTrips - prevTrips) / prevTrips) * 100 : null;

        const driverNames = Array.from(
          new Set([
            ...drivers.map((d) => d.name),
            ...curList.map((e) => e.driverName || 'Não especificado'),
            ...prevList.map((e) => e.driverName || 'Não especificado'),
          ])
        ).filter(Boolean);

        const perDriverRows = driverNames
          .map((dName) => {
            const dCur = curList.filter((e) => (e.driverName || 'Não especificado').toLowerCase() === dName.toLowerCase());
            const dPrev = prevList.filter((e) => (e.driverName || 'Não especificado').toLowerCase() === dName.toLowerCase());
            const rCur = sumRev(dCur);
            const rPrev = sumRev(dPrev);
            const tCur = sumTrips(dCur);
            const tPrev = sumTrips(dPrev);
            return {
              name: dName,
              rCur,
              rPrev,
              rDiff: rCur - rPrev,
              rPct: rPrev > 0 ? ((rCur - rPrev) / rPrev) * 100 : null,
              tCur,
              tPrev,
            };
          })
          .filter((r) => r.rCur > 0 || r.rPrev > 0);

        return (
          <div className="bg-pma-card border border-emerald-800/40 rounded-3xl p-4 sm:p-5 shadow-xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {curRev >= prevRev ? (
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                ) : (
                  <TrendingDown className="w-4 h-4 text-amber-400" />
                )}
                <h3 className="text-xs font-black uppercase tracking-wider text-white">
                  Evolução de Faturamento & Corridas ({prevLabel} → {curLabel})
                </h3>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCompareMonthOffset((o) => o + 1)}
                  className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-300"
                  title="Comparar mês anterior (ex: Nov vs Out)"
                >
                  ◀ Mês Anterior
                </button>
                {compareMonthOffset > 0 && (
                  <button
                    type="button"
                    onClick={() => setCompareMonthOffset((o) => Math.max(0, o - 1))}
                    className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-emerald-400"
                    title="Avançar mês"
                  >
                    Próximo ▶
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-bold uppercase text-emerald-400">Faturamento</span>
                  {revPct !== null && (
                    <span className={`text-[10px] font-mono font-bold ${curRev >= prevRev ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {curRev >= prevRev ? '+' : ''}{revPct.toFixed(1)}%
                    </span>
                  )}
                </div>
                <p className="text-base sm:text-lg font-black text-white font-mono mt-1">R$ {curRev.toFixed(2)}</p>
                <p className="text-[10px] text-slate-400 font-mono">{prevLabel}: R$ {prevRev.toFixed(2)}</p>
              </div>

              <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-bold uppercase text-cyan-400">Corridas</span>
                  {tripsPct !== null && (
                    <span className={`text-[10px] font-mono font-bold ${curTrips >= prevTrips ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {curTrips >= prevTrips ? '+' : ''}{tripsPct.toFixed(1)}%
                    </span>
                  )}
                </div>
                <p className="text-base sm:text-lg font-black text-white font-mono mt-1">{curTrips}</p>
                <p className="text-[10px] text-slate-400 font-mono">{prevLabel}: {prevTrips} corridas</p>
              </div>

              <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3">
                <span className="text-[10px] font-bold uppercase text-amber-400 block">Média / Corrida</span>
                <p className="text-base sm:text-lg font-black text-white font-mono mt-1">R$ {curAvg.toFixed(2)}</p>
                <p className="text-[10px] text-slate-400 font-mono">{prevLabel}: R$ {prevAvg.toFixed(2)}</p>
              </div>

              <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3">
                <span className="text-[10px] font-bold uppercase text-purple-400 block">KM & Horas</span>
                <p className="text-sm sm:text-base font-black text-white font-mono mt-1">
                  {curKm.toFixed(0)} km • {formatWorkedHoursHm(curHours) || '0h'}
                </p>
                <p className="text-[10px] text-slate-400 font-mono">
                  {prevLabel}: {prevKm.toFixed(0)} km • {formatWorkedHoursHm(prevHours) || '0h'}
                </p>
              </div>
            </div>

            {perDriverRows.length > 0 && (
              <div className="overflow-x-auto rounded-2xl border border-slate-800">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-950 text-[10px] uppercase text-slate-400 border-b border-slate-800">
                      <th className="py-2 px-3 font-bold">Motorista</th>
                      <th className="py-2 px-3 font-bold text-right">{prevLabel}</th>
                      <th className="py-2 px-3 font-bold text-right">{curLabel}</th>
                      <th className="py-2 px-3 font-bold text-right">Evolução</th>
                      <th className="py-2 px-3 font-bold text-right">Corridas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 font-mono">
                    {perDriverRows.map((row) => (
                      <tr key={row.name} className="hover:bg-slate-900/50">
                        <td className="py-2 px-3 font-sans font-bold text-white">{row.name}</td>
                        <td className="py-2 px-3 text-right text-slate-300">R$ {row.rPrev.toFixed(2)}</td>
                        <td className="py-2 px-3 text-right font-bold text-emerald-400">R$ {row.rCur.toFixed(2)}</td>
                        <td className="py-2 px-3 text-right">
                          <span className={`text-[10px] font-bold ${row.rDiff >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {row.rDiff >= 0 ? '+' : ''}R$ {row.rDiff.toFixed(0)}
                            {row.rPct !== null ? ` (${row.rDiff >= 0 ? '+' : ''}${row.rPct.toFixed(1)}%)` : ''}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-right text-slate-300">
                          {row.tPrev} → <strong className="text-white">{row.tCur}</strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })()}

      {/* Lista de Ganhos / Corridas Classificada por Data */}
      <div className="bg-pma-card border border-white/10 rounded-3xl p-5 shadow-xl space-y-4">
        {/* Barra de Filtros e Ordenação por Data */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">Histórico de Corridas</h3>
            <span className="text-[10px] bg-slate-800 text-slate-400 font-mono px-2 py-0.5 rounded-full">
              {filteredEarnings.length} registros
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Seletor de Motorista */}
            <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-xl px-2 py-1">
              <User className="w-3 h-3 text-slate-400" />
              <select
                value={selectedDriverFilter}
                onChange={(e) => setSelectedDriverFilter(e.target.value)}
                className="bg-transparent text-[11px] font-bold text-white outline-none cursor-pointer"
              >
                <option value="ALL" className="bg-slate-900">Todos os Motoristas</option>
                {drivers.map((d) => (
                  <option key={d.id} value={d.name} className="bg-slate-900">
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Alternador de Ordenação Crescente / Decrescente */}
            <button
              onClick={() => setSortOrder(sortOrder === 'DESC' ? 'ASC' : 'DESC')}
              className="bg-slate-900 hover:bg-slate-800 border border-slate-800 text-emerald-400 font-bold text-[11px] px-2.5 py-1 rounded-xl flex items-center gap-1 transition-colors"
              title="Alternar Ordem da Data"
            >
              <ArrowUpDown className="w-3 h-3 text-emerald-400" />
              <span>{sortOrder === 'DESC' ? 'Mais Recentes' : 'Mais Antigos'}</span>
            </button>
          </div>
        </div>

        {dateKeys.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">Nenhum ganho registrado para este filtro. Clique em "Lançar Ganhos do Bloco".</p>
        ) : (
          dateKeys.map((dateKey) => {
            const list = groupedByDate[dateKey];
            const groupTotal = list.reduce((sum, item) => sum + item.grossAmount + item.tipsAmount, 0);
            const groupTrips = list.reduce((sum, item) => sum + item.totalTrips, 0);
            const groupKm = list.reduce((sum, item) => sum + item.rideDistanceKm, 0);

            return (
              <div key={dateKey} className="space-y-2">
                {/* Cabecalho do Grupo por Data */}
                <div className="flex items-center justify-between bg-slate-900/80 px-3.5 py-2 rounded-xl border border-slate-800/80">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-xs font-black text-white">{dateKey}</span>
                    <span className="text-[10px] text-slate-400 font-mono">({groupTrips} corridas • {groupKm.toFixed(1)} km)</span>
                  </div>
                  <span className="text-xs font-black text-emerald-400 font-mono">
                    R$ {groupTotal.toFixed(2)}
                  </span>
                </div>

                {/* Itens da Data */}
                {list.map((e) => {
                  const total = e.grossAmount + e.tipsAmount;
                  const driver = e.driverName;
                  return (
                    <div key={e.id} className="flex flex-col gap-3 p-3.5 rounded-2xl bg-slate-900/40 border border-slate-800 hover:border-slate-700 transition-colors sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex min-w-0 items-start space-x-3">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs ${
                            e.earningType === 'REFERRAL'
                              ? 'bg-purple-600 text-white'
                              : e.earningType === 'BONUS'
                              ? 'bg-amber-500 text-black'
                              : e.platform === 'UBER'
                              ? 'bg-white text-black'
                              : e.platform === 'NINETY_NINE'
                              ? 'bg-orange-500 text-white'
                              : e.platform === 'PRIVATE'
                              ? 'bg-purple-600 text-white'
                              : 'bg-emerald-600 text-white'
                          }`}
                        >
                          {e.earningType === 'REFERRAL' ? '🎁' : e.earningType === 'BONUS' ? '🏆' : e.platform === 'UBER' ? 'UBER' : e.platform === 'NINETY_NINE' ? '99' : e.platform === 'PRIVATE' ? 'PART' : 'IND'}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-xs font-bold text-white">
                              {e.earningType === 'REFERRAL' ? 'Indicação (Bônus)' : e.earningType === 'BONUS' ? 'Missão / Bônus' : e.platform === 'UBER' ? 'Uber' : e.platform === 'NINETY_NINE' ? '99Pop' : e.platform === 'PRIVATE' ? 'Particular' : 'InDrive'}
                            </p>
                            {e.earningType === 'REFERRAL' && (
                              <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded-md bg-purple-950 text-purple-300 border border-purple-800">
                                🎁 Indicação
                              </span>
                            )}
                            {e.earningType === 'BONUS' && (
                              <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded-md bg-amber-950 text-amber-300 border border-amber-800">
                                🏆 Bônus
                              </span>
                            )}
                            {driver && (
                              <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded-md border bg-slate-800 text-emerald-300 border-slate-700">
                                👤 {driver}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400 flex flex-wrap items-center gap-1.5 mt-0.5">
                            {e.earningType === 'REFERRAL' || e.earningType === 'BONUS' ? (
                              <span className="text-slate-300 italic">{e.notes || `Bônus ${e.platform}`}</span>
                            ) : (
                              <span>{e.totalTrips} corridas • {e.rideDistanceKm} km</span>
                            )}
                            {e.startTime && e.endTime && (
                              <span className="text-[10px] bg-slate-800 text-emerald-400 font-mono px-1.5 py-0.2 rounded border border-slate-700">
                                ⏰ {e.startTime} - {e.endTime}{' '}
                                {getEffectiveWorkedHours(e) > 0 ? `(${formatWorkedHoursHm(getEffectiveWorkedHours(e))})` : ''}
                              </span>
                            )}
                            {!e.startTime && getEffectiveWorkedHours(e) > 0 && (
                              <span className="text-[10px] bg-slate-800 text-emerald-400 font-mono px-1.5 py-0.2 rounded border border-slate-700">
                                ⏱️ {formatWorkedHoursHm(getEffectiveWorkedHours(e))} trab.
                              </span>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 border-t border-slate-800/70 pt-2 sm:border-t-0 sm:pt-0">
                        <div className="text-left sm:text-right">
                          <p className="text-sm font-extrabold text-driver-profit">
                            R$ {total.toFixed(2)}
                          </p>
                          <p className="text-[10px] text-emerald-400 font-mono">
                            {new Date(e.recordedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>

                        {/* Botões de Ação para o Lançamento (Editar e Apagar) */}
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => onEditEarningClick && onEditEarningClick(e)}
                            className="bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-700/60 text-emerald-300 font-extrabold text-[11px] px-2.5 py-1.5 rounded-xl flex items-center gap-1 transition-all active:scale-95 shadow-sm"
                            title="Editar este lançamento"
                          >
                            <Pencil className="w-3.5 h-3.5 stroke-[2.5]" />
                            Editar
                          </button>

                          <button
                            onClick={() => {
                              const val = (e.grossAmount + e.tipsAmount).toFixed(2);
                              if (window.confirm(`⚠️ CONFIRMAÇÃO DE EXCLUSÃO\n\nTem certeza que deseja apagar este lançamento de corrida de R$ ${val} (${e.platform}) do motorista ${driver}?\n\nEsta ação não poderá ser desfeita.`)) {
                                onDeleteEarning(e.id);
                              }
                            }}
                            className="p-2 text-slate-500 hover:text-rose-400 hover:bg-rose-950/40 rounded-xl transition-colors"
                            title="Apagar este lançamento"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })
        )}
      </div>

      {/* Modal Lançar Ganhos por Bloco */}
      {showAddModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddModal(false);
          }}
          className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-2 sm:p-4 cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-pma-card border border-white/10 rounded-3xl p-4 sm:p-6 w-full max-w-md shadow-2xl relative cursor-default text-left max-h-[92dvh] sm:max-h-[88dvh] flex flex-col"
          >
            {/* Cabeçalho Fixo */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 shrink-0">
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold shrink-0">
                  <DollarSign className="w-5 h-5 sm:w-6 sm:h-6 text-driver-profit" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base text-white">Lançar Ganhos do Bloco / App</h3>
                  <p className="text-[11px] sm:text-xs text-slate-400">Insira o faturamento bruto das corridas</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-2 text-slate-400 hover:text-white rounded-full bg-slate-900 border border-slate-800 transition-colors"
                title="Fechar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Formulário com Corpo Rolável e Rodapé Fixo */}
            <form onSubmit={handleAddEarningSubmit} className="flex flex-col flex-1 min-h-0">
              <div className="flex-1 overflow-y-auto overscroll-contain pr-1 py-3 space-y-3">
                <div>
                  <label className="text-xs text-slate-400 font-semibold block mb-1 flex items-center gap-1">
                    <User className="w-3.5 h-3.5 text-emerald-400" /> Motorista Responsável
                  </label>
                  <select
                    value={driverName}
                    onChange={(e) => setDriverName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-2xl px-4 py-2.5 text-xs text-emerald-400 font-bold outline-none focus:border-emerald-500"
                  >
                    {drivers.map((d) => (
                      <option key={d.id} value={d.name}>
                        👤 {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Seletor de Tipo de Receita / Ganho */}
                <div className="space-y-1.5">
                  <label className="text-xs text-slate-400 font-semibold block">Tipo de Ganho / Receita</label>
                  <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-900 rounded-2xl border border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setEarningType('RIDE');
                        if (rideDistanceKm === '0') setRideDistanceKm('70');
                        if (totalTrips === '0') setTotalTrips('18');
                      }}
                      className={`py-2 px-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 ${
                        earningType === 'RIDE'
                          ? 'bg-emerald-500 text-black shadow-md font-extrabold'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Car className="w-3.5 h-3.5" />
                      <span>Corridas</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEarningType('REFERRAL');
                        setRideDistanceKm('0');
                        setTotalTrips('0');
                      }}
                      className={`py-2 px-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 ${
                        earningType === 'REFERRAL'
                          ? 'bg-purple-600 text-white shadow-md font-extrabold'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Gift className="w-3.5 h-3.5" />
                      <span>Indicação</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEarningType('BONUS');
                        setRideDistanceKm('0');
                        setTotalTrips('0');
                      }}
                      className={`py-2 px-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 ${
                        earningType === 'BONUS'
                          ? 'bg-amber-500 text-black shadow-md font-extrabold'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Trophy className="w-3.5 h-3.5" />
                      <span>Bônus</span>
                    </button>
                  </div>
                </div>

                {/* Banner Informativo de Indicação */}
                {earningType === 'REFERRAL' && (
                  <div className="p-3 bg-purple-950/60 border border-purple-800/80 rounded-2xl flex items-start gap-2.5 text-xs text-purple-200">
                    <Gift className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-purple-300">Receita por Indicação (Uber / 99)</p>
                      <p className="text-[11px] text-purple-200/80">
                        Bônus por indicação de novo motorista ou passageiro. Entra no seu lucro e caixas sem rodar km.
                      </p>
                    </div>
                  </div>
                )}

                {/* Banner Informativo de Bônus / Missão */}
                {earningType === 'BONUS' && (
                  <div className="p-3 bg-amber-950/60 border border-amber-800/80 rounded-2xl flex items-start gap-2.5 text-xs text-amber-200">
                    <Trophy className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-amber-300">Missão / Desafio / Bônus Extra</p>
                      <p className="text-[11px] text-amber-200/80">
                        Recompensa especial ou incentivo de aplicativo adicionado diretamente ao faturamento.
                      </p>
                    </div>
                  </div>
                )}

                <div>
                  <label className="text-xs text-slate-400 font-semibold block mb-1 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-emerald-400" /> Data do Lançamento
                  </label>
                  <input
                    type="date"
                    value={recordedDate}
                    onChange={(e) => setRecordedDate(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-2xl px-4 py-2.5 text-xs text-emerald-400 font-bold outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="text-xs text-slate-400 font-semibold block mb-1">Aplicativo / Plataforma</label>
                  <select
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value as PlatformType)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-2xl px-4 py-3 text-sm text-white font-bold outline-none"
                  >
                    <option value="UBER">Uber</option>
                    <option value="NINETY_NINE">99Pop</option>
                    <option value="INDRIVE">InDrive</option>
                    <option value="PRIVATE">Corrida Particular</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs text-slate-400 font-semibold block mb-1">
                    {earningType === 'REFERRAL'
                      ? 'Valor da Indicação Recebida (R$)'
                      : earningType === 'BONUS'
                      ? 'Valor do Bônus / Missão (R$)'
                      : 'Valor Bruto Faturado (R$)'}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={grossAmount}
                    onChange={(e) => setGrossAmount(e.target.value)}
                    placeholder={earningType === 'REFERRAL' ? 'ex: 500.00' : 'ex: 180.00'}
                    required
                    className="w-full bg-slate-900 border border-slate-800 rounded-2xl px-4 py-3 text-sm text-white font-mono focus:border-emerald-500 outline-none"
                  />
                </div>

                {/* Descrição / Observação para Indicação e Bônus */}
                {earningType !== 'RIDE' && (
                  <div>
                    <label className="text-xs text-slate-400 font-semibold block mb-1">
                      {earningType === 'REFERRAL' ? 'Nome do Indicado / Detalhes' : 'Descrição da Missão / Bônus'}
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={earningType === 'REFERRAL' ? 'ex: Indicação do amigo João (Uber)' : 'ex: Missão 20 corridas 99'}
                      className="w-full bg-slate-900 border border-slate-800 rounded-2xl px-4 py-3 text-xs text-white outline-none focus:border-emerald-500"
                    />
                  </div>
                )}

                {earningType === 'RIDE' && (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs text-slate-400 font-semibold block mb-1">Nº de Corridas</label>
                        <input
                          type="number"
                          value={totalTrips}
                          onChange={(e) => setTotalTrips(e.target.value)}
                          placeholder="ex: 18"
                          className="w-full bg-slate-900 border border-slate-800 rounded-2xl px-4 py-3 text-sm text-white font-mono focus:border-emerald-500 outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-slate-400 font-semibold block mb-1">Gorjetas (R$)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={tipsAmount}
                          onChange={(e) => setTipsAmount(e.target.value)}
                          placeholder="ex: 10.00"
                          className="w-full bg-slate-900 border border-slate-800 rounded-2xl px-4 py-3 text-sm text-white font-mono focus:border-emerald-500 outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-xs text-slate-400 font-semibold block mb-1">Quilometragem Percorrida (km)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={rideDistanceKm}
                        onChange={(e) => setRideDistanceKm(e.target.value)}
                        placeholder="ex: 70.5"
                        className="w-full bg-slate-900 border border-slate-800 rounded-2xl px-4 py-3 text-sm text-white font-mono focus:border-emerald-500 outline-none"
                      />
                    </div>

                    {/* Horários e Horas Trabalhadas (Opcionais) */}
                    <div className="bg-slate-900/80 border border-emerald-500/40 rounded-2xl p-3.5 space-y-2.5 shadow-inner">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white flex items-center gap-1.5">
                          <Clock className="w-4 h-4 text-emerald-400" />
                          Horas Trabalhadas {driverName || currentDriverName ? `(${driverName || currentDriverName})` : ''}
                        </span>
                        <span className="text-[10px] bg-emerald-950 text-emerald-300 font-semibold px-2 py-0.5 rounded-full border border-emerald-800">
                          Opcional
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] text-slate-300 font-semibold block mb-1">Horário Inicial</label>
                          <input
                            type="time"
                            value={startTime}
                            onChange={(e) => handleStartTimeChange(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono outline-none focus:border-emerald-500"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-300 font-semibold block mb-1">Horário Final</label>
                          <input
                            type="time"
                            value={endTime}
                            onChange={(e) => handleEndTimeChange(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono outline-none focus:border-emerald-500"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] text-slate-300 font-semibold">
                            Tempo Trabalhado no App (Horas + Minutos exatos)
                          </label>
                          {(Number(workedHoursInt) > 0 || Number(workedMinutesInt) > 0) && (
                            <span className="text-[10px] bg-emerald-950/90 text-emerald-400 font-mono font-bold px-2 py-0.5 rounded-lg border border-emerald-700/60">
                              ⏱️ {Number(workedHoursInt) || 0}h {String(Math.min(59, Number(workedMinutesInt) || 0)).padStart(2, '0')}m
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div className="relative">
                            <input
                              type="text"
                              inputMode="decimal"
                              value={workedHoursInt}
                              onChange={(e) => handleHoursInputChange(e.target.value)}
                              placeholder="ex: 6 (ou 6,24)"
                              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-3 pr-12 py-2.5 text-sm text-white font-mono font-bold focus:border-emerald-500 outline-none"
                            />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-extrabold text-emerald-400 pointer-events-none">
                              HORAS
                            </span>
                          </div>

                          <div className="relative">
                            <input
                              type="number"
                              min="0"
                              max="59"
                              step="1"
                              value={workedMinutesInt}
                              onChange={(e) => {
                                const val = e.target.value;
                                if (val === '') {
                                  setWorkedMinutesInt('');
                                  return;
                                }
                                const num = Math.min(59, Math.max(0, parseInt(val, 10) || 0));
                                setWorkedMinutesInt(String(num));
                              }}
                              placeholder="ex: 24"
                              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-3 pr-10 py-2.5 text-sm text-white font-mono font-bold focus:border-emerald-500 outline-none"
                            />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-extrabold text-emerald-400 pointer-events-none">
                              MIN
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1 pt-0.5">
                          <span className="text-[9px] text-slate-400 mr-1">Minutos rápidos:</span>
                          {[0, 15, 20, 24, 30, 40, 45, 50].map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => setWorkedMinutesInt(String(m))}
                              className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md border transition-colors ${
                                Number(workedMinutesInt) === m && workedMinutesInt !== ''
                                  ? 'bg-emerald-500 text-black border-emerald-400'
                                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-emerald-500/60'
                              }`}
                            >
                              {String(m).padStart(2, '0')}m
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Rodapé Fixo */}
              <div className="flex gap-2 pt-3 border-t border-slate-800/80 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 bg-slate-900 hover:bg-slate-800 text-slate-300 font-bold py-3 sm:py-3.5 rounded-2xl text-xs sm:text-sm active:scale-95 transition-all"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold py-3 sm:py-3.5 rounded-2xl text-xs sm:text-sm shadow-lg shadow-emerald-500/20 active:scale-95 transition-all"
                >
                  Salvar Faturamento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
