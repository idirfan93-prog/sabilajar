document.addEventListener('DOMContentLoaded', () => {
  const token = window.SabilajarAuth.getToken();
  const user = window.SabilajarAuth.getUser();
  if (token && user && user.role) {
    window.location.replace(window.SabilajarAuth.getHomeByRole(user.role));
    return;
  }
  window.location.replace('/login');
});