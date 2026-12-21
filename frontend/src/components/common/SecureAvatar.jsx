import { useEffect, useState } from 'react';
import { studentProfileApi } from '../../services/domainServices';
import { getInitials } from '../../utils/formatters';

export function SecureAvatar({ name = '', photoEndpoint = '', size = 'md', className = '' }) {
  const [blobUrl, setBlobUrl] = useState('');

  useEffect(() => {
    let active = true;
    let createdUrl = '';
    if (!photoEndpoint || !photoEndpoint.startsWith('/api/v1/student-profile/photo/')) {
      setBlobUrl('');
      return undefined;
    }
    studentProfileApi
      .fetchProtectedBlob(photoEndpoint)
      .then((blob) => {
        if (!active) return;
        createdUrl = URL.createObjectURL(blob);
        setBlobUrl(createdUrl);
      })
      .catch(() => {
        if (active) setBlobUrl('');
      });
    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [photoEndpoint]);

  const sizeClass =
    size === 'sm'
      ? 'w-7 h-7 text-[11px] rounded-full'
      : size === 'lg'
      ? 'w-20 h-20 text-2xl rounded-[22px]'
      : size === 'xl'
      ? 'w-24 h-24 text-3xl rounded-[26px]'
      : 'w-14 h-14 text-lg rounded-2xl';

  if (blobUrl) {
    return (
      <img
        src={blobUrl}
        alt={name || 'Profile'}
        className={`${sizeClass} object-cover shrink-0 shadow-sm border ${className}`}
        style={{ borderColor: 'var(--glass-border)' }}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} flex items-center justify-center font-bold text-white shrink-0 shadow-sm ${className}`}
      style={{
        background: 'var(--accent-gradient)',
      }}
    >
      {getInitials(name)}
    </div>
  );
}
