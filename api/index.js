// Vercel function: every /api/* request goes to the Express app.
import { createApp } from '../server/app.js';
import { connect } from '../server/db.js';

export default createApp({ db: connect() });
