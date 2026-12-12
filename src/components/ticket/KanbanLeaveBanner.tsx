import { useState } from "react";
import { CalendarDays, ChevronDown, ChevronUp, UserCheck } from "lucide-react";

interface LeaveTodayItem {
  id: string;
  name: string;
}

interface LeaveWeekItem {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
}

interface KanbanLeaveBannerProps {
  onLeaveToday: LeaveTodayItem[];
  onLeaveThisWeek: LeaveWeekItem[];
}

function formatShortDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function KanbanLeaveBanner({
  onLeaveToday,
  onLeaveThisWeek,
}: KanbanLeaveBannerProps) {
  const [expanded, setExpanded] = useState(false);

  if (onLeaveToday.length === 0 && onLeaveThisWeek.length === 0) {
    return null;
  }

  return (
    <div className="px-8 pt-2.5">
      <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 px-3.5 py-2">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center flex-wrap gap-x-4 gap-y-1.5 min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                <UserCheck size={13} />
                Today ({onLeaveToday.length})
              </span>
              {!expanded &&
                onLeaveToday.slice(0, 3).map((item) => (
                  <span
                    key={item.id}
                    className="inline-flex items-center gap-1 pl-1 pr-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/10 text-amber-200 border border-amber-500/25">
                    <span className="w-3.5 h-3.5 rounded-full bg-amber-500/25 text-amber-300 text-[9px] font-bold flex items-center justify-center">
                      {getInitials(item.name)}
                    </span>
                    {item.name}
                  </span>
                ))}
              {!expanded && onLeaveToday.length > 3 && (
                <span className="text-[11px] text-amber-400/80 font-medium">
                  +{onLeaveToday.length - 3} more
                </span>
              )}
            </div>

            <div className="h-3.5 w-px bg-slate-800 hidden sm:block" />

            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-indigo-400">
                <CalendarDays size={13} />
                This Week ({onLeaveThisWeek.length})
              </span>
              {!expanded &&
                onLeaveThisWeek.slice(0, 2).map((item) => {
                  const startLabel = formatShortDate(item.startDate);
                  const endLabel = formatShortDate(item.endDate);
                  const rangeLabel =
                    startLabel === endLabel
                      ? startLabel
                      : `${startLabel} – ${endLabel}`;
                  return (
                    <span
                      key={item.id}
                      className="inline-flex items-center gap-1 pl-1 pr-2 py-0.5 rounded-full text-[11px] font-medium bg-indigo-500/10 text-indigo-200 border border-indigo-500/25">
                      <span className="w-3.5 h-3.5 rounded-full bg-indigo-500/25 text-indigo-300 text-[9px] font-bold flex items-center justify-center">
                        {getInitials(item.name)}
                      </span>
                      <span>{item.name}</span>
                      <span className="text-[10px] text-indigo-300/70">
                        {rangeLabel}
                      </span>
                    </span>
                  );
                })}
              {!expanded && onLeaveThisWeek.length > 2 && (
                <span className="text-[11px] text-indigo-400/80 font-medium">
                  +{onLeaveThisWeek.length - 2} more
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="shrink-0 inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-slate-200 px-2 py-1 rounded-lg hover:bg-slate-800/60 transition-colors">
            {expanded ? (
              <>
                Hide <ChevronUp size={13} />
              </>
            ) : (
              <>
                All <ChevronDown size={13} />
              </>
            )}
          </button>
        </div>

        {expanded && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2.5 pt-2.5 border-t border-slate-800/80">
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                On Leave Today ({onLeaveToday.length})
              </span>
              <div className="flex flex-wrap gap-1.5">
                {onLeaveToday.length === 0 ? (
                  <span className="text-xs text-slate-500">
                    No one on leave today
                  </span>
                ) : (
                  onLeaveToday.map((item) => (
                    <span
                      key={item.id}
                      className="inline-flex items-center gap-1.5 pl-1 pr-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-500/10 text-amber-200 border border-amber-500/25">
                      <span className="w-4 h-4 rounded-full bg-amber-500/25 text-amber-300 text-[10px] font-bold flex items-center justify-center">
                        {getInitials(item.name)}
                      </span>
                      {item.name}
                    </span>
                  ))
                )}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-400">
                Upcoming This Week ({onLeaveThisWeek.length})
              </span>
              <div className="flex flex-wrap gap-1.5">
                {onLeaveThisWeek.length === 0 ? (
                  <span className="text-xs text-slate-500">None scheduled</span>
                ) : (
                  onLeaveThisWeek.map((item) => {
                    const startLabel = formatShortDate(item.startDate);
                    const endLabel = formatShortDate(item.endDate);
                    const rangeLabel =
                      startLabel === endLabel
                        ? startLabel
                        : `${startLabel} – ${endLabel}`;
                    return (
                      <span
                        key={item.id}
                        className="inline-flex items-center gap-1.5 pl-1 pr-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-500/10 text-indigo-200 border border-indigo-500/25">
                        <span className="w-4 h-4 rounded-full bg-indigo-500/25 text-indigo-300 text-[10px] font-bold flex items-center justify-center">
                          {getInitials(item.name)}
                        </span>
                        <span>{item.name}</span>
                        <span className="text-[11px] text-indigo-300/70">
                          {rangeLabel}
                        </span>
                      </span>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
