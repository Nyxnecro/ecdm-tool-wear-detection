import React, { useState } from 'react';
import { LineChart, ShieldAlert } from 'lucide-react';
import ToolWearAnalytics from '@/components/ToolWearAnalytics';
import BentoGrid from '@/components/BentoGrid';
import { ProcessParams } from '@/types/analysis';

interface AnalyticsTabProps {
  params: ProcessParams;
  onParamsChange: (next: ProcessParams) => void;
}

type AnalyticsSubView = 'curves' | 'failure-matrix';

export const AnalyticsTab: React.FC<AnalyticsTabProps> = ({ params, onParamsChange }) => {
  const [subView, setSubView] = useState<AnalyticsSubView>('curves');

  return (
    <div className="py-6">
      <div className="px-6 sm:px-10 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/[0.08]">
          <div>
            <div className="font-mono text-[11px] text-accent uppercase tracking-widest mb-1">
              WEAR TRENDS &amp; MODEL INSIGHTS
            </div>
            <h2 className="font-display font-medium text-white text-2xl sm:text-3xl tracking-tight">
              Wear Curves, ML Benchmarks &amp; Failure Causes
            </h2>
          </div>

          <div className="inline-flex border border-white/[0.14] bg-[#09090b] p-1 gap-1 w-fit">
            <button
              type="button"
              onClick={() => setSubView('curves')}
              className={`px-3.5 py-2 font-mono text-xs uppercase tracking-wider flex items-center gap-2 transition-all ${
                subView === 'curves'
                  ? 'bg-white text-black font-semibold'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <LineChart className="w-3.5 h-3.5" />
              <span>Wear Curves &amp; Models</span>
            </button>
            <button
              type="button"
              onClick={() => setSubView('failure-matrix')}
              className={`px-3.5 py-2 font-mono text-xs uppercase tracking-wider flex items-center gap-2 transition-all ${
                subView === 'failure-matrix'
                  ? 'bg-white text-black font-semibold'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Stages &amp; Failure Causes</span>
            </button>
          </div>
        </div>
      </div>

      {subView === 'curves' ? (
        <ToolWearAnalytics params={params} onParamsChange={onParamsChange} />
      ) : (
        <BentoGrid />
      )}
    </div>
  );
};
