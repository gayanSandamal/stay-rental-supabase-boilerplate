'use client';

import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useRouter, useSearchParams } from 'next/navigation';
import { FormBuilder, FormConfig } from '@/components/form-builder';
import { formConfigs } from '@/lib/forms';
import { Button } from '@/components/ui/button';
import { X, SlidersHorizontal } from 'lucide-react';
import { FILTER_KEYS, isBooleanFilterKey } from '@/lib/listings/filter-params';

import { Tr, useTr } from '@/lib/i18n/client';
import { msg } from '@/lib/i18n/msg';
interface FilterModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function FilterModal({ isOpen, onClose }: FilterModalProps) {
  const router = useRouter();
  const tr = useTr();
  const searchParams = useSearchParams();

  // Get all possible filter keys

  // Get initial values from URL params
  const getInitialValues = () => {
    const values: Record<string, any> = {};
    const keys = FILTER_KEYS;
    
    keys.forEach(key => {
      const value = searchParams.get(key);
      if (value !== null) {
        if (isBooleanFilterKey(key)) {
          values[key] = value === 'true';
        } else {
          values[key] = value || '';
        }
      } else {
        if (key === 'sortBy') {
          values[key] = '';
        } else if (isBooleanFilterKey(key)) {
          values[key] = false;
        } else {
          values[key] = '';
        }
      }
    });
    
    return values;
  };

  const [defaultValues, setDefaultValues] = useState(getInitialValues());

  // Update default values when URL params change
  useEffect(() => {
    setDefaultValues(getInitialValues());
  }, [searchParams]);

  const applyFilters = (filters: Record<string, any>) => {
    const params = new URLSearchParams();
    const keys = FILTER_KEYS;
    
    keys.forEach(key => {
      const value = filters[key];
      if (value !== undefined && value !== null && value !== '' && value !== false) {
        if (typeof value === 'boolean') {
          if (value === true) {
            params.set(key, 'true');
          }
        } else {
          params.set(key, String(value));
        }
      }
    });

    const currentPath = window.location.pathname;
    const queryString = params.toString();
    
    router.replace(queryString ? `${currentPath}?${queryString}` : currentPath, { scroll: false });
    
    // Dispatch custom event to update listings grid
    window.dispatchEvent(new CustomEvent('updateFilters', { detail: filters }));
    
    // Close modal after applying
    onClose();
  };

  const clearFilters = () => {
    const clearedFilters: Record<string, any> = {};
    const keys = FILTER_KEYS;
    
    keys.forEach(key => {
      if (key === 'sortBy') {
        clearedFilters[key] = '';
      } else if (isBooleanFilterKey(key)) {
        clearedFilters[key] = false;
      } else {
        clearedFilters[key] = '';
      }
    });
    
    setDefaultValues(clearedFilters);
    const currentPath = window.location.pathname;
    router.replace(currentPath, { scroll: false });
    
    window.dispatchEvent(new CustomEvent('updateFilters', { detail: clearedFilters }));
    onClose();
  };

  const hasActiveFilters = Array.from(searchParams.keys()).length > 0;

  // Custom form config
  const filterFormConfig: FormConfig = {
    ...formConfigs.filter,
    title: undefined, // the dialog header already says it
    defaultValues,
    onSubmit: (data) => {
      applyFilters(data);
    },
    submitButton: {
      label: msg('Apply Filters'),
      className: 'hidden',
    },
    cancelButton: {
      show: false,
    },
  };

  const bodyRef = useRef<HTMLDivElement>(null);

  // Lock the page behind the sheet and let Escape close it.
  useEffect(() => {
    if (!isOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Portalled: the search bar that opens this is sticky with a z-index, which
  // makes a stacking context the site header would otherwise paint over.
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={tr('Filter listings')}
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center"
    >
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative z-50 w-full max-w-4xl max-h-[92dvh] sm:max-h-[90vh] sm:mx-4 bg-white rounded-t-2xl sm:rounded-lg shadow-xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 sm:p-6 border-b">
          <div className="flex items-center gap-2 sm:gap-3">
            <SlidersHorizontal className="h-5 w-5 text-gray-600" />
            <h2 className="text-lg sm:text-xl font-semibold text-gray-900"><Tr>Filters</Tr></h2>
            {hasActiveFilters && (
              <span className="text-sm bg-teal-100 text-teal-900 px-2 py-1 rounded-full">
                <Tr vars={{ n: Array.from(searchParams.keys()).length }}>{'{n} active'}</Tr>
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {hasActiveFilters && (
              <Button
                variant="outline"
                size="sm"
                onClick={clearFilters}
              >
                <Tr>Clear All</Tr>
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-10 w-10 p-0"
              aria-label={tr('Close filters')}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Content - Scrollable */}
        <div ref={bodyRef} className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
          <FormBuilder config={filterFormConfig} />
        </div>

        {/* Footer */}
        <div className="border-t px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:p-6 flex justify-end gap-3">
          <Button
            variant="outline"
            onClick={onClose}
            className="h-11 sm:h-9"
          >
            <Tr>Cancel</Tr>
          </Button>
          <Button
            onClick={() => {
              // THIS form. `document.querySelector('form')` found the page's
              // search box first, so Apply silently did nothing on /listings.
              bodyRef.current?.querySelector('form')?.requestSubmit();
            }}
            className="bg-teal-800 hover:bg-teal-900 h-11 flex-1 sm:h-9 sm:flex-none"
          >
            <Tr>Apply Filters</Tr>
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
