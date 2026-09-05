ALTER TABLE categories
    DROP CONSTRAINT IF EXISTS chk_categories_type,
    DROP COLUMN IF EXISTS type;
