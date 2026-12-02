-- Independent module roles (stock vs interventions vs documents).
-- Note: new enum values cannot be used in the same transaction — policies are in 12.

alter type public.app_role add value if not exists 'INTERVENTION_MANAGER';
alter type public.app_role add value if not exists 'FIELD_AGENT';
alter type public.app_role add value if not exists 'DOCUMENT_MANAGER';
