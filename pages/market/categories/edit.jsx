import React from 'react';
import CategoriesEdit from 'views/Market/Categories/CategoriesEdit';

const CategoryEditPage = props => <CategoriesEdit key={props.itemId} {...props} />;

CategoryEditPage.getInitialProps = ({ query }) => {
  const { itemId } = query;

  return { itemId: +itemId || null };
};

export default CategoryEditPage;
