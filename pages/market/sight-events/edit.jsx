import React from 'react';
import SightEventEdit from 'views/Market/SightEvents/SightEventEdit';

const SightEventEditPage = props => <SightEventEdit key={props.itemId} {...props} />;

SightEventEditPage.getInitialProps = ({ query }) => {
  const { itemId, partnerId, sightId } = query;

  return {
    itemId: +itemId || null,
    partnerId: +partnerId || null,
    sightId: +sightId || null,
  };
};

export default SightEventEditPage;
