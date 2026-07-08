import { Truck, RefreshCw, Headphones } from "lucide-react";

export type TrustDict = {
  shippingTitle: string;
  shippingSub: string;
  returnsTitle: string;
  returnsSub: string;
  supportTitle: string;
  supportSub: string;
};

export function TrustBar({ dict }: { dict: TrustDict }) {
  const items = [
    { Icon: Truck, title: dict.shippingTitle, sub: dict.shippingSub },
    { Icon: RefreshCw, title: dict.returnsTitle, sub: dict.returnsSub },
    { Icon: Headphones, title: dict.supportTitle, sub: dict.supportSub },
  ];

  return (
    <div className="w-full border-y border-brand-secondary/15 bg-brand-bg">
      <div className="mx-auto grid max-w-6xl grid-cols-1 divide-y divide-brand-secondary/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:rtl:divide-x-reverse">
        {items.map(({ Icon, title, sub }) => (
          <div key={title} className="flex items-center gap-3 px-5 py-4">
            <Icon className="shrink-0 text-brand-primary" size={22} strokeWidth={1.75} />
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-brand-text">{title}</span>
              <span className="text-xs text-brand-text/60">{sub}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
