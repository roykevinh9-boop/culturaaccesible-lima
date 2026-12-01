-- MVP2: acceso parametrizado a cuentas y visitas.
DROP PROCEDURE IF EXISTS cal_open_session;
DELIMITER $$
CREATE PROCEDURE cal_open_session(IN p_user_id BIGINT, IN p_token_hash CHAR(64), IN p_expires_utc VARCHAR(19))
SQL SECURITY DEFINER
BEGIN
 DELETE FROM sesiones_usuario WHERE expira_en<=UTC_TIMESTAMP();
 INSERT INTO sesiones_usuario(token_hash,usuario_id,expira_en) VALUES(p_token_hash,p_user_id,p_expires_utc);
 SELECT p_user_id AS id;
END$$
DELIMITER ;
