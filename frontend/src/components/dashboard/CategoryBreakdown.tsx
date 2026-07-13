
import type { Summary, NotificationChannel } from '../../types';

interface CategoryBreakdownProps {
  distribution: Summary['distribution'];
  channels: NotificationChannel[];
}

export default function CategoryBreakdown({ distribution, channels }: CategoryBreakdownProps) {
  return (
    <div className="widget glass-panel">
      <div className="widget-header">
        <span className="widget-title">Spend by Category</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {(!distribution || distribution.length === 0) ? (
          <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem', textAlign: 'center', padding: '20px 0' }}>
            No expenses logged yet.
          </div>
        ) : (
          distribution.map((item, idx) => {
            // Find if there is a notification budget threshold for this category
            const matchedChannel = channels.find(c => c.category === item.category);
            const threshold = matchedChannel ? matchedChannel.threshold_amount : 0;
            const percent = threshold > 0 ? (item.value / threshold) * 100 : 0;

            return (
              <div key={idx}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
                  <span style={{ fontWeight: '600' }}>{item.category}</span>
                  <span style={{ color: 'var(--text-secondary)' }}>
                    ${item.value.toFixed(2)}
                    {threshold > 0 && ` / $${threshold.toFixed(0)}`}
                  </span>
                </div>
                
                {/* If a budget rule is configured, display a nice progress bar */}
                {threshold > 0 ? (
                  <div className="budget-progress-container">
                    <div className="budget-progress-bar">
                      <div
                        className={`budget-progress-fill ${percent >= 100 ? 'exceeded' : percent >= 80 ? 'warning' : ''}`}
                        style={{ width: `${Math.min(percent, 100)}%` }}
                      ></div>
                    </div>
                    <div className="budget-progress-label">
                      <span>{percent >= 100 ? 'Budget Overlimit!' : `${Math.round(percent)}% of budget used`}</span>
                      <span>${(threshold - item.value).toFixed(2)} left</span>
                    </div>
                  </div>
                ) : (
                  // Default static visual indicators if no threshold is set
                  <div className="budget-progress-container">
                    <div className="budget-progress-bar">
                      <div
                        className="budget-progress-fill"
                        style={{
                          width: `${Math.min((item.value / Math.max(...distribution.map(d => d.value))) * 100, 100)}%`,
                          background: 'linear-gradient(90deg, var(--color-primary-light), var(--color-secondary))'
                        }}
                      ></div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
