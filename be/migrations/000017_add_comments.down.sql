DELETE FROM documents WHERE document_type_id = '00000000-0000-0000-0000-000000000002';
DELETE FROM document_types WHERE code = 'comment_image';
DROP TABLE IF EXISTS comments;

