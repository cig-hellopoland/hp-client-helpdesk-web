import React from 'react';
import { isBiledoEnabled } from 'services/biledoFeature';
import PropTypes from 'prop-types';
import Button from '@material-ui/core/Button';
import Typography from '@material-ui/core/Typography';
import {
  CatalogProviders, CatalogProviderRecord, CatalogProviderLabels,
} from 'components/CatalogProviders';
import TicketPoolDefinitionsList from './TicketPoolDefinitionsList';

export default function OfferTicketPools(props) {
  const { sightEventId } = props;
  return (
    <CatalogProviders kind="offers" items={[{ id: sightEventId }]}>
      <CatalogProviderRecord>
        {({ records, loading }) => {
          const record = records[sightEventId];
          const providers = record && record.providers;
          const ht = providers && providers.length > 0
            && providers.every(provider => provider.code === 'HELLOTICKET');
          if (ht) return <TicketPoolDefinitionsList {...props} />;
          if (loading || !providers || !providers.length) {
            return (
              <Typography style={{ padding: 16 }} role="status">
                {loading ? 'Sprawdzam dostawcę biletów…'
                  : 'Nie ustalono dostawcy biletów. Dodawanie pul HT jest niedostępne.'}
              </Typography>
            );
          }
          const biledo = providers.every(provider => provider.code === 'BILEDO');
          if (!isBiledoEnabled() && providers.some(provider => provider.code === 'BILEDO')) {
            return (
              <section aria-label="Terminy i bilety dostawcy" style={{ padding: 16 }}>
                <CatalogProviderLabels id={sightEventId} />
                <Typography>Integracja Biledo jest wyłączona w Helpdesku. Pule HelloTicket są niedostępne dla tej oferty.</Typography>
              </section>
            );
          }
          return (
            <section aria-label="Terminy i bilety dostawcy" style={{ padding: 16 }}>
              <Typography variant="h6" gutterBottom>Terminy i bilety dostawcy</Typography>
              <CatalogProviderLabels id={sightEventId} />
              <Typography style={{ marginTop: 12 }}>
                Ta oferta korzysta z biletów dostawcy zewnętrznego.
                Nie tworzymy dla niej pul HelloTicket.
                Terminy i rodzaje biletów wybierasz z katalogu dostawcy w zakładce Integracje.
              </Typography>
              <Typography style={{ marginTop: 8 }}>
                {`Oferta HP: ${sightEventId}. `}
                Aby uruchomić sprzedaż, dodaj wariant do tej oferty, ustaw cenę detaliczną,
                włącz wariant i osobno zatwierdź publikację oferty.
              </Typography>
              {biledo && (
                <Button href="/helpdesk/integrations/biledo" color="primary" style={{ marginTop: 12 }}>
                  Przejdź do integracji Biledo
                </Button>
              )}
            </section>
          );
        }}
      </CatalogProviderRecord>
    </CatalogProviders>
  );
}

OfferTicketPools.propTypes = {
  sightEventId: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
};
