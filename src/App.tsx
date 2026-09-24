/**
 * App.tsx — ECDM Predictive Tool Wear & Maintenance Frontend
 * Time-based degradation curves, digital image metrology, and accurate ML models.
 */
import React, { useState } from 'react';
import Header from '@/components/Header';
import Hero from '@/components/Hero';
import LiveInspectionConsole from '@/components/LiveInspectionConsole';
import ReportMaker from '@/components/ReportMaker';
import ToolWearAnalytics from '@/components/ToolWearAnalytics';
import BentoGrid from '@/components/BentoGrid';
import MetricsGrid from '@/components/MetricsGrid';
import Footer from '@/components/Footer';
import { ActiveAnalysisData } from '@/types/analysis';

export default function App() {
  const [activeAnalysisData, setActiveAnalysisData] = useState<ActiveAnalysisData | undefined>(undefined);

  return (
    <div className="min-h-screen bg-bg text-white overflow-x-hidden">
      {/* Fixed header with scroll-aware background */}
      <Header />

      {/* Full-height hero with ECDM CardSwap integration */}
      <Hero />

      {/* Interactive live DIP inspection & parameter simulator */}
      <LiveInspectionConsole onAnalysisUpdate={setActiveAnalysisData} />

      {/* Student Project Report Maker: Automatically updates with uploaded image */}
      <ReportMaker analysisData={activeAnalysisData} />

      {/* Time-based wear progression curves, voltage correlation & ML models */}
      <ToolWearAnalytics />

      {/* Bento grid: wear stage matrix, failure clustering, recipe drift */}
      <BentoGrid />

      {/* Verified model performance metrics */}
      <MetricsGrid />

      {/* Footer with research specs and links */}
      <Footer />
    </div>
  );
}
