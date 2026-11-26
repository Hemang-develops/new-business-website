import clsx from 'clsx';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className,
  ...props
}) {
  const baseStyles =
    'font-semibold rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    primary: 'bg-[var(--site-brand-primary)] text-[var(--site-on-primary)] hover:bg-[var(--site-brand-primary-light)] hover:text-[var(--site-on-primary-light)]',
    secondary: 'bg-[var(--site-surface)] text-[var(--site-text)] hover:bg-[var(--site-background)]',
    outline: 'border-2 border-[var(--site-brand-primary)] text-[var(--site-brand-primary-text)] hover:bg-[var(--site-brand-primary-light)] hover:text-[var(--site-on-primary-light)]',
    ghost: 'text-[var(--site-brand-primary-text)] hover:bg-[var(--site-brand-primary-light)] hover:text-[var(--site-on-primary-light)]',
  };

  const sizes = {
    sm: 'px-3 py-2 text-sm',
    md: 'px-4 py-2.5 text-base',
    lg: 'px-6 py-3 text-lg',
  };

  return (
    <button
      className={clsx(baseStyles, variants[variant], sizes[size], className)}
      {...props}
    >
      {children}
    </button>
  );
}
