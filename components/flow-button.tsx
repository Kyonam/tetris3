'use client';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import React from 'react';

interface FlowButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  text: string;
  icon?: React.ReactNode;
}

export function FlowButton({ text, icon, className, ...props }: FlowButtonProps) {
  return (
    <button 
      className={cn(
        "group relative flex items-center justify-center gap-1 overflow-hidden rounded-[100px] border-[1.5px] border-slate-900 bg-white/20 backdrop-blur-md px-8 py-3 text-sm font-semibold text-slate-900 cursor-pointer transition-all duration-[600ms] ease-[cubic-bezier(0.23,1,0.32,1)] hover:rounded-[12px] active:scale-[0.95]",
        className
      )}
      {...props}
    >
      {/* Left icon replacement of arrow if provided, or default arrow */}
      <div className="absolute left-[-25%] z-[9] group-hover:left-4 transition-all duration-[800ms] ease-[cubic-bezier(0.34,1.56,0.64,1)]">
        <div className="text-slate-900 transition-colors duration-[800ms]">
          {icon || <ArrowRight className="w-4 h-4" />}
        </div>
      </div>

      {/* Text */}
      <span className="relative z-[1] -translate-x-3 group-hover:translate-x-3 transition-all duration-[800ms] ease-out truncate">
        {text}
      </span>

      {/* Circle Expansion */}
      <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 bg-white rounded-[50%] opacity-0 group-hover:w-[400px] group-hover:h-[400px] group-hover:opacity-100 transition-all duration-[800ms] ease-[cubic-bezier(0.19,1,0.22,1)]"></span>

      {/* Right arrow (fades out) */}
      <ArrowRight 
        className="absolute w-4 h-4 right-4 stroke-slate-900 fill-none z-[9] group-hover:right-[-25%] transition-all duration-[800ms] ease-[cubic-bezier(0.34,1.56,0.64,1)]" 
      />
    </button>
  );
}
