import React from 'react';
import { cn } from '../../utils/cn';

export const Card = ({ children, className, variant = 'white', ...props }) => {
  const variants = {
    white: 'bg-white border-gray-100 shadow-subtle',
    dark: 'bg-[#171717] border-neutral-800 text-white shadow-card',
    subtle: 'bg-gray-50 border-gray-100',
  };

  return (
    <div
      className={cn(
        'rounded-2xl border p-5 transition-all duration-200',
        variants[variant] || variants.white,
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

export const CardHeader = ({ children, className, ...props }) => (
  <div
    className={cn('flex items-center justify-between pb-4 mb-4 border-b border-gray-100', className)}
    {...props}
  >
    {children}
  </div>
);

export const CardTitle = ({ children, className, ...props }) => (
  <h3 className={cn('text-base font-semibold text-[#171717]', className)} {...props}>
    {children}
  </h3>
);

export default Card;
