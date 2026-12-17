import React from 'react';
import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 text-slate-500">
      <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
      <span className="mt-2.5 text-sm">{label}</span>
    </div>
  );
}
