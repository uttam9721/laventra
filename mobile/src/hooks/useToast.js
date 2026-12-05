import { useEffect } from 'react';
import { useAppStore } from '@/store/useAppStore';
export function useToast() {
    const toastMessage = useAppStore((s) => s.toastMessage);
    const showToast = useAppStore((s) => s.showToast);
    const clearToast = useAppStore((s) => s.clearToast);
    useEffect(() => {
        if (!toastMessage)
            return;
        const timer = setTimeout(() => {
            clearToast();
        }, 2400);
        return () => clearTimeout(timer);
    }, [toastMessage, clearToast]);
    return { toastMessage, showToast, clearToast };
}
