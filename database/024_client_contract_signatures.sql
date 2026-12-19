CREATE TABLE IF NOT EXISTS client_contract_signatures (
  contract_id BIGINT UNSIGNED PRIMARY KEY,
  signature_data MEDIUMTEXT NOT NULL,
  signed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  signature_ip VARCHAR(45) NULL,
  CONSTRAINT fk_client_contract_signatures_contract FOREIGN KEY (contract_id) REFERENCES contracts(id) ON DELETE CASCADE
) ENGINE=InnoDB;
