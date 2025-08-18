export function CopyField(props: { label?: string; value: string }) {
  const { label, value } = props
  const onCopy = async () => {
    try { await navigator.clipboard.writeText(value) } catch {}
  }
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      {label && <span style={{ fontWeight: 600 }}>{label}</span>}
      <code style={{ background: '#f6f8fa', padding: '2px 6px', borderRadius: 4 }}>{value}</code>
      <button type="button" onClick={onCopy}>Copy</button>
    </div>
  )
}
