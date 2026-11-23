import React from 'react';
import { Sparkline } from './Sparkline';
import { cn } from '../../utils/cn';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

export const StatCard = ({
  title,
  value,
  change,
  isPositive = true,
  changePrefix = '',
  icon,
  iconBg = 'bg-[#FFF5EB]',
  iconColor = 'text-[#FF7A00]',
  sparklineData = [10, 14, 12, 19, 16, 22, 28],
  sparklineColor = '#FF7A00',
  isDark = false,
  className,
}) => {
  return (
    <div
      className={cn(
        'rounded-2xl p-5 border transition-all duration-200 flex flex-col justify-between shadow-subtle',
        isDark
          ? 'bg-[#171717] border-neutral-800 text-white'
          : 'bg-white border-gray-100 text-[#171717]',
        className
      )}
    >
      <div className="flex items-center gap-2.5 mb-3">
        {icon && (
          <div
            className={cn(
              'w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-sm',
              isDark ? 'bg-neutral-800 text-[#FF7A00]' : `${iconBg} ${iconColor}`
            )}
          >
            {icon}
          </div>
        )}
        <span
          className={cn(
            'text-xs font-medium tracking-wide',
            isDark ? 'text-gray-300' : 'text-gray-500'
          )}
        >
          {title}
        </span>
      </div>

      <div className="flex items-end justify-between">
        <div>
          <div className="text-2xl sm:text-3xl font-bold tracking-tight">
            {value}
          </div>
          {change && (
            <div className="flex items-center gap-1 mt-1">
              <span
                className={cn(
                  'text-xs font-semibold inline-flex items-center',
                  changePrefix
                    ? isDark
                      ? 'text-gray-400'
                      : 'text-gray-500'
                    : isPositive
                    ? 'text-emerald-500'
                    : 'text-rose-500'
                )}
              >
                {!changePrefix && (
                  isPositive ? (
                    <ArrowUpRight className="w-3.5 h-3.5 inline" />
                  ) : (
                    <ArrowDownRight className="w-3.5 h-3.5 inline" />
                  )
                )}
                {changePrefix} {change}
              </span>
            </div>
          )}
        </div>

        {sparklineData && (
          <div className="shrink-0 mb-1">
            <Sparkline
              data={sparklineData}
              color={sparklineColor}
              height={32}
              width={80}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default StatCard;
