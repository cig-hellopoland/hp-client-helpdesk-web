import React from 'react';
import PropTypes from 'prop-types';

export default function ExternalCatalogLinkBadge({ item, venueRef }) {
  const valid = Array.isArray(item.hpLinks) && item.hpLinks.every(link => link
    && Number.isSafeInteger(link.id) && link.id > 0 && typeof link.name === 'string'
    && typeof link.venueRef === 'string' && typeof link.requiresReview === 'boolean');
  const all = valid ? item.hpLinks : [];
  const links = venueRef ? all.filter(link => link.venueRef === venueRef) : all;
  const otherVenue = !links.length && all.length > 0;
  const review = links.some(link => link.requiresReview);
  const ids = [...new Set(links.map(link => link.id))];
  let label = 'Powiązanie HP: nie ustalono';
  if (valid) {
    if (otherVenue) {
      label = all.some(link => !link.venueRef)
        ? 'Połączone z HP · sprawdź obiekt' : 'Połączone z HP w innym obiekcie';
    } else if (!ids.length) label = 'Niepołączone z HP';
    else {
      label = `Połączone z HP ${ids.join(', ')}`;
      if (review) label += ' · sprawdź powiązanie';
    }
  }
  const linked = ids.length > 0 && !review;
  const warning = review || otherVenue;
  let background = '#eef1f3';
  let color = '#58646b';
  if (warning) { background = '#fff3d6'; color = '#805600'; }
  if (linked) { background = '#e0f2eb'; color = '#176647'; }
  return (
    <span
      role="status"
      title={all.map(link => `HP ${link.id} · ${link.name}`).join('\n') || label}
      style={{
        display: 'inline-block',
        marginTop: 6,
        padding: '3px 8px',
        borderRadius: 12,
        fontSize: 12,
        lineHeight: '18px',
        fontWeight: linked || warning ? 600 : 400,
        background,
        color,
        overflowWrap: 'anywhere',
      }}
    >
      {label}
    </span>
  );
}

ExternalCatalogLinkBadge.propTypes = {
  item: PropTypes.shape({ hpLinks: PropTypes.arrayOf(PropTypes.shape({})) }).isRequired,
  venueRef: PropTypes.string,
};
ExternalCatalogLinkBadge.defaultProps = { venueRef: null };
