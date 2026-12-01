-- MVP2: acceso parametrizado a cuentas y visitas.
DROP PROCEDURE IF EXISTS cal_account_by_session;
DELIMITER $$
CREATE PROCEDURE cal_account_by_session(IN p_token_hash CHAR(64))
SQL SECURITY DEFINER
BEGIN
 SELECT u.id,u.nombre AS name,u.correo AS email FROM usuarios u JOIN sesiones_usuario s ON s.usuario_id=u.id WHERE s.token_hash=p_token_hash AND s.expira_en>UTC_TIMESTAMP() LIMIT 1;
END$$
DELIMITER ;
