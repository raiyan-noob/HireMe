import React from 'react';
import { requireRole } from '@/lib/core/server';
const AdminDashboard = async ({children}) => {
   await requireRole('admin');
    return children;
};

export default AdminDashboard;