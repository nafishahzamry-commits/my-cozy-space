import { useEffect, useRef, createContext, useContext, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import Icon from './Icons.jsx';
import { useT } from '../lib/i18n.js';

export function Modal({ title, onClose, children, wide, footer }) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  // run once when the window opens (not on every re-render, which used to steal focus and hide the iPhone keyboard)
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && closeRef.current();
    window.addEventListener('keydown', k);
    const touch = matchMedia('(pointer: coarse)').matches;
    if (touch) ref.current?.focus({ preventScroll: true });
    else ref.current?.querySelector('input,textarea,select')?.focus({ preventScroll: true });
    return () => window.removeEventListener('keydown', k);
  }, []);
  return createPortal(
    <div className="modal-back" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={'modal paper' + (wide ? ' wide' : '')} role="dialog" aria-modal="true" aria-label={title} ref={ref} tabIndex={-1}>
        <span className="washi washi-tl" />
        <header className="modal-head">
          <h2 className="hand">{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="close"><Icon name="x" /></button>
        </header>
        <div className="modal-body">{children}</div>
        {footer && <footer className="modal-foot">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}

export function Confirm({ text, onYes, onNo, danger }) {
  const { t } = useT();
  return (
    <Modal title={t('reminder')} onClose={onNo} footer={<>
      <button className="btn ghost" onClick={onNo}>{t('cancel')}</button>
      <button className={'btn ' + (danger ? 'danger' : 'primary')} onClick={onYes}>{t('yes')}</button>
    </>}>
      <p className="confirm-text">{text}</p>
    </Modal>
  );
}

export function Widget({ id, title, icon, actions, children, className = '', deco }) {
  return (
    <section className={'widget paper ' + className} id={'w-' + id} aria-label={title}>
      {deco}
      <header className="w-head">
        <h2 className="w-title"><span className="w-ic"><Icon name={icon} size={18} /></span>{title}</h2>
        {actions && <div className="w-actions">{actions}</div>}
      </header>
      <div className="w-body">{children}</div>
    </section>
  );
}

export function Progress({ value, label }) {
  const v = Math.max(0, Math.min(100, Math.round(value || 0)));
  return (
    <div className="progress" role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className="progress-fill" style={{ width: v + '%' }} />
    </div>
  );
}

const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((text, icon = 'sparkle') => {
    const id = Math.random();
    setItems((s) => [...s, { id, text, icon }]);
    setTimeout(() => setItems((s) => s.filter((x) => x.id !== id)), 4200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" aria-live="polite">
        {items.map((x) => <div key={x.id} className="toast"><Icon name={x.icon} size={18} />{x.text}</div>)}
      </div>
    </ToastCtx.Provider>
  );
}

export function Seg({ value, options, onChange, small }) {
  return (
    <div className={'seg' + (small ? ' small' : '')} role="tablist">
      {options.map(([v, label]) => (
        <button key={v} role="tab" aria-selected={value === v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{label}</button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="toggle-track"><span className="toggle-dot" /></span>
      <span>{label}</span>
    </label>
  );
}
