-- Миграция: добавление hash-полей для обеспечения уникальности
-- при шифровании конфиденциальных данных согласно 152-ФЗ

-- === Таблица USERS: emailHash для уникальности email (зашифрованного) ===
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'users' AND column_name = 'email_hash'
    ) THEN
        ALTER TABLE users ADD COLUMN email_hash VARCHAR(255) DEFAULT '' NOT NULL;
    END IF;
END $$;

-- Удаляем старый unique-индекс с email (теперь email хранится зашифрованно)
DROP INDEX IF EXISTS users_email_key;

-- Создаем unique-индекс на email_hash
CREATE UNIQUE INDEX IF NOT EXISTS users_email_hash_key ON users (email_hash);

-- === Таблица VEHICLES: licensePlateHash и vinHash ===
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'vehicles' AND column_name = 'license_plate_hash'
    ) THEN
        ALTER TABLE vehicles ADD COLUMN license_plate_hash VARCHAR(255) DEFAULT '' NOT NULL;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'vehicles' AND column_name = 'vin_hash'
    ) THEN
        ALTER TABLE vehicles ADD COLUMN vin_hash VARCHAR(255) DEFAULT '' NOT NULL;
    END IF;
END $$;

-- Удаляем старые unique-индексы (зашифрованные поля не детерминированы)
DROP INDEX IF EXISTS vehicles_license_plate_key;
DROP INDEX IF EXISTS vehicles_vin_key;

-- Создаем unique-индексы на hash-поля
CREATE UNIQUE INDEX IF NOT EXISTS vehicles_license_plate_hash_key ON vehicles (license_plate_hash);
CREATE UNIQUE INDEX IF NOT EXISTS vehicles_vin_hash_key ON vehicles (vin_hash);
