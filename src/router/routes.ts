export const ROUTES = {
  PUBLIC: {
    HOME: '/',
    LOGIN: '/login',
    REGISTER: '/register',
    MENU: '/menu',
  },
  CUSTOMER: {
    ORDERS: '/orders',
    PROFILE: '/profile',
  },
  ADMIN: {
    DASHBOARD: '/admin',
    USERS: '/admin/users',
  },
  SALES: {
    DASHBOARD: '/sales',
    ORDERS: '/sales/orders',
  },
  KITCHEN: {
    DASHBOARD: '/kitchen',
    BOARD: '/kitchen/board',
  },
  DECORATOR: {
    DASHBOARD: '/decorator',
    BOARD: '/decorator/board',
    DETAIL: '/decorator/cake/:id',
    QA: '/decorator/qa/:id',
  }
};

export const ROLE_ROUTES = {
  ADMIN: '/admin',
  SALES_STAFF: '/sales',
  KITCHEN_STAFF: '/kitchen',
  DECORATOR: '/decorator',
  CUSTOMER: ['/orders', '/profile']
};
