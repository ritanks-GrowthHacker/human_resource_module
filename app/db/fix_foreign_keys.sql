-- =====================================================
-- FIX FOREIGN KEY CONSTRAINTS
-- This script fixes foreign key constraints to prevent deletion errors
-- =====================================================

-- Drop existing foreign key constraint
ALTER TABLE public.project_statuses 
DROP CONSTRAINT IF EXISTS project_statuses_created_by_fkey;

-- Add new constraint with ON DELETE SET NULL
ALTER TABLE public.project_statuses 
ADD CONSTRAINT project_statuses_created_by_fkey 
FOREIGN KEY (created_by) 
REFERENCES public.users(id) 
ON DELETE SET NULL;

-- Make created_by nullable if it isn't already
ALTER TABLE public.project_statuses 
ALTER COLUMN created_by DROP NOT NULL;

-- Also fix other similar constraints that might cause issues

-- Meetings table
ALTER TABLE public.meetings 
DROP CONSTRAINT IF EXISTS meetings_created_by_fkey;

ALTER TABLE public.meetings 
ADD CONSTRAINT meetings_created_by_fkey 
FOREIGN KEY (created_by) 
REFERENCES public.users(id) 
ON DELETE SET NULL;

ALTER TABLE public.meetings 
ALTER COLUMN created_by DROP NOT NULL;

-- Projects table
ALTER TABLE public.projects 
DROP CONSTRAINT IF EXISTS projects_created_by_fkey;

ALTER TABLE public.projects 
ADD CONSTRAINT projects_created_by_fkey 
FOREIGN KEY (created_by) 
REFERENCES public.users(id) 
ON DELETE SET NULL;

ALTER TABLE public.projects 
DROP CONSTRAINT IF EXISTS projects_updated_by_fkey;

ALTER TABLE public.projects 
ADD CONSTRAINT projects_updated_by_fkey 
FOREIGN KEY (updated_by) 
REFERENCES public.users(id) 
ON DELETE SET NULL;

-- Tickets table
ALTER TABLE public.tickets 
DROP CONSTRAINT IF EXISTS tickets_created_by_fkey;

ALTER TABLE public.tickets 
ADD CONSTRAINT tickets_created_by_fkey 
FOREIGN KEY (created_by) 
REFERENCES public.users(id) 
ON DELETE SET NULL;

ALTER TABLE public.tickets 
DROP CONSTRAINT IF EXISTS tickets_updated_by_fkey;

ALTER TABLE public.tickets 
ADD CONSTRAINT tickets_updated_by_fkey 
FOREIGN KEY (updated_by) 
REFERENCES public.users(id) 
ON DELETE SET NULL;

ALTER TABLE public.tickets 
DROP CONSTRAINT IF EXISTS tickets_assigned_to_fkey;

ALTER TABLE public.tickets 
ADD CONSTRAINT tickets_assigned_to_fkey 
FOREIGN KEY (assigned_to) 
REFERENCES public.users(id) 
ON DELETE SET NULL;

-- Project docs table
ALTER TABLE public.project_docs 
DROP CONSTRAINT IF EXISTS project_docs_author_id_fkey;

ALTER TABLE public.project_docs 
ADD CONSTRAINT project_docs_author_id_fkey 
FOREIGN KEY (author_id) 
REFERENCES public.users(id) 
ON DELETE SET NULL;

ALTER TABLE public.project_docs 
DROP CONSTRAINT IF EXISTS project_docs_updated_by_fkey;

ALTER TABLE public.project_docs 
ADD CONSTRAINT project_docs_updated_by_fkey 
FOREIGN KEY (updated_by) 
REFERENCES public.users(id) 
ON DELETE SET NULL;

ALTER TABLE public.project_docs 
ALTER COLUMN author_id DROP NOT NULL;

-- Resource requests table
ALTER TABLE public.resource_requests 
DROP CONSTRAINT IF EXISTS resource_requests_requested_by_fkey;

ALTER TABLE public.resource_requests 
ADD CONSTRAINT resource_requests_requested_by_fkey 
FOREIGN KEY (requested_by) 
REFERENCES public.users(id) 
ON DELETE CASCADE;  -- Delete resource request if requester is deleted

ALTER TABLE public.resource_requests 
DROP CONSTRAINT IF EXISTS resource_requests_requested_user_id_fkey;

ALTER TABLE public.resource_requests 
ADD CONSTRAINT resource_requests_requested_user_id_fkey 
FOREIGN KEY (requested_user_id) 
REFERENCES public.users(id) 
ON DELETE CASCADE;  -- Delete resource request if requested user is deleted

ALTER TABLE public.resource_requests 
DROP CONSTRAINT IF EXISTS resource_requests_reviewed_by_fkey;

ALTER TABLE public.resource_requests 
ADD CONSTRAINT resource_requests_reviewed_by_fkey 
FOREIGN KEY (reviewed_by) 
REFERENCES public.users(id) 
ON DELETE SET NULL;

-- Shared projects table
ALTER TABLE public.shared_projects 
DROP CONSTRAINT IF EXISTS shared_projects_shared_by_fkey;

ALTER TABLE public.shared_projects 
ADD CONSTRAINT shared_projects_shared_by_fkey 
FOREIGN KEY (shared_by) 
REFERENCES public.users(id) 
ON DELETE SET NULL;

-- Attachments table
ALTER TABLE public.attachments 
DROP CONSTRAINT IF EXISTS attachments_uploaded_by_fkey;

ALTER TABLE public.attachments 
ADD CONSTRAINT attachments_uploaded_by_fkey 
FOREIGN KEY (uploaded_by) 
REFERENCES public.users(id) 
ON DELETE SET NULL;

-- Activity logs table
ALTER TABLE public.activity_logs 
DROP CONSTRAINT IF EXISTS activity_logs_user_id_fkey;

ALTER TABLE public.activity_logs 
ADD CONSTRAINT activity_logs_user_id_fkey 
FOREIGN KEY (user_id) 
REFERENCES public.users(id) 
ON DELETE CASCADE;  -- Delete activity logs when user is deleted

-- Notifications table
ALTER TABLE public.notifications 
DROP CONSTRAINT IF EXISTS notifications_user_id_fkey;

ALTER TABLE public.notifications 
ADD CONSTRAINT notifications_user_id_fkey 
FOREIGN KEY (user_id) 
REFERENCES public.users(id) 
ON DELETE CASCADE;  -- Delete notifications when user is deleted

-- Ticket comments table
ALTER TABLE public.ticket_comments 
DROP CONSTRAINT IF EXISTS ticket_comments_user_id_fkey;

ALTER TABLE public.ticket_comments 
ADD CONSTRAINT ticket_comments_user_id_fkey 
FOREIGN KEY (user_id) 
REFERENCES public.users(id) 
ON DELETE CASCADE;  -- Delete comments when user is deleted

-- Meeting participants table
ALTER TABLE public.meeting_participants 
DROP CONSTRAINT IF EXISTS meeting_participants_user_id_fkey;

ALTER TABLE public.meeting_participants 
ADD CONSTRAINT meeting_participants_user_id_fkey 
FOREIGN KEY (user_id) 
REFERENCES public.users(id) 
ON DELETE CASCADE;  -- Remove participant when user is deleted

-- User project table
ALTER TABLE public.user_project 
DROP CONSTRAINT IF EXISTS user_project_user_id_fkey;

ALTER TABLE public.user_project 
ADD CONSTRAINT user_project_user_id_fkey 
FOREIGN KEY (user_id) 
REFERENCES public.users(id) 
ON DELETE CASCADE;  -- Remove project assignment when user is deleted

-- User department table
ALTER TABLE public.user_department 
DROP CONSTRAINT IF EXISTS user_department_user_id_fkey;

ALTER TABLE public.user_department 
ADD CONSTRAINT user_department_user_id_fkey 
FOREIGN KEY (user_id) 
REFERENCES public.users(id) 
ON DELETE CASCADE;  -- Remove department assignment when user is deleted

-- User department roles table
ALTER TABLE public.user_department_roles 
DROP CONSTRAINT IF EXISTS user_department_roles_user_id_fkey;

ALTER TABLE public.user_department_roles 
ADD CONSTRAINT user_department_roles_user_id_fkey 
FOREIGN KEY (user_id) 
REFERENCES public.users(id) 
ON DELETE CASCADE;  -- Delete role when user is deleted

-- User organization roles table
ALTER TABLE public.user_organization_roles 
DROP CONSTRAINT IF EXISTS user_organization_roles_user_id_fkey;

ALTER TABLE public.user_organization_roles 
ADD CONSTRAINT user_organization_roles_user_id_fkey 
FOREIGN KEY (user_id) 
REFERENCES public.users(id) 
ON DELETE CASCADE;  -- Delete role when user is deleted

-- Print success message
DO $$
BEGIN
    RAISE NOTICE 'Foreign key constraints have been successfully updated!';
    RAISE NOTICE 'User deletions will now:';
    RAISE NOTICE '  - SET NULL for: project_statuses, projects, tickets, meetings, docs, attachments, etc.';
    RAISE NOTICE '  - CASCADE DELETE for: notifications, comments, participants, assignments, roles';
END $$;
