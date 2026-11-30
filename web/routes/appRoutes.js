import express from 'express';
import { ObjectId } from 'mongodb';
import verifyToken from '../middleware/verifyToken.js';
const router = express.Router();

const VALID_APPLICATION_STATUSES = [
    'pending',
    'reviewed',
    'shortlisted',
    'interview',
    'accepted',
    'rejected',
];

const appRoutes = (applications, users, jobs) => {
    // POST /applications - Submit a new job application
    router.post('/', async (req, res) => {
        try {
            const body = req.body;
            const email = (body.email || '').toLowerCase().trim();
            const bodyRole = (body.role || '').toLowerCase().trim();

            if (bodyRole === 'employer' || bodyRole === 'admin') {
                return res.status(403).json({
                    error: `${bodyRole === 'admin' ? 'Admin' : 'Employer'} accounts cannot apply for positions. Please use a job seeker account.`,
                });
            }

            // Verify user role & determine applicant's subscription tier from users collection
            let plan = (body.plan || 'normal').toLowerCase();
            if (users && email) {
                const userDoc = await users.findOne({ email });
                if (userDoc) {
                    const userRole = (userDoc.role || 'seeker').toLowerCase();
                    if (userRole === 'employer' || userRole === 'admin') {
                        return res.status(403).json({
                            error: `${userRole === 'admin' ? 'Admin' : 'Employer'} accounts cannot apply for positions. Please use a job seeker account.`,
                        });
                    }
                    plan = (userDoc.plan || (userDoc.premium ? 'premium' : userDoc.pro ? 'pro' : 'normal')).toLowerCase();
                }
            }

            // Priority Score: Premium (3) > Pro (2) > Normal (1)
            const priorityScore = plan === 'premium' ? 3 : plan === 'pro' ? 2 : 1;

            const application = {
                ...body,
                email,
                plan,
                priorityScore,
                verifiedBadge: plan === 'pro' || plan === 'premium',
                priorityCandidate: plan === 'premium',
                status: body.status || 'pending',
                appliedAt: new Date().toISOString(),
            };

            const result = await applications.insertOne(application);
            res.status(201).json(result);
        } catch (error) {
            console.error('Error submitting application:', error);
            res.status(500).json({ error: 'Internal server error' });
        }
    });

    // GET /applications - Fetch applications (Recruiters see Premium first, then Pro, then Normal)
    router.get('/', verifyToken, async (req, res) => {
        try {
            const { email, jobId, jobIds, employerEmail } = req.query;
            const query = {};
            if (email) query.email = email.toLowerCase().trim();

            if (employerEmail && jobs) {
                const empEmail = employerEmail.trim();
                const employerJobs = await jobs
                    .find({
                        $or: [
                            { employerEmail: empEmail },
                            { employerEmail: empEmail.toLowerCase() },
                        ],
                    })
                    .project({ _id: 1, id: 1 })
                    .toArray();

                const matchedIds = [];
                employerJobs.forEach((j) => {
                    if (j._id) matchedIds.push(j._id.toString());
                    if (j.id) matchedIds.push(String(j.id));
                });

                if (matchedIds.length === 0) {
                    return res.json([]);
                }

                if (jobId) {
                    if (!matchedIds.includes(String(jobId))) {
                        return res.json([]);
                    }
                    query.jobId = String(jobId);
                } else {
                    query.jobId = { $in: matchedIds };
                }
            } else if (jobIds) {
                const list = String(jobIds)
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean);
                if (list.length === 0) return res.json([]);
                query.jobId = { $in: list };
            } else if (jobId) {
                query.jobId = jobId;
            }

            // Sort order:
            // 1. priorityScore: -1 (Premium=3 first, Pro=2 second, Normal=1 third)
            // 2. appliedAt: -1 (Newest submissions first within the same tier)
            const result = await applications
                .find(query)
                .sort({ priorityScore: -1, appliedAt: -1 })
                .toArray();

            // Batch-enrich applicant profiles from users collection
            let userMapByEmail = new Map();
            let userMapById = new Map();

            if (users && result.length > 0) {
                const applicantEmails = [
                    ...new Set(
                        result
                            .map((a) => (a.email ? a.email.toLowerCase().trim() : ''))
                            .filter(Boolean)
                    ),
                ];
                const applicantIds = [
                    ...new Set(result.map((a) => a.userId).filter(Boolean).map(String)),
                ];
                const applicantObjectIds = applicantIds
                    .filter((id) => ObjectId.isValid(id))
                    .map((id) => new ObjectId(id));

                const orFilters = [];
                if (applicantEmails.length > 0) {
                    orFilters.push({ email: { $in: applicantEmails } });
                }
                if (applicantObjectIds.length > 0) {
                    orFilters.push({ _id: { $in: applicantObjectIds } });
                }
                if (applicantIds.length > 0) {
                    orFilters.push({ id: { $in: applicantIds } });
                }

                if (orFilters.length > 0) {
                    const userDocs = await users
                        .find(
                            { $or: orFilters },
                            {
                                projection: {
                                    password: 0,
                                },
                            }
                        )
                        .toArray();

                    userDocs.forEach((u) => {
                        if (u.email) userMapByEmail.set(u.email.toLowerCase().trim(), u);
                        if (u._id) userMapById.set(u._id.toString(), u);
                        if (u.id) userMapById.set(String(u.id), u);
                    });
                }
            }

            const enriched = result.map((app) => {
                const emailKey = app.email ? app.email.toLowerCase().trim() : '';
                const idKey = app.userId ? String(app.userId) : '';
                const userDoc =
                    (emailKey && userMapByEmail.get(emailKey)) ||
                    (idKey && userMapById.get(idKey)) ||
                    null;

                const resolvedPlan = (
                    userDoc?.plan ||
                    (userDoc?.premium ? 'premium' : userDoc?.pro ? 'pro' : app.plan || 'normal')
                ).toLowerCase();

                return {
                    ...app,
                    status: (app.status || 'pending').toLowerCase(),
                    applicant: userDoc
                        ? {
                              id: userDoc._id?.toString() || userDoc.id || idKey,
                              name: userDoc.name || (emailKey ? emailKey.split('@')[0] : 'Candidate'),
                              email: userDoc.email || app.email || '',
                              image: userDoc.image || null,
                              role: userDoc.role || 'seeker',
                              plan: resolvedPlan,
                              pro: !!userDoc.pro || resolvedPlan === 'pro',
                              premium: !!userDoc.premium || resolvedPlan === 'premium',
                              joinedAt: userDoc.createdAt || null,
                              headline: userDoc.headline || userDoc.title || null,
                              location: userDoc.location || null,
                              bio: userDoc.bio || null,
                              skills: Array.isArray(userDoc.skills) ? userDoc.skills : [],
                              phone: userDoc.phone || null,
                              portfolioUrl: userDoc.portfolioUrl || null,
                              linkedinUrl: userDoc.linkedinUrl || null,
                              githubUrl: userDoc.githubUrl || null,
                              resumeUrl: userDoc.resumeUrl || null,
                          }
                        : {
                              id: idKey,
                              name: app.applicantName || (emailKey ? emailKey.split('@')[0] : 'Candidate'),
                              email: app.email || '',
                              image: null,
                              role: 'seeker',
                              plan: (app.plan || 'normal').toLowerCase(),
                              pro: app.plan === 'pro',
                              premium: app.plan === 'premium',
                              joinedAt: null,
                              skills: [],
                          },
                };
            });

            res.json(enriched);
        } catch (error) {
            console.error('Error fetching applications:', error);
            res.status(500).json({ error: 'Internal server error' });
        }
    });

    // PATCH /applications/:id (or /:id/status) - Employer updates application status & optional review note
    const handleUpdateStatus = async (req, res) => {
        try {
            const id = req.params.id;
            if (!ObjectId.isValid(id)) {
                return res.status(400).json({ error: 'Invalid application ID' });
            }

            const { status, employerNote } = req.body || {};
            const updateFields = {
                updatedAt: new Date().toISOString(),
            };

            if (status !== undefined) {
                const normalizedStatus = String(status).toLowerCase().trim();
                if (!VALID_APPLICATION_STATUSES.includes(normalizedStatus)) {
                    return res.status(400).json({
                        error: `Invalid status. Must be one of: ${VALID_APPLICATION_STATUSES.join(', ')}`,
                    });
                }
                updateFields.status = normalizedStatus;
            }

            if (employerNote !== undefined) {
                updateFields.employerNote = String(employerNote);
            }

            const result = await applications.findOneAndUpdate(
                { _id: new ObjectId(id) },
                { $set: updateFields },
                { returnDocument: 'after' }
            );

            const updatedDoc = result?.value !== undefined ? result.value : result;
            if (!updatedDoc) {
                return res.status(404).json({ error: 'Application not found' });
            }

            res.json({
                message: 'Application status updated successfully',
                status: updatedDoc.status || 'pending',
                updatedAt: updatedDoc.updatedAt,
                employerNote: updatedDoc.employerNote ?? '',
                application: updatedDoc,
            });
        } catch (error) {
            console.error('Error updating application status:', error);
            res.status(500).json({ error: 'Internal server error' });
        }
    };

    router.patch('/:id', handleUpdateStatus);
    router.patch('/:id/status', handleUpdateStatus);

    // GET /applications/count - Count applications for a user or job
    router.get('/count', async (req, res) => {
        try {
            const { email, jobId } = req.query;
            const query = {};
            if (email) query.email = email.toLowerCase().trim();
            if (jobId) query.jobId = jobId;
            const result = await applications.countDocuments(query);
            res.json({ count: result });
        } catch (error) {
            console.error('Error fetching application count:', error);
            res.status(500).json({ error: 'Internal server error' });
        }
    });

    // DELETE /applications/:id - Withdraw application
    router.delete('/:id', async (req, res) => {
        try {
            const id = req.params.id;
            if (!ObjectId.isValid(id)) {
                return res.status(400).json({ error: 'Invalid application ID' });
            }
            const result = await applications.deleteOne({ _id: new ObjectId(id) });
            if (!result.deletedCount) {
                return res.status(404).json({ error: 'Application not found' });
            }
            res.json({ message: 'Application withdrawn successfully', result });
        } catch (error) {
            console.error('Error withdrawing application:', error);
            res.status(500).json({ error: 'Internal server error' });
        }
    });
 
    return router;
};

export default appRoutes;
