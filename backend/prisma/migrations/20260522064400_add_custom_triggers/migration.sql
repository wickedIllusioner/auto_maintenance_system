-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'MANAGER', 'OPERATOR', 'DRIVER');

-- CreateEnum
CREATE TYPE "IntervalType" AS ENUM ('MILEAGE', 'TIME');

-- CreateEnum
CREATE TYPE "Priority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "TaskStatus" AS ENUM ('PENDING', 'OVERDUE', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "WorkOrderStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ActionType" AS ENUM ('INSERT', 'UPDATE');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'OPERATOR',
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "hashed_refresh_token" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_modified" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vehicles" (
    "id" UUID NOT NULL,
    "license_plate" TEXT NOT NULL,
    "brand" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "year" INTEGER,
    "vin" TEXT NOT NULL,
    "current_mileage" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_modified" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "owner_id" UUID NOT NULL,

    CONSTRAINT "vehicles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "maintenance_plans" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "interval_type" "IntervalType" NOT NULL,
    "interval_value" INTEGER NOT NULL,
    "priority" "Priority" NOT NULL DEFAULT 'MEDIUM',
    "estimated_cost" DOUBLE PRECISION,
    "is_recurring" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "vehicle_id" UUID NOT NULL,

    CONSTRAINT "maintenance_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "maintenance_tasks" (
    "id" UUID NOT NULL,
    "scheduled_date" TIMESTAMP(3),
    "scheduled_mileage" INTEGER,
    "status" "TaskStatus" NOT NULL DEFAULT 'PENDING',
    "completed_at" TIMESTAMP(3),
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_modified" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "plan_id" UUID NOT NULL,
    "created_by_id" UUID NOT NULL,
    "work_order_id" UUID,

    CONSTRAINT "maintenance_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "work_orders" (
    "id" UUID NOT NULL,
    "number" TEXT NOT NULL,
    "status" "WorkOrderStatus" NOT NULL DEFAULT 'OPEN',
    "total_cost" DOUBLE PRECISION,
    "performed_at" TIMESTAMP(3),
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "executor_id" UUID NOT NULL,
    "vehicle_id" UUID,

    CONSTRAINT "work_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "task_log" (
    "id" UUID NOT NULL,
    "task_id" UUID NOT NULL,
    "old_status" "TaskStatus",
    "new_status" "TaskStatus" NOT NULL,
    "changed_by" UUID,
    "action_type" "ActionType" NOT NULL,
    "changed_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "task_log_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "vehicles_license_plate_key" ON "vehicles"("license_plate");

-- CreateIndex
CREATE UNIQUE INDEX "vehicles_vin_key" ON "vehicles"("vin");

-- CreateIndex
CREATE UNIQUE INDEX "work_orders_number_key" ON "work_orders"("number");

-- AddForeignKey
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_plans" ADD CONSTRAINT "maintenance_plans_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_tasks" ADD CONSTRAINT "maintenance_tasks_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "maintenance_plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_tasks" ADD CONSTRAINT "maintenance_tasks_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_tasks" ADD CONSTRAINT "maintenance_tasks_work_order_id_fkey" FOREIGN KEY ("work_order_id") REFERENCES "work_orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_orders" ADD CONSTRAINT "work_orders_executor_id_fkey" FOREIGN KEY ("executor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_orders" ADD CONSTRAINT "work_orders_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_log" ADD CONSTRAINT "task_log_changed_by_fkey" FOREIGN KEY ("changed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_log" ADD CONSTRAINT "task_log_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "maintenance_tasks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Подсчет средней скорости обслуживания
CREATE OR REPLACE FUNCTION get_avg_maintenance_time(p_mechanic_id UUID)
RETURNS INTERVAL AS $$
DECLARE
    avg_time INTERVAL;
BEGIN
    SELECT AVG(t.completed_at - t.created_at) INTO avg_time
    FROM maintenance_tasks t
    JOIN work_orders w ON t.work_order_id = w.id
    WHERE w.executor_id = p_mechanic_id AND t.status = 'COMPLETED'::"TaskStatus";

    RETURN avg_time;
END;
$$ LANGUAGE plpgsql; 


-- Проверка корректности приоритета
CREATE OR REPLACE FUNCTION check_priority_validity(p_task_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
    v_priority "Priority";
    v_scheduled_date TIMESTAMP;
    v_scheduled_mileage INT;
BEGIN
    SELECT p.priority, t.scheduled_date, t.scheduled_mileage 
        INTO v_priority, v_scheduled_date, v_scheduled_mileage
    FROM maintenance_tasks t
    JOIN maintenance_plans p ON t.plan_id = p.id
    WHERE t.id = p_task_id;

    IF v_priority = 'CRITICAL'::"Priority" AND v_scheduled_date IS NULL AND v_scheduled_mileage IS NULL
        THEN RETURN FALSE;
    END IF;

    RETURN TRUE;
END;
$$ LANGUAGE plpgsql;


-- Статистика завершенных ТО за период
CREATE OR REPLACE FUNCTION count_completed_tasks(p_start_date TIMESTAMP, p_end_date TIMESTAMP)
RETURNS INT AS $$
DECLARE
    task_count INT;
BEGIN
    SELECT COUNT(*) INTO task_count
    FROM maintenance_tasks
    WHERE status = 'COMPLETED'::"TaskStatus"
        AND completed_at BETWEEN p_start_date AND p_end_date;

    RETURN COALESCE (task_count, 0);
END;
$$ LANGUAGE plpgsql;


-- ТС с наибольшим кол-вом просроченных задач за указанный период времени
CREATE OR REPLACE FUNCTION analyze_problematic_vehicles(p_start_date TIMESTAMP, p_end_date TIMESTAMP)
RETURNS TABLE(vehicle_id UUID, license_plate TEXT, overdue_count BIGINT) AS $$
BEGIN
    RETURN QUERY
    SELECT v.id, v.license_plate, COUNT(t.id) AS overdue_count
    FROM vehicles v
    JOIN maintenance_plans p ON v.id = p.vehicle_id
    JOIN maintenance_tasks t ON p.id = t.plan_id
    WHERE t.status = 'OVERDUE'::"TaskStatus" AND t.created_at BETWEEN p_start_date AND p_end_date
    GROUP BY v.id, v.license_plate
    ORDER BY overdue_count DESC;
END;
$$ LANGUAGE plpgsql;


-- Триггер аудита при добавлении и редактировании
CREATE OR REPLACE FUNCTION audit_task_changes_func()
RETURNS TRIGGER AS $$
BEGIN
    IF (TG_OP = 'INSERT') THEN
        INSERT INTO task_log(task_id, old_status, new_status, changed_by, action_type)
        VALUES (NEW.id, NULL, NEW.status, NEW.created_by_id, 'INSERT'::"ActionType");
        RETURN NEW;
    ELSIF (TG_OP = 'UPDATE') THEN
        IF NEW.status IS DISTINCT FROM OLD.status THEN
            INSERT INTO task_log(task_id, old_status, new_status, changed_by, action_type)
            VALUES (NEW.id, OLD.status, NEW.status, NEW.created_by_id, 'UPDATE'::"ActionType");
        END IF;
        RETURN NEW;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;


-- Триггер проверки корректности приоритета
CREATE OR REPLACE FUNCTION fix_plan_priority_func()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.priority = 'CRITICAL'::"Priority" AND NEW.interval_value <= 0 THEN
        NEW.priority := 'MEDIUM'::"Priority";
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;


-- Триггер, предотвращающий удаление важных данных
CREATE OR REPLACE FUNCTION prevent_open_task_deletion_func()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.status NOT IN ('COMPLETED'::"TaskStatus", 'CANCELLED'::"TaskStatus") THEN
        RAISE EXCEPTION 'Удаление запрещено. Завершите или отмените задачу';
    END IF;
    RETURN OLD;
END;
$$ LANGUAGE plpgsql;


-- Триггер автоматического заполнения last_modified
CREATE OR REPLACE FUNCTION auto_update_last_modified_func()
RETURNS TRIGGER AS $$
BEGIN
    NEW.last_modified := CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;


-- Триггер контроля связи с регламентами
CREATE OR REPLACE FUNCTION control_recurring_plan_func()
RETURNS TRIGGER AS $$
DECLARE
    v_is_recurring BOOLEAN;
    v_completed_count INT;
BEGIN
    SELECT is_recurring INTO v_is_recurring
    FROM maintenance_plans WHERE id = NEW.plan_id;

    IF NOT v_is_recurring THEN
        SELECT COUNT(*) INTO v_completed_count
        FROM maintenance_tasks
        WHERE plan_id = NEW.plan_id AND status = 'COMPLETED'::"TaskStatus";

        IF v_completed_count > 0 THEN
            RAISE EXCEPTION 'Для разового регламента уже проведено ТО';
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Привязка триггеров
CREATE TRIGGER trg_audit_task_changes
AFTER INSERT OR UPDATE ON maintenance_tasks
FOR EACH ROW EXECUTE FUNCTION audit_task_changes_func();

CREATE TRIGGER trg_fix_plan_priority
BEFORE INSERT OR UPDATE ON maintenance_plans
FOR EACH ROW EXECUTE FUNCTION fix_plan_priority_func();

CREATE TRIGGER trg_prevent_open_task_deletion
BEFORE DELETE ON maintenance_tasks
FOR EACH ROW EXECUTE FUNCTION prevent_open_task_deletion_func();

CREATE TRIGGER trg_auto_update_last_modified_users
BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION auto_update_last_modified_func();

CREATE TRIGGER trg_auto_update_last_modified_vehicles
BEFORE UPDATE ON vehicles
FOR EACH ROW EXECUTE FUNCTION auto_update_last_modified_func();

CREATE TRIGGER trg_auto_update_last_modified_tasks
BEFORE UPDATE ON maintenance_tasks
FOR EACH ROW EXECUTE FUNCTION auto_update_last_modified_func();

CREATE TRIGGER trg_control_recurring_plan
BEFORE INSERT ON maintenance_tasks
FOR EACH ROW EXECUTE FUNCTION control_recurring_plan_func();
