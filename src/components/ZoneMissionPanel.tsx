import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  HelpCircle,
  Lock,
  Play,
  TerminalSquare,
  Unlock,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  getRoomTotalXp,
  getRoomsForPath,
  type RoomPathId,
} from '../data/roomsData';
import type { TrainingZoneConfig } from '../data/trainingWorldData';

interface ZoneMissionPanelProps {
  zone: TrainingZoneConfig;
  isUnlocked: boolean;
  isDrillCompleted: boolean;
  getRoomProgress: (roomId: string) => {
    doneTasks: number;
    totalTasks: number;
    percent: number;
    completed: boolean;
  };
  onBackToOverview: () => void;
  onStartMission: (roomSlug: string) => void;
  onCompleteDrill: (zoneId: RoomPathId) => void;
  onUnlockEarly: (zoneId: RoomPathId) => void;
}

export function ZoneMissionPanel({
  zone,
  isUnlocked,
  isDrillCompleted,
  getRoomProgress,
  onBackToOverview,
  onStartMission,
  onCompleteDrill,
  onUnlockEarly,
}: ZoneMissionPanelProps) {
  const rooms = getRoomsForPath(zone.id);
  const completedCount = rooms.filter((r) => getRoomProgress(r.id).completed).length;
  const zonePercent = rooms.length > 0 ? Math.round((completedCount / rooms.length) * 100) : 0;

  const [drillInput, setDrillInput] = useState('');
  const [drillFeedback, setDrillFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [showHint, setShowHint] = useState(false);
  const [shellHistory, setShellHistory] = useState<Array<{ cmd: string; out: string[] }>>([]);
  const [shellInput, setShellInput] = useState('');

  // Reset transient inputs when switching zones
  useEffect(() => {
    setDrillInput('');
    setDrillFeedback(isDrillCompleted ? 'correct' : 'idle');
    setShowHint(false);
    setShellHistory([]);
    setShellInput('');
  }, [zone.id, isDrillCompleted]);

  const checkAnswer = (raw: string) => {
    const candidate = raw.trim().toLowerCase();
    if (!candidate) return;
    const isMatch = zone.drill.acceptedAnswers.some((ans) => ans.toLowerCase() === candidate);
    if (isMatch) {
      setDrillFeedback('correct');
      if (!isDrillCompleted) {
        onCompleteDrill(zone.id);
      }
    } else {
      setDrillFeedback('wrong');
    }
  };

  const handleDrillFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    checkAnswer(drillInput);
  };

  const runShellCommand = (rawCmd: string) => {
    const cmd = rawCmd.trim().toLowerCase();
    if (!cmd) return;
    const responses = zone.drill.commandResponses ?? {};
    const out =
      responses[cmd] ?? [
        `Unknown simulated command: "${cmd}".`,
        `Try: ${(zone.drill.quickCommands ?? []).join(', ')}`,
      ];
    setShellHistory((prev) => [...prev.slice(-3), { cmd, out }]);
    setShellInput('');
  };

  const handleShellSubmit = (e: FormEvent) => {
    e.preventDefault();
    runShellCommand(shellInput);
  };

  return (
    <div className="cyber-stage-in rounded-2xl border border-[#243d67] bg-[#081020]/94 p-5 sm:p-6 shadow-[0_28px_70px_-20px_rgba(0,0,0,0.85)]">
      {/* Zone Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#1b2e4d] pb-5">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToOverview}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#22395f] bg-[#0d1729] px-3 text-xs font-medium text-slate-300 hover:border-[#22d3ee]/60 hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>All Zones</span>
            </button>
            <span className={`font-mono text-xs font-semibold ${zone.accentTextClass}`}>
              {zone.code}
            </span>
          </div>

          <h2
            className="mt-3 text-2xl sm:text-3xl font-bold text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {zone.name}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-300 max-w-2xl">
            {zone.description}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
            {zone.topics.map((topic, idx) => (
              <span key={topic} className="inline-flex items-center gap-2">
                {idx > 0 && <span aria-hidden="true">·</span>}
                <span>{topic}</span>
              </span>
            ))}
          </div>
        </div>

        {/* Zone Progress Summary */}
        <div className="shrink-0 rounded-xl border border-[#1d3152] bg-[#0c1628] p-4 min-w-[210px]">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Zone Progress</span>
            <span className={`font-mono font-semibold tabular-nums ${zone.accentTextClass}`}>
              {zonePercent}%
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#070d18]">
            <div
              className="h-full rounded-full transition-all duration-500 ease-out"
              style={{
                width: `${zonePercent}%`,
                backgroundColor: zone.accentHex,
              }}
            />
          </div>
          <p className="mt-2 text-xs text-slate-300 tabular-nums">
            {completedCount} of {rooms.length} missions cleared
          </p>
        </div>
      </div>

      {/* LOCKED STATE */}
      {!isUnlocked ? (
        <div className="mt-6 rounded-2xl border border-amber-400/35 bg-[#101829] p-6 sm:p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-400/45 bg-amber-400/10 text-amber-300">
            <Lock className="h-7 w-7" />
          </div>
          <h3 className="mt-4 text-xl font-bold text-white">{zone.name} Is Locked</h3>
          <p className="mt-2 text-sm text-slate-300 max-w-md mx-auto">
            {zone.unlockRequirementLabel}. Complete missions in unlocked zones to earn XP, or unlock
            this zone now in open training mode.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onUnlockEarly(zone.id)}
              className="cyber-glow-btn-primary inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#22d3ee] to-sky-400 px-6 text-sm font-bold text-[#080e1b] cursor-pointer"
            >
              <Unlock className="h-4 w-4" />
              <span>Unlock Zone Now</span>
            </button>
            <button
              type="button"
              onClick={onBackToOverview}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#28426e] bg-[#0a1324] px-5 text-sm font-medium text-white hover:border-[#22d3ee]/60 cursor-pointer"
            >
              <span>Return to Command Hub</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Left: Room Mission Cards */}
          <div className="xl:col-span-7 space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">
                Available Missions ({rooms.length})
              </h3>
              <span className="text-xs text-slate-400">Click any card to launch full room</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {rooms.map((room) => {
                const prog = getRoomProgress(room.id);
                const roomXp = getRoomTotalXp(room);
                const statusLabel = prog.completed
                  ? 'Completed'
                  : prog.doneTasks > 0
                    ? 'In Progress'
                    : 'Ready';

                return (
                  <div
                    key={room.id}
                    className={`flex flex-col rounded-2xl border p-4 transition-all ${
                      prog.completed
                        ? 'border-emerald-400/45 bg-[#0b1925]'
                        : 'border-[#1d3152] bg-[#0d1628] hover:border-[#22d3ee]/55'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
                      <span className={`font-mono font-semibold ${zone.accentTextClass}`}>
                        {room.code}
                      </span>
                      <span
                        className={
                          prog.completed
                            ? 'font-semibold text-emerald-400'
                            : prog.doneTasks > 0
                              ? 'text-[#22d3ee]'
                              : 'text-slate-400'
                        }
                      >
                        {statusLabel}
                      </span>
                    </div>

                    <h4 className="mt-2 text-base font-bold text-white leading-snug">
                      {room.title}
                    </h4>
                    <p className="mt-1.5 flex-1 text-xs leading-relaxed text-slate-400 line-clamp-2">
                      {room.description}
                    </p>

                    <div className="mt-3 flex items-center gap-3 text-[11px] text-slate-300 tabular-nums">
                      <span>{room.difficulty}</span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3 text-slate-400" />
                        {room.estimatedMinutes}m
                      </span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span className="inline-flex items-center gap-1 text-[#22d3ee] font-semibold">
                        <Zap className="h-3 w-3" />
                        {roomXp} XP
                      </span>
                    </div>

                    {/* Slim progress indicator */}
                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#070d18]">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${prog.percent}%`,
                          backgroundColor: prog.completed ? '#34d399' : zone.accentHex,
                        }}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => onStartMission(room.slug)}
                      className={`mt-4 inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl text-xs font-bold tracking-wide transition-colors cursor-pointer ${
                        prog.completed
                          ? 'border border-emerald-400/40 bg-emerald-400/10 text-emerald-300 hover:bg-emerald-400/20'
                          : 'bg-[#22d3ee] text-[#080e1b] hover:bg-cyan-300'
                      }`}
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>
                        {prog.completed
                          ? 'REPLAY MISSION'
                          : prog.doneTasks > 0
                            ? 'CONTINUE MISSION'
                            : 'START MISSION'}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Interactive Quick Zone Drill */}
          <div className="xl:col-span-5">
            <div className={`rounded-2xl border ${zone.accentBorderClass} bg-[#0a1324] p-5 h-full flex flex-col`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className={`text-xs font-semibold ${zone.accentTextClass}`}>
                    Zone Quick Drill · Safe Simulation
                  </p>
                  <h3 className="mt-1 text-lg font-bold text-white">{zone.drill.title}</h3>
                </div>
                <span
                  className={`font-mono text-xs font-bold tabular-nums ${
                    isDrillCompleted ? 'text-emerald-400' : 'text-[#22d3ee]'
                  }`}
                >
                  {isDrillCompleted ? 'CLEARED' : `+${zone.drill.xpReward} XP`}
                </span>
              </div>

              <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-slate-300">
                {zone.drill.prompt}
              </p>

              {/* Simulated Artifact / Terminal */}
              <div className="mt-4 overflow-hidden rounded-xl border border-[#1d3152] bg-[#050b16]">
                <div className="flex items-center justify-between border-b border-[#162742] bg-[#0c1628] px-3.5 py-2 text-[11px] font-mono text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <TerminalSquare className={`h-3.5 w-3.5 ${zone.accentTextClass}`} />
                    {zone.drill.artifactLabel}
                  </span>
                </div>
                <div className="p-3.5 font-mono text-[11px] sm:text-xs text-slate-200 space-y-1 overflow-x-auto">
                  {zone.drill.artifactLines.map((line, i) => (
                    <p key={i} className="whitespace-pre text-slate-300">
                      {line}
                    </p>
                  ))}

                  {zone.drill.mode === 'terminal' &&
                    shellHistory.map((entry, idx) => (
                      <div key={`${entry.cmd}-${idx}`} className="pt-2 border-t border-[#122038]">
                        <p className="text-[#22d3ee]">$ {entry.cmd}</p>
                        {entry.out.map((o, oi) => (
                          <p key={oi} className="pl-2 text-emerald-300">
                            {o}
                          </p>
                        ))}
                      </div>
                    ))}
                </div>

                {zone.drill.mode === 'terminal' && (
                  <>
                    <div className="flex flex-wrap gap-1.5 border-t border-[#162742] bg-[#091224] px-3 py-2">
                      {(zone.drill.quickCommands ?? []).map((cmd) => (
                        <button
                          key={cmd}
                          type="button"
                          onClick={() => runShellCommand(cmd)}
                          className="rounded-md border border-[#22395f] bg-[#0e192d] px-2 py-1 font-mono text-[10px] text-slate-200 hover:border-[#22d3ee] hover:text-[#22d3ee] cursor-pointer"
                        >
                          {cmd}
                        </button>
                      ))}
                    </div>
                    <form
                      onSubmit={handleShellSubmit}
                      className="flex items-center gap-2 border-t border-[#162742] px-3 py-2"
                    >
                      <span className="font-mono text-xs text-emerald-400">$</span>
                      <input
                        type="text"
                        value={shellInput}
                        onChange={(e) => setShellInput(e.target.value)}
                        placeholder="Type simulated command"
                        aria-label="Simulated Linux drill terminal input"
                        className="flex-1 bg-transparent font-mono text-xs text-white placeholder:text-slate-500 focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="text-xs font-semibold text-[#22d3ee] hover:text-cyan-200 cursor-pointer"
                      >
                        Run
                      </button>
                    </form>
                  </>
                )}
              </div>

              {/* Answer Controls */}
              {zone.drill.mode === 'choice' && zone.drill.choices ? (
                <div className="mt-4 grid grid-cols-2 gap-2">
                  {zone.drill.choices.map((choice) => (
                    <button
                      key={choice}
                      type="button"
                      onClick={() => checkAnswer(choice)}
                      className="min-h-[42px] rounded-xl border border-[#233b63] bg-[#0d1729] px-3 font-mono text-xs font-semibold text-white hover:border-[#22d3ee] hover:text-[#22d3ee] transition-colors cursor-pointer"
                    >
                      {choice}
                    </button>
                  ))}
                </div>
              ) : (
                <form onSubmit={handleDrillFormSubmit} className="mt-4 flex gap-2">
                  <input
                    type="text"
                    value={drillInput}
                    onChange={(e) => {
                      setDrillInput(e.target.value);
                      if (drillFeedback === 'wrong') setDrillFeedback('idle');
                    }}
                    placeholder="Enter answer..."
                    aria-label="Zone drill answer input"
                    className="flex-1 min-h-[42px] rounded-xl border border-[#233b63] bg-[#050b16] px-3.5 font-mono text-xs text-white placeholder:text-slate-500 focus:border-[#22d3ee] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="min-h-[42px] rounded-xl bg-[#22d3ee] px-4 text-xs font-bold text-[#080e1b] hover:bg-cyan-300 cursor-pointer"
                  >
                    Verify
                  </button>
                </form>
              )}

              {/* Feedback */}
              {drillFeedback === 'correct' && (
                <div className="mt-4 rounded-xl border border-emerald-400/40 bg-emerald-400/10 p-3 text-xs text-emerald-200 space-y-1">
                  <p className="flex items-center gap-1.5 font-semibold text-emerald-300">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{zone.drill.successMessage}</span>
                  </p>
                  <p className="text-slate-200 leading-relaxed">{zone.drill.explanation}</p>
                </div>
              )}

              {drillFeedback === 'wrong' && (
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-400/10 p-3 text-xs text-rose-300">
                  <XCircle className="h-4 w-4 shrink-0" />
                  <span>Not quite yet — check the simulated output or view the hint.</span>
                </div>
              )}

              {/* Hint toggle */}
              <div className="mt-auto pt-4 flex items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setShowHint((h) => !h)}
                  className="inline-flex items-center gap-1.5 text-slate-400 hover:text-[#22d3ee] transition-colors cursor-pointer"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  <span>{showHint ? 'Hide Hint' : 'Need a hint?'}</span>
                </button>
                {rooms[0] && (
                  <button
                    type="button"
                    onClick={() => onStartMission(rooms[0].slug)}
                    className={`inline-flex items-center gap-1 font-semibold ${zone.accentTextClass} hover:text-white cursor-pointer`}
                  >
                    <span>Open First Room</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {showHint && (
                <p className="mt-2 rounded-lg border border-[#1d3152] bg-[#0d1729] px-3 py-2 text-xs text-slate-300">
                  Hint: {zone.drill.hint}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
