import Internship from '../models/Internship.js';
import { httpError } from '../utils/httpError.js';

export const listInternships = async (req, res) => {
  const { q, status: requestedStatus, page, limit } = req.validated.query;
  const status = req.user?.role === 'admin' ? requestedStatus : 'active';
  const { items, total } = await Internship.list({ query: q, status, limit, offset: (page - 1) * limit });
  return res.json({
    success: true,
    message: 'Internships retrieved successfully.',
    data: { internships: items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } },
  });
};

export const getInternship = async (req, res) => {
  const internship = await Internship.findById(req.validated.params.id);
  if (!internship || (internship.status !== 'active' && req.user?.role !== 'admin')) {
    throw httpError(404, 'Internship not found.');
  }
  return res.json({ success: true, message: 'Internship retrieved successfully.', data: { internship } });
};

export const createInternship = async (req, res) => {
  const internship = await Internship.create(req.validated.body);
  return res.status(201).json({ success: true, message: 'Internship created successfully.', data: { internship } });
};

export const updateInternship = async (req, res) => {
  const id = req.validated.params.id;
  if (!await Internship.findById(id)) throw httpError(404, 'Internship not found.');
  const internship = await Internship.update(id, req.validated.body);
  return res.json({ success: true, message: 'Internship updated successfully.', data: { internship } });
};

export const deleteInternship = async (req, res) => {
  const id = req.validated.params.id;
  if (!await Internship.findById(id)) throw httpError(404, 'Internship not found.');
  try {
    const deleted = await Internship.delete(id);
    if (!deleted) {
      if (await Internship.hasApplications(id)) {
        throw httpError(409, 'Cannot delete an internship while applications exist.');
      }
      throw httpError(404, 'Internship not found.');
    }
  } catch (error) {
    if (error.statusCode) throw error;
    if (error?.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
      throw httpError(409, 'Cannot delete an internship while applications exist.');
    }
    throw error;
  }
  return res.json({ success: true, message: 'Internship deleted successfully.', data: {} });
};
