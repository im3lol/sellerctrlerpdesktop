UPDATE users
SET role = 'system_admin', updated_at = CURRENT_TIMESTAMP
WHERE role = 'admin';
