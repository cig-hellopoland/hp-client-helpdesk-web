import React from 'react';
import PropTypes from 'prop-types';
import { compose } from 'redux';
import { connect, ReactReduxContext } from 'react-redux';
import DateFnsUtils from '@date-io/date-fns';
import DatePicker from 'material-ui-pickers/DatePicker';
import MuiPickersUtilsProvider from 'material-ui-pickers/MuiPickersUtilsProvider';
import format from 'date-fns/format';
import withStyles from '@material-ui/core/styles/withStyles';
import Button from '@material-ui/core/Button';
import Grid from '@material-ui/core/Grid';
import Typography from '@material-ui/core/Typography';

const REPORT_TYPES = {
  INSTANCE: 'INSTANCE',
  PERIOD: 'PERIOD',
};

const styles = theme => ({
  exports: {
    display: 'flex',
    gap: '16px',
    flexWrap: 'wrap',
    '& > div': { flex: '1 1 208px', minWidth: 0 },
    '& > div:first-child': { flex: '3 1 320px' },
  },
  datePicker: {
    marginRight: theme.spacing.unit * 2,
    width: 100,
  },
  downloadBtn: {
    alignSelf: 'flex-end',
    marginBottom: theme.spacing.unit * 0.75,
  },
});

class SalesExport extends React.Component {
  state = {
    fromDate: (new Date()).setMonth((new Date()).getMonth() - 1),
    toDate: new Date(),
    instanceFromDate: new Date(),
    downloadingReportType: null,
    errorMessage: '',
  };

  csvPeriodRef = React.createRef();

  csvInstanceRef = React.createRef();

  handleDateChange = (key, value) => this.setState({ [key]: value });

  handleSubmit = (type, csvRef, store, funding = false) => {
    const { logicMiddleware } = store;
    const { httpClient } = logicMiddleware || {};

    let href = '/analytics/orders';
    let downloadSuffix = '';

    if (type === REPORT_TYPES.INSTANCE) {
      const { instanceFromDate } = this.state;
      const formattedFromDate = format(instanceFromDate, 'yyyy-MM-dd');

      href = `${href}?fromDate=${formattedFromDate}`;
      downloadSuffix = formattedFromDate.replace(/-/g, '');
    } else {
      const { fromDate, toDate } = this.state;
      const formattedFromDate = format(fromDate, 'yyyy-MM-dd');
      const formattedToDate = format(toDate, 'yyyy-MM-dd');

      href = `${href}?fromDate=${formattedFromDate}&toDate=${formattedToDate}`;
      downloadSuffix = `${formattedFromDate.replace(/-/g, '')}-${formattedToDate.replace(/-/g, '')}`;
    }

    const { funding: canExportFunding } = this.props;
    if (funding && canExportFunding) {
      href += '&format=funding-v1';
      downloadSuffix += '-platnosci';
    }

    this.setState({
      downloadingReportType: type,
      errorMessage: '',
    });

    httpClient
      .get(href, { responseType: 'blob' })
      .then((response) => {
        const hiddenAnchor = csvRef.current;
        const blob = new Blob([response.data], { type: 'application/octet-stream' });
        const objectUrl = URL.createObjectURL(blob);

        hiddenAnchor.href = objectUrl;
        hiddenAnchor.download = `hp-sales_${downloadSuffix}.csv`;
        hiddenAnchor.click();
        URL.revokeObjectURL(objectUrl);
        this.setState({ downloadingReportType: null });
      })
      .catch(() => {
        this.setState({
          downloadingReportType: null,
          errorMessage: 'Nie udało się pobrać raportu sprzedaży.',
        });
      });
  };

  render() {
    const {
      downloadingReportType,
      errorMessage,
      fromDate,
      instanceFromDate,
      toDate,
    } = this.state;
    const { classes, funding } = this.props;

    return (
      <ReactReduxContext.Consumer>
        {({ store }) => (
          <MuiPickersUtilsProvider utils={DateFnsUtils}>
            <div className={classes.exports}>
              <div>
                <Typography>
                  Sprzedaż w okresie
                </Typography>
                <Grid container>
                  <DatePicker
                    className={classes.datePicker}
                    format="dd.MM.yyyy"
                    label="Od"
                    margin="normal"
                    maxDate={toDate}
                    onChange={date => this.handleDateChange('fromDate', date)}
                    value={fromDate}
                  />
                  <DatePicker
                    className={classes.datePicker}
                    format="dd.MM.yyyy"
                    label="Do"
                    margin="normal"
                    minDate={fromDate}
                    onChange={date => this.handleDateChange('toDate', date)}
                    value={toDate}
                  />
                  <Button
                    className={classes.downloadBtn}
                    color="secondary"
                    disabled={Boolean(downloadingReportType)}
                    onClick={() => {
                      this.handleSubmit(REPORT_TYPES.PERIOD, this.csvPeriodRef, store);
                    }}
                  >
                    {downloadingReportType === REPORT_TYPES.PERIOD ? 'Pobieranie...' : 'Pobierz'}
                  </Button>
                  {funding && (
                    <Button
                      className={classes.downloadBtn}
                      color="secondary"
                      disabled={Boolean(downloadingReportType)}
                      onClick={() => this.handleSubmit(
                        REPORT_TYPES.PERIOD, this.csvPeriodRef, store, true,
                      )}
                    >
                      Pobierz z podziałem płatności
                    </Button>
                  )}
                  <a style={{ display: 'none' }} href="/" ref={this.csvPeriodRef}>ref</a>
                </Grid>
              </div>
              <div>
                <Typography>
                  Oferty sprzedane na dany dzień
                </Typography>
                <Grid container>
                  <DatePicker
                    className={classes.datePicker}
                    format="dd.MM.yyyy"
                    label="Dzień"
                    margin="normal"
                    onChange={date => this.handleDateChange('instanceFromDate', date)}
                    value={instanceFromDate}
                  />
                  <Button
                    className={classes.downloadBtn}
                    color="secondary"
                    disabled={Boolean(downloadingReportType)}
                    onClick={() => {
                      this.handleSubmit(REPORT_TYPES.INSTANCE, this.csvInstanceRef, store);
                    }}
                  >
                    {downloadingReportType === REPORT_TYPES.INSTANCE ? 'Pobieranie...' : 'Pobierz'}
                  </Button>
                  <a style={{ display: 'none' }} href="/" ref={this.csvInstanceRef}>ref</a>
                </Grid>
              </div>
            </div>
            {errorMessage && (
              <Typography color="error">
                {errorMessage}
              </Typography>
            )}
          </MuiPickersUtilsProvider>
        )}
      </ReactReduxContext.Consumer>
    );
  }
}

SalesExport.defaultProps = { funding: false };
SalesExport.propTypes = {
  funding: PropTypes.bool,
  classes: PropTypes.shape({}).isRequired,
};

export default compose(
  connect(() => ({})),
  withStyles(styles, { name: 'HpSalesExport' }),
)(SalesExport);
