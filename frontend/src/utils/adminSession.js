export const clearAdminSession = () => {
  localStorage.removeItem("access_token");
  localStorage.removeItem("loggedInUser");
};
