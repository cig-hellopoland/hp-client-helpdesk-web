import React from 'react';
import TagsEdit from 'views/Market/Tags/TagsEdit';

const TagEditPage = props => <TagsEdit key={props.itemId} {...props} />;

TagEditPage.getInitialProps = ({ query }) => {
  const { itemId } = query;

  return { itemId: +itemId || null };
};

export default TagEditPage;
