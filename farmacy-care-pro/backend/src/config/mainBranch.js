// Details of the MAIN pharmacy (records whose `branch` field is empty belong to the main branch).
// Change these in backend/.env if you want different values.
export const MAIN_BRANCH = {
  _id: 'main',
  name: process.env.MAIN_BRANCH_NAME || 'Main Branch - Mathale',
  address: process.env.MAIN_BRANCH_ADDRESS || 'Mathale',
  contactNumber: process.env.MAIN_BRANCH_PHONE || '',
};
