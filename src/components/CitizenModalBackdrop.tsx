import React from 'react';

interface CitizenModalBackdropProps {
  children: React.ReactNode;
}

export const CitizenModalBackdrop: React.FC<CitizenModalBackdropProps> = ({ children }) => (
  <div className="relative min-h-[calc(100vh-140px)] bg-[#eef1f6] dark:bg-slate-950 text-[#0f1d34] dark:text-slate-100 py-8 px-4 sm:px-6 lg:px-12">
    <div
      aria-hidden="true"
      data-testid="home2-modal-backdrop"
      className="pointer-events-none select-none mx-auto max-w-[1240px] space-y-5 opacity-60 blur-[1px]"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 h-52 rounded-[20px] bg-gradient-to-br from-[#dce7f7] via-[#e8effa] to-[#cfe0f5] dark:from-slate-900 dark:to-slate-800 border border-[#dfe5ee] dark:border-slate-800 p-6 flex flex-col justify-between">
          <div className="h-4 w-32 rounded-full bg-[#2c5ead]/20" />
          <div className="space-y-2">
            <div className="h-7 w-72 max-w-full rounded-lg bg-[#0f1d34]/15 dark:bg-white/10" />
            <div className="h-4 w-96 max-w-full rounded-md bg-[#3e4b62]/15 dark:bg-white/5" />
          </div>
          <div className="flex gap-3">
            <div className="h-10 w-36 rounded-lg bg-[#2c5ead]/30" />
            <div className="h-10 w-28 rounded-lg border border-[#2c5ead]/25 bg-white/60 dark:bg-slate-900/50" />
          </div>
        </div>
        <div className="lg:col-span-4 h-52 rounded-[20px] bg-white dark:bg-slate-900 border border-[#dfe5ee] dark:border-slate-800 p-6 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="h-5 w-44 rounded-md bg-[#0f1d34]/15 dark:bg-white/10" />
            <div className="h-3.5 w-56 max-w-full rounded bg-[#5d697e]/15" />
          </div>
          <div className="h-11 w-full rounded-xl border border-[#cfd8e6] dark:border-slate-700 bg-[#f8fafd] dark:bg-slate-800/60" />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="h-44 rounded-[20px] bg-white dark:bg-slate-900 border border-[#dfe5ee] dark:border-slate-800 p-6" />
        <div className="h-44 rounded-[20px] bg-white dark:bg-slate-900 border border-[#dfe5ee] dark:border-slate-800 p-6" />
        <div className="h-44 rounded-[20px] bg-[#cce4eb]/70 dark:bg-slate-900 border border-[#dfe5ee] dark:border-slate-800 p-6" />
      </div>
    </div>
    {children}
  </div>
);
