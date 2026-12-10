import Internship from '../models/Internship.js';
import { httpError } from '../utils/httpError.js';

export const listInternships = (req, res) => {
  const { q, status: requestedStatus, page, limit } = req.validated.query;
  const status = req.user?.role === 'admin' ? requestedStatus : 'active';
  const { items, total } = Internship.list({ query: q, status, limit, offset: (page - 1) * limit });
  return res.json({
    success: true,
    message: 'Internships retrieved successfully.',
    data: { internships: items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } },
  });
};

export const getInternship = (req, res) => {
  const internship = Internship.findById(req.validated.params.id);
  if (!internship || (internship.status !== 'active' && req.user?.role !== 'admin')) {
    throw httpError(404, 'Internship not found.');
  }
  return res.json({ success: true, message: 'Internship retrieved successfully.', data: { internship } });
};

export const createInternship = (req, res) => {
  const internship = Internship.create(req.validated.body);
  return res.status(201).json({ success: true, message: 'Internship created successfully.', data: { internship } });
};

export const updateInternship = (req, res) => {
  const id = req.validated.params.id;
  if (!Internship.findById(id)) throw httpError(404, 'Internship not found.');
  const internship = Internship.update(id, req.validated.body);
  return res.json({ success: true, message: 'Internship updated successfully.', data: { internship } });
};

export const deleteInternship = (req, res) => {
  const id = req.validated.params.id;
  if (!Internship.findById(id)) throw httpError(404, 'Internship not found.');
  if (Internship.hasApplications(id)) {
    throw httpError(409, 'Cannot delete an internship while applications exist.');
  }
  try {
    Internship.delete(id);
  } catch (error) {
    if (error?.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
      throw httpError(409, 'Cannot delete an internship while applications exist.');
    }
    throw error;
  }
  return res.json({ success: true, message: 'Internship deleted successfully.', data: {} });
};
