-- Unicidade sem diferenciar maiúsculas/minúsculas.
-- A validação na aplicação já compara sem case; estes índices evitam
-- duplicidades em requisições concorrentes e em inserções administrativas.

CREATE UNIQUE INDEX "users_email_lower_key" ON "users" (LOWER("email"));
CREATE UNIQUE INDEX "regions_name_lower_key" ON "regions" (LOWER("name"));
CREATE UNIQUE INDEX "logistic_centers_region_name_lower_key"
  ON "logistic_centers" ("region_id", LOWER("name"));
CREATE UNIQUE INDEX "cities_center_name_lower_key"
  ON "cities" ("logistic_center_id", LOWER("name"));
CREATE UNIQUE INDEX "materials_code_lower_key" ON "materials" (LOWER("code"));
