import { Router } from 'express';
const router = Router();
import Employee from '../models/Employee.js';
import User from '../models/User.js';
import { authMiddleware } from '../middleware/auth.js';
import { linkAccount } from '../services/accounts.js';
import { found, handle, pick } from './helpers.js';

// New accounts are made by /api/auth/register, from an employee

router.get('/', async (req, res) => {
  try {
    const users = await User.find().select('-password').populate('store', 'name').populate('employee', 'employeeNo');
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Only admins get here (see app.js)
router.post('/:id/link', handle(async (req, res) => {
  await linkAccount(found(await User.findById(req.params.id), 'Account'), req.body.employee);
  res.json({ message: 'Account linked' });
}));

router.patch('/:id', authMiddleware, async (req, res) => {
  try {
    if (req.user?.role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can update users' });
    }

    if (req.user.sub === req.params.id) {
      return res.status(400).json({ message: 'You cannot deactivate your own account' });
    }

    if (req.body.is_active) {
      const account = await User.findById(req.params.id);
      if (account?.employee && await Employee.exists({ _id: account.employee, status: 'left' })) {
        return res.status(409).json({
          message: `${account.name} is marked as left in HR. Change that first if they work here again.`,
        });
      }
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      // Everything else comes from the employee
      { $set: pick(req.body, ['is_active']) },
      { new: true, runValidators: true }
    ).select('-password').populate('store', 'name');

    if (!updatedUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(updatedUser);
  } catch (err) {
    if (err.kind === 'ObjectId') {
      return res.status(400).json({ message: 'Invalid User ID format' });
    }
    res.status(400).json({ message: err.message });
  }
});

router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    if (req.user?.role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can delete users' });
    }

    if (req.user.sub === req.params.id) {
      return res.status(400).json({ message: 'You cannot delete your own account' });
    }

    const deletedUser = await User.findByIdAndDelete(req.params.id);

    if (!deletedUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ message: 'User deleted successfully', deletedUser });
  } catch (err) {
    if (err.kind === 'ObjectId') {
      return res.status(400).json({ message: 'Invalid User ID format' });
    }
    res.status(500).json({ message: err.message });
  }
});

export default router;