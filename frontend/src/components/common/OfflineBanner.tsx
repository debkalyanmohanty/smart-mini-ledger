
import { WifiOff } from 'lucide-react';

interface OfflineBannerProps {
  count: number;
}

export default function OfflineBanner({ count }: OfflineBannerProps) {
  if (count === 0) return null;

  return (
    <div className="alert-banner">
      <WifiOff size={20} />
      <div>
        <div style={{ fontWeight: '700' }}>Queued Offline Transactions</div>
        <p style={{ fontSize: '0.8125rem', marginTop: '2px', color: 'rgba(251, 140, 0, 0.85)' }}>
          You have {count} transactions queued locally. They will be pushed to the database server automatically as soon as internet connection is restored.
        </p>
      </div>
    </div>
  );
}
