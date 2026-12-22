export const isLoggedIn = () => !!localStorage.getItem('authToken');

export const getUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null');
  } catch {
    return null;
  }
};

export const isAdmin = () => isLoggedIn() && getUser()?.role === 'admin';

export const authHeader = () => ({ Authorization: `Bearer ${localStorage.getItem('authToken') || ''}` });

export const simpanSesi = ({ user, token }) => {
  localStorage.setItem('isLoggedIn', 'true');
  localStorage.setItem('user', JSON.stringify(user));
  localStorage.setItem('authToken', token);
};

export const hapusSesi = () => ['isLoggedIn', 'user', 'authToken'].forEach((k) => localStorage.removeItem(k));
