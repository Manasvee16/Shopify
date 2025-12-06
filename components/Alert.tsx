// Alert component
import { ReactNode } from 'react';

interface AlertProps {
  type: 'success' | 'error' | 'warning' | 'info';
  title?: string;
  children: ReactNode;
  onClose?: () => void;
}

export function Alert({ type, title, children, onClose }: AlertProps) {
  const colors = {
    success: {
      bg: 'bg-green-50',
      border: 'border-green-200',
      text: 'text-green-800',
      icon: '✓',
    },
    error: {
      bg: 'bg-red-50',
      border: 'border-red-200',
      text: 'text-red-800',
      icon: '✕',
    },
    warning: {
      bg: 'bg-yellow-50',
      border: 'border-yellow-200',
      text: 'text-yellow-800',
      icon: '⚠',
    },
    info: {
      bg: 'bg-blue-50',
      border: 'border-blue-200',
      text: 'text-blue-800',
      icon: 'ℹ',
    },
  };

  const color = colors[type];

  return (
    <div className={`rounded-lg border ${color.bg} ${color.border} p-4 ${color.text}`}>
      <div className="flex items-start">
        <span className="mr-3 text-xl font-bold">{color.icon}</span>
        <div className="flex-1">
          {title && <h4 className="font-semibold">{title}</h4>}
          <p className="text-sm">{children}</p>
        </div>
        {onClose && (
          <button onClick={onClose} className="ml-3 text-xl font-bold hover:opacity-75">
            ✕
          </button>
        )}
      </div>
    </div>
  );
}
