import React from 'react';
import { allowMenuItem } from 'services/biledoFeature';
import PropTypes from 'prop-types';
import withStyles from '@material-ui/core/styles/withStyles';
import Drawer from '@material-ui/core/Drawer';
import List from '@material-ui/core/List';
import ListItem from '@material-ui/core/ListItem';
import ListItemIcon from '@material-ui/core/ListItemIcon';
import ListItemText from '@material-ui/core/ListItemText';
import ListSubheader from '@material-ui/core/ListSubheader';
import Link from 'next/link';
import { connect } from 'react-redux';
import { selectors as profileSelectors } from 'redux/profile';

const drawerWidth = 240;

const styles = theme => ({
  root: {
    width: drawerWidth,
    flexShrink: 0,
  },
  drawerPaper: {
    width: drawerWidth,
  },
  '@media (max-width:640px)': {
    compact: { width: 56 },
    compactLabel: { display: 'none' },
  },
  toolbar: theme.mixins.toolbar,
});

const MenuDrawer = ({
  classes, currentPath, menuItems, profile,
}) => {
  const profileRoles = (profile && profile.roles) || [];
  const narrowMenu = ['/helpdesk/gift-vouchers', '/market/sights/edit'].includes(currentPath);
  const labelClass = narrowMenu ? classes.compactLabel : undefined;
  const technicalOnly = profileRoles.length === 1
    && profileRoles.includes('HELPDESK_TECHNICAL');
  const visibleItems = menuItems.filter((item) => {
    if (!allowMenuItem(item)) return false;
    if (technicalOnly) {
      return Boolean(item.roles && item.roles.includes('HELPDESK_TECHNICAL'));
    }
    if (!item.roles || !item.roles.length) {
      return true;
    }
    return item.roles.some(role => profileRoles.includes(role));
  });

  return (
    <Drawer
      variant="permanent"
      className={narrowMenu ? `${classes.root} ${classes.compact}` : classes.root}
      classes={{ paper: narrowMenu ? `${classes.drawerPaper} ${classes.compact}` : classes.drawerPaper }}
    >
      <div className={classes.toolbar} />
      <nav>
        <List>
          {visibleItems.map(({
            disabled, label, href, Icon,
          }) => {
            if (!href) {
              return <ListSubheader key={label} className={labelClass}>{label}</ListSubheader>;
            }

            const isSelected = href.length === 1
              ? currentPath === href
              : currentPath.includes(href);

            return (
              <Link key={`${label}-${href}`} href={href} passHref>
                <ListItem
                  button
                  disabled={disabled}
                  selected={isSelected}
                  aria-label={label}
                  title={label}
                >
                  <ListItemIcon><Icon /></ListItemIcon>
                  <ListItemText primary={label} className={labelClass} />
                </ListItem>
              </Link>
            );
          })}
        </List>
      </nav>
    </Drawer>
  );
};

MenuDrawer.propTypes = {
  classes: PropTypes.shape({}).isRequired,
  currentPath: PropTypes.string.isRequired,
  menuItems: PropTypes.arrayOf(PropTypes.shape({
    label: PropTypes.string.isRequired,
    href: PropTypes.string,
    Icon: PropTypes.func,
  })).isRequired,
  profile: PropTypes.shape({}).isRequired,
};

const mapStateToProps = state => ({
  profile: profileSelectors.getProfile(state),
});

export default connect(mapStateToProps)(withStyles(styles)(MenuDrawer));
