import React from 'react';

interface MetricItem {
  value: string;
  unit: string;
  description: string;
}

const METRICS: MetricItem[] = [
  {
    value: '0.0179',
    unit: 'mm',
    description: 'Average tool wear prediction error (XGBoost)',
  },
  {
    value: '0.935',
    unit: 'R²',
    description: 'Correlation on tool wear prediction',
  },
  {
    value: '91.8',
    unit: '%',
    description: 'Tool wear stage classification accuracy',
  },
  {
    value: '< 25',
    unit: 'ms',
    description: 'Real-time image processing speed per photo',
  },
];

export default function MetricsGrid() {
  return (
    <section id="metrics" className="py-12 px-6 sm:px-10 max-w-7xl mx-auto">
      <div className="text-center mb-12">
        <p className="font-mono text-xs text-neutral-400 uppercase tracking-widest mb-2.5">
          MODEL PERFORMANCE &amp; ACCURACY
        </p>
        <h2 className="headline-fluid text-white">
          Tested and verified machine learning performance
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {METRICS.map((metric, index) => (
          <div
            key={metric.description}
            className={`relative border border-white/[0.12] p-7 lg:p-8 -m-px bg-[#09090b] ${
              index === 0 ? 'overflow-hidden' : ''
            }`}
          >
            {index === 0 && (
              <div
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 rounded-full bg-accent/10 blur-3xl pointer-events-none"
                aria-hidden="true"
              />
            )}
            <div className="relative z-10 text-left">
              <div className="flex items-baseline">
                <span className="font-mono text-3xl sm:text-[2.6rem] font-normal tracking-[-0.05em] leading-none text-white">
                  {metric.value}
                </span>
                <span className="font-mono text-sm text-accent ml-1.5 font-medium">
                  {metric.unit}
                </span>
              </div>
              <p className="font-mono text-xs text-neutral-400 mt-2.5 leading-relaxed">
                {metric.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
