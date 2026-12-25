import { Loader2 } from 'lucide-react';

export default function PageLoader({ label = 'Loading data...' }) {
  return (
    <div className="bg-white border border-[#eedde4] rounded-[14px] p-14 flex flex-col items-center justify-center gap-3 text-center">
      <Loader2 className="w-7 h-7 text-[#b51e5e] animate-spin" />
      <span className="text-[13px] font-medium text-[#6b5963]">{label}</span>
    </div>
  );
}
