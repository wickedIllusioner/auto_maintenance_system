-- Enable uuid-ossp extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Update audit_task_changes_func to generate id for task_log
CREATE OR REPLACE FUNCTION audit_task_changes_func()
RETURNS TRIGGER AS $$
BEGIN
    IF (TG_OP = 'INSERT') THEN
        INSERT INTO task_log(id, task_id, old_status, new_status, changed_by, action_type)
        VALUES (gen_random_uuid(), NEW.id, NULL, NEW.status, NEW.created_by_id, 'INSERT'::"ActionType");
        RETURN NEW;
    ELSIF (TG_OP = 'UPDATE') THEN
        IF NEW.status IS DISTINCT FROM OLD.status THEN
            INSERT INTO task_log(id, task_id, old_status, new_status, changed_by, action_type)
            VALUES (gen_random_uuid(), NEW.id, OLD.status, NEW.status, NEW.created_by_id, 'UPDATE'::"ActionType");
        END IF;
        RETURN NEW;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;
