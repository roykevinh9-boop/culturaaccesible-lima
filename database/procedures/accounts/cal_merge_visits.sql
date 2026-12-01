-- MVP2: acceso parametrizado a cuentas y visitas.
DROP PROCEDURE IF EXISTS cal_merge_visits;
DELIMITER $$
CREATE PROCEDURE cal_merge_visits(IN p_user_id BIGINT, IN p_ids LONGTEXT)
SQL SECURITY DEFINER
BEGIN
 INSERT INTO visitas_guardadas(usuario_id,funcion_id)
 SELECT p_user_id,f.id FROM JSON_TABLE(p_ids,'$[*]' COLUMNS(id BIGINT PATH '$')) AS requested
 JOIN funciones f ON f.id=requested.id
 ON DUPLICATE KEY UPDATE funcion_id=f.id;
 SELECT 1 AS ok;
END$$
DELIMITER ;
