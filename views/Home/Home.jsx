import React from 'react';
import PropTypes from 'prop-types';
import { compose } from 'redux';
import { connect } from 'react-redux';
import Button from '@material-ui/core/Button';
import withStyles from '@material-ui/core/styles/withStyles';
import Typography from '@material-ui/core/Typography';
import Link from 'next/link';
import Layout from 'components/Layout';
import withAuth from 'services/auth/withAuth';
import { selectors as profileSelectors } from 'redux/profile';
import SalesExport from './components/SalesExport';
import PromotedSightEvents from './components/PromotedSightEvents';
import MailingForm from './components/MailingForm';
import TicketLookupContainer from './components/MailingForm/TicketLookup';
import SalesReport from './components/SalesReport';

const styles = {
  content: {
    padding: 16,
    fontFamily: 'Roboto, Helvetica, Arial, sans-serif',
  },
  tools: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 3fr) minmax(0, 2fr)',
    gap: '16px',
    '@media (max-width: 1080px)': { gridTemplateColumns: 'minmax(0, 1fr)' },
  },
  panel: {
    minWidth: 0,
    padding: '16px 20px',
    backgroundColor: '#fff',
    border: '1px solid #dce3eb',
    borderRadius: 4,
    overflowWrap: 'anywhere',
  },
  fullWidth: { gridColumn: '1 / -1' },
};

const Home = ({ classes, profile }) => {
  const roles = (profile && profile.roles) || [];
  const funding = roles.some(role => ['ADMIN', 'ROOT'].includes(role));
  const technicalOnly = roles.length === 1 && roles.includes('HELPDESK_TECHNICAL');

  if (technicalOnly) {
    return (
      <Layout>
        <div className={classes.content}>
          <Typography variant="h6" gutterBottom>Panel techniczny</Typography>
          <Link href="/helpdesk/technical" passHref>
            <Button component="a" variant="contained" color="primary">Przejdź do stanu systemu</Button>
          </Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className={classes.content}>
        <div className={classes.tools}>
          <section className={classes.panel} aria-labelledby="dashboard-statistics">
            <Typography id="dashboard-statistics" variant="h6" component="h2" gutterBottom>
              Statystyki sprzedaży
            </Typography>
            <SalesExport funding={funding} />
          </section>
          <section className={classes.panel} aria-labelledby="dashboard-mail">
            <Typography id="dashboard-mail" variant="h6" component="h2" gutterBottom>
              Wyślij email z produktami
            </Typography>
            {roles.some(role => ['ADMIN', 'ROOT', 'HELPDESK_SUPPORT'].includes(role))
              ? <TicketLookupContainer /> : <MailingForm />}
          </section>
          <section className={`${classes.panel} ${classes.fullWidth}`} aria-labelledby="dashboard-promoted">
            <PromotedSightEvents />
          </section>
          <section className={`${classes.panel} ${classes.fullWidth}`} aria-labelledby="dashboard-sales">
            <SalesReport key={funding ? 'funding' : 'standard'} funding={funding} />
          </section>
        </div>
      </div>
    </Layout>
  );
};

Home.propTypes = {
  classes: PropTypes.shape({}).isRequired,
  profile: PropTypes.shape({}).isRequired,
};

const mapStateToProps = state => ({
  profile: profileSelectors.getProfile(state),
});

export default compose(
  withAuth(),
  connect(mapStateToProps),
  withStyles(styles, { name: 'HpDashboard' }),
)(Home);
