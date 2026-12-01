-- MVP2: acceso parametrizado a cuentas y visitas.
DROP PROCEDURE IF EXISTS cal_end_session;
DELIMITER $$
CREATE PROCEDURE cal_end_session(IN p_token_hash CHAR(64))
SQL SECURITY DEFINER
BEGIN
 DELETE FROM sesiones_usuario WHERE token_hash=p_token_hash;
 SELECT 1 AS ok;
END$$
DELIMITER ;
