CREATE DATABASE IF NOT EXISTS nassautickets CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE nassautickets;

CREATE TABLE IF NOT EXISTS tickets (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  ticket_code VARCHAR(20) NOT NULL UNIQUE,
  ticket_type ENUM('SP','SE','SG') NOT NULL,
  sequence_number INT NOT NULL,
  status ENUM('EMITIDA','AGUARDANDO','CHAMADA','CHAMADA_NOVAMENTE','EM_ATENDIMENTO','ATENDIDA','NAO_COMPARECEU') NOT NULL DEFAULT 'AGUARDANDO',
  issued_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  first_called_at DATETIME NULL,
  second_called_at DATETIME NULL,
  service_started_at DATETIME NULL,
  service_finished_at DATETIME NULL,
  counter_number INT NULL,
  attendant_name VARCHAR(120) NULL,
  call_count INT NOT NULL DEFAULT 0,
  INDEX idx_queue (status, ticket_type, issued_at),
  INDEX idx_issued (issued_at)
);

CREATE TABLE IF NOT EXISTS audit_log (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  ticket_id BIGINT NULL,
  action VARCHAR(60) NOT NULL,
  attendant_name VARCHAR(120) NULL,
  counter_number INT NULL,
  details JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE SET NULL
);
