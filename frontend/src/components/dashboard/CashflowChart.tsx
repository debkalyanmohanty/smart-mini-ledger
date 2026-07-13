
import type { Summary } from '../../types';

interface CashflowChartProps {
  timeline: Summary['timeline'];
}

export default function CashflowChart({ timeline }: CashflowChartProps) {
  const renderTimelineChart = () => {
    const timelineData = timeline || [];
    if (timelineData.length === 0) {
      return (
        <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
          No transactional history to plot charts. Add income and expenses first.
        </div>
      );
    }

    const chartWidth = 500;
    const chartHeight = 180;
    const paddingLeft = 40;
    const paddingRight = 20;
    const paddingTop = 20;
    const paddingBottom = 30;

    const dataWidth = chartWidth - paddingLeft - paddingRight;
    const dataHeight = chartHeight - paddingTop - paddingBottom;

    // Find max value for scaling
    const maxVal = Math.max(
      ...timelineData.map(d => Math.max(d.income, d.expense)),
      500 // Min scale
    );

    const barGroupWidth = dataWidth / timelineData.length;
    const barWidth = Math.max(barGroupWidth * 0.35, 6);

    return (
      <svg width="100%" height="100%" viewBox={`0 0 ${chartWidth} ${chartHeight}`} style={{ overflow: 'visible' }}>
        {/* Horizontal grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((p, idx) => {
          const y = paddingTop + dataHeight * (1 - p);
          const val = Math.round(maxVal * p);
          return (
            <g key={idx}>
              <line
                x1={paddingLeft}
                y1={y}
                x2={chartWidth - paddingRight}
                y2={y}
                stroke="var(--border-color)"
                strokeDasharray="4,4"
              />
              <text x={paddingLeft - 8} y={y + 4} fill="var(--text-muted)" fontSize="9" textAnchor="end">
                ${val}
              </text>
            </g>
          );
        })}

        {/* Draw bars */}
        {timelineData.map((d, idx) => {
          const groupX = paddingLeft + idx * barGroupWidth;
          const incomeHeight = (d.income / maxVal) * dataHeight;
          const expenseHeight = (d.expense / maxVal) * dataHeight;

          const incY = paddingTop + dataHeight - incomeHeight;
          const expY = paddingTop + dataHeight - expenseHeight;

          const incBarX = groupX + (barGroupWidth - barWidth * 2 - 4) / 2;
          const expBarX = incBarX + barWidth + 4;

          // Format month name (e.g. "2026-07" -> "Jul")
          const monthParts = d.month.split('-');
          const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
          const monthLabel = monthParts.length === 2 ? monthNames[parseInt(monthParts[1]) - 1] : d.month;

          return (
            <g key={idx}>
              {/* Income Bar (Green) */}
              <rect
                x={incBarX}
                y={incY}
                width={barWidth}
                height={incomeHeight}
                fill="var(--color-income)"
                rx="3"
                opacity="0.85"
                style={{ transition: 'all 0.5s ease' }}
              />
              
              {/* Expense Bar (Red) */}
              <rect
                x={expBarX}
                y={expY}
                width={barWidth}
                height={expenseHeight}
                fill="var(--color-expense)"
                rx="3"
                opacity="0.85"
                style={{ transition: 'all 0.5s ease' }}
              />

              {/* Month Label */}
              <text x={groupX + barGroupWidth / 2} y={chartHeight - 10} fill="var(--text-secondary)" fontSize="10" textAnchor="middle">
                {monthLabel}
              </text>
            </g>
          );
        })}
      </svg>
    );
  };

  return (
    <div className="widget glass-panel">
      <div className="widget-header">
        <span className="widget-title">Cashflow Trends (Monthly)</span>
        <div style={{ display: 'flex', gap: '12px', fontSize: '0.75rem' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--color-income)' }}></span> Income
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--color-expense)' }}></span> Expense
          </span>
        </div>
      </div>
      <div className="chart-container">{renderTimelineChart()}</div>
    </div>
  );
}
