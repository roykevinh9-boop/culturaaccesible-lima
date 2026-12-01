-- MVP2: acceso parametrizado a cuentas y visitas.
DROP PROCEDURE IF EXISTS cal_saved_ids;
DELIMITER $$
CREATE PROCEDURE cal_saved_ids(IN p_user_id BIGINT)
SQL SECURITY DEFINER
BEGIN
 SELECT funcion_id AS function_id FROM visitas_guardadas WHERE usuario_id=p_user_id ORDER BY guardado_en,funcion_id;
END$$
DELIMITER ;
