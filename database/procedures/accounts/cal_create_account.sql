-- MVP2: acceso parametrizado a cuentas y visitas.
DROP PROCEDURE IF EXISTS cal_create_account;
DELIMITER $$
CREATE PROCEDURE cal_create_account(IN p_name VARCHAR(80), IN p_email VARCHAR(254), IN p_password_hash VARCHAR(255))
SQL SECURITY DEFINER
BEGIN
 INSERT INTO usuarios(nombre,correo,password_hash) VALUES(p_name,p_email,p_password_hash);
 SELECT LAST_INSERT_ID() AS id;
END$$
DELIMITER ;
