import React from 'react';
import { Bus, Phone, Users } from 'lucide-react';
import { TransportRoute } from '../types';

interface TransportModuleProps {
  transport: TransportRoute[];
  darkMode: boolean;
}

export const TransportModule: React.FC<TransportModuleProps> = ({ transport, darkMode }) => {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">School Bus Routes</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Active bus routes, vehicle plate numbers, driver contacts, and seat occupancy
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {transport.map((route) => {
          const pct = Math.round((route.assignedStudentsCount / Math.max(1, route.capacity)) * 100);
          return (
            <div
              key={route.id}
              className={`rounded-2xl border p-5 space-y-3 ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-base">{route.routeName}</h3>
                  <div className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                    Bus: {route.busNumber}
                  </div>
                </div>
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 flex items-center justify-center">
                  <Bus className="w-4 h-4" />
                </div>
              </div>

              <div className="text-xs space-y-1 text-slate-600 dark:text-slate-300">
                <div className="flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-slate-400" />
                  Driver: <strong>{route.driverName}</strong>
                </div>
                <div className="flex items-center gap-1.5 tabular-nums">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  {route.driverPhone}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs tabular-nums">
                  <span className="text-slate-500">Seats Filled</span>
                  <span className="font-semibold">
                    {route.assignedStudentsCount} / {route.capacity} ({pct}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
