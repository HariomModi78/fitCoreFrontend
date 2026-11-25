import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check, AlertCircle } from 'lucide-react';

/**
 * Custom Option sub-component for compound component usage
 */
export const Option = ({ value, label, sublabel, icon, badge, disabled, children }) => {
  return null; // Used purely for props extraction by Select
};

/**
 * FitCore Custom Select Component
 *
 * Replaces browser native <select> and <option> tags with a fully customized,
 * animated, accessible dropdown with search/icon/badge support.
 *
 * @param {Array} options - [{ value, label, sublabel?, icon?, badge?, disabled? }] or ['val1', 'val2']
 * @param {string|number} value - Selected value
 * @param {Function} onChange - Callback receiving synthetic event with { target: { value, name } }
 * @param {string} placeholder - Default text when no value selected
 * @param {string} label - Optional input label
 * @param {string} error - Optional validation error message
 * @param {boolean} disabled - Whether select is disabled
 * @param {React.ReactNode} icon - Optional Lucide icon for the trigger button
 * @param {string} variant - 'light' (default) or 'dark' (for superadmin)
 * @param {string} size - 'sm' | 'md'
 * @param {string} className - Additional CSS classes for trigger button
 * @param {string} dropdownClassName - Additional CSS classes for dropdown popover
 */
export const Select = ({
  options = [],
  value = '',
  onChange,
  name,
  id,
  placeholder = '-- Choose Option --',
  label,
  error,
  disabled = false,
  icon: Icon,
  variant = 'light',
  size = 'md',
  className = '',
  dropdownClassName = '',
  children,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  // Extract options from either props.options or children (<Option> tags)
  let parsedOptions = [];

  if (options && options.length > 0) {
    parsedOptions = options.map((opt) => {
      if (typeof opt === 'string' || typeof opt === 'number') {
        return { value: opt, label: String(opt) };
      }
      return {
        value: opt.value ?? '',
        label: opt.label ?? String(opt.value ?? ''),
        sublabel: opt.sublabel,
        icon: opt.icon,
        badge: opt.badge,
        desc: opt.desc,
        disabled: Boolean(opt.disabled),
      };
    });
  } else if (children) {
    React.Children.forEach(children, (child) => {
      if (React.isValidElement(child)) {
        parsedOptions.push({
          value: child.props.value ?? '',
          label: child.props.label || child.props.children || String(child.props.value ?? ''),
          sublabel: child.props.sublabel,
          icon: child.props.icon,
          badge: child.props.badge,
          desc: child.props.desc,
          disabled: Boolean(child.props.disabled),
        });
      }
    });
  }

  // Find currently selected option
  const selectedOption = parsedOptions.find(
    (opt) => String(opt.value) === String(value)
  );

  // Close dropdown on click outside
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleSelect = (option) => {
    if (option.disabled) return;
    setIsOpen(false);

    if (onChange) {
      const syntheticEvent = {
        target: { value: option.value, name: name || '' },
        currentTarget: { value: option.value, name: name || '' },
        value: option.value,
        preventDefault: () => {},
        stopPropagation: () => {},
        toString: () => String(option.value),
        valueOf: () => option.value,
      };
      onChange(syntheticEvent, option.value);
    }
  };

  const isDark = variant === 'dark';

  // Sizing styles
  const sizeClasses =
    size === 'sm'
      ? 'px-2.5 py-1.5 text-xs rounded-xl min-h-[34px]'
      : 'px-3 py-2 text-xs rounded-xl min-h-[38px]';

  // Variant themes
  const triggerTheme = isDark
    ? error
      ? 'bg-gray-900 border-red-500 text-white'
      : isOpen
      ? 'bg-gray-900 border-indigo-500 text-white ring-1 ring-indigo-500/30'
      : 'bg-gray-900 border-gray-800 text-gray-200 hover:border-gray-700'
    : error
    ? 'bg-red-50/20 border-red-400 text-gray-900'
    : isOpen
    ? 'bg-white border-[#FF7A00] text-gray-900 ring-2 ring-[#FF7A00]/15 shadow-xs'
    : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-white hover:border-gray-300';

  const popoverTheme = isDark
    ? 'bg-gray-900 border-gray-800 text-gray-200 shadow-2xl'
    : 'bg-white border-gray-200 text-gray-800 shadow-xl';

  return (
    <div className="relative w-full" ref={containerRef}>
      {label && (
        <label className={`block font-semibold mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
          {label}
        </label>
      )}

      {/* Trigger Button */}
      <button
        type="button"
        id={id}
        name={name}
        disabled={disabled}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-2 border font-medium outline-none transition-all select-none text-left ${sizeClasses} ${triggerTheme} ${
          disabled ? 'opacity-50 cursor-not-allowed bg-gray-100' : 'cursor-pointer'
        } ${className}`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-2 min-w-0 truncate">
          {Icon && (
            <Icon
              className={`w-4 h-4 shrink-0 ${
                isDark ? 'text-gray-400' : error ? 'text-red-500' : 'text-gray-400'
              }`}
            />
          )}

          {selectedOption ? (
            <div className="flex items-center gap-1.5 min-w-0 truncate">
              {selectedOption.icon && (
                <selectedOption.icon className="w-3.5 h-3.5 shrink-0 text-[#FF7A00]" />
              )}
              <span className="truncate">{selectedOption.label}</span>
              {selectedOption.badge && (
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                    isDark ? 'bg-indigo-900/50 text-indigo-300' : 'bg-orange-100 text-[#FF7A00]'
                  }`}
                >
                  {selectedOption.badge}
                </span>
              )}
            </div>
          ) : (
            <span className={isDark ? 'text-gray-500' : 'text-gray-400'}>{placeholder}</span>
          )}
        </div>

        <ChevronDown
          className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
            isDark ? 'text-gray-400' : 'text-gray-400'
          } ${isOpen ? 'rotate-180 text-[#FF7A00]' : ''}`}
        />
      </button>

      {/* Validation Error Message */}
      {error && (
        <p className="text-red-500 text-[11px] font-medium mt-1 flex items-center gap-1 animate-in fade-in">
          <AlertCircle className="w-3 h-3 shrink-0" />
          <span>{error}</span>
        </p>
      )}

      {/* Custom Options Dropdown Popover */}
      {isOpen && (
        <div
          className={`absolute left-0 right-0 top-full mt-1.5 z-50 rounded-2xl border p-1.5 max-h-60 overflow-y-auto overscroll-contain animate-in fade-in slide-in-from-top-1 duration-150 ${popoverTheme} ${dropdownClassName}`}
          role="listbox"
        >
          {parsedOptions.length === 0 ? (
            <div className="p-3 text-center text-xs text-gray-400">No options available</div>
          ) : (
            parsedOptions.map((opt, idx) => {
              const isSelected = String(opt.value) === String(value);

              const itemTheme = isDark
                ? isSelected
                  ? 'bg-indigo-600/20 text-indigo-300 font-bold'
                  : 'hover:bg-gray-800 text-gray-300'
                : isSelected
                ? 'bg-orange-50 text-[#FF7A00] font-bold'
                : 'hover:bg-gray-50 text-gray-700';

              return (
                <button
                  key={`${opt.value}-${idx}`}
                  type="button"
                  disabled={opt.disabled}
                  onClick={() => handleSelect(opt)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs transition-colors text-left select-none ${itemTheme} ${
                    opt.disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                  }`}
                  role="option"
                  aria-selected={isSelected}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {opt.icon && (
                      <opt.icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isSelected ? 'text-[#FF7A00]' : isDark ? 'text-gray-400' : 'text-gray-400'
                        }`}
                      />
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate">{opt.label}</span>
                        {opt.badge && (
                          <span
                            className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${
                              isSelected
                                ? isDark
                                  ? 'bg-indigo-800 text-indigo-200'
                                  : 'bg-[#FF7A00] text-white'
                                : isDark
                                ? 'bg-gray-800 text-gray-400'
                                : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {opt.badge}
                          </span>
                        )}
                      </div>
                      {opt.sublabel && (
                        <p
                          className={`text-[10px] leading-tight mt-0.5 truncate ${
                            isSelected
                              ? isDark
                                ? 'text-indigo-400'
                                : 'text-orange-600/80'
                              : 'text-gray-400'
                          }`}
                        >
                          {opt.sublabel}
                        </p>
                      )}
                    </div>
                  </div>

                  {isSelected && (
                    <Check
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isDark ? 'text-indigo-400' : 'text-[#FF7A00]'
                      }`}
                    />
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

export default Select;
