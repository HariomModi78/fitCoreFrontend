import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Phone, ChevronDown, Check, Search } from 'lucide-react';
import { cn } from '../../utils/cn';

export const COUNTRY_CODES = [
  { code: '+91', iso: 'IN', name: 'India', label: 'India (+91)' },
  { code: '+1', iso: 'US', name: 'United States', label: 'United States (+1)' },
  { code: '+1-CA', dial: '+1', iso: 'CA', name: 'Canada', label: 'Canada (+1)' },
  { code: '+44', iso: 'GB', name: 'United Kingdom', label: 'United Kingdom (+44)' },
  { code: '+971', iso: 'AE', name: 'UAE', label: 'UAE (+971)' },
  { code: '+61', iso: 'AU', name: 'Australia', label: 'Australia (+61)' },
  { code: '+65', iso: 'SG', name: 'Singapore', label: 'Singapore (+65)' },
  { code: '+966', iso: 'SA', name: 'Saudi Arabia', label: 'Saudi Arabia (+966)' },
  { code: '+974', iso: 'QA', name: 'Qatar', label: 'Qatar (+974)' },
  { code: '+968', iso: 'OM', name: 'Oman', label: 'Oman (+968)' },
  { code: '+973', iso: 'BH', name: 'Bahrain', label: 'Bahrain (+973)' },
  { code: '+965', iso: 'KW', name: 'Kuwait', label: 'Kuwait (+965)' },
  { code: '+49', iso: 'DE', name: 'Germany', label: 'Germany (+49)' },
  { code: '+33', iso: 'FR', name: 'France', label: 'France (+33)' },
  { code: '+39', iso: 'IT', name: 'Italy', label: 'Italy (+39)' },
  { code: '+34', iso: 'ES', name: 'Spain', label: 'Spain (+34)' },
  { code: '+31', iso: 'NL', name: 'Netherlands', label: 'Netherlands (+31)' },
  { code: '+41', iso: 'CH', name: 'Switzerland', label: 'Switzerland (+41)' },
  { code: '+46', iso: 'SE', name: 'Sweden', label: 'Sweden (+46)' },
  { code: '+47', iso: 'NO', name: 'Norway', label: 'Norway (+47)' },
  { code: '+45', iso: 'DK', name: 'Denmark', label: 'Denmark (+45)' },
  { code: '+353', iso: 'IE', name: 'Ireland', label: 'Ireland (+353)' },
  { code: '+351', iso: 'PT', name: 'Portugal', label: 'Portugal (+351)' },
  { code: '+48', iso: 'PL', name: 'Poland', label: 'Poland (+48)' },
  { code: '+7', iso: 'RU', name: 'Russia', label: 'Russia (+7)' },
  { code: '+81', iso: 'JP', name: 'Japan', label: 'Japan (+81)' },
  { code: '+82', iso: 'KR', name: 'South Korea', label: 'South Korea (+82)' },
  { code: '+86', iso: 'CN', name: 'China', label: 'China (+86)' },
  { code: '+852', iso: 'HK', name: 'Hong Kong', label: 'Hong Kong (+852)' },
  { code: '+60', iso: 'MY', name: 'Malaysia', label: 'Malaysia (+60)' },
  { code: '+62', iso: 'ID', name: 'Indonesia', label: 'Indonesia (+62)' },
  { code: '+66', iso: 'TH', name: 'Thailand', label: 'Thailand (+66)' },
  { code: '+63', iso: 'PH', name: 'Philippines', label: 'Philippines (+63)' },
  { code: '+84', iso: 'VN', name: 'Vietnam', label: 'Vietnam (+84)' },
  { code: '+977', iso: 'NP', name: 'Nepal', label: 'Nepal (+977)' },
  { code: '+880', iso: 'BD', name: 'Bangladesh', label: 'Bangladesh (+880)' },
  { code: '+94', iso: 'LK', name: 'Sri Lanka', label: 'Sri Lanka (+94)' },
  { code: '+92', iso: 'PK', name: 'Pakistan', label: 'Pakistan (+92)' },
  { code: '+64', iso: 'NZ', name: 'New Zealand', label: 'New Zealand (+64)' },
  { code: '+27', iso: 'ZA', name: 'South Africa', label: 'South Africa (+27)' },
  { code: '+234', iso: 'NG', name: 'Nigeria', label: 'Nigeria (+234)' },
  { code: '+254', iso: 'KE', name: 'Kenya', label: 'Kenya (+254)' },
  { code: '+20', iso: 'EG', name: 'Egypt', label: 'Egypt (+20)' },
  { code: '+55', iso: 'BR', name: 'Brazil', label: 'Brazil (+55)' },
  { code: '+52', iso: 'MX', name: 'Mexico', label: 'Mexico (+52)' },
  { code: '+54', iso: 'AR', name: 'Argentina', label: 'Argentina (+54)' },
  { code: '+90', iso: 'TR', name: 'Turkey', label: 'Turkey (+90)' },
  { code: '+972', iso: 'IL', name: 'Israel', label: 'Israel (+972)' },
];

const SORTED_DIAL_CODES = [...COUNTRY_CODES]
  .map((c) => c.dial || c.code)
  .filter((v, i, arr) => arr.indexOf(v) === i)
  .sort((a, b) => b.length - a.length);

/**
 * Splits a full phone value (e.g. "+919876543210" or "9876543210")
 * into { countryCode, localNumber }.
 */
export const parsePhoneValue = (rawValue, defaultCode = '+91') => {
  const str = String(rawValue || '').trim();
  if (!str) return { countryCode: defaultCode, localNumber: '' };

  if (str.startsWith('+')) {
    const matchedDial = SORTED_DIAL_CODES.find((dial) => str.startsWith(dial));
    if (matchedDial) {
      return {
        countryCode: matchedDial,
        localNumber: str.slice(matchedDial.length).replace(/\D/g, ''),
      };
    }
  }

  return {
    countryCode: defaultCode,
    localNumber: str.replace(/\D/g, ''),
  };
};

/**
 * Validates an international phone number (country code + 7 to 15 total digits).
 */
export const isValidPhoneNumber = (rawValue) => {
  const digits = String(rawValue || '').replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
};

export const PhoneInput = ({
  id,
  value = '',
  onChange,
  disabled = false,
  hasError = false,
  placeholder = 'e.g. 9876543210',
  defaultCountryCode = '+91',
  className = '',
  inputClassName = '',
  showIcon = true,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCodeKey, setSelectedCodeKey] = useState(null);
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0, width: 260 });

  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const dropdownRef = useRef(null);
  const searchInputRef = useRef(null);

  const { countryCode, localNumber } = useMemo(
    () => parsePhoneValue(value, defaultCountryCode),
    [value, defaultCountryCode]
  );

  const selectedCountry = useMemo(() => {
    if (selectedCodeKey) {
      const byKey = COUNTRY_CODES.find((c) => c.code === selectedCodeKey);
      if (byKey && (byKey.dial || byKey.code) === countryCode) return byKey;
    }
    return (
      COUNTRY_CODES.find((c) => (c.dial || c.code) === countryCode) || COUNTRY_CODES[0]
    );
  }, [countryCode, selectedCodeKey]);

  const filteredCountries = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return COUNTRY_CODES;
    return COUNTRY_CODES.filter((c) => {
      const dial = (c.dial || c.code).toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        c.iso.toLowerCase().includes(q) ||
        dial.includes(q)
      );
    });
  }, [searchTerm]);

  // Position portal dropdown cleanly below/above the trigger
  const updatePosition = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const dropdownHeight = 280;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < dropdownHeight && rect.top > dropdownHeight;

    setDropdownPos({
      top: openUpward ? Math.max(8, rect.top - dropdownHeight - 6) : rect.bottom + 6,
      left: Math.min(rect.left, window.innerWidth - 268),
      width: 260,
    });
  };

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();
    const timer = setTimeout(() => searchInputRef.current?.focus(), 20);

    const handleClickOutside = (e) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target) &&
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target)
      ) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        setSearchTerm('');
      }
    };

    const handleScrollOrResize = () => updatePosition();

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);

    return () => {
      clearTimeout(timer);
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [isOpen]);

  const handleSelectCountry = (country) => {
    const dial = country.dial || country.code;
    setSelectedCodeKey(country.code);
    setIsOpen(false);
    setSearchTerm('');
    if (onChange) {
      onChange(localNumber ? `${dial}${localNumber}` : '');
    }
  };

  const handleNumberChange = (e) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 15);
    const dial = selectedCountry.dial || selectedCountry.code;
    if (onChange) {
      onChange(digits ? `${dial}${digits}` : '');
    }
  };

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative flex items-center rounded-xl border transition-all',
        disabled
          ? 'bg-emerald-50/50 text-emerald-900 border-emerald-200'
          : hasError
          ? 'border-red-400 bg-red-50/20 focus-within:border-red-500 focus-within:ring-2 focus-within:ring-red-100'
          : 'border-gray-200 bg-gray-50/70 focus-within:bg-white focus-within:border-[#FF7A00] focus-within:ring-2 focus-within:ring-[#FF7A00]/10',
        className
      )}
    >
      {showIcon && (
        <Phone className="w-4 h-4 text-gray-400 ml-3 shrink-0 pointer-events-none" />
      )}

      {/* Custom Country Code Trigger */}
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label="Select country code"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        className={cn(
          'flex items-center gap-1.5 py-2.5 pl-2.5 pr-2 text-xs font-semibold text-gray-800 border-r border-gray-200 shrink-0 outline-none select-none transition-colors rounded-l-xl',
          disabled
            ? 'cursor-not-allowed text-emerald-900'
            : 'hover:bg-gray-100/80 cursor-pointer'
        )}
      >
        <span className="px-1.5 py-0.5 rounded bg-gray-200/70 text-[10px] font-bold text-gray-700 tracking-wide">
          {selectedCountry.iso}
        </span>
        <span className="font-mono font-bold text-gray-900">
          {selectedCountry.dial || selectedCountry.code}
        </span>
        <ChevronDown
          className={cn(
            'w-3.5 h-3.5 text-gray-400 transition-transform duration-200',
            isOpen && 'rotate-180 text-[#FF7A00]'
          )}
        />
      </button>

      {/* Phone Number Input */}
      <input
        id={id}
        type="tel"
        inputMode="numeric"
        maxLength={15}
        disabled={disabled}
        placeholder={placeholder}
        value={localNumber}
        onChange={handleNumberChange}
        className={cn(
          'w-full min-w-0 bg-transparent px-3 py-2.5 outline-none text-xs sm:text-sm rounded-r-xl',
          inputClassName
        )}
      />

      {/* Portal Dropdown Popover */}
      {isOpen &&
        createPortal(
          <div
            ref={dropdownRef}
            role="listbox"
            aria-label="Country codes"
            style={{
              position: 'fixed',
              top: `${dropdownPos.top}px`,
              left: `${Math.max(8, dropdownPos.left)}px`,
              width: `${dropdownPos.width}px`,
              zIndex: 9999,
            }}
            className="bg-white rounded-2xl border border-gray-200/90 shadow-2xl overflow-hidden animate-in fade-in duration-150"
          >
            {/* Search Box */}
            <div className="p-2 border-b border-gray-100 bg-gray-50/70">
              <div className="relative flex items-center">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search country or +code..."
                  className="w-full pl-8 pr-2.5 py-1.5 bg-white rounded-lg border border-gray-200 text-xs text-gray-800 outline-none focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/10"
                />
              </div>
            </div>

            {/* Country List */}
            <div className="max-h-56 overflow-y-auto p-1.5 space-y-0.5 overscroll-contain">
              {filteredCountries.length === 0 ? (
                <div className="py-5 text-center text-xs text-gray-400">
                  No matching country found
                </div>
              ) : (
                filteredCountries.map((country) => {
                  const dial = country.dial || country.code;
                  const isSelected = country.code === selectedCountry.code;
                  return (
                    <button
                      key={country.code}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelectCountry(country)}
                      className={cn(
                        'w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs transition-colors text-left',
                        isSelected
                          ? 'bg-[#FFF5EB] text-[#C25700] font-bold'
                          : 'text-gray-700 hover:bg-gray-50 font-medium'
                      )}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={cn(
                            'px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0',
                            isSelected
                              ? 'bg-[#FF7A00]/15 text-[#C25700]'
                              : 'bg-gray-100 text-gray-600'
                          )}
                        >
                          {country.iso}
                        </span>
                        <span className="truncate">{country.name}</span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-mono text-[11px] text-gray-500">{dial}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-[#FF7A00]" />}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default PhoneInput;
