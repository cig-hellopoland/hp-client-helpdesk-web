/* eslint-disable no-underscore-dangle */
import { SheetsRegistry } from 'jss';
import { createMuiTheme, createGenerateClassName } from '@material-ui/core/styles';
import teal from '@material-ui/core/colors/teal';
import deepOrange from '@material-ui/core/colors/deepOrange';

// A theme with custom primary and secondary color.
// It's optional.
const theme = createMuiTheme({
  zIndex: {
    // The fixed header spans the permanent sidebar (1200) and sits below dialogs (1300).
    appBar: 1201,
  },
  palette: {
    primary: teal,
    secondary: deepOrange,
  },
  nprogress: {
    color: '#000',
  },
  typography: {
    useNextVariants: true,
  },
});

function createPageContext() {
  return {
    theme,
    // This is needed in order to deduplicate the injection of CSS in the page.
    sheetsManager: new Map(),
    // This is needed in order to inject the critical CSS.
    sheetsRegistry: new SheetsRegistry(),
    // Keep named Material UI classes stable when the server and browser mount sheets in a different order.
    generateClassName: createGenerateClassName({ dangerouslyUseGlobalCSS: true }),
  };
}

export default function getPageContext() {
  // Make sure to create a new context for every server-side request so that data
  // isn't shared between connections (which would be bad).
  if (!process.browser) {
    return createPageContext();
  }

  // Reuse context on the client-side.
  if (!global.__INIT_MATERIAL_UI__) {
    global.__INIT_MATERIAL_UI__ = createPageContext();
  }

  return global.__INIT_MATERIAL_UI__;
}
