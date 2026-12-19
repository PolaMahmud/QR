/* Maths Hub accounts: where student accounts live.
   Only the project address and its publishable key go here. Both are meant to be public;
   the database's row level security decides what each signed-in person can read or change.
   While url is empty, accounts are switched off and progress stays on this device only. */
window.MH_CLOUD = {
  url: '',
  key: '',
  studentDomain: 'students.example.com'   // student usernames become username@studentDomain behind the scenes
};
