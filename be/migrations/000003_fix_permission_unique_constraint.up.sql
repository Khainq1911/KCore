ALTER TABLE permissions DROP CONSTRAINT IF EXISTS permissions_path_key;
ALTER TABLE permissions ADD CONSTRAINT uni_permissions_method UNIQUE (path, method);
