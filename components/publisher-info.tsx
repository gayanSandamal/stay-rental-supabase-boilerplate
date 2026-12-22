import { Building2, User, Calendar } from 'lucide-react';
import { VerificationBadges } from './verification-badges';

import { LocalDate, Tr } from '@/lib/i18n/client';
interface PublisherInfoProps {
  publisherName: string;
  publisherType: 'individual' | 'business';
  teamMemberName?: string | null;
  /** Real owner's name when listed by Easy Rent Operations on their behalf. */
  sourceContactName?: string | null;
  createdAt: Date | string;
  size?: 'sm' | 'md' | 'lg';
  showDate?: boolean;
  landlordPlanTier?: string | null;
  landlordPlanExpiresAt?: string | Date | null;
  /** Distinct claims — see components/verification-badges.tsx. */
  kycVerified?: boolean | null;
  whatsappVerified?: boolean | null;
}

export function PublisherInfo({
  publisherName,
  publisherType,
  teamMemberName,
  sourceContactName,
  createdAt,
  size = 'sm',
  showDate = true,
  landlordPlanTier,
  landlordPlanExpiresAt,
  kycVerified,
  whatsappVerified,
}: PublisherInfoProps) {
  const isAgency = landlordPlanTier === 'agency' && (!landlordPlanExpiresAt || new Date(landlordPlanExpiresAt) > new Date());
  const iconSize = size === 'lg' ? 'h-5 w-5' : size === 'md' ? 'h-4 w-4' : 'h-3 w-3';
  const textSize = size === 'lg' ? 'text-base' : size === 'md' ? 'text-sm' : 'text-xs';
  const dateSize = size === 'lg' ? 'text-sm' : size === 'md' ? 'text-xs' : 'text-xs';

  // "Green Lanka … From Green Lanka" says nothing twice.
  const showSourceContact =
    !!sourceContactName &&
    sourceContactName.trim().toLowerCase() !== publisherName.trim().toLowerCase();

  return (
    <div className="space-y-1 min-w-0">
      <div className="flex items-center flex-wrap gap-2">
        {publisherType === 'business' ? (
          <Building2 className={`${iconSize} text-teal-800`} />
        ) : (
          <User className={`${iconSize} text-gray-600`} />
        )}
        <span className={`${textSize} font-medium text-gray-700`}>
          {publisherName}
        </span>
        <VerificationBadges kycVerified={kycVerified} whatsappVerified={whatsappVerified} />
        {isAgency && (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 text-[10px] font-semibold">
            <Building2 className="h-2.5 w-2.5" /> <Tr>Agency</Tr>
          </span>
        )}
      </div>
      <div className={`flex flex-wrap items-center gap-x-3 gap-y-0.5 ml-5 ${dateSize} text-gray-500`}>
      {teamMemberName && <span><Tr vars={{ name: teamMemberName }}>{'by {name}'}</Tr></span>}
      {showSourceContact && <span><Tr vars={{ name: sourceContactName }}>{'From {name}'}</Tr></span>}
      {showDate && (
        <div className="flex items-center gap-1">
          <Calendar className={`${iconSize} text-gray-400`} />
          <span className={`${dateSize} text-gray-500`}>
            <LocalDate value={createdAt} />
          </span>
        </div>
      )}
      </div>
    </div>
  );
}

