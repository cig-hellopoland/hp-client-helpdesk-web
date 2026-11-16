import React from 'react';
import SightEventEdit from 'views/Market/SightEvents/SightEventEdit';

const SightEventCreatePage = props => <SightEventEdit key={`${props.partnerId}:${props.sightId}`} {...props} />;

SightEventCreatePage.getInitialProps = ({ query }) => ({
  itemId: null,
  partnerId: +query.partnerId || null,
  returnTo: query.returnTo || null,
  sightId: +query.sightId || null,
});

export default SightEventCreatePage;
