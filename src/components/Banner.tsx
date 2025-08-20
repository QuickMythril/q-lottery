import React from 'react';

export function Banner(props: {
  kind?: 'info' | 'warn' | 'error';
  children: React.ReactNode;
}) {
  const kind = props.kind ?? 'info';
  const bg =
    kind === 'warn' ? '#fff8e1' : kind === 'error' ? '#ffebee' : '#e3f2fd';
  const color = '#111';
  return (
    <div
      style={{
        background: bg,
        color,
        borderRadius: 8,
        padding: '10px 12px',
        border: '1px solid rgba(0,0,0,0.1)',
      }}
    >
      {props.children}
    </div>
  );
}
