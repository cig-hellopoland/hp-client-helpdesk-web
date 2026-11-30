import React from 'react';
import PropTypes from 'prop-types';

// Scroll regions need keyboard focus even though they are not form controls.
/* eslint-disable jsx-a11y/no-noninteractive-tabindex */
function BiledoScrollArea({ label, children }) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      style={{
        maxHeight: 'min(420px, 55vh)',
        overflowY: 'auto',
        overscrollBehavior: 'contain',
        scrollbarGutter: 'stable',
        overflowWrap: 'anywhere',
        padding: 2,
      }}
    >
      {children}
    </div>
  );
}
/* eslint-enable jsx-a11y/no-noninteractive-tabindex */

BiledoScrollArea.propTypes = {
  label: PropTypes.string.isRequired,
  children: PropTypes.node.isRequired,
};

export default BiledoScrollArea;
