type Props = { label?: string; value: string; block?: boolean };

export function CopyField({ label, value, block }: Props) {
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {}
  };
  if (block) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {label && <span style={{ fontWeight: 600 }}>{label}</span>}
        <pre
          style={{
            background: '#f6f8fa',
            padding: 8,
            borderRadius: 6,
            margin: 0,
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            overflowWrap: 'anywhere',
            maxHeight: 300,
            overflowY: 'auto',
          }}
        >
          {value}
        </pre>
        <div>
          <button type="button" onClick={onCopy}>
            Copy
          </button>
        </div>
      </div>
    );
  }
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        flexWrap: 'wrap',
      }}
    >
      {label && <span style={{ fontWeight: 600 }}>{label}</span>}
      <code
        style={{
          background: '#f6f8fa',
          padding: '2px 6px',
          borderRadius: 4,
          wordBreak: 'break-all',
          overflowWrap: 'anywhere',
        }}
      >
        {value}
      </code>
      <button type="button" onClick={onCopy}>
        Copy
      </button>
    </div>
  );
}
