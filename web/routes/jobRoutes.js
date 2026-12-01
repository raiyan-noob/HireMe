import express from 'express';
import { ObjectId } from 'mongodb';
import { verifyToken, verifyEmployer, verifyAdminOrEmployer } from '../middleware/verifyToken.js';
const router = express.Router();

const jobRoutes = (jobs) => {
    // GET /jobs - Protected: Admin sees all jobs; Employer sees only their posted jobs; Seeker gets 403
    router.get('/', verifyToken, verifyAdminOrEmployer, async (req, res) => {
        try {
            const { email, search, category, workplaceType, employmentType } = req.query;
            const userRole = (req.user?.role || 'seeker').toLowerCase();
            const userEmail = (req.user?.email || '').toLowerCase().trim();

            const query = {};
            if (userRole === 'employer') {
                // Strictly scope to the logged-in employer's own posted jobs
                query.employerEmail = { $regex: new RegExp(`^${userEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') };
            } else if (email) {
                query.employerEmail = email;
            }

            if (category && category !== 'All') query.category = category;
            const wp = workplaceType || req.query.workplace;
            if (wp && wp !== 'All') {
                query.workplaceType = { $regex: new RegExp(`^${wp}$`, 'i') };
            }
            if (employmentType && employmentType !== 'All') query.employmentType = employmentType;
            if (search) {
                query.$or = [
                    { jobTitle: { $regex: search, $options: 'i' } },
                    { companyName: { $regex: search, $options: 'i' } },
                    { skills: { $regex: search, $options: 'i' } },
                    { location: { $regex: search, $options: 'i' } },
                    { category: { $regex: search, $options: 'i' } }
                ];
            }
            const result = await jobs.find(query).sort({ createdAt: -1 }).toArray();
            res.json(result);
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: 'Internal Server Error' });
        }
    });

    // POST /jobs - Create new job (Employer only)
    router.post('/', verifyToken, verifyEmployer, async (req, res) => {
        try {
            const jobData = {
                ...req.body,
                employerEmail: (req.user?.email || req.body?.employerEmail || '').toLowerCase().trim(),
            };
            const job = await jobs.insertOne(jobData);
            res.status(201).json(job);
        } catch (error) {
            res.status(500).json({ error: 'Internal Server Error' });
        }
    });

    // PATCH /jobs/:id or PUT /jobs/:id - Update an existing job (Employer owner only)
    const handleUpdateJob = async (req, res) => {
        try {
            const id = req.params.id;
            if (!ObjectId.isValid(id)) {
                return res.status(400).json({ error: 'Invalid job ID' });
            }

            const existingJob = await jobs.findOne({ _id: new ObjectId(id) });
            if (!existingJob) {
                return res.status(404).json({ error: 'Job not found' });
            }

            const userEmail = (req.user?.email || '').toLowerCase().trim();
            const userRole = (req.user?.role || '').toLowerCase().trim();
            if (userRole !== 'admin' && existingJob.employerEmail && existingJob.employerEmail.toLowerCase().trim() !== userEmail) {
                return res.status(403).json({ error: 'Forbidden: You can only update your own posted jobs' });
            }

            const updateData = { ...req.body };
            delete updateData._id; // Ensure _id cannot be overwritten
            delete updateData.employerEmail;

            const result = await jobs.updateOne(
                { _id: new ObjectId(id) },
                { $set: updateData }
            );

            res.json({ message: 'Job updated successfully', result });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: 'Internal Server Error' });
        }
    };

    router.patch('/:id', verifyToken, verifyAdminOrEmployer, handleUpdateJob);
    router.put('/:id', verifyToken, verifyAdminOrEmployer, handleUpdateJob);

    // DELETE /jobs/:id - Delete a job by ID (Admin or Employer owner)
    router.delete('/:id', verifyToken, verifyAdminOrEmployer, async (req, res) => {
        try {
            const id = req.params.id;
            if (!ObjectId.isValid(id)) {
                return res.status(400).json({ error: 'Invalid job ID' });
            }

            const existingJob = await jobs.findOne({ _id: new ObjectId(id) });
            if (!existingJob) {
                return res.status(404).json({ error: 'Job not found' });
            }

            const userEmail = (req.user?.email || '').toLowerCase().trim();
            const userRole = (req.user?.role || '').toLowerCase().trim();
            if (userRole !== 'admin' && existingJob.employerEmail && existingJob.employerEmail.toLowerCase().trim() !== userEmail) {
                return res.status(403).json({ error: 'Forbidden: You can only delete your own posted jobs' });
            }

            const result = await jobs.deleteOne({ _id: new ObjectId(id) });
            res.json({ message: 'Job deleted successfully', result });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: 'Internal Server Error' });
        }
    });

    return router;
};

export default jobRoutes;
