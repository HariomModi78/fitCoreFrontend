import React from 'react';
import { cn } from '../../utils/cn';

export const Badge = ({
  children,
  variant = 'active',
  className,
  dot = true,
  ...props
}) => {
  const variants = {
    active: 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]',
    expired: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]',
    pending: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]',
    inactive: 'bg-gray-100 text-gray-600 border-gray-200',
    quarterly: 'bg-[#FFF5EB] text-[#FF7A00] border-[#FFE0C2]',
    monthly: 'bg-[#EFF6FF] text-[#2563EB] border-[#BFDBFE]',
    halfYearly: 'bg-[#F5F3FF] text-[#7C3AED] border-[#DDD6FE]',
    yearly: 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]',
    default: 'bg-gray-100 text-gray-700 border-gray-200',
  };

  const dotColors = {
    active: 'bg-[#10B981]',
    expired: 'bg-[#EF4444]',
    pending: 'bg-[#F59E0B]',
    inactive: 'bg-gray-400',
    quarterly: 'bg-[#FF7A00]',
    monthly: 'bg-[#2563EB]',
    halfYearly: 'bg-[#7C3AED]',
    yearly: 'bg-[#10B981]',
    default: 'bg-gray-400',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors',
        variants[variant] || variants.default,
        className
      )}
      {...props}
    >
      {dot && (
        <span
          className={cn(
            'w-1.5 h-1.5 rounded-full shrink-0',
            dotColors[variant] || dotColors.default
          )}
        />
      )}
      {children}
    </span>
  );
};

export default Badge;
