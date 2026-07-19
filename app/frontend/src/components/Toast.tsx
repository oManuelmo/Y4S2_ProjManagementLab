import React, { useState, useCallback } from 'react';
import './Toast.css';

export type ToastType = 'success' | 'error';

export interface Toast {
    id: number;
    type: ToastType;
    title: string;
    message?: string;
}

interface ConfirmDialog {
    title: string;
    message: string;
    resolve: (value: boolean) => void;
}

export function useToast() {
    const [toasts, setToasts] = useState<Toast[]>([]);
    const [confirmDialog, setConfirmDialog] = useState<ConfirmDialog | null>(null);

    const showToast = useCallback((type: ToastType, title: string, message?: string) => {
        const id = Date.now();
        setToasts(prev => [...prev, { id, type, title, message }]);
        setTimeout(() => {
            setToasts(prev => prev.filter(t => t.id !== id));
        }, 4000);
    }, []);

    const removeToast = useCallback((id: number) => {
        setToasts(prev => prev.filter(t => t.id !== id));
    }, []);

    const showConfirm = useCallback((title: string, message: string): Promise<boolean> => {
        return new Promise((resolve) => {
            setConfirmDialog({ title, message, resolve });
        });
    }, []);

    const handleConfirmResponse = useCallback((value: boolean) => {
        confirmDialog?.resolve(value);
        setConfirmDialog(null);
    }, [confirmDialog]);

    return { toasts, showToast, removeToast, confirmDialog, showConfirm, handleConfirmResponse };
}

interface ToastItemProps {
    toast: Toast;
    onRemove: (id: number) => void;
}

const ToastItem: React.FC<ToastItemProps> = ({ toast, onRemove }) => (
    <div className={`toast toast--${toast.type}`} role="alert">
        <span className="toast-icon" aria-hidden="true">
            {toast.type === 'success' ? '✓' : '✕'}
        </span>
        <div className="toast-body">
            <p className="toast-title">{toast.title}</p>
            {toast.message && <p className="toast-msg">{toast.message}</p>}
        </div>
        <button
            className="toast-close"
            onClick={() => onRemove(toast.id)}
            aria-label="Fechar notificação"
        >
            ×
        </button>
    </div>
);

interface ToastContainerProps {
    toasts: Toast[];
    onRemove: (id: number) => void;
    confirmDialog: ConfirmDialog | null;
    onConfirmResponse: (value: boolean) => void;
}

const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onRemove, confirmDialog, onConfirmResponse }) => (
    <>
        {confirmDialog && (
            <div className="toast-confirm-overlay" onClick={() => onConfirmResponse(false)}>
                <div className="toast-confirm" role="alertdialog" aria-modal="true" onClick={e => e.stopPropagation()}>
                    <p className="toast-confirm-title">{confirmDialog.title}</p>
                    <p className="toast-confirm-message">{confirmDialog.message}</p>
                    <div className="toast-confirm-actions">
                        <button className="toast-confirm-cancel" onClick={() => onConfirmResponse(false)}>Cancelar</button>
                        <button className="toast-confirm-ok" onClick={() => onConfirmResponse(true)}>Confirmar</button>
                    </div>
                </div>
            </div>
        )}

        {toasts.length > 0 && (
            <div className="toast-stack" role="status" aria-live="polite">
                {toasts.map(t => (
                    <ToastItem key={t.id} toast={t} onRemove={onRemove} />
                ))}
            </div>
        )}
    </>
);

export default ToastContainer;