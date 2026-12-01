-- MVP2: acceso parametrizado a cuentas y visitas.
DROP PROCEDURE IF EXISTS cal_account_by_email;
DELIMITER $$
CREATE PROCEDURE cal_account_by_email(IN p_email VARCHAR(254))
SQL SECURITY DEFINER
BEGIN
 SELECT id,nombre AS name,correo AS email,password_hash FROM usuarios WHERE correo=p_email LIMIT 1;
END$$
DELIMITER ;
