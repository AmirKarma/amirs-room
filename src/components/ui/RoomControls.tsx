import { ArrowLeft, ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import './roomControls.css';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { ref?: Ref<HTMLButtonElement> };

export function PrimaryButton({ className = '', ...props }: ButtonProps) {
  return <button type="button" className={`room-control room-control--primary ${className}`} {...props} />;
}

export function SecondaryButton({ className = '', ...props }: ButtonProps) {
  return <button type="button" className={`room-control ${className}`} {...props} />;
}

export function IconButton({ className = '', ...props }: ButtonProps & { 'aria-label': string }) {
  return <SecondaryButton className={`room-control--icon ${className}`} {...props} />;
}

export function StepBackButton({ className = '', inline = false, ...props }: ButtonProps & { inline?: boolean }) {
  return <SecondaryButton className={`room-step-back ${inline ? '' : 'room-step-back--viewport'} ${className}`} {...props}>
    <ArrowLeft size={17} aria-hidden="true" />
    <span>Step back</span>
  </SecondaryButton>;
}

export function CloseButton({ 'aria-label': label = 'Close', ...props }: ButtonProps) {
  return <IconButton aria-label={label} {...props}><X size={17} aria-hidden="true" /></IconButton>;
}

export function NavigationArrow({ direction, ...props }: ButtonProps & { direction: 'previous' | 'next'; 'aria-label': string }) {
  const Icon = direction === 'previous' ? ChevronLeft : ChevronRight;
  return <IconButton {...props}><Icon size={17} aria-hidden="true" /></IconButton>;
}

export function Tooltip({ children }: { children: ReactNode }) {
  return <span className="room-tooltip" role="tooltip">{children}</span>;
}

export function LoadingIndicator({ children }: { children: ReactNode }) {
  return <span className="room-control-status" role="status">{children}</span>;
}

export function ErrorState({ children }: { children: ReactNode }) {
  return <p className="room-control-status" role="alert">{children}</p>;
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="room-control-status">{children}</p>;
}
