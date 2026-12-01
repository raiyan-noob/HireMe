import express from 'express';
import { ObjectId } from 'mongodb';
import { verifyToken, verifyAdmin } from '../middleware/verifyToken.js';

const router = express.Router();

const VALID_ROLES = ['seeker', 'employer', 'admin'];
const VALID_PLANS = ['normal', 'pro', 'premium'];

const buildIdQuery = (id) => {
  if (ObjectId.isValid(id)) {
    return {
      $or: [{ _id: new ObjectId(id) }, { _id: id }, { id }],
    };
  }
  return {
    $or: [{ _id: id }, { id }],
  };
};

const ALLOWED_SELF_PROFILE_FIELDS = [
  'name',
  'companyName',
  'headline',
  'bio',
  'location',
  'website',
  'phone',
  'industry',
  'companySize',
  'foundedYear',
  'skills',
  'experience',
  'education',
  'resumeSummary',
  'resumeFileName',
  'portfolioUrl',
  'linkedinUrl',
  'githubUrl',
  'preferences',
  'adminNotes',
  'department',
];

const sanitizeUser = (u, jobCountMap, appCountMap) => {
  const idStr = u._id ? u._id.toString() : String(u.id || '');
  const emailKey = (u.email || '').toLowerCase().trim();
  const role = (u.role || 'seeker').toLowerCase();
  const plan = (
    u.plan || (u.premium ? 'premium' : u.pro ? 'pro' : 'normal')
  ).toLowerCase();

  return {
    _id: idStr,
    id: u.id ? String(u.id) : idStr,
    name: u.name || (emailKey ? emailKey.split('@')[0] : 'User'),
    email: u.email || '',
    image: u.image || null,
    role: VALID_ROLES.includes(role) ? role : 'seeker',
    plan: VALID_PLANS.includes(plan) ? plan : 'normal',
    pro: !!u.pro || plan === 'pro',
    premium: !!u.premium || plan === 'premium',
    companyName: u.companyName || '',
    headline: u.headline || '',
    bio: u.bio || '',
    location: u.location || '',
    website: u.website || '',
    phone: u.phone || '',
    industry: u.industry || '',
    companySize: u.companySize || '',
    foundedYear: u.foundedYear || '',
    skills: Array.isArray(u.skills) ? u.skills : [],
    experience: u.experience || '',
    education: u.education || '',
    resumeSummary: u.resumeSummary || '',
    resumeFileName: u.resumeFileName || '',
    portfolioUrl: u.portfolioUrl || '',
    linkedinUrl: u.linkedinUrl || '',
    githubUrl: u.githubUrl || '',
    preferences: u.preferences && typeof u.preferences === 'object' ? u.preferences : {},
    adminNotes: u.adminNotes || '',
    department: u.department || '',
    emailVerified: !!u.emailVerified,
    createdAt: u.createdAt || null,
    updatedAt: u.updatedAt || null,
    jobsCount: emailKey ? jobCountMap.get(emailKey) || 0 : 0,
    applicationsCount: emailKey ? appCountMap.get(emailKey) || 0 : 0,
  };
};

const userRoutes = (users, jobs, applications, db) => {
  // GET /users/me - Authenticated user fetches their own profile
  router.get('/me', verifyToken, async (req, res) => {
    try {
      const me = await users.findOne({ _id: req.user._id }, { projection: { password: 0 } });
      if (!me) {
        return res.status(404).json({ error: 'User not found' });
      }
      res.json(sanitizeUser(me, new Map(), new Map()));
    } catch (err) {
      console.error('Error fetching current user profile:', err);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  // PATCH /users/me - Authenticated user updates safe profile fields only (never role/plan/email)
  router.patch('/me', verifyToken, async (req, res) => {
    try {
      const body = req.body || {};
      const updateFields = {
        updatedAt: new Date(),
      };

      for (const field of ALLOWED_SELF_PROFILE_FIELDS) {
        if (body[field] !== undefined) {
          if (field === 'skills') {
            updateFields.skills = Array.isArray(body.skills)
              ? body.skills.map((s) => String(s).trim()).filter(Boolean)
              : [];
          } else if (field === 'preferences') {
            updateFields.preferences =
              body.preferences && typeof body.preferences === 'object' ? body.preferences : {};
          } else {
            updateFields[field] = String(body[field]).trim();
          }
        }
      }

      await users.updateOne({ _id: req.user._id }, { $set: updateFields });
      const updated = await users.findOne({ _id: req.user._id }, { projection: { password: 0 } });

      res.json({
        message: 'Profile updated successfully',
        user: sanitizeUser(updated, new Map(), new Map()),
      });
    } catch (err) {
      console.error('Error updating current user profile:', err);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  // All remaining /users routes require authenticated Admin
  router.use(verifyToken, verifyAdmin);

  // GET /users - Fetch all users with optional search, role, and plan filters
  router.get('/', async (req, res) => {
    try {
      const { search, role, plan } = req.query;
      const query = {};

      if (role && role !== 'all') {
        const normalizedRole = String(role).toLowerCase().trim();
        if (normalizedRole === 'seeker') {
          query.$or = [{ role: 'seeker' }, { role: { $exists: false } }, { role: null }];
        } else {
          query.role = { $regex: new RegExp(`^${normalizedRole}$`, 'i') };
        }
      }

      if (plan && plan !== 'all') {
        const normalizedPlan = String(plan).toLowerCase().trim();
        if (normalizedPlan === 'premium') {
          query.$and = [
            ...(query.$and || []),
            { $or: [{ plan: 'premium' }, { premium: true }] },
          ];
        } else if (normalizedPlan === 'pro') {
          query.$and = [
            ...(query.$and || []),
            { $or: [{ plan: 'pro' }, { pro: true, premium: { $ne: true } }] },
          ];
        } else {
          query.$and = [
            ...(query.$and || []),
            {
              $and: [
                { $or: [{ plan: 'normal' }, { plan: { $exists: false } }, { plan: null }] },
                { pro: { $ne: true } },
                { premium: { $ne: true } },
              ],
            },
          ];
        }
      }

      if (search && String(search).trim() !== '') {
        const regex = new RegExp(String(search).trim(), 'i');
        query.$and = [
          ...(query.$and || []),
          {
            $or: [
              { name: { $regex: regex } },
              { email: { $regex: regex } },
              { companyName: { $regex: regex } },
            ],
          },
        ];
      }

      const [userDocs, jobCountsAgg, appCountsAgg] = await Promise.all([
        users
          .find(query, { projection: { password: 0 } })
          .sort({ createdAt: -1 })
          .toArray(),
        jobs
          ? jobs
              .aggregate([
                { $match: { employerEmail: { $exists: true, $ne: null } } },
                {
                  $group: {
                    _id: { $toLower: '$employerEmail' },
                    count: { $sum: 1 },
                  },
                },
              ])
              .toArray()
          : [],
        applications
          ? applications
              .aggregate([
                { $match: { email: { $exists: true, $ne: null } } },
                {
                  $group: {
                    _id: { $toLower: '$email' },
                    count: { $sum: 1 },
                  },
                },
              ])
              .toArray()
          : [],
      ]);

      const jobCountMap = new Map();
      jobCountsAgg.forEach((entry) => {
        if (entry._id) jobCountMap.set(String(entry._id).toLowerCase().trim(), entry.count);
      });

      const appCountMap = new Map();
      appCountsAgg.forEach((entry) => {
        if (entry._id) appCountMap.set(String(entry._id).toLowerCase().trim(), entry.count);
      });

      const result = userDocs.map((u) => sanitizeUser(u, jobCountMap, appCountMap));
      res.json(result);
    } catch (err) {
      console.error('Error fetching users:', err);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  // PATCH /users/:id or PATCH /users/:id/role - Update user role (and optional plan/companyName)
  const handleUpdateUser = async (req, res) => {
    try {
      const { id } = req.params;
      const { role, plan, companyName } = req.body || {};

      const query = buildIdQuery(id);
      const existing = await users.findOne(query, { projection: { password: 0 } });
      if (!existing) {
        return res.status(404).json({ error: 'User not found' });
      }

      const updateFields = {
        updatedAt: new Date(),
      };

      if (role !== undefined) {
        const normalizedRole = String(role).toLowerCase().trim();
        if (!VALID_ROLES.includes(normalizedRole)) {
          return res.status(400).json({
            error: `Invalid role. Must be one of: ${VALID_ROLES.join(', ')}`,
          });
        }
        updateFields.role = normalizedRole;
      }

      if (plan !== undefined) {
        const normalizedPlan = String(plan).toLowerCase().trim();
        if (!VALID_PLANS.includes(normalizedPlan)) {
          return res.status(400).json({
            error: `Invalid plan. Must be one of: ${VALID_PLANS.join(', ')}`,
          });
        }
        updateFields.plan = normalizedPlan;
        updateFields.pro = normalizedPlan === 'pro' || normalizedPlan === 'premium';
        updateFields.premium = normalizedPlan === 'premium';
      }

      if (companyName !== undefined) {
        updateFields.companyName = String(companyName).trim();
      }

      await users.updateOne({ _id: existing._id }, { $set: updateFields });
      const updated = await users.findOne(
        { _id: existing._id },
        { projection: { password: 0 } }
      );

      res.json({
        message: 'User updated successfully',
        user: sanitizeUser(updated, new Map(), new Map()),
      });
    } catch (err) {
      console.error('Error updating user:', err);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  };

  router.patch('/:id', handleUpdateUser);
  router.patch('/:id/role', handleUpdateUser);

  // DELETE /users/:id - Permanently remove user and clean up auth sessions/accounts
  router.delete('/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const query = buildIdQuery(id);
      const existing = await users.findOne(query);

      if (!existing) {
        return res.status(404).json({ error: 'User not found' });
      }

      const result = await users.deleteOne({ _id: existing._id });
      if (!result.deletedCount) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Clean up Better Auth sessions & linked OAuth/credential accounts if db is available
      if (db) {
        const userIdVariants = [existing._id, existing._id.toString()];
        if (existing.id) userIdVariants.push(String(existing.id));

        await Promise.allSettled([
          db.collection('session').deleteMany({ userId: { $in: userIdVariants } }),
          db.collection('account').deleteMany({ userId: { $in: userIdVariants } }),
        ]);
      }

      res.json({
        message: 'User deleted successfully',
        deletedId: existing._id.toString(),
      });
    } catch (err) {
      console.error('Error deleting user:', err);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  return router;
};

export default userRoutes;
