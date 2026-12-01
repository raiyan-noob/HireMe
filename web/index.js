import dns from 'node:dns';
import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { MongoClient } from 'mongodb';
import userRoutes from './routes/userRoutes.js';
import jobRoutes from './routes/jobRoutes.js';
import appRoutes from './routes/appRoutes.js';
import savedRoutes from './routes/savedRoutes.js';
import PayRoutes from './routes/payRoutes.js';
import { setAuthCollections } from './middleware/verifyToken.js';

// Fix querySrv ECONNREFUSED on local ISP DNS
try {
  dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1', '1.0.0.1']);
  if (dns.setDefaultResultOrder) {
    dns.setDefaultResultOrder('ipv4first');
  }
} catch (e) {
  console.warn('Could not set DNS servers:', e);
}

const app = express();
const port = process.env.PORT || 5000;

//middleware
const corsOptions = {
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};
app.use(express.json());
app.use(cors(corsOptions));
app.options('/{*path}', cors(corsOptions));

const client = new MongoClient(`mongodb+srv://${process.env.DB_USERNAME}:${process.env.DB_PASSWORD}@cluster0.hffrouf.mongodb.net/`);

export async function connectToMongoDB() {
  try {
    await client.connect();
    console.log("You successfully connected to MongoDB!");
    return client;
  } catch (err) {
    console.dir(err);
  }
}

const connectedClient = await connectToMongoDB();
const db= connectedClient.db('HireMedb');
const users = db.collection('user');
const jobs = db.collection('jobs');
const applications = db.collection('applications');
const savedJobs = db.collection('savedJobs');
const payments = db.collection('payments');
const sessions = db.collection('session');
setAuthCollections({ users, sessions, fallbackSessions: db.collection('sessions') });
app.get('/', (req, res) => {
  res.send('Server is running');
});

// User routes
app.use('/users', userRoutes(users, jobs, applications, db));
// Job routes
app.use('/jobs', jobRoutes(jobs));
// Application routes
app.use('/applications', appRoutes(applications, users, jobs));
// Saved Jobs routes
app.use('/saved', savedRoutes(savedJobs));

app.use('/payments', PayRoutes(payments, users, applications));

if (!process.env.VERCEL) {
  app.listen(port, () => {
    console.log(`Example app listening on port ${port}`);
  });
}

export default app;
