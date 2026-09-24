import React from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, Activity, Cpu, ShieldAlert, CheckCircle2 } from 'lucide-react';
import CardSwap, { Card } from '@/components/CardSwap';

export const Hero: React.FC = () => {
  return (
    <section className="relative w-full min-h-[100svh] overflow-hidden flex items-center bg-[#000000]">
      {/* Background with Dark Tech Spark Overlay */}
      <div 
        className="absolute inset-0"
        style={{
          backgroundImage: `
            radial-gradient(circle at 80% 30%, rgba(82, 168, 255, 0.12) 0%, transparent 50%),
            radial-gradient(circle at 15% 85%, rgba(98, 192, 115, 0.07) 0%, transparent 45%),
            linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)
          `,
          backgroundSize: '100% 100%, 100% 100%, 48px 48px, 48px 48px',
        }}
      />

      {/* Scrim Overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'linear-gradient(to top, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.45) 60%, rgba(0,0,0,0.15) 100%)',
        }}
        aria-hidden="true"
      />

      {/* 2-Column Responsive Grid */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 sm:px-14 pt-32 pb-20 w-full grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        
        {/* LEFT COLUMN: Headline, copy, CTAs, status pills (7 cols) */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.15 }}
          className="lg:col-span-7 flex flex-col justify-center"
        >
          {/* Small Mono Pill */}
          <div className="inline-flex items-center gap-2 px-3 py-1 mb-5 rounded-pill bg-[#141416] border border-white/[0.12] w-fit">
            <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
            <span className="font-mono text-[10.5px] text-neutral-400 uppercase tracking-widest">
              ECDM TOOL WEAR DETECTION // SUB-MICRON METROLOGY
            </span>
          </div>

          {/* Headline */}
          <h1 className="font-display font-medium text-white text-2xl sm:text-3xl md:text-4xl lg:text-[2.65rem] leading-[1.18] tracking-[-0.03em] mb-4 max-w-2xl">
            Detect and predict electrode tool wear in Electrochemical Discharge Machining.
          </h1>

          {/* Subtext */}
          <p className="text-xs sm:text-sm text-neutral-400 mb-7 font-normal leading-relaxed max-w-xl">
            Sub-micron optical wear detection measuring tip recession (&Delta;L), corner rounding (r<sub>c</sub>),
            and flank taper, with real-time Remaining Useful Life (RUL) estimation using machine learning (<span className="font-mono text-accent">R² = 0.935</span>).
          </p>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center gap-3 mb-7">
            <a
              href="#telemetry"
              className="btn-square text-xs sm:text-sm px-5 py-2.5 font-mono uppercase tracking-wider"
            >
              <span>Analyze Tool Image</span>
              <ArrowUpRight size={14} />
            </a>
            <a
              href="#wear-analytics"
              className="btn-ghost text-xs sm:text-sm px-4 py-2.5 font-mono text-xs uppercase tracking-wider"
            >
              <span>View Wear Curves</span>
            </a>
          </div>

          {/* Status Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="v-chip text-[10.5px] border border-white/[0.08] bg-[#0c0c0e]">
              <span className="v-chip-dot bg-amber-400" />
              <span>RAW METROLOGY CORE READY</span>
            </div>
            <div className="v-chip text-[10.5px] border border-white/[0.08] bg-[#0c0c0e]">
              <span className="v-chip-dot bg-[#52a8ff]" />
              <span>ALGORITHM: XGBOOST REGRESSOR</span>
            </div>
            <div className="v-chip text-[10.5px] border border-white/[0.08] bg-[#0c0c0e]">
              <span className="v-chip-dot bg-[#62c073]" />
              <span>SUB-MICRON RESOLUTION</span>
            </div>
          </div>
        </motion.div>

        {/* RIGHT COLUMN: Square Card Deck with Real Microscope Images (5 cols) */}
        <div className="lg:col-span-5 flex flex-col items-center lg:items-end justify-center">
          <div className="w-full max-w-[340px]">
            
            {/* Header clearly separated above the cards */}
            <a
              href="#dip-inspection"
              className="mb-6 flex items-center justify-between px-3.5 py-2 rounded-none bg-black/90 border border-white/[0.18] shadow-md hover:border-accent group transition-all duration-200 cursor-pointer w-full"
            >
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                <span className="font-mono text-[11px] text-white font-medium uppercase tracking-wider group-hover:text-accent transition-colors">
                  Metrology Classification
                </span>
              </div>
              <div className="flex items-center gap-1.5 font-mono text-[10px] text-accent font-medium">
                <span>INSPECT ENGINE</span>
                <ArrowUpRight size={12} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </div>
            </a>

            {/* Square Card Stack (width: 340, height: 340) */}
            <div className="relative w-full flex justify-center">
              <CardSwap
                width={340}
                height={340}
                cardDistance={0}
                verticalDistance={8}
                delay={4500}
                pauseOnHover={true}
              >
                {/* Card 1: Fresh Tool with Real Image */}
                <Card className="p-0 overflow-hidden bg-[#0c0c0e] border border-white/[0.22] shadow-2xl rounded-none">
                  <div className="relative h-full w-full flex flex-col justify-between p-6 bg-gradient-to-b from-white/[0.06] via-transparent to-black">
                    <div className="flex items-center justify-between border-b border-white/[0.1] pb-3">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" />
                        <span className="font-mono text-xs font-semibold text-white tracking-wider">
                          STAGE 01 // FRESH PIN
                        </span>
                      </div>
                      <div className="v-chip py-0.5 px-2 text-[10px] rounded-none">
                        <span className="v-chip-dot bg-success" />
                        <span>0.005mm</span>
                      </div>
                    </div>

                    {/* Real Microscope Image Container */}
                    <div className="my-auto py-2">
                      <div className="w-full h-36 bg-black/95 border border-white/[0.1] rounded-none flex items-center justify-center relative overflow-hidden">
                        <img 
                          src="/images/fresh_tool_electrode.png" 
                          alt="Fresh WC-Co electrode microscope capture"
                          className="w-full h-full object-contain p-2 filter contrast-125"
                        />
                        <div className="absolute bottom-1 right-2 font-mono text-[9px] text-white/50 bg-black/70 px-1">
                          SEM 200x
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/[0.1] font-mono text-[11px]">
                      <div>
                        <div className="text-muted text-[9px] uppercase">RUL</div>
                        <div className="text-success font-semibold">98.0%</div>
                      </div>
                      <div>
                        <div className="text-muted text-[9px] uppercase">SOLIDITY</div>
                        <div className="text-white">0.985</div>
                      </div>
                      <div>
                        <div className="text-muted text-[9px] uppercase">ACTION</div>
                        <div className="text-white/80">OPTIMAL</div>
                      </div>
                    </div>
                  </div>
                </Card>

                {/* Card 2: Normal Wear with Real Image */}
                <Card className="p-0 overflow-hidden bg-[#0c0c0e] border border-accent/40 shadow-2xl rounded-none">
                  <div className="relative h-full w-full flex flex-col justify-between p-6 bg-gradient-to-b from-accent/[0.08] via-transparent to-black">
                    <div className="flex items-center justify-between border-b border-white/[0.1] pb-3">
                      <div className="flex items-center gap-2">
                        <Activity className="w-4 h-4 text-accent flex-shrink-0" />
                        <span className="font-mono text-xs font-semibold text-white tracking-wider">
                          STAGE 02 // NORMAL WEAR
                        </span>
                      </div>
                      <div className="v-chip py-0.5 px-2 text-[10px] rounded-none">
                        <span className="v-chip-dot bg-accent" />
                        <span>0.078mm</span>
                      </div>
                    </div>

                    {/* Real Microscope Image Container */}
                    <div className="my-auto py-2">
                      <div className="w-full h-36 bg-black/95 border border-white/[0.1] rounded-none flex items-center justify-center relative overflow-hidden">
                        <img 
                          src="/images/normal_wear_electrode.png" 
                          alt="Normal steady wear electrode microscope scan"
                          className="w-full h-full object-contain p-2 filter contrast-125"
                        />
                        <div className="absolute bottom-1 right-2 font-mono text-[9px] text-accent/70 bg-black/70 px-1">
                          STEADY GAP
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/[0.1] font-mono text-[11px]">
                      <div>
                        <div className="text-muted text-[9px] uppercase">RUL</div>
                        <div className="text-accent font-semibold">68.8%</div>
                      </div>
                      <div>
                        <div className="text-muted text-[9px] uppercase">DENSITY</div>
                        <div className="text-white">14.2%</div>
                      </div>
                      <div>
                        <div className="text-muted text-[9px] uppercase">STATE</div>
                        <div className="text-white/80">STEADY</div>
                      </div>
                    </div>
                  </div>
                </Card>

                {/* Card 3: Accelerated Wear with Thermal Image */}
                <Card className="p-0 overflow-hidden bg-[#0c0c0e] border border-[#f59e0b]/40 shadow-2xl rounded-none">
                  <div className="relative h-full w-full flex flex-col justify-between p-6 bg-gradient-to-b from-[#f59e0b]/[0.08] via-transparent to-black">
                    <div className="flex items-center justify-between border-b border-white/[0.1] pb-3">
                      <div className="flex items-center gap-2">
                        <Cpu className="w-4 h-4 text-[#f59e0b] flex-shrink-0" />
                        <span className="font-mono text-xs font-semibold text-white tracking-wider">
                          STAGE 03 // THERMAL JET
                        </span>
                      </div>
                      <div className="v-chip py-0.5 px-2 text-[10px] rounded-none">
                        <span className="v-chip-dot bg-[#f59e0b]" />
                        <span>0.185mm</span>
                      </div>
                    </div>

                    {/* Thermal Pitting Filtered Scan */}
                    <div className="my-auto py-2">
                      <div className="w-full h-36 bg-black/95 border border-white/[0.1] rounded-none flex items-center justify-center relative overflow-hidden">
                        <img 
                          src="/images/normal_wear_electrode.png" 
                          alt="Processed thermal wear scan"
                          className="w-full h-full object-contain p-2 filter hue-rotate-180 contrast-150 saturate-200"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-amber-500/20 via-transparent to-transparent pointer-events-none" />
                        <div className="absolute bottom-1 right-2 font-mono text-[9px] text-[#f59e0b] bg-black/70 px-1">
                          RA = 3.82 µm
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/[0.1] font-mono text-[11px]">
                      <div>
                        <div className="text-muted text-[9px] uppercase">RUL</div>
                        <div className="text-[#f59e0b] font-semibold">26.0%</div>
                      </div>
                      <div>
                        <div className="text-muted text-[9px] uppercase">ROUGHNESS</div>
                        <div className="text-white">3.82 µm</div>
                      </div>
                      <div>
                        <div className="text-muted text-[9px] uppercase">ACTION</div>
                        <div className="text-[#f59e0b]">REDRESS</div>
                      </div>
                    </div>
                  </div>
                </Card>

                {/* Card 4: Critical Wear with Real Fracture Image */}
                <Card className="p-0 overflow-hidden bg-[#0c0c0e] border border-red-500/50 shadow-2xl rounded-none">
                  <div className="relative h-full w-full flex flex-col justify-between p-6 bg-gradient-to-b from-red-950/30 via-transparent to-black">
                    <div className="flex items-center justify-between border-b border-red-500/30 pb-3">
                      <div className="flex items-center gap-2">
                        <ShieldAlert className="w-4 h-4 text-red-500 flex-shrink-0" />
                        <span className="font-mono text-xs font-semibold text-white tracking-wider">
                          STAGE 04 // CRITICAL TIP
                        </span>
                      </div>
                      <div className="v-chip py-0.5 px-2 text-[10px] bg-red-950/60 text-red-400 border border-red-500/40 rounded-none">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping mr-1" />
                        <span>0.284mm</span>
                      </div>
                    </div>

                    {/* Real Critical Fracture Scan */}
                    <div className="my-auto py-2">
                      <div className="w-full h-36 bg-black/95 border border-red-500/30 rounded-none flex items-center justify-center relative overflow-hidden">
                        <img 
                          src="/images/critical_wear_electrode.png" 
                          alt="Critical wear fractured electrode SEM scan"
                          className="w-full h-full object-contain p-2 filter contrast-125"
                        />
                        <div className="absolute bottom-1 right-2 font-mono text-[9px] text-red-400 bg-black/80 px-1 border border-red-500/40">
                          TIP FRACTURE
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-3 border-t border-red-500/30 font-mono text-[11px]">
                      <div>
                        <div className="text-muted text-[9px] uppercase">RUL</div>
                        <div className="text-red-400 font-semibold">0.0%</div>
                      </div>
                      <div>
                        <div className="text-muted text-[9px] uppercase">AREA LOSS</div>
                        <div className="text-red-400">34.1%</div>
                      </div>
                      <div>
                        <div className="text-muted text-[9px] uppercase">URGENT</div>
                        <div className="text-red-400 font-semibold">HALT</div>
                      </div>
                    </div>
                  </div>
                </Card>
              </CardSwap>
            </div>

          </div>
        </div>

      </div>
    </section>
  );
};

export default Hero;
