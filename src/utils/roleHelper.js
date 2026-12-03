export const ROLES = {
  ADMIN: 'ADMIN',
  PENGINPUT: 'PENGINPUT',
};

export const ROLE_LABELS = {
  ADMIN: 'Administrator Gudang',
  PENGINPUT: 'Petugas Penginput',
};

export const isAdmin = (user) => {
  return user?.role === ROLES.ADMIN;
};

export const canInputBarang = (user) => {
  return user?.role === ROLES.ADMIN || user?.role === ROLES.PENGINPUT;
};