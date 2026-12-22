import React from 'react';
import { isBiledoEnabled } from 'services/biledoFeature';
import PropTypes from 'prop-types';
import { ReactReduxContext, connect } from 'react-redux';
import { selectors as profileSelectors } from 'redux/profile';
import Button from '@material-ui/core/Button';
import Typography from '@material-ui/core/Typography';

const CatalogContext = React.createContext(null);
export const CatalogProviderRecord = CatalogContext.Consumer;
const validId = id => /^[1-9]\d*$/.test(String(id)) && Number.isSafeInteger(Number(id));
const identity = items => [...new Set(items.map(item => String(item.id)).filter(validId))].sort().join(',');

export class CatalogProviders extends React.Component {
  static contextType = ReactReduxContext;

  state = {
    key: '', records: {}, loading: true, error: false,
  };

  active = false;

  request = 0;

  componentDidMount() {
    this.active = true;
    this.load();
  }

  componentDidUpdate(previous) {
    const { kind, items } = this.props;
    if (kind !== previous.kind || identity(items) !== identity(previous.items)) this.load();
  }

  componentWillUnmount() {
    this.active = false;
    this.request += 1;
  }

  load = async () => {
    const { kind, items } = this.props;
    const ids = identity(items);
    const key = `${kind}/${ids}`;
    this.request += 1;
    const serial = this.request;
    this.setState({
      key, records: {}, loading: !!ids, error: false,
    });
    if (!ids) return;
    try {
      const { store } = this.context || {};
      const http = store && store.logicMiddleware && store.logicMiddleware.httpClient;
      if (!http) throw new Error('Brak połączenia z API');
      const parts = ids.split(',');
      const records = {};
      // Limit parallel requests and URL length; one request serves up to 200 rows.
      for (let offset = 0; offset < parts.length; offset += 200) {
        const batch = parts.slice(offset, offset + 200);
        // eslint-disable-next-line no-await-in-loop
        const { data } = await http.get(`/catalog/providers/${kind}?ids=${batch.join(',')}`);
        if (!this.active || serial !== this.request) return;
        if (!Array.isArray(data)) throw new Error('Niepoprawne dane dostawców');
        data.forEach((item) => {
          if (!item || !batch.includes(String(item.id)) || !Array.isArray(item.providers)
            || item.providers.some(provider => !provider || typeof provider.code !== 'string'
              || !provider.code || typeof provider.name !== 'string' || !provider.name
              || (provider.environment != null && typeof provider.environment !== 'string'))) {
            throw new Error('Niepoprawne dane dostawców');
          }
          records[item.id] = item;
        });
      }
      this.setState({ records, loading: false });
    } catch (error) {
      if (this.active && serial === this.request) this.setState({ loading: false, error: true });
    }
  };

  render() {
    const { kind, items, children } = this.props;
    const {
      key, records, loading, error,
    } = this.state;
    const current = key === `${kind}/${identity(items)}`;
    return (
      <CatalogContext.Provider value={{
        kind, records: current ? records : {}, loading: !current || loading,
      }}
      >
        {current && error && (
          <div role="alert" style={{ padding: '8px 12px', background: '#fff3e0' }}>
            <Typography variant="body2">
              Nie udało się odczytać dostawców i powiązań. Ich status pozostaje nieustalony.
            </Typography>
            <Button onClick={this.load}>Ponów odczyt oznaczeń</Button>
          </div>
        )}
        {children}
      </CatalogContext.Provider>
    );
  }
}

function providerName(provider) {
  const env = provider.environment === 'production' ? 'produkcja' : provider.environment;
  return `${provider.name}${env ? ` (${env})` : ''}`;
}

export function CatalogProviderLabels({ id }) {
  return (
    <CatalogContext.Consumer>
      {(context) => {
        const { kind, records, loading } = context || {};
        const record = records && records[id];
        const offer = kind === 'offers';
        const label = offer ? 'Dostawca biletów' : 'Powiązania';
        let text = loading ? 'sprawdzam…' : 'nie ustalono';
        if (record) {
          text = record.providers.length ? record.providers.map(providerName).join(' · ')
            : 'HP · brak powiązań biletowych';
          if (offer && !record.providers.length) text = 'nie przypisano';
        }
        return (
          <Typography component="div" variant="caption" style={{ marginTop: 4, overflowWrap: 'anywhere' }}>
            {`${label}: `}
            <strong>{text}</strong>
          </Typography>
        );
      }}
    </CatalogContext.Consumer>
  );
}

const ImportLink = connect((state) => {
  const profile = profileSelectors.getProfile(state);
  return { allowed: !!(profile && profile.roles && profile.roles.some(role => ['ADMIN', 'ROOT'].includes(role))) };
})(({ allowed, id }) => (allowed ? (
  <Button color="primary" href={`/helpdesk/integrations/biledo?period=${id}`}>Importuj oferty z Biledo</Button>
) : null));

export function CatalogProviderDetails({ kind, id }) {
  if (!validId(id)) return null;
  return (
    <CatalogProviders kind={kind} items={[{ id }]}>
      <section
        aria-label="Systemy biletowe"
        style={{
          padding: 12, margin: '12px 0', background: '#edf7f5', borderLeft: '3px solid #008577',
        }}
      >
        <CatalogProviderLabels id={id} />
        {kind === 'sights' && isBiledoEnabled() && (
          <CatalogProviderRecord>
            {({ records }) => (records[id] && records[id].providers.some(p => p.code === 'BILEDO')
              ? <ImportLink id={id} /> : null)}
          </CatalogProviderRecord>
        )}
        {kind !== 'offers' && (
          <Typography variant="caption" component="div">
            Rekord HP. Powiązania obejmują przypisane systemy i dostawców jego ofert.
          </Typography>
        )}
      </section>
    </CatalogProviders>
  );
}

CatalogProviders.propTypes = {
  kind: PropTypes.oneOf(['partners', 'sights', 'offers']).isRequired,
  items: PropTypes.arrayOf(PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  })).isRequired,
  children: PropTypes.node.isRequired,
};
CatalogProviderLabels.propTypes = {
  id: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
};
CatalogProviderDetails.propTypes = {
  kind: PropTypes.oneOf(['partners', 'sights', 'offers']).isRequired,
  id: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
};
CatalogProviderDetails.defaultProps = { id: null };
