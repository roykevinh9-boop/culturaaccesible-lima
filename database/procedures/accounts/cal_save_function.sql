-- MVP2: acceso parametrizado a cuentas y visitas.
DROP PROCEDURE IF EXISTS cal_save_function;
DELIMITER $$
CREATE PROCEDURE cal_save_function(IN p_user_id BIGINT, IN p_function_id BIGINT, IN p_saved INT)
SQL SECURITY DEFINER
BEGIN
 IF p_saved=1 THEN
  INSERT INTO visitas_guardadas(usuario_id,funcion_id) VALUES(p_user_id,p_function_id) ON DUPLICATE KEY UPDATE funcion_id=p_function_id;
 ELSE
  DELETE FROM visitas_guardadas WHERE usuario_id=p_user_id AND funcion_id=p_function_id;
 END IF;
 SELECT 1 AS ok;
END$$
DELIMITER ;
