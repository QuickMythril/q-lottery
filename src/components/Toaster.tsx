import { useEffect, useState } from 'react';
import { Alert, Snackbar } from '@mui/material';
import { addToastListener, removeToastListener } from './toastBus';
import type { Toast } from './toastBus';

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
    addToastListener(on);
    return () => {
      removeToastListener(on);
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
            severity={
              t.type === 'error'
                ? 'error'
                : t.type === 'success'
                  ? 'success'
                  : 'info'
            }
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
