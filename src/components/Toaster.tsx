import { useEffect, useState } from 'react';
import { Alert, Snackbar } from '@mui/material';

type Toast = { id: number; message: string; type?: 'info' | 'success' | 'error' };

let nextId = 1;
type Listener = (t: Toast) => void;
const listeners = new Set<Listener>();

export function toast(message: string, type?: Toast['type']) {
  const t: Toast = { id: nextId++, message, type };
  for (const l of Array.from(listeners)) l(t);
}

export function Toaster() {
  const [items, setItems] = useState<Toast[]>([]);
  useEffect(() => {
    const on = (t: Toast) => {
      setItems((prev) => [...prev, t]);
      // auto-remove after 3s
      setTimeout(() => {
        setItems((prev) => prev.filter((x) => x.id !== t.id));
      }, 3000);
    };
    listeners.add(on);
    return () => {
      listeners.delete(on);
    };
  }, []);
  return (
    <>
      {items.map((t) => (
        <Snackbar
          key={t.id}
          open
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          autoHideDuration={3000}
        >
          <Alert
            severity={t.type === 'error' ? 'error' : t.type === 'success' ? 'success' : 'info'}
            variant="filled"
            sx={{ width: '100%' }}
          >
            {t.message}
          </Alert>
        </Snackbar>
      ))}
    </>
  );
}
