import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

export default function ToastContainer({ toasts }) {
  if (!toasts.length) return null;

  return (
    <div className="toast-container" aria-live="polite" aria-atomic="true">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast-${toast.type}`}>
          {toast.type === 'success' && <CheckCircle2 size={17} color="#10b981" />}
          {toast.type === 'error' && <AlertCircle size={17} color="#e11d48" />}
          {toast.type === 'info' && <Info size={17} color="#38bdf8" />}
          <span>{toast.message}</span>
        </div>
      ))}
    </div>
  );
}
