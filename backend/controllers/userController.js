import User from '../models/User.js';
import { httpError } from '../utils/httpError.js';

export const updateMyName = async (req, res) => {
  const user = await User.updateProfile(req.user.id, req.validated.body.name);
  return res.json({
    success: true,
    message: 'Name updated successfully.',
    data: { user },
  });
};

export const deleteMyAccount = async (req, res) => {
  const deletedRows = await User.deleteAccount(req.user.id);
  if (deletedRows !== 1) throw httpError(404, 'Account not found.');

  return res.json({
    success: true,
    message: 'Account and its applications were deleted successfully.',
  });
};
