import React, { useContext } from 'react';
import { compose } from 'redux';
import { connect, ReactReduxContext } from 'react-redux';
import Layout from 'components/Layout';
import withAuth from 'services/auth/withAuth';
import { selectors as profileSelectors } from 'redux/profile';
import { canManage } from './voucher';
import Panel from './Panel';

function GiftVouchers({ profile }) {
  const { store } = useContext(ReactReduxContext);
  return (
    <Layout>
      {canManage(profile) ? (
        <Panel http={store.logicMiddleware.httpClient} />
      ) : (
        <p>Brak dostępu do modułu bonów.</p>
      )}
    </Layout>
  );
}
export default compose(
  withAuth(),
  connect((state) => ({ profile: profileSelectors.getProfile(state) }))
)(GiftVouchers);
