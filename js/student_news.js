function truncate(text, len) {
  if (!text) return '';
  if (text.length <= len) return text;
  return text.slice(0, len).trim() + '…';
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-ZA', {
    day: 'numeric',
    month: 'short',
  });
}

function formatRelativeTime(iso) {
  const now = Date.now();
  const then = new Date(iso).getTime();
  const diffMs = now - then;
  const diffMin = Math.floor(diffMs / (1000 * 60));
  const diffHr  = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDay = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMin < 1) return 'just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  if (diffDay === 1) return 'yesterday';
  if (diffDay < 7) return `${diffDay}d ago`;
  if (diffDay < 30) return `${Math.floor(diffDay / 7)}w ago`;
  return new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' });
}

function mapFacultyToKey(facultyName) {
  if (!facultyName) return 'ict';
  const f = facultyName.toLowerCase();
  if (f.includes('ict') || f.includes('information')) return 'ict';
  if (f.includes('science'))     return 'science';
  if (f.includes('engineering')) return 'engineering';
  if (f.includes('humanities'))  return 'humanities';
  if (f.includes('management'))  return 'management';
  if (f.includes('economics') || f.includes('finance')) return 'management';
  if (f.includes('arts'))        return 'humanities';
  return 'ict';
}

// ============================================================
//  Escape key closes modal
// ============================================================
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !detailModal.classList.contains('hidden')) {
    closeDetailModal();
  }
});

// ============================================================
//  Initial render
// ============================================================
renderNews();