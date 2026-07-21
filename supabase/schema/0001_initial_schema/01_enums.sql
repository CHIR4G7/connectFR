-- ============================================================================
-- 01. Enums
-- ============================================================================
create type app_role as enum ('student', 'speaker', 'admin');
create type speaker_verification_status as enum ('pending', 'verified', 'rejected');
create type ingestion_status as enum ('pending', 'processing', 'completed', 'failed');
create type answer_type as enum ('ai', 'manual');
create type answer_status as enum ('pending', 'approved', 'rejected');
create type match_confidence as enum ('excellent', 'strong', 'relevant', 'weak');
create type job_type as enum ('process_content', 'generate_profiles', 'generate_matches', 'generate_insights');
create type job_status as enum ('pending', 'processing', 'completed', 'failed');
