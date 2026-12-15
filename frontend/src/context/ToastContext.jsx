import { createContext, useContext, useState } from 'react';
const ToastContext = createContext(() => {});
export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  function notify(message, type = 'success') { setToast({ message, type }); window.clearTimeout(window.__bremToast); window.__bremToast = window.setTimeout(() => setToast(null), 3200); }
  return <ToastContext.Provider value={notify}>{children}{toast && <div className={`toast ${toast.type}`} role="status">{toast.message}</div>}</ToastContext.Provider>;
}
export const useToast = () => useContext(ToastContext);
