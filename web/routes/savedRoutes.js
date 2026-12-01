import express from 'express';
import { ObjectId } from 'mongodb';
import { verifyToken, verifySeeker } from '../middleware/verifyToken.js';
const router = express.Router();

const savedRoutes = (savedJobs) => {
    // POST /saved - Save a job for a user
    router.post('/', verifyToken, verifySeeker, async (req, res) => {
        try {
            const {
                jobId,
                userId,
                email,
                jobTitle,
                companyName,
                location,
                workplaceType,
                employmentType,
                category,
                skills,
                minSalary,
                maxSalary,
                currency,
                salaryPeriod,
                description,
            } = req.body;

            const seekerEmail = (req.user?.email || '').toLowerCase().trim();
            if (!seekerEmail) {
                return res.status(401).json({ error: 'Unauthorized: Missing user email' });
            }

            if (!jobId) {
                return res.status(400).json({ error: 'jobId is required' });
            }

            if (email && email.toLowerCase().trim() !== seekerEmail) {
                return res.status(403).json({ error: 'Forbidden: You can only save jobs for your own account' });
            }

            const emailRegex = new RegExp(`^${seekerEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');

            // Check if already saved by this user
            const existing = await savedJobs.findOne({ jobId: String(jobId), email: emailRegex });
            if (existing) {
                return res.status(200).json({ message: 'Job is already saved', insertedId: existing._id, existing: true });
            }

            const doc = {
                jobId: String(jobId),
                userId: userId || null,
                email: seekerEmail,
                jobTitle: jobTitle || 'Job Title',
                companyName: companyName || 'Company',
                location: location || 'Remote',
                workplaceType: workplaceType || 'Remote',
                employmentType: employmentType || 'Full-time',
                category: category || 'General',
                skills: Array.isArray(skills) ? skills : [],
                minSalary: minSalary || null,
                maxSalary: maxSalary || null,
                currency: currency || 'USD',
                salaryPeriod: salaryPeriod || 'Per Year',
                description: description || '',
                savedAt: new Date().toISOString(),
            };

            const result = await savedJobs.insertOne(doc);
            res.status(201).json(result);
        } catch (error) {
            console.error('Error saving job:', error);
            res.status(500).json({ error: 'Internal server error' });
        }
    });

    // GET /saved - Fetch saved jobs (strictly scoped to authenticated seeker)
    router.get('/', verifyToken, verifySeeker, async (req, res) => {
        try {
            const seekerEmail = (req.user?.email || '').toLowerCase().trim();
            if (!seekerEmail) return res.json([]);
            const result = await savedJobs
                .find({ email: { $regex: new RegExp(`^${seekerEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') } })
                .sort({ savedAt: -1 })
                .toArray();
            res.json(result);
        } catch (error) {
            console.error('Error fetching saved jobs:', error);
            res.status(500).json({ error: 'Internal server error' });
        }
    });

    // DELETE /saved/:id - Unsave a job by doc ID or jobId (strictly scoped to authenticated seeker)
    router.delete('/:id', verifyToken, verifySeeker, async (req, res) => {
        try {
            const id = req.params.id;
            const seekerEmail = (req.user?.email || '').toLowerCase().trim();
            if (!seekerEmail) {
                return res.status(401).json({ error: 'Unauthorized: Missing user email' });
            }

            const emailRegex = new RegExp(`^${seekerEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
            let result;

            if (ObjectId.isValid(id)) {
                const existingDoc = await savedJobs.findOne({ _id: new ObjectId(id) });
                if (existingDoc) {
                    if ((existingDoc.email || '').toLowerCase().trim() !== seekerEmail) {
                        return res.status(403).json({ error: 'Forbidden: You can only remove your own saved jobs' });
                    }
                    result = await savedJobs.deleteOne({ _id: new ObjectId(id), email: emailRegex });
                }
            }

            // If not deleted by ObjectId, try deleting by jobId for the authenticated user
            if (!result || result.deletedCount === 0) {
                result = await savedJobs.deleteOne({ jobId: id, email: emailRegex });
            }

            if (!result || result.deletedCount === 0) {
                return res.status(404).json({ error: 'Saved job not found' });
            }

            res.json({ message: 'Job removed from saved successfully', result });
        } catch (error) {
            console.error('Error removing saved job:', error);
            res.status(500).json({ error: 'Internal server error' });
        }
    });

    return router;
};

export default savedRoutes;
