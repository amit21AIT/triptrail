import React from 'react';

interface FormattedPlaceNotesProps {
  notes?: string;
  className?: string;
}

export const FormattedPlaceNotes: React.FC<FormattedPlaceNotesProps> = ({ notes, className }) => {
  if (!notes || !notes.trim()) return null;

  const raw = notes.trim();

  // Check if text has "Tips:"
  const tipsRegex = /(?:^|\.|\s+|\n)Tips:\s*/i;
  const activitiesRegex = /^Activities:\s*/i;

  if (tipsRegex.test(raw)) {
    const parts = raw.split(/(?:^|\.|\s+|\n)Tips:\s*/i);
    const activitiesPart = parts[0]?.trim();
    const tipsPart = parts[1]?.trim();

    return (
      <div className={`place-notes-container ${className || ''}`} style={{ margin: '0.4rem 0 0.65rem 0', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
        {activitiesPart && (
          <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: '1.45' }}>
            <strong style={{ color: 'var(--text-primary)', fontWeight: 700 }}>Activities:</strong>{' '}
            <span>{activitiesPart.replace(activitiesRegex, '')}</span>
          </div>
        )}
        {tipsPart && (
          <div style={{ fontSize: '0.84rem', color: 'var(--accent-sunset-light)', lineHeight: '1.45', display: 'flex', alignItems: 'flex-start', gap: '0.35rem' }}>
            <strong style={{ color: 'var(--accent-sunset)', fontWeight: 700, flexShrink: 0 }}>💡 Tips:</strong>
            <span>{tipsPart}</span>
          </div>
        )}
      </div>
    );
  }

  // If notes contain explicit newlines
  if (raw.includes('\n')) {
    const lines = raw.split('\n').filter(Boolean);
    return (
      <div className={`place-notes-container ${className || ''}`} style={{ margin: '0.4rem 0 0.65rem 0', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
        {lines.map((line, idx) => {
          const isTips = line.toLowerCase().startsWith('tips:');
          const isAct = line.toLowerCase().startsWith('activities:');
          return (
            <div
              key={idx}
              style={{
                fontSize: isTips ? '0.84rem' : '0.86rem',
                color: isTips ? 'var(--accent-sunset-light)' : 'var(--text-secondary)',
                lineHeight: '1.45'
              }}
            >
              {isAct ? (
                <>
                  <strong style={{ color: 'var(--text-primary)', fontWeight: 700 }}>Activities:</strong>{' '}
                  <span>{line.slice(11).trim()}</span>
                </>
              ) : isTips ? (
                <>
                  <strong style={{ color: 'var(--accent-sunset)', fontWeight: 700 }}>💡 Tips:</strong>{' '}
                  <span>{line.slice(5).trim()}</span>
                </>
              ) : (
                line
              )}
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <p className="activity-notes" style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: '1.45', margin: '0.35rem 0 0.65rem 0' }}>
      {raw}
    </p>
  );
};
