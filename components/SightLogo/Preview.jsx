import React, { useState } from 'react';
import PropTypes from 'prop-types';
import logos from './wpLogos.json';

function wordpressLogo(name) {
  const file = logos[name.trim().toLowerCase()];
  if (typeof file !== 'string' || typeof window === 'undefined') return null;
  const site = window.location.hostname === 'helpdesk.hello-poland.pl'
    ? 'https://hello-poland.pl' : 'https://t1.hello-poland.pl';
  return `${site}/wp-content/themes/hello/assets/gift-sale/logo-atrakcji/${file}.png`;
}

export default function Preview({ name, logoUrl, large }) {
  const [failed, setFailed] = useState([]);
  const wp = wordpressLogo(name);
  const own = logoUrl && !failed.includes(logoUrl);
  const src = own ? logoUrl : wp && !failed.includes(wp) && wp;
  const source = own ? 'Logo obiektu' : 'Logo z WordPressa';
  const label = src ? source : 'Brak logo';
  const box = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: large ? 158 : 74,
    height: large ? 88 : 46,
    flexShrink: 0,
    padding: 5,
    boxSizing: 'border-box',
    borderRadius: 5,
    border: '1px solid #d5dfe6',
    background: src ? '#fff' : '#f5f8fa',
    color: '#526377',
    fontSize: large ? 14 : 12,
    textAlign: 'center',
    lineHeight: 1.25,
  };
  return (
    <span style={box} title={label}>
      {src ? (
        <img
          key={src}
          alt={`${source} – ${name}`}
          loading="lazy"
          src={src}
          style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
          onError={() => setFailed(errors => [...errors, src])}
        />
      ) : label}
    </span>
  );
}

Preview.propTypes = {
  name: PropTypes.string.isRequired,
  logoUrl: PropTypes.string,
  large: PropTypes.bool,
};
Preview.defaultProps = { logoUrl: null, large: false };
