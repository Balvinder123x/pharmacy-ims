export const ROLES = {
  ADMIN: 'ADMIN',
  PHARMACIST: 'PHARMACIST',
  CUSTOMER: 'CUSTOMER',
};

export const STAFF_ROLES = [ROLES.ADMIN, ROLES.PHARMACIST];

export const ORDER_STATUS = ['PENDING', 'COMPLETED', 'CANCELLED'];

export const CHANGE_TYPES = ['INITIAL', 'RESTOCK', 'SALE', 'ADJUSTMENT', 'EXPIRY_REMOVAL'];

export const CHART_COLORS = ['#2563EB', '#3B82F6', '#60A5FA', '#93C5FD', '#1D4ED8', '#1E3A8A'];

export const TOKEN_KEY = 'pharmacy_token';
