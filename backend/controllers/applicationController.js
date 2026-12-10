import Application from '../models/Application.js';
import Internship from '../models/Internship.js';
import { httpError } from '../utils/httpError.js';

export const createApplication = (req, res) => {
  const input = req.validated.body;
  const internship = Internship.findById(input.internshipId);
  if (!internship || internship.status !== 'active') throw httpError(404, 'Active internship not found.');
  const deadline = new Date(`${internship.applicationDeadline}T23:59:59.999Z`);
  if (deadline < new Date()) throw httpError(400, 'The application deadline has passed.');

  try {
    const application = Application.create({
      studentId: req.user.id,
      internshipId: input.internshipId,
      coverLetter: input.coverLetter,
      resumeUrl: input.resumeUrl,
    });
    return res.status(201).json({ success: true, message: 'Application submitted successfully.', data: { application } });
  } catch (error) {
    if (error?.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      throw httpError(409, 'You have already applied for this internship.');
    }
    throw error;
  }
};

export const listMyApplications = (req, res) => {
  const { page, limit } = req.validated.query;
  const result = Application.list({ studentId: req.user.id, limit, offset: (page - 1) * limit });
  return res.json({
    success: true,
    message: 'Applications retrieved successfully.',
    data: { applications: result.items, pagination: { page, limit, total: result.total, pages: Math.ceil(result.total / limit) } },
  });
};

export const listAllApplications = (req, res) => {
  const { page, limit } = req.validated.query;
  const result = Application.list({ limit, offset: (page - 1) * limit });
  return res.json({
    success: true,
    message: 'Applications retrieved successfully.',
    data: { applications: result.items, pagination: { page, limit, total: result.total, pages: Math.ceil(result.total / limit) } },
  });
};

export const updateApplicationStatus = (req, res) => {
  const id = req.validated.params.id;
  if (!Application.findById(id)) throw httpError(404, 'Application not found.');
  const application = Application.updateStatus(id, req.validated.body.status);
  return res.json({ success: true, message: 'Application status updated successfully.', data: { application } });
};
