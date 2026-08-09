ALTER TABLE permissions DROP CONSTRAINT IF EXISTS uni_permissions_method;
ALTER TABLE permissions ADD CONSTRAINT permissions_path_key UNIQUE (path);
