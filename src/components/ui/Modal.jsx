import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

/**
 * Universal Portal-based Modal Wrapper
 *
 * Mounts directly into document.body to escape any parent layout paddings,
 * margins, sticky headers, or transform stacking contexts.
 * Guarantees 100% full-screen coverage from edge-to-edge (top: 0 to bottom: 0).
 */
export const Modal = ({
  isOpen,
  onClose,
  children,
  maxWidth = 'max-w-lg',
  className = '',
  centered = false,
}) => {
  useEffect(() => {
    if (!isOpen) return;

    // Lock background scrolling while modal is open
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Close on Escape key
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && onClose) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className={`fixed inset-0 w-screen h-screen z-[99999] overflow-y-auto flex justify-center bg-black/80 backdrop-blur-md animate-in fade-in ${
        centered ? 'items-center p-4' : 'items-stretch sm:items-center p-0 sm:p-4'
      }`}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100vw',
        height: '100vh',
        minHeight: '100dvh',
        margin: 0,
        zIndex: 99999,
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) {
          onClose();
        }
      }}
    >
      <div
        className={`bg-white w-full ${maxWidth} shadow-2xl border-gray-100 overflow-hidden flex flex-col ${
          centered
            ? 'rounded-3xl h-auto border max-h-[90dvh] my-auto'
            : 'rounded-none sm:rounded-3xl h-full sm:h-auto border-0 sm:border max-h-[100dvh] sm:max-h-[90dvh] my-0 sm:my-auto'
        } ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>,
    document.body
  );
};

export default Modal;
