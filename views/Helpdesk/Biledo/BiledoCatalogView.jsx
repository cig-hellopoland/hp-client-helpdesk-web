import React from 'react';
import PropTypes from 'prop-types';
import { connect } from 'react-redux';
import Grid from '@material-ui/core/Grid';
import Typography from '@material-ui/core/Typography';
import Layout from 'components/Layout';
import { selectors as profileSelectors } from 'redux/profile';
import withAuth from 'services/auth/withAuth';
import CatalogList from './BiledoCatalogList';
import BiledoDraftForm from './BiledoDraftForm';
import BiledoLinkForm from './BiledoLinkForm';
import BiledoOrderPanel from './BiledoOrderPanel';

const api = '/integrations/biledo';
const dateTime = new Intl.DateTimeFormat('pl-PL', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Europe/Warsaw',
});

function formatDateTime(value) {
  const date = new Date(value);
  return value && !Number.isNaN(date.getTime()) ? dateTime.format(date) : 'Brak daty';
}

function availability(value) {
  if (value === true) return 'Dostępne w katalogu';
  if (value === false) return 'Niedostępne w katalogu';
  return null;
}

function priceLabel(item) {
  const parts = [];
  if (typeof item.price === 'number') parts.push(`Cena B2B: ${item.price.toLocaleString('pl-PL')}`);
  if (Number.isFinite(item.minimum_quantity)) parts.push(`Min. ${item.minimum_quantity} szt.`);
  if (Number.isFinite(item.maximum_quantity)) parts.push(`Maks. ${item.maximum_quantity} szt.`);
  return parts.join(' · ');
}

class BiledoCatalogView extends React.Component {
  state = {
    partner: null,
    event: null,
    term: null,
    variant: null,
    venue: null,
    linkedSight: null,
    linkedPartner: null,
  };

  render() {
    const { profile } = this.props;
    const {
      partner, event, term, variant, venue, linkedSight, linkedPartner,
    } = this.state;
    const roles = (profile && profile.roles) || [];
    const allowed = roles.some(role => role === 'ADMIN' || role === 'ROOT');
    const partnerPath = partner && `${api}/partners/${partner.uuid}`;
    return (
      <Layout>
        <Typography variant="h4" component="h1" gutterBottom>Integracje · Biledo</Typography>
        {!allowed && (
        <Typography>Do przeglądania katalogu potrzebne są uprawnienia administratora.</Typography>
        )}
        {allowed && (
        <Grid container spacing={16}>
          <Grid item xs={12} md={5}>
            <BiledoOrderPanel />
            <CatalogList
              title="Partnerzy Biledo"
              path={`${api}/partners`}
              selected={partner && partner.uuid}
              secondary={item => availability(item.available)}
              onSelect={item => this.setState({
                partner: item,
                event: null,
                term: null,
                variant: null,
                venue: null,
                linkedSight: null,
                linkedPartner: null,
              })}
            />
            {partner && (
              <BiledoLinkForm
                key={partner.uuid}
                partner
                name={partner.name || partner.uuid}
                path={`${partnerPath}/link`}
                onLinked={item => this.setState({ linkedPartner: item })}
              />
            )}
            {partner && (
              <CatalogList
                key={`${partnerPath}/venues`}
                title={`Miejsca · ${partner.name || partner.uuid}`}
                path={`${partnerPath}/venues`}
                secondary={item => [item.city, item.address].filter(Boolean).join(', ')}
                selected={venue && venue.uuid}
                onSelect={item => this.setState({ venue: item, linkedSight: null })}
              />
            )}
            {venue && (
              <BiledoLinkForm
                key={`${venue.uuid}/${linkedPartner ? linkedPartner.id : ''}`}
                name={venue.name || venue.uuid}
                path={`${partnerPath}/venues/${venue.uuid}/link`}
                onLinked={item => this.setState({ linkedSight: item })}
              />
            )}
          </Grid>
          <Grid item xs={12} md={7}>
            {!partner && (
              <Typography>Wybierz partnera, aby zobaczyć jego miejsca i wydarzenia.</Typography>
            )}
            {partner && (
              <CatalogList
                key={`${partnerPath}/events`}
                title={`Wydarzenia · ${partner.name || partner.uuid}`}
                path={`${partnerPath}/events`}
                selected={event && event.uuid}
                secondary={item => [
                  availability(item.available),
                  Array.isArray(item.required_regulations_uuids)
                    && item.required_regulations_uuids.length > 0
                    ? 'Wymagane regulaminy' : null,
                ].filter(Boolean).join(' · ')}
                onSelect={item => this.setState({ event: item, term: null, variant: null })}
              />
            )}
            {event && (
              <CatalogList
                key={`${partnerPath}/events/${event.uuid}/terms`}
                title={`Terminy · ${event.name || event.uuid}`}
                path={`${partnerPath}/events/${event.uuid}/terms`}
                selected={term && term.uuid}
                primary={item => formatDateTime(item.start)}
                secondary={item => [
                  item.end && `do ${formatDateTime(item.end)}`,
                  availability(item.available),
                ].filter(Boolean).join(' · ')}
                onSelect={item => this.setState({ term: item, variant: null })}
              />
            )}
            {term && (
              <CatalogList
                key={term.uuid}
                title={`Cennik B2B · ${formatDateTime(term.start)}`}
                path={`${api}/terms/${term.uuid}/prices`}
                secondary={priceLabel}
                paged={false}
                selected={variant && variant.uuid}
                onSelect={item => this.setState({ variant: item })}
              />
            )}
            {variant && (
              <BiledoDraftForm
                key={`${term.uuid}/${variant.uuid}/${linkedSight ? linkedSight.id : ''}`}
                partner={partner}
                event={event}
                term={term}
                variant={variant}
                linkedSight={term.venue_uuid && venue && term.venue_uuid === venue.uuid
                  ? linkedSight : null}
              />
            )}
          </Grid>
        </Grid>
        )}
      </Layout>
    );
  }
}

BiledoCatalogView.propTypes = {
  profile: PropTypes.shape({
    roles: PropTypes.arrayOf(PropTypes.string),
  }),
};

BiledoCatalogView.defaultProps = { profile: null };

const mapStateToProps = state => ({ profile: profileSelectors.getProfile(state) });

export default withAuth()(connect(mapStateToProps)(BiledoCatalogView));
