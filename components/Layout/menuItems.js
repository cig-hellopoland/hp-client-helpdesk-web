import CategoryIcon from '@material-ui/icons/Category';
import CardGiftcardIcon from '@material-ui/icons/CardGiftcard';
import DashboardIcon from '@material-ui/icons/Dashboard';
import DomainIcon from '@material-ui/icons/Domain';
import LocalPlayIcon from '@material-ui/icons/LocalPlay';
import LabelIcon from '@material-ui/icons/Label';
import LocalOfferIcon from '@material-ui/icons/LocalOffer';
import PeopleIcon from '@material-ui/icons/People';
import PlaceIcon from '@material-ui/icons/Place';
import ShoppingCartIcon from '@material-ui/icons/ShoppingCart';
import SettingsApplicationsIcon from '@material-ui/icons/SettingsApplications';
import ExtensionIcon from '@material-ui/icons/Extension';

export default [
  {
    label: 'Dashboard', href: '/', Icon: DashboardIcon,
  },
  {
    label: 'Market',
  },
  {
    label: 'Partnerzy', href: '/market/partners', Icon: DomainIcon,
  },
  {
    disabled: true, label: 'Sprzedaż/Raporty', href: '/market/sales', Icon: ShoppingCartIcon,
  },
  {
    label: 'Kategorie', href: '/market/categories', Icon: CategoryIcon,
  },
  {
    label: 'Tagi', href: '/market/tags', Icon: LabelIcon,
  },
  {
    label: 'Obiekty', href: '/market/sights', Icon: PlaceIcon,
  },
  {
    label: 'Oferty', href: '/market/sight-events', Icon: LocalPlayIcon,
  },
  {
    label: 'Helpdesk',
  },
  {
    label: 'Bony podarunkowe', href: '/helpdesk/gift-vouchers', Icon: CardGiftcardIcon, roles: ['ADMIN', 'ROOT'],
  },
  {
    feature: 'biledo',
    label: 'Integracje', href: '/helpdesk/integrations/biledo', Icon: ExtensionIcon, roles: ['ADMIN', 'ROOT'],
  },
  {
    label: 'Promocje', href: '/helpdesk/promotions', Icon: LocalOfferIcon, roles: ['ADMIN', 'ROOT'],
  },
  {
    label: 'Użytkownicy', href: '/helpdesk/users', Icon: PeopleIcon, roles: ['ADMIN', 'ROOT'],
  },
  {
    label: 'Techniczne', roles: ['HELPDESK_TECHNICAL'],
  },
  {
    label: 'Stan systemu',
    href: '/helpdesk/technical',
    Icon: SettingsApplicationsIcon,
    roles: ['HELPDESK_TECHNICAL'],
  },
];
